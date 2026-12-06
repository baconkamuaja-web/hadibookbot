import { downloadMediaMessage } from "@whiskeysockets/baileys";
import fs from "fs";
import path from "path";

const OWNER_NUMBERS = ["6289529107162", "34828644831438", "6285198273724", "60929127485615"];

const PREFIX_FILE = "./database/groupPrefix.json";

function readGroupPrefixes() {
    try {
        if (!fs.existsSync("./database")) fs.mkdirSync("./database", { recursive: true });
        if (!fs.existsSync(PREFIX_FILE)) fs.writeFileSync(PREFIX_FILE, "{}");
        return JSON.parse(fs.readFileSync(PREFIX_FILE, "utf-8"));
    } catch { return {}; }
}
function saveGroupPrefixes(data) {
    try {
        if (!fs.existsSync("./database")) fs.mkdirSync("./database", { recursive: true });
        fs.writeFileSync(PREFIX_FILE, JSON.stringify(data, null, 2));
    } catch (e) { console.error("Gagal menyimpan prefix grup:", e.message); }
}
export function getGroupPrefix(groupId, defaultPrefix = ".") {
    const prefixes = readGroupPrefixes();
    return prefixes[clean(groupId)] || defaultPrefix;
}

const clean = (v = "") => String(v).split("@")[0].split(":")[0].replace(/\D/g, "");
const unwrap = (message) => message?.ephemeralMessage?.message || message?.viewOnceMessage?.message || message?.viewOnceMessageV2?.message || message?.viewOnceMessageV2Extension?.message || message?.editedMessage?.message || message;
const getMsg = (m) => unwrap(m?.message) || {};
const getCtx = (m) => {
    const x = getMsg(m);
    return x.extendedTextMessage?.contextInfo || x.imageMessage?.contextInfo || x.videoMessage?.contextInfo || x.documentMessage?.contextInfo || x.conversationContextInfo || null;
};
const getFullText = (m) => {
    const x = getMsg(m);
    return (
        x.conversation ||
        x.extendedTextMessage?.text ||
        x.imageMessage?.caption ||
        x.videoMessage?.caption ||
        x.documentMessage?.caption ||
        x.documentWithCaptionMessage?.message?.documentMessage?.caption ||
        ""
    ).trim();
};
const getSenderIds = (m) => [...new Set(
    [m?.key?.participant, m?.key?.participantAlt, m?.key?.remoteJidAlt, m?.key?.remoteJid]
        .filter(Boolean).map(clean).filter(Boolean)
)];
const isOwner = (m) => !!m?.key?.fromMe || getSenderIds(m).some((id) => OWNER_NUMBERS.includes(id));
const participantIds = (p) => [p?.id, p?.lid, p?.phoneNumber, p?.pn, p?.jid].filter(Boolean).map(clean).filter(Boolean);
const isSameUser = (p, ids) => {
    const pIds = participantIds(p);
    return ids.some((id) => id && pIds.includes(id));
};
const isOwnerParticipant = (p) => participantIds(p).some((id) => OWNER_NUMBERS.includes(id));
const isAdminP = (p) => p?.admin === "admin" || p?.admin === "superadmin";
const getBotIds = (sock) => [sock.user?.id, sock.user?.lid, sock.authState?.creds?.me?.id, sock.authState?.creds?.me?.lid]
    .filter(Boolean).map(clean).filter(Boolean);
