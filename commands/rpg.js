import fs from "fs";
import path from "path";
import { downloadMediaMessage } from "@whiskeysockets/baileys";
import { checkAllTitles, titleNotif } from "./title.js";

export const JOB_LIST = [
    { id: 1, name: "Koran", minLevel: 1, salary: 35000, expPct: 2 },
    { id: 2, name: "Lumberjack", minLevel: 1, salary: 32000, expPct: 2 },
    { id: 3, name: "Gojek", minLevel: 1, salary: 39000, expPct: 2.5 },
    { id: 4, name: "Tukang Sampah", minLevel: 1, salary: 15000, expPct: 1.5 },
    { id: 5, name: "Pembantu", minLevel: 5, salary: 65000, expPct: 3 },
    { id: 6, name: "Nyawit", minLevel: 5, salary: 115000, expPct: 3.5 },
    { id: 7, name: "Freelance", minLevel: 5, salary: 99999, expPct: 3.5 },
    { id: 8, name: "Cuci ompreng", minLevel: 5, salary: 115000, expPct: 3.5 },
    { id: 9, name: "Pengantar MBG", minLevel: 10, salary: 195999, expPct: 4 },
    { id: 10, name: "Tambang", minLevel: 10, salary: 215000, expPct: 4.5 },
    { id: 11, name: "Security", minLevel: 10, salary: 194739, expPct: 4 },
    { id: 12, name: "Logistik J&T", minLevel: 10, salary: 115000, expPct: 3.5 },
    { id: 13, name: "ZOO", minLevel: 15, salary: 136499, expPct: 4 },
    { id: 14, name: "Peneliti", minLevel: 15, salary: 315000, expPct: 5 },
    { id: 15, name: "Damkar", minLevel: 15, salary: 112233, expPct: 4 },
    { id: 16, name: "Gubernur", minLevel: 15, salary: 515000, expPct: 6 },
    { id: 17, name: "Pemimpin??? .wni", minLevel: 25, salary: 837999, expPct: 8 },
];

const getJobSalary = (jobName, jobLevel) => {
    const job = JOB_LIST.find(j => j.name === jobName) || { salary: 15000 };
    return Math.floor(job.salary * (1 + (jobLevel - 1) * 0.15)) + (jobLevel * 2000);
};
const getJobExpNeeded = (jobLevel) => jobLevel * 1500;

// ===== RACE / CLASS BUFF - SAMAIN SAMA dungeon.js =====
const RACE_BUFF = {
  Human: "HP x1.10 | ATK x1.05",
  Elf: "SPD x1.20 | ATK x1.05 | CRIT +5%",
  Demon: "ATK x1.25 | SPD x1.05 | CRIT +3% | DEF x0.90",
  Dragon: "HP x1.30 | DEF x1.15 | ATK x1.10",
  Angel: "HP x1.20 | DEF x1.10 | SPD x1.05",
};
const CLASS_BUFF = {
  Warrior: "ATK x1.20 | DEF x1.15",
  Mage: "ATK x1.30 | CRIT +5% | HP x0.90",
  Assassin: "SPD x1.25 | CRIT +15% | ATK x1.10",
  Tank: "HP x1.40 | DEF x1.25 | ATK x0.95",
  Archer: "SPD x1.20 | ATK x1.15 | CRIT +5%",
};
const getScrollQty = (user, name) => {
    const v = user?.inventory?.[name];
    if (typeof v === "number") return v;
    if (v && typeof v === "object") return Number(v.qty ?? v.jumlah ?? 0) || 0;
    return 0;
};

// ===== FIX: SATU RUMUS SAMA KAYAK message.js FINAL =====
export const MAX_LEVEL = 10000;
export const MAX_EXP = 10n ** 300n;
export const getPlayerExpNeeded = (level) => {
    const lv = BigInt(Math.max(1, Math.min(MAX_LEVEL, level || 1)));
    let need = 100n * (lv ** 3n);
    if (need > MAX_EXP) need = MAX_EXP;
    return need;
};

// BOOST EXP DIHAPUS - XP per chat flat 60
export const getXpPerChat = (u) => 60;
export const XP_PER_CHAT = 60;

