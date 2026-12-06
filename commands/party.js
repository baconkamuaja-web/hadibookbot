// commands/party.js - FIX: scaling SAMA kayak solo + HP/Stamina nyambung ke dungeon.js + stamina tampil di .ex / .p start + FIX .ex RESET + FIX SCALING DG 1-50 + FIX DONE STUCK + FIX REPLY + FIX EXP SESUAI DUNGEON + EVENT HOURLY (SAMA KAYAK DUNGEON)
import { ENEMIES, DUNGEONS, ACTIONS, dgOf, applyOverflowDamage } from "./enemy.js";
import { getEquipped, getEquippedArmor, weaponLabel, fmtNum, toBig, fromBig } from "./weapon.js";
import { RACES, CLASSES } from "./dungeon.js";
import { getCurrentEvent } from "./event.js";

const EMO = { "[PARTY]": "👥", "[DUNGEON]": "🌰", "[FIGHT]": "⚔️", "[BOSS]": "⚠️", "[WIN]": "🏁", "[CLEAR]": "🏆", "[X]": "❌", "[!]": "⚠️", "[DONE]": "✅", "[DEAD]": "☠️", "[GIFT]": "🎁", "[HIT]": "🗡️" };
const cantik = (t) => { let s = String(t); for (const k in EMO) s = s.split(k).join(EMO[k]); return s; };
const MAX_PARTY = 4; const MAX_WAVE = 5; const TURN_TIMEOUT = 60 * 1000; const FLOOR_CD = 15 * 1000;
const getMaxFloor = (dg) => { if (dg?.floors) return dg.floors; const id = dg?.id || 1; if (id <= 2) return 5; if (id <= 4) return 6; if (id <= 6) return 7; if (id <= 8) return 8; if (id <= 10) return 9; if (id <= 15) return 10; if (id <= 20) return 11; if (id <= 25) return 12; if (id <= 30) return 13; if (id <= 35) return 14; if (id <= 40) return 15; if (id <= 45) return 16; return 18; };
const randRange = (v) => Array.isArray(v) ? Math.floor(Math.random() * (v[1] - v[0] + 1)) + v[0] : (v || 0);
const chance = (p) => Math.random() < p;
const bar = (cur, max, len = 10) => { const n = Math.max(0, Math.min(len, Math.round((cur / Math.max(1, max)) * len))); return "█".repeat(n) + "░".repeat(len - n); };
const wpick = (pairs) => { const total = pairs.reduce((a, [, w]) => a + w, 0); let r = Math.random() * total; for (const [v, w] of pairs) { if ((r -= w) <= 0) return v; } return pairs[0][0]; };
const makeId = () => Math.random().toString(36).slice(2, 6).toUpperCase();
const getLv = (u) => Math.max(1, Math.min(10000, Number(u.level || 1)));
const addMoney = (u, amt) => { u.money = fromBig(toBig(u.money || 0) + BigInt(amt)); };
export const parties = new Map(); export const userToParty = new Map();
const getRace = (user) => RACES.find(r => r.name === user.race) || null;
const getClass = (user) => CLASSES.find(c => c.name === user.class) || null;
function statsOf(user, wpn, arm) {
  const lv = getLv(user); const ok = !!(wpn && !wpn.broken); const armOk = !!(arm && !arm.broken); const race = getRace(user); const cls = getClass(user);
  const hpMult = (race?.hp || 1) * (cls?.hp || 1); const atkMult = (race?.atk || 1) * (cls?.atk || 1); const defMult = (race?.def || 1) * (cls?.def || 1); const spdMult = (race?.spd || 1) * (cls?.spd || 1); const critBonus = (race?.crit || 0) + (cls?.crit || 0);
  // ===== EVENT: buff/debuff player, sama kayak dungeon =====
  const ev = getCurrentEvent();
  return { maxHp: Math.floor((100 + (lv - 1) * 30 + (armOk ? (arm?.hp ?? 0) : 0)) * hpMult), maxSt: 100 + (lv - 1) * 4, atk: Math.floor(((ok ? (wpn?.atk ?? 5) : 5) + lv * 3) * atkMult * (ev.playerAtkMult || 1)), def: Math.floor((lv * 2 + (ok ? (wpn?.def ?? 0) : 0) + (armOk ? (arm?.def ?? 0) : 0)) * defMult * (ev.playerDefMult || 1)), spd: Math.floor((5 + (ok ? (wpn?.spd ?? 0) : 0) + (armOk ? (arm?.spd ?? 0) : 0)) * spdMult * (ev.playerSpdMult || 1)), crit: Math.min(0.4, 0.05 + Math.max(0, ok ? (wpn?.spd ?? 0) : 0) * 0.004 + critBonus + (ev.playerCritBonus || 0)) };
}
const MAX_EXP = 10n ** 21n;
const getPlayerExpNeeded = (level) => { const lv = BigInt(Math.max(1, Math.min(10000, level || 1))); let need = 100n * (lv ** 3n); if (lv > 200n) { let extra = 100n; const steps = lv - 200n > 200n ? 200n : lv - 200n; for (let i = 0n; i < steps; i++) extra = extra * 112n / 100n; need = need * extra / 100n; } if (need > MAX_EXP) need = MAX_EXP; return need; };
function addPartyExp(user, totalPoints) { if (!totalPoints) return 0n; let lv = getLv(user); let need = getPlayerExpNeeded(lv); let gain = (need * BigInt(Math.max(0, totalPoints))) / 1000n; if (gain <= 0n) gain = 1n; const cap = need * 20n / 100n; if (gain > cap) gain = cap; let exp = toBig(user.exp || 0) + gain; if (exp > MAX_EXP) exp = MAX_EXP; while (lv < 10000 && exp >= getPlayerExpNeeded(lv)) { exp -= getPlayerExpNeeded(lv); lv++; if (lv >= 10000) { exp = getPlayerExpNeeded(10000); break; } } user.level = lv; user.exp = fromBig(exp); return gain; }
const disp = (m) => { const n = String(m?.name || "").trim(); if (n && n !== "+" + m.number && !/^\d+$/.test(n)) return n; return "@" + m.number; };
const tag = (m) => "@" + disp(m).replace(/^@/, "");
const mentionsOf = (p) => p.members.map(x => x.number + "@s.whatsapp.net");
const floorMult = (floorId) => 1 + (Math.max(1, floorId) - 1) * 0.25;
const floorHpMult = (floorId) => 1 + (Math.max(1, floorId) - 1) * 0.30;
const floorExpMult = (floorId) => 1 + (Math.max(1, floorId) - 1) * 0.08;
const dungeonHpMult = (dgId) => Math.pow(1.38, Math.max(0, (dgId || 1) - 1));
const dungeonAtkMult = (dgId) => Math.pow(1.22, Math.max(0, (dgId || 1) - 1));
const dungeonRewardMult = (dgId) => Math.pow(1.38, Math.max(0, (dgId || 1) - 1));
const dungeonExpMult = (dgId) => Math.pow(1.38, Math.max(0, (dgId || 1) - 1));
const mkEnemyParty = (id, boss, floor, memberCount, dgId = 1) => {
  const e = ENEMIES[id]; const hpBase = randRange(e.hp);
  const partyMult = 1 + 0.6 * (memberCount - 1);
  const mult = boss ? floorMult(floor) * dungeonAtkMult(dgId) * 1.5 : floorMult(floor) * dungeonAtkMult(dgId);
  const hpMult = boss ? floorHpMult(floor) * dungeonHpMult(dgId) * 1.8 : floorHpMult(floor) * dungeonHpMult(dgId);
  // ===== EVENT: musuh kena buff, sama kayak dungeon =====
  const ev = getCurrentEvent();
  const hp = Math.floor(hpBase * hpMult * partyMult * (ev.enemyHpMult || 1));
  return { id, name: e.name, emoji: e.emoji, hp, max: hp, atk: Math.floor(e.atk * mult * (1 + 0.15 * (memberCount - 1)) * (ev.enemyAtkMult || 1)), def: Math.floor(e.def * mult), spd: e.spd, boss: !!boss };
};
const syncMemberBack = (mm, updateUserData) => {
  try {
    const u = mm.userRef; if (!u) return;
    if (!u.dungeon) u.dungeon = {};
    u.dungeon.hp = Math.max(0, mm.hp);
    u.dungeon.stamina = Math.max(0, Math.min(mm.maxSt || 100, mm.stamina));
    if (updateUserData) updateUserData(mm.number, { dungeon: u.dungeon });
  } catch {}
};
const syncAllBack = (p, updateUserData) => { for (const mm of p.members) syncMemberBack(mm, updateUserData); };
const waveLabel = (p) => { if (p.bossSpawned || p.boss) return "Floor " + p.maxFloor + "/" + p.maxFloor + " | BOSS!"; return "Floor " + p.floor + "/" + p.maxFloor + " | Wave " + p.wave + "/" + MAX_WAVE + " | " + p.dungeonName; };
const getCurrentTurn = (p) => { for (let k = 0; k < p.members.length; k++) { const idx = (p.turnIndex + k) % p.members.length; const m = p.members[idx]; if (m.hp > 0 && !p.attackedThisWave.has(m.number)) return { member: m, index: idx }; } return null; };
const advanceTurn = (p) => { const cur = getCurrentTurn(p); if (cur) p.turnIndex = cur.index; p.turnStartAt = Date.now(); };
const partyStatusText = (p) => {
  const now = Date.now(); const cdLeft = p.lastExploreAt > 0 && !p.enemies.length ? Math.ceil((FLOOR_CD - (now - p.lastExploreAt)) / 1000) : 0; const cur = getCurrentTurn(p);
  const foes = p.enemies.length ? p.enemies.map((e, i) => "[" + (i + 1) + "] " + e.emoji + " *" + e.name + "* " + (e.hp > 0 ? "HP " + e.hp + "/" + e.max + "\n     " + bar(e.hp, e.max) : "[ROBOH]")) : ["(Belum ada musuh, ketik *.ex* buat jelajah)"];
  const members = p.members.map((m, i) => { const isTurn = cur && cur.member.number === m.number; const crown = m.number === p.leader ? " 👑" : ""; return (i + 1) + ". " + tag(m) + crown + " - HP " + m.hp + "/" + m.maxHp + " | ST " + m.stamina + "/" + m.maxSt + " | Dmg " + fmtNum(m.totalDamage) + (m.hp <= 0 ? " [DEAD]" : "") + (p.attackedThisWave.has(m.number) ? " DONE" : "") + (isTurn ? " ⬅️ GILIRAN" : ""); }).join("\n");
  const acts = ACTIONS.map((a, i) => "[" + (i + 1) + "] " + a.name + " (" + a.cost + " stamina)").join("\n");
  const ev = getCurrentEvent();
  let head = "[PARTY] *Party #" + p.id + " - " + waveLabel(p) + "*\n🎪 EVENT: " + ev.name + " | " + ev.desc + "\n";
  if (cdLeft > 0) head += "⏳ *CD .ex: " + cdLeft + " detik lagi...*\n"; else if (cur && p.enemies.length) head += "🎯 *Giliran: " + tag(cur.member) + "* (60 detik)\n"; else if (!p.enemies.length) head += "🔍 *Ketik .ex buat cari musuh!*\n";
  return head + "\n" + foes.join("\n") + "\n\n*Anggota:*\n" + members + "\n\n*Aksi:*\n" + acts + "\n\nReply: *1 3* atau *.da 1 3* / *.ex* jelajah";
};
const spawnWave = (p) => {
  if (p.enemies.length) return;
  const dg = dgOf(p.dungeonId);
  if (p.bossSpawned) { p.enemies = [mkEnemyParty(dg.boss, true, p.maxFloor, p.members.length, p.dungeonId)]; p.boss = true; return; }
  const count = [1, 2, 2, 3][Math.floor(Math.random() * 4)] || 2;
  p.enemies = Array.from({ length: count }, () => mkEnemyParty(wpick(dg.pool), false, p.floor, p.members.length, p.dungeonId)); p.boss = false;
};
const checkTurnTimeout = (p) => { if (!p.started || !p.enemies.length) return null; const cur = getCurrentTurn(p); if (!cur) return null; if (Date.now() - (p.turnStartAt || p.waveStartAt) < TURN_TIMEOUT) return null; p.attackedThisWave.add(cur.member.number); p.timeoutSkipped.push(cur.member.number); const skipped = cur.member; advanceTurn(p); return skipped; };
export function isPartyCommand(command, args = []) { const c = String(command || "").toLowerCase(); if (["party", "p", "pjoin", "pleave"].includes(c)) return true; if (c === "d" && ["party", "p"].includes(String(args[0] || "").toLowerCase())) return true; if (c === "da") return true; if (c === "ex" || c === "explore") return true; return false; }
export function getPartyOf(number) { const pid = userToParty.get(String(number)); if (!pid) return null; return parties.get(pid) || null; }
export function getPartyById(id) { if (!id) return null; return parties.get(String(id).toUpperCase().replace("#", "")) || null; }
const makeMember = (num, name, user) => {
  const wpnTmp = (() => { try { return getEquipped(user); } catch { return null; } })(); const armTmp = (() => { try { return getEquippedArmor(user); } catch { return null; } })(); const stTmp = statsOf(user, wpnTmp, armTmp);
  const d = user.dungeon || {};
  let hp = typeof d.hp === "number" ? d.hp : stTmp.maxHp;
  let stamina = typeof d.stamina === "number" ? d.stamina : stTmp.maxSt;
  hp = Math.max(0, Math.min(hp, stTmp.maxHp)); stamina = Math.max(0, Math.min(stamina, stTmp.maxSt));
  return { number: num, name, hp, maxHp: stTmp.maxHp, stamina, maxSt: stTmp.maxSt, totalDamage: 0, userRef: user };
};
export async function handlePartyCommands(sock, from, command, args, m, user, senderNumber, updateUserData, readDatabase) {
  const send = (text, mentions = []) => sock.sendMessage(from, { text: cantik(text), mentions }, { quoted: m });
  const num = String(senderNumber).replace(/\D/g, ""); const name = m.pushName || ("+" + num); const cmd = String(command || "").toLowerCase(); const a = Array.isArray(args) ? args : [];
  if (cmd === "ex" || cmd === "explore") {
    const p = getPartyOf(num); if (!p) return send("[X] Kamu gak di party mana-mana. Bikin dulu: *.d party 1*");
    if (!p.started) return send("[X] Party belum mulai. Leader ketik *.party start*");
    if (p.enemies.length) return send("[X] Musuh masih ada! Habisin dulu pake *.da*\n\n" + partyStatusText(p), mentionsOf(p));
    const now = Date.now(); const sisa = FLOOR_CD - (now - (p.lastExploreAt || 0)); if (sisa > 0) return send("Tunggu " + Math.ceil(sisa / 1000) + " detik lagi istirahat", mentionsOf(p));
    p.lastExploreAt = now; p.waveStartAt = now; p.turnStartAt = now; spawnWave(p);
    const stTxt = p.members.map(x => tag(x) + " ST " + x.stamina + "/" + x.maxSt).join("\n");
    if (p.bossSpawned) return send("[BOSS] *Semua wave + floor beres!*\n\n*Stamina Party:*\n" + stTxt + "\n\n" + partyStatusText(p), mentionsOf(p));
    return send("[FIGHT] *MUSUH MUNCUL - " + p.dungeonName + "*\n\n*Stamina Party:*\n" + stTxt + "\n\n" + partyStatusText(p), mentionsOf(p));
  }
  const isCreateD = cmd === "d" && ["party", "p"].includes(String(a[0] || "").toLowerCase());
  const isCreateP = cmd === "p" && /^\d+$/.test(String(a[0] || ""));
  const isCreateParty = (cmd === "party" && ["create", "buat", "make"].includes(String(a[0] || "").toLowerCase()));
  if (isCreateD || isCreateP || isCreateParty) {
    const dgId = parseInt(isCreateP ? a[0] : a[1]); const dg = dgOf(dgId); if (!dg) return send("[X] Dungeon gak ada. Contoh: *.d party 1*");
    if (userToParty.has(num)) return send("[X] Kamu udah di party #" + userToParty.get(num) + ".");
    const dCheck = user.dungeon || {}; if ((dCheck.hp ?? 100) <= 0) return send("[DEAD] *KAMU MATI!* HP 0. Makan dulu: *.makan*");
    const id = makeId(); const firstMember = makeMember(num, name, user);
    const party = { id, dungeonId: dgId, dungeonName: dg.name, leader: num, members: [firstMember], floor: 1, wave: 1, maxFloor: getMaxFloor(dg), bossSpawned: false, boss: false, enemies: [], started: false, attackedThisWave: new Set(), timeoutSkipped: [], waveStartAt: Date.now(), turnStartAt: Date.now(), turnIndex: 0, floorCooldownUntil: 0, lastExploreAt: 0, createdAt: Date.now(), chatId: from, updateUserData };
    parties.set(id, party); userToParty.set(num, id);
    return send("[PARTY] *Party #" + id + " DIBUAT!*\nDungeon: *" + dg.name + "* (" + party.maxFloor + " Floor x " + MAX_WAVE + " Wave)\nLeader: " + tag(party.members[0]) + " 👑\nSlot: 1/" + MAX_PARTY + "\nHP: " + firstMember.hp + "/" + firstMember.maxHp + " | ST: " + firstMember.stamina + "/" + firstMember.maxSt + "\n\nTemen join: *.party join " + id + "*\nLeader ketik *.party start*", [num + "@s.whatsapp.net"]);
  }
  if (cmd === "party" || cmd === "p") {
    const sub = String(a[0] || "info").toLowerCase();
    if (sub === "join") {
      const pid = String(a[1] || "").toUpperCase().replace("#", ""); if (!pid) return send("[X] Contoh: *.party join A1B2*");
      const p = parties.get(pid); if (!p) return send("[X] Party #" + pid + " gak ada / udah bubar.");
      if (p.started) return send("[X] Party udah mulai.");
      if (p.members.length >= MAX_PARTY) return send("[X] Party penuh (4/4).");
      if (userToParty.has(num)) return send("[X] Kamu udah di party #" + userToParty.get(num) + ".");
      const dCheck = user.dungeon || {}; if ((dCheck.hp ?? 100) <= 0) return send("[DEAD] *KAMU MATI!* HP 0. Makan dulu: *.makan*");
      const mm = makeMember(num, name, user); p.members.push(mm); userToParty.set(num, pid);
      return send("[PARTY] *" + tag({ number: num, name }) + " JOIN!*\nParty #" + pid + " - " + p.dungeonName + "\nSlot: " + p.members.length + "/" + MAX_PARTY + "\nHP: " + mm.hp + "/" + mm.maxHp + " | ST: " + mm.stamina + "/" + mm.maxSt + "\n\nLeader ketik *.party start*!", mentionsOf(p));
    }
    if (sub === "start") {
      const p = getPartyOf(num); if (!p) return send("[X] Kamu gak di party mana-mana.");
      if (p.leader !== num) return send("[X] Cuma leader yang bisa start.");
      if (p.started) return send("[X] Party udah mulai.");
      if (p.members.length < 2) return send("[X] Party butuh minimal 2 orang.");
      p.started = true; p.waveStartAt = Date.now(); p.turnStartAt = Date.now(); p.turnIndex = 0; p.attackedThisWave.clear(); p.lastExploreAt = 0; spawnWave(p);
      const stTxt2 = p.members.map(x => tag(x) + " HP " + x.hp + "/" + x.maxHp + " | ST " + x.stamina + "/" + x.maxSt).join("\n");
      return send("[PARTY] *PARTY #" + p.id + " MULAI!*\n" + waveLabel(p) + "\n\nUrutan: " + p.members.map(x => tag(x)).join(" ➡️ ") + "\n\n*Stamina Awal:*\n" + stTxt2 + "\n\n" + partyStatusText(p), mentionsOf(p));
    }
    if (sub === "leave" || sub === "exit" || sub === "kabur") {
      const p = getPartyOf(num); if (!p) return send("[X] Kamu gak di party mana-mana.");
      const leaver = p.members.find(x => x.number === num); if (leaver) syncMemberBack(leaver, updateUserData);
      p.members = p.members.filter(x => x.number !== num); userToParty.delete(num); p.attackedThisWave.delete(num);
      if (!p.members.length) { parties.delete(p.id); return send("[PARTY] Party #" + p.id + " bubar."); }
      if (p.leader === num) { p.leader = p.members[0].number; p.turnIndex = 0; } if (p.turnIndex >= p.members.length) p.turnIndex = 0;
      if (p.started && !p.members.some(x => x.hp > 0)) { syncAllBack(p, updateUserData); parties.delete(p.id); return send("[PARTY] Semua anggota mati, party bubar. HP/Stamina udah di-sync ke solo."); }
      return send("[PARTY] " + tag(leaver || { number: num }) + " keluar. HP/Stamina disimpen: HP " + (leaver?.hp ?? 0) + " | ST " + (leaver?.stamina ?? 0) + "\nParty #" + p.id + " sisa " + p.members.length + " orang.", [num + "@s.whatsapp.net"]);
    }
    if (sub === "list" || sub === "info" || sub === "status") { const p = getPartyOf(num); if (!p) return send("[PARTY] Kamu gak di party mana-mana."); return send("[PARTY] *Party #" + p.id + " - " + p.dungeonName + "*\nLeader: " + tag(p.members.find(x => x.number === p.leader) || { number: p.leader }) + " 👑\nSlot: " + p.members.length + "/" + MAX_PARTY + "\nStatus: " + (p.started ? waveLabel(p) : "Belum mulai") + "\n\n" + p.members.map((x, i) => (i + 1) + ". " + tag(x) + " - HP " + x.hp + "/" + x.maxHp + " | ST " + x.stamina + "/" + x.maxSt + " | Dmg " + fmtNum(x.totalDamage)).join("\n"), mentionsOf(p)); }
    return send("[PARTY] *PARTY DUNGEON*\n\n*.d party <no>* - bikin party\n*.party join <ID>* - join\n*.party start* - mulai\n*.party list* - liat party\n*.party leave* - keluar (HP/ST disimpen)\n*.ex* - jelajah\n*.da <musuh> <aksi>* - nyerang");
  }
  if (cmd === "da") { const p = getPartyOf(num); if (!p) return false; if (!p.started) return send("[X] Party belum mulai."); return handlePartyAttack(sock, from, p, num, user, a, m, updateUserData); }
  return false;
}
export async function handlePartyAttack(sock, from, party, attackerNum, user, args, m, updateUserData) {
  const p = party; const send = (text, mentions = []) => sock.sendMessage(from, { text: cantik(text), mentions }, { quoted: m }); const mentions = mentionsOf(p);
  const me = p.members.find(x => x.number === attackerNum); if (!me) return send("[X] Kamu gak di party ini.");
  if (me.hp <= 0) return send("[DEAD] Kamu udah mati di party ini, tunggu temen lu kelarin wave.");
  if (!p.enemies.length) return send("Gak ada musuh! Ketik *.ex* dulu.\n\n" + partyStatusText(p), mentions);
  const skipped = checkTurnTimeout(p); let timeoutMsg = ""; if (skipped) timeoutMsg = "⏰ " + tag(skipped) + " AFK 60 detik, giliran di-skip!\n\n";
  const cur = getCurrentTurn(p); if (!cur) { p.attackedThisWave.clear(); p.turnIndex = 0; advanceTurn(p); return send(timeoutMsg + "🔄 Semua udah nyerang, giliran balik ke leader!\n\n" + partyStatusText(p), mentions); }
  if (cur.member.number !== attackerNum) return send("[X] *Bukan giliran lu!*\nSekarang giliran: " + tag(cur.member) + "\n\n" + partyStatusText(p), mentions);
  const targetNo = parseInt(args[0]) || 1; const act = ACTIONS[Math.min(Math.max(parseInt(args[1]) || 1, 1), ACTIONS.length) - 1]; const log = [];
  const wpn = (() => { try { return getEquipped(user); } catch { return null; } })(); const arm = (() => { try { return getEquippedArmor(user); } catch { return null; } })(); const st = statsOf(user, wpn, arm); const atk = st.atk; const def = st.def;
  if (me.stamina < act.cost) return send("[X] Stamina habis (" + me.stamina + "/" + me.maxSt + "). Tunggu wave berikutnya (stamina +20).");
  me.stamina -= act.cost; p.attackedThisWave.add(attackerNum); log.push("[FIGHT] *" + tag(me) + " nyerang!*");
  let tgt = p.enemies[targetNo - 1]; if (!tgt || tgt.hp <= 0) tgt = p.enemies.find(e => e.hp > 0); let totalDmgDealt = 0; const killed = [];
  if (tgt) { if (act.miss && chance(act.miss)) { log.push("MELESET!"); } else { for (let h = 0; h < act.hits; h++) { let curTarget = tgt.hp > 0 ? tgt : p.enemies.find(e => e.hp > 0); if (!curTarget) break; const crit = chance(st.crit + (act.critBonus || 0)); const dmgAwal = Math.max(1, Math.round(atk * (act.mult / act.hits) * (0.9 + Math.random() * 0.2) * (crit ? 1.7 : 1) - curTarget.def * 0.5)); const startIdx = p.enemies.indexOf(curTarget); const hasil = applyOverflowDamage(p.enemies, startIdx, dmgAwal); log.push("[PLAYER] " + act.name + " -> [" + (startIdx + 1) + "] " + curTarget.name + ": *" + dmgAwal + "*" + (crit ? " CRIT" : "")); for (const line of hasil.lines) log.push(line); for (const idx of hasil.killed) { const dead = p.enemies[idx]; if (dead && !killed.includes(dead)) killed.push(dead); } totalDmgDealt += dmgAwal; tgt = p.enemies.find(e => e.hp > 0) || null; if (!tgt) break; } } }
  me.totalDamage += totalDmgDealt;
  if (p.enemies.some(e => e.hp > 0)) { for (const e of p.enemies.filter(x => x.hp > 0)) { const targetMember = (me.hp > 0 ? me : p.members.find(x => x.hp > 0)); if (!targetMember) break; const dodge = Math.min(0.3, Math.max(0, (st.spd - e.spd) * 0.01)); if (chance(dodge)) { log.push(tag(targetMember) + " menghindari serangan " + e.name + "!"); continue; } const special = e.boss && Math.random() < 0.3; let dmg = Math.max(1, Math.round(e.atk * (special ? 1.8 : 1) * (0.85 + Math.random() * 0.3) - def * 0.6)); if (act.guard) dmg = Math.floor(dmg * 0.5); targetMember.hp = Math.max(0, targetMember.hp - dmg); log.push((special ? "[BOSS SKILL] " : "[HIT] ") + e.name + " -> " + tag(targetMember) + ": *" + dmg + "*" + (targetMember.hp <= 0 ? " [DEAD]" : "")); } }
  if (!p.members.some(x => x.hp > 0)) { syncAllBack(p, updateUserData); for (const mm of p.members) userToParty.delete(mm.number); parties.delete(p.id); return send(log.join("\n") + "\n\n[DEAD] *PARTY WIPE!* Semua anggota mati.\nHP kalian sekarang 0 di solo, makan dulu: *.makan*\nParty #" + p.id + " bubar.", mentions); }
  let reward = ""; if (killed.length) { let gold = 0, expPoints = 0; const dg = dgOf(p.dungeonId); const ev = getCurrentEvent(); for (const k of killed) { const e = ENEMIES[k.id]; gold += Math.floor(randRange(e.gold) * floorMult(p.floor) * dungeonRewardMult(p.dungeonId) * (k.boss ? 1.5 : 1) * (ev.goldMult || 1)); expPoints += Math.floor(randRange(e.exp) * floorExpMult(p.floor) * dungeonExpMult(p.dungeonId) * (k.boss ? 1.5 : 1) * (ev.expMult || 1)); } if (gold > 0) { addMoney(user, gold); } const gain = addPartyExp(user, expPoints); if (updateUserData) updateUserData(attackerNum, { money: user.money, level: user.level, exp: user.exp }); reward = "\n+ " + fmtNum(gold) + " money  + " + fmtNum(gain) + " EXP (DG " + p.dungeonId + " x" + dungeonExpMult(p.dungeonId).toFixed(1) + " | EVENT " + ev.name + " " + ev.expMult + "x)"; }
  if (!p.enemies.some(e => e.hp > 0)) {
    const wasBoss = p.boss; const dg = dgOf(p.dungeonId); const waveMoney = Math.floor((dg.clearGold * 0.05) * (1 + p.floor * 0.2) * dungeonRewardMult(p.dungeonId) / 10);
    for (const mm of p.members) if (p.attackedThisWave.has(mm.number) && mm.hp > 0) mm._pendingMoney = (mm._pendingMoney || 0) + waveMoney;
    if (wasBoss) {
      const totalDmg = p.members.reduce((a, x) => a + x.totalDamage, 0) || 1; const totalReward = Math.floor(dg.clearGold * dungeonRewardMult(p.dungeonId)); const halfRata = totalReward * 0.5 / p.members.length; const halfDmg = totalReward * 0.5; let mvp = p.members[0]; for (const mm of p.members) if (mm.totalDamage > mvp.totalDamage) mvp = mm;
      let result = log.join("\n") + reward + "\n\n[CLEAR] *DUNGEON CLEAR - " + p.dungeonName + "!*\nParty #" + p.id + " - " + waveLabel(p) + "\n\n*Hadiah (50% rata + 50% damage):*\n";
      for (const mm of p.members) { let dapat = halfRata + (halfDmg * mm.totalDamage / totalDmg); let extra = ""; if (mm.number === mvp.number) { dapat *= 1.1; extra = " MVP +10%"; } mm._pendingMoney = (mm._pendingMoney || 0) + Math.floor(dapat) + waveMoney; result += tag(mm) + ": +" + fmtNum(Math.floor(dapat) + waveMoney) + " money | Dmg " + fmtNum(mm.totalDamage) + extra + " | HP sisa " + mm.hp + "/" + mm.maxHp + "\n"; try { const u = mm.userRef; if (u) { addMoney(u, Math.floor(dapat) + waveMoney); if (u.dungeon) { if (!u.dungeon.cleared) u.dungeon.cleared = []; if (!u.dungeon.cleared.includes(p.dungeonId)) u.dungeon.cleared.push(p.dungeonId); if (u.dungeon.unlocked < p.dungeonId + 1 && p.dungeonId < DUNGEONS.length) u.dungeon.unlocked = p.dungeonId + 1; } if (updateUserData) updateUserData(mm.number, { money: u.money, dungeon: u.dungeon }); } } catch {} }
      result += "\nMVP: " + tag(mvp) + "!";
      syncAllBack(p, updateUserData); for (const mm of p.members) userToParty.delete(mm.number); parties.delete(p.id); return send(result, mentions);
    }
    p.wave++; p.attackedThisWave.clear(); p.timeoutSkipped = []; p.turnIndex = 0; p.waveStartAt = Date.now(); p.turnStartAt = Date.now();
    for (const mm of p.members) if (mm.hp > 0) mm.stamina = Math.min(mm.maxSt, mm.stamina + 20);
    p.enemies = []; p.lastExploreAt = Date.now();
    if (p.wave > MAX_WAVE) { p.wave = 1; p.floor++; if (p.floor > p.maxFloor) { p.floor = p.maxFloor; p.bossSpawned = true; p.boss = true; return send(log.join("\n") + reward + "\n\n[CLEAR] *SEMUA WAVE + FLOOR BERES!*\n+" + fmtNum(waveMoney) + " money per orang\n⏳ *CD 15 detik!* Ketik *.ex* buat masuk ruang boss...", mentions); } return send(log.join("\n") + reward + "\n\n[WIN] *Floor " + (p.floor - 1) + " CLEAR!*\n+" + fmtNum(waveMoney) + " money per orang\n⏳ *CD 15 detik!*\nNaik ke *" + waveLabel(p) + "*\nKetik *.ex*!", mentions); }
    return send(log.join("\n") + reward + "\n\n[WIN] *Wave CLEAR!*\n+" + fmtNum(waveMoney) + " money per orang\n⏳ *CD 15 detik!*\nLanjut *" + waveLabel(p) + "*\nKetik *.ex*!", mentions);
  }
  if (!getCurrentTurn(p)) {
    p.attackedThisWave.clear();
    p.timeoutSkipped = [];
    p.turnIndex = 0;
    p.turnStartAt = Date.now();
    advanceTurn(p);
    return send(timeoutMsg + log.join("\n") + reward + "\n\n🔄 *Ronde baru! Semua bisa nyerang lagi!*\n\n" + partyStatusText(p), mentions);
  }
  p.turnIndex = (p.turnIndex + 1) % p.members.length; advanceTurn(p); return send(timeoutMsg + log.join("\n") + reward + "\n\n" + partyStatusText(p), mentions);
}
export async function handlePartyReply(sock, from, m, quotedText, replyText) {
  const q = String(quotedText || ""); const r = String(replyText || "").trim().toLowerCase();
  if (r === "join" && q.includes("Party #")) { const match = q.match(/Party #([A-Z0-9]{4})/); if (!match) return false; return { isPartyJoin: true, partyId: match[1] }; }
  if (/^\d+\s+\d+$/.test(r) && q.includes("Party #")) { const match = q.match(/Party #([A-Z0-9]{4})/); if (!match) return false; const p = parties.get(match[1]); if (!p) return false; return { isPartyAttack: true, partyId: match[1], args: r.split(/\s+/) }; }
  return false;
}