const getTargets = (m, args) => {
    const ctx = getCtx(m);
    const out = [];
    if (ctx?.quotedMessage && ctx?.participant) out.push(ctx.participant);
    if (ctx?.mentionedJid?.length) out.push(...ctx.mentionedJid);
    for (const a of (args || [])) {
        const raw = String(a).replace(/[^0-9]/g, "");
        if (raw.length >= 9) out.push(raw + "@s.whatsapp.net");
    }
    return [...new Set(out)];
};
const getGroupCtx = async (sock, from, m) => {
    const meta = await sock.groupMetadata(from);
    const senderIds = getSenderIds(m);
    const botIds = getBotIds(sock);
    const senderP = meta.participants.find((p) => isSameUser(p, senderIds));
    const botP = meta.participants.find((p) => isSameUser(p, botIds));
    return {
        meta, senderIds, botIds, senderP, botP,
        isSenderAdmin: isAdminP(senderP),
        isSenderSuper: senderP?.admin === "superadmin",
        isBotAdmin: isAdminP(botP),
    };
};
const downloadQuotedOrSelf = async (sock, m, ctx, q, kind) => {
    if (q?.[kind]) {
        try {
            const botIds = getBotIds(sock);
            const quotedIsBot = ctx?.participant && botIds.includes(clean(ctx.participant));
            const target = {
                key: { remoteJid: m.key.remoteJid, id: ctx?.stanzaId, participant: ctx?.participant, fromMe: !!quotedIsBot },
                message: { [kind]: q[kind] }
            };
            const b = await downloadMediaMessage(target, "buffer", {}, { reuploadRequest: sock.updateMediaMessage });
            if (b?.length > 100) return b;
        } catch (e) { console.log("download quoted gagal, coba self:", e.message); }
    }
    return downloadMediaMessage(m, "buffer", {}, { reuploadRequest: sock.updateMediaMessage });
};

// Biar message.js bisa ngecek tanpa import ribet: teksnya cekprefix doang tanpa titik?
export const isCekPrefixNoPrefix = (t = "") => {
    const s = String(t || "").trim().toLowerCase();
    return s === "cekprefix" || s === "cek prefix" || s === "cekpref" || s === "prefixnya apa" || s === "prefix apa";
};

