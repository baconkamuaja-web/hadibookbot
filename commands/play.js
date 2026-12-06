process.env.PATH = (process.env.HOME || "/root") + "/.deno/bin:" + process.env.PATH;
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { create } from "youtube-dl-exec";
import { execFile } from "child_process";
import { promisify } from "util";
const execFileAsync = promisify(execFile);
const youtubedl = create("./yt-dlp");

const CACHE_DIR = "./database/cache";
const MAX_BYTES = 16 * 1024 * 1024;
const MAX_DOC_BYTES = 100 * 1024 * 1024;
const COMPRESS_TARGET_MB = 15;
const COMPRESS_HD_MB = 64;
const SEARCH_TIMEOUT = 20000;
const UA = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36";

const AUDIO_COMMANDS = ["play", "ytmp3"];
const VIDEO_COMMANDS = ["yt", "ytmp4"];

const KBPS_OPTIONS = [
    { kbps: 64,  label: "64 kbps",  desc: "hemat kuota" },
    { kbps: 128, label: "128 kbps", desc: "standar" },
    { kbps: 320, label: "320 kbps", desc: "paling jernih" },
];
const VIDEO_OPTIONS = [
    { q: "360", label: "360p", desc: "paling kecil, hemat" },
    { q: "480", label: "480p", desc: "standar" },
    { q: "720", label: "720p", desc: "jernih, langsung play" },
    { q: "1080", label: "1080p (1K) HD", desc: "paling jernih, kirim sebagai dokumen biar gak di-kompres WA" },
];

const COOKIE_PATHS = [
    "./commands/www.youtube.com_cookies.txt",
    "./www.youtube.com_cookies.txt",
    "./cookies.txt",
    "./database/cookies.txt",
];

let PO_TOKEN = "";
try { PO_TOKEN = fs.readFileSync("./database/po_token.txt", "utf8").trim(); } catch {}
const log = (tag, ...args) => console.log(`[${tag}]`, ...args);
log("po_token", PO_TOKEN ? "ADA " + PO_TOKEN.slice(0, 10) + "..." : "TIDAK ADA - BAKAL KENA BOT CHECK");

const YTDLP_CLIENTS = PO_TOKEN ? [
    `youtube:player_client=mediaconnect;po_token=${PO_TOKEN}`,
    `youtube:player_client=tv_embedded;po_token=${PO_TOKEN}`,
    `youtube:player_client=mediaconnect;player_skip=webpage;po_token=${PO_TOKEN}`,
] : [
    "youtube:player_client=mediaconnect",
    "youtube:player_client=tv_embedded",
    "youtube:player_client=mediaconnect;player_skip=webpage",
    null,
];

const PIPED_INSTANCES = [
    "https://pipedapi-libre.kavin.rocks",
    "https://pipedapi.drgns.space",
    "https://pipedapi.reallyaweso.me",
    "https://pipedapi.leptons.xyz",
];

const INVIDIOUS_INSTANCES = [
    "https://inv.nadeko.net",
    "https://invidious.privacyredirect.com",
    "https://yt.lemnoslife.com",
];

fs.mkdirSync(CACHE_DIR, { recursive: true });