function getLevelRank(db, senderNumber) {
    try {
        const me = cleanNum(senderNumber);
        const all = Object.entries(db || {}).map(([key, v]) => ({
            keys: [cleanNum(key), cleanNum(v?.lid), cleanNum(v?.phone), cleanNum(v?.nomor)].filter(Boolean),
            level: Number(v?.level || 0),
            exp: toBig(v?.exp || 0),
        }));
        all.sort((a, b) => b.level - a.level || (b.exp > a.exp ? 1 : b.exp < a.exp ? -1 : 0));
        const idx = all.findIndex(x => x.keys.includes(me));
        return idx === -1 ? all.length + 1 : idx + 1;
    } catch { return 1; }
}

const toBig = (v) => {
    try {
        if (typeof v === "bigint") return v;
        if (v == null || v === "") return 0n;
        let s = String(v).trim();
        if (s.includes("e") || s.includes("E")) {
            const [mantissa, exp] = s.toLowerCase().split("e");
            const expN = parseInt(exp);
            const neg = mantissa.startsWith("-");
            const digits = mantissa.replace("-", "").replace(".", "");
            const dotPos = mantissa.includes(".") ? mantissa.split(".")[1].length : 0;
            const val = BigInt(digits + "0".repeat(Math.max(0, expN - dotPos)));
            return neg ? -val : val;
        }
        return BigInt(s.replace(/[^0-9-]/g, "") || "0");
    } catch { return 0n; }
};
const fromBig = (b) => b <= 9007199254740991n ? Number(b) : b.toString();
const cleanNum = (n) => String(n || "").split("@")[0].split(":")[0].replace(/[^0-9]/g, "");

// ===== FIX WA.ME CACAT - NO TAG, CUMA WA.ME =====
function isNomorHP(num) {
    const n = cleanNum(num);
    return n.startsWith("62") && n.length >= 10 && n.length <= 13;
}
function isLID(key) {
    return String(key || "").includes("@lid") || cleanNum(key).length > 15;
}
async function buildLidMap(sock, groupJid) {
    const map = new Map();
    if (!sock || !groupJid || !String(groupJid).endsWith("@g.us")) return map;
    try {
        const meta = await sock.groupMetadata(groupJid);
        for (const p of (meta?.participants || [])) {
            const nums = [p.id, p.jid, p.lid, p.phoneNumber].map(cleanNum).filter(Boolean);
            const phone = nums.find(n => isNomorHP(n));
            if (!phone) continue;
            for (const n of nums) if (n !== phone) map.set(n, phone);
        }
    } catch {}
    return map;
}
function resolvePhoneNum(raw, dbData, lidMap) {
    const saved = dbData?.phone || dbData?.nomor || dbData?.wa || dbData?.number;
    if (saved && isNomorHP(saved)) return cleanNum(saved);
    if (!isLID(raw) && isNomorHP(raw)) return cleanNum(raw);
    if (lidMap) {
        const fromMap = lidMap.get(cleanNum(raw)) || lidMap.get(cleanNum(dbData?.lid || ""));
        if (fromMap && isNomorHP(fromMap)) return cleanNum(fromMap);
    }
    return null;
}

