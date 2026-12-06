// commands/tf.js
import { COINS } from "./crypto.js";

const MAX_TF = 1000000000000; // 1 TRILIUN - LIMIT TF & GIVE PER SEKALI TF
const MAX_TF_PER_DAY = 5; // LIMIT TF & GIVE PER HARI
const fmtLimit = () => MAX_TF.toLocaleString("id-ID").replace(/,/g, ".");

// Tanggal hari ini WIB, buat reset harian
const todayWIB = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

function formatRupiah(n) {
    return Math.floor(Number(n) || 0).toLocaleString("id-ID").replace(/,/g, ".");
}

function parseNumber(str) {
    if (!str) return NaN;
    if (String(str).toLowerCase().includes("e")) {
        const v = Number(str);
        return isNaN(v) ? NaN : Math.floor(v);
    }
    const clean = String(str).replace(/[^0-9]/g, "");
    return clean ? parseInt(clean) : NaN;
}

const cleanNum = (v = "") => String(v).split("@")[0].split(":")[0].replace(/\D/g, "");

// ===== FIX LID -> PN =====
let _metaCache = { from: "", at: 0, meta: null };
const getGroupMeta = async (sock, from) => {
    if (!from?.endsWith("@g.us")) return null;
    if (_metaCache.from === from && Date.now() - _metaCache.at < 10000 && _metaCache.meta) return _metaCache.meta;
    try {
        const meta = await sock.groupMetadata(from);
        _metaCache = { from, at: Date.now(), meta };
        return meta;
    } catch { return null; }
};

const lidToPn = async (sock, from, jid) => {
    if (!jid) return jid;
    if (jid.endsWith("@s.whatsapp.net")) return jid;
    if (!jid.includes("@lid")) {
        const n = cleanNum(jid);
        return n ? n + "@s.whatsapp.net" : jid;
    }
    const lidNum = cleanNum(jid);
    const meta = await getGroupMeta(sock, from);
    if (meta?.participants) {
        const found = meta.participants.find(p => cleanNum(p?.lid) === lidNum || cleanNum(p?.id) === lidNum);
        if (found?.id?.endsWith("@s.whatsapp.net")) return found.id;
        if (found?.pn) return cleanNum(found.pn) + "@s.whatsapp.net";
    }
    return jid;
};

const getSenderPn = async (sock, from, m, senderNumber) => {
    const raw = m?.key?.participantAlt || m?.key?.participant || senderNumber || "";
    const jid = raw.includes("@") ? raw : cleanNum(raw) + (raw.includes("@lid") ? "@lid" : "@s.whatsapp.net");
    if (m?.key?.participantAlt?.endsWith("@s.whatsapp.net")) return m.key.participantAlt;
    return await lidToPn(sock, from, jid);
};

// ===== FIX: Cari contextInfo di SEMUA bentuk message =====
function getContextInfo(m) {
    const msg = m?.message;
    if (!msg) return null;
    if (msg.extendedTextMessage?.contextInfo) return msg.extendedTextMessage.contextInfo;
    if (msg.ephemeralMessage?.message?.extendedTextMessage?.contextInfo) return msg.ephemeralMessage.message.extendedTextMessage.contextInfo;
    if (msg.viewOnceMessage?.message?.extendedTextMessage?.contextInfo) return msg.viewOnceMessage.message.extendedTextMessage.contextInfo;
    if (msg.viewOnceMessageV2?.message?.extendedTextMessage?.contextInfo) return msg.viewOnceMessageV2.message.extendedTextMessage.contextInfo;
    if (msg.imageMessage?.contextInfo) return msg.imageMessage.contextInfo;
    if (msg.videoMessage?.contextInfo) return msg.videoMessage.contextInfo;
    if (m?.quoted) return { participant: m.quoted.sender || m.quoted.key?.participant, participantAlt: m.quoted.key?.participantAlt };
    return null;
}

