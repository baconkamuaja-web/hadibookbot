// router.js - FIX .p / .d p KETELEN + REPLY PARTY + SETLP SPAM + CRAFT KE-LOCK + CRAFT SCROLL + FIX OWNER KE-BLOCK GC OFF / BANNED / DUNGEON LOCK + FIX .ex PARTY vs .de SOLO + PARTY LOCK
import fs from "fs";

const MAIN_BOT = "60134709772";

let _checkAllTitlesCache = null;
async function checkAllTitles(user) {
  if (_checkAllTitlesCache) return _checkAllTitlesCache(user);
  const candidates = ["./title.js", "../commands/title.js", "./commands/title.js", "../handlers/title.js"];
  for (const p of candidates) {
    try {
      const mod = await import(p);
      if (typeof mod.checkAllTitles === "function") {
        _checkAllTitlesCache = mod.checkAllTitles;
        return _checkAllTitlesCache(user);
      }
    } catch {}
  }
  return [];
}

const isBotFrozen = () => {
  try {
    if (globalThis.__BOT_FROZEN) return true;
    if (!fs.existsSync("./database/freeze.json")) return false;
    const j = JSON.parse(fs.readFileSync("./database/freeze.json", "utf-8"));
    return !!j?.frozen;
  } catch { return !!globalThis.__BOT_FROZEN; }
};

const unwrapMsg = (message) => message?.ephemeralMessage?.message || message?.viewOnceMessage?.message || message?.viewOnceMessageV2?.message || message?.viewOnceMessageV2Extension?.message || message;
const getTextFromM = (m) => {
    const x = unwrapMsg(m?.message) || {};
    return (
        x.conversation ||
        x.extendedTextMessage?.text ||
        x.imageMessage?.caption ||
        x.videoMessage?.caption ||
        x.documentMessage?.caption ||
        ""
    ).trim();
};

const humanTyping = async () => 0;

function getPaths(botNomor) {
    const nomor = botNomor || MAIN_BOT;
    const base = nomor === MAIN_BOT ? "./database" : `./jadibot/${nomor}/database`;
    return {
        GC_ON_FILE: `${base}/gc_on.json`,
        BAN_GC_FILE: `${base}/ban_gc.json`,
    };
}

const readJsonArr = (p) => {
    try {
        if (!fs.existsSync(p)) return [];
        const j = JSON.parse(fs.readFileSync(p, "utf-8"));
        return Array.isArray(j) ? j : [];
    } catch { return []; }
};
const checkGroupOn = (groupJid, botNomor) => {
    if (!groupJid || !groupJid.endsWith("@g.us")) return true;
    const { GC_ON_FILE } = getPaths(botNomor);
    return readJsonArr(GC_ON_FILE).includes(groupJid);
};
const checkGroupBanned = (groupJid, botNomor) => {
    if (!groupJid) return null;
    const { BAN_GC_FILE } = getPaths(botNomor);
    const found = readJsonArr(BAN_GC_FILE).find(b => b.id === groupJid);
    if (!found) return null;
    if (found.bannedUntil && Date.now() > found.bannedUntil) return null;
    return found;
};

const fmtE = (v) => {
    try {
        let n;
        if (typeof v === "bigint") n = v;
        else if (v == null || v === "") n = 0n;
        else {
            let s = String(v).trim();
            if (s.includes("e") || s.includes("E")) {
                const [mant, exp] = s.toLowerCase().split("e");
                const expN = parseInt(exp);
                const digits = mant.replace(".", "");
                const dotPos = mant.includes(".") ? mant.split(".")[1].length : 0;
                n = BigInt(digits + "0".repeat(Math.max(0, expN - dotPos)));
            } else {
                n = BigInt(s.replace(/[^0-9-]/g, "") || "0");
            }
        }
        const neg = n < 0n;
        const abs = neg ? -n : n;
        if (abs < 1000000n) return (neg ? "-" : "") + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        const s = abs.toString();
        const exp = s.length - 1;
        let mant = s.slice(0, 3);
        mant = mant[0] + (mant.slice(1).replace(/0+$/, "") ? "." + mant.slice(1).replace(/0+$/, "") : "");
        return `${neg ? "-" : ""}${mant}e+${exp}`;
    } catch { return String(v); }
};
const fmtRp = (b) => fmtE(b);

const redeemCandidates = (botId, DB_DIR) => {
    const arr = [];
    if (DB_DIR) arr.push(`${DB_DIR}/redeem.json`);
    arr.push("./database/redeem.json");
    if (botId && botId !== MAIN_BOT) arr.push(`./jadibot/${botId}/database/redeem.json`);
    return [...new Set(arr)];
};
const readRedeemDBFlex = (botId, DB_DIR) => {
    for (const p of redeemCandidates(botId, DB_DIR)) {
        try { if (fs.existsSync(p)) { const j = JSON.parse(fs.readFileSync(p, "utf-8")); if (j && typeof j === "object") return { data: j, path: p }; } } catch {}
    }
    return { data: {}, path: redeemCandidates(botId, DB_DIR)[0] };
};
const writeRedeemDBFlex = (obj, path) => {
    try { const dir = path.split("/").slice(0, -1).join("/") || "."; if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path, JSON.stringify(obj, null, 2)); } catch (e) { console.log("writeRedeem err:", e.message); }
};
const normalizeNametags = (v) => {
    if (Array.isArray(v)) return [...v];
    if (typeof v === "string" && v && v !== "-") return [v];
    if (v && typeof v === "object") return Object.values(v).filter(x => typeof x === "string");
    return [];
};

