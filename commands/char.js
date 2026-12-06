import fs from "fs";

const CHAR_OWNERS_FILE = "./database/charOwners.json";
const cleanNum = (v = "") => String(v).split("@")[0].split(":")[0].replace(/\D/g, "");
const baca = "\u200e".repeat(4000);

function readCharOwners() {
    try {
        if (!fs.existsSync("./database")) fs.mkdirSync("./database", { recursive: true });
        if (!fs.existsSync(CHAR_OWNERS_FILE)) fs.writeFileSync(CHAR_OWNERS_FILE, "{}");
        return JSON.parse(fs.readFileSync(CHAR_OWNERS_FILE, "utf-8"));
    } catch { return {}; }
}
function saveCharOwners(data) {
    fs.writeFileSync(CHAR_OWNERS_FILE, JSON.stringify(data, null, 2));
}

function isMantan(user, char) {
    const list = user?.mantan || user?.exChars || [];
    if (!list.length || !char) return false;
    const charId = String(char.mal_id || "");
    const charName = String(char.name || "").toLowerCase();
    return list.some(e => {
        if (typeof e === "string") return e.toLowerCase() === charName || String(e) === charId;
        return String(e.mal_id || "") === charId || (e.name && String(e.name).toLowerCase() === charName);
    });
}

async function downloadCharImg(img) {
    if (!img) return null;
    const tries = [img, `https://wsrv.nl/?url=${encodeURIComponent(img)}&output=jpg`];
    for (const u of tries) {
        try {
            const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(10000) });
            if (!r.ok) continue;
            const b = Buffer.from(await r.arrayBuffer());
            if (b.length < 2000) continue;
            if (b.slice(0, 10).toString().toLowerCase().includes("<html")) continue;
            return b;
        } catch (e) { console.log("[CHAR IMG ERR]", e.message); }
    }
    return null;
}

// ID / LINK langsung: .char 231943 / .char https://.../character/231943/...
function extractDirectId(query) {
    const q = String(query || "").trim();
    if (/^\d+$/.test(q)) return q;
    const m = q.match(/character\/(\d+)/i);
    if (m) {
        if (/anilist/i.test(q)) return `anilist_${m[1]}`;
        return m[1];
    }
    return null;
}

const jikanCache = new Map();
let lastJikanAt = 0;
async function fetchJikan(url) {
    if (jikanCache.has(url)) return jikanCache.get(url);
    const wait = 1200 - (Date.now() - lastJikanAt);
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    lastJikanAt = Date.now();
    for (let i = 0; i < 3; i++) {
        try {
            const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", "Accept": "application/json" } });
            const txt = await res.text();
            if (txt.trim().startsWith("<") || !res.ok) {
                console.log("[JIKAN]", res.status, url.slice(0, 80));
                await new Promise(r => setTimeout(r, 2000 * (i + 1)));
                continue;
            }
            const json = JSON.parse(txt);
            jikanCache.set(url, json);
            return json;
        } catch (e) {
            await new Promise(r => setTimeout(r, 1000));
        }
    }
    return null;
}

