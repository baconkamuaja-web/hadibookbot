import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { checkAllTitles } from "../commands/title.js";
import { OWNER_LIDS as OWNER_LIDS_SRC, OWNER_PNS as OWNER_PNS_SRC } from "../commands/owner/owner.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAIN_BOT = "60134709772";
let CURRENT_BOT = MAIN_BOT;

function getBotNomor(sock) {
    try {
        const id = sock?.user?.id || "";
        const num = String(id).split(":")[0].split("@")[0].replace(/\D/g, "");
        if (num) return num;
    } catch {}
    return process.env.BOT_NOMOR || CURRENT_BOT || MAIN_BOT;
}
function getPaths(botNomor) {
    const DB_DIR = "./database";
    return {
        DB_DIR,
        DB_FILE: path.join(DB_DIR, "database.json"),
        MARKET_FILE: path.join(DB_DIR, "market.json"),
        BAN_FILE: path.join(DB_DIR, "ban.json"),
    };
}

const XP_PER_CHAT = 60;
const MAX_LEVEL = 10000;
const MAX_EXP = 10n ** 300n;
const getChatMult = (u) => 1;

const toExpBig = (v) => {
    try {
        if (typeof v === "bigint") return v;
        if (v == null || v === "") return 0n;
        let s = String(v).trim();
        if (s.includes("e") || s.includes("E")) {
            const [mant, exp] = s.toLowerCase().split("e");
            const expN = parseInt(exp);
            const digits = mant.replace(".", "").replace("-", "");
            const dot = mant.includes(".") ? mant.split(".")[1].length : 0;
            const neg = s.startsWith("-");
            const val = BigInt(digits + "0".repeat(Math.max(0, expN - dot)));
            return neg ? -val : val;
        }
        return BigInt(s.replace(/[^0-9-]/g, "") || "0");
    } catch { return 0n; }
};
const fromExpBig = (b) => b <= 9007199254740991n ? Number(b) : b.toString();

const getPlayerExpNeeded = (level) => {
    const lv = BigInt(Math.max(1, Math.min(MAX_LEVEL, level || 1)));
    let need = 100n * (lv ** 3n);
    if (need > MAX_EXP) need = MAX_EXP;
    return need;
};

let CMD = null, ROUTER = null, MENU_MOD = null;
let CMD_VERSION = 0, ROUTER_VERSION = 0, MENU_VERSION = 0;
let CMD_LOADING = null, ROUTER_LOADING = null, MENU_LOADING = null;
let LAST_RELOAD_FLAG = 0;

function needReload() {
    if (globalThis.__BOT_RELOAD && globalThis.__BOT_RELOAD !== LAST_RELOAD_FLAG) {
        LAST_RELOAD_FLAG = globalThis.__BOT_RELOAD;
        CMD_VERSION++; ROUTER_VERSION++; MENU_VERSION++;
        CMD = null; ROUTER = null; MENU_MOD = null;
        console.log(`🔄 Manual Reload via .r -> v${CMD_VERSION} (commands + router + menu)`);
        return true;
    }
    return false;
}

async function loadCommands() {
    needReload();
    if (CMD && !CMD_LOADING) return CMD;
    if (CMD_LOADING) return CMD_LOADING;
    CMD_LOADING = (async () => {
        const v = `?v=${CMD_VERSION}-${Date.now()}`;
        const [rpg, crypto, tools, pinsearch, play, downloader, owner, ai, leader, mancing, tf, char, act, love, game, shop, weapon, dungeon, jadibot, party] = await Promise.all([
            import(`../commands/rpg.js${v}`),
            import(`../commands/crypto.js${v}`),
            import(`../commands/tools.js${v}`),
            import(`../commands/pinsearch.js${v}`),
            import(`../commands/play.js${v}`),
            import(`../commands/downloader.js${v}`),
            import(`../commands/owner/owner.js${v}`),
            import(`../commands/ai.js${v}`),
            import(`../commands/leader.js${v}`),
            import(`../commands/mancing.js${v}`),
            import(`../commands/tf.js${v}`),
            import(`../commands/char.js${v}`),
            import(`../commands/act.js${v}`),
            import(`../commands/lovepartner.js${v}`),
            import(`../commands/game.js${v}`),
            import(`../commands/shop.js${v}`),
            import(`../commands/weapon.js${v}`),
            import(`../commands/dungeon.js${v}`),
            import(`../commands/jadibot.js${v}`),
            import(`../commands/party.js${v}`),
        ]);
        CMD = {
            handleRpgCommands: rpg.handleRpgCommands,
            handleCryptoCommands: crypto.handleCryptoCommands,
            handleToolCommands: tools.handleToolCommands,
            handlePinCommand: pinsearch.handlePinCommand,
            handlePlayCommands: play.handlePlayCommands,
            handlePlayReply: play.handlePlayReply,
            handleDownloaderCommands: downloader.handleDownloaderCommands,
            handleOwnerCommands: owner.handleOwnerCommands,
            getBannedUsers: owner.getBannedUsers,
            getBannedGroups: owner.getBannedGroups,
            handleAiCommand: ai.handleAiCommand,
            getGroupPrefix: ai.getGroupPrefix,
            handleLeaderboard: leader.handleLeaderboard,
            handleMancingCommands: mancing.handleMancingCommands,
            handleTfCommands: tf.handleTfCommands,
            handleCharCommands: char.handleCharCommands,
            handleActCommands: act.handleActCommands,
            handleLoveCommands: love.handleLoveCommands,
            handleGameCommands: game.handleGameCommands,
            handleGameAnswer: game.handleGameAnswer,
            handleShopCommands: shop.handleShopCommands,
            handleWeaponCommands: weapon.handleWeaponCommands,
            isWeaponCommand: weapon.isWeaponCommand,
            weaponOf: weapon.weaponOf,
            armorOf: weapon.armorOf,
            getUpgradeNeed: weapon.getUpgradeNeed,
            weaponStats: weapon.weaponStats,
            armorStats: weapon.armorStats,
            getEquipped: weapon.getEquipped,
            getEquippedArmor: weapon.getEquippedArmor,
            WEAPONS: weapon.WEAPONS,
            ARMORS: weapon.ARMORS,
            MAT: weapon.MAT,
            handleDungeonCommands: dungeon.handleDungeonCommands,
            isDungeonCommand: dungeon.isDungeonCommand,
            handleJadibotCommands: jadibot.handleJadibotCommands,
            handleJadibotChoiceReply: jadibot.handleJadibotChoiceReply,
            setMainSock: jadibot.setMainSock,
            restoreJadibot: jadibot.restoreJadibot,
            getJadibotList: jadibot.getJadibotList,
            isJadibotActive: jadibot.isJadibotActive,
            handlePartyCommands: party.handlePartyCommands,
            handlePartyReply: party.handlePartyReply,
            handlePartyAttack: party.handlePartyAttack,
            getPartyOf: party.getPartyOf,
            getPartyById: party.getPartyById,
            isPartyCommand: party.isPartyCommand,
            getExpMultiplier: null,
            getExpBoost: null,
            getExpBoostSisa: null,
            hasPendingExpAll: null,
            isGroupOn: owner.isGroupOn,
            isGroupBanned: owner.isGroupBanned,
            isGroupBlocked: owner.isGroupBlocked,
            getOnGroups: owner.getOnGroups,
            readDatabase, saveDatabase,
        };
        globalThis.CMD_NOW = CMD;
        CMD_LOADING = null;
        return CMD;
    })();
    return CMD_LOADING;
}