export async function handleAiCommand(sock, from, command, text, m, args) {
    const realText = getFullText(m) || String(text || "");
    const cleanText = realText.replace(/^[.!#\/]/, "").trim();
    const parts = cleanText.split(/\s+/);
    let realCommand = String(command || parts[0] || "").toLowerCase().replace(/^[.!#\/]/, "");

    // ===== FIX: cekprefix TANPA TITIK =====
    // Kalo orang ketik "cekprefix" doang tanpa titik, tetep dianggap command cekprefix
    // Ini yang bikin orang yang gatau prefix bisa ngecek
    if (isCekPrefixNoPrefix(realText)) realCommand = "cekprefix";

    if (!["setswgc","swgc","sendswgc","setprefix","prefix","cekprefix","cekpref","d","del","delete","setpp","setgcpp","setgcdec","setgcdesc","setgdesc","setdesc","setgcdesk","setgcname","setgname","setgcnam","setname","kick","promote","demote"].includes(realCommand)) {
        if (command && ["setswgc","swgc","sendswgc","setprefix","prefix","cekprefix","cekpref","d","del","delete","setpp","setgcpp","setgcdec","setgcdesc","setgdesc","setdesc","setgcdesk","setgcname","setgname","setgcnam","setname","kick","promote","demote"].includes(String(command).toLowerCase())) {
        } else { return; }
    }
    command = realCommand || String(command || "").toLowerCase();
    text = realText;
    if (!args || !args.length || String(args.join(" ")).startsWith(".")) { args = parts.slice(1); }

    const isGroup = from.endsWith("@g.us");
    const reply = (t, extra = {}) => sock.sendMessage(from, { text: t, ...extra }, { quoted: m });
    const msg = getMsg(m);

    // ===== .setswgc =====
    if (["setswgc", "swgc", "sendswgc"].includes(command)) {
        if (!isGroup) return reply("❌ Command ini cuma bisa di grup!");
        try {
            const g = await getGroupCtx(sock, from, m);
            if (!isOwner(m) && !g.isSenderAdmin) return reply("❌ Lu bukan admin!");
            const ctx = getCtx(m);
            const q = unwrap(ctx?.quotedMessage);
            const hasImg = !!(q?.imageMessage || msg.imageMessage || q?.documentMessage || msg.documentMessage);
            const hasVid = !!(q?.videoMessage || msg.videoMessage);
            let captionText = parts.slice(1).join(" ").trim();
            if (!captionText && args?.length) captionText = args.join(" ").trim();
            captionText = captionText.replace(/^(setswgc|swgc|sendswgc)\s*/i, "").trim();
            const statusJidList = g.meta.participants.map(p => p.id).filter(Boolean);
            console.log("[SETSWGC] upload ke Status Grup:", from, "member:", statusJidList.length, "caption:", captionText);
            if (hasImg) {
                const kind = (q?.imageMessage || msg.imageMessage) ? "imageMessage" : "documentMessage";
                const buff = await downloadQuotedOrSelf(sock, m, ctx, q, kind);
                if (!buff || buff.length < 100) throw new Error("foto kosong / gagal download. Coba kirim ulang fotonya, jangan forward.");
                await sock.sendMessage("status@broadcast", { image: buff, caption: captionText || undefined, groupJid: from }, { statusJidList });
                return reply("✅ Status Grup berhasil diupload! Cek *Info Grup > Status*.");
            }
            if (hasVid) {
                const buff = await downloadQuotedOrSelf(sock, m, ctx, q, "videoMessage");
                if (!buff || buff.length < 100) throw new Error("video kosong / gagal download.");
                await sock.sendMessage("status@broadcast", { video: buff, caption: captionText || undefined, gifPlayback: false, groupJid: from }, { statusJidList });
                return reply("✅ Status Grup video berhasil diupload! Cek *Info Grup > Status*.");
            }
            if (captionText) {
                await sock.sendMessage("status@broadcast", { text: captionText, groupJid: from }, { statusJidList });
                return reply("✅ Status Grup teks berhasil diupload! Cek *Info Grup > Status*.");
            }
            return reply("❌ Kirim/reply foto/video + *.setswgc <caption>*\nContoh: kirim foto, captionnya *.setswgc Day one...*");
        } catch (e) {
            console.log("SWGC err:", e);
            return reply("❌ Gagal upload Status Grup: " + e.message);
        }
    }

    // ===== cekprefix TANPA TITIK - KHUSUS CEK, SEMUA ORANG BOLEH, GAK PERLU ADMIN =====
    // Ketik di grup: cekprefix (tanpa . / ! / # apapun)
    if (["cekprefix", "cekpref"].includes(command)) {
        if (!isGroup) {
            return reply(`📌 Prefix di chat ini: *.* (default)`);
        }
        const currentPref = getGroupPrefix(from);
        if (currentPref === "") {
            return reply(
                `📌 *PREFIX GRUP INI*\n\n` +
                `Prefix: (tanpa prefix / noprefix)\n\n` +
                `Jadi langsung ketik aja tanpa titik:\n` +
                `menu\n` +
                `lp\n` +
                `d p 1`
            );
        }
        return reply(
            `📌 *PREFIX GRUP INI*\n\n` +
            `Prefix: *${currentPref}*\n\n` +
            `Jadi semua command pake awalan *${currentPref}*, contoh:\n` +
            `${currentPref}menu\n` +
            `${currentPref}lp\n` +
            `${currentPref}d p 1\n\n` +
            `Lupa lagi? Ketik aja: *cekprefix* (tanpa titik)`
        );
    }

    // ===== prefix / setprefix - MASIH PAKE TITIK, KAYAK DULU =====
    if (["setprefix", "prefix"].includes(command)) {
        if (!isGroup) return reply("❌ Command ini cuma bisa di grup!");
        try {
            const g = await getGroupCtx(sock, from, m);
            if (!isOwner(m) && !g.isSenderAdmin) return reply("❌ Lu bukan admin!");
            const inputPrefix = args[0] ? args[0].trim() : "";
            if (!inputPrefix) {
                const currentPref = getGroupPrefix(from);
                return reply(`📌 Prefix grup saat ini: *${currentPref}*\n\nContoh mengubah prefix:\n*.setprefix !*\n*.setprefix #*\n*.setprefix noprefix* (jika tanpa prefix)`);
            }
            const groupIdClean = clean(from);
            const prefixes = readGroupPrefixes();
            if (inputPrefix.toLowerCase() === "noprefix" || inputPrefix === "none") {
                prefixes[groupIdClean] = "";
                saveGroupPrefixes(prefixes);
                return reply("✅ Prefix grup berhasil dihapus (Tanpa Prefix)!");
            }
            prefixes[groupIdClean] = inputPrefix;
            saveGroupPrefixes(prefixes);
            return reply(`✅ Prefix grup berhasil diganti menjadi: *${inputPrefix}*`);
        } catch (e) { return reply("❌ Gagal ganti prefix grup: " + e.message); }
    }

    if (["del", "delete"].includes(command)) {
        const ctx = getCtx(m);
        const stanzaId = ctx?.stanzaId;
        if (!ctx?.quotedMessage || !stanzaId) return reply("Reply pesan yang mau dihapus");
        const quotedParticipant = ctx.participant;
        try {
            const botIds = getBotIds(sock);
            const quotedIsBot = isSameUser({ id: quotedParticipant }, botIds);
            if (isGroup) {
                const g = await getGroupCtx(sock, from, m);
                const quotedIsSender = isSameUser({ id: quotedParticipant }, g.senderIds);
                if (!isOwner(m) && !g.isSenderAdmin && !quotedIsSender) return reply("❌ Lu cuma bisa hapus pesan lu sendiri.\nHapus pesan orang lain khusus admin.");
                if (!quotedIsBot && !g.isBotAdmin) return reply("❌ Bot harus jadi admin dulu buat hapus pesan orang lain!");
            } else if (!quotedIsBot) return reply("❌ Di chat pribadi, bot cuma bisa hapus pesan bot sendiri.");
            await sock.sendMessage(from, { delete: { remoteJid: from, fromMe: quotedIsBot, id: stanzaId, participant: quotedIsBot ? undefined : quotedParticipant } });
            await new Promise((r) => setTimeout(r, 300));
            await sock.sendMessage(from, { delete: m.key }).catch(() => {});
        } catch (e) { return reply(`Gagal hapus: ${e.message}\n\nNote: Di grup, bot harus jadi ADMIN buat bisa hapus pesan orang lain.`); }
        return;
    }

    if (command === "setpp") {
        if (!isOwner(m)) return reply("❌ Khusus owner!");
        const ctx = getCtx(m);
        const q = unwrap(ctx?.quotedMessage);
        const hasImg = q?.imageMessage || msg.imageMessage;
        if (!hasImg) return reply("❌ Kirim / reply foto + *.setpp*");
        try {
            const buff = await downloadQuotedOrSelf(sock, m, ctx, q, "imageMessage");
            if (!buff || buff.length < 100) throw new Error("foto kosong");
            await sock.updateProfilePicture(sock.user.id, buff);
            return reply("✅");
        } catch (e) { return reply("❌ Gagal ganti PP: " + e.message); }
    }

    if (command === "setgcpp") {
        if (!isGroup) return reply("❌ Command ini cuma bisa di grup!");
        try {
            const g = await getGroupCtx(sock, from, m);
            if (!isOwner(m) && !g.isSenderAdmin) return reply("❌ Lu bukan admin!");
            if (!g.isBotAdmin) return reply("❌ Bot harus jadi admin dulu!");
            const ctx = getCtx(m);
            const q = unwrap(ctx?.quotedMessage);
            const hasImg = q?.imageMessage || msg.imageMessage;
            if (!hasImg) return reply("❌ Kirim / reply foto + *.setgcpp*");
            const buff = await downloadQuotedOrSelf(sock, m, ctx, q, "imageMessage");
            if (!buff || buff.length < 100) throw new Error("foto kosong");
            await sock.updateProfilePicture(from, buff);
            return reply("✅ Foto grup berhasil diganti!");
        } catch (e) { return reply("❌ Gagal ganti foto grup: " + e.message); }
    }

    if (["setgcdec", "setgcdesc", "setgdesc", "setdesc", "setgcdesk"].includes(command)) {
        if (!isGroup) return reply("❌ Command ini cuma bisa di grup!");
        const newDesc = parts.slice(1).join(" ").trim();
        if (!newDesc) return reply("Contoh:\n*.setgcdec Grup jualan, no spam*");
        try {
            const g = await getGroupCtx(sock, from, m);
            if (!isOwner(m) && !g.isSenderAdmin) return reply("❌ Lu bukan admin!");
            if (!g.isBotAdmin) return reply("❌ Bot harus jadi admin dulu!");
            await sock.groupUpdateDescription(from, newDesc);
            return reply(`✅ Deskripsi grup berhasil diganti:\n${newDesc}`);
        } catch (e) { return reply("❌ Gagal ganti deskripsi: " + e.message); }
    }

    if (["setgcname", "setgname", "setgcnam", "setname"].includes(command)) {
        if (!isGroup) return reply("❌ Command ini cuma bisa di grup!");
        const newName = parts.slice(1).join(" ").trim();
        if (!newName) return reply("Contoh:\n*.setgcname GCKOS OFFICIAL*");
        if (newName.length > 25) return reply("❌ Nama grup maksimal 25 huruf (limit WhatsApp)!");
        try {
            const g = await getGroupCtx(sock, from, m);
            if (!isOwner(m) && !g.isSenderAdmin) return reply("❌ Lu bukan admin!");
            if (!g.isBotAdmin) return reply("❌ Bot harus jadi admin dulu!");
            await sock.groupUpdateSubject(from, newName);
            return reply(`✅ Nama grup berhasil diganti jadi:\n*${newName}*`);
        } catch (e) { return reply("❌ Gagal ganti nama grup: " + e.message); }
    }

    if (!["kick", "promote", "demote"].includes(command)) return;
    if (!isGroup) return reply("❌ Command ini cuma bisa di grup!");
    try {
        const g = await getGroupCtx(sock, from, m);
        const { meta, senderIds, botIds } = g;
        if (!isOwner(m) && !g.isSenderAdmin) return reply("❌ Lu bukan admin!");
        if (!g.isBotAdmin) return reply("❌ Bot harus jadi admin dulu!");
        const targets = getTargets(m, args);
        if (!targets.length) return reply(`Cara pakai:\nReply chat orang, terus:\n*.${command}*\n\nAtau:\n*.${command} @orang*\n*.${command} 62812xxx*`);
        const sukses = [], gagal = [];
        const done = new Set();
        for (const t of targets) {
            const targetP = meta.participants.find((p) => isSameUser(p, [clean(t)]));
            if (!targetP) { gagal.push(`• ${clean(t)}: gak ada di grup`); continue; }
            if (done.has(targetP.id)) continue;
            done.add(targetP.id);
            const targetJid = targetP.id;
            const tNum = clean(targetJid);
            if (isSameUser(targetP, botIds)) { gagal.push(`• @${tNum}: itu bot sendiri`); continue; }
            if (isSameUser(targetP, senderIds) && !isOwner(m)) { gagal.push(`• @${tNum}: gak bisa ${command} diri sendiri`); continue; }
            if (isOwnerParticipant(targetP) && !isOwner(m)) { gagal.push(`• @${tNum}: itu owner bot`); continue; }
            if (targetP.admin === "superadmin") { gagal.push(`• @${tNum}: itu owner grup`); continue; }
            if (command === "kick" && targetP.admin && !g.isSenderSuper && !isOwner(m)) { gagal.push(`• @${tNum}: dia admin, cuma owner grup yang bisa kick dia`); continue; }
            if (command === "demote" && targetP.admin && !g.isSenderSuper && !isOwner(m)) { gagal.push(`• @${tNum}: dia admin, cuma owner grup yang bisa demote dia`); continue; }
            if (command === "promote" && targetP.admin) { gagal.push(`• @${tNum}: dia udah admin`); continue; }
            if (command === "demote" && !targetP.admin) { gagal.push(`• @${tNum}: dia bukan admin`); continue; }
            try {
                await sock.groupParticipantsUpdate(from, [targetJid], command === "kick" ? "remove" : command);
                sukses.push({ num: tNum, jid: targetJid });
                await new Promise((r) => setTimeout(r, 400));
            } catch (e) { gagal.push(`• @${tNum}: gagal (${e.message})`); }
        }
        let out = "";
        if (sukses.length) {
            const verb = command === "kick" ? "berhasil di-kick dari grup" : command === "promote" ? "menjadi admin 👑" : "menjadi member";
            out += `✅ ${command}` + sukses.map((s) => `: @${s.num} \`${verb}\``).join("\n") + "\n\n";
        }
        if (gagal.length) out += `❌ Gagal:\n` + gagal.join("\n");
        return reply(out.trim(), { mentions: [...new Set(sukses.map((s) => s.jid))] });
    } catch (e) { return reply(`❌ Gagal .${command}: ${e.message}`); }
}
export const handleGroupCommands = handleAiCommand;