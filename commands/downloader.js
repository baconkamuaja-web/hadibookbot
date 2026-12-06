// commands/downloader.js - .ig .tt .fb .x - pisah dari play.js
import fs from "fs";
import path from "path";
import crypto from "crypto";
import youtubedl from "youtube-dl-exec";
import { execFile } from "child_process";
import { promisify } from "util";
const execFileAsync = promisify(execFile);

const CACHE_DIR = "./database/cache";
const MAX_BYTES = 16 * 1024 * 1024; // video biasa
const MAX_DOC_BYTES = 100 * 1024 * 1024; // dokumen
const MAX_PARALLEL_DL = 1; // pisah antrean dari play.js, biar RAM 2GB aman
const UA = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36";

fs.mkdirSync(CACHE_DIR, { recursive: true });

const log = (tag, ...a) => console.log(`[${tag}]`, ...a);
const mb = (b) => (b / 1024 / 1024).toFixed(1);
const isValidFile = (p) => fs.existsSync(p) && fs.statSync(p).size > 1000;
const removeFile = (p) => { try { fs.unlinkSync(p); } catch {} };
const cleanName = (s) => String(s || "video").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, 80) || "video";

const COOKIE_MAP = {
  ig: ["./commands/www.instagram.com_cookies.txt", "./instagram_cookies.txt", "./cookies.txt", "./database/cookies.txt"],
  tt: ["./commands/www.tiktok.com_cookies.txt", "./tiktok_cookies.txt", "./cookies.txt"],
  fb: ["./commands/www.facebook.com_cookies.txt", "./facebook_cookies.txt", "./cookies.txt"],
  yt: ["./commands/www.youtube.com_cookies.txt", "./cookies.txt"],
};
const getCookies = (kind) => (COOKIE_MAP[kind] || []).find(p => fs.existsSync(p));

let running = 0;
const waiters = [];
const acquire = async () => { if (running < MAX_PARALLEL_DL) { running++; return; } await new Promise(r => waiters.push(r)); };
const release = () => { const n = waiters.shift(); if (n) n(); else running--; };

const detectKind = (url) => {
  const u = url.toLowerCase();
  if (u.includes("instagram.com") || u.includes("instagr.am")) return "ig";
  if (u.includes("tiktok.com") || u.includes("vt.tiktok") || u.includes("vm.tiktok")) return "tt";
  if (u.includes("facebook.com") || u.includes("fb.watch")) return "fb";
  if (u.includes("x.com") || u.includes("twitter.com")) return "x";
  return null;
};

const fetchJson = async (url, opt = {}) => {
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, ...opt.headers }, signal: AbortSignal.timeout(opt.timeout || 10000) });
    return r.ok ? await r.json() : null;
  } catch (e) { log("fetch", e.message.slice(0, 100)); return null; }
};
const fetchBuffer = async (url) => {
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(90000) });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length > 1000 ? buf : null;
  } catch { return null; }
};