async function loadRouter() {
    needReload();
    if (ROUTER && !ROUTER_LOADING) return ROUTER;
    if (ROUTER_LOADING) return ROUTER_LOADING;
    ROUTER_LOADING = (async () => {
        const v = `?v=${ROUTER_VERSION}-${Date.now()}`;
        const mod = await import(`./router.js${v}`);
        ROUTER = { handleRoutedCommand: mod.handleRoutedCommand, handleReply: mod.handleReply };
        ROUTER_LOADING = null;
        return ROUTER;
    })();
    return ROUTER_LOADING;
}

async function loadMenu() {
    needReload();
    if (MENU_MOD && !MENU_LOADING) return MENU_MOD;
    if (MENU_LOADING) return MENU_LOADING;
    MENU_LOADING = (async () => {
        const v = `?v=${MENU_VERSION}-${Date.now()}`;
        const mod = await import(`./menu.js${v}`);
        MENU_MOD = mod;
        MENU_LOADING = null;
        return MENU_MOD;
    })();
    return MENU_LOADING;
}

try {
    fs.watch(path.join(__dirname, "../commands"), { recursive: true }, (e, f) => {
        if (!f || !f.endsWith(".js")) return;
        CMD_VERSION++; CMD = null;
        console.log(`🔄 Hot Reload: commands/${f} -> v${CMD_VERSION}`);
    });
    fs.watch(__dirname, (e, f) => {
        if (f === "router.js") { ROUTER_VERSION++; ROUTER = null; console.log(`🔄 Hot Reload: handlers/router.js -> v${ROUTER_VERSION}`); }
        if (f === "menu.js") { MENU_VERSION++; MENU_MOD = null; console.log(`🔄 Hot Reload: handlers/menu.js -> v${MENU_VERSION}`); }
    });
    console.log("👀 Hot Reload aktif: commands/ + handlers/router.js + handlers/menu.js");
} catch (e) { console.log("Watcher gagal:", e.message); }

loadCommands().catch(() => {});
loadRouter().catch(() => {});
loadMenu().catch(() => {});

let DB_CACHE = null;
let DB_CACHE_FILE = "";
let DB_CACHE_MTIME = 0;

function getFileMtime(file) {
    try { return fs.statSync(file).mtimeMs; } catch { return 0; }
}

function readDatabase(botNomor) {
    const { DB_DIR, DB_FILE } = getPaths(botNomor || CURRENT_BOT);
    try {
        if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
        if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({}, null, 2));
        const mtime = getFileMtime(DB_FILE);
        if (DB_CACHE && DB_CACHE_FILE === DB_FILE && mtime === DB_CACHE_MTIME) return DB_CACHE;
        DB_CACHE = JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
        DB_CACHE_FILE = DB_FILE;
        DB_CACHE_MTIME = mtime;
        return DB_CACHE;
    } catch {
        if (!DB_CACHE) DB_CACHE = {};
        return DB_CACHE;
    }
}
function saveDatabase(data, botNomor) {
    const { DB_DIR, DB_FILE } = getPaths(botNomor || CURRENT_BOT);
    DB_CACHE = data;
    DB_CACHE_FILE = DB_FILE;
    try {
        if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
        const tmpFile = DB_FILE + ".tmp-" + process.pid;
        fs.writeFileSync(tmpFile, JSON.stringify(DB_CACHE, null, 2));
        fs.renameSync(tmpFile, DB_FILE);
        DB_CACHE_MTIME = getFileMtime(DB_FILE);
    } catch (e) { console.log("Gagal simpan DB:", e.message); }
}

