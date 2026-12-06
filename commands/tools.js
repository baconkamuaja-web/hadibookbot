import { downloadMediaMessage } from "@whiskeysockets/baileys";
import { exec } from "child_process";
import fs from "fs";
import path from "path";
import sharp from "sharp";

const DB_DIR = "./database";
const DB_FILE = path.join(DB_DIR, "database.json");
const readDB = () => { try { return JSON.parse(fs.readFileSync(DB_FILE, "utf-8")); } catch { return {}; } };
const rupiah = (n) => Math.floor(Number(n) || 0).toLocaleString("id-ID");

const downloadImg = async (url) => {
    try {
        const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36", "Accept": "image/*,*/*", "Referer": "https://www.google.com/" } });
        if (!r.ok) throw new Error("status " + r.status);
        return Buffer.from(await r.arrayBuffer());
    } catch {
        try {
            const r2 = await fetch(`https://wsrv.nl/?url=${encodeURIComponent(url)}&output=jpg`, { headers: { "User-Agent": "Mozilla/5.0" } });
            if (!r2.ok) return null;
            return Buffer.from(await r2.arrayBuffer());
        } catch { return null; }
    }
};

// NOTE: .pin sudah dipindah ke commands/pinsearch.js (handlePinCommand)

const getQuotedTarget = (from, msg) => {
    const qInfo = msg.extendedTextMessage?.contextInfo;
    if (!qInfo) return null;
    return { key: { remoteJid: from, id: qInfo.stanzaId, participant: qInfo.participantAlt || qInfo.participant }, message: qInfo.quotedMessage };
};
const unwrap = (message) => message?.ephemeralMessage?.message || message?.viewOnceMessage?.message || message?.viewOnceMessageV2?.message || message;

const escapeXml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const wrapQc = (s, max = 24) => {
    const words = String(s || "").split(/\s+/).filter(Boolean);
    const lines = []; let line = "";
    for (let w of words) {
        while (w.length > max) { lines.push(w.slice(0, max)); w = w.slice(max); }
        if ((line + " " + w).trim().length > max) { lines.push(line.trim()); line = w; }
        else line += " " + w;
    }
    if (line.trim()) lines.push(line.trim());
    return lines;
};