const SCI_THRESHOLD = 10n ** 20n;
function toSci(n) {
    const neg = n < 0n;
    const s = (neg ? -n : n).toString();
    let exp = s.length - 1;
    let digits = s.slice(0, 5);
    if (s.length > 5 && s[5] >= "5") {
        digits = (BigInt(digits) + 1n).toString();
        if (digits.length > 5) { digits = digits.slice(0, 5); exp += 1; }
    }
    const mant = (digits[0] + "." + digits.slice(1)).replace(/0+$/, "").replace(/\.$/, "");
    return `${neg ? "-" : ""}${mant}e${exp}`;
}
function formatRupiah(number) {
    const n = toBig(number);
    const abs = n < 0n ? -n : n;
    if (abs > SCI_THRESHOLD) return toSci(n);
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
const formatExp = (v) => formatRupiah(v);

const TIERS = [
    { min: 10n ** 303n, name: "🌌 Beyond Infinity 🌌" },
    { min: 10n ** 300n, name: "👑 Dewa Ekonomi 👑" },
    { min: 10n ** 270n, name: "💎 Penguasa Nonagintiliun 💎" },
    { min: 10n ** 240n, name: "💎 Penguasa Septuagintiliun 💎" },
    { min: 10n ** 210n, name: "💎 Penguasa Seksagintiliun 💎" },
    { min: 10n ** 180n, name: "💎 Penguasa Kuinkuagintiliun 💎" },
    { min: 10n ** 150n, name: "💎 Penguasa Kuadragintiliun 💎" },
    { min: 10n ** 120n, name: "💎 Penguasa Trigintiliun 💎" },
    { min: 10n ** 90n, name: "💎 Penguasa Vigintiliun 💎" },
    { min: 10n ** 60n, name: "💎 Penguasa Desiliun 💎" },
    { min: 10n ** 33n, name: "👑 Desiliuner 👑" },
    { min: 10n ** 30n, name: "👑 Noniliuner 👑" },
    { min: 10n ** 27n, name: "👑 Oktiliuner 👑" },
    { min: 10n ** 24n, name: "👑 Septiliuner 👑" },
    { min: 10n ** 21n, name: "👑 Sekstiliuner 👑" },
    { min: 10n ** 18n, name: "👑 Kuintiliuner 👑" },
    { min: 10n ** 15n, name: "👑 Kuadriliuner 👑" },
    { min: 10n ** 12n, name: "💰 Triliuner 💰" },
    { min: 10n ** 9n, name: "💰 Miliarder 💰" },
    { min: 10n ** 8n, name: "🏢 Konglomerat 🏢" },
    { min: 10n ** 7n, name: "🏢 Bos Besar 🏢" },
    { min: 10n ** 6n, name: "💼 Manager 💼" },
    { min: 100000n, name: "💼 Pekerja Tetap 💼" },
    { min: 10000n, name: "👷 Pekerja Harian 👷" },
    { min: 1000n, name: "🎓 Pelajar Mandiri 🎓" },
    { min: 0n, name: "🥀 Misqueen 🥀" },
];

function getUserTier(money) {
    const m = toBig(money);
    for (const t of TIERS) {
        if (m >= t.min) return t.name;
    }
    return "🥀 Misqueen 🥀";
}

function isValidName(name) {
    const emojiRegex = /[\p{Emoji}\p{Extended_Pictographic}\u200d\uFE0F]/u;
    if (emojiRegex.test(name)) return { ok: false, reason: "❌ Nama tidak boleh pakai emoji!" };
    if (name.length < 3 || name.length > 20) return { ok: false, reason: "❌ Nama harus 3-20 karakter!" };
    if (!/^[a-zA-Z0-9 _.-]+$/.test(name)) return { ok: false, reason: "❌ Nama hanya boleh huruf, angka, spasi, _ . -" };
    if (name.trim() !== name || /\s{2,}/.test(name)) return { ok: false, reason: "❌ Jangan pakai spasi dobel / spasi di awal-akhir!" };
    return { ok: true };
}

const REDEEM_FILE = "./database/redeem.json";
const readRedeemDB = () => { try { return JSON.parse(fs.readFileSync(REDEEM_FILE, "utf-8")); } catch { return {}; } };
const writeRedeemDB = (obj) => {
    try {
        fs.mkdirSync(path.dirname(REDEEM_FILE), { recursive: true });
        fs.writeFileSync(REDEEM_FILE, JSON.stringify(obj, null, 2));
    } catch {}
};

export async function handleRpgCommands(sock, from, command, args, u, senderNumber, updateUserData, readDatabase, m) {
    if (["me", "profile", "profil", "my"].includes(command)) {
        const db = readDatabase ? readDatabase() : {};
        const lidMap = await buildLidMap(sock, from);
        const myNum = cleanNum(senderNumber);
        let targetRaw = senderNumber;
        let isOther = false;
        const ctx = m.message?.extendedTextMessage?.contextInfo
            || m.message?.imageMessage?.contextInfo
            || m.message?.videoMessage?.contextInfo
            || m.message?.stickerMessage?.contextInfo;
        const quotedParticipant = ctx?.participant || m.quoted?.sender || m.quoted?.participant;
        if (quotedParticipant) {
            targetRaw = quotedParticipant;
            isOther = cleanNum(quotedParticipant) !== myNum;
        } else {
            const mentioned = ctx?.mentionedJid || m.mentionedJid || [];
            if (mentioned.length > 0) {
                targetRaw = mentioned[0];
                isOther = cleanNum(mentioned[0]) !== myNum;
            } else if (args[1] && /[0-9]/.test(args[1])) {
                targetRaw = args[1];
                isOther = cleanNum(args[1]) !== myNum;
            }
        }
        const targetClean = cleanNum(targetRaw);
        const targetKey = Object.keys(db).find(k => {
            const d = db[k] || {};
            return cleanNum(k) === targetClean
                || cleanNum(d.lid) === targetClean
                || cleanNum(d.phone) === targetClean
                || cleanNum(d.nomor) === targetClean;
        }) || targetClean;
        const targetData = db[targetKey] || db[`${targetClean}@s.whatsapp.net`] || {};
        if (isOther && !targetData.name && !targetData.job) {
            await sock.sendMessage(from, {
                text: `❌ Belum punya profil di bot!\nSuruh dia ketik *.me* dulu.`
            }, { quoted: m });
            return;
        }
        const uTarget = isOther ? targetData : u;
        const displayName = !isOther && m.pushName ? m.pushName : (uTarget.name || m.pushName || "");
        if (!isOther && m.pushName && uTarget.name !== m.pushName) {
            updateUserData(senderNumber, { name: m.pushName });
        }
        const pasanganText = uTarget.pasangan?.name || "Jomblo";
        const nametagText = uTarget.activeNametag || "-";
        const joinedAt = Number(uTarget.registeredAt || uTarget.createdAt || uTarget.joinedAt || 0);
        const daysInBot = joinedAt > 0 ? Math.max(0, Math.floor((Date.now() - joinedAt) / (1000 * 60 * 60 * 24))) : 0;
        const realPhone = resolvePhoneNum(targetRaw, targetData, lidMap);
        const nomorLine = realPhone ? `https://wa.me/${realPhone}` : `-`;
        // ===== RACE / CLASS DI PROFILE =====
        const raceName = uTarget.race || null;
        const className = uTarget.class || null;
        const raceLine = raceName ? `${raceName} (${RACE_BUFF[raceName] || "?"})` : "Belum pilih - .use race scroll";
        const classLine = className ? `${className} (${CLASS_BUFF[className] || "?"})` : "Belum pilih - .use class scroll";
        const raceScrollQty = getScrollQty(uTarget, "Race Scroll");
        const classScrollQty = getScrollQty(uTarget, "Class Scroll");
        const profileText = `*👤 PROFILE*\n\n` +
            `📝 Nama: ${displayName}\n` +
            `🏷️ Nametag: ${nametagText}\n` +
            `💘 Pasangan: ${pasanganText}\n` +
            `📅 Sejak: ${daysInBot} hari\n` +
            `📞 Nomor: ${nomorLine}\n` +
            `─────────────────\n` +
            `🧬 Race: ${raceLine}\n` +
            `⚔️ Class: ${classLine}\n` +
            `📜 Scroll: Race ${raceScrollQty}x | Class ${classScrollQty}x\n` +
            `Scroll unlock: ${uTarget.scrollUnlocked ? "✅ UDAH" : "🔒 BELUM"}\n`;
        const targetJid = String(targetRaw).includes("@") ? String(targetRaw).split(":")[0] : `${targetClean}@s.whatsapp.net`;
        let ppUrl = null;
        if (uTarget.customPp) {
            ppUrl = uTarget.customPp;
        } else {
            try {
                ppUrl = await sock.profilePictureUrl(targetJid, "image").catch(() => null);
            } catch {
                ppUrl = null;
            }
        }
        if (ppUrl) {
            await sock.sendMessage(from, {
                image: { url: ppUrl },
                caption: profileText
            }, { quoted: m });
        } else {
            await sock.sendMessage(from, {
                text: profileText
            }, { quoted: m });
        }
        return;
    }
    else if (["setmypp", "set_photo", "setfoto", "setpprpg"].includes(command)) {
        const ctx = m.message?.extendedTextMessage?.contextInfo || m.message?.imageMessage?.contextInfo;
        const quotedMsg = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const hasImg = m.message?.imageMessage || quotedMsg?.imageMessage;
        if (!hasImg) {
            await sock.sendMessage(from, { text: `❌ Kirim atau reply foto dengan caption *${args[0] || ".setmypp"}* untuk mengganti foto profil kamu!` }, { quoted: m });
            return;
        }
        try {
            let targetMsg = m;
            if (quotedMsg?.imageMessage) {
                targetMsg = {
                    key: { remoteJid: from, id: ctx.stanzaId, participant: ctx.participant },
                    message: { imageMessage: quotedMsg.imageMessage }
                };
            }
            const buffer = await downloadMediaMessage(targetMsg, "buffer", {}, { reuploadRequest: sock.updateMediaMessage });
            if (!buffer || buffer.length < 100) {
                await sock.sendMessage(from, { text: `❌ Gagal mengunduh gambar!` }, { quoted: m });
                return;
            }
            const dir = "./database/user_pp";
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
            const filePath = path.join(dir, `${senderNumber}.jpg`);
            fs.writeFileSync(filePath, buffer);
            updateUserData(senderNumber, { customPp: filePath });
            await sock.sendMessage(from, { text: `✅ Foto profil RPG kamu berhasil diperbarui!\nCek hasilnya dengan mengetik *.me*` }, { quoted: m });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Terjadi kesalahan saat menyimpan foto: ${e.message}` }, { quoted: m });
        }
        return;
    }
    else if (["ntg", "nametag"].includes(command)) {
        const nametags = u.nametags || [];
        const subArg = args[1];
        if (subArg && !isNaN(subArg)) {
            const idx = parseInt(subArg) - 1;
            if (idx < 0 || idx >= nametags.length) {
                await sock.sendMessage(from, { text: `❌ Nomor Nametag tidak valid atau kamu tidak memilikinya!` }, { quoted: m });
                return;
            }
            const selectedTag = nametags[idx];
            updateUserData(senderNumber, { activeNametag: selectedTag });
            await sock.sendMessage(from, { text: `✅ Berhasil memasang NameTag: *${selectedTag}*\nCek profil kamu dengan *.me*` }, { quoted: m });
            return;
        }
        if (!nametags.length) {
            await sock.sendMessage(from, { text: `Berikut adalah NameTag kamu\nTotal : 0\n\nKamu belum memiliki NameTag.` }, { quoted: m });
            return;
        }
        let listTxt = `Berikut adalah NameTag kamu\nTotal : ${nametags.length}\n`;
        nametags.forEach((tag, i) => {
            const isActive = u.activeNametag === tag ? " (Aktif)" : "";
            listTxt += `${i + 1}. ${tag}${isActive}\n`;
        });
        listTxt += `Untuk memilih NameTag, Ketik .nametag <nomor>\nContoh: .nametag 1`;
        await sock.sendMessage(from, { text: listTxt }, { quoted: m });
        return;
    }
    else if (command === "redeem") {
        const code = args[1];
        if (!code) {
            await sock.sendMessage(from, { text: `❌ Masukkan kode redeem!\nContoh: *.redeem HADIAH123*` }, { quoted: m });
            return;
        }
        const dbRedeem = readRedeemDB();
        const gift = dbRedeem[code.toUpperCase()];
        if (!gift) {
            await sock.sendMessage(from, { text: `❌ Kode redeem tidak valid atau sudah kadaluarsa!` }, { quoted: m });
            return;
        }
        if (gift.claimedBy && gift.claimedBy.includes(senderNumber)) {
            await sock.sendMessage(from, { text: `❌ Kamu sudah pernah menggunakan kode redeem ini!` }, { quoted: m });
            return;
        }
        let rewardText = "";
        let updatePayload = {};
        if (gift.type === "nametag") {
            const currentNametags = u.nametags || [];
            if (currentNametags.includes(gift.value)) {
                await sock.sendMessage(from, { text: `❌ Kamu sudah memiliki nametag ini!` }, { quoted: m });
                return;
            }
            currentNametags.push(gift.value);
            updatePayload.nametags = currentNametags;
            rewardText = `🏷️ NameTag: *${gift.value}*`;
        } else if (gift.type === "money") {
            const currentMoney = toBig(u.money || 0);
            const addedMoney = toBig(gift.value);
            updatePayload.money = fromBig(currentMoney + addedMoney);
            rewardText = `💰 Uang: Rp ${formatRupiah(gift.value)}`;
        }
        if (!gift.claimedBy) gift.claimedBy = [];
        gift.claimedBy.push(senderNumber);
        writeRedeemDB(dbRedeem);
        updateUserData(senderNumber, updatePayload);
        await sock.sendMessage(from, { text: `🎉 *REDEEM BERHASIL!*\n\nKamu mendapatkan:\n${rewardText}` }, { quoted: m });
        return;
    }
    else if (["set_profile", "setprofile", "setname", "setnama"].includes(command)) {
        const newName = args.slice(1).join(" ");
        if (!newName) {
            await sock.sendMessage(from, { text: `❌ Contoh: *.set_profile Hadi*\nNama tanpa emoji, 3-20 karakter.` }, { quoted: m });
            return;
        }
        const check = isValidName(newName);
        if (!check.ok) {
            await sock.sendMessage(from, { text: check.reason }, { quoted: m });
            return;
        }
        const db = readDatabase();
        const taken = Object.entries(db).find(([num, data]) => num !== senderNumber && data.name && data.name.toLowerCase() === newName.toLowerCase());
        if (taken) {
            await sock.sendMessage(from, { text: `❌ Nama *${newName}* udah dipakai orang lain! Coba nama lain.` }, { quoted: m });
            return;
        }
        updateUserData(senderNumber, { name: newName });
        await sock.sendMessage(from, { text: `✅ *Nama berhasil diubah!*\nNama baru kamu: *${newName}*\nKetik *.me* untuk lihat profil.` }, { quoted: m });
        return;
    }
    else if (["money", "m", "balance"].includes(command)) {
        const currentTier = getUserTier(u.money);
        if (u.tier !== currentTier) {
            u.tier = currentTier;
            updateUserData(senderNumber, { tier: currentTier });
        }
        const lidMapMoney = await buildLidMap(sock, from);
        const realPhoneMoney = resolvePhoneNum(senderNumber, u, lidMapMoney);
        const linkMoney = realPhoneMoney ? `https://wa.me/${realPhoneMoney}` : `-`;
        await sock.sendMessage(from, {
            text: `＄ Money: Rp. ${formatRupiah(u.money)}\nDonasi Total: Rp. ${formatRupiah(u.donasi || 0)}\n\nTier : ${u.tier}`
        }, { quoted: m });
    }
    else if (["level", "l"].includes(command)) {
        let level = Math.min(u.level || 1, MAX_LEVEL);
        if ((u.level || 1) > MAX_LEVEL) updateUserData(senderNumber, { level: MAX_LEVEL });
        const exp = toBig(u.exp || 0);
        const need = getPlayerExpNeeded(level);
        const sisa = need > exp ? need - exp : 0n;
        const persen = level >= MAX_LEVEL ? 100 : Number((exp * 100n) / need);
        const isi = Math.round(Math.min(100, Math.max(0, persen)) / 10);
        const bar = "█".repeat(isi) + "─".repeat(10 - isi);
        const db = readDatabase ? readDatabase() : {};
        const rank = getLevelRank(db, senderNumber);
        const xpPerChat = 60;
        await sock.sendMessage(from, { text:
`┌ LEVEL USER ┘

➤ Name: ${m.pushName || u.name || "-"}
➤ Rank: ${rank}
➤ Level: ${level}${level >= MAX_LEVEL ? " (MAX)" : ""}
➤ XP: ${formatExp(exp)} / ${formatExp(need)}
➤ Next Level: ${level >= MAX_LEVEL ? "MAX" : formatExp(sisa)}

➤ Progress: [${bar}] ${Math.min(100, Math.max(0, persen))}%
➤ XpPerChat: ${xpPerChat}`
        }, { quoted: m });
    }
    else if (command === "job") {
        const q1 = args[1];
        if (q1 && !isNaN(q1)) {
            const selectedId = parseInt(q1);
            const targetJob = JOB_LIST.find(j => j.id === selectedId);
            if (!targetJob) {
                await sock.sendMessage(from, { text: `❌ Nomor pekerjaan tidak valid!` }, { quoted: m });
                return;
            }
            if (u.level < targetJob.minLevel) {
                await sock.sendMessage(from, { text: `❌ Level kurang! Untuk *${targetJob.name}* butuh Level ${targetJob.minLevel}` }, { quoted: m });
                return;
            }
            u.job = targetJob.name;
            u.jobLevel = 1;
            u.jobExp = 0;
            updateUserData(senderNumber, { job: u.job, jobLevel: u.jobLevel, jobExp: u.jobExp });
            await sock.sendMessage(from, { text: `🎉 Berhasil! Sekarang bekerja sebagai *${targetJob.name}*\n💵 Gaji: Rp ${formatRupiah(getJobSalary(targetJob.name, 1))} | +${targetJob.expPct}% EXP / work` }, { quoted: m });
            return;
        }
        const maxJobExp = getJobExpNeeded(u.jobLevel);
        let jobListText = "";
        JOB_LIST.forEach(j => {
            const isCurrent = j.name === u.job;
            const effSalary = isCurrent ? getJobSalary(j.name, u.jobLevel) : j.salary;
            const lock = u.level < j.minLevel ? "🔒 " : "";
            jobListText += `${j.id}. ${lock}${j.name} // Lv.${j.minLevel} // Rp ${formatRupiah(effSalary)} | +${j.expPct}% NEED EXP${isCurrent ? " <- Kamu" : ""}\n`;
        });
        await sock.sendMessage(from, {
            text: `*Pekerjaan Kamu:* ${u.job}\n*Job Level:* ${u.jobLevel}\n*Job XP:* ${u.jobExp.toLocaleString().replace(/,/g, ".")} / ${maxJobExp.toLocaleString().replace(/,/g, ".")}\n*Gaji / Work:* Rp ${formatRupiah(u.job === "Pengangguran" ? 0 : getJobSalary(u.job, u.jobLevel))}\n\n─────────────────────────\n*List Pekerjaan:*\n${jobListText.trim()}\n\nKetik .job <nomor> untuk melamar`
        }, { quoted: m });
    }
    else if (["work", "w"].includes(command)) {
        if (u.job === "Pengangguran") {
            await sock.sendMessage(from, { text: `❌ Belum punya pekerjaan! Ketik .job` }, { quoted: m });
            return;
        }
        const now = Date.now();
        const cooldown = 2 * 60 * 1000;
        if (now - u.lastWork < cooldown) {
            const remaining = Math.ceil((cooldown - (now - u.lastWork)) / 1000);
            await sock.sendMessage(from, { text: `⏳ Tunggu ${remaining} detik.` }, { quoted: m });
            return;
        }
        const currentJobObj = JOB_LIST.find(j => j.name === u.job) || { salary: 15000, expPct: 2 };
        const baseSalary = currentJobObj.salary;
        if (Math.random() < 0.15) {
            const denda = BigInt(Math.floor(baseSalary * 0.5));
            let newMoneyAfterDenda = toBig(u.money) - denda;
            if (newMoneyAfterDenda < 0n) newMoneyAfterDenda = 0n;
            updateUserData(senderNumber, { money: fromBig(newMoneyAfterDenda), lastWork: now });
            await sock.sendMessage(from, {
                text: `*💀 HARI YANG BURUK 💀*\n\nKamu dipecat saat kerja sebagai *${u.job}*!\n\n*Denda : Rp ${formatRupiah(denda)}*\n*Sisa Uang: Rp ${formatRupiah(newMoneyAfterDenda)}*`
            }, { quoted: m });
            return;
        }
        const earned = BigInt(getJobSalary(u.job, u.jobLevel) + Math.floor(Math.random() * 3000));
        const jobExpGain = 400 + (u.jobLevel * 50);
        const needNow = getPlayerExpNeeded(u.level || 1);
        const jobPct = Number(currentJobObj.expPct || 2);
        const jobLevelBonusPct = (u.jobLevel - 1) * 0.2;
        const totalPct = jobPct + jobLevelBonusPct;
        const basePlayerExp = Number((needNow * BigInt(Math.floor(totalPct * 100))) / 10000n);
        const playerExpGain = BigInt(Math.floor(basePlayerExp));
        let newMoney = toBig(u.money) + earned;
        let newJobExp = u.jobExp + jobExpGain;
        let newJobLevel = u.jobLevel;
        let jobLevelUpCount = 0;
        while (newJobExp >= getJobExpNeeded(newJobLevel)) {
            newJobExp -= getJobExpNeeded(newJobLevel);
            newJobLevel += 1;
            jobLevelUpCount += 1;
        }
        let jobBonus = 0n;
        if (jobLevelUpCount > 0) {
            jobBonus = BigInt(newJobLevel * 10000 * jobLevelUpCount);
            newMoney += jobBonus;
        }
        let newExp = toBig(u.exp || 0) + playerExpGain;
        if (newExp > MAX_EXP) newExp = MAX_EXP;
        let newLevel = Math.min(u.level || 1, MAX_LEVEL);
        let playerLevelUpCount = 0;
        let hitMax = false;
        while (newLevel < MAX_LEVEL && newExp >= getPlayerExpNeeded(newLevel)) {
            newExp -= getPlayerExpNeeded(newLevel);
            newLevel += 1;
            playerLevelUpCount += 1;
            if (newLevel >= MAX_LEVEL) { hitMax = true; newExp = getPlayerExpNeeded(MAX_LEVEL); break; }
        }
        updateUserData(senderNumber, {
            money: fromBig(newMoney),
            jobExp: newJobExp,
            jobLevel: newJobLevel,
            exp: fromBig(newExp),
            level: newLevel,
            lastWork: now
        });
        let resultText = `💼 Kerja sebagai *${u.job}* (Lv.${newJobLevel}) selesai!\n\n` +
            `💰 Gaji: Rp ${formatRupiah(earned)}\n` +
            `⭐ Player EXP: +${formatExp(playerExpGain)} (${totalPct.toFixed(1)}%)\n` +
            `💼 Job XP: +${jobExpGain} (${newJobExp} / ${getJobExpNeeded(newJobLevel)})`;
        if (jobLevelUpCount > 0) {
            resultText += `\n\n🎉 *JOB LEVEL UP!* ${u.job} naik ke Lv.${newJobLevel}!\n` +
                `💸 Bonus naik job level: Rp ${formatRupiah(jobBonus)}\n` +
                `📈 Gaji / work sekarang: Rp ${formatRupiah(getJobSalary(u.job, newJobLevel))} | +${(JOB_LIST.find(j => j.name === u.job)?.expPct || 2) + (newJobLevel - 1) * 0.2}% NEED EXP`;
        }
        if (playerLevelUpCount > 0) {
            resultText += hitMax
                ? `\n\n🏆 *MAX LEVEL!* Kamu udah nyentuh Level ${MAX_LEVEL} (MAX)!`
                : `\n\n⭐ *LEVEL UP!* Kamu naik ke Level ${newLevel}!`;
            const unlocked = JOB_LIST.filter(j => j.minLevel === newLevel);
            if (unlocked.length) {
                resultText += `\n🔓 Job baru ke-buka: ${unlocked.map(j => j.name).join(", ")}`;
            }
        }
        await sock.sendMessage(from, { text: resultText }, { quoted: m });
    }
}