let LAST_LOCK_CLEANUP = 0;
function tryClaimGroupMessage(from, msgId) {
    if (!from || !msgId) return true;
    const lockDir = "./database/locks";
    try { if (!fs.existsSync(lockDir)) fs.mkdirSync(lockDir, { recursive: true }); } catch { return true; }
    const now = Date.now();
    if (now - LAST_LOCK_CLEANUP > 30 * 1000) {
        LAST_LOCK_CLEANUP = now;
        try {
            for (const f of fs.readdirSync(lockDir)) {
                const fp = path.join(lockDir, f);
                try { if (now - fs.statSync(fp).mtimeMs > 60 * 1000) fs.rmSync(fp, { recursive: true, force: true }); } catch {}
            }
        } catch {}
    }
    const safeId = String(from + "_" + msgId).replace(/[^a-zA-Z0-9_-]/g, "_");
    const lockPath = path.join(lockDir, safeId);
    try {
        fs.mkdirSync(lockPath);
        return true;
    } catch {
        return false;
    }
}

function cleanNum(v) { return String(v || "").split("@")[0].split(":")[0].replace(/\D/g, ""); }
function isNomorHP(n) { const x = cleanNum(n); return x.startsWith("62") && x.length >= 10 && x.length <= 13; }
function isLid(n) {
    if (String(n || "").includes("@lid")) return true;
    const x = cleanNum(n);
    return x.length > 13;
}
function resolveUserKey(db, pn, lid) {
    const p = cleanNum(pn), l = cleanNum(lid);
    if (p && db[p]) return p;
    if (l && db[l]) return l;
    for (const k of Object.keys(db)) {
        const u = db[k] || {};
        const phones = [u.phone, u.nomor, u.pn, u.number].map(cleanNum);
        const lids = [u.lid].map(cleanNum);
        if (p && phones.includes(p)) return k;
        if (l && lids.includes(l)) return k;
        if (!l && p && (phones.includes(p) || lids.includes(p))) return k;
    }
    return p || l || pn || lid;
}
function getUserData(sender, lid) {
    const db = readDatabase();
    const key = resolveUserKey(db, sender, lid || sender);
    return db[key] || null;
}
function isRegistered(sender, lid) {
    const db = readDatabase();
    return !!db[resolveUserKey(db, sender, lid || sender)];
}
function updateUserData(sender, newData, lid) {
    const db = readDatabase();
    const key = resolveUserKey(db, sender, lid || sender);
    if (!db[key]) return;
    db[key] = { ...db[key], ...newData };
    saveDatabase(db);
}
function readBanFile() {
    const { BAN_FILE } = getPaths(CURRENT_BOT);
    try {
        if (!fs.existsSync(BAN_FILE)) return [];
        const j = JSON.parse(fs.readFileSync(BAN_FILE, "utf-8"));
        return Array.isArray(j) ? j : (j.users || j.banned || []);
    } catch { return []; }
}
function writeBanFile(list) {
    const { BAN_FILE, DB_DIR } = getPaths(CURRENT_BOT);
    try {
        if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
        fs.writeFileSync(BAN_FILE, JSON.stringify(list, null, 2));
    } catch (e) { console.log("Gagal tulis ban.json:", e.message); }
}
function syncBanIdentity(targetBan, senderNumber, senderLid) {
    try {
        if (!targetBan) return;
        const pn = isNomorHP(senderNumber) ? senderNumber : "";
        const lid = senderLid || "";
        const list = readBanFile();
        let idx = list.findIndex(b =>
            [cleanNum(b.number), cleanNum(b.lid), cleanNum(b.pn)].includes(senderNumber) ||
            (lid && [cleanNum(b.number), cleanNum(b.lid), cleanNum(b.pn)].includes(lid)) ||
            (targetBan.number && cleanNum(b.number) === cleanNum(targetBan.number))
        );
        if (idx === -1) {
            list.push({ number: pn || targetBan.number || lid, lid: lid || targetBan.lid || "", pn: pn || targetBan.pn || "", reason: targetBan.reason || "Melanggar aturan", durationMs: targetBan.durationMs || 0, durationLabel: targetBan.durationLabel || "PERMANEN", bannedAt: targetBan.bannedAt || Date.now(), bannedUntil: targetBan.bannedUntil || targetBan.expired || null, bannedBy: targetBan.bannedBy || targetBan.by || "system" });
            writeBanFile(list); return;
        }
        let changed = false;
        if (pn && !list[idx].pn) { list[idx].pn = pn; changed = true; }
        if (pn && isNomorHP(pn) && !list[idx].number) { list[idx].number = pn; changed = true; }
        if (lid && !list[idx].lid) { list[idx].lid = lid; changed = true; }
        if (list[idx].number && isLid(list[idx].number) && !list[idx].lid) { list[idx].lid = list[idx].number; changed = true; }
        if (changed) writeBanFile(list);
    } catch (e) { console.log("ban sync err", e.message); }
}
function persistSpamBan(pnNumber, lidNumber, exp) {
    try {
        const { BAN_FILE, DB_DIR } = getPaths(CURRENT_BOT);
        if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
        let list = [];
        try {
            if (fs.existsSync(BAN_FILE)) {
                const j = JSON.parse(fs.readFileSync(BAN_FILE, "utf-8"));
                list = Array.isArray(j) ? j : (j.users || j.banned || []);
            }
        } catch { list = []; }
        const pn = cleanNum(pnNumber);
        const lid = cleanNum(lidNumber);
        const keys = [pn, lid].filter(Boolean);
        let exists = list.find(b =>
            keys.some(k => [cleanNum(b.number), cleanNum(b.lid), cleanNum(b.pn)].includes(k))
        );
        if (!exists && keys.length) {
            const db = readDatabase();
            for (const k of keys) {
                const u = db[resolveUserKey(db, k, k)];
                if (u) {
                    const dbKeys = [cleanNum(u.phone), cleanNum(u.lid), cleanNum(u.nomor)].filter(Boolean);
                    exists = list.find(b => dbKeys.some(dk => [cleanNum(b.number), cleanNum(b.lid), cleanNum(b.pn)].includes(dk)));
                    if (exists) break;
                }
            }
        }
        const data = {
            reason: "Spam (20+ chat / 60 detik)",
            durationMs: 3 * 60 * 60 * 1000,
            durationLabel: "3 jam",
            bannedAt: Date.now(),
            bannedUntil: exp,
            bannedBy: "system-spam",
            by: "system-spam",
        };
        if (exists) {
            Object.assign(exists, data);
            if (pn && isNomorHP(pn)) {
                exists.pn = pn;
                if (!exists.number || isLid(exists.number)) exists.number = pn;
            }
            if (lid) exists.lid = lid;
            if (!exists.number) exists.number = pn || lid;
        } else {
            list.push({
                number: (pn && isNomorHP(pn)) ? pn : (lid || pn),
                lid: lid || "",
                pn: (pn && isNomorHP(pn)) ? pn : "",
                ...data,
            });
        }
        fs.writeFileSync(BAN_FILE, JSON.stringify(list, null, 2));
        console.log(`[SPAM BAN SAVED] pn=${pn} lid=${lid} -> ban.json, total ${list.length}`);
    } catch (e) { console.log("persist spam ban err", e.message); }
}
async function addExpAndLevel(sock, from, senderJid, userKey, pnNumber, lidNumber, m, dbInput) {
    const db = dbInput || readDatabase();
    const key = resolveUserKey(db, pnNumber, lidNumber) || userKey;
    const user = db[key];
    if (!user) return;
    if (pnNumber && !user.phone) user.phone = cleanNum(pnNumber);
    if (lidNumber && !user.lid) user.lid = cleanNum(lidNumber);
    if ((user.level || 1) > MAX_LEVEL) {
        user.level = MAX_LEVEL;
        user.exp = fromExpBig(getPlayerExpNeeded(MAX_LEVEL));
        db[key] = user;
        saveDatabase(db);
        return;
    }
    if ((user.level || 1) >= MAX_LEVEL) return;
    let exp = toExpBig(user.exp || 0) + BigInt(XP_PER_CHAT);
    if (exp > MAX_EXP) exp = MAX_EXP;
    let level = user.level || 1;
    let leveledUp = false;
    let hitMax = false;
    while (exp >= getPlayerExpNeeded(level) && level < MAX_LEVEL) {
        exp -= getPlayerExpNeeded(level);
        level += 1;
        leveledUp = true;
        if (level >= MAX_LEVEL) {
            hitMax = true;
            exp = getPlayerExpNeeded(MAX_LEVEL);
            break;
        }
    }
    user.exp = fromExpBig(exp);
    user.level = level;
    let dapetTitles = [];
    try { dapetTitles = checkAllTitles(user); } catch {}
    db[key] = user;
    saveDatabase(db);
    if (leveledUp || dapetTitles.length) {
        let msg = "";
        if (leveledUp) {
            msg += hitMax
                ? `🏆 *MAX LEVEL!* Selamat @${cleanNum(senderJid)}, kamu udah nyentuh *Level ${MAX_LEVEL}* (MAX)!`
                : `LEVEL UP! Selamat @${cleanNum(senderJid)}, level kamu naik ke Level ${user.level}!`;
        }
        if (dapetTitles.length) {
            if (msg) msg += `\n\n`;
            msg += dapetTitles.map(t => `*[New title unlocked: ${t}]*`).join("\n");
        }
        await sock.sendMessage(from, { text: msg, mentions: [senderJid] }, { quoted: m }).catch(() => {});
    }
}
const startTime = Date.now();
const OWNER_NUMBERS = OWNER_PNS_SRC;
const OWNER_LIDS = OWNER_LIDS_SRC;
const isOwner = (pn, lid, jid) => {
    const p = cleanNum(pn), l = cleanNum(lid), j = cleanNum(jid);
    return OWNER_NUMBERS.includes(p) || OWNER_NUMBERS.includes(l) || OWNER_NUMBERS.includes(j) || OWNER_LIDS.includes(l) || OWNER_LIDS.includes(p) || OWNER_LIDS.includes(j);
};
let lastMenuIndex = -1;
const SPAM_LIMIT = 20;
const SPAM_WINDOW = 60 * 1000;
const SPAM_BAN_TIME = 3 * 60 * 60 * 1000;
const spamTracker = (globalThis.__SPAM_TRACKER ||= new Map());
const spamBans = (globalThis.__SPAM_BANS ||= new Map());
export function getSpamBans() { return spamBans; }
export function unbanSpam(num) { return spamBans.delete(cleanNum(num)); }
function isSpamBanned(n) {
    const exp = spamBans.get(n);
    if (!exp) return 0;
    if (Date.now() > exp) { spamBans.delete(n); return 0; }
    return exp;
}
function checkSpam(n) {
    const now = Date.now();
    if (!spamTracker.has(n)) spamTracker.set(n, []);
    const fresh = spamTracker.get(n).filter(t => now - t < SPAM_WINDOW);
    fresh.push(now);
    spamTracker.set(n, fresh);
    return fresh.length;
}
const getMenuFiles = () => {
    const base = process.cwd();
    const candidates = [];
    for (const name of ["menu1.jpg", "menu2.jpg", "menu3.jpg", "menu4.jpg", "menu5.jpg", "menu6.jpg", "menu7.jpg"]) {
        const p = path.join(base, "media", name);
        if (fs.existsSync(p)) candidates.push(p);
    }
    const menuDir = path.join(base, "media", "menu");
    if (fs.existsSync(menuDir)) {
        for (const f of fs.readdirSync(menuDir)) {
            if (/\.(jpg|jpeg|png|webp)$/i.test(f)) candidates.push(path.join(menuDir, f));
        }
    }
    const old = path.join(base, "media", "menu.jpg");
    if (fs.existsSync(old)) candidates.push(old);
    return [...new Set(candidates)];
};
const safeSend = async (sock, from, content, m) => {
    try { return await sock.sendMessage(from, content, { quoted: m }); }
    catch { return await sock.sendMessage(from, content); }
};
export async function handleMessages(sock, { messages, type }) {
    if (type !== "notify" && type !== "append") return;
    return handleMessagesInner(sock, { messages, type }).catch(e => console.log("[ERROR handleMessages]:", e.message));
}