const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1);
const isValidFile = (p) => fs.existsSync(p) && fs.statSync(p).size > 1000;
const removeFile = (p) => { try { fs.unlinkSync(p); } catch {} };
const cleanFileName = (s) => String(s || "audio").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().replace(/[. ]+$/, "").slice(0, 80) || "audio";
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const withTimeout = (p, ms, label) => Promise.race([
    p,
    new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} timeout (${ms / 1000}s)`)), ms)),
]);

const getCachePath = (ytUrl, isAudio, opt = 0) => {
    const hash = crypto.createHash("md5").update(ytUrl + (isAudio ? "-a" : "-v") + `-opt${opt}`).digest("hex").slice(0, 12);
    if (isAudio && opt) return path.join(CACHE_DIR, `${hash}.mp3`);
    return path.join(CACHE_DIR, `${hash}.${isAudio ? "m4a" : "mp4"}`);
};

const extractId = (input) => {
    try {
        const u = new URL(input);
        if (u.hostname.includes("youtu.be")) return u.pathname.slice(1).split("/")[0];
        if (u.searchParams.get("v")) return u.searchParams.get("v");
        const m = u.pathname.match(/\/(?:shorts|embed|live)\/([\w-]{11})/);
        if (m) return m[1];
    } catch {}
    return null;
};
const toYoutubeUrl = (input) => {
    const id = extractId(input);
    if (id) return `https://www.youtube.com/watch?v=${id}`;
    if (typeof input === "string" && input.startsWith("http")) return input;
    if (typeof input === "string" && input.length === 11) return `https://www.youtube.com/watch?v=${input}`;
    return input;
};
const isYoutubeLink = (s) => /youtube\.com|youtu\.be/.test(s);
const fetchJson = async (url, timeout = 4000) => {
    try {
        const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(timeout) });
        return res.ok ? await res.json() : null;
    } catch (e) { log("fetchJson", "gagal:", url.slice(0, 60), e.message); return null; }
};
const fetchToBuffer = async (url) => {
    try {
        const res = await fetch(url, { headers: { "User-Agent": UA, Referer: "https://www.youtube.com/" }, signal: AbortSignal.timeout(90000) });
        if (!res.ok) { log("fetch", "status", res.status); return null; }
        const buf = Buffer.from(await res.arrayBuffer());
        return buf.length > 1000 ? buf : null;
    } catch (e) { log("fetch", "gagal:", e.message); return null; }
};
const estSizeMB = (durationStr, kbps) => {
    const m = String(durationStr || "").match(/(\d+):(\d+)/);
    if (!m) return null;
    const secs = parseInt(m[1]) * 60 + parseInt(m[2]);
    return ((secs * kbps * 1000 / 8) / 1024 / 1024).toFixed(1);
};

const ytdlpDl = async (ytUrl, isAudio, opt = 0) => {
    const cached = getCachePath(ytUrl, isAudio, opt);
    if (isValidFile(cached)) return fs.readFileSync(cached);
    const cookies = COOKIE_PATHS.find((p) => fs.existsSync(p));
    log("yt-dlp", "cookies:", cookies || "TIDAK ADA", "| opt:", opt, "| po_token:", PO_TOKEN ? "ADA" : "TIDAK ADA");
    const format = isAudio
        ? "bestaudio[ext=m4a]/bestaudio[ext=mp4]/bestaudio/best"
        : opt >= 1080
        ? `bestvideo[ext=mp4][height<=1080]+bestaudio[ext=m4a]/bestvideo[height<=1080]+bestaudio/best[height<=1080]`
        : opt ? `best[ext=mp4][height<=${opt}]/best[ext=mp4]/best` : "18/best[ext=mp4][height<=480]/best[ext=mp4]/best";
    for (const client of YTDLP_CLIENTS) {
        try {
            const opts = {
                output: cached,
                format,
                noPlaylist: true,
                quiet: true,
                noCheckCertificate: true,
                retries: 2,
                jsRuntimes: "deno",
                extractorArgs: client || undefined,
            };
            if (cookies) opts.cookies = cookies;
            if (isAudio && opt) { opts.extractAudio = true; opts.audioFormat = "mp3"; opts.audioQuality = `${opt}K`; opts.postprocessorArgs = "ffmpeg:-threads 2"; }
            if (!isAudio && opt >= 1080) { opts.mergeOutputFormat = "mp4"; opts.postprocessorArgs = "ffmpeg:-threads 2"; }
            await youtubedl(ytUrl, opts);
            if (isValidFile(cached)) return fs.readFileSync(cached);
            for (const ext of [".mp3", ".m4a", ".mp4"]) { if (isValidFile(cached + ext)) return fs.readFileSync(cached + ext); }
        } catch (e) {
            log("yt-dlp", `gagal (client=${client ? client.slice(0, 50) : "default"}):`, String(e.stderr || e.message || e).slice(0, 300));
            removeFile(cached); removeFile(`${cached}.part`);
        }
    }
    return null;
};
const convertToMp3 = async (buffer, kbps) => {
    const uid = `${Date.now()}_${Math.floor(Math.random() * 9999)}`;
    const tmpIn = path.join(CACHE_DIR, `tmp_${uid}.m4a`);
    const tmpOut = path.join(CACHE_DIR, `tmp_${uid}.mp3`);
    try {
        fs.writeFileSync(tmpIn, buffer);
        await execFileAsync("ffmpeg", ["-y", "-threads", "2", "-i", tmpIn, "-vn", "-c:a", "libmp3lame", "-b:a", `${kbps}k`, "-ar", "44100", tmpOut]);
        return fs.readFileSync(tmpOut);
    } catch (e) { log("ffmpeg", "gagal convert, pake buffer asli:", e.message); return buffer; }
    finally { removeFile(tmpIn); removeFile(tmpOut); }
};