function getTarget(m, args, from, myNumber) {
    const ctx = getContextInfo(m);
    const mentioned = ctx?.mentionedJid || [];
    if (mentioned.length > 0) {
        const targetClean = mentioned.find(j => cleanNum(j) !== myNumber);
        if (targetClean) return targetClean;
    }
    if (ctx?.quotedMessage || ctx?.stanzaId) {
        if (ctx?.participantAlt && cleanNum(ctx.participantAlt) !== myNumber) return ctx.participantAlt;
        if (ctx?.participant && cleanNum(ctx.participant) !== myNumber) return ctx.participant;
    } else {
        if (ctx?.participantAlt && cleanNum(ctx.participantAlt) !== myNumber) return ctx.participantAlt;
        if (ctx?.participant && cleanNum(ctx.participant) !== myNumber) return ctx.participant;
    }
    for (const a of args) {
        const maybeNum = String(a || "").replace(/[^0-9]/g, "");
        if (maybeNum && maybeNum.length >= 10 && maybeNum.length <= 15) {
            let num = maybeNum;
            if (num.startsWith("0")) num = "62" + num.slice(1);
            if (num.startsWith("62") && cleanNum(num) !== myNumber) {
                return num + "@s.whatsapp.net";
            }
        }
    }
    return null;
}

const findDbKey = (db, pnJid, rawJid) => {
    const pnNum = cleanNum(pnJid);
    const rawNum = cleanNum(rawJid);
    return Object.keys(db).find(k => {
        const kn = cleanNum(k);
        return kn === pnNum || kn === rawNum;
    }) || pnJid;
};

function normalizeArgs(command, args) {
    let a = [...(args || [])];
    if (a[0] === command) a = a.slice(1);
    if (a[0] === "tf" || a[0] === "transfer" || a[0] === "give") a = a.slice(1);
    return a.filter(x => x !== undefined && x !== "");
}