async function searchAniList(nama) {
    try {
        const query = `
        query ($search: String) {
            Page(perPage: 5) {
                characters(search: $search, sort: FAVOURITES_DESC) {
                    id
                    name { full }
                    image { large }
                    description
                    favourites
                    siteUrl
                    age
                    gender
                    dateOfBirth { year month day }
                    media { nodes { title { romaji } } }
                }
            }
        }`;
        const res = await fetch("https://graphql.anilist.co", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({ query, variables: { search: nama } })
        });
        const txt = await res.text();
        if (!res.ok) {
            console.log("[ANILIST 400]", res.status, txt.slice(0, 500));
            return [];
        }
        const json = JSON.parse(txt);
        if (json.errors) {
            console.log("[ANILIST ERR]", JSON.stringify(json.errors).slice(0, 500));
            return [];
        }
        const list = json?.data?.Page?.characters || [];
        return list.map(c => ({
            mal_id: `anilist_${c.id}`,
            name: c.name.full,
            url: c.siteUrl,
            images: { jpg: { image_url: c.image.large } },
            favorites: c.favourites,
            about: (c.description || "").replace(/<[^>]*>/g, "").replace(/\(Source:.*?\)/gi, ""),
            age: c.age, gender: c.gender,
            dob: c.dateOfBirth?.day ? `${c.dateOfBirth.day}/${c.dateOfBirth.month || "?"}${c.dateOfBirth.year ? "/" + c.dateOfBirth.year : ""}` : null,
            anime: (c.media?.nodes || []).map(m => ({ anime: { title: m.title?.romaji } })),
            source: "anilist"
        }));
    } catch (e) { console.log("[ANILIST ERR]", e.message); return []; }
}

async function getCharById(malId) {
    if (String(malId).startsWith("anilist_")) {
        const id = String(malId).replace("anilist_", "");
        try {
            const query = `query ($id: Int) { Character(id: $id) { id name { full } image { large } description favourites siteUrl age gender dateOfBirth { year month day } media { nodes { title { romaji } } } } }`;
            const res = await fetch("https://graphql.anilist.co", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ query, variables: { id: Number(id) } })
            });
            const txt = await res.text();
            if (!res.ok) {
                console.log("[ANILIST BYID 400]", res.status, txt.slice(0, 500));
                return null;
            }
            const json = JSON.parse(txt);
            const c = json?.data?.Character;
            if (!c) return null;
            return {
                mal_id: `anilist_${c.id}`, name: c.name.full, url: c.siteUrl,
                images: { jpg: { image_url: c.image.large } }, favorites: c.favourites,
                about: (c.description || "").replace(/<[^>]*>/g, "").replace(/\(Source:.*?\)/gi, ""),
                age: c.age, gender: c.gender,
                dob: c.dateOfBirth?.day ? `${c.dateOfBirth.day}/${c.dateOfBirth.month || "?"}${c.dateOfBirth.year ? "/" + c.dateOfBirth.year : ""}` : null,
                anime: (c.media?.nodes || []).map(m => ({ anime: { title: m.title?.romaji } }))
            };
        } catch { return null; }
    }
    // LOCAL_CHARS DIHAPUS - langsung ke Jikan, biar gambar fresh, gak pake link mati
    const json = await fetchJikan(`https://api.jikan.moe/v4/characters/${malId}`);
    return json?.data || null;
}

async function searchMAL(nama) {
    // LOCAL_CHARS DIHAPUS - langsung ke AniList / Jikan
    const anilist = await searchAniList(nama.trim());
    if (anilist.length) return anilist;
    const clean = nama.trim();
    const words = clean.split(/\s+/);
    const reversed = [...words].reverse().join(" ");
    const queries = [...new Set([clean, reversed, words[0], words[words.length - 1]])];
    for (const q of queries) {
        const json = await fetchJikan(`https://api.jikan.moe/v4/characters?q=${encodeURIComponent(q)}&limit=10&order_by=favorites&sort=desc`);
        const list = json?.data || [];
        if (!list.length) continue;
        const lowerClean = clean.toLowerCase();
        const lowerReversed = reversed.toLowerCase();
        const exact = list.find(c => c.name.toLowerCase() === lowerClean || c.name.toLowerCase() === lowerReversed || c.name.toLowerCase().includes(lowerClean) || c.name.toLowerCase().includes(lowerReversed));
        if (exact) return [exact];
        if (q === clean) return list;
    }
    return [];
}

