import fs from "fs";
import path from "path";
import { createRequire } from "module";

const BAN_FILE = "./database/ban.json";
const BAN_GC_FILE = "./database/ban_gc.json";
const REDEEM_FILE = "./database/redeem.json";
const GC_ON_FILE = "./database/gc_on.json";
const FREEZE_FILE = "./database/freeze.json";
if (!globalThis.BOT_START) globalThis.BOT_START = Date.now();
const BOT_START = globalThis.BOT_START;
if (!globalThis.__CLEANING) globalThis.__CLEANING = false;

const ONLY_GROUP = true;

export const OWNER_LIDS = ["34828644831438", "108216616788186", "60929127485615", "41210563547328", "166817200914455", "109427596243096", "114306947498086", "29000340648034"];
export const OWNER_PNS = ["6289529107162", "6285198273724", "60196381032", "6285821633394"];
export const STAFF_LIDS = ["41210563547328", "108216616788186", "166817200914455"];
export const STAFF_PNS = [];
const baca = "\u200e".repeat(4000);

export function isBotFrozen() {
    try {
        if (globalThis.__BOT_FROZEN) return true;
        if (!fs.existsSync(FREEZE_FILE)) return false;
        const j = JSON.parse(fs.readFileSync(FREEZE_FILE, "utf-8"));
        if (j?.frozen) {
            globalThis.__BOT_FROZEN = true;
            return true;
        }
        return false;
    } catch {
        return !!globalThis.__BOT_FROZEN;
    }
}

export function setBotFrozen(on, by = "-", reason = "") {
    globalThis.__BOT_FROZEN = !!on;
    try {
        if (!fs.existsSync("./database")) fs.mkdirSync("./database", { recursive: true });
        fs.writeFileSync(FREEZE_FILE, JSON.stringify({ frozen: !!on, by, reason, at: Date.now() }, null, 2));
    } catch (e) {
        console.log("freeze save err:", e.message);
    }
}

export function getFreezeInfo() {
    try {
        return JSON.parse(fs.readFileSync(FREEZE_FILE, "utf-8"));
    } catch {
        return null;
    }
}

function formatUptime(ms) {
    const d = Math.floor(ms / 1000);
    const hari = Math.floor(d / 86400);
    const jam = Math.floor((d % 86400) / 3600);
    const menit = Math.floor((d % 3600) / 60);
    const detik = d % 60;
    if (hari > 0) return `${hari} hari ${jam} jam ${menit} menit`;
    if (jam > 0) return `${jam} jam ${menit} menit ${detik} detik`;
    if (menit > 0) return `${menit} menit ${detik} detik`;
    return `${detik} detik`;
}