export async function handleTfCommands(sock, from, command, args, user, senderNumber, updateUserData, m, readDatabase) {
    if (!["tf", "transfer", "give"].includes(command)) return;
    if (!user) return;
    if (!readDatabase) return sock.sendMessage(from, { text: "❌ DB belum kebaca." }, { quoted: m });

    const myJid = await getSenderPn(sock, from, m, senderNumber);
    const myNumber = cleanNum(myJid);
    const cleanArgs = normalizeArgs(command, args);

    // ================= .tf =================
    if (["tf", "transfer"].includes(command)) {
        let targetRaw = getTarget(m, cleanArgs, from, myNumber);
        let amountStr = null;
        const firstIsPhone = cleanArgs[0] && String(cleanArgs[0]).replace(/[^0-9]/g, "").length >= 10 && targetRaw && cleanNum(targetRaw) === String(cleanArgs[0]).replace(/[^0-9]/g, "").replace(/^0/, "62");
        if (targetRaw) {
            const targetNum = cleanNum(targetRaw);
            const arg0Num = cleanArgs[0] ? String(cleanArgs[0]).replace(/[^0-9]/g, "").replace(/^0/, "62") : "";
            if (arg0Num && (arg0Num === targetNum || cleanNum(arg0Num) === targetNum)) {
                amountStr = cleanArgs[1];
            } else {
                amountStr = cleanArgs[0];
            }
        } else {
            amountStr = cleanArgs[0];
        }

        if (!targetRaw) return sock.sendMessage(from, { text: "❌ Tag / reply orangnya dulu!\nContoh: `.tf @budi 50000`\nAtau reply chat dia, terus ketik `.tf 50000`" }, { quoted: m });
        if (!amountStr) return sock.sendMessage(from, { text: "❌ Masukin jumlahnya!\nContoh: `.tf @budi 50000` / `.tf @budi 1e3` / `.tf @budi all`" }, { quoted: m });

        const targetJid = await lidToPn(sock, from, targetRaw);
        const targetNumber = cleanNum(targetJid);
        if (targetNumber === myNumber) return sock.sendMessage(from, { text: "❌ Gak bisa tf ke diri sendiri!" }, { quoted: m });

        const db = readDatabase();
        const myKey = findDbKey(db, myJid, senderNumber);
        const senderUser = db[myKey] || user;
        const targetKey = findDbKey(db, targetJid, targetRaw);
        const targetUser = db[targetKey];
        if (!targetUser) return sock.sendMessage(from, { text: "❌ Orangnya belum `.reg`!" }, { quoted: m });
        if (myKey === targetKey) return sock.sendMessage(from, { text: "❌ Gak bisa tf ke diri sendiri!" }, { quoted: m });

        // ===== LIMIT TF PER HARI: 5x =====
        const today = todayWIB();
        const tfCountToday = senderUser.tfDate === today ? (Number(senderUser.tfCountToday) || 0) : 0;
        if (tfCountToday >= MAX_TF_PER_DAY) return sock.sendMessage(from, { text: `❌ *LIMIT TF HARIAN HABIS!*\nLu udah tf ${tfCountToday}/${MAX_TF_PER_DAY} kali hari ini.\n\nCoba lagi besok ya! Reset jam 00:00 WIB.` }, { quoted: m });

        let amount = 0;
        const isAll = String(amountStr).toLowerCase() === "all";
        if (isAll) {
            amount = Math.floor(senderUser.money || 0);
        } else {
            amount = parseNumber(amountStr);
        }
        if (isNaN(amount) || amount <= 0) return sock.sendMessage(from, { text: "❌ Jumlahnya harus angka! Contoh: `50000` / `1e3`" }, { quoted: m });
        // LIMIT 1 TRILIUN PER SEKALI TF
        if (amount > MAX_TF) return sock.sendMessage(from, { text: `❌ *LIMIT TF 1 TRILIUN!*\nMau tf: Rp ${formatRupiah(amount)}\nMax per tf: Rp ${fmtLimit()}\n\nKalo mau tf lebih, tf berkali-kali aja, contoh:\n.tf @budi ${fmtLimit()}` }, { quoted: m });
        if ((senderUser.money || 0) < amount) return sock.sendMessage(from, { text: `❌ Money lu gak cukup!\nMau tf: Rp ${formatRupiah(amount)}\nMoney lu: Rp ${formatRupiah(senderUser.money)}` }, { quoted: m });

        const newSenderMoney = Math.floor((senderUser.money || 0) - amount);
        const newTargetMoney = Math.floor((targetUser.money || 0) + amount);
        const newCount = tfCountToday + 1;

        const myUpdateKey = cleanNum(myKey);
        const targetUpdateKey = cleanNum(targetKey);
        console.log("[TF] update:", myUpdateKey, "->", newSenderMoney, "|", targetUpdateKey, "->", newTargetMoney);

        updateUserData(myUpdateKey, { money: newSenderMoney, tfDate: today, tfCountToday: newCount });
        updateUserData(targetUpdateKey, { money: newTargetMoney });

        return sock.sendMessage(from, {
            text: `*@${myNumber}TRANSFER:* \`${formatRupiah(amount)}\`\n👤 Ke: @${targetNumber}\n📊 TF hari ini: ${newCount}/${MAX_TF_PER_DAY} (sisa ${MAX_TF_PER_DAY - newCount}x)`,
            mentions: [myJid, targetJid]
        }, { quoted: m });
    }

    // ================= .give =================
    if (command === "give") {
        let targetRaw = getTarget(m, cleanArgs, from, myNumber);

        let coinIdStr = null;
        let amountStr = null;
        if (targetRaw) {
            const targetNum = cleanNum(targetRaw);
            const arg0Num = cleanArgs[0] ? String(cleanArgs[0]).replace(/[^0-9]/g, "").replace(/^0/, "62") : "";
            if (arg0Num && (arg0Num === targetNum || cleanNum(arg0Num) === targetNum)) {
                coinIdStr = cleanArgs[1];
                amountStr = cleanArgs[2];
            } else {
                coinIdStr = cleanArgs[0];
                amountStr = cleanArgs[1];
            }
        } else {
            coinIdStr = cleanArgs[0];
            amountStr = cleanArgs[1];
        }

        if (!targetRaw) return sock.sendMessage(from, { text: "❌ Tag / reply orangnya dulu!\nContoh: `.give @budi 1 100`" }, { quoted: m });
        if (!coinIdStr || !amountStr) return sock.sendMessage(from, { text: "❌ Format salah!\nContoh: `.give @budi 1 100`\n`1` = nomor saham di `.cr`\n`100` = jumlah saham" }, { quoted: m });

        const targetJid = await lidToPn(sock, from, targetRaw);
        const targetNumber = cleanNum(targetJid);
        if (targetNumber === myNumber) return sock.sendMessage(from, { text: "❌ Gak bisa give ke diri sendiri!" }, { quoted: m });

        const coinId = parseInt(coinIdStr);
        const coin = COINS.find(c => c.id === coinId);
        if (!coin) return sock.sendMessage(from, { text: "❌ Nomor saham gak ada! Cek `.cr` (1-7)" }, { quoted: m });

        const db = readDatabase();
        const myKey = findDbKey(db, myJid, senderNumber);
        const senderUser = db[myKey] || user;
        const targetKey = findDbKey(db, targetJid, targetRaw);
        const targetUser = db[targetKey];
        if (!targetUser) return sock.sendMessage(from, { text: "❌ Orangnya belum `.reg`!" }, { quoted: m });
        if (myKey === targetKey) return sock.sendMessage(from, { text: "❌ Gak bisa give ke diri sendiri!" }, { quoted: m });

        // ===== LIMIT GIVE PER HARI: 5x - SAMA KAYAK TF =====
        const todayGive = todayWIB();
        const giveCountToday = senderUser.giveDate === todayGive ? (Number(senderUser.giveCountToday) || 0) : 0;
        if (giveCountToday >= MAX_TF_PER_DAY) return sock.sendMessage(from, { text: `❌ *LIMIT GIVE HARIAN HABIS!*\nLu udah give ${giveCountToday}/${MAX_TF_PER_DAY} kali hari ini.\n\nCoba lagi besok ya! Reset jam 00:00 WIB.` }, { quoted: m });

        let amount = 0;
        const owned = Math.floor(Number(senderUser.crypto?.[coinId] || 0));
        if (amountStr.toLowerCase() === "all") amount = owned;
        else amount = parseNumber(amountStr);

        if (isNaN(amount) || amount <= 0) return sock.sendMessage(from, { text: "❌ Jumlah sahamnya harus angka!" }, { quoted: m });
        // LIMIT 1 TRILIUN - GIVE JUGA
        if (amount > MAX_TF) return sock.sendMessage(from, { text: `❌ *LIMIT GIVE 1 TRILIUN!*\nMau give: ${formatRupiah(amount)} ${coin.name}\nMax per give: ${fmtLimit()}\n\nKalo mau give lebih, give berkali-kali aja.` }, { quoted: m });
        if (amount > owned) return sock.sendMessage(from, { text: `❌ Lu cuma punya *${formatRupiah(owned)}* saham *${coin.name}*!` }, { quoted: m });

        const newSenderCrypto = { ...(senderUser.crypto || {}) };
        const newTargetCrypto = { ...(targetUser.crypto || {}) };
        newSenderCrypto[coinId] = owned - amount;
        newTargetCrypto[coinId] = Math.floor(Number(newTargetCrypto[coinId] || 0)) + amount;

        // FIX SAMA KAYAK TF: pake nomor bersih biar gak bikin user kembar
        const newGiveCount = giveCountToday + 1;
        updateUserData(cleanNum(myKey), { crypto: newSenderCrypto, giveDate: todayGive, giveCountToday: newGiveCount });
        updateUserData(cleanNum(targetKey), { crypto: newTargetCrypto });

        return sock.sendMessage(from, {
            text: `*@${myNumber}GIVE:* \`${formatRupiah(amount)} ${coin.name}\`\n👤 Ke: @${targetNumber}\n📊 GIVE hari ini: ${newGiveCount}/${MAX_TF_PER_DAY} (sisa ${MAX_TF_PER_DAY - newGiveCount}x)`,
            mentions: [myJid, targetJid]
        }, { quoted: m });
    }
}