
import {
    generateWAMessage,
    generateWAMessageFromContent
} from "@whiskeysockets/baileys";

// =====================================================
// PIN SEARCH
// Pinterest -> Bing -> Booru -> Wallhaven -> Openverse
// Native WhatsApp Album untuk Baileys 6.7.24
// =====================================================

const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const LANG = "id-ID,id;q=0.9,en;q=0.8";

const log = (...a) => console.log("[pin]", ...a);

const isHttp = u =>
    typeof u === "string" && /^https?:\/\//i.test(u);

const uniq = (arr, n) =>
    [...new Set(arr)].slice(0, n);

// =====================================================
// HTTP GET
// =====================================================

const get = async (url, headers = {}, timeout = 15000) => {
    const r = await fetch(url, {
        headers: {
            "User-Agent": UA,
            "Accept-Language": LANG,
            ...headers
        },
        signal: AbortSignal.timeout(timeout)
    });

    if (!r.ok) {
        throw new Error("HTTP " + r.status);
    }

    return r;
};

// =====================================================
// 1. PINTEREST
// =====================================================

const fromPinterest = async (query, need) => {
    const data = JSON.stringify({
        options: {
            query,
            scope: "pins"
        },
        context: {}
    });

    const url =
        "https://www.pinterest.com/resource/BaseSearchResource/get/" +
        `?source_url=${encodeURIComponent(`/search/pins/?q=${query}`)}` +
        `&data=${encodeURIComponent(data)}`;

    const j = await (
        await get(url, {
            Accept: "application/json",
            "X-Requested-With": "XMLHttpRequest",
            "X-Pinterest-AppState": "active"
        })
    ).json();

    const results =
        j?.resource_response?.data?.results || [];

    return uniq(
        results
            .map(r =>
                r?.images?.orig?.url ||
                r?.images?.["736x"]?.url
            )
            .filter(isHttp),
        need
    );
};

// =====================================================
// 2. BING IMAGES
// =====================================================