const MAX_TOTAL_SLOTS_BASE = 50;
const qtyOf = (v) => (typeof v === "number" ? v : Number(v?.qty ?? v?.jumlah ?? v?.count ?? v?.amount ?? 0)) || 0;
const countTotalSlots = (user) => {
    const wp = user?.wp?.bag?.length || 0;
    const ar = user?.armor?.bag?.length || 0;
    const fish = Object.keys(user?.mancing?.inventory || {}).length;
    const food = Object.keys(user?.inventory || {}).filter(k => qtyOf(user.inventory[k]) > 0).length;
    const mat = Object.keys(user?.dungeon?.materials || {}).filter(k => (user.dungeon.materials[k] || 0) > 0).length;
    return wp + ar + fish + food + mat;
};
const getMaxSlots = (user) => user?.mancing?.invSlots || MAX_TOTAL_SLOTS_BASE;

const wpEquippedLabel = (user, uid) => {
    const wp = user?.wp;
    if (!wp) return "";
    if (wp.equippedRight === uid) return " ✅ (kanan)";
    if (wp.equippedLeft === uid) return " ✅ (kiri)";
    if (wp.equippedRight === undefined && wp.equippedLeft === undefined && wp.equipped === uid) return " ✅ (kanan)";
    return "";
};
const wpEquippedText = (user) => {
    const wp = user?.wp;
    if (!wp?.bag?.length) return "";
    const right = wp.bag.find(b => b.uid === (wp.equippedRight ?? wp.equipped));
    const left = wp.bag.find(b => b.uid === wp.equippedLeft);
    const parts = [];
    if (right) parts.push(`Kanan: ${right.uid ? `W${wp.bag.indexOf(right) + 1}` : ""}`);
    if (left) parts.push(`Kiri: W${wp.bag.indexOf(left) + 1}`);
    return parts.join(" + ");
};

const JUAL_WP = new Set(["wp", "w", "weapon", "senjata", "ws"]);
const JUAL_AR = new Set(["ar", "a", "as", "armor", "armour", "baju"]);
const isJualGear = (kind) => JUAL_WP.has(kind) || JUAL_AR.has(kind);

// FIX CRAFT KE-LOCK + FIX .ex PARTY KE-LOCK: craft + ex + explore + de + da + d + dg + dungeon + makan + status harus lolos pas di dungeon
const DUNGEON_ALLOWED = new Set(["d", "dungeon", "dg", "de", "da", "ex", "explore", "makan", "eat", "status", "info", "stats", "help", "menu", "ping", "inv", "wp", "armor", "ig", "party", "p", "craft", "freeze", "unfreeze", "unfrezee", "thaw"]);
const FREEZE_CMDS = new Set(["freeze", "unfreeze", "unfrezee", "thaw"]);
const OWNER_CMDS = new Set(["bangc","bangroup","unbangc","unbangroup","listbangc","listbangroup","freeze","unfreeze","unfrezee","thaw","ban","unban","listban","addstaff","delstaff","liststaff","credeem","crdm","listredeem","delredeem","clean","bersihin","clearcache","ec","reload","r","restart","rs","stopjadibot","on","off","listgc","owner","own","runtime","rt"]);
const dungeonLockMessage = () => `🔒 *KAMU LAGI DI DALAM DUNGEON!*\n\nGak bisa pake command lain dulu.\nYang boleh:\n- *.de* - jelajah (solo)\n- *.ex* - jelajah (party)\n- *.da* - serang\n- *.craft* - craft mat\n- *.craft scroll* - info scroll\n- *.craft unlock scroll* - buka scroll (Lv.50 + 1 Kuadriliun + 1 Mythic)\n- *.craft race* / *.craft class* - craft scroll (1 Sextiliun)\n- *.d status* - status\n- *.makan* - makan\nKeluar dulu *.d leave*`;