const compressVideoToTarget = async (buffer, targetMB = 15, maxHeight = 1080) => {
    const uid = `${Date.now()}_${Math.floor(Math.random() * 9999)}`;
    const tmpIn = path.join(CACHE_DIR, `cmp_in_${uid}.mp4`);
    const tmpOut = path.join(CACHE_DIR, `cmp_out_${uid}.mp4`);
    try {
        fs.writeFileSync(tmpIn, buffer);
        const { stdout } = await execFileAsync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", tmpIn]).catch(() => ({ stdout: "0" }));
        const dur = Math.max(1, parseFloat(stdout) || 0);
        const totalKbps = Math.floor((targetMB * 8 * 1024) / dur);
        const audioKbps = 128;
        const videoKbps = Math.max(400, totalKbps - audioKbps);
        log("compress", `durasi ${dur.toFixed(0)}s, target ${videoKbps}kbps video + ${audioKbps}kbps audio, maxHeight ${maxHeight}`);
        await execFileAsync("ffmpeg", [
            "-y", "-threads", "2", "-i", tmpIn,
            "-vf", `scale=-2:'min(${maxHeight},ih)'`,
            "-c:v", "libx264", "-preset", "veryfast", "-b:v", `${videoKbps}k`, "-maxrate", `${videoKbps}k`, "-bufsize", `${videoKbps * 2}k`,
            "-c:a", "aac", "-b:a", `${audioKbps}k`,
            "-movflags", "+faststart",
            tmpOut
        ]);
        if (!isValidFile(tmpOut)) return buffer;
        const out = fs.readFileSync(tmpOut);
        log("compress", `dari ${mb(buffer.length)}MB -> ${mb(out.length)}MB`);
        return out;
    } catch (e) {
        log("compress", "gagal, pake buffer asli:", e.message.slice(0, 200));
        return buffer;
    } finally { removeFile(tmpIn); removeFile(tmpOut); }
};

const pickPipedStream = (data, isAudio, opt = 0) => {
    if (isAudio) {
        const audios = (data.audioStreams || []).filter((a) => a.mimeType?.includes("mp4")).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
        if (opt) { const target = opt * 1000; audios.sort((a, b) => Math.abs((a.bitrate || 0) - target) - Math.abs((b.bitrate || 0) - target)); return audios[0]?.url; }
        return (audios.find((a) => (a.bitrate || 0) <= 140000) || audios[0])?.url;
    }
    const videos = (data.videoStreams || []).filter((v) => v.mimeType?.includes("mp4") && v.videoOnly === false).sort((a, b) => parseInt(b.quality || 0) - parseInt(a.quality || 0));
    if (opt) return (videos.find((v) => parseInt(v.quality || 999) <= opt) || videos[0])?.url;
    return (videos.find((v) => parseInt(v.quality || 999) <= 480) || videos[0])?.url;
};
const pipedDl = async (id, isAudio, opt = 0) => {
    for (const base of PIPED_INSTANCES) {
        const data = await fetchJson(`${base}/streams/${id}`);
        if (!data || data.error) { log("piped", base, "error"); continue; }
        const url = pickPipedStream(data, isAudio, opt);
        if (!url) continue;
        const buf = await fetchToBuffer(url);
        if (buf) return buf;
    }
    return null;
};