async function handleMessagesInner(sock, { messages, type }) {
    CURRENT_BOT = getBotNomor(sock);
    const botNomor = CURRENT_BOT;
    const { DB_DIR, MARKET_FILE } = getPaths(botNomor);
    const CMD_NOW = await loadCommands();
    const ROUTER_NOW = await loadRouter();
    const { getBannedUsers, getBannedGroups, getGroupPrefix, handleGameAnswer } = CMD_NOW;
    try { CMD_NOW.setMainSock?.(sock); } catch {}

    for (const m of messages) {
        try {
            CURRENT_BOT = botNomor;
            if (!m.message) continue;

            const _fromClaim = m.key?.remoteJid || "";
            const _isGroupClaim = String(_fromClaim).endsWith("@g.us");
            if (_isGroupClaim && !m.key?.fromMe && m.key?.id) {
                if (!tryClaimGroupMessage(_fromClaim, m.key.id)) continue;
            }

            let from = m.key.remoteJid;
            const isPC = !String(from).endsWith("@g.us");
            const participant = m.key.participant || "";
            const participantAlt = m.key.participantAlt || "";
            const remoteJid = m.key.remoteJid || "";
            const remoteJidAlt = m.key.remoteJidAlt || "";
            const lidJid = [participant, participantAlt, remoteJid, remoteJidAlt].find(j => String(j).endsWith("@lid")) || "";
            const pnJid = [participantAlt, remoteJidAlt, participant, remoteJid].find(j => String(j).endsWith("@s.whatsapp.net") && isNomorHP(j)) || "";
            const lidNumber = cleanNum(lidJid);
            const pnNumber = cleanNum(pnJid);
            const senderNumber = pnNumber || lidNumber;
            const senderLid = lidNumber;
            const senderJid = pnNumber ? pnNumber + "@s.whatsapp.net" : lidNumber + "@lid";
            if (!isPC && String(from).endsWith("@lid") && pnJid) { from = pnJid; m.key.remoteJid = from; }

            let msg = m.message;
            if (msg.viewOnceMessageV2) msg = msg.viewOnceMessageV2.message;
            if (msg.viewOnceMessage) msg = msg.viewOnceMessage.message;
            if (msg.ephemeralMessage) msg = msg.ephemeralMessage.message;
            const text = (msg.conversation || msg.extendedTextMessage?.text || msg.imageMessage?.caption || msg.videoMessage?.caption || "").trim();
            if (!text && !msg.imageMessage) continue;

            const isMeOwnerEarly = m.key.fromMe || isOwner(senderNumber, senderLid, senderJid) || isOwner(pnNumber, lidNumber, from) || isOwner(cleanNum(from), cleanNum(remoteJidAlt), cleanNum(participantAlt));
            if (isPC && !isMeOwnerEarly) {
                const _low = text.toLowerCase().trim();
                const _isJadibotPC = _low.startsWith(".jadibot") || _low.startsWith(".listjadibot") || _low.startsWith(".stopjadibot") || _low === "1" || _low === "2";
                if (!_isJadibotPC) continue;
            }
            if (isPC) console.log(`[PC-OWNER] from=${from} pn=${pnNumber} lid=${lidNumber} text=${text.slice(0,50)} bot=${botNomor}`);

            const currentPrefix = from.endsWith("@g.us") ? getGroupPrefix(from, ".") : ".";
            const db = readDatabase();
            const userKey = resolveUserKey(db, pnNumber, lidNumber) || senderNumber;

            const isCommandMsg = currentPrefix !== "" ? text.startsWith(currentPrefix) : true;
            if (!m.key.fromMe && !isOwner(senderNumber, senderLid, senderJid) && isCommandMsg) {
                const spamKeys = [senderNumber, senderLid].map(cleanNum).filter(Boolean);
                let spamExp = 0;
                for (const k of spamKeys) { const e = isSpamBanned(k); if (e) { spamExp = e; break; } }
                if (spamExp) {
                    try {
                        const masihAda = getBannedUsers().some(b =>
                            spamKeys.some(k => [cleanNum(b.number), cleanNum(b.lid), cleanNum(b.pn)].includes(k)));
                        if (!masihAda) {
                            for (const k of spamKeys) { spamBans.delete(k); spamTracker.delete(k); }
                            spamExp = 0;
                        }
                    } catch {}
                }
                if (!spamExp) {
                    try {
                        const bannedInFile = getBannedUsers().find(b =>
                            spamKeys.some(k => [cleanNum(b.number), cleanNum(b.lid), cleanNum(b.pn)].includes(k)) &&
                            b.bannedBy === "system-spam"
                        );
                        if (bannedInFile && bannedInFile.bannedUntil && Date.now() < Number(bannedInFile.bannedUntil)) {
                            spamExp = Number(bannedInFile.bannedUntil);
                            for (const k of spamKeys) spamBans.set(k, spamExp);
                        }
                    } catch {}
                }
                if (spamExp) {
                    const sisaMenit = Math.ceil((spamExp - Date.now()) / 60000);
                    await safeSend(sock, from, { text: `⛔ *KAMU KENA BAN SPAM*\n\nKamu ngirim chat terlalu cepet (20+ chat / 60 detik).\nSisa ban: *${sisaMenit} menit* (${new Date(spamExp).toLocaleTimeString("id-ID")})\n\nTunggu sampe ban habis.` }, m);
                    continue;
                }
                const spamKey = pnNumber || lidNumber || senderNumber;
                const jumlah = checkSpam(spamKey);
                if (jumlah === 15) await safeSend(sock, from, { text: `⚠️ *WARNING SPAM*\nKamu udah ngirim 15 chat dalam 60 detik.\nKalo sampe 20, kamu auto ke-ban *3 JAM*. Santai dulu!` }, m);
                if (jumlah >= SPAM_LIMIT) {
                    const exp = Date.now() + SPAM_BAN_TIME;
                    for (const k of spamKeys) spamBans.set(k, exp);
                    spamTracker.delete(spamKey);
                    persistSpamBan(pnNumber, senderLid, exp);
                    await safeSend(sock, from, { text: `⛔ *SPAM TERDETEKSI!*\n\nKamu ngirim *${jumlah} chat* dalam 60 detik.\nKamu di-ban selama *3 JAM* sampe ${new Date(exp).toLocaleString("id-ID")}\n\nJangan spam, santai aja.` }, m);
                    continue;
                }
            }
            // ===== FIX: PISAHIN BAN vs OFF =====
            if (from.endsWith("@g.us")) {
                const bannedGC = getBannedGroups();
                const isBannedGC = bannedGC.find(b => b.id === from);
                const isOffGC = CMD_NOW.isGroupOn ? !CMD_NOW.isGroupOn(from) : false;

                if (isBannedGC) {
                    const tempCmd = text.startsWith(currentPrefix) ? text.slice(currentPrefix.length).split(" ")[0].toLowerCase() : "";
                    if (!["unbangc", "unbangroup", "listbangc", "on"].includes(tempCmd) && !m.key.fromMe) continue;
                }

                if (isOffGC && !isBannedGC) {
                    const tempCmd = text.startsWith(currentPrefix) ? text.slice(currentPrefix.length).split(" ")[0].toLowerCase() : "";
                    const isOwnerNow = m.key.fromMe || isOwner(senderNumber, senderLid, senderJid);
                    if (!["on", "off", "listgc"].includes(tempCmd) && !isOwnerNow) continue;
                }
            }
            const bannedUsers = getBannedUsers();
            const targetBan = bannedUsers.find(b =>
                [cleanNum(b.number), cleanNum(b.lid), cleanNum(b.pn)].includes(senderNumber) ||
                (senderLid && [cleanNum(b.number), cleanNum(b.lid), cleanNum(b.pn)].includes(senderLid))
            );
            const isMeOwner = isOwner(senderNumber, senderLid, senderJid);
            if (targetBan && !isMeOwner) {
                syncBanIdentity(targetBan, senderNumber, senderLid);
                if (!text.startsWith(currentPrefix)) continue;
                const expiredStr = (targetBan.bannedUntil || targetBan.expired) ? new Date(targetBan.bannedUntil || targetBan.expired).toLocaleString("id-ID") : "Permanen";
                await safeSend(sock, from, { text: `⛔ *AKSES DIBATASI*\n\nAlasan: ${targetBan.reason || "Melanggar aturan"}\nWaktu: ${expiredStr}\n\nHubungi owner buat unban.` }, m);
                continue;
            }
            if (!isMeOwner && typeof CMD_NOW.getPartyOf === "function") {
                const partyKeys = [pnNumber, senderLid, senderNumber, userKey, cleanNum(db[userKey]?.phone), cleanNum(db[userKey]?.lid)].filter(Boolean);
                const partyCek = partyKeys.map(k => CMD_NOW.getPartyOf(k)).find(Boolean) || null;
                if (partyCek && partyCek.started) {
                    const qMsgCek = msg.extendedTextMessage?.contextInfo?.quotedMessage || msg.imageMessage?.contextInfo?.quotedMessage || msg.videoMessage?.contextInfo?.quotedMessage || null;
                    const quotedCek = qMsgCek ? (qMsgCek.conversation || qMsgCek.extendedTextMessage?.text || qMsgCek.imageMessage?.caption || "") : "";
                    const isReplyParty = quotedCek.includes("Party #") && (/^\d+\s+\d+$/.test(text.trim()) || text.trim().toLowerCase() === "join");
                    const cmdParts = text.startsWith(currentPrefix) ? text.slice(currentPrefix.length).trim().split(/ +/) : [];
                    const cmdCek = (cmdParts[0] || "").toLowerCase();
                    const isCreateParty = cmdCek === "d" && ["party", "p"].includes((cmdParts[1] || "").toLowerCase());
                    const allowedPartyMsg = ["party", "p", "pjoin", "pleave", "da", "ex", "explore", "freeze", "unfreeze", "unfrezee", "thaw", "on", "off", "unban", "makan", "inventory", "inv", "wp", "armor"];
                    if (!isReplyParty && !isCreateParty && !allowedPartyMsg.includes(cmdCek)) {
                        if (!text.startsWith(currentPrefix)) continue;
                        await safeSend(sock, from, { text: `🔒 *PARTY LOCK!*\n\nKamu lagi di *Party #${partyCek.id}* - ${partyCek.dungeonName} (${partyCek.floor}/${partyCek.maxFloor})\n\nSelama party jalan, gabisa pake command lain.\n\nYang boleh:\n• *.ex* - jelajah\n• *.da <musuh> <aksi>* - nyerang\n• *.party list* - liat party\n• *.party leave* - keluar party\n\nSelesain dulu sampe CLEAR / WIPE!` }, m);
                        continue;
                    }
                }
            }
            const qMsg = msg.extendedTextMessage?.contextInfo?.quotedMessage
                || msg.imageMessage?.contextInfo?.quotedMessage
                || msg.videoMessage?.contextInfo?.quotedMessage
                || m.message?.extendedTextMessage?.contextInfo?.quotedMessage
                || null;
            const replyText = text.trim().toLowerCase();
            const quotedText = qMsg ? (qMsg.conversation || qMsg.extendedTextMessage?.text || qMsg.imageMessage?.caption || qMsg.videoMessage?.caption || "") : "";
            if (qMsg) {
                const isShopQuoted = quotedText.includes("SHOP ");
                const isShopReplyFmt = /^(\d+(\s+\d+)?|\d+\s+all|all)$/i.test(text.trim());
                if (isShopQuoted && isShopReplyFmt) {
                    const shopUser = db[resolveUserKey(db, userKey, senderLid)] || null;
                    if (shopUser) {
                        await CMD_NOW.handleShopCommands(sock, from, "__REPLY_SHOP__", text.trim().split(/\s+/), text, msg, m, shopUser, userKey, updateUserData);
                        continue;
                    }
                }
            }
            if (qMsg) {
                const handled = await ROUTER_NOW.handleReply({
                    sock, from, qMsg, quotedText, replyText, text, msg, m,
                    userKey, getUserData: (k) => getUserData(k || userKey, senderLid),
                    updateUserData, isMeOwner, CMD_NOW, botNomor, botNumber: botNomor,
                });
                if (handled) continue;
            }
            {
                const _cek = text.trim().toLowerCase();
                if (_cek === "cekprefix" || _cek === "cekpref" || _cek === "cek prefix") {
                    if (typeof CMD_NOW.handleAiCommand === "function") {
                        await CMD_NOW.handleAiCommand(sock, from, "cekprefix", "cekprefix", m, []);
                    }
                    continue;
                }
            }
            try {
                if (CMD_NOW.handleJadibotChoiceReply) {
                    const _low = text.trim().toLowerCase();
                    if (_low === "1" || _low === "2" || _low === "qr" || _low === "pairing" || _low === "pair" || _low === "kode") {
                        const handled = await CMD_NOW.handleJadibotChoiceReply(sock, from, _low, null, m, senderJid);
                        if (handled) continue;
                    }
                }
            } catch {}
            if (!text.startsWith(currentPrefix)) {
                const userForGame = db[resolveUserKey(db, userKey, senderLid)] || null;
                const isGameAnswer = await handleGameAnswer(sock, from, userKey, text, m, userForGame, updateUserData);
                if (isGameAnswer) continue;
            }
            if (currentPrefix !== "" && !text.startsWith(currentPrefix)) {
                if (!!db[resolveUserKey(db, userKey, senderLid)]) await addExpAndLevel(sock, from, senderJid, userKey, pnNumber, lidNumber, m, db);
                continue;
            }
            const prefixLen = currentPrefix.length;
            if (currentPrefix !== "" && !text.startsWith(currentPrefix)) continue;
            if (m.key.fromMe && currentPrefix !== "" && !text.startsWith(currentPrefix)) continue;
            const fullArgs = text.slice(prefixLen).trim().split(/ +/);
            const command = fullArgs[0].toLowerCase();
            const restArgs = fullArgs.slice(1);
            const textAfter = restArgs.join(" ");
            const ownerCheck = isOwner(senderNumber, senderLid, senderJid);
            console.log(`[CMD][BOT ${botNomor}] .${command} dari ${senderNumber} LID=${senderLid} key=${userKey} owner=${ownerCheck} args=${JSON.stringify(restArgs)} PC=${isPC}`);
            if (["reg", "register", "daftar"].includes(command)) {
                const existingKey = resolveUserKey(db, pnNumber, lidNumber);
                if (db[existingKey]) {
                    if (pnNumber) db[existingKey].phone = pnNumber;
                    if (pnNumber) db[existingKey].nomor = pnNumber;
                    if (senderLid) db[existingKey].lid = senderLid;
                    saveDatabase(db);
                    await safeSend(sock, from, { text: "Kamu sudah terdaftar!" }, m);
                    continue;
                }
                const newKey = pnNumber || lidNumber || senderNumber;
                db[newKey] = {
                    phone: pnNumber || "", lid: senderLid, nomor: pnNumber || "",
                    money: 1000000, level: 1, exp: 0,
                    job: "Pengangguran", jobLevel: 1, jobExp: 0,
                    tier: "misqueen", donasi: 0,
                    crypto: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
                    pasangan: null, char: null, inventory: {}, lastAct: 0,
                    house: null, rumah: null,
                    lastWork: 0, registeredAt: Date.now(),
                    nametags: [], activeNametag: "-"
                };
                saveDatabase(db);
                await safeSend(sock, from, { text: `BERHASIL DAFTAR!\n\n- Money: 1.000.000\n- Level: 1\nKetik ${currentPrefix}menu untuk mulai RPG` }, m);
                continue;
            }
            if (!!db[resolveUserKey(db, userKey, senderLid)]) await addExpAndLevel(sock, from, senderJid, userKey, pnNumber, lidNumber, m, db);
            const user = db[resolveUserKey(db, userKey, senderLid)] || null;
            const rpgOnly = ["m", "money", "l", "level", "job", "work", "cr", "crypto", "cbuy", "csell", "lb", "lbm", "lbd", "leaderboard", "pin", "play", "yt", "ytmp3", "ytmp4", "1", "2", "3", "4", "5", "shop", "shoprod", "shopm", "materialshop", "home", "gift", "kasih", "giveitem", "fh", "mancing", "fish", "pancing", "rod", "inventory", "inv", "tas", "tools", "jual", "sell", "jualikan", "sellfish", "tf", "give", "char", "cekpas", "putus", "lamar", "act", "lp", "lovepartner", "givelp", "givelove", "setlp", "mantan", "nikah", "math", "tebakkata", "tebakwarna", "family100", "family", "f100", "tebaklagu", "lagu", "tebakbendera", "bendera", "tebakhewan", "hewan", "nyerah", "skip", "redeem", "ntg", "nametag", "me", "profile", "profil", "set_profile", "setprofile", "setname", "setnama", "anak", "cknd", "setmypp", "set_photo", "setfoto", "setpprpg",
                "dungeon", "dg", "de", "da", "tukar", "exchange", "makan", "d",
                "ws", "weaponshop", "wp", "weapon", "upgrade", "upg", "bs", "blacksmith",
                "as", "armorshop", "armor",
                "buyexp", "exp", "expboost", "boost", "makanan", "food", "tiktok", "instagram", "tt", "ig",
                "party", "p", "pjoin", "pleave"];
            if (rpgOnly.includes(command) && !user) {
                await safeSend(sock, from, { text: `Belum daftar! Ketik \`${currentPrefix}reg\` dulu` }, m);
                continue;
            }
            try {
                if (["menu", "help"].includes(command)) {
                    const now = new Date();
                    const tanggal = now.toLocaleDateString("id-ID", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
                    const jam = now.toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
                    const uptimeMs = Date.now() - startTime;
                    const uptimeMenit = Math.floor(uptimeMs / 60000);
                    const uptimeJam = Math.floor(uptimeMenit / 60);
                    const uptimeText = uptimeJam > 0 ? `${uptimeJam} jam ${uptimeMenit % 60} mnt` : `${uptimeMenit} mnt`;
                    const money = user ? (user.money || 0).toLocaleString("id-ID") : "0";
                    const level = user ? user.level : "-";
                    const name = m.pushName || "User";
                    const activePref = currentPrefix || "tanpa prefix";
                    const MENU_NOW = await loadMenu();
                    const menuText = MENU_NOW.buildMenuText({ name, tanggal, jam, uptimeText, money, level, user, currentPrefix: activePref });
                    try {
                        const files = getMenuFiles();
                        if (files.length === 0) await safeSend(sock, from, { text: menuText }, m);
                        else {
                            let idx;
                            do { idx = Math.floor(Math.random() * files.length); } while (files.length > 1 && idx === lastMenuIndex);
                            lastMenuIndex = idx;
                            await safeSend(sock, from, { image: fs.readFileSync(files[idx]), caption: menuText }, m);
                        }
                    } catch { await safeSend(sock, from, { text: menuText }, m); }
                    continue;
                }
                if (command === "buyexp") {
                    await CMD_NOW.handleShopCommands(sock, from, "buyexp", restArgs, textAfter, msg, m, user, userKey, updateUserData);
                    continue;
                }
                await ROUTER_NOW.handleRoutedCommand({
                    sock, from, command, fullArgs, restArgs, text, textAfter, msg, m,
                    user, userKey, updateUserData, ownerCheck, qMsg,
                    readDatabase, saveDatabase, senderJid, DB_DIR, MARKET_FILE,
                    startTime, OWNER_NUMBERS, currentPrefix, CMD_NOW, safeSend,
                    botNomor, botNumber: botNomor, botId: botNomor,
                });
            } catch (error) {
                console.log(`[ERROR .${command}]:`, error.message);
            }
        } catch (e) {
            console.log("[ERROR handleMessages]:", e.message);
        }
    }
}