// ===== Fallback TikTok via tikwm - tanpa cookies, paling stabil =====
const tikwmDl = async (url) => {
  const j = await fetchJson(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`);
  const d = j?.data;
  if (!d) return null;
  // utamakan no-watermark, kalo gak ada pake play biasa
  const videoUrl = d.play || d.wmplay || d.hdplay;
  if (!videoUrl) return null;
  // kalo foto / slide, ambil images
  if (d.images?.length) return { type: "images", images: d.images, music: d.music, title: d.title || "TikTok" };
  const buf = await fetchBuffer(videoUrl);
  if (!buf) return null;
  return { type: "video", buffer: buf, title: d.title || "TikTok", author: d.author?.nickname || d.author?.unique_id || "-" };
};

// ===== yt-dlp - andalan utama IG / FB / X =====
const ytdlpDl = async (url, kind) => {
  const hash = crypto.createHash("md5").update(url + kind).digest("hex").slice(0, 12);
  const out = path.join(CACHE_DIR, `dl_${hash}.mp4`);
  if (isValidFile(out)) return { type: "video", buffer: fs.readFileSync(out), title: "Video" };
  const cookies = getCookies(kind);
  log("ytdlp", kind, "cookies:", cookies || "TIDAK ADA");
  try {
    const opts = {
      output: out, format: "best[ext=mp4]/best", noPlaylist: true, quiet: true,
      noCheckCertificate: true, retries: 2,
      jsRuntimes: `node:${process.execPath}`, remoteComponents: "ejs:github",
    };
    if (cookies) opts.cookies = cookies;
    // IG butuh impersonate, kalo gak sering 403
    if (kind === "ig") opts.extractorArgs = "instagram:impersonate=chrome";
    await youtubedl(url, opts);
    if (isValidFile(out)) return { type: "video", buffer: fs.readFileSync(out), title: "Video" };
    for (const ext of [".mp4", ".jpg", ".webp", ".mp3"]) {
      if (isValidFile(out + ext)) return { type: "video", buffer: fs.readFileSync(out + ext), title: "Video" };
    }
  } catch (e) {
    log("ytdlp", "gagal:", String(e.stderr || e.message || e).slice(0, 250));
    removeFile(out); removeFile(out + ".part");
  }
  return null;
};

// ===== Kompres kalo > 16MB tapi masih video biasa =====
const compressTo = async (buffer, targetMB = 15) => {
  const uid = `${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  const tmpIn = path.join(CACHE_DIR, `dl_in_${uid}.mp4`);
  const tmpOut = path.join(CACHE_DIR, `dl_out_${uid}.mp4`);
  try {
    fs.writeFileSync(tmpIn, buffer);
    const { stdout } = await execFileAsync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", tmpIn]).catch(() => ({ stdout: "0" }));
    const dur = Math.max(1, parseFloat(stdout) || 0);
    const totalKbps = Math.floor((targetMB * 8 * 1024) / dur);
    const videoKbps = Math.max(400, totalKbps - 128);
    await execFileAsync("ffmpeg", ["-y", "-threads", "2", "-i", tmpIn, "-c:v", "libx264", "-preset", "veryfast", "-b:v", `${videoKbps}k`, "-maxrate", `${videoKbps}k`, "-bufsize", `${videoKbps * 2}k`, "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", tmpOut]);
    if (!isValidFile(tmpOut)) return buffer;
    return fs.readFileSync(tmpOut);
  } catch { return buffer; } finally { removeFile(tmpIn); removeFile(tmpOut); }
};

export async function handleDownloaderCommands(sock, from, command, text, msg, m) {
  const raw = (text || "").trim();
  // text di router lu itu full ".ig <link>", jadi ambil argumennya
  const input = raw.startsWith(".") ? raw.slice(1 + command.length).trim() : raw;
  const reply = (c) => sock.sendMessage(from, c, { quoted: m });
  if (!input) return reply({ text: `Contoh:\n.${command} https://www.instagram.com/reel/xxx/\n.${command} https://www.tiktok.com/@xxx/video/xxx` });
  const url = input.split(/\s+/)[0];
  const kind = detectKind(url);
  if (!kind) return reply({ text: `❌ Link gak dikenal.\nDukung: Instagram, TikTok, Facebook, X` });
  if (command === "ig" && kind !== "ig") return reply({ text: `❌ Ini bukan link IG.\nPake .tt buat TikTok.` });
  if ((command === "tt" || command === "tiktok") && kind !== "tt") return reply({ text: `❌ Ini bukan link TikTok.\nPake .ig buat IG.` });

  const prog = await reply({ text: `⏳ *Lagi downloading...*\n\n🔗 ${url}\n\nSabar ya...` });
  const edit = (t) => sock.sendMessage(from, { text: t, edit: prog.key }).catch(() => {});

  try {
    await acquire();
    let res = null;
    // TikTok: coba tikwm dulu (paling stabil, tanpa cookies), baru yt-dlp
    if (kind === "tt") {
      res = await tikwmDl(url);
      if (!res) { log("dl", "tikwm gagal, coba yt-dlp"); res = await ytdlpDl(url, kind); }
    } else {
      res = await ytdlpDl(url, kind);
    }
    release();

    if (!res) { await edit(`❌ Gagal download.\n\nIG biasanya butuh cookies, cek file:\n./commands/www.instagram.com_cookies.txt\n\nKalo udah expired, export ulang dari Chrome.`); return; }

    // TikTok foto / slide
    if (res.type === "images") {
      await edit(`✅ *Done!* TikTok Slide (${res.images.length} foto)`);
      for (const img of res.images.slice(0, 10)) {
        const buf = await fetchBuffer(img);
        if (buf) await sock.sendMessage(from, { image: buf, caption: res.title }, { quoted: m });
      }
      return;
    }

    let buf = res.buffer;
    const title = cleanName(res.title || `${kind.toUpperCase()} Video`);
    // >100MB tolak, 16-100MB kirim dokumen biar gak di-kompres WA (sama kayak 1080p)
    if (buf.length > MAX_DOC_BYTES) { await edit(`❌ File kegedean (${mb(buf.length)}MB > 100MB).`); return; }
    if (buf.length > MAX_BYTES && buf.length <= MAX_DOC_BYTES) {
      await edit(`📦 File ${mb(buf.length)}MB, lagi dikirim sebagai dokumen biar jernih...`);
      await reply({ document: buf, mimetype: "video/mp4", fileName: `${title}.mp4`, caption: `✅ *Sukses:* ${title}` });
    } else {
      // coba kompres dikit kalo mepet 16MB, biar bisa jadi video biasa
      if (buf.length > MAX_BYTES * 0.9) buf = await compressTo(buf, 15);
      if (buf.length > MAX_BYTES) {
        await reply({ document: buf, mimetype: "video/mp4", fileName: `${title}.mp4`, caption: `✅ *Sukses:* ${title}` });
      } else {
        await reply({ video: buf, mimetype: "video/mp4", fileName: `${title}.mp4`, caption: `✅ *Sukses:* ${title}` });
      }
    }
    await edit(`✅ *Done!* ${title}`);
  } catch (e) {
    release();
    console.error(e);
    await edit(`❌ Gagal: ${e.message}`);
  }
}