function formatChar(char, statusTxt) {
    const about = (char.about || "No synopsis.").replace(/\n+/g, " ").trim().slice(0, 600);
    const anime = char.anime?.[0]?.anime?.title || "Unknown";
    const age = char.age || "Unknown";
    const gender = char.gender || "Unknown";
    const dob = char.dob || "-";
    return `Character has found
────────────────────
Name : *${char.name}*
Age : ${age}

Gender : ${gender}
Date of birth : ${dob}
UID_MAL : ${char.mal_id}
URL_MAL : ${char.url || "-"}
Anime : ${anime}
Favorites : ${char.favorites || 0}
Status : ${statusTxt}
────────────────────\n${baca}
Synopsis Character:

${about}
────────────────────
Mau yang mana?
Reply pesan ini:
1. Lamar
2. Cekpas`;
}

const lastChar = {};

export async function handleCharCommands(sock, from, command, args, text, msg, m, user, senderNumber, updateUserData, readDatabase, quotedText = "") {
    if (command === "char") {
        let query = "";
        if (args && args.length) query = args.join(" ").trim();
        else if (text) query = text.trim();
        query = query.replace(/\*/g, "").trim();
        query = query.replace(/^([.!\/]?\s*char\s+)+/i, "").replace(/^[.!\/]?\s*char$/i, "").trim();
        query = query.replace(/^\.char\s+/i, "").trim();
        console.log("[CHAR] query final:", JSON.stringify(query), "| args:", JSON.stringify(args));
        if (!query) {
            return sock.sendMessage(from, { text: `Masukin nama / ID / link char-nya.\n\nReply pesan botnya:\n1. Lamar\n2. Cekpas` }, { quoted: m });
        }
        if (lastChar[senderNumber] && Date.now() - lastChar[senderNumber] < 2000) {
            return sock.sendMessage(from, { text: "Tunggu 2 detik dulu." }, { quoted: m });
        }
        lastChar[senderNumber] = Date.now();
        try {
            const directId = extractDirectId(query);
            let char = null;
            if (directId) {
                char = await getCharById(directId);
                if (!char) return sock.sendMessage(from, { text: `Char dengan ID ${directId} gak ketemu.` }, { quoted: m });
            } else {
                const results = await searchMAL(query);
                if (!results.length) return sock.sendMessage(from, { text: `*${query}* gak ketemu.` }, { quoted: m });
                char = await getCharById(results[0].mal_id) || results[0];
            }
            const owners = readCharOwners();
            const takenBy = owners[char.mal_id];
            const myPn = cleanNum(m?.key?.participantAlt || senderNumber);
            let statusTxt = "Masih jomblo, bisa dilamar!";
            if (isMantan(user, char)) statusTxt = "Ini mantan lu, gak bisa dilamar lagi!";
            else if (takenBy) statusTxt = cleanNum(takenBy.owner) === myPn ? "Ini pasangan lu sendiri!" : `Udah dilamar sama @${cleanNum(takenBy.owner)}`;
            const txt = formatChar(char, statusTxt);
            const img = char.images?.jpg?.image_url;
            const mentions = takenBy ? [cleanNum(takenBy.owner) + "@s.whatsapp.net"] : [];
            const imgBuf = await downloadCharImg(img);
            if (imgBuf) return sock.sendMessage(from, { image: imgBuf, caption: txt, mentions }, { quoted: m });
            return sock.sendMessage(from, { text: txt + "\n\n_(Gambar gak ke-load, link-nya mati)_", mentions }, { quoted: m });
        } catch (e) {
            console.log("[CHAR ERR]", e);
            return sock.sendMessage(from, { text: `Gagal: ${e.message}` }, { quoted: m });
        }
    }
    if (command === "__REPLY_CHAR__") {
        const pilihan = text.trim();
        const malMatch = (quotedText || "").match(/(?:MAL ID|UID_MAL)\s*:\s*([a-zA-Z0-9_]+)/);
        const malId = malMatch ? malMatch[1] : null;
        if (!malId) return sock.sendMessage(from, { text: "Pesan ini bukan pesan .char. Cari lagi: *.char <nama>*" }, { quoted: m });
        if (!user) return sock.sendMessage(from, { text: "Daftar dulu! *.reg*" }, { quoted: m });
        const char = await getCharById(malId);
        if (!char) return sock.sendMessage(from, { text: "Char gak ketemu." }, { quoted: m });
        const anime = char.anime?.[0]?.anime?.title || "Unknown";
        const myPn = cleanNum(m?.key?.participantAlt || senderNumber);
        if (pilihan === "1") {
            if (isMantan(user, char)) {
                return sock.sendMessage(from, { text: `❌ Gak bisa! *${char.name}* itu mantan lu.\nLu udah putus sama dia, gak bisa dilamar lagi selamanya.\n\nCek mantan: *.mantan*` }, { quoted: m });
            }
            if (user.pasangan) return sock.sendMessage(from, { text: `Lu udah punya pasangan: *${user.pasangan.name}*\nPutus dulu: *.putus*` }, { quoted: m });
            const owners = readCharOwners();
            const takenBy = owners[char.mal_id];
            if (takenBy && cleanNum(takenBy.owner) !== myPn) {
                return sock.sendMessage(from, { text: `Gagal! *${char.name}* udah dilamar duluan sama @${cleanNum(takenBy.owner)}`, mentions: [cleanNum(takenBy.owner) + "@s.whatsapp.net"] }, { quoted: m });
            }
            owners[char.mal_id] = { owner: myPn, name: char.name, anime, takenAt: Date.now() };
            saveCharOwners(owners);
            updateUserData(senderNumber, {
                pasangan: { name: char.name, mal_id: char.mal_id, anime, image: char.images?.jpg?.image_url || "", dilamarAt: Date.now(), affection: 0, lp: 0 },
                char: char.name
            });
            return sock.sendMessage(from, { text: `LAMARAN DITERIMA!\n\nLu sekarang resmi pacaran sama *${char.name}*\n${anime}\n${baca}\nCek: *.lp*\nMain: *.act*` }, { quoted: m });
        }
        if (pilihan === "2") {
            if (isMantan(user, char)) {
                return sock.sendMessage(from, { text: `CEKPAS - ${char.name}\n\nStatus: Ini mantan lu, gak bisa dilamar lagi!\nCek mantan: *.mantan*` }, { quoted: m });
            }
            const owners = readCharOwners();
            const takenBy = owners[char.mal_id];
            if (takenBy) {
                const isMine = cleanNum(takenBy.owner) === myPn;
                return sock.sendMessage(from, {
                    text: `CEKPAS - ${char.name}\n\nStatus: ${isMine ? "Ini pasangan lu sendiri!" : "Udah ada yang punya"}\nPasangan: @${cleanNum(takenBy.owner)}\n${takenBy.anime}\nSejak: ${new Date(takenBy.takenAt).toLocaleDateString("id-ID")}`,
                    mentions: [cleanNum(takenBy.owner) + "@s.whatsapp.net"]
                }, { quoted: m });
            }
            return sock.sendMessage(from, { text: `CEKPAS - ${char.name}\n\nStatus: Masih jomblo, bisa dilamar!\nReply *1* buat lamar dia.` }, { quoted: m });
        }
        return;
    }
    if (["cekpas", "pasangan"].includes(command)) {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "Lu masih jomblo. Cari dulu: *.char <nama>*" }, { quoted: m });
        const p = user.pasangan;
        const lp = p.lp || p.affection || 0;
        const status = lp >= 1000 ? "💍 Nikah" : "💘 Pacaran";
        const txt = `PASANGAN LU\n\n*${p.name}*\n${p.anime}\n${status}\nLP: ${lp}`;
        const imgBuf = await downloadCharImg(p.image);
        if (imgBuf) return sock.sendMessage(from, { image: imgBuf, caption: txt }, { quoted: m });
        return sock.sendMessage(from, { text: txt }, { quoted: m });
    }
}

export const handleCharCommand = handleCharCommands;
export const handleChar = handleCharCommands;
export default handleCharCommands;