export async function handleRoutedCommand(ctx) {
    let {
        sock, from, command, fullArgs, restArgs, text, textAfter, msg, m,
        user, userKey, updateUserData, ownerCheck, qMsg,
        readDatabase, saveDatabase, senderJid, DB_DIR, MARKET_FILE, startTime, OWNER_NUMBERS, currentPrefix,
        CMD_NOW, safeSend, botNomor, botNumber,
    } = ctx;

    try {
        const altJid = m?.key?.remoteJidAlt || m?.key?.participantAlt || m?.key?.participant || m?.key?.remoteJid || "";
        const candidates = [senderJid, altJid];
        for (const c of candidates) {
            if (c && String(c).includes("@s.whatsapp.net")) {
                const nomorAsli = String(c).split("@")[0].split(":")[0].replace(/\D/g, "");
                if (nomorAsli.startsWith("62") && nomorAsli.length >= 10 && nomorAsli.length <= 13) {
                    if (user && user.phone !== nomorAsli) {
                        user.phone = nomorAsli;
                        if (typeof updateUserData === "function") updateUserData(userKey, { phone: nomorAsli });
                    }
                    break;
                }
            }
        }
    } catch {}

    const realText = getTextFromM(m);
    if (realText) {
        const prefix = currentPrefix || ".";
        const withoutPrefix = realText.startsWith(prefix) ? realText.slice(prefix.length) : realText;
        const parts = withoutPrefix.trim().split(/\s+/);
        const maybeCmd = parts[0]?.toLowerCase();
        if (["setswgc","swgc","sendswgc","setgcpp","setpp","setgcname","setgcdec","setprefix","kick","promote","demote","d","del","ig","tt","tiktok","fb","facebook","instagram","reels","play","yt","ytmp3","ytmp4","pin","pinterest","p","party","craft","de","da","ex","explore","dg","dungeon","makan","eat","status","info", "stats"].includes(maybeCmd)) {
            command = maybeCmd;
            text = realText;
            textAfter = parts.slice(1).join(" ");
            fullArgs = parts;
            restArgs = parts.slice(1);
        } else if (!command && realText.startsWith(prefix)) {
            command = maybeCmd;
            text = realText;
            textAfter = parts.slice(1).join(" ");
            fullArgs = parts;
            restArgs = parts.slice(1);
        }
    }

    const botId = botNomor || botNumber || MAIN_BOT;
    const {
        handleRpgCommands, handleCryptoCommands, handleToolCommands,
        handlePinCommand, handlePlayCommands, handlePlayReply,
        handleOwnerCommands, handleAiCommand, handleLeaderboard,
        handleMancingCommands, handleTfCommands, handleCharCommands,
        handleActCommands, handleLoveCommands, handleGameCommands,
        handleShopCommands, handleWeaponCommands,
        isWeaponCommand, handleDungeonCommands, isDungeonCommand,
        handleJadibotCommands,
        handleDownloaderCommands,
        handlePartyCommands, handlePartyReply, handlePartyAttack, getPartyOf, getPartyById,
    } = CMD_NOW || {};

    globalThis.CMD_NOW = CMD_NOW;

    try {
        if (isBotFrozen()) {
            const cmdF = String(command || "").toLowerCase();
            if (!FREEZE_CMDS.has(cmdF)) return true;
            if (typeof handleOwnerCommands === "function") {
                await handleOwnerCommands(sock, from, cmdF, text, msg, m, OWNER_NUMBERS, userKey, readDatabase, saveDatabase, updateUserData, senderJid, ownerCheck);
                return true;
            }
            return true;
        }
    } catch (e) { console.log("freeze gate err:", e.message); }

    if (["jadibot", "stopjadibot", "listjadibot"].includes(command)) {
        if (handleJadibotCommands) {
            await handleJadibotCommands(sock, from, command, fullArgs, text, msg, m, user, userKey, updateUserData, ownerCheck);
            return true;
        }
    }

    const isGroupOn = typeof CMD_NOW?.isGroupOn === "function" ? (jid) => CMD_NOW.isGroupOn(jid, botId) : (jid) => checkGroupOn(jid, botId);
    const isGroupBanned = typeof CMD_NOW?.isGroupBanned === "function" ? (jid) => CMD_NOW.isGroupBanned(jid, botId) : (jid) => checkGroupBanned(jid, botId);
    const isGc = from.endsWith("@g.us");
    const isOnOffCmd = ["on", "off"].includes(String(command || "").toLowerCase());
    const isOwnerBypass = !!ownerCheck || !!m?.key?.fromMe;
    if (isGc && !isOwnerBypass && !isGroupOn(from) && !isOnOffCmd) return true;
    if (isGc && !isOwnerBypass && isGroupBanned(from) && !isOnOffCmd) return true;

    const cmdLower = String(command || "").toLowerCase();
    const isOwnerDM = ownerCheck && !isGc;
    const skipDelay = isOwnerDM || ["on", "off", "setswgc", "swgc", "sendswgc", "ig", "tt", "tiktok", "fb", "facebook", "instagram", "reels", "play", "yt", "ytmp3", "ytmp4"].includes(cmdLower);
    if (!skipDelay) {
        await humanTyping(sock, from, 0, 0);
    }

    if (["clean", "bersihin", "clearcache"].includes(cmdLower)) {
        await handleOwnerCommands(sock, from, cmdLower, text, msg, m, OWNER_NUMBERS, userKey, readDatabase, saveDatabase, updateUserData, senderJid, ownerCheck);
        return true;
    }

    if (cmdLower === "redeem") {
        try {
            const code = String(restArgs?.[0] || fullArgs?.[1] || textAfter || "").trim().toUpperCase();
            if (!code) { await sock.sendMessage(from, { text: "Contoh: .redeem H" }, { quoted: m }); return true; }
            const { data: rdb, path: rPath } = readRedeemDBFlex(botId, DB_DIR);
            const data = rdb[code];
            if (!data) { await sock.sendMessage(from, { text: `❌ Kode ${code} gak ketemu!` }, { quoted: m }); return true; }
            if (data.expiresAt && Date.now() > data.expiresAt) { delete rdb[code]; writeRedeemDBFlex(rdb, rPath); await sock.sendMessage(from, { text: "❌ Kode udah expired!" }, { quoted: m }); return true; }
            if (!user) { await sock.sendMessage(from, { text: "❌ Kamu belum daftar!" }, { quoted: m }); return true; }
            if ((data.claimedBy || []).includes(userKey)) { await sock.sendMessage(from, { text: "❌ Kamu udah klaim kode ini!" }, { quoted: m }); return true; }
            const rewards = data.rewards || [{ type: data.type, value: data.value }];
            const hasil = [];
            let newMoney = BigInt(user.money || "0");
            let newNametags = normalizeNametags(user.nametags);
            for (const r of rewards) {
                if (r.type === "money") { newMoney = newMoney + BigInt(r.value); hasil.push(`💰 Uang: Rp ${fmtRp(r.value)}`); }
                if (r.type === "nametag") { if (!newNametags.includes(r.value)) newNametags.push(r.value); hasil.push(`🏷️ Nametag: ${r.value}`); }
            }
            user.money = newMoney.toString();
            user.nametags = newNametags;
            let dapetTitle = [];
            try { dapetTitle = await checkAllTitles(user); } catch {}
            if (dapetTitle.length) {
                newNametags = user.nametags;
                hasil.push(...dapetTitle.map(t => `*[New title unlocked: ${t}]*`));
            }
            updateUserData(userKey, { money: newMoney.toString(), nametags: newNametags });
            if (!data.claimedBy) data.claimedBy = [];
            data.claimedBy.push(userKey);
            rdb[code] = data;
            writeRedeemDBFlex(rdb, rPath);
            await sock.sendMessage(from, { text: `🎉 *REDEEM BERHASIL!*\n\nKamu mendapatkan:\n${hasil.join("\n")}\n\nCek nametag: *.ntg*` }, { quoted: m });
        } catch (e) {
            console.log("redeem router err:", e);
            try { await sock.sendMessage(from, { text: `❌ Error redeem: ${e.message}` }, { quoted: m }); } catch {}
        }
        return true;
    }

    // ===== PARTY - HARUS SEBELUM DUNGEON LOCK & SOLO =====
    // FIX TIMPA: cek semua kunci PN / LID biar getPartyOf ga null
    const senderNumForParty = String(senderJid || userKey || m?.key?.participant || "").split("@")[0].split(":")[0].replace(/\D/g, "");
    const _partyKeys = [...new Set([
      senderNumForParty,
      String(userKey || "").split("@")[0].split(":")[0].replace(/\D/g, ""),
      String(m?.key?.participant || "").split("@")[0].split(":")[0].replace(/\D/g, ""),
      String(m?.key?.participantAlt || "").split("@")[0].split(":")[0].replace(/\D/g, ""),
      String(user?.phone || "").replace(/\D/g, ""),
      String(user?.lid || "").replace(/\D/g, ""),
    ].filter(Boolean))];
    const partyOfUser = typeof getPartyOf === "function" ? (_partyKeys.map(k => getPartyOf(k)).find(Boolean) || null) : null;
    const isPartyCmd =
        ["party", "p", "pjoin", "pleave", "ex", "explore"].includes(cmdLower) ||
        (cmdLower === "d" && ["party", "p"].includes(String(restArgs[0] || "").toLowerCase())) ||
        (cmdLower === "da" && !!partyOfUser);

    if (isPartyCmd) {
        if (typeof handlePartyCommands !== "function") {
            await sock.sendMessage(from, { text: "❌ handlePartyCommands belum ke-load di CMD_NOW\nFix di file pembuat CMD_NOW (index.js / messageHandler.js):\nimport { handlePartyCommands, handlePartyReply, handlePartyAttack, getPartyOf, getPartyById } from \"./commands/party.js\";\n+ 5 itu ke dalem CMD_NOW" }, { quoted: m });
            return true;
        }
        const res = await handlePartyCommands(sock, from, cmdLower, restArgs, m, user, senderNumForParty, updateUserData, readDatabase);
        if (res !== false) return true;
        if (cmdLower === "ex" || cmdLower === "explore") return true;
        if (cmdLower === "d" && ["party", "p"].includes(String(restArgs[0] || "").toLowerCase())) {
            await sock.sendMessage(from, { text: "❌ Party gagal. Contoh: *.d p 1* / *.p 1*" }, { quoted: m });
            return true;
        }
    }

    // ===== LOCK PARTY: kalo party udah start, cuma boleh cmd party =====
    const PARTY_ALLOWED = new Set(["party", "p", "pjoin", "pleave", "da", "ex", "explore", "makan"]);
    const isCreatePartyCmd = cmdLower === "d" && ["party", "p"].includes(String(restArgs[0] || "").toLowerCase());
    const isPartyBypass = isOwnerBypass || FREEZE_CMDS.has(cmdLower) || ["on", "off"].includes(cmdLower);
    if (partyOfUser && partyOfUser.started && !isPartyBypass && !PARTY_ALLOWED.has(cmdLower) && !isCreatePartyCmd) {
      await sock.sendMessage(from, { text: `🔒 *PARTY LOCK!*\n\nKamu lagi di *Party #${partyOfUser.id}* - ${partyOfUser.dungeonName} (${partyOfUser.floor}/${partyOfUser.maxFloor})\n\nSelama party jalan, gabisa pake command lain.\n\nYang boleh:\n• *.ex* - jelajah\n• *.da <musuh> <aksi>* - nyerang\n• *.party list* - liat party\n• *.party leave* - keluar party\n\nSelesain dulu sampe CLEAR / WIPE!` }, { quoted: m });
      return true;
    }

    const inDungeon = !!(user?.dungeon?.current);
    const inParty = !!partyOfUser;
    if (inDungeon && !inParty && !isOwnerBypass && !DUNGEON_ALLOWED.has(cmdLower)) {
        await sock.sendMessage(from, { text: dungeonLockMessage() }, { quoted: m });
        return true;
    }
    if (typeof isDungeonCommand === "function" && isDungeonCommand(cmdLower, restArgs, !!qMsg)) {
        if (cmdLower === "d" && ["party", "p"].includes(String(restArgs[0] || "").toLowerCase())) {
            if (typeof handlePartyCommands === "function") {
                await handlePartyCommands(sock, from, cmdLower, restArgs, m, user, senderNumForParty, updateUserData, readDatabase);
            } else {
                await sock.sendMessage(from, { text: "❌ handlePartyCommands belum ke-load di CMD_NOW" }, { quoted: m });
            }
            return true;
        }
        try {
            await handleDungeonCommands(sock, from, cmdLower, restArgs, m, user, userKey, updateUserData, readDatabase);
        } catch (e) {
            console.log("[DUNGEON ERR .d]:", e);
            try { await sock.sendMessage(from, { text: `❌ Error dungeon: ${e.message}\nCoba *.d exit* dulu, kalo masih error kirim screenshot ini ke owner.` }, { quoted: m }); } catch {}
        }
        return true;
    }

    if (["inv", "tas", "inventory"].includes(command)) {
        const subInv = (fullArgs[1] || "").toLowerCase();
        if (subInv === "up") {
            await handleMancingCommands(sock, from, command, fullArgs, user, userKey, updateUserData, m);
            return true;
        }
        if (subInv === "shop") {
            await handleShopCommands(sock, from, command, fullArgs, text, msg, m, user, userKey, updateUserData);
            return true;
        }
        if (user?.dungeon && !user.dungeon.materials) user.dungeon.materials = {};
        if (user?.dungeon) updateUserData(userKey, { dungeon: user.dungeon });
        const fmt = (n) => fmtE(n);
        const baseName = (k) => String(k || "").replace(/\s*#\d+$/, "");
        const all = [];
        const weaponOf = CMD_NOW?.weaponOf;
        const armorOf = CMD_NOW?.armorOf;
        const wpBag = user?.wp?.bag || [];
        wpBag.forEach((inst, i) => {
            const w = typeof weaponOf === "function" ? weaponOf(inst.wid) : null;
            const displayName = inst?.name || inst?.customName || w?.name || `Senjata ${inst.wid}`;
            all.push({ nama: `${displayName}${inst.upg ? ` +${inst.upg}` : ""}`, tag: "Weapon", emoji: "⚔️", qty: null, detail: `${wpEquippedLabel(user, inst.uid)}🔧 ${fmtE(inst.dur)}/${fmtE(w?.dur || "?")}`, kind: "wp", idx: i });
        });
        const arBag = user?.armor?.bag || [];
        arBag.forEach((inst, i) => {
            const a = typeof armorOf === "function" ? armorOf(inst.aid) : null;
            const displayName = inst?.name || inst?.customName || a?.name || `Armor ${inst.aid}`;
            all.push({ nama: `${displayName}${inst.upg ? ` +${inst.upg}` : ""}`, tag: "Armor", emoji: "🛡️", qty: null, detail: `${user?.armor?.equipped === inst.uid ? "✅ " : ""}🔧 ${fmtE(inst.dur)}/${fmtE(a?.dur || "?")}`, kind: "ar", idx: i });
        });
        const shopMap = new Map();
        const bacaObj = (obj) => {
            if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
            for (const [k, v] of Object.entries(obj)) {
                const keyLow = String(k).toLowerCase();
                if (shopMap.has(keyLow)) continue;
                const nama = (typeof v === "object" && v !== null) ? (v.name || v.nama || k) : k;
                const jumlah = qtyOf(v) || (typeof v === "string" && v ? 1 : 0);
                if (!nama || !jumlah) continue;
                shopMap.set(keyLow, { key: k, nama, jumlah });
            }
        };
        const bacaArr = (arr) => {
            if (!Array.isArray(arr)) return;
            for (const it of arr) {
                const nama = typeof it === "string" ? it : (it?.name || it?.nama || it?.id);
                if (!nama) continue;
                const keyLow = String(nama).toLowerCase();
                if (shopMap.has(keyLow)) continue;
                const jumlah = typeof it === "string" ? 1 : qtyOf(it) || 1;
                shopMap.set(keyLow, { key: nama, nama, jumlah });
            }
        };
        bacaObj(user?.inventory); bacaArr(user?.inventory); bacaObj(user?.items); bacaArr(user?.items); bacaObj(user?.makanan); bacaArr(user?.makanan); bacaObj(user?.food); bacaArr(user?.food); bacaObj(user?.foods); bacaArr(user?.foods); bacaObj(user?.shopInventory); bacaArr(user?.shopInventory); bacaObj(user?.shopItems); bacaArr(user?.shopItems);
        for (const it of shopMap.values()) all.push({ nama: it.nama, tag: "Makanan", emoji: "🍔", qty: it.jumlah, detail: "", kind: "food", idx: -1, key: it.key });
        const mats = user?.dungeon?.materials || {};
        for (const k of Object.keys(mats).filter(k => (mats[k] || 0) > 0).sort()) all.push({ nama: baseName(k), tag: "Material", emoji: "⛏️", qty: mats[k], detail: "", kind: "mat", idx: -1, key: k });
        const fishInv = user?.mancing?.inventory || {};
        for (const k of Object.keys(fishInv)) { const it = fishInv[k] || {}; all.push({ nama: k, tag: "Ikan", emoji: "🎣", qty: it.count || 0, detail: `Rp ${fmt(it.totalPrice || 0)}`, kind: "fish", idx: -1, key: k }); }
        const filterMap = { wp: "Weapon", w: "Weapon", weapon: "Weapon", senjata: "Weapon", ar: "Armor", a: "Armor", as: "Armor", armor: "Armor", baju: "Armor", mat: "Material", material: "Material", food: "Makanan", makanan: "Makanan", makan: "Makanan", ikan: "Ikan", fish: "Ikan" };
        let list = all; let filterLabel = "All";
        if (filterMap[subInv]) { list = all.filter(x => x.tag === filterMap[subInv]); filterLabel = filterMap[subInv]; }
        if (subInv === "info") {
            const no = parseInt(fullArgs[2]) - 1; const it = all[no];
            if (!it) { await sock.sendMessage(from, { text: `❌ Nomor ${fullArgs[2]} gak ada.\nCek: *.inv*` }, { quoted: m }); return true; }
            let dTxt = `🔎 *${it.emoji} ${it.nama}* [${it.tag}]\n\n`;
            if (it.qty !== null) dTxt += `Jumlah: ${fmtE(it.qty)}x\n`;
            if (it.detail) dTxt += `${it.detail}\n`;
            if (it.kind === "wp") dTxt += `\nUpgrade: *.bs up w${it.idx + 1}*\nPakai: *.wp equip ${it.idx + 1} r* (kanan) / *.wp equip ${it.idx + 1} l* (kiri)\nLepas: *.wp unequip right* / *.wp unequip left*\nJual: *.jual wp ${it.idx + 1}*`;
            if (it.kind === "ar") dTxt += `\nUpgrade: *.bs up a${it.idx + 1}*\nPakai: *.armor equip ${it.idx + 1}*\nJual: *.jual ar ${it.idx + 1}* / *.jual as ${it.idx + 1}*`;
            if (it.kind === "food") dTxt += `\nMakan: *.makan ${it.nama}*\nKasih: *.gift ${it.nama}*`;
            if (it.kind === "mat") dTxt += `\nJual: *.jual ${it.nama} 1* / *.shopm jual ${it.nama} 1*`;
            if (it.kind === "fish") dTxt += `\nJual: *.jual ${it.nama}*`;
            await sock.sendMessage(from, { text: dTxt }, { quoted: m }); return true;
        }
        const maxSlots = getMaxSlots(user); const totalSlots = countTotalSlots(user); const totalItem = all.reduce((a, x) => a + (x.qty ?? 1), 0); const namaPemilik = m.pushName || "Lu"; const dualTxt = wpEquippedText(user);
        let t = `┌─── ◇ *INVENTORY TAS* ◇ ───┐\n`; t += `│ ◇ *Info Kapasitas*\n`; t += `│ • Pemilik : ${namaPemilik}\n`; t += `│ • Tas : *${totalSlots} / ${maxSlots} Slot* (Total: ${fmtE(totalItem)} Item)\n`; t += `│ • Money: Rp ${fmt(user?.money || 0)}\n`; if (dualTxt) t += `│ • Dipake: ${dualTxt} ⚔️${dualTxt.includes("+") ? "⚔️ DUAL" : ""}\n`; t += `│\n`; t += `│ ◇ *Daftar Item (${filterLabel})*\n`;
        if (!list.length) { t += `│ Kosong! Nguli dulu: *.d to 1* / *.mancing* / *.ws*\n`; } else { list.forEach((it, i) => { const no = String(i + 1).padStart(2, "0"); const qtyTxt = it.qty !== null ? ` (x${fmtE(it.qty)})` : ""; const detailTxt = it.detail ? ` ${it.detail}` : ""; t += `│ • ${no}. ${it.emoji} ${it.nama}${qtyTxt} [${it.tag}]${detailTxt}\n`; }); }
        t += `│\n`; t += `│ ◇ *Info*\n`; t += `│ • Filter : *.inv wp* | *.inv ar* | *.inv mat* | *.inv food* | *.inv ikan*\n`; t += `│ • Detail : *.inv info <no>*\n`; t += `│ • Pasang : *.wp equip <no> r* (kanan) | *.wp equip <no> l* (kiri) | *.armor equip <no>*\n`; t += `│ • Lepas : *.wp unequip right* | *.wp unequip left*\n`; t += `│ • Upgrade : *.bs up w1* / *.bs up a1*\n`; t += `│ • Upgrade Tas : *.inv up*\n`; t += `└─────────────────────┘`;
        await sock.sendMessage(from, { text: t }, { quoted: m }); return true;
    }

    if (["tools"].includes(command)) {
        if (handleWeaponCommands) { await handleWeaponCommands(sock, from, "tools", fullArgs, m, user, userKey, updateUserData); return true; }
    }
    if (["act"].includes(command)) { await handleActCommands(sock, from, command, fullArgs, text, msg, m, user, userKey, updateUserData); return; }
    if (["menu", "help"].includes(command)) return false;
    if (["on", "off"].includes(command)) { await handleOwnerCommands(sock, from, command, text, msg, m, OWNER_NUMBERS, userKey, readDatabase, saveDatabase, updateUserData, senderJid, ownerCheck); return true; }

    if (["shop", "shoprod", "shopm", "materialshop", "home", "gift", "kasih", "giveitem", "makanan", "food"].includes(command)) {
        await handleShopCommands(sock, from, command, fullArgs, text, msg, m, user, userKey, updateUserData);
    } else if (["cr", "crypto", "cbuy", "csell"].includes(command)) {
        await handleCryptoCommands(sock, from, command, fullArgs, user, userKey, updateUserData, DB_DIR, MARKET_FILE, m, readDatabase);
    } else if (["char", "cekpas", "pasangan"].includes(command)) {
        await handleCharCommands(sock, from, command, fullArgs, textAfter, msg, m, user, userKey, updateUserData, readDatabase, "");
    } else if (["lp", "lovepartner", "givelp", "givelove", "putus", "setlp", "mantan", "nikah", "anak", "cknd", "list", "acc", "decline", "lihat"].includes(command)) {
        await handleLoveCommands(sock, from, command, fullArgs, text, msg, m, user, userKey, updateUserData, ownerCheck);
    } else if (["tf", "give"].includes(command)) {
        await handleTfCommands(sock, from, command, fullArgs, user, userKey, updateUserData, m, readDatabase);
    } else if (command === "jual" || command === "sell") {
        const jualKind = String(restArgs[0] || fullArgs[1] || "").toLowerCase();
        if (isJualGear(jualKind) || /^\d+$/.test(jualKind)) {
            try { await handleWeaponCommands(sock, from, command, restArgs, m, user, userKey, updateUserData); }
            catch (e) { console.log("jual wp err:", e.message); try { await sock.sendMessage(from, { text: `❌ Gagal jual: ${e.message}` }, { quoted: m }); } catch {} }
        }
        else { await handleMancingCommands(sock, from, command, fullArgs, user, userKey, updateUserData, m); }
    } else if (["mancing", "fish", "fh", "pancing", "rod", "jualikan", "sellfish"].includes(command)) {
        await handleMancingCommands(sock, from, command, fullArgs, user, userKey, updateUserData, m);
    } else if (["pin", "pinterest"].includes(command)) {
        await handlePinCommand(sock, from, command, text, m);
    } else if (["play", "yt", "ytmp3", "ytmp4"].includes(command)) {
        await handlePlayCommands(sock, from, command, text, msg, m);
    } else if (["ig", "instagram", "reels", "tt", "tiktok", "fb", "facebook"].includes(command)) {
        if (typeof handleDownloaderCommands === "function") {
            await handleDownloaderCommands(sock, from, command, textAfter || text, msg, m);
        } else {
            await sock.sendMessage(from, { text: "❌ downloader belum ke-load di CMD_NOW.\nTambahin di index.js / message.js:\nimport { handleDownloaderCommands } from \"./commands/downloader.js\";\n+ handleDownloaderCommands di CMD_NOW" }, { quoted: m });
        }
    } else if (["math", "tebakkata", "tebakwarna", "family100", "family", "f100", "tebaklagu", "lagu", "tebakbendera", "bendera", "tebakhewan", "hewan", "nyerah", "skip"].includes(command)) {
        await handleGameCommands(sock, from, command, restArgs, textAfter, msg, m, user, userKey, updateUserData);
    } else if (isWeaponCommand(command)) {
        await handleWeaponCommands(sock, from, command, restArgs, m, user, userKey, updateUserData);
    } else if (["lb", "lbm", "lbd", "leaderboard"].includes(command)) {
        await handleLeaderboard(sock, from, command, readDatabase, m);
    } else if (["me", "profile", "profil", "my", "ntg", "nametag", "set_profile", "setprofile", "setname", "setnama", "money", "m", "balance", "level", "l", "job", "work", "w", "setmypp", "set_photo", "setfoto", "setpprpg"].includes(command)) {
        await handleRpgCommands(sock, from, command, fullArgs, user, userKey, updateUserData, readDatabase, m);
    } else if (["ping", "qc", "calc", "s", "toimg", "hd", "brat", "smeme"].includes(command)) {
        await handleToolCommands(sock, from, command, text, msg, m, startTime, OWNER_NUMBERS, userKey, senderJid, ownerCheck);
    } else {
        const ownerHandled = await handleOwnerCommands(sock, from, command, text, msg, m, OWNER_NUMBERS, userKey, readDatabase, saveDatabase, updateUserData, senderJid, ownerCheck);
        if (ownerHandled || OWNER_CMDS.has(String(command || "").toLowerCase())) return true;
        await handleRpgCommands(sock, from, command, fullArgs, user, userKey, updateUserData, readDatabase, m);
        await handleToolCommands(sock, from, command, text, msg, m, startTime, OWNER_NUMBERS, userKey, senderJid, ownerCheck);
        await handleAiCommand(sock, from, command, text, m, restArgs);
    }
    return true;
}

export async function handleReply(ctx) {
    const { sock, from, qMsg, quotedText, replyText, text, msg, m, userKey, getUserData, updateUserData, isMeOwner, CMD_NOW, botNomor, botNumber } = ctx;
    if (!qMsg) return false;
    try { if (isBotFrozen()) return true; } catch {}
    const botId = botNomor || botNumber || MAIN_BOT;
    try { const fn = CMD_NOW?.handleJadibotChoiceReply; if (typeof fn === "function") { const jadibotHandled = await fn(sock, from, text, quotedText, m); if (jadibotHandled) return true; } } catch (e) { console.log("jadibot reply err:", e.message); }
    const isGroupOn = typeof CMD_NOW?.isGroupOn === "function" ? (jid) => CMD_NOW.isGroupOn(jid, botId) : (jid) => checkGroupOn(jid, botId);
    if (from.endsWith("@g.us") && !isMeOwner && !m?.key?.fromMe && !isGroupOn(from)) return true;
    if (!isMeOwner) {
        await humanTyping(sock, from, 0, 0);
    }
    const _u = typeof getUserData === "function" ? getUserData(userKey) : null;
    const _inDungeon = !!(_u?.dungeon?.current);
    const _isShopReply = quotedText.includes("SHOP MATERIAL") || quotedText.includes("SHOP MAKANAN") || quotedText.includes("SHOP RUMAH") || quotedText.includes("SHOP ROD") || quotedText.includes("SHOP EXP BOOST");
    if (_inDungeon && _isShopReply) { await sock.sendMessage(from, { text: dungeonLockMessage() }, { quoted: m }); return true; }
    const { handlePinCommand, handlePlayReply, handleActCommands, handleLoveCommands, handleCharCommands, handleShopCommands, readDatabase, handlePartyCommands, handlePartyReply, handlePartyAttack, getPartyOf, getPartyById } = CMD_NOW;

    if (typeof handlePartyReply === "function" && quotedText) {
        try {
            const pr = await handlePartyReply(sock, from, m, quotedText, replyText);
            if (pr?.isPartyJoin) {
                if (typeof handlePartyCommands === "function") {
                    await handlePartyCommands(sock, from, "party", ["join", pr.partyId], m, _u, String(userKey || "").split("@")[0], updateUserData, readDatabase);
                }
                return true;
            }
            if (pr?.isPartyAttack) {
                const senderNum = String(userKey || m?.key?.participant || "").split("@")[0].split(":")[0].replace(/\D/g, "");
                const p = typeof getPartyById === "function" ? getPartyById(pr.partyId) : null;
                if (p && typeof handlePartyAttack === "function") {
                    await handlePartyAttack(sock, from, p, senderNum, _u, pr.args, m, updateUserData);
                } else {
                    await sock.sendMessage(from, { text: "❌ Party udah bubar / gak ketemu." }, { quoted: m });
                }
                return true;
            }
        } catch (e) { console.log("party reply err:", e.message); }
    }

    const isReplyNumber = /^(1[0-5]|1[0-9]|[1-9])$/.test(replyText);
    const isReplyAv = ["aud", "vid"].includes(replyText);
    const isPlayPrompt = quotedText.includes("Hasil untuk:") || quotedText.includes("Pilih kualitas audio") || quotedText.includes("Pilih kualitas video") || quotedText.includes("Pilih kualitas");
    const isPinPrompt = quotedText.includes("PIN -");
    if (isPinPrompt && replyText === "1") { try { await handlePinCommand(sock, from, "pin", text, m); } catch (e) { console.log("pin reply err:", e.message); } return true; }
    if (isPlayPrompt && isReplyNumber) { try { const playHandled = await handlePlayReply(sock, from, m); if (playHandled) return true; } catch (e) { console.log("play reply err:", e.message); } if (isPlayPrompt) return true; }
    if (isReplyNumber && !isPlayPrompt) { try { const playHandled = await handlePlayReply(sock, from, m); if (playHandled) return true; } catch (e) { console.log("play reply fallback err:", e.message); } }
    const isActPrompt = quotedText.includes("ACT - BARENG") || quotedText.includes("ACT -") || quotedText.includes("MENU AKSI") || quotedText.includes("AKSI & INTERAKSI") || quotedText.includes("Pilih aktivitas romantis");
    if (isActPrompt && ["1", "2", "3", "4", "5"].includes(replyText)) { try { await handleActCommands(sock, from, "__REPLY_ACT__", [], replyText, msg, m, getUserData(userKey), userKey, updateUserData); } catch (e) { console.log("act reply err:", e.message); } return true; }
    const isHobbyPrompt = quotedText.includes("TANYA HOBBY") || quotedText.includes("HOBBY & KESUKAAN");
    if (isHobbyPrompt && isReplyNumber) { try { await handleActCommands(sock, from, "__REPLY_HOBBY__", [], replyText, msg, m, getUserData(userKey), userKey, updateUserData); } catch (e) { console.log("hobby reply err:", e.message); } return true; }
    if (quotedText.includes("PUTUS -")) { try { await handleLoveCommands(sock, from, "__REPLY_PUTUS__", [], text, msg, m, getUserData(userKey), userKey, updateUserData); } catch (e) { console.log("putus reply err:", e.message); } return true; }
    if (quotedText.includes("GIVELP -")) { try { await handleLoveCommands(sock, from, "__REPLY_GIVELP__", [], text, msg, m, getUserData(userKey), userKey, updateUserData); } catch (e) { console.log("givelp reply err:", e.message); } return true; }
    let qRaw = quotedText || "";
    try { const rawCaption = qMsg?.imageMessage?.caption || qMsg?.videoMessage?.caption || ""; if (rawCaption) qRaw = rawCaption; } catch {}
    const isSetlpPrompt = String(qRaw).includes("SETLP PP - OWNER ONLY");
    if (isSetlpPrompt) {
        const clean = String(replyText).trim().toLowerCase();
        if (["1", "2", "accept", "acc", "decline", "tolak"].includes(clean) || clean.startsWith("2 ")) { try { await handleLoveCommands(sock, from, "__REPLY_SETLP__", [], text, msg, m, getUserData(userKey), userKey, updateUserData, isMeOwner); } catch (e) { console.log("setlp reply err:", e.message); } return true; }
        return true;
    }
    if (quotedText.includes("NIKAH -")) { try { await handleLoveCommands(sock, from, "__REPLY_NIKAH__", [], text, msg, m, getUserData(userKey), userKey, updateUserData); } catch (e) { console.log("nikah reply err:", e.message); } return true; }
    if ((isReplyNumber || isReplyAv)) {
        const isCharPrompt = quotedText.includes("Mau yang mana?") && quotedText.includes("Lamar");
        if (isCharPrompt && ["1", "2"].includes(replyText)) { try { await handleCharCommands(sock, from, "__REPLY_CHAR__", [], replyText, msg, m, getUserData(userKey), userKey, updateUserData, readDatabase, quotedText); } catch (e) { console.log("char reply err:", e.message); } return true; }
    }
    return false;
}