const pickInvidiousStream = (data, isAudio, opt = 0) => {
    if (isAudio) {
        const list = (data.adaptiveFormats || []).filter((f) => f.type?.startsWith("audio/mp4")).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
        if (opt) { const target = opt * 1000; list.sort((a, b) => Math.abs((a.bitrate || 0) - target) - Math.abs((b.bitrate || 0) - target)); }
        return list[0]?.url;
    }
    const streams = data.formatStreams || [];
    if (opt) return (streams.find((f) => f.type?.includes("mp4") && f.qualityLabel?.includes(String(opt))) || streams.find((f) => f.type?.includes("mp4")))?.url;
    return (streams.find((f) => f.type?.includes("mp4") && f.qualityLabel?.includes("480")) || streams.find((f) => f.type?.includes("mp4")))?.url;
};
const invidiousDl = async (id, isAudio, opt = 0) => {
    for (const base of INVIDIOUS_INSTANCES) {
        const data = await fetchJson(`${base}/api/v1/videos/${id}`);
        if (!data) continue;
        const url = pickInvidiousStream(data, isAudio, opt);
        if (!url) continue;
        const buf = await fetchToBuffer(url);
        if (buf) return buf;
    }
    return null;
};
const downloadYt = async (ytUrl, isAudio, opt = 0) => {
    let buf = await ytdlpDl(ytUrl, isAudio, opt);
    if (buf) return buf;
    const id = extractId(ytUrl);
    if (!id) return null;
    log("download", "yt-dlp gagal, coba Piped...");
    buf = await pipedDl(id, isAudio, opt);
    if (buf) { if (isAudio && opt) buf = await convertToMp3(buf, opt); return buf; }
    log("download", "Piped gagal, coba Invidious...");
    buf = await invidiousDl(id, isAudio, opt);
    if (buf && isAudio && opt) buf = await convertToMp3(buf, opt);
    return buf;
};

const toInfoYtdlp = (v) => ({
    title: v.title || "YouTube Audio",
    url: toYoutubeUrl(v.url || v.webpage_url || v.id),
    duration: v.duration ? `${Math.floor(v.duration/60)}:${String(v.duration%60).padStart(2,"0")}` : "-",
    author: v.uploader || v.channel || v.author?.name || "-",
    views: v.view_count || v.views || 0,
    ago: "",
    thumbnail: v.thumbnail || ""
});
const getYtInfo = async (input) => {
    if (isYoutubeLink(input)) {
        const url = toYoutubeUrl(input);
        try {
            const info = await withTimeout(youtubedl(url, { dumpSingleJson: true, noPlaylist: true, quiet: true, noCheckCertificate: true, jsRuntimes: "deno" }), SEARCH_TIMEOUT, "info video");
            return toInfoYtdlp(info);
        } catch {
            return { title: "YouTube Audio", url, duration: "-", author: "-", views: 0, ago: "", thumbnail: "" };
        }
    }
    const res = await withTimeout(youtubedl(`ytsearch1:${input}`, { dumpSingleJson: true, flatPlaylist: true, quiet: true, noCheckCertificate: true, jsRuntimes: "deno" }), SEARCH_TIMEOUT, "pencarian");
    const v = res.entries?.[0];
    return v ? toInfoYtdlp(v) : null;
};
const SEARCH_CACHE_TTL = 10 * 60 * 1000;
const searchCache = new Map();
const searchYt = async (query, limit = 5) => {
    const key = `${query.toLowerCase().trim()}::${limit}`;
    const hit = searchCache.get(key);
    if (hit && Date.now() - hit.t < SEARCH_CACHE_TTL) { log("search", `"${query}" dari cache`); return hit.v; }
    const t0 = Date.now();
    const res = await withTimeout(youtubedl(`ytsearch${limit}:${query}`, { dumpSingleJson: true, flatPlaylist: true, quiet: true, noCheckCertificate: true, jsRuntimes: "deno" }), SEARCH_TIMEOUT, "pencarian");
    log("search", `"${query}" selesai ${Date.now() - t0}ms`);
    const v = (res.entries || []).slice(0, limit).map((x) => toInfoYtdlp(x));
    if (v.length) searchCache.set(key, { v, t: Date.now() });
    return v;
};

const PENDING_TTL = 3 * 60 * 1000;
const pending = new Map();
setInterval(() => {
    const now = Date.now();
    for (const [k, v] of pending) if (now > v.expires) pending.delete(k);
    for (const [k, v] of searchCache) if (now - v.t > SEARCH_CACHE_TTL) searchCache.delete(k);
    for (const [k, v] of metaCache) if (now - v.t > SEARCH_CACHE_TTL) metaCache.delete(k);
}, 60 * 1000).unref();