function ensureDB() {
    if (!fs.existsSync("./database")) fs.mkdirSync("./database", { recursive: true });
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const readRedeemDB = () => {
    try {
        return JSON.parse(fs.readFileSync(REDEEM_FILE, "utf-8"));
    } catch {
        return {};
    }
};

const writeRedeemDB = (obj) => {
    try {
        ensureDB();
        fs.writeFileSync(REDEEM_FILE, JSON.stringify(obj, null, 2));
    } catch {}
};

export function isRedeemExpired(codeData) {
    if (!codeData) return true;
    if (!codeData.expiresAt) return false;
    return Date.now() > codeData.expiresAt;
}

export function getRedeem(code) {
    const db = readRedeemDB();
    const data = db[String(code || "").toUpperCase()];
    if (!data) return null;
    if (isRedeemExpired(data)) {
        delete db[String(code || "").toUpperCase()];
        writeRedeemDB(db);
        return null;
    }
    return data;
}

export function cleanupExpiredRedeem() {
    const db = readRedeemDB();
    let hapus = 0;
    for (const k of Object.keys(db)) {
        if (isRedeemExpired(db[k])) {
            delete db[k];
            hapus++;
        }
    }
    if (hapus) writeRedeemDB(db);
    return hapus;
}

function parseDuration(str) {
    const m = String(str || "").trim().match(/(\d+)\s*(detik|sec|s|menit|min|m|jam|h|hari|d|minggu|w)\s*$/i);
    if (!m) return null;
    const n = parseInt(m[1]);
    const u = m[2].toLowerCase();
    const map = { s: 1000, sec: 1000, detik: 1000, m: 60000, min: 60000, menit: 60000, h: 3600000, jam: 3600000, d: 86400000, hari: 86400000, w: 604800000, minggu: 604800000 };
    const ms = n * (map[u] || 0);
    if (!ms) return null;
    return { ms, raw: m[0].trim(), label: formatDuration(ms) };
}

function formatDuration(ms) {
    if (ms < 60000) return `${Math.floor(ms / 1000)} detik`;
    if (ms < 3600000) return `${Math.floor(ms / 60000)} menit`;
    if (ms < 86400000) return `${Math.floor(ms / 3600000)} jam`;
    if (ms < 604800000) return `${Math.floor(ms / 86400000)} hari`;
    return `${Math.floor(ms / 604800000)} minggu`;
}

function formatSisa(ms) {
    if (ms <= 0) return "habis";
    const d = Math.floor(ms / 86400000);
    const h = Math.floor((ms % 86400000) / 3600000);
    const mnt = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    if (d > 0) return `${d} hari ${h} jam`;
    if (h > 0) return `${h} jam ${mnt} menit`;
    if (mnt > 0) return `${mnt} menit ${s} detik`;
    return `${s} detik`;
}

const DUR_MS = { s: 1000, sec: 1000, detik: 1000, m: 60000, min: 60000, menit: 60000, h: 3600000, jam: 3600000, d: 86400000, hari: 86400000, w: 604800000, minggu: 604800000 };

function splitRedeemDuration(full) {
    const txt = String(full || "").trim();
    const permanen = { rest: txt, durationMs: 0, durationLabel: "PERMANEN", expiresAt: null };
    const m = txt.match(/(?:^|\s)(\d+)(detik|sec|menit|min|jam|hari|minggu|s|m|h|d|w)\s*$/i)
        || txt.match(/(?:^|\s)(\d+)\s+(detik|sec|menit|min|jam|hari|minggu)\s*$/i);
    if (!m) return permanen;
    const ms = parseInt(m[1]) * (DUR_MS[m[2].toLowerCase()] || 0);
    if (!ms) return permanen;
    return { rest: txt.slice(0, m.index).trim(), durationMs: ms, durationLabel: formatDuration(ms), expiresAt: Date.now() + ms };
}

function parseMoneyValue(s) {
    const t = String(s || "").toLowerCase().replace(/rp|\s/g, "");
    let m = t.match(/^(\d+(?:[.,]\d+)?)e(\d+)$/);
    if (m) {
        const [i, f = ""] = m[1].replace(",", ".").split(".");
        const exp = parseInt(m[2]);
        if (exp >= f.length) return BigInt(i + f + "0".repeat(exp - f.length));
        return BigInt(i + f) / (10n ** BigInt(f.length - exp));
    }
    m = t.match(/^([\d.,]+)(k|rb|jt)?$/);
    if (!m) return 0n;
    if (m[2]) {
        const mult = m[2] === "jt" ? 1000000n : 1000n;
        const [i, f = ""] = m[1].replace(",", ".").split(".");
        return BigInt(i || "0") * mult + (BigInt((f + "000").slice(0, 3)) * mult) / 1000n;
    }
    return BigInt(m[1].replace(/[.,]/g, "") || "0");
}

const bigToValue = (b) => (b <= 9007199254740991n ? Number(b) : b.toString());
const fmtBigDots = (b) => b.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const textAfterCommand = (text, command) => {
    const t = String(text || "");
    const i = t.toLowerCase().indexOf(String(command).toLowerCase());
    return (i === -1 ? t.slice(command.length + 1) : t.slice(i + command.length)).trim();
};

const cleanNum = (v = "") => String(v || "").split("@")[0].split(":")[0].replace(/\D/g, "");

const GC_LIST_FILE = "./database/gc_list.json";

const cleanGcId = (v = "") => {
    let s = String(v || "").trim();
    if (!s) return "";
    if (s.includes("@g.us")) return s.split("@")[0].replace(/\D/g, "") + "@g.us";
    const num = s.replace(/\D/g, "");
    if (num.length >= 10) return num + "@g.us";
    return s;
};

const isGcUid = (v = "") => {
    const s = String(v || "").trim();
    if (s.includes("@g.us")) return true;
    const num = s.replace(/\D/g, "");
    return /^\d+$/.test(s) && num.length >= 10;
};

async function getGroupsSorted(sock) {
    let groups = [];
    try {
        groups = Object.values(await sock.groupFetchAllParticipating());
    } catch {
        groups = [];
    }
    groups.sort((a, b) => {
        const na = String(a.subject || "").toLowerCase();
        const nb = String(b.subject || "").toLowerCase();
        if (na !== nb) return na.localeCompare(nb);
        return String(a.id).localeCompare(String(b.id));
    });
    try {
        if (!fs.existsSync("./database")) fs.mkdirSync("./database", { recursive: true });
        const map = {};
        groups.forEach((g, i) => {
            map[i + 1] = { id: g.id, subject: g.subject };
        });
        fs.writeFileSync(GC_LIST_FILE, JSON.stringify({ updatedAt: Date.now(), groups: map }, null, 2));
    } catch {}
    return groups;
}

function resolveGcByRef(groups, ref) {
    if (!ref) return null;
    const r = String(ref).trim();
    if (isGcUid(r)) {
        const asId = cleanGcId(r);
        const found = groups.find(g => g.id === asId);
        if (found) return found;
        return { id: asId, subject: asId };
    }
    if (/^\d+$/.test(r) && r.length <= 4) {
        const idx = parseInt(r) - 1;
        if (idx >= 0 && idx < groups.length) return groups[idx];
    }
    const low = r.toLowerCase();
    return groups.find(g => String(g.subject || "").toLowerCase().includes(low)) || null;
}

function isNomorHPDisplay(num) {
    const n = cleanNum(num);
    return n.startsWith("62") && n.length >= 10 && n.length <= 13;
}

async function buildLidMapDisplay(sock, groupJid) {
    const map = new Map();
    if (!sock || !groupJid || !String(groupJid).endsWith("@g.us")) return map;
    try {
        const meta = await sock.groupMetadata(groupJid);
        for (const p of (meta?.participants || [])) {
            const nums = [p.id, p.jid, p.lid, p.phoneNumber].map(cleanNum).filter(Boolean);
            const phone = nums.find(n => isNomorHPDisplay(n));
            if (!phone) continue;
            for (const n of nums) if (n !== phone) map.set(n, phone);
        }
    } catch {}
    return map;
}

function displayWaMe(lidOrPn, lidMap) {
    const n = cleanNum(lidOrPn);
    if (!n) return "-";
    if (isNomorHPDisplay(n)) return `https://wa.me/${n}`;
    const mapped = lidMap?.get(n);
    if (mapped && isNomorHPDisplay(mapped)) return `https://wa.me/${mapped}`;
    return n;
}

function splitJid(jid) {
    if (!jid) return { lid: "", pn: "" };
    const num = cleanNum(jid);
    if (jid.endsWith("@lid")) return { lid: num, pn: "" };
    if (jid.endsWith("@s.whatsapp.net")) return { lid: "", pn: num };
    return { lid: num, pn: num };
}

function isSameNum(a, b) {
    const x = cleanNum(a);
    const y = cleanNum(b);
    return !!x && !!y && x === y;
}

function isMatchBan(b, targets) {
    const fields = [b.number, b.lid, b.pn].filter(Boolean);
    const t = targets.filter(Boolean);
    return t.some(x => fields.some(f => isSameNum(f, x)));
}

export function isUserBanned(lid, pn) {
    const list = getBannedUsers();
    return list.find(b => isMatchBan(b, [lid, pn])) || null;
}

export function isGroupBannedWithExpiry(groupJid) {
    const list = getBannedGroups();
    return list.find(b => b.id === groupJid) || null;
}

export function getBannedUsers() {
    try {
        ensureDB();
        if (!fs.existsSync(BAN_FILE)) {
            fs.writeFileSync(BAN_FILE, "[]");
            return [];
        }
        const p = JSON.parse(fs.readFileSync(BAN_FILE, "utf-8"));
        if (!Array.isArray(p)) return [];
        const now = Date.now();
        return p.filter(b => !b.bannedUntil || now <= Number(b.bannedUntil));
    } catch {
        return [];
    }
}

function saveBannedUsers(data) {
    try {
        ensureDB();
        fs.writeFileSync(BAN_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (e) {
        console.log("❌ GAGAL SAVE BAN:", e.message);
        return false;
    }
}

export function getBannedGroups() {
    try {
        ensureDB();
        if (!fs.existsSync(BAN_GC_FILE)) {
            fs.writeFileSync(BAN_GC_FILE, "[]");
            return [];
        }
        const p = JSON.parse(fs.readFileSync(BAN_GC_FILE, "utf-8"));
        if (!Array.isArray(p)) return [];
        const now = Date.now();
        const aktif = p.filter(b => b.reason !== "OFF" && (!b.bannedUntil || now <= Number(b.bannedUntil)));
        if (aktif.length !== p.length) {
            try { fs.writeFileSync(BAN_GC_FILE, JSON.stringify(aktif, null, 2)); } catch {}
        }
        return aktif;
    } catch {
        return [];
    }
}

function saveBannedGroups(data) {
    try {
        ensureDB();
        fs.writeFileSync(BAN_GC_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.log("❌ GAGAL SAVE BAN GC:", e.message);
    }
}

export function isGroupBanned(groupJid) {
    return isGroupBannedWithExpiry(groupJid);
}

export function getOnGroups() {
    try {
        ensureDB();
        if (!fs.existsSync(GC_ON_FILE)) {
            fs.writeFileSync(GC_ON_FILE, "[]");
            return [];
        }
        const p = JSON.parse(fs.readFileSync(GC_ON_FILE, "utf-8"));
        return Array.isArray(p) ? p : [];
    } catch {
        return [];
    }
}

function saveOnGroups(data) {
    try {
        ensureDB();
        fs.writeFileSync(GC_ON_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.log("❌ GAGAL SAVE GC_ON:", e.message);
    }
}

export function isGroupOn(groupJid) {
    if (!groupJid || !groupJid.endsWith("@g.us")) return true;
    return getOnGroups().includes(groupJid);
}

export function setGroupOn(groupJid) {
    const list = getOnGroups();
    if (!list.includes(groupJid)) {
        list.push(groupJid);
        saveOnGroups(list);
    }
}

export function setGroupOff(groupJid) {
    saveOnGroups(getOnGroups().filter(id => id !== groupJid));
}

export function isGroupOffNow(groupJid) {
    return !getOnGroups().includes(groupJid);
}

export function isGroupBlocked(groupJid) {
    if (!groupJid || !groupJid.endsWith("@g.us")) return false;
    if (isGroupBanned(groupJid)) return true;
    return !isGroupOn(groupJid);
}

export function getSenderIds(m, from) {
    const rawPart = m?.key?.participant || "";
    const rawAlt = m?.key?.participantAlt || "";
    const isLid = (j) => j.endsWith("@lid");
    const isPn = (j) => j.endsWith("@s.whatsapp.net");
    let lid = "";
    let pn = "";
    if (isLid(rawPart)) lid = rawPart.split("@")[0].split(":")[0];
    else if (isPn(rawPart)) pn = rawPart.split("@")[0].split(":")[0];
    if (isLid(rawAlt)) lid = lid || rawAlt.split("@")[0].split(":")[0];
    else if (isPn(rawAlt)) pn = pn || rawAlt.split("@")[0].split(":")[0];
    const ctx = m?.message?.extendedTextMessage?.contextInfo || m?.message?.imageMessage?.contextInfo || null;
    if ((!lid || !pn) && ctx) {
        if (ctx.participant) {
            const s = splitJid(ctx.participant);
            lid = lid || s.lid;
            pn = pn || s.pn;
        }
        if (ctx.participantAlt) {
            const s = splitJid(ctx.participantAlt);
            lid = lid || s.lid;
            pn = pn || s.pn;
        }
    }
    if (!lid && !pn) {
        const r = from?.split("@")[0]?.split(":")[0] || "";
        if (from?.endsWith("@lid")) lid = r;
        else pn = r;
    }
    if (!lid) lid = pn;
    if (!pn) pn = lid;
    return { lid, pn };
}

export function isOwnerByIds(lid, pn, m) {
    return [lid, pn].some(id => id && (OWNER_LIDS.includes(id) || OWNER_PNS.includes(id)));
}

export function isStaffByIds(lid, pn) {
    return [lid, pn].some(id => id && (STAFF_LIDS.includes(id) || STAFF_PNS.includes(id)));
}

function isTargetOwner(tLid, tPn) {
    return [tLid, tPn].some(id => id && (OWNER_LIDS.includes(id) || OWNER_PNS.includes(id)));
}

function clearSpamMemory(...ids) {
    const bans = globalThis.__SPAM_BANS;
    const trk = globalThis.__SPAM_TRACKER;
    for (const id of ids.flat()) {
        const n = cleanNum(id);
        if (!n) continue;
        bans?.delete(n);
        trk?.delete(n);
    }
}

function splitReasonDuration(full) {
    let txt = String(full || "").trim();
    const dur = parseDuration(txt);
    if (dur) {
        const reason = txt.slice(0, txt.length - dur.raw.length).trim() || "Melanggar aturan";
        return { reason, durationMs: dur.ms, durationLabel: dur.label, bannedUntil: Date.now() + dur.ms };
    }
    return { reason: txt || "Melanggar aturan", durationMs: 0, durationLabel: "PERMANEN", bannedUntil: null };
}

function getContextInfo(msg, m) {
    const candidates = [
        msg?.extendedTextMessage?.contextInfo,
        msg?.imageMessage?.contextInfo,
        msg?.videoMessage?.contextInfo,
        msg?.ephemeralMessage?.message?.extendedTextMessage?.contextInfo,
        msg?.viewOnceMessage?.message?.extendedTextMessage?.contextInfo,
        msg?.viewOnceMessageV2?.message?.extendedTextMessage?.contextInfo,
        m?.message?.extendedTextMessage?.contextInfo,
        m?.message?.imageMessage?.contextInfo,
        m?.message?.videoMessage?.contextInfo,
        m?.message?.ephemeralMessage?.message?.extendedTextMessage?.contextInfo,
    ];
    return candidates.find(c => c && (c.mentionedJid?.length || c.participant || c.participantAlt || c.stanzaId)) || candidates.find(Boolean) || null;
}

function parseBanTarget(text, command, ctx) {
    let rest = textAfterCommand(text, command);
    let targetLID = "";
    let targetPN = "";
    let targetJid = "";
    if (ctx?.mentionedJid?.length) {
        const mj = ctx.mentionedJid[0];
        const s = splitJid(mj);
        targetLID = s.lid;
        targetPN = s.pn;
        targetJid = mj;
        if (ctx.participantAlt) {
            const b = splitJid(ctx.participantAlt);
            if (!targetLID) targetLID = b.lid;
            if (!targetPN) targetPN = b.pn;
        }
        if (ctx.participant) {
            const a = splitJid(ctx.participant);
            if (!targetLID) targetLID = a.lid;
            if (!targetPN) targetPN = a.pn;
        }
        rest = rest.replace(/@\S+/g, "").trim();
    } else if (ctx?.participant || ctx?.participantAlt) {
        const a = splitJid(ctx.participant || "");
        const b = splitJid(ctx.participantAlt || "");
        targetLID = a.lid || b.lid;
        targetPN = a.pn || b.pn;
        targetJid = ctx.participant || ctx.participantAlt || "";
    } else {
        const first = rest.split(/\s+/)[0] || "";
        const clean = first.replace(/[^0-9]/g, "");
        if (clean.length >= 8) {
            let num = clean;
            if (num.startsWith("0")) num = "62" + num.slice(1);
            targetPN = num;
            targetLID = num;
            targetJid = `${num}@s.whatsapp.net`;
            rest = rest.split(/\s+/).slice(1).join(" ").trim();
        }
    }
    if (!targetLID && targetPN) targetLID = targetPN;
    if (!targetPN && targetLID && isNomorHPDisplay(targetLID)) targetPN = targetLID;
    const { reason, durationMs, durationLabel, bannedUntil } = splitReasonDuration(rest);
    return { targetLID, targetPN, targetJid, reason, durationMs, durationLabel, bannedUntil };
}

function parseBangcTarget(text, command) {
    let rest = textAfterCommand(text, command);
    const parts = rest.split(/\s+/).filter(Boolean);
    let targetArg = "";
    let raw = rest;
    if (parts.length && (/^\d+$/.test(parts[0]) || parts[0].includes("@g.us") || parts[0].includes("120363") || parts[0].toLowerCase() === "all" || parts[0].toLowerCase() === "semua")) {
        targetArg = parts[0];
        raw = parts.slice(1).join(" ").trim();
    }
    const { reason, durationMs, durationLabel, bannedUntil } = splitReasonDuration(raw);
    return { targetArg, reason, durationMs, durationLabel, bannedUntil };
}

function getFileSizeRecursive(p) {
    try {
        const st = fs.statSync(p);
        if (st.isFile()) return st.size;
        if (st.isDirectory()) return fs.readdirSync(p).reduce((a, f) => a + getFileSizeRecursive(path.join(p, f)), 0);
    } catch {
        return 0;
    }
    return 0;
}

function fmtMB(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

async function hapusChatGCSantai(sock, groups, onProgress) {
    let hapus = 0;
    let gagal = 0;
    const gagalList = [];
    for (let idx = 0; idx < groups.length; idx++) {
        const g = groups[idx];
        try {
            if (typeof sock.chatModify === "function") {
                await sock.chatModify({ delete: true, lastMessages: [] }, g.id);
            } else if (typeof sock.deleteChat === "function") {
                await sock.deleteChat(g.id);
            }
            hapus++;
        } catch (e) {
            gagal++;
            gagalList.push(g.subject || g.id);
        }
        if (onProgress) {
            try { await onProgress(idx + 1, groups.length, hapus, gagal); } catch {}
        }
        await sleep(2000);
        if ((idx + 1) % 5 === 0 && idx + 1 < groups.length) {
            await sleep(3000);
        }
    }
    return { hapus, gagal, gagalList };
}

export async function handleOwnerCommands(sock, from, command, text, msg, m, OWNER_NUMBERS, senderNumber, readDatabase, saveDatabase, updateUserData, senderJid, ownerCheck) {
    const { lid, pn } = getSenderIds(m, from);
    const myLID = lid;
    const myPN = pn;
    const isOwner = !!ownerCheck || isOwnerByIds(myLID, myPN, m);
    const botNomor = cleanNum(sock?.user?.id || "");
    const isJadibotOwner = !!botNomor && (myLID === botNomor || myPN === botNomor || cleanNum(senderNumber) === botNomor || cleanNum(senderJid) === botNomor || !!m?.key?.fromMe);
    const isJadibot = !!botNomor && !OWNER_PNS.includes(botNomor) && !OWNER_LIDS.includes(botNomor);
    const isBotOwner = isOwner || isJadibotOwner;
    if (ONLY_GROUP && !String(from || "").endsWith("@g.us") && !isBotOwner) return true;
    if (globalThis.__CLEANING && ["clean", "bersihin", "clearcache"].includes(command)) {
        return sock.sendMessage(from, { text: `⏳ Bot lagi cleaning, tunggu kelar dulu ya.\nJangan dobel .clean, biar ga numpuk.` }, { quoted: m });
    }
    const isStaff = isOwner || isStaffByIds(myLID, myPN);
    const staffAllowed = ["ban", "unban", "listban", "listgc", "on", "off"];
    const ownerOnly = ["ec", "reload", "r", "restart", "rs", "out", "logout", "exit", "addstaff", "delstaff", "liststaff", "credeem", "crdm", "credeem", "listredeem", "delredeem", "clean", "bersihin", "clearcache", "freeze", "unfreeze", "unfrezee", "thaw", "bangc", "unbangc", "listbangc", "bangroup", "unbangroup", "listbangroup"];
    if (isJadibot && !isOwner && ["ban", "unban", "listban", "bangc", "unbangc", "listbangc", "bangroup", "unbangroup", "listbangroup", "ec", "reload", "r", "restart", "rs", "out", "logout", "exit", "freeze", "unfreeze", "unfrezee", "thaw", "clean", "bersihin", "clearcache", "credeem", "crdm", "listredeem", "delredeem", "addstaff", "delstaff", "liststaff"].includes(command)) {
        return sock.sendMessage(from, { text: "❌ Jadibot gak boleh pake command ini! Khusus Owner asli." }, { quoted: m });
    }
    if (["bangc", "bangroup", "unbangc", "unbangroup", "listbangc", "listbangroup"].includes(command)) {
        if (!isOwner) return true;
    }
    if (["owner", "own"].includes(command)) return sock.sendMessage(from, { text: `*OWNER HADIBOOK BOT*\n\n📱 Owner: 6289529107162\nwa.me/6289529107162\n${baca}\n\`About\`\n\nHi users, welcome to the Hadibook bot. Here, we provide a variety of WhatsApp bot commands and uses.\n\nIt all started with the owner seeing several types of bots, Shizuno bot, Rem bot, Naoki bot, and others, including Shiroine. Sometimes I also think, can I make my own bot... and Boom, the creation of Hadibook bot with 1 creator.\n\`Hadi~\`` }, { quoted: m });
    if (["runtime", "rt"].includes(command)) {
        const uptime = formatUptime(process.uptime() * 1000);
        return sock.sendMessage(from, { text: `⏳ Uptime: \`[${uptime}]\`\n\n\`Don't Chat Bot\`` }, { quoted: m });
    }
    if (ownerOnly.includes(command) && !isOwner) return sock.sendMessage(from, { text: "❌ Khusus Owner!" }, { quoted: m });
    if (staffAllowed.includes(command) && !isOwner && !isStaff && !(["on", "off"].includes(command) && isJadibotOwner)) return sock.sendMessage(from, { text: "❌ Khusus Owner / Staff!" }, { quoted: m });
    if (["freeze", "unfreeze", "unfrezee", "thaw"].includes(command)) {
        if (!isBotOwner) return sock.sendMessage(from, { text: "❌ Khusus Owner!" }, { quoted: m });
        const arg = textAfterCommand(text, command).trim();
        if (command === "freeze") {
            if (arg.toLowerCase() === "status") {
                const info = getFreezeInfo();
                return sock.sendMessage(from, { text: info?.frozen ? `🧊 *BOT LAGI FREEZE*\n\nOleh: ${info.by}\nSejak: ${new Date(info.at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}\nAlasan: ${info.reason || "-"}\n\nUnfreeze: *.unfreeze*` : `✅ Bot lagi gak freeze, aman.` }, { quoted: m });
            }
            setBotFrozen(true, myPN, arg || "otak-atik file");
            return sock.sendMessage(from, { text: `🧊` }, { quoted: m });
        }
        setBotFrozen(false, myPN, "");
        globalThis.__BOT_RELOAD = Date.now();
        try {
            const now = new Date();
            fs.utimeSync(new URL(import.meta.url).pathname, now, now);
        } catch {}
        return sock.sendMessage(from, { text: `🔥` }, { quoted: m });
    }
    if (["out", "logout", "exit"].includes(command)) {
        const arg = textAfterCommand(text, command).trim().toLowerCase();
        if (arg !== "ya") {
            return sock.sendMessage(from, { text: `⚠️ *YAKIN MAU OUT?*\n\nBot bakal:\n1. Logout dari WA\n2. Hapus auth_info (sesi)\n3. Process exit (bot mati total)\n\nKetik:\n*.out ya*` }, { quoted: m });
        }
        try { await sock.sendMessage(from, { text: `👋 *OUT*\nBot logout & exit...` }, { quoted: m }); } catch {}
        try { await sock.logout(); } catch {}
        try { fs.rmSync("./auth_info", { recursive: true, force: true }); } catch {}
        try { fs.rmSync("./auth", { recursive: true, force: true }); } catch {}
        setTimeout(() => process.exit(0), 1000);
        return;
    }
    if (["clean", "bersihin", "clearcache"].includes(command)) {
        const argRaw = textAfterCommand(text, command).trim();
        const arg = argRaw.toLowerCase();
        if (arg === "all" || arg === "all ya" || arg === "semua" || arg === "semua ya") {
            if (!arg.includes(" ya")) {
                return sock.sendMessage(from, { text: `⚠️ *YAKIN CLEAN ALL?*\n\nIni bakal hapus (SANTAI, pelan-pelan):\n1. ✅ Semua chat GC (bot tetap di GC) - 1 GC / 2 detik\n2. ✅ File sampah cache/tmp\n3. ✅ Encounter dungeon stuck\n4. ✅ Redeem expired\n\nGa bisa dibalikin, tapi aman ga nge-spam console.\nPas cleaning, bot tetep bisa bales command lain, yang di-block cuma .clean dobel.\n\nKetik:\n*.clean all ya*` }, { quoted: m });
            }
            globalThis.__CLEANING = true;
            try {
                let groups = [];
                try { groups = await getGroupsSorted(sock); } catch {}
                await sock.sendMessage(from, { text: `🧹 *CLEAN ALL DIMULAI - MODE SANTAI*\n\nTotal GC: ${groups.length}\nKecepatan: 1 GC / 2 detik, istirahat 3 detik tiap 5 GC\nBot tetep bisa bales command lain kok, santai aja.` }, { quoted: m });
                let lastProgress = 0;
                const { hapus: hapusGC, gagal: gagalGC } = await hapusChatGCSantai(sock, groups, async (ke, total) => {
                    if (ke - lastProgress >= 5 || ke === total) {
                        lastProgress = ke;
                        try { await sock.sendMessage(from, { text: `🧹 Clean all jalan... ${ke}/${total} GC (${Math.round(ke/total*100)}%)` }); } catch {}
                    }
                });
                let fileDihapus = 0;
                let bytesDihapus = 0;
                const CLEAN_DIRS_ALL = ["./tmp", "./cache", "./temp", "./.cache", "./container/database/cache", "./database/cache"];
                const PROTECTED_ALL = new Set(["database.json", "ban.json", "ban_gc.json", "redeem.json", "gc_on.json", "shop_rotation.json", "creds.json", "auth_info"]);
                for (const dir of CLEAN_DIRS_ALL) {
                    if (!fs.existsSync(dir)) continue;
                    let files = [];
                    try { files = fs.readdirSync(dir); } catch { continue; }
                    for (const f of files) {
                        if (PROTECTED_ALL.has(f)) continue;
                        const full = path.join(dir, f);
                        try {
                            const stat = fs.statSync(full);
                            if (Date.now() - stat.mtimeMs < 5 * 60 * 1000) continue;
                            bytesDihapus += getFileSizeRecursive(full);
                            fs.rmSync(full, { recursive: true, force: true });
                            fileDihapus++;
                        } catch {}
                    }
                }
                let encounterDibersihin = 0;
                let cooldownDibersihin = 0;
                try {
                    const db = typeof readDatabase === "function" ? readDatabase() : null;
                    const users = db?.users || db || {};
                    const now2 = Date.now();
                    for (const [id, user] of Object.entries(users)) {
                        const d = user?.dungeon;
                        if (!d) continue;
                        let berubah = false;
                        if (d.lastExploreAt && now2 - d.lastExploreAt > 10 * 1000) { delete d.lastExploreAt; cooldownDibersihin++; berubah = true; }
                        if (d.current?.encounter && d.current.lastAttack && now2 - d.current.lastAttack > 30 * 60 * 1000) { d.current.encounter = null; encounterDibersihin++; berubah = true; }
                        if (berubah && typeof updateUserData === "function") updateUserData(id, { dungeon: d });
                    }
                    if (typeof saveDatabase === "function" && db) saveDatabase(db);
                } catch {}
                const redeemDihapusAll = cleanupExpiredRedeem();
                if (global.gc) global.gc();
                return sock.sendMessage(from, { text: `🧹 *CLEAN ALL SELESAI (SANTAI)*\n\n✅ ${hapusGC} chat GC dihapus (dari ${groups.length} GC)\n❌ ${gagalGC} GC gagal\n✅ ${fileDihapus} file sampah dihapus (${fmtMB(bytesDihapus)})\n✅ ${encounterDibersihin} encounter stuck dibersihin\n✅ ${cooldownDibersihin} cooldown .de dihapus\n✅ ${redeemDihapusAll} redeem expired dihapus\n\nBot masih di dalam semua GC, cuma chatnya yang kehapus. Console aman, ga nge-spam.` }, { quoted: m });
            } finally {
                globalThis.__CLEANING = false;
            }
        }
        if (arg.startsWith("gc")) {
            const tokens = arg.split(/\s+/).filter(Boolean);
            const mauLeave = tokens.includes("leave") || tokens.includes("keluar") || tokens.includes("out");
            const sudahYa = tokens.includes("ya");
            const mauAll = tokens.includes("all") || tokens.includes("semua");
            let refGC = null;
            const uidToken = tokens.find(t => t.includes("@g.us") || (isGcUid(t) && t.length >= 10));
            if (uidToken) refGC = uidToken;
            else {
                const nomorToken = tokens.find(t => /^\d+$/.test(t) && t.length <= 4);
                if (nomorToken) refGC = nomorToken;
            }
            if (!sudahYa) {
                if (mauAll) {
                    return sock.sendMessage(from, { text: `⚠️ *YAKIN CLEAN GC ALL?*\n\nIni bakal (SANTAI):\n1. Hapus chat SEMUA GC - 1 GC / 2 detik\n${mauLeave ? "2. KELUAR dari semua GC\nBot jadi 0 GC." : "2. Bot TETAP di dalam GC, cuma history chatnya ilang."}\n\nGa bisa dibalikin!\n\nKetik:\n${mauLeave ? "*.clean gc all leave ya*" : "*.clean gc all ya*"}` }, { quoted: m });
                }
                if (refGC) {
                    return sock.sendMessage(from, { text: `⚠️ *YAKIN CLEAN GC ${refGC}?*\n\nIni bakal (SANTAI):\n1. Hapus chat GC ${refGC}\n${mauLeave ? "2. KELUAR dari GC itu." : "2. Bot TETAP di GC itu, cuma history chatnya ilang."}\n\nKetik:\n${mauLeave ? `*.clean gc ${refGC} leave ya*` : `*.clean gc ${refGC} ya*`}` }, { quoted: m });
                }
                return sock.sendMessage(from, { text: `⚠️ *YAKIN CLEAN GC INI?*\n\n${mauLeave ? "Ini bakal (SANTAI):\n1. Hapus chat GC INI\n2. KELUAR dari GC ini." : "Ini bakal (SANTAI):\n1. Hapus chat GC INI doang\n2. Bot TETAP di GC ini, cuma history chatnya ilang."}\n\nGa bisa dibalikin!\n\nKetik:\n${mauLeave ? "*.clean gc leave ya*" : "*.clean gc ya*"}` }, { quoted: m });
            }
            let groups = [];
            try {
                groups = await getGroupsSorted(sock);
            } catch (e) {
                return sock.sendMessage(from, { text: `❌ Gagal ambil list GC: ${e.message}` }, { quoted: m });
            }
            if (!groups.length) return sock.sendMessage(from, { text: `📂 Bot ga join GC manapun.` }, { quoted: m });
            let targets = [];
            let labelTarget = "";
            if (mauAll) {
                targets = groups;
                labelTarget = `SEMUA GC (${groups.length})`;
            } else if (refGC) {
                const found = resolveGcByRef(groups, refGC);
                if (!found) return sock.sendMessage(from, { text: `❌ GC ${refGC} gak ada! Cek *.listgc* dulu` }, { quoted: m });
                targets = [found];
                labelTarget = `GC ${refGC} (${found.subject})`;
            } else {
                if (!String(from).endsWith("@g.us")) {
                    return sock.sendMessage(from, { text: `❌ Dari DM harus pake nomor / UID / all!\n\n*.clean gc 1 ya* - GC nomor 1\n*.clean gc 120363xxxx ya* - pake UID\n*.clean gc 120363xxxx@g.us ya* - pake UID full\n*.clean gc all ya* - semua GC\nCek nomor: *.listgc*` }, { quoted: m });
                }
                const cur = groups.find(g => g.id === from);
                if (!cur) return sock.sendMessage(from, { text: `❌ GC ini ga ketemu di list bot.` }, { quoted: m });
                targets = [cur];
                labelTarget = `GC INI (${cur.subject})`;
            }
            globalThis.__CLEANING = true;
            try {
                await sock.sendMessage(from, { text: `🧹 *CLEAN GC DIMULAI - MODE SANTAI*\n\nTarget: ${labelTarget}\nKecepatan: 1 GC / 2 detik${mauLeave ? "\nAbis hapus chat, bot langsung leave GC-nya." : ""}\nBot tetep bisa bales command lain kok.` }, { quoted: m });
                let hapus = 0;
                let keluar = 0;
                let gagal = 0;
                const gagalList = [];
                let lastP = 0;
                for (let i = 0; i < targets.length; i++) {
                    const g = targets[i];
                    try {
                        if (typeof sock.chatModify === "function") {
                            await sock.chatModify({ delete: true, lastMessages: [] }, g.id);
                        } else if (typeof sock.deleteChat === "function") {
                            await sock.deleteChat(g.id);
                        }
                        hapus++;
                        if (mauLeave) {
                            await sleep(1000);
                            try { await sock.groupLeave(g.id); keluar++; } catch {}
                        }
                    } catch (e) {
                        gagal++;
                        gagalList.push(g.subject || g.id);
                    }
                    if (targets.length > 1 && (i + 1 - lastP >= 5 || i + 1 === targets.length)) {
                        lastP = i + 1;
                        try { await sock.sendMessage(from, { text: `🧹 Clean GC jalan... ${i + 1}/${targets.length} GC` }); } catch {}
                    }
                    await sleep(2000);
                    if ((i + 1) % 5 === 0 && i + 1 < targets.length) await sleep(3000);
                }
                if (mauLeave && mauAll) {
                    try { saveOnGroups([]); } catch {}
                }
                return sock.sendMessage(from, { text: `🧹 *CLEAN GC SELESAI (SANTAI)*\n\nTarget: ${labelTarget}\n✅ ${hapus} chat GC dihapus\n${mauLeave ? `🚪 ${keluar} GC ditinggalin` : `📂 Bot masih di GC`}\n❌ ${gagal} gagal${gagalList.length ? `\nGagal: ${gagalList.slice(0, 5).join(", ")}` : ""}\n\nNote: Member lain masih bisa liat chat lama, yang kehapus cuma dari sisi akun bot.` }, { quoted: m });
            } finally {
                globalThis.__CLEANING = false;
            }
        }
        if (arg.startsWith("obrolan") || arg.startsWith("chat")) {
            return sock.sendMessage(from, { text: `Pake yang ini:\n*.clean gc ya* - hapus chat GC INI doang (dari dalam GC)\n*.clean gc 1 ya* - hapus chat GC nomor 1 (dari DM)\n*.clean gc 120363xxxx ya* - hapus chat GC pake UID\n*.clean gc all ya* - hapus chat SEMUA GC\n*.clean gc all leave ya* - hapus chat + keluar semua GC\n*.clean all ya* - hapus chat GC + file + dungeon (santai)` }, { quoted: m });
        }
        if (arg.includes("akun")) {
            if (!arg.includes("ya")) {
                return sock.sendMessage(from, { text: `⚠️ *YAKIN RESET AKUN?*\n\nIni bakal:\n1. Logout bot dari WA\n2. Hapus folder auth_info/ (sesi)\n3. Bot mati, harus scan QR lagi\n\nDATABASE (user, money, dll) GA KEHAPUS.\nKalo mau hapus database juga, ketik *.clean total ya*\n\nKalo yakin, ketik:\n*.clean akun ya*` }, { quoted: m });
            }
            try { await sock.logout(); } catch {}
            try { fs.rmSync("./auth_info", { recursive: true, force: true }); } catch {}
            try { fs.rmSync("./auth", { recursive: true, force: true }); } catch {}
            await sock.sendMessage(from, { text: `🧹 *AKUN DI-RESET*\nBot logout + sesi dihapus. Restart bot & scan QR lagi.` }, { quoted: m });
            setTimeout(() => process.exit(0), 1000);
            return;
        }
        if (arg.includes("total")) {
            if (!arg.includes("ya")) {
                return sock.sendMessage(from, { text: `⚠️ *YAKIN CLEAN TOTAL?*\n\nIni bakal hapus:\n- database.json (SEMUA user, money, wp, dungeon)\n- ban.json, redeem.json, dll\n- auth_info/ (logout)\n\n*GA BISA DIBALIKIN!*\n\nKetik:\n*.clean total ya*` }, { quoted: m });
            }
            try { await sock.logout(); } catch {}
            const HAPUS = ["./database/database.json", "./database/ban.json", "./database/ban_gc.json", "./database/redeem.json", "./database/gc_on.json", "./database/freeze.json"];
            for (const f of HAPUS) {
                try { fs.rmSync(f, { force: true }); } catch {}
            }
            try { fs.rmSync("./auth_info", { recursive: true, force: true }); } catch {}
            await sock.sendMessage(from, { text: `🧹 *CLEAN TOTAL SELESAI*\nDatabase + akun kehapus. Bot restart.` }, { quoted: m });
            setTimeout(() => process.exit(0), 1000);
            return;
        }
        const doFile = !arg || arg.includes("cache") || arg.includes("all") || arg.includes("file");
        const doDungeon = !arg || arg.includes("dungeon") || arg.includes("dg") || arg.includes("all");
        const now = Date.now();
        let fileDihapus = 0;
        let encounterDibersihin = 0;
        let cooldownDibersihin = 0;
        let redeemDihapus = 0;
        let bytesDihapus = 0;
        if (doFile) {
            const CLEAN_DIRS = ["./tmp", "./cache", "./temp", "./.cache", "./container/database/cache", "./database/cache"];
            const PROTECTED = new Set(["database.json", "ban.json", "ban_gc.json", "redeem.json", "gc_on.json", "shop_rotation.json", "creds.json", "auth_info"]);
            for (const dir of CLEAN_DIRS) {
                if (!fs.existsSync(dir)) continue;
                let files = [];
                try { files = fs.readdirSync(dir); } catch { continue; }
                if (dir.includes("backup") && files.length <= 3) continue;
                for (const f of files) {
                    if (PROTECTED.has(f)) continue;
                    const full = path.join(dir, f);
                    try {
                        const stat = fs.statSync(full);
                        if (Date.now() - stat.mtimeMs < 5 * 60 * 1000) continue;
                        bytesDihapus += getFileSizeRecursive(full);
                        fs.rmSync(full, { recursive: true, force: true });
                        fileDihapus++;
                    } catch {}
                }
            }
        }
        if (doDungeon) {
            try {
                const db = typeof readDatabase === "function" ? readDatabase() : null;
                const users = db?.users || db || {};
                for (const [id, user] of Object.entries(users)) {
                    const d = user?.dungeon;
                    if (!d) continue;
                    let berubah = false;
                    if (d.lastExploreAt && now - d.lastExploreAt > 10 * 1000) { delete d.lastExploreAt; cooldownDibersihin++; berubah = true; }
                    if (d.current?.encounter && d.current.lastAttack && now - d.current.lastAttack > 30 * 60 * 1000) { d.current.encounter = null; encounterDibersihin++; berubah = true; }
                    if (d.lastRegen && now - d.lastRegen > 24 * 60 * 60 * 1000) { d.lastRegen = now; berubah = true; }
                    if (berubah && typeof updateUserData === "function") updateUserData(id, { dungeon: d });
                }
                if (typeof saveDatabase === "function" && db) saveDatabase(db);
            } catch (e) {
                console.log("clean dungeon err:", e.message);
            }
        }
        redeemDihapus = cleanupExpiredRedeem();
        if (global.gc) global.gc();
        await sock.sendMessage(from, { text: `🧹 *CLEAN SELESAI*\n\n✅ ${fileDihapus} file sampah dihapus (${fmtMB(bytesDihapus)})\n✅ ${encounterDibersihin} encounter stuck dibersihin\n✅ ${cooldownDibersihin} cooldown .de kedaluwarsa dihapus\n✅ ${redeemDihapus} redeem expired dihapus\n\nPakai: *.clean* / *.clean cache* / *.clean dungeon* / *.clean gc ya* / *.clean gc 1 ya* / *.clean gc 120363xxxx ya* / *.clean gc all ya* / *.clean all ya*` }, { quoted: m });
        return;
    }
    if (["credeem", "crdm", "credeem"].includes(command)) {
        const rawFull = textAfterCommand(text, command);
        const { rest, durationMs, durationLabel, expiresAt } = splitRedeemDuration(rawFull);
        const args = rest.split(/\s+/).filter(Boolean);
        if (args.length < 3) {
            await sock.sendMessage(from, { text: `❌ Format salah!` }, { quoted: m });
            return;
        }
        const code = args[0].toUpperCase();
        const tokens = args.slice(1);
        const rewards = [];
        let i = 0;
        while (i < tokens.length) {
            const type = tokens[i].toLowerCase();
            if (!["nametag", "money"].includes(type)) {
                await sock.sendMessage(from, { text: `❌ Tipe '${tokens[i]}' gak dikenal! Harus 'nametag' atau 'money'.\nContoh: *.credeem TEST money 1e9 nametag Hai*` }, { quoted: m });
                return;
            }
            i++;
            const valueParts = [];
            while (i < tokens.length && !["nametag", "money"].includes(tokens[i].toLowerCase())) {
                valueParts.push(tokens[i]);
                i++;
                if (type === "money") break;
            }
            const valueRaw = valueParts.join(" ").trim();
            if (!valueRaw) {
                await sock.sendMessage(from, { text: `❌ Value buat '${type}' kosong!\nContoh: *.credeem TEST money 1e9 nametag Hai*` }, { quoted: m });
                return;
            }
            if (type === "money") {
                const big = parseMoneyValue(valueRaw);
                if (big <= 0n) {
                    await sock.sendMessage(from, { text: `❌ Nilai money '${valueRaw}' gak valid!\nContoh: *500000*, *1e9*, *500k*` }, { quoted: m });
                    return;
                }
                rewards.push({ type, value: bigToValue(big), raw: valueRaw, display: `Rp ${fmtBigDots(big)}` });
            } else {
                rewards.push({ type, value: valueRaw, raw: valueRaw, display: valueRaw });
            }
        }
        if (!rewards.length) {
            await sock.sendMessage(from, { text: `❌ Gak ada hadiah!` }, { quoted: m });
            return;
        }
        const dbRedeem = readRedeemDB();
        dbRedeem[code] = { type: rewards[0].type, value: rewards[0].value, rewards, claimedBy: [], createdAt: Date.now(), durationMs, durationLabel, expiresAt };
        writeRedeemDB(dbRedeem);
        const listHadiah = rewards.map(r => `• ${r.type}: ${r.display}`).join("\n");
        const expTxt = expiresAt ? `⏳ Masa aktif: ${durationLabel}\n📅 Expired: ${new Date(expiresAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}\n⏰ Sisa: ${formatSisa(expiresAt - Date.now())}` : `⏳ Masa aktif: PERMANEN`;
        await sock.sendMessage(from, { text: `✅ *REDEEM BERHASIL DIBUAT*\n\n🔑 Kode: *${code}*\n🎁 Hadiah:\n${listHadiah}\n${expTxt}\n\nKlaim: *.redeem ${code}*` }, { quoted: m });
        return;
    }
    if (command === "listredeem") {
        const hapus = cleanupExpiredRedeem();
        const db = readRedeemDB();
        const keys = Object.keys(db);
        if (!keys.length) return sock.sendMessage(from, { text: `📂 Belum ada kode redeem.${hapus ? `\n🧹 ${hapus} kode expired otomatis kehapus.` : ""}` }, { quoted: m });
        let txt = `🎁 *LIST REDEEM* (${keys.length})${hapus ? `\n🧹 ${hapus} kode expired kehapus otomatis.` : ""}\n\n`;
        keys.forEach((k, i) => {
            const r = db[k];
            const rewards = r.rewards || [{ type: r.type, value: r.value, display: r.value }];
            const hadiahTxt = rewards.map(x => `${x.type}: ${x.display || x.value}`).join(", ");
            const expTxt = r.expiresAt ? `⏳ Sisa: ${formatSisa(r.expiresAt - Date.now())} | Exp: ${new Date(r.expiresAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}` : `⏳ PERMANEN`;
            txt += `${i + 1}. 🔑 ${k}\n   🎁 ${hadiahTxt}\n   👥 Klaim: ${(r.claimedBy || []).length} orang\n   ${expTxt}\n\n`;
        });
        txt += `Hapus: *.delredeem <kode>*\nBuat: *.credeem <kode> <type> <value> [type2 value2] [durasi]*`;
        await sock.sendMessage(from, { text: txt }, { quoted: m });
        return;
    }
    if (command === "delredeem") {
        const code = textAfterCommand(text, command).toUpperCase();
        if (!code) return sock.sendMessage(from, { text: `❌ Contoh: *.delredeem BONUS*` }, { quoted: m });
        const db = readRedeemDB();
        if (!db[code]) return sock.sendMessage(from, { text: `❌ Kode ${code} gak ketemu.` }, { quoted: m });
        delete db[code];
        writeRedeemDB(db);
        await sock.sendMessage(from, { text: `✅ Kode *${code}* berhasil dihapus.` }, { quoted: m });
        return;
    }
    if (command === "ec") {
        const code = text.slice(3).trim();
        if (!code) return sock.sendMessage(from, { text: "Contoh: .ec return 1+1" }, { quoted: m });
        try {
            const nodeRequire = createRequire(import.meta.url);
            const cp = await import("child_process");
            const osMod = await import("os");
            const cryptoMod = await import("crypto");
            const utilMod = await import("util");
            const urlMod = await import("url");
            const reply = (t) => sock.sendMessage(from, { text: String(t).slice(0, 4000) }, { quoted: m });
            const send = (j, c) => sock.sendMessage(j, c, { quoted: m });
            const execAsync = utilMod.promisify(cp.exec);
            const sh = (cmd, opt = {}) => {
                try { return cp.execSync(cmd, { encoding: "utf-8", timeout: 60000, ...opt }); }
                catch (e) { return (e.stdout || "") + (e.stderr || "") + "\nERR: " + e.message; }
            };
            const paramNames = [
                "sock", "from", "m", "msg", "senderNumber", "senderJid",
                "readDatabase", "saveDatabase", "updateUserData",
                "getBannedUsers", "getBannedGroups", "OWNER_LIDS", "STAFF_LIDS",
                "require", "fs", "path", "os", "crypto", "util", "url",
                "exec", "execSync", "spawn", "spawnSync", "execAsync", "sh",
                "Buffer", "process", "globalThis", "fetch", "setTimeout",
                "reply", "send", "importModule", "console", "JSON",
            ];
            const paramValues = [
                sock, from, m, msg, myPN, myLID,
                readDatabase, saveDatabase, updateUserData,
                getBannedUsers, getBannedGroups, OWNER_LIDS, STAFF_LIDS,
                nodeRequire, fs, path, osMod.default || osMod, cryptoMod.default || cryptoMod, utilMod, urlMod,
                cp.exec, cp.execSync, cp.spawn, cp.spawnSync, execAsync, sh,
                Buffer, process, globalThis, fetch, setTimeout,
                reply, send, (n) => import(n), console, JSON,
            ];
            const fn = new Function(...paramNames, `return (async () => { ${code} })()`);
            let out = await fn(...paramValues);
            if (out instanceof Promise) out = await out;
            if (Buffer.isBuffer(out)) out = out.toString();
            if (typeof out !== "string") {
                try { out = JSON.stringify(out, null, 2); } catch { out = String(out); }
            }
            if (out === undefined || out === "undefined") out = "done (no return)";
            await sock.sendMessage(from, { text: `> Output:\n${String(out).slice(0, 4000)}` }, { quoted: m });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ ${e.stack || e.message}` }, { quoted: m });
        }
        return;
    }
    if (command === "ban") {
        const ctx = getContextInfo(msg, m);
        const { targetLID, targetPN, targetJid, reason, durationMs, durationLabel, bannedUntil } = parseBanTarget(text, command, ctx);
        const target = targetPN || targetLID;
        if (!targetLID && !targetPN) return sock.sendMessage(from, { text: "❌ Tag / reply / ketik nomor target!\n\nContoh:\n*.ban @boy Spam 10d*\n*.ban @boy Cheat 1m*\n*.ban @boy Toxic 3h*" }, { quoted: m });
        if (isTargetOwner(targetLID, targetPN)) return sock.sendMessage(from, { text: "❌ Gak bisa ban Owner!" }, { quoted: m });
        if (cleanNum(targetLID) === botNomor || cleanNum(targetPN) === botNomor) return sock.sendMessage(from, { text: "❌ Gak bisa ban bot sendiri jir!" }, { quoted: m });
        if (isStaffByIds(targetLID, targetPN) && !isOwner) return sock.sendMessage(from, { text: "❌ Staff cuma bisa di-ban sama Owner!" }, { quoted: m });
        let list = getBannedUsers();
        if (list.some(b => isMatchBan(b, [target, targetLID, targetPN]))) {
            return sock.sendMessage(from, { text: `⚠️ ${target} sudah di-ban` }, { quoted: m });
        }
        list.push({ number: target, lid: targetLID, pn: targetPN, reason, durationMs, durationLabel, bannedUntil, bannedAt: Date.now(), bannedBy: myPN });
        const saved = saveBannedUsers(list);
        if (!saved) return sock.sendMessage(from, { text: "❌ Gagal nyimpen ke ban.json! Cek console / permission folder database/" }, { quoted: m });
        const lidMapBan = await buildLidMapDisplay(sock, from);
        const durTxt = bannedUntil ? `Durasi: ${durationLabel}\nUnban otomatis: ${new Date(bannedUntil).toLocaleString("id-ID")}` : `Durasi: PERMANEN`;
        await sock.sendMessage(from, { text: `✅ *BAN BERHASIL*\n\nTarget: ${displayWaMe(targetLID || targetPN, lidMapBan)}\nAlasan: ${reason}\n${durTxt}\nOleh: ${displayWaMe(myLID, lidMapBan)}` }, { quoted: m });
        return;
    }
    if (command === "unban") {
        const ctx = getContextInfo(msg, m);
        const argRaw = textAfterCommand(text, command).trim();
        let list = getBannedUsers();
        if (/^\d{1,3}$/.test(argRaw) && list.length) {
            const idx = parseInt(argRaw) - 1;
            if (idx >= 0 && idx < list.length) {
                const hapus = list[idx];
                list.splice(idx, 1);
                saveBannedUsers(list);
                clearSpamMemory(hapus.number, hapus.lid, hapus.pn);
                const lidMapUnban = await buildLidMapDisplay(sock, from);
                await sock.sendMessage(from, { text: `✅ Unban ${displayWaMe(hapus.lid || hapus.number, lidMapUnban)}` }, { quoted: m });
                return;
            }
        }
        const { targetLID, targetPN } = parseBanTarget(text, command, ctx);
        const target = targetPN || targetLID;
        if (!target) return sock.sendMessage(from, { text: "❌ Tag / reply / ketik nomor target!\n\nContoh:\n*.unban @62895xxx*\n*.unban 62895xxx*\n*.unban 1* (nomor dari .listban)" }, { quoted: m });
        const removed = list.filter(b => isMatchBan(b, [target, targetLID, targetPN]));
        if (!removed.length) {
            clearSpamMemory(target, targetLID, targetPN);
            return sock.sendMessage(from, { text: `⚠️ ${target} gak di-ban\nCek *.listban* terus *.unban <nomor>*` }, { quoted: m });
        }
        list = list.filter(b => !removed.includes(b));
        saveBannedUsers(list);
        clearSpamMemory(target, targetLID, targetPN, removed.flatMap(b => [b.number, b.lid, b.pn]));
        const lidMapUnban2 = await buildLidMapDisplay(sock, from);
        await sock.sendMessage(from, { text: `✅ Unban ${displayWaMe(targetLID || targetPN, lidMapUnban2)}` }, { quoted: m });
        return;
    }
    if (command === "listban") {
        let list = getBannedUsers();
        try {
            const raw = JSON.parse(fs.readFileSync(BAN_FILE, "utf-8"));
            if (Array.isArray(raw) && raw.length !== list.length) {
                saveBannedUsers(list);
            }
        } catch {}
        if (!list.length) return sock.sendMessage(from, { text: "📂 Kosong" }, { quoted: m });
        const lidMapBan = await buildLidMapDisplay(sock, from);
        let txt = `⛔ BAN USER LIST (${list.length})\n\n`;
        list.forEach((b, i) => {
            const sisa = b.bannedUntil ? `Sisa: ${formatSisa(b.bannedUntil - Date.now())}` : "PERMANEN";
            const oleh = b.bannedBy || b.by || "-";
            txt += `${i + 1}. ${displayWaMe(b.lid || b.number, lidMapBan)}\n   Alasan: ${b.reason || "Melanggar aturan"}\n   Durasi: ${b.durationLabel || "PERMANEN"} | ${sisa}\n   Oleh: ${displayWaMe(oleh, lidMapBan)}\n\n`;
        });
        txt += `Unban: *.unban <nomor>* contoh *.unban 1*`;
        await sock.sendMessage(from, { text: txt }, { quoted: m });
        return;
    }
    if (command === "addstaff") {
        const ctx = getContextInfo(msg, m);
        const targetLID = ctx?.participant ? cleanNum(ctx.participant) : (ctx?.mentionedJid?.[0] ? cleanNum(ctx.mentionedJid[0]) : "");
        const targetPN = ctx?.participantAlt ? cleanNum(ctx.participantAlt) : targetLID;
        if (!targetLID) return sock.sendMessage(from, { text: "❌ Tag / reply orang yang mau dijadiin staff!" }, { quoted: m });
        if (STAFF_LIDS.includes(targetLID)) return sock.sendMessage(from, { text: "⚠️ Udah staff" }, { quoted: m });
        STAFF_LIDS.push(targetLID);
        if (targetPN && targetPN !== targetLID) STAFF_PNS.push(targetPN);
        const lidMapAdd = await buildLidMapDisplay(sock, from);
        await sock.sendMessage(from, { text: `✅ Staff ditambah!\n${displayWaMe(targetLID, lidMapAdd)}` }, { quoted: m });
        return;
    }
    if (command === "delstaff") {
        const ctx = getContextInfo(msg, m);
        const targetLID = ctx?.participant ? cleanNum(ctx.participant) : (ctx?.mentionedJid?.[0] ? cleanNum(ctx.mentionedJid[0]) : "");
        if (!targetLID) return sock.sendMessage(from, { text: "❌ Tag staff yang mau dihapus!" }, { quoted: m });
        const idx = STAFF_LIDS.indexOf(targetLID);
        if (idx === -1) return sock.sendMessage(from, { text: "❌ Bukan staff" }, { quoted: m });
        STAFF_LIDS.splice(idx, 1);
        const lidMapDel = await buildLidMapDisplay(sock, from);
        await sock.sendMessage(from, { text: `✅ Staff ${displayWaMe(targetLID, lidMapDel)} dihapus` }, { quoted: m });
        return;
    }
    if (command === "liststaff") {
        if (!STAFF_LIDS.length) return sock.sendMessage(from, { text: "📂 Belum ada staff" }, { quoted: m });
        const lidMap = await buildLidMapDisplay(sock, from);
        let txt = `👮 STAFF LIST (${STAFF_LIDS.length})\n\n`;
        STAFF_LIDS.forEach((s, i) => txt += `${i + 1}. ${displayWaMe(s, lidMap)}\n`);
        txt += `\n*OWNER:*\n`;
        OWNER_LIDS.forEach((o, i) => txt += `${i + 1}. ${displayWaMe(o, lidMap)}\n`);
        await sock.sendMessage(from, { text: txt }, { quoted: m });
        return;
    }
    if (["on", "off"].includes(command)) {
        const turnOn = command === "on";
        const arg = textAfterCommand(text, command).trim();
        const argLow = arg.toLowerCase();
        if (argLow === "all" || argLow === "semua") {
            let groups = [];
            try { groups = await getGroupsSorted(sock); } catch (e) { return sock.sendMessage(from, { text: `❌ Gagal ambil list GC: ${e.message}` }, { quoted: m }); }
            if (!groups.length) return sock.sendMessage(from, { text: "Bot belum join GC manapun" }, { quoted: m });
            let berubah = 0;
            for (const g of groups) {
                if (turnOn) {
                    if (!isGroupOn(g.id)) { setGroupOn(g.id); berubah++; }
                } else {
                    if (isGroupOn(g.id)) { setGroupOff(g.id); berubah++; }
                }
            }
            await sock.sendMessage(from, { text: turnOn
                ? `🟢 *SEMUA GC DI-ON*\n\n${berubah} GC diubah, total ${groups.length} GC sekarang ON.\nBot sekarang respon di semua GC.`
                : `🔴 *SEMUA GC DI-OFF*\n\n${berubah} GC diubah, total ${groups.length} GC sekarang OFF.\nBot sekarang DIAM di semua GC.\nON-in lagi: *.on all*` }, { quoted: m });
            return;
        }
        let targetId = "";
        let targetName = "";
        if (!arg && from.endsWith("@g.us")) {
            targetId = from;
            try { targetName = (await sock.groupMetadata(from)).subject; } catch { targetName = from; }
        } else if (arg) {
            if (isGcUid(arg)) {
                targetId = cleanGcId(arg);
                try { targetName = (await sock.groupMetadata(targetId)).subject; } catch { targetName = targetId; }
            } else if (/^\d+$/.test(arg)) {
                const list = await getGroupsSorted(sock);
                const idx = parseInt(arg) - 1;
                if (idx < 0 || idx >= list.length) return sock.sendMessage(from, { text: "❌ Nomor GC gak ada! Cek *.listgc* dulu" }, { quoted: m });
                targetId = list[idx].id;
                targetName = list[idx].subject;
            } else {
                targetId = arg.includes("@") ? arg : `${arg}@g.us`;
                try { targetName = (await sock.groupMetadata(targetId)).subject; } catch { targetName = targetId; }
            }
        } else {
            return sock.sendMessage(from, { text: `❌ Contoh:\nDi GC: *.on* / *.off*\nDari DM: *.on 12* / *.off 12* / *.on 120363xxxx* / *.on all* / *.off all*\nCek nomor: *.listgc*` }, { quoted: m });
        }
        if (turnOn) {
            if (isGroupOn(targetId)) return sock.sendMessage(from, { text: `⚠️ GC *${targetName}* udah ON` }, { quoted: m });
            setGroupOn(targetId);
            await sock.sendMessage(from, { text: `🟢 *GC DI-ON*\n\n${targetName}\nUID: ${targetId}` }, { quoted: m });
        } else {
            if (!isGroupOn(targetId)) return sock.sendMessage(from, { text: `⚠️ GC *${targetName}* udah OFF` }, { quoted: m });
            setGroupOff(targetId);
            await sock.sendMessage(from, { text: `🔴 *GC DI-OFF*\n\n${targetName}\nUID: ${targetId}` }, { quoted: m });
        }
        return;
    }
    if (command === "listgc") {
        try {
            const list = await getGroupsSorted(sock);
            if (!list.length) return sock.sendMessage(from, { text: "Bot belum join GC manapun" }, { quoted: m });
            const banned = getBannedGroups();
            const onList = getOnGroups();
            let txt = `📋 *LIST GC BOT* (${list.length})\nUrutan A-Z, nomor ga bakal pindah-pindah lagi.\n\n`;
            list.forEach((g, i) => {
                const isOff = !onList.includes(g.id);
                const isBanned = banned.find(b => b.id === g.id) ? "⛔ BANNED" : "";
                const isOn = isOff ? "🔴 OFF" : "🟢 ON";
                txt += `${i + 1}. ${g.subject}\n   UID: ${g.id}\n   Member: ${g.participants.length} | ${isOn} ${isBanned}\n\n`;
            });
            txt += `Pake nomor: *.clean gc 1 ya*\nPake UID: *.clean gc 120363xxxx ya* / *.clean gc 120363xxxx@g.us ya*\nON/OFF UID: *.on 120363xxxx* / *.off 120363xxxx*\nBAN UID: *.bangc 120363xxxx Spam 2d*`;
            await sock.sendMessage(from, { text: txt }, { quoted: m });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Gagal ambil list GC: ${e.message}` }, { quoted: m });
        }
        return;
    }
    if (["bangc", "bangroup"].includes(command)) {
        const rawAll = textAfterCommand(text, command).trim();
        const lowAll = rawAll.toLowerCase();
        const isAll = lowAll.startsWith("all") || lowAll.startsWith("semua");
        if (isAll) {
            const sudahYa = lowAll.split(/\s+/).includes("ya");
            let alasanRaw = rawAll.replace(/^(all|semua)\s*/i, "").replace(/\s+ya\s*$/i, "").trim();
            const p = splitReasonDuration(alasanRaw);
            if (!sudahYa) {
                let gAll = [];
                try { gAll = await getGroupsSorted(sock); } catch {}
                return sock.sendMessage(from, { text: `⚠️ *YAKIN BANGC ALL?*\n\nBAN ${gAll.length} GC!\nAlasan: ${p.reason}\nDurasi: ${p.durationLabel}\n\nKetik:\n*.bangc all ${alasanRaw} ya*` }, { quoted: m });
            }
            let groupsAll = [];
            try { groupsAll = await getGroupsSorted(sock); } catch (e) { return sock.sendMessage(from, { text: `❌ Gagal ambil list GC: ${e.message}` }, { quoted: m }); }
            if (!groupsAll.length) return sock.sendMessage(from, { text: "Bot belum join GC manapun" }, { quoted: m });
            let listAll = getBannedGroups();
            let baru = 0;
            let sudah = 0;
            for (const g of groupsAll) {
                if (listAll.find(b => b.id === g.id)) { sudah++; continue; }
                listAll.push({
                    id: g.id,
                    name: g.subject,
                    reason: p.reason,
                    durationMs: p.durationMs,
                    durationLabel: p.durationLabel,
                    bannedUntil: p.bannedUntil,
                    bannedAt: Date.now(),
                    bannedBy: myPN
                });
                baru++;
            }
            saveBannedGroups(listAll);
            const durTxtAll = p.bannedUntil ? `Durasi: ${p.durationLabel}\nUnban otomatis: ${new Date(p.bannedUntil).toLocaleString("id-ID")}` : `Durasi: PERMANEN`;
            return sock.sendMessage(from, { text: `⛔ *BANGC ALL SELESAI*\n\n✅ ${baru} GC baru di-ban\n⚠️ ${sudah} GC udah ke-ban sebelumnya\nTotal GC: ${groupsAll.length}\nAlasan: ${p.reason}\n${durTxtAll}\n\nUnban semua: *.unbangc all ya*` }, { quoted: m });
        }
        const { targetArg, reason, durationMs, durationLabel, bannedUntil } = parseBangcTarget(text, command);
        let targetId = "";
        let targetName = "";
        if (!targetArg && from.endsWith("@g.us")) {
            targetId = from;
            try { targetName = (await sock.groupMetadata(from)).subject; } catch { targetName = from; }
        } else if (targetArg) {
            if (isGcUid(targetArg)) {
                targetId = cleanGcId(targetArg);
                try { targetName = (await sock.groupMetadata(targetId)).subject; } catch { targetName = targetId; }
            } else if (!isNaN(targetArg)) {
                const list = await getGroupsSorted(sock);
                const idx = parseInt(targetArg) - 1;
                if (idx < 0 || idx >= list.length) return sock.sendMessage(from, { text: "❌ Nomor GC gak ada! Cek .listgc dulu" }, { quoted: m });
                targetId = list[idx].id;
                targetName = list[idx].subject;
            } else {
                targetId = targetArg.includes("@") ? targetArg : `${targetArg}@g.us`;
                try { targetName = (await sock.groupMetadata(targetId)).subject; } catch { targetName = targetId; }
            }
        } else {
            return sock.sendMessage(from, { text: "❌ Contoh:\n*.bangc Spam 2d*\n*.bangc 1 Spam terus 3h*\n*.bangc 120363xxxx Spam 2d*\n*.bangc all Spam 2d ya*" }, { quoted: m });
        }
        let list = getBannedGroups();
        if (list.find(b => b.id === targetId)) return sock.sendMessage(from, { text: `⚠️ GC *${targetName}* sudah di-ban` }, { quoted: m });
        list.push({ id: targetId, name: targetName, reason, durationMs, durationLabel, bannedUntil, bannedAt: Date.now(), bannedBy: myPN });
        saveBannedGroups(list);
        const durTxt = bannedUntil ? `Durasi: ${durationLabel}\nUnban otomatis: ${new Date(bannedUntil).toLocaleString("id-ID")}` : `Durasi: PERMANEN`;
        const lidMapBangc = await buildLidMapDisplay(sock, from);
        await sock.sendMessage(from, { text: `⛔ *GC BERHASIL DI-BAN*\n\nNama: ${targetName}\nUID: ${targetId}\nAlasan: ${reason}\n${durTxt}\nOleh: ${displayWaMe(myLID, lidMapBangc)}` }, { quoted: m });
        return;
    }
    if (["unbangc", "unbangroup"].includes(command)) {
        const raw = textAfterCommand(text, command).trim();
        const low = raw.toLowerCase();
        const isAll = low.startsWith("all") || low.startsWith("semua");
        if (isAll) {
            const sudahYa = low.split(/\s+/).includes("ya");
            if (!sudahYa) return sock.sendMessage(from, { text: `⚠️ *YAKIN UNBANGC ALL?*\n\nUnban SEMUA GC yang ke-ban.\n\nKetik:\n*.unbangc all ya*` }, { quoted: m });
            saveBannedGroups([]);
            return sock.sendMessage(from, { text: `✅ *SEMUA GC DI-UNBAN*\n\nSemua ban GC dihapus.` }, { quoted: m });
        }
        const arg = raw.trim();
        let targetId = "";
        let targetName = "";
        if (!arg && from.endsWith("@g.us")) {
            targetId = from;
            try { targetName = (await sock.groupMetadata(from)).subject; } catch { targetName = from; }
        } else if (arg) {
            if (isGcUid(arg)) {
                targetId = cleanGcId(arg);
                try { targetName = (await sock.groupMetadata(targetId)).subject; } catch { targetName = targetId; }
            } else if (/^\d+$/.test(arg)) {
                const list = await getGroupsSorted(sock);
                const idx = parseInt(arg) - 1;
                if (idx < 0 || idx >= list.length) return sock.sendMessage(from, { text: "❌ Nomor GC gak ada! Cek .listgc dulu" }, { quoted: m });
                targetId = list[idx].id;
                targetName = list[idx].subject;
            } else {
                targetId = arg.includes("@") ? arg : `${arg}@g.us`;
                try { targetName = (await sock.groupMetadata(targetId)).subject; } catch { targetName = targetId; }
            }
        } else {
            return sock.sendMessage(from, { text: "❌ Contoh:\n*.unbangc*\n*.unbangc 1*\n*.unbangc 120363xxxx*\n*.unbangc all ya*" }, { quoted: m });
        }
        let list = getBannedGroups();
        const before = list.length;
        list = list.filter(b => b.id !== targetId);
        if (list.length === before) return sock.sendMessage(from, { text: `⚠️ GC *${targetName}* gak di-ban` }, { quoted: m });
        saveBannedGroups(list);
        return sock.sendMessage(from, { text: `✅ *GC DI-UNBAN*\n\n${targetName}\nUID: ${targetId}` }, { quoted: m });
    }
    if (["listbangc", "listbangroup"].includes(command)) {
        const list = getBannedGroups();
        if (!list.length) return sock.sendMessage(from, { text: "📂 Kosong, gak ada GC yang ke-ban" }, { quoted: m });
        let txt = `⛔ *BAN GC LIST* (${list.length})\n\n`;
        list.forEach((b, i) => {
            const sisa = b.bannedUntil ? `Sisa: ${formatSisa(b.bannedUntil - Date.now())}` : "PERMANEN";
            txt += `${i + 1}. ${b.name || b.id}\n   UID: ${b.id}\n   Alasan: ${b.reason}\n   Durasi: ${b.durationLabel || "PERMANEN"} | ${sisa}\n\n`;
        });
        txt += `Unban: *.unbangc <nomor>* contoh *.unbangc 1*`;
        await sock.sendMessage(from, { text: txt }, { quoted: m });
        return;
    }
    if (["reload", "r", "restart", "rs"].includes(command)) {
        try {
            globalThis.__BOT_RELOAD = Date.now();
            const now = new Date();
            fs.utimeSync(new URL(import.meta.url).pathname, now, now);
            await sock.sendMessage(from, { text: `🔄 *RELOAD*\nBot lagi reload...` }, { quoted: m });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Gagal reload: ${e.message}` }, { quoted: m });
        }
        return;
    }
}