const formatUptime = (ms) => {
    const totalSec = Math.floor(ms / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const min = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (d > 0) return `${d} hari ${h} jam ${min} menit ${s} detik`;
    if (h > 0) return `${h} jam ${min} menit ${s} detik`;
    if (min > 0) return `${min} menit ${s} detik`;
    return `${s} detik`;
};

const handleQc = async (sock, from, m, msg, text) => {
    const q = getQuotedTarget(from, msg);
    let targetText = text.replace(/^\.qc\s*/i, "").trim();
    let senderName = m.pushName || "User";
    if (!targetText && q?.message) {
        targetText = q.message.conversation || q.message.extendedTextMessage?.text || q.message.imageMessage?.caption || " ";
    }
    if (!targetText) { await sock.sendMessage(from, { text: "Contoh: .qc halo\nAtau reply chat orang + .qc" }, { quoted: m }); return; }
    const lines = wrapQc(targetText, 24);
    const lineH = 34;
    const w = 520;
    const h = 90 + lines.length * lineH;
    const texts = lines.map((l, i) => `<text x="110" y="${88 + i * lineH}" font-family="sans-serif" font-size="28" font-weight="600" fill="#fff">${escapeXml(l)}</text>`).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" rx="22" fill="#1f2937"/><circle cx="58" cy="58" r="32" fill="#4b5563"/><text x="58" y="68" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="700" fill="#fff">${escapeXml(senderName.slice(0, 1).toUpperCase())}</text><text x="110" y="48" font-family="sans-serif" font-size="24" font-weight="700" fill="#60a5fa">${escapeXml(senderName)}</text>${texts}</svg>`;
    try {
        const buf = await sharp(Buffer.from(svg)).png().toBuffer();
        const sticker = await sharp(buf).webp({ quality: 90 }).toBuffer();
        await sock.sendMessage(from, { sticker }, { quoted: m });
    } catch (e) {
        await sock.sendMessage(from, { text: "❌ Gagal bikin .qc: " + e.message }, { quoted: m });
    }
};

const execPromise = (cmd) => new Promise((res) => exec(cmd, { timeout: 60000 }, (e, stdout, stderr) => res({ e, stdout, stderr })));

// ===== .hd : perjelas + perbesar foto (lokal pakai sharp, tanpa API) =====
const HD_TARGET_SIDE = 2048;
const HD_MAX_SCALE = 3;
const HD_MAX_INPUT = 2560;

const enhanceHd = async (media) => {
    const base = await sharp(media, { limitInputPixels: 50e6 })
        .rotate()
        .resize({ width: HD_MAX_INPUT, height: HD_MAX_INPUT, fit: "inside", withoutEnlargement: true })
        .toBuffer({ resolveWithObject: true });
    const { width, height } = base.info;
    const scale = Math.min(HD_MAX_SCALE, Math.max(1, HD_TARGET_SIDE / Math.max(width, height)));
    const outW = Math.round(width * scale);
    const outH = Math.round(height * scale);
    let pipe = sharp(base.data);
    if (scale > 1) pipe = pipe.resize(outW, outH, { kernel: "lanczos3" });
    const out = await pipe
        .sharpen({ sigma: scale > 1 ? 1.2 : 0.8, m1: 0.8, m2: 2.5 })
        .modulate({ saturation: 1.08 })
        .linear(1.05, -5)
        .jpeg({ quality: 92, mozjpeg: true })
        .toBuffer();
    return { buffer: out, width: outW, height: outH, scale };
};

export async function handleToolCommands(sock, from, command, text, msg, m, startTime, OWNER_NUMBERS, senderNumber, senderJid, ownerCheck) {
    if (command === "ping") {
        const t0 = Date.now();
        const msgTime = Number(m?.messageTimestamp) * 1000;
        const latency = msgTime ? Math.max(0, t0 - msgTime) : 0;
        const bootTime = startTime || t0;
        const uptimeMs = t0 - bootTime;
        const onSejak = new Date(bootTime).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
        await sock.sendMessage(from, {
            text: `🏓 *Pong!*\n\n⚡ *Kecepatan Respon:* ${latency}ms\n🕒 *Proses:* ${Date.now() - t0}ms\n⏱️ *Uptime:* ${formatUptime(uptimeMs)}\n📅 *On Sejak:* ${onSejak} WIB\n\n\`Don't Chat Bot\``
        }, { quoted: m });
        return;
    }
    if (command === "qc") { await handleQc(sock, from, m, msg, text); return; }
    if (command === "calc") {
        const expr = text.replace(/^\.calc\s*/i, "").trim();
        if (!expr) { await sock.sendMessage(from, { text: "Contoh: .calc 2+2*3" }, { quoted: m }); return; }
        try {
            if (!/^[0-9+\-*/().\s]+$/.test(expr)) throw new Error("invalid");
            const result = Function(`"use strict"; return (${expr})`)();
            await sock.sendMessage(from, { text: `🧮 ${expr} = *${result}*` }, { quoted: m });
        } catch { await sock.sendMessage(from, { text: "❌ Kalkulasi gak valid" }, { quoted: m }); }
        return;
    }

    // ===== .saud / .s aud / .s -longaudio : STICKER ADA SUARA =====
    // FIX: output harus .webp (bukan .mp4), video libwebp + audio libopus
    // Kalo kirim .mp4 sebagai sticker, WA bakal error "Tidak bisa melihat informasi stiker"
    if (command === "saud" || command === "s-aud" || (command === "s" && /\b(aud|longaudio|-longaudio|saud)\b/i.test(text || ""))) {
        try {
            const q = getQuotedTarget(from, msg);
            let targetMsg = null;
            let isAudioOnly = false;

            if (q?.message) {
                const real = unwrap(q.message);
                if (real?.videoMessage) targetMsg = { key: q.key, message: { videoMessage: real.videoMessage } };
                else if (real?.audioMessage) { targetMsg = { key: q.key, message: { audioMessage: real.audioMessage } }; isAudioOnly = true; }
                else if (real?.documentMessage && /video|mp4|audio|opus|mpeg/i.test(real.documentMessage.mimetype || "")) {
                    targetMsg = { key: q.key, message: { documentMessage: real.documentMessage } };
                    if (/audio|opus|mpeg/i.test(real.documentMessage.mimetype || "")) isAudioOnly = true;
                }
            }
            if (!targetMsg) {
                const myReal = unwrap(msg);
                if (myReal?.videoMessage) targetMsg = m;
                else if (myReal?.audioMessage) { targetMsg = m; isAudioOnly = true; }
                else if (myReal?.documentMessage && /video|mp4|audio/i.test(myReal.documentMessage.mimetype || "")) targetMsg = m;
            }
            if (!targetMsg) { await sock.sendMessage(from, { text: "Reply video / audio / VN + .saud\nAtau kirim video / audio dengan caption .saud\n\nContoh:\n*.saud* - sticker video ada suara\n*.s aud* - sama aja\n*.s -longaudio* - sama aja" }, { quoted: m }); return; }

            const media = await downloadMediaMessage(targetMsg, "buffer", {});
            if (!media) { await sock.sendMessage(from, { text: "❌ Gagal download media" }, { quoted: m }); return; }

            await sock.sendMessage(from, { text: "⏳ Lagi bikin sticker aud..." }, { quoted: m });

            const tmpDir = "./database/tmp";
            if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
            const uid = Date.now() + "_" + Math.floor(Math.random() * 9999);
            const inFile = path.join(tmpDir, `${uid}_saud_in`);
            const outFile = path.join(tmpDir, `${uid}_saud_out.webp`);
            fs.writeFileSync(inFile, media);

            let cmd = "";
            if (isAudioOnly) {
                // Audio doang (VN / lagu) -> bikin video item 512x512 biar bisa jadi sticker, audio tetep dipertahanin
                cmd = `ffmpeg -y -f lavfi -i "color=c=0x1a1a1a:s=512x512:d=30" -i "${inFile}" -t 30 -map 0:v:0 -map 1:a:0 -filter:v "fps=15,format=yuv420p" -c:v libwebp -q:v 65 -loop 0 -c:a libopus -b:a 128k -shortest -vsync 0 "${outFile}"`;
            } else {
                // Video -> BG BLUR kaya .s biasa, TAPI AUDIO DIPERTAHANIN (tanpa -an)
                // -t 30 = boleh sampe 30 detik, bukan 7 detik kaya .s biasa
                // Video = libwebp, Audio = libopus, Output = .webp (WA baru bisa baca)
                cmd = `ffmpeg -y -i "${inFile}" -t 30 -filter_complex "[0:v]split[a][b];[a]scale=512:512:force_original_aspect_ratio=increase,crop=512:512,gblur=sigma=25[bg];[b]scale=512:512:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,fps=15[v]" -map "[v]" -map 0:a? -c:v libwebp -q:v 65 -loop 0 -preset picture -c:a libopus -b:a 128k -shortest -vsync 0 "${outFile}"`;
            }

            const { e, stderr } = await execPromise(cmd);
            if (e || !fs.existsSync(outFile)) {
                console.log("[saud ffmpeg fail]", stderr?.slice(0, 800));
                // Fallback simpel: tanpa BG blur, tapi tetep WebP + ada audio
                const cmd2 = `ffmpeg -y -i "${inFile}" -t 30 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2,fps=15" -c:v libwebp -q:v 60 -loop 0 -c:a libopus -b:a 128k -shortest -vsync 0 "${outFile}"`;
                const r2 = await execPromise(cmd2);
                if (r2.e || !fs.existsSync(outFile)) {
                    console.log("[saud fallback fail]", r2.stderr?.slice(0, 800));
                    throw new Error("ffmpeg gagal, cek ffmpeg ke-install gak + support libwebp/libopus");
                }
            }

            const stickerBuf = fs.readFileSync(outFile);
            await sock.sendMessage(from, { sticker: stickerBuf }, { quoted: m });

            try { fs.unlinkSync(inFile); } catch {}
            try { fs.unlinkSync(outFile); } catch {}
        } catch (e) { await sock.sendMessage(from, { text: "❌ Gagal bikin .saud: " + e.message }, { quoted: m }); }
        return;
    }

    // ===== .s - FIX BG: foto/video pake BG BLUR sesuai foto, bukan item lagi =====
    if (command === "s") {
        try {
            const q = getQuotedTarget(from, msg);
            let targetMsg = null;
            let isVideo = false;

            if (q?.message) {
                const real = unwrap(q.message);
                if (real?.videoMessage) {
                    targetMsg = { key: q.key, message: { videoMessage: real.videoMessage } };
                    isVideo = true;
                } else if (real?.imageMessage) {
                    targetMsg = { key: q.key, message: { imageMessage: real.imageMessage } };
                } else if (real?.documentMessage && /gif|video|mp4/i.test(real.documentMessage.mimetype || "")) {
                    targetMsg = { key: q.key, message: { documentMessage: real.documentMessage } };
                    isVideo = true;
                } else if (real?.stickerMessage?.isAnimated) {
                    targetMsg = { key: q.key, message: { stickerMessage: real.stickerMessage } };
                    isVideo = true;
                } else if (real?.stickerMessage) {
                    targetMsg = { key: q.key, message: { stickerMessage: real.stickerMessage } };
                }
            }
            if (!targetMsg) {
                const myReal = unwrap(msg);
                if (myReal?.videoMessage) {
                    targetMsg = m;
                    isVideo = true;
                } else if (myReal?.imageMessage) {
                    targetMsg = m;
                } else if (myReal?.documentMessage && /gif|video|mp4/i.test(myReal.documentMessage.mimetype || "")) {
                    targetMsg = m;
                    isVideo = true;
                }
            }

            if (!targetMsg) { await sock.sendMessage(from, { text: "Reply foto / gif / video + .s\nAtau kirim foto / gif / video dengan caption .s" }, { quoted: m }); return; }

            const media = await downloadMediaMessage(targetMsg, "buffer", {});
            if (!media) { await sock.sendMessage(from, { text: "❌ Gagal download media" }, { quoted: m }); return; }

            // ===== FOTO: BG BLUR NGIKUTIN FOTO =====
            if (!isVideo) {
                const bg = await sharp(media).rotate().resize(512, 512, { fit: "cover" }).blur(25).toBuffer();
                const fg = await sharp(media).rotate().resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
                const sticker = await sharp(bg).composite([{ input: fg }]).webp({ quality: 80 }).toBuffer();
                await sock.sendMessage(from, { sticker }, { quoted: m });
                return;
            }

            // ===== GIF / VIDEO: BG BLUR NGIKUTIN VIDEO =====
            await sock.sendMessage(from, { text: "⏳ Lagi bikin stiker gerak..." }, { quoted: m });

            const tmpDir = "./database/tmp";
            if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
            const uid = Date.now() + "_" + Math.floor(Math.random() * 9999);
            const inFile = path.join(tmpDir, `${uid}_in.mp4`);
            const outFile = path.join(tmpDir, `${uid}_out.webp`);
            fs.writeFileSync(inFile, media);

            const cmd = `ffmpeg -y -i "${inFile}" -t 7 -filter_complex "[0:v]split[a][b];[a]scale=512:512:force_original_aspect_ratio=increase,crop=512:512,gblur=sigma=25[bg];[b]scale=512:512:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,fps=15" -c:v libwebp -lossless 0 -compression_level 6 -q:v 65 -loop 0 -preset picture -an -vsync 0 "${outFile}"`;
            const { e, stderr } = await execPromise(cmd);
            if (e || !fs.existsSync(outFile)) {
                console.log("[s ffmpeg fail]", stderr?.slice(0, 500));
                const cmd2 = `ffmpeg -y -i "${inFile}" -t 7 -filter_complex "[0:v]split[a][b];[a]scale=512:512:force_original_aspect_ratio=increase,crop=512:512,gblur=sigma=25[bg];[b]scale=512:-1:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,fps=12" -c:v libwebp -q:v 60 -loop 0 -an "${outFile}"`;
                const r2 = await execPromise(cmd2);
                if (r2.e || !fs.existsSync(outFile)) throw new Error("ffmpeg gagal, cek ffmpeg ke-install gak di Pterodactyl");
            }

            let sticker = fs.readFileSync(outFile);
            if (sticker.length > 450 * 1024) {
                const outFile2 = path.join(tmpDir, `${uid}_out2.webp`);
                const cmd3 = `ffmpeg -y -i "${inFile}" -t 6 -filter_complex "[0:v]split[a][b];[a]scale=420:420:force_original_aspect_ratio=increase,crop=420:420,gblur=sigma=20[bg];[b]scale=420:420:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,fps=10" -c:v libwebp -lossless 0 -compression_level 6 -q:v 45 -loop 0 -preset picture -an -vsync 0 "${outFile2}"`;
                await execPromise(cmd3);
                if (fs.existsSync(outFile2)) sticker = fs.readFileSync(outFile2);
                try { fs.unlinkSync(outFile2); } catch {}
            }

            await sock.sendMessage(from, { sticker }, { quoted: m });

            try { fs.unlinkSync(inFile); } catch {}
            try { fs.unlinkSync(outFile); } catch {}
        } catch (e) { await sock.sendMessage(from, { text: "❌ Gagal bikin stiker gerak: " + e.message }, { quoted: m }); }
        return;
    }

    if (command === "toimg") {
        try {
            const q = getQuotedTarget(from, msg);
            if (!q?.message?.stickerMessage) { await sock.sendMessage(from, { text: "Reply stiker + .toimg" }, { quoted: m }); return; }
            const media = await downloadMediaMessage({ key: q.key, message: q.message }, "buffer", {});
            const img = await sharp(media).png().toBuffer();
            await sock.sendMessage(from, { image: img }, { quoted: m });
        } catch (e) { await sock.sendMessage(from, { text: "❌ Gagal .toimg: " + e.message }, { quoted: m }); }
        return;
    }

    if (command === "hd") {
        try {
            const asDoc = /^(doc|file|dokumen)$/i.test((text || "").replace(/^\.hd\s*/i, "").trim());
            const q = getQuotedTarget(from, msg);
            let targetMsg = null;
            if (q?.message) {
                const real = unwrap(q.message);
                if (real?.imageMessage) {
                    targetMsg = { key: q.key, message: { imageMessage: real.imageMessage } };
                } else if (real?.stickerMessage && !real.stickerMessage.isAnimated) {
                    targetMsg = { key: q.key, message: { stickerMessage: real.stickerMessage } };
                }
            }
            if (!targetMsg && unwrap(msg)?.imageMessage) targetMsg = m;
            if (!targetMsg) {
                await sock.sendMessage(from, { text: "Reply foto + .hd\nAtau kirim foto dengan caption .hd\n\nTambah *doc* (.hd doc) buat kirim hasil sebagai file, biar resolusinya gak dikompres WhatsApp." }, { quoted: m });
                return;
            }
            const media = await downloadMediaMessage(targetMsg, "buffer", {});
            if (!media || !media.length) { await sock.sendMessage(from, { text: "❌ Gagal download foto" }, { quoted: m }); return; }
            const { buffer, width, height, scale } = await enhanceHd(media);
            const caption = `✅ HD (${width}x${height}${scale > 1 ? `, ${scale.toFixed(1)}x` : ""})`;
            if (asDoc) {
                await sock.sendMessage(from, { document: buffer, mimetype: "image/jpeg", fileName: `hd_${Date.now()}.jpg`, caption }, { quoted: m });
            } else {
                await sock.sendMessage(from, { image: buffer, caption }, { quoted: m });
            }
        } catch (e) {
            console.log("[hd]", e);
            await sock.sendMessage(from, { text: "❌ Gagal .hd: " + e.message }, { quoted: m });
        }
        return;
    }

    if (command === "brat") {
        let bratText = (text || "").replace(/^\.brat\s*/i, "").trim();
        if (!bratText && msg?.extendedTextMessage?.contextInfo?.quotedMessage) {
            const qm = msg.extendedTextMessage.contextInfo.quotedMessage;
            bratText = (qm.conversation || qm.extendedTextMessage?.text || qm.imageMessage?.caption || "").trim();
        }
        if (!bratText) {
            await sock.sendMessage(from, { text: "Contoh: .brat aku capek bgt" }, { quoted: m });
            return;
        }
        try {
            const q = encodeURIComponent(bratText.slice(0, 100)).replace(/%20/g, "+");
            const apis = [
                `https://api.siputzx.my.id/api/m/brat?text=${q}`,
                `https://api.zenzxz.my.id/api/maker/brat?text=${q}`,
                `https://brat.siputzx.my.id/api/brat?text=${q}`,
            ];
            const fetchFast = async (url) => {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 15000);
                try {
                    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: ctrl.signal });
                    if (!r.ok) throw new Error("status " + r.status);
                    const b = Buffer.from(await r.arrayBuffer());
                    if (b.length < 1000) throw new Error("gambar kosong");
                    if (b.slice(0, 12).toString().toLowerCase().includes("<html")) throw new Error("bukan gambar");
                    return b;
                } finally { clearTimeout(timer); }
            };
            let buf = null;
            try { buf = await Promise.any(apis.map(fetchFast)); } catch { buf = null; }
            let sticker;
            if (buf) {
                sticker = await sharp(buf).webp({ quality: 80 }).toBuffer();
            } else {
                const raw = bratText.slice(0, 80);
                let lines = [];
                for (const w of raw.split(/\s+/).filter(Boolean)) {
                    if (w.length > 10) {
                        for (let i = 0; i < w.length; i += 10) lines.push(w.slice(i, i + 10));
                    } else lines.push(w);
                }
                if (lines.length > 6) lines = lines.slice(0, 6);
                const longest = Math.max(...lines.map(l => l.length), 1);
                let fontSize = 130;
                while (longest * fontSize * 0.45 > 472 && fontSize > 30) fontSize -= 4;
                const lineHeight = Math.round(fontSize * 1.05);
                const texts = lines.map((line, i) =>
                    `<text x="20" y="${20 + i * lineHeight + fontSize}" font-family="Arial Narrow, Liberation Sans Narrow, Helvetica, sans-serif" font-size="${fontSize}" font-weight="500" fill="black">${escapeXml(line)}</text>`
                ).join("");
                const svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#FFFFFF"/>${texts}</svg>`;
                sticker = await sharp(Buffer.from(svg)).webp({ quality: 90 }).toBuffer();
            }
            await sock.sendMessage(from, { sticker }, { quoted: m });
        } catch (e) {
            console.log("brat err", e.message);
            await sock.sendMessage(from, { text: "❌ Gagal brat: " + e.message }, { quoted: m });
        }
        return;
    }
    if (command === "smeme") {
    const raw = text.replace(/^\.smeme\s*/i, "").trim();
    if (!raw) {
        await sock.sendMessage(from, { text: "Contoh:\nReply foto + .smeme teks atas | teks bawah\nReply foto + .smeme cuma atas" }, { quoted: m });
        return;
    }
    try {
        const q = getQuotedTarget(from, msg);
        let targetMsg = null;
        if (q?.message && (q.message.imageMessage || q.message.videoMessage || q.message.stickerMessage)) targetMsg = { key: q.key, message: q.message };
        else if (msg.imageMessage || msg.videoMessage) targetMsg = m;
        if (!targetMsg) { await sock.sendMessage(from, { text: "Reply foto / video + .smeme teks atas | teks bawah" }, { quoted: m }); return; }
        const media = await downloadMediaMessage(targetMsg, "buffer", {});
        if (!media) { await sock.sendMessage(from, { text: "❌ Gagal download media" }, { quoted: m }); return; }

        // ===== FIX EMOJI: pisahin emoji dari teks, jangan render pake SVG =====
        const emojiRegex = /\p{Extended_Pictographic}/gu;
        const getEmojis = (s) => [...String(s || "").matchAll(emojiRegex)].map(x => x[0]);
        const stripEmojis = (s) => String(s || "").replace(emojiRegex, "").replace(/\s+/g, " ").trim();
        const emojiToCode = (em) => [...em].map(c => c.codePointAt(0).toString(16)).join("-");
        const fetchEmojiPng = async (em) => {
            try {
                const code = emojiToCode(em);
                const url = `https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/${code}.png`;
                const r = await fetch(url);
                if (!r.ok) return null;
                const buf = Buffer.from(await r.arrayBuffer());
                return await sharp(buf).resize(64, 64).png().toBuffer();
            } catch { return null; }
        };

        const parts = raw.split("|").map(s => s.trim());
        const topTextRaw = parts[0] || "";
        const bottomTextRaw = parts[1] || "";
        // Teks tanpa emoji, biar SVG gak rusak
        const topText = stripEmojis(topTextRaw);
        const bottomText = stripEmojis(bottomTextRaw);
        const topEmojis = getEmojis(topTextRaw);
        const bottomEmojis = getEmojis(bottomTextRaw);

        const wrapMeme = (s, max = 18) => {
            const words = String(s || "").split(/\s+/).filter(Boolean);
            const lines = []; let line = "";
            for (const w of words) {
                if ((line + " " + w).trim().length > max) { lines.push(line.trim()); line = w; }
                else line += " " + w;
            }
            if (line.trim()) lines.push(line.trim());
            return lines.slice(0, 3);
        };
        const topLines = wrapMeme(topText);
        const bottomLines = wrapMeme(bottomText);
        const base = await sharp(media).resize(512, 512, { fit: "cover" }).png().toBuffer();
        const fontSize = 42;
        const lineH = 48;
        const mkText = (lines, isTop) => lines.map((l, i) => {
            const y = isTop ? 18 + i * lineH + fontSize : 512 - 18 - (lines.length - 1 - i) * lineH;
            return `<text x="256" y="${y}" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="${fontSize}" font-weight="900" fill="white" stroke="black" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${escapeXml(l.toUpperCase())}</text>`;
        }).join("");
        const overlay = Buffer.from(`<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">${mkText(topLines, true)}${mkText(bottomLines, false)}</svg>`);
        let composed = sharp(base).composite([{ input: overlay }]);

        // Tempel emoji sebagai gambar, di bawah / atas teksnya, gede & berwarna
        const composites = [];
        // Emoji atas: taro di bawah teks atas, biar gak numpuk
        if (topEmojis.length) {
            for (let i = 0; i < Math.min(topEmojis.length, 3); i++) {
                const png = await fetchEmojiPng(topEmojis[i]);
                if (png) composites.push({ input: png, top: 18 + topLines.length * lineH + 8, left: 256 - (Math.min(topEmojis.length, 3) * 72) / 2 + i * 72 + 4 });
            }
        }
        // Emoji bawah: taro di atas teks bawah
        if (bottomEmojis.length) {
            for (let i = 0; i < Math.min(bottomEmojis.length, 3); i++) {
                const png = await fetchEmojiPng(bottomEmojis[i]);
                if (png) composites.push({ input: png, top: 512 - 18 - bottomLines.length * lineH - 72, left: 256 - (Math.min(bottomEmojis.length, 3) * 72) / 2 + i * 72 + 4 });
            }
        }
        if (composites.length) composed = composed.composite(composites);

        const sticker = await composed.webp({ quality: 90 }).toBuffer();
        await sock.sendMessage(from, { sticker }, { quoted: m });
    } catch (e) {
        console.log("[smeme]", e);
        await sock.sendMessage(from, { text: "❌ Gagal .smeme: " + e.message }, { quoted: m });
    }
    return;
}
}