export const parseBing = (html, need) => {
    const urls = [];

    const patterns = [
        /murl&quot;:&quot;(.*?)&quot;/g,
        /"murl":"(.*?)"/g
    ];

    for (const re of patterns) {
        for (const m of html.matchAll(re)) {
            const u = m[1]
                .replace(/&amp;/g, "&")
                .replace(/\\\//g, "/");

            if (
                isHttp(u) &&
                !/\.(svg|gif)(\?|$)/i.test(u)
            ) {
                urls.push(u);
            }
        }

        if (urls.length) break;
    }

    return uniq(urls, need);
};

const fromBing = async (query, need) => {
    const url =
        `https://www.bing.com/images/async?q=${encodeURIComponent(query)}` +
        `&first=0&count=${Math.max(need * 2, 30)}` +
        "&adlt=strict&mmasync=1&setlang=id&cc=ID";

    const html = await (await get(url)).text();

    return parseBing(html, need);
};

// =====================================================
// 3. BOORU - ANIME SAFE
// =====================================================

const fromBooru = async (query, need) => {
    const q = query.toLowerCase().trim();

    const tags = [
        ...new Set([
            q.replace(/\s+/g, "_"),
            q.split(" ")[0]
        ])
    ].filter(t => t.length >= 3);

    for (const tag of tags) {

        // Safebooru
        try {
            const j = await (
                await get(
                    "https://safebooru.org/index.php?page=dapi&s=post&q=index&json=1" +
                    `&tags=${encodeURIComponent(tag)}&limit=${need}`
                )
            ).json();

            const urls = (
                Array.isArray(j) ? j : []
            )
                .map(p => p.file_url || p.sample_url)
                .filter(isHttp);

            if (urls.length) {
                return uniq(urls, need);
            }

        } catch (e) {
            log("Safebooru gagal:", e.message);
        }

        // Danbooru - rating:g
        try {
            const j = await (
                await get(
                    "https://danbooru.donmai.us/posts.json" +
                    `?tags=${encodeURIComponent(tag + " rating:g")}` +
                    `&limit=${need}`
                )
            ).json();

            const urls = (
                Array.isArray(j) ? j : []
            )
                .map(p => p.large_file_url || p.file_url)
                .filter(isHttp);

            if (urls.length) {
                return uniq(urls, need);
            }

        } catch (e) {
            log("Danbooru gagal:", e.message);
        }
    }

    return [];
};

// =====================================================
// 4. WALLHAVEN
// =====================================================

const fromWallhaven = async (query, need) => {
    const clean =
        query.toLowerCase()
            .replace(/4k|wallpaper/g, "")
            .trim() || "landscape";

    const j = await (
        await get(
            "https://wallhaven.cc/api/v1/search" +
            `?q=${encodeURIComponent(clean)}` +
            "&sorting=relevance&purity=100&page=1"
        )
    ).json();

    return uniq(
        (j?.data || [])
            .map(d => d.path)
            .filter(isHttp),
        need
    );
};

// =====================================================
// 5. OPENVERSE
// =====================================================

const fromOpenverse = async (query, need) => {
    const j = await (
        await get(
            "https://api.openverse.org/v1/images/" +
            `?q=${encodeURIComponent(query)}` +
            `&page_size=${need}&mature=false`
        )
    ).json();

    return uniq(
        (j?.results || [])
            .map(x => x.url)
            .filter(isHttp),
        need
    );
};

// =====================================================
// SEARCH ENGINE
// =====================================================

const ANIME_KEYS = [
    "sukuna",
    "gojo",
    "megumi",
    "yuji",
    "nobara",
    "luffy",
    "naruto",
    "sasuke",
    "goku",
    "sylpha",
    "langlis",
    "waifu",
    "anime",
    "jujutsu",
    "one piece"
];

const WALL_KEYS = [
    "wallpaper",
    "4k",
    "landscape"
];

export const searchPin = async (query, need = 10) => {
    const q = String(query || "").trim();

    if (!q) return [];

    const lower = q.toLowerCase();

    const sources = [
        ["Pinterest", fromPinterest],
        ["Bing", fromBing]
    ];

    if (ANIME_KEYS.some(k => lower.includes(k))) {
        sources.push(["Booru", fromBooru]);
    }

    if (WALL_KEYS.some(k => lower.includes(k))) {
        sources.push(["Wallhaven", fromWallhaven]);
    }

    sources.push(["Openverse", fromOpenverse]);

    for (const [name, fn] of sources) {
        try {
            const urls = await fn(q, need);

            if (urls.length) {
                log(`"${q}" ditemukan dari ${name}:`, urls.length);
                return urls;
            }

            log(name, "kosong");

        } catch (e) {
            log(name, "gagal:", e.message);
        }
    }

    return [];
};

// =====================================================
// SESSION & CACHE
// =====================================================

const pinCache = new Map();
const pendingPin = new Map();

const MAX_CACHE = 50;
const MAX_IMAGE_SIZE = 15 * 1024 * 1024;

const getPinKey = (from, m) => {
    const raw =
        m?.key?.participantAlt ||
        m?.key?.participant ||
        m?.key?.remoteJid ||
        from;

    const senderId = String(raw)
        .split("@")[0]
        .split(":")[0];

    return `${from}::${senderId}`;
};

// =====================================================
// DOWNLOAD IMAGE
// =====================================================

const downloadImgFast = async url => {
    if (!url) return null;

    if (pinCache.has(url)) {
        return pinCache.get(url);
    }

    const tries = [
        url,
        `https://wsrv.nl/?url=${encodeURIComponent(url)}&output=jpg&w=1080`
    ];

    for (const u of tries) {
        try {
            const r = await fetch(u, {
                headers: {
                    "User-Agent": UA,
                    "Referer": "https://www.google.com/",
                    "Accept": "image/*,*/*"
                },
                signal: AbortSignal.timeout(20000)
            });

            if (!r.ok) continue;

            const buf = Buffer.from(
                await r.arrayBuffer()
            );

            if (buf.length < 2000) continue;
            if (buf.length > MAX_IMAGE_SIZE) continue;

            // Hindari HTML/error page
            const header = buf
                .subarray(0, 30)
                .toString("utf8")
                .trim()
                .toLowerCase();

            if (
                header.startsWith("<") ||
                header.includes("<html")
            ) {
                continue;
            }

            if (pinCache.size >= MAX_CACHE) {
                const oldest =
                    pinCache.keys().next().value;

                if (oldest) pinCache.delete(oldest);
            }

            pinCache.set(url, buf);

            return buf;

        } catch (e) {
            log("download gagal:", e.message);
        }
    }

    return null;
};

// =====================================================
// PRELOAD NEXT IMAGE
// =====================================================

const preloadNext = pin => {
    if (pin.index >= pin.candidates.length) {
        return;
    }

    const nextUrl = pin.candidates[pin.index];

    downloadImgFast(nextUrl)
        .then(buf => {
            pin.nextBuf = buf;
        })
        .catch(() => {
            pin.nextBuf = undefined;
        });
};

// =====================================================
// SEND SINGLE IMAGE
// =====================================================

const sendPinOne = async (
    sock,
    from,
    m,
    pin,
    withQuote = true
) => {
    while (pin.index < pin.candidates.length) {
        const url = pin.candidates[pin.index];

        let buf = pin.nextBuf;
        pin.nextBuf = undefined;

        if (!buf) {
            buf = await downloadImgFast(url);
        }

        const caption =
            `📌 PIN - ${pin.query} ` +
            `(${pin.index + 1}/${pin.candidates.length})`;

        try {
            await sock.sendMessage(
                from,
                {
                    image: buf || { url },
                    caption
                },
                withQuote ? { quoted: m } : {}
            );

        } catch (e) {
            log("gagal kirim gambar:", e.message);

            pin.index++;
            continue;
        }

        pin.index++;

        preloadNext(pin);

        return true;
    }

    return false;
};

// =====================================================
// NATIVE ALBUM - BAILEYS 6.7.24
// =====================================================

const sendNativeAlbum = async (
    sock,
    from,
    items,
    quoted
) => {
    if (!sock.waUploadToServer) {
        throw new Error(
            "waUploadToServer tidak ditemukan pada socket Baileys."
        );
    }

    if (!sock.relayMessage) {
        throw new Error(
            "relayMessage tidak tersedia pada socket Baileys."
        );
    }

    if (!sock.user?.id) {
        throw new Error(
            "Identitas akun Baileys belum tersedia."
        );
    }

    const imageCount = items.length;

    // -------------------------------------------------
    // STEP 1: BUAT PESAN INDUK ALBUM
    // -------------------------------------------------

    const albumMsg = generateWAMessageFromContent(
        from,
        {
            albumMessage: {
                expectedImageCount: imageCount,
                expectedVideoCount: 0
            }
        },
        {
            userJid: sock.user.id,
            quoted: quoted || undefined
        }
    );

    // Kirim pesan induk album
    await sock.relayMessage(
        from,
        albumMsg.message,
        {
            messageId: albumMsg.key.id
        }
    );

    log(
        "album parent dibuat:",
        albumMsg.key.id,
        "jumlah:",
        imageCount
    );

    // -------------------------------------------------
    // STEP 2: KIRIM MEDIA DAN HUBUNGKAN KE ALBUM
    // -------------------------------------------------

    let sent = 0;

    for (let i = 0; i < items.length; i++) {
        const item = items[i];

        const imageContent = {
            image: item.image,
            ...(i === 0 && item.caption
                ? { caption: item.caption }
                : {})
        };

        // Generate pesan media dengan uploader Baileys
        const mediaMsg = await generateWAMessage(
            from,
            imageContent,
            {
                userJid: sock.user.id,
                upload: sock.waUploadToServer
            }
        );

        // Association type 1 = MEDIA_ALBUM
        mediaMsg.message.messageContextInfo = {
            ...(mediaMsg.message.messageContextInfo || {}),
            messageAssociation: {
                associationType: 1,
                parentMessageKey: albumMsg.key,
                messageIndex: i
            }
        };

        // Relay media sebagai bagian album
        await sock.relayMessage(
            from,
            mediaMsg.message,
            {
                messageId: mediaMsg.key.id
            }
        );

        sent++;

        log(
            `album media ${sent}/${imageCount} terkirim`
        );
    }

    return {
        key: albumMsg.key,
        sent
    };
};

// =====================================================
// SEND PIN ALBUM
// =====================================================

const sendPinAlbum = async (
    sock,
    from,
    m,
    pin,
    count
) => {
    const start = pin.index;

    const end = Math.min(
        start + count,
        pin.candidates.length
    );

    const slice = pin.candidates.slice(
        start,
        end
    );

    if (!slice.length) {
        return false;
    }

    // Sisa satu gambar: gunakan single image
    if (slice.length === 1) {
        return sendPinOne(
            sock,
            from,
            m,
            pin,
            true
        );
    }

    // -------------------------------------------------
    // DOWNLOAD SEMUA GAMBAR
    // -------------------------------------------------

    const bufs = await Promise.all(
        slice.map(url => downloadImgFast(url))
    );

    // -------------------------------------------------
    // SIAPKAN MEDIA ALBUM
    // -------------------------------------------------

    const items = [];

    for (let i = 0; i < slice.length; i++) {
        const buf = bufs[i];

        items.push({
            image: buf || { url: slice[i] },

            // Caption hanya di foto pertama
            ...(i === 0
                ? {
                    caption:
                        `${slice.length} Gambar dari Pinterest`
                }
                : {})
        });
    }

    // -------------------------------------------------
    // KIRIM ALBUM NATIVE
    // -------------------------------------------------

    const result = await sendNativeAlbum(
        sock,
        from,
        items,
        m
    );

    // Update index setelah semua media berhasil
    pin.index = end;
    pin.nextBuf = undefined;

    log(
        `album selesai: ${result.sent}/${slice.length}`
    );

    // Preload album berikutnya
    preloadNext(pin);

    return true;
};

// =====================================================
// MAIN COMMAND HANDLER
// =====================================================

export async function handlePinCommand(
    sock,
    from,
    command,
    text,
    m
) {
    const key = getPinKey(from, m);

    const rawText = String(
        text || ""
    ).trim();

    // =================================================
    // REPLY 1 = NEXT IMAGE / NEXT ALBUM
    // =================================================

    const isNext =
        rawText === "1" ||
        rawText === ".1";

    if (
        pendingPin.has(key) &&
        isNext &&
        m?.message?.extendedTextMessage?.contextInfo
    ) {
        const session = pendingPin.get(key);

        try {
            const sent =
                session.lastAlbumCount > 1
                    ? await sendPinAlbum(
                        sock,
                        from,
                        m,
                        session,
                        session.lastAlbumCount
                    )
                    : await sendPinOne(
                        sock,
                        from,
                        m,
                        session,
                        true
                    );

            if (!sent) {
                pendingPin.delete(key);

                await sock.sendMessage(
                    from,
                    {
                        text:
                            "❌ Semua koleksi gambar untuk pencarian ini telah habis."
                    },
                    { quoted: m }
                );
            }

        } catch (e) {
            log("next error:", e.message);

            await sock.sendMessage(
                from,
                {
                    text:
                        "❌ Gagal mengirim koleksi berikutnya.\n\n" +
                        e.message
                },
                { quoted: m }
            );
        }

        return true;
    }

    // =================================================
    // PIN COMMAND
    // =================================================

    if (
        command === "pin" ||
        command === "pinterest"
    ) {
        let query = rawText
            .replace(/^\./, "")
            .replace(/^(pin|pinterest)\s*/i, "")
            .trim();

        if (!query) {
            await sock.sendMessage(
                from,
                {
                    text:
                        "📌 *PENCARIAN GAMBAR*\n\n" +
                        "Contoh penggunaan:\n\n" +
                        ".pin waifu estetik\n" +
                        ".pin sukuna #10\n\n" +
                        "Reply angka 1 untuk mengambil gambar berikutnya."
                },
                { quoted: m }
            );

            return true;
        }

        // =================================================
        // PARSE #JUMLAH
        // =================================================

        let albumCount = 1;

        const hashMatch = query.match(
            /^(.*?)\s*#(\d+)\s*$/
        );

        if (hashMatch) {
            query = hashMatch[1].trim();

            albumCount = parseInt(
                hashMatch[2],
                10
            );

            if (
                isNaN(albumCount) ||
                albumCount < 1
            ) {
                albumCount = 1;
            }

            if (albumCount > 10) {
                albumCount = 10;
            }
        }

        if (!query) {
            await sock.sendMessage(
                from,
                {
                    text:
                        "Contoh penggunaan:\n.pin sukuna #10"
                },
                { quoted: m }
            );

            return true;
        }

        // =================================================
        // SEARCH IMAGES
        // =================================================

        await sock.sendMessage(
            from,
            {
                react: {
                    text: "🔎",
                    key: m.key
                }
            }
        );

        let images = [];

        try {
            images = await searchPin(
                query,
                25
            );

        } catch (e) {
            log("search error:", e.message);
        }

        if (!images.length) {
            await sock.sendMessage(
                from,
                {
                    text:
                        "❌ Gambar tidak dapat ditemukan.\n" +
                        "Coba gunakan kata kunci lain."
                },
                { quoted: m }
            );

            return true;
        }

        // =================================================
        // CREATE SESSION
        // =================================================

        const newSession = {
            query,
            candidates: images,
            index: 0,
            nextBuf: undefined,
            lastAlbumCount: albumCount
        };

        pendingPin.set(
            key,
            newSession
        );

        // =================================================
        // SEND RESULT
        // =================================================

        try {
            const success =
                albumCount > 1
                    ? await sendPinAlbum(
                        sock,
                        from,
                        m,
                        newSession,
                        albumCount
                    )
                    : await sendPinOne(
                        sock,
                        from,
                        m,
                        newSession,
                        true
                    );

            if (!success) {
                pendingPin.delete(key);

                await sock.sendMessage(
                    from,
                    {
                        text:
                            "❌ Gagal memproses data gambar dari server."
                    },
                    { quoted: m }
                );

            } else {
                await sock.sendMessage(
                    from,
                    {
                        react: {
                            text: "✅",
                            key: m.key
                        }
                    }
                );
            }

        } catch (e) {
            log("send error:", e.message);

            pendingPin.delete(key);

            await sock.sendMessage(
                from,
                {
                    text:
                        "❌ Gagal mengirim gambar.\n\n" +
                        e.message
                },
                { quoted: m }
            );
        }

        return true;
    }

    return false;
}