const getKey = (from, m) => {
    const raw = m?.key?.participant || m?.key?.participantAlt || m?.key?.remoteJid || from;
    return `${from}::${String(raw).split("@")[0].split(":")[0]}`;
};
const unwrap = (message) => message?.ephemeralMessage?.message || message?.viewOnceMessage?.message || message?.viewOnceMessageV2?.message || message;
const getText = (m) => { const x = unwrap(m?.message); return x?.conversation || x?.extendedTextMessage?.text || ""; };
const getQuotedId = (m) => unwrap(m?.message)?.extendedTextMessage?.contextInfo?.stanzaId || null;
const react = async (sock, from, m, emoji) => { try { await sock.sendMessage(from, { react: { text: emoji, key: m.key } }); } catch {} };
const formatList = (query, results, isAudio) => {
    const rows = results.map((v, i) => { const meta = `⏱ ${v.duration} • 👤 ${v.author}`; return isAudio ? `*${i + 1}.* ${v.title}\n${meta}` : `*${i + 1}.* ${v.title}\n${meta}\n🔗 ${v.url}`; });
    return `🔎 *Hasil untuk:* ${query}\n\n${rows.join("\n\n")}\n\n_Reply pesan ini dengan angka 1-${results.length} untuk pilih, lalu pilih kualitas._`;
};

const cleanTrackName = (ytTitle = "", ytAuthor = "") => {
    let t = String(ytTitle).replace(/\(official.*?\)|\[official.*?\]/gi, "").replace(/official\s+(music\s+)?video/gi, "").trim();
    if (t.includes(" - ")) { const [a, ...rest] = t.split(" - "); return { artist: a.trim(), title: rest.join(" - ").trim() }; }
    return { artist: ytAuthor !== "-" ? ytAuthor : "", title: t };
};
const fmtDurMs = (ms) => { const s = Math.floor((Number(ms) || 0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const metaCache = new Map();
const getMusicMeta = async (info) => {
    const cacheKey = toYoutubeUrl(info.url);
    const hit = metaCache.get(cacheKey);
    if (hit) return hit.v;
    const fallback = { album: info.title, artist: info.author, year: "-", duration: info.duration, title: info.title, lyrics: "", artwork: null };
    try {
        const { artist, title } = cleanTrackName(info.title, info.author);
        const query = `${artist} ${title}`.trim() || info.title;
        const data = await fetchJson(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=1`);
        const r = data?.results?.[0];
        let meta = { ...fallback, artist: artist || info.author, title };
        if (r) { meta = { album: r.collectionName || title, artist: r.artistName || meta.artist, year: r.releaseDate ? String(new Date(r.releaseDate).getFullYear()) : "-", duration: r.trackTimeMillis ? fmtDurMs(r.trackTimeMillis) : info.duration, artwork: r.artworkUrl100 ? r.artworkUrl100.replace("100x100", "600x600") : null, title, lyrics: "" }; }
        try { const lyr = await fetchJson(`https://lrclib.net/api/get?artist_name=${encodeURIComponent(meta.artist)}&track_name=${encodeURIComponent(title)}`); if (lyr?.plainLyrics) meta.lyrics = lyr.plainLyrics.trim(); } catch {}
        metaCache.set(cacheKey, { v: meta, t: Date.now() });
        return meta;
    } catch (e) { log("meta", "gagal, pake fallback:", e.message); return fallback; }
};
const thumbOf = (info, meta) => {
    const id = extractId(info.url);
    if (id) return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    if (info.thumbnail) return info.thumbnail;
    if (meta?.artwork) return meta.artwork;
    return null;
};
const buildInfoText = (info, meta, includeLyrics = true) => {
    const lines = [`*${String(meta.title || info.title).toUpperCase()}*`, "", "INFO:"];
    lines.push(`•Album: ${meta.album || info.title}`);
    lines.push(`•Artist: ${meta.artist || info.author}`);
    lines.push(`•Year: ${meta.year || "-"}`);
    lines.push(`•Duration: ${meta.duration || info.duration}`);
    if (includeLyrics && meta.lyrics) lines.push("", meta.lyrics.slice(0, 3200));
    else if (includeLyrics && !meta.lyrics) lines.push("", "Lyrics not found/Gaada.. :l");
    return lines.join("\n");
};
const sendInfoCard = async (sock, from, m, info, meta) => {
    const ytUrl = toYoutubeUrl(info.url);
    const thumbUrl = thumbOf(info, meta);
    const text = `Play Music\nby ${meta.artist || info.author}\n\n🔗 ${ytUrl}\n\n` + buildInfoText(info, meta, true);
    try {
        const thumbBuf = thumbUrl ? await fetchToBuffer(thumbUrl) : null;
        if (thumbBuf) {
            return sock.sendMessage(from, { image: thumbBuf, caption: text }, { quoted: m });
        }
    } catch (e) { console.log("[card] thumb gagal, fallback text:", e.message); }
    return sock.sendMessage(from, { text }, { quoted: m });
};
const sendQualityMenu = async (sock, from, m, info, isAudio) => {
    const meta = isAudio ? await getMusicMeta(info) : null;
    let text = "";
    if (isAudio) {
        text += buildInfoText(info, meta, false) + `\n\n🔗 ${toYoutubeUrl(info.url)}\n\n`;
        text += `🎧 *Pilih kualitas audio:*\n`;
        KBPS_OPTIONS.forEach((o, i) => { const est = estSizeMB(info.duration, o.kbps); text += `${i + 1}. ${o.label} - ~${est ? est + " MB" : "?"} (${o.desc})\n`; });
        text += `\n_Reply pesan ini dengan angka 1-${KBPS_OPTIONS.length}_`;
    } else {
        text += `🎬 *${info.title}*\n⏱ ${info.duration} • 👤 ${info.author}\n🔗 ${toYoutubeUrl(info.url)}\n\n`;
        text += `🎞️ *Pilih kualitas video:*\n`;
        VIDEO_OPTIONS.forEach((o, i) => { text += `${i + 1}. ${o.label} (${o.desc})\n`; });
        text += `\n_Reply pesan ini dengan angka 1-${VIDEO_OPTIONS.length}_`;
    }
    return sock.sendMessage(from, { text }, { quoted: m });
};

const sendMedia = async (sock, from, m, info, isAudio, opt = 0) => {
    const reply = (content) => sock.sendMessage(from, content, { quoted: m });
    const label = isAudio ? `Audio ${opt}kbps` : `Video ${opt}p`;
    const isHD = !isAudio && opt >= 1080;
    const limitBytes = isHD ? MAX_DOC_BYTES : MAX_BYTES;
    const targetMB = isHD ? COMPRESS_HD_MB : COMPRESS_TARGET_MB;

    await react(sock, from, m, "⏳");

    try {
        const dl = downloadYt(info.url, isAudio, opt).catch((e) => { log("download", "error:", e.message); return null; });
        if (isAudio) {
            const meta = await getMusicMeta(info);
            await sendInfoCard(sock, from, m, info, meta);
        }
        const buffer = await dl;
        if (!buffer) {
            await react(sock, from, m, "❌");
            await reply({ text: `❌ Gagal mengunduh ${label}.\nCoba ulangi beberapa saat lagi.` });
            return;
        }
        let finalBuffer = buffer;
        if (buffer.length > limitBytes) {
            if (!isAudio) {
                await react(sock, from, m, "📦");
                finalBuffer = await compressVideoToTarget(buffer, targetMB, opt);
                if (finalBuffer.length > limitBytes) {
                    await react(sock, from, m, "❌");
                    await reply({ text: `❌ Abis dikompres masih ${mb(finalBuffer.length)}MB, kegedean.\nCoba video yang lebih pendek / turun ke 720p.` });
                    return;
                }
            } else {
                await react(sock, from, m, "❌");
                await reply({ text: `❌ File kegedean (${mb(buffer.length)}MB).\nCoba kbps yang lebih kecil (64 kbps).` });
                return;
            }
        }
        await react(sock, from, m, "📤");
        if (isAudio) {
            await reply({ audio: finalBuffer, mimetype: "audio/mpeg", fileName: `${cleanFileName(info.title)}.mp3` });
        } else if (isHD) {
            await reply({ document: finalBuffer, mimetype: "video/mp4", fileName: `${cleanFileName(info.title)} [1080p HD].mp4`, caption: `✅ *Sukses mengunduh:* ${info.title}\n📺 1080p HD - Kirim sebagai dokumen biar gak di-kompres WA\nDownload dulu baru play biar jernih 100%` });
        } else {
            await reply({ video: finalBuffer, mimetype: "video/mp4", fileName: `${cleanFileName(info.title)}.mp4`, caption: `✅ *Sukses mengunduh:* ${info.title}` });
        }
        await react(sock, from, m, "✅");
    } catch (e) {
        console.error(e);
        await react(sock, from, m, "❌");
        await reply({ text: `❌ Gagal: ${e.message}` });
    }
};

export async function handlePlayCommands(sock, from, command, text, msg, m) {
    const isAudio = AUDIO_COMMANDS.includes(command);
    if (!isAudio && !VIDEO_COMMANDS.includes(command)) return;
    const rawText = (text || "").trim();
    const input = rawText.startsWith(".") ? rawText.slice(1 + command.length).trim() : rawText;
    const reply = (content) => sock.sendMessage(from, content, { quoted: m });
    if (!input) return reply({ text: `Contoh penggunaan:\n.${command} judul lagu atau link youtube` });
    const t0 = Date.now();
    try {
        if (!isYoutubeLink(input)) {
            const results = await searchYt(input);
            if (!results.length) { await react(sock, from, m, "❌"); return reply({ text: "Video tidak ditemukan." }); }
            const sent = await reply({ text: formatList(input, results, isAudio) });
            pending.set(getKey(from, m), { stage: "pick", results, isAudio, msgId: sent?.key?.id, expires: Date.now() + PENDING_TTL });
            await react(sock, from, m, "");
            log("play", `list tampil ${Date.now() - t0}ms`);
            return;
        }
        const info = await getYtInfo(input);
        if (!info) { await react(sock, from, m, "❌"); return reply({ text: "Video tidak ditemukan." }); }
        const sentQ = await sendQualityMenu(sock, from, m, info, isAudio);
        pending.set(getKey(from, m), { stage: "quality", info, isAudio, msgId: sentQ?.key?.id, expires: Date.now() + PENDING_TTL });
        await react(sock, from, m, "");
        log("play", `menu kualitas tampil ${Date.now() - t0}ms`);
    } catch (error) {
        console.error(error);
        await react(sock, from, m, "❌");
        reply({ text: `⚠️ Terjadi error internal: ${error.message}` });
    }
}

export async function handlePlayReply(sock, from, m) {
    const key = getKey(from, m);
    const session = pending.get(key);
    if (!session) return false;
    if (Date.now() > session.expires) { pending.delete(key); return false; }
    const quotedId = getQuotedId(m);
    if (!quotedId || (session.msgId && quotedId !== session.msgId)) return false;
    const raw = getText(m).trim();
    if (!/^\d+$/.test(raw)) return false;
    const num = parseInt(raw, 10);
    if (session.stage === "pick") {
        const info = session.results[num - 1];
        if (!info) return false;
        const sentQ = await sendQualityMenu(sock, from, m, info, session.isAudio);
        pending.set(key, { stage: "quality", info, isAudio: session.isAudio, msgId: sentQ?.key?.id, expires: Date.now() + PENDING_TTL });
        await react(sock, from, m, "");
        return true;
    }
    if (session.stage === "quality") {
        const opt = session.isAudio ? KBPS_OPTIONS[num - 1] : VIDEO_OPTIONS[num - 1];
        if (!opt) return false;
        pending.delete(key);
        sendMedia(sock, from, m, session.info, session.isAudio, session.isAudio ? opt.kbps : parseInt(opt.q))
            .then(() => react(sock, from, m, "🌹"))
            .catch((e) => {
                console.error(e);
                react(sock, from, m, "❌");
                sock.sendMessage(from, { text: `⚠️ Terjadi error internal: ${e.message}` }, { quoted: m });
            });
        return true;
    }
    return false;
}