// commands/dungeon.js - WAVE + FLOOR + BOSS + CRAFT + RACE/CLASS GACHA + CRAFT SCROLL BULK + FIX REPLY + FIX EXP SESUAI DUNGEON + EVENT HOURLY (SAMA KAYAK PARTY) + LIST RACE DI .craft scroll
import { ensureProfile, getEquipped, getEquippedWeapons, getEquippedArmor, weaponLabel, armorLabel, fmtNum, toBig, fromBig, WEAPONS, ARMORS, MATERIAL_PRICE } from "./weapon.js";
import { getHealByName, getStaminaByName } from "./shop.js";
import { ENEMIES, DUNGEONS, ACTIONS, MATERIAL_VALUE, dgOf, applyOverflowDamage } from "./enemy.js";
import { getCurrentEvent, getEventTimeLeft } from "./event.js";

const EMO = {
  "[LOCK]": "\uD83D\uDD12","[DUNGEON]": "\uD83C\uDF30","[PLAYER]": "\uD83D\uDC64","[WEAPON]": "\u2694\uFE0F","[ARMOR]": "\uD83D\uDEE1\uFE0F","[FIGHT]": "\u2694\uFE0F","[BOSS]": "\u26A0\uFE0F","[PAUSED]": "\u23F8\uFE0F","[GIFT]": "\uD83C\uDF81","[TRAP]": "\uD83E\uDEA4","[BOX]": "\uD83D\uDCE6","[FOOD]": "\uD83C\uDF7D\uFE0F","[DEAD]": "\u2620\uFE0F","[CLEAR]": "\uD83C\uDFC6","[WIN]": "\uD83C\uDFC1","[QUEST]": "\uD83C\uDFAF","[MAP]": "\uD83D\uDDFA\uFE0F","[TELEPORT]": "\u2726","[BROKEN]": "\uD83D\uDC94","[UNLOCK]": "\uD83D\uDD13","[LEVEL UP]": "\uD83C\uDF89","[BOSS SKILL]": "\uD83D\uDCA2","[HIT]": "\uD83D\uDDE1\uFE0F","[X]": "\u274C","[!]": "\u26A0\uFE0F","[DONE]": "\u2705","[OPEN]": "\uD83D\uDD13","[ROBOH]": "\uD83D\uDC80"
};
const cantik = (t) => { let s = String(t); for (const k in EMO) s = s.split(k).join(EMO[k]); return s; };

const EXPLORE_COST = 6;
const MAX_MAT_PER_STACK = 99;
const MAX_MAT_SLOTS = 15;
const DCR_TO_MONEY = 10000n;
const MAX_WAVE_PER_FLOOR = 5;
const getMaxFloor = (dg) => {
  if (dg?.floors) return dg.floors;
  const id = dg?.id || 1;
  if (id <= 2) return 5; if (id <= 4) return 6; if (id <= 6) return 7; if (id <= 8) return 8; if (id <= 10) return 9;
  if (id <= 15) return 10; if (id <= 20) return 11; if (id <= 25) return 12; if (id <= 30) return 13;
  if (id <= 35) return 14; if (id <= 40) return 15; if (id <= 45) return 16; return 18;
};
const waveLabel = (cur) => {
  if (!cur) return "";
  if (cur.bossSpawned || cur.boss) return "Floor " + (cur.maxFloor || 5) + "/" + (cur.maxFloor || 5) + " | BOSS!";
  return "Floor " + (cur.floor || 1) + "/" + (cur.maxFloor || 5) + " | Wave " + (cur.wave || 1) + "/" + (cur.maxWave || 5);
};

export function isInDungeon(user) { return !!(user?.dungeon?.current); }
export const DUNGEON_ALLOWED = new Set(["d", "dungeon", "dg", "de", "da", "makan", "eat", "craft", "use","status", "info", "stats", "help", "menu", "ping", "wp", "armor", "inv"]);
export function dungeonLockMessage() {
    return cantik("[LOCK] *KAMU LAGI DI DALAM DUNGEON!*\n\nGak bisa pake command lain dulu.\nYang boleh:\n- *.de* - jelajah\n- *.da <musuh> <aksi>* - serang\n- *.d status* - liat HP / stamina\n- *.makan <nama>* - makan\n- *.craft* - craft\n- *.use race scroll* / *.use class scroll* - gacha reborn\n- *.d exit* - keluar (progres disimpen)\n\nKeluar dulu kalo mau ke toko / ganti senjata.");
}
const baseMatName = (k) => String(k || "").replace(/\s*#\d+$/, "");
const matPrice = (k) => MATERIAL_VALUE[baseMatName(k)] || MATERIAL_VALUE[k] || 1;
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const chance = (p) => Math.random() < p;
const bar = (cur, max, len = 10) => { const n = Math.max(0, Math.min(len, Math.round((cur / Math.max(1, max)) * len))); return "\u2588".repeat(n) + "\u2591".repeat(len - n); };
const wpick = (pairs) => { const total = pairs.reduce((a, [, w]) => a + w, 0); let r = Math.random() * total; for (const [v, w] of pairs) { if ((r -= w) <= 0) return v; } return pairs[0][0]; };
const randRange = (v) => Array.isArray(v) ? rnd(v[0], v[1]) : (v || 0);
const floorMult = (floorId) => 1 + (Math.max(1, floorId) - 1) * 0.35;
const floorHpMult = (floorId) => 1 + (Math.max(1, floorId) - 1) * 0.45;
const floorExpMult = (floorId) => 1 + (Math.max(1, floorId) - 1) * 0.08;
const dungeonExpMult = (dgId) => Math.pow(1.38, Math.max(0, (dgId || 1) - 1));
const dungeonRewardMult = (dgId) => Math.pow(1.38, Math.max(0, (dgId || 1) - 1));

const weaponsText = (wpn) => {
    try {
        if (!wpn) return "Tangan kosong";
        const list = wpn.weapons || wpn.insts?.map(inst => ({ inst })) || [{ inst: wpn.inst }];
        return list.map((s, i) => {
            const inst = s.inst; if (!inst) return "Senjata rusak";
            const hand = s.label ? " (" + s.label + ")" : "";
            const broken = inst.dur <= 0 ? " [BROKEN]" : "";
            return weaponLabel(inst) + hand + broken;
        }).join(" + ");
    } catch { return "Tangan kosong"; }
};
const weaponsDurText = (wpn) => {
    try { if (!wpn) return ""; const list = wpn.weapons || []; if (!list.length) return ""; return list.map(s => s.label + ": DUR " + s.inst.dur).join(" | "); } catch { return ""; }
};

export const RACES = [
  { id: 1, name: "Human", desc: "Seimbang", hp: 1.10, atk: 1.05, def: 1.0, spd: 1.0, crit: 0, weight: 40, rarity: "Common" },
  { id: 2, name: "Elf", desc: "Cepet + crit", hp: 1.0, atk: 1.05, def: 0.95, spd: 1.20, crit: 0.05, weight: 25, rarity: "Rare" },
  { id: 3, name: "Rabbit", desc: "HP + DEF", hp: 1.20, atk: 1.0, def: 1.10, spd: 1.05, crit: 0, weight: 15, rarity: "Epic" },
  { id: 4, name: "Demon", desc: "ATK gede, DEF tipis", hp: 1.0, atk: 1.25, def: 0.90, spd: 1.05, crit: 0.03, weight: 12, rarity: "Epic" },
  { id: 5, name: "Dragon", desc: "Tebal", hp: 1.30, atk: 1.10, def: 1.15, spd: 0.95, crit: 0, weight: 8, rarity: "Legendary" },
  { id: 6, name: "Cyborg", desc: "ATK, CRIT plus", hp: 1.35, atk: 1.45, def: 0.90, spd: 1.05, crit: 0.13, weight: 7, rarity: "Legendary" },
  { id: 7, name: "Servant", desc: "ATK gede, DEF plus", hp: 1.67, atk: 1.55, def: 1.90, spd: 1.05, crit: 0.03, weight: 5, rarity: "Legendary" },
  { id: 8, name: "Ghoul", desc: "ATK Boost + HP", hp: 2.0, atk: 2.25, def: 1.0, spd: 1.05, crit: 0.103, weight: 3, rarity: "Mythical" },
  { id: 9, name: "Angel", desc: "ATK Plus, DEF Plus", hp: 1.0, atk: 3.25, def: 2.90, spd: 1.05, crit: 0.03, weight: 2, rarity: "Mythical" },
  { id: 10, name: "nothing to do", desc: "???", hp: 3.0, atk: 4.25, def: 4.90, spd: 4.05, crit: 3.03, weight: 0.3, rarity: "Secret" },
];
export const CLASSES = [
  { id: 1, name: "Warrior", desc: "ATK + DEF", hp: 1.0, atk: 1.20, def: 1.15, spd: 1.0, crit: 0, weight: 40, rarity: "Common" },
  { id: 2, name: "Archer", desc: "SPD + ATK", hp: 1.0, atk: 1.15, def: 1.0, spd: 1.20, crit: 0.05, weight: 25, rarity: "Rare" },
  { id: 3, name: "Mage", desc: "ATK gede, HP tipis", hp: 0.90, atk: 1.30, def: 0.95, spd: 1.05, crit: 0.05, weight: 15, rarity: "Epic" },
  { id: 4, name: "Assassin", desc: "Cepet + crit", hp: 0.95, atk: 1.10, def: 0.95, spd: 1.25, crit: 0.15, weight: 12, rarity: "Epic" },
  { id: 5, name: "Tank", desc: "Tebal banget", hp: 1.40, atk: 0.95, def: 1.25, spd: 0.90, crit: 0, weight: 8, rarity: "Legendary" },
  { id: 6, name: "City level", desc: "Tingkat Kota", hp: 1.95, atk: 1.50, def: 1.95, spd: 2.25, crit: 1.15, weight: 7, rarity: "Legendary" },
  { id: 7, name: "Island level", desc: "Tingkat Pulau/Negara", hp: 2.95, atk: 3.10, def: 3.95, spd: 4.25, crit: 2.15, weight: 5, rarity: "Legendary+" },
  { id: 8, name: "Planet level", desc: "Tingkat Planet", hp: 5.95, atk: 6.10, def: 6.95, spd: 5.25, crit: 4.15, weight: 2.3, rarity: "Mythical" },
  { id: 9, name: "Galaxy level", desc: "Tingkat Galaksi", hp: 7.95, atk: 7.10, def: 8.95, spd: 9.25, crit: 7.15, weight: 0.33, rarity: "Secret" },
  { id: 10, name: "Universe", desc: "Tak Lazim", hp: 10.95, atk: 13.60, def: 14.95, spd: 15.25, crit: 10.15, weight: 0.07, rarity: "not including scarcity" },
];
// ===== BARU: helper list race / class buat .craft scroll =====
const fmtMult = (v) => (v >= 1 ? "x" + v.toFixed(2).replace(/\.?0+$/, "") : "x" + v.toFixed(2));
const raceListText = () => {
  const total = RACES.reduce((a, x) => a + (x.weight || 1), 0);
  return "🧬 *LIST RACE (Gacha Race Scroll)*\n" + RACES.map((r, i) => {
    const pct = ((r.weight / total) * 100).toFixed(2);
    return `${i + 1}. *${r.name}* [${r.rarity}] - ${pct}%\n   ${r.desc} | HP ${fmtMult(r.hp)} | ATK ${fmtMult(r.atk)} | DEF ${fmtMult(r.def)} | SPD ${fmtMult(r.spd)} | CRIT +${(r.crit * 100).toFixed(1)}%`;
  }).join("\n");
};
const classListText = () => {
  const total = CLASSES.reduce((a, x) => a + (x.weight || 1), 0);
  return "⚔️ *LIST CLASS (Gacha Class Scroll)*\n" + CLASSES.map((c, i) => {
    const pct = ((c.weight / total) * 100).toFixed(2);
    return `${i + 1}. *${c.name}* [${c.rarity}] - ${pct}%\n   ${c.desc} | HP ${fmtMult(c.hp)} | ATK ${fmtMult(c.atk)} | DEF ${fmtMult(c.def)} | SPD ${fmtMult(c.spd)} | CRIT +${(c.crit * 100).toFixed(1)}%`;
  }).join("\n");
};
const rollGacha = (list) => { const total = list.reduce((a, x) => a + (x.weight || 1), 0); let r = Math.random() * total; for (const x of list) { r -= (x.weight || 1); if (r <= 0) return x; } return list[0]; };
const getRace = (user) => RACES.find(r => r.name === user.race) || null;
const getClass = (user) => CLASSES.find(c => c.name === user.class) || null;
const MAX_LEVEL = 10000; const MAX_EXP = 10n ** 300n;
const getPlayerExpNeeded = (level) => {
    const lv = BigInt(Math.max(1, Math.min(MAX_LEVEL, level || 1)));
    let need = 100n * (lv ** 3n);
    if (lv > 200n) { let extra = 100n; const steps = lv - 200n > 200n ? 200n : lv - 200n; for (let i = 0n; i < steps; i++) extra = extra * 107n / 100n; need = need * extra / 100n; }
    if (need > MAX_EXP) need = MAX_EXP; return need;
};
const getLv = (user) => Math.max(1, Math.min(MAX_LEVEL, Number(user.level || 1)));
function statsOf(user, wpn, arm) {
    try {
        const lv = getLv(user); const ok = !!(wpn && !wpn.broken); const armOk = !!(arm && !arm.broken);
        const race = getRace(user); const cls = getClass(user);
        const hpMult = (race?.hp || 1) * (cls?.hp || 1); const atkMult = (race?.atk || 1) * (cls?.atk || 1);
        const defMult = (race?.def || 1) * (cls?.def || 1); const spdMult = (race?.spd || 1) * (cls?.spd || 1);
        const critBonus = (race?.crit || 0) + (cls?.crit || 0);
        const ev = getCurrentEvent();
        return {
            maxHp: Math.floor((100 + (lv - 1) * 30 + (armOk ? (arm?.hp ?? 0) : 0)) * hpMult),
            maxSt: 100 + (lv - 1) * 4,
            atk: Math.floor(((ok ? (wpn?.atk ?? 5) : 5) + lv * 3) * atkMult * (ev.playerAtkMult || 1)),
            def: Math.floor((lv * 2 + (ok ? (wpn?.def ?? 0) : 0) + (armOk ? (arm?.def ?? 0) : 0)) * defMult * (ev.playerDefMult || 1)),
            spd: Math.floor((5 + (ok ? (wpn?.spd ?? 0) : 0) + (armOk ? (arm?.spd ?? 0) : 0)) * spdMult * (ev.playerSpdMult || 1)),
            crit: Math.min(0.4, 0.05 + Math.max(0, ok ? (wpn?.spd ?? 0) : 0) * 0.004 + critBonus + (ev.playerCritBonus || 0)),
        };
    } catch { const lv = getLv(user); return { maxHp: 100 + (lv - 1) * 30, maxSt: 100 + (lv - 1) * 4, atk: 5 + lv * 3, def: lv * 2, spd: 5, crit: 0.05 }; }
}
const safeEquipped = (fn, u) => { try { const r = fn(u); return r ?? null; } catch { return null; } };
function regen(d, st) {
    const now = Date.now(); if (!d.lastRegen) d.lastRegen = now;
    const ticks = Math.floor((now - d.lastRegen) / 30000);
    if (ticks > 0) {
        d.stamina = Math.min(st.maxSt, d.stamina + ticks * 2);
        if (d.hp > 0 && !d.current?.encounter) d.hp = Math.min(st.maxHp, d.hp + ticks * Math.max(1, Math.floor(st.maxHp / 100)));
        d.lastRegen += ticks * 30000;
    }
    d.hp = Math.min(d.hp, st.maxHp); d.stamina = Math.min(d.stamina, st.maxSt);
}
function addDungeonExp(user, totalPoints, wpn, arm, d) {
    if (!totalPoints) return { ups: 0, gain: 0n };
    let lv = getLv(user); let need = getPlayerExpNeeded(lv);
    let gain = (need * BigInt(Math.max(0, totalPoints))) / 1000n; if (gain <= 0n) gain = 1n;
    const cap = need * 20n / 100n; if (gain > cap) gain = cap;
    let exp = toBig(user.exp || 0) + gain; if (exp > MAX_EXP) exp = MAX_EXP;
    let ups = 0;
    while (lv < MAX_LEVEL && exp >= getPlayerExpNeeded(lv)) { exp -= getPlayerExpNeeded(lv); lv++; ups++; if (lv >= MAX_LEVEL) { exp = getPlayerExpNeeded(MAX_LEVEL); break; } }
    user.level = lv; user.exp = fromBig(exp);
    if (ups) { const st = statsOf(user, wpn, arm); d.hp = Math.min(st.maxHp, d.hp + Math.floor(st.maxHp * 0.3)); }
    return { ups, gain };
}
const addMoney = (user, amount) => { user.money = fromBig(toBig(user.money || 0) + BigInt(amount)); };
const subMoney = (user, amount) => { const cur = toBig(user.money || 0); const take = BigInt(amount) > cur ? cur : BigInt(amount); user.money = fromBig(cur - take); return take; };
const countMatSlots = (d) => Object.keys(d.materials || {}).filter(k => (d.materials[k] || 0) > 0).length;
const matTotal = (d, base) => Object.keys(d.materials || {}).filter(k => baseMatName(k) === base).reduce((a, k) => a + (d.materials[k] || 0), 0);
const matStacks = (d, base) => Object.keys(d.materials || {}).filter(k => baseMatName(k) === base && (d.materials[k] || 0) > 0).sort((a, b) => { const na = a === base ? 1 : parseInt(a.split("#")[1]) || 1; const nb = b === base ? 1 : parseInt(b.split("#")[1]) || 1; return na - nb; });
const normalizeMat = (d, base) => { let total = matTotal(d, base); for (const k of Object.keys(d.materials || {})) if (baseMatName(k) === base) delete d.materials[k]; if (total <= 0) return; let idx = 1; while (total > 0) { const q = Math.min(total, MAX_MAT_PER_STACK); d.materials[idx === 1 ? base : base + " #" + idx] = q; total -= q; idx++; } };
const addMat = (d, name, q) => {
    if (!d.materials) d.materials = {}; const stacks = matStacks(d, name); let sisa = q; let masukTotal = 0; const got = [];
    for (const k of stacks) { if (sisa <= 0) break; const bisa = MAX_MAT_PER_STACK - (d.materials[k] || 0); if (bisa <= 0) continue; const masuk = Math.min(sisa, bisa); d.materials[k] += masuk; sisa -= masuk; masukTotal += masuk; }
    if (sisa > 0) { const slotKosong = MAX_MAT_SLOTS - countMatSlots(d); if (slotKosong <= 0) return { got, sisa, masukTotal }; let idx = stacks.length > 0 ? Math.max(...stacks.map(k => k === name ? 1 : parseInt(k.split("#")[1]) || 1)) + 1 : (d.materials[name] ? 2 : 1); if (!d.materials[name] && !stacks.length) idx = 1; let bikin = 0; while (sisa > 0 && bikin < slotKosong) { const key = idx === 1 ? name : name + " #" + idx; if (d.materials[key]) { idx++; continue; } const masuk = Math.min(sisa, MAX_MAT_PER_STACK); d.materials[key] = masuk; got.push({ key, qty: masuk }); sisa -= masuk; masukTotal += masuk; bikin++; idx++; } }
    else if (masukTotal > 0) got.push({ key: name, qty: masukTotal }); return { got, sisa, masukTotal };
};
const removeMat = (d, base, qty) => { const total = matTotal(d, base); const ambil = Math.min(qty, total); if (ambil <= 0) return 0; let sisaAmbil = ambil; for (const k of matStacks(d, base)) { if (sisaAmbil <= 0) break; const kurang = Math.min(sisaAmbil, d.materials[k]); d.materials[k] -= kurang; sisaAmbil -= kurang; if (d.materials[k] <= 0) delete d.materials[k]; } normalizeMat(d, base); return ambil; };
function rollDrops(d, enemy) { const got = []; const ev = getCurrentEvent(); for (const [name, p, mn, mx] of enemy.drops) if (chance(Math.min(1, p * (ev.dropMult || 1)))) { const q = rnd(mn, mx); const { sisa, masukTotal } = addMat(d, name, q); if (masukTotal > 0) got.push(name + " x" + masukTotal); if (sisa > 0) got.push(name + " x" + sisa + " (slot penuh " + countMatSlots(d) + "/" + MAX_MAT_SLOTS + ")"); } return got; }
const mkEnemy = (id, boss, floorId = 1) => { const e = ENEMIES[id]; const hpBase = randRange(e.hp); const mult = boss ? floorMult(floorId) * 1.5 : floorMult(floorId); const hpMult = boss ? floorHpMult(floorId) * 1.8 : floorHpMult(floorId); const ev = getCurrentEvent(); const hp = Math.floor(hpBase * hpMult * (ev.enemyHpMult || 1)); return { id, name: e.name, emoji: e.emoji, hp, max: hp, atk: Math.floor(e.atk * mult * (ev.enemyAtkMult || 1)), def: Math.floor(e.def * mult), spd: e.spd, boss: !!boss }; };
function encounterText(dg, cur, d, st, arm, wpn) {
    const enc = cur.encounter; const head = enc.enemies.some((e) => e.boss) ? "[BOSS] *BOSS FLOOR - " + dg.name + "*" : "[FIGHT] *MUSUH MUNCUL - " + dg.name + "*";
    const foes = enc.enemies.map((e, i) => "[" + (i + 1) + "] " + e.emoji + " *" + e.name + "* " + (e.hp > 0 ? "HP " + e.hp + "/" + e.max + "\n     " + bar(e.hp, e.max) : "[ROBOH]"));
    const acts = ACTIONS.map((a, i) => "[" + (i + 1) + "] " + a.name + " (" + a.cost + " stamina) - " + a.desc);
    const armTxt = arm ? "\n[ARMOR] " + armorLabel(arm.inst) + (arm.broken ? " [BROKEN]" : " (" + arm.dur + "/" + arm.maxDur + ")") : "";
    const wpnTxt = wpn ? "\n[WEAPON] " + weaponsText(wpn) + (wpn.dual ? " DUAL" : "") : "";
    const ev = getCurrentEvent();
    return "🎪 EVENT: " + ev.name + " | " + ev.desc + " (ganti dalam " + getEventTimeLeft() + ")\n\n" + head + "\n" + waveLabel(cur) + "\n\n" + foes.join("\n") + "\n\n[PLAYER] HP " + d.hp + "/" + st.maxHp + "  ST " + d.stamina + "/" + st.maxSt + wpnTxt + armTxt + "\n\n*Aksi:*\n" + acts.join("\n") + "\n\nTips *.da <musuh> <aksi>* contoh: *.da 1 3*";
}
function statusText(user, d, st, wpn, arm) {
    const cur = d.current; const dg = cur ? dgOf(cur.id) : null; const lv = getLv(user); const exp = toBig(user.exp || 0); const need = getPlayerExpNeeded(lv);
    const wpnLine = wpn ? weaponsText(wpn) + (wpn.dual ? " DUAL" : "") + (wpn.broken ? " [BROKEN]" : "") + "\n   ATK " + (wpn?.atk ?? 5) + " | DEF " + (wpn?.def ?? 0) + " | SPD " + (wpn?.spd ?? 0) + " | " + weaponsDurText(wpn) : "Tangan kosong";
    const pausedList = Object.keys(d.paused || {}).slice(0, 1).map(id => { const p = d.paused[id]; return "- " + (dgOf(Number(id))?.name || ("Dungeon " + id)) + ": Floor " + (p.floor || 1) + "/" + (p.maxFloor || 5) + " | Wave " + (p.wave || 1) + "/" + (p.maxWave || 5) + (p.bossSpawned ? " BOSS NUNGGU" : "") + " -> *.d to " + id + "* (gratis)"; }).join("\n");
    const pausedTxt = pausedList ? "\n\n[PAUSED] *PROGRES DI-PAUSE:*\n" + pausedList : "";
    const raceTxt = user.race ? user.race : "Belum pilih"; const classTxt = user.class ? user.class : "Belum pilih";
    const deadTxt = d.hp <= 0 ? "\n\n[DEAD] *KAMU MATI!* Makan dulu: *.makan*" : "";
    const ev = getCurrentEvent();
    const eventTxt = "\n\n🎪 *EVENT: " + ev.name + "*\n" + ev.desc + "\n⏳ Ganti dalam " + getEventTimeLeft();
    return "[DUNGEON]\n\n[PLAYER] Lv." + lv + " (" + fmtNum(exp) + "/" + fmtNum(need) + " EXP)\nRace: " + raceTxt + " | Class: " + classTxt + "\nHP " + d.hp + "/" + st.maxHp + "  " + bar(d.hp, st.maxHp) + "\nST Stamina " + d.stamina + "/" + st.maxSt + "\n[WEAPON] " + wpnLine + "\n[ARMOR] " + (arm ? armorLabel(arm.inst) + (arm.broken ? " [BROKEN]" : " (" + arm.dur + "/" + arm.maxDur + ")") : "Tanpa armor") + "\n\nMoney: " + fmtNum(user.money) + "\nDungeon terbuka: " + d.unlocked + "/" + DUNGEONS.length + eventTxt + pausedTxt + deadTxt + (dg ? "\n\nSedang di: *" + dg.name + "*\n" + waveLabel(cur) + (cur.bossSpawned ? "\n[BOSS] Boss nunggu! *.de*" : "") : "") + "\n\n- *.d floors* - daftar dungeon\n- *.d to <no>* - masuk dungeon\n- *.de* jelajah  -  *.da* serang\n- *.d mat*  -  *.makan*  -  *.craft*  -  *.use race scroll*";
}
const getPaused = (d, dgId) => d.paused?.[dgId] || null;
const setPaused = (d, cur) => {
  if (!cur?.id) return;
  const noProgress = (cur.floor || 1) <= 1 && (cur.wave || 1) <= 1 && !cur.bossSpawned && !cur.encounter;
  if (noProgress) return;
  d.paused = {};
  d.paused[cur.id] = { wave: cur.wave || 1, floor: cur.floor || 1, maxWave: cur.maxWave || 5, maxFloor: cur.maxFloor || getMaxFloor(dgOf(cur.id)), bossSpawned: !!cur.bossSpawned };
};
const clearPaused = (d, dgId) => { if (d.paused?.[dgId]) delete d.paused[dgId]; };
function resolveStatusTarget(m, args) {
    const ctx = m?.message?.extendedTextMessage?.contextInfo || m?.message?.imageMessage?.contextInfo || m?.message?.videoMessage?.contextInfo || m?.message?.ephemeralMessage?.message?.extendedTextMessage?.contextInfo || null;
    if (ctx?.participant) return String(ctx.participant).split("@")[0].split(":")[0].replace(/\D/g, "");
    if (ctx?.mentionedJid?.length) return String(ctx.mentionedJid[0]).split("@")[0].split(":")[0].replace(/\D/g, "");
    const raw = String((args || []).join(" ") || "").replace(/[@\s]/g, ""); if (/^\d{8,}$/.test(raw)) { let n = raw; if (n.startsWith("0")) n = "62" + n.slice(1); return n; } return null;
}
function findUserByNumber(users, targetNum) { if (!users || !targetNum) return null; if (users[targetNum]) return users[targetNum]; for (const k of Object.keys(users)) { const clean = String(k).split("@")[0].split(":")[0].replace(/\D/g, ""); if (clean === targetNum) return users[k]; } return null; }
export function isDungeonCommand(command, args = [], hasQuote = false) {
    if (["dungeon", "dg", "de", "da", "makan", "craft", "use"].includes(command)) return true;
    if (command === "status" || command === "info") return true; if (command === "d") return true; return false;
}
export async function handleDungeonCommands(sock, from, command, args, m, user, senderNumber, updateUserData, readDatabase) {
    const send = (text) => sock.sendMessage(from, { text: cantik(text), mentions: [String(senderNumber).replace(/\D/g, "") + "@s.whatsapp.net"] }, { quoted: m });
    ensureProfile(user); if (!user.dungeon) user.dungeon = {}; const d = user.dungeon;
    if (!d.materials) d.materials = {}; if (!Array.isArray(d.cleared)) d.cleared = [];
    if (typeof d.unlocked !== "number" || d.unlocked < 1) d.unlocked = 1;
    if (typeof d.hp !== "number") d.hp = 100; if (typeof d.stamina !== "number") d.stamina = 100;
    if (typeof d.lastRegen !== "number") d.lastRegen = Date.now(); if (typeof d.lastExploreAt !== "number") d.lastExploreAt = 0;
    if (!d.paused || typeof d.paused !== "object") d.paused = {};
    if (Object.keys(d.paused).length > 1) { const first = Object.keys(d.paused)[0]; d.paused = { [first]: d.paused[first] }; }
    if (d.dlv !== undefined) delete d.dlv; if (d.dexp !== undefined) delete d.dexp;
    if (d.gold !== undefined) { addMoney(user, d.gold); delete d.gold; } if (d.dcr !== undefined) { addMoney(user, BigInt(d.dcr) * DCR_TO_MONEY); delete d.dcr; } if (d.ex !== undefined) delete d.ex;
    if (!user.level) user.level = 1; if (user.exp === undefined) user.exp = 0; if (user.money === undefined) user.money = 0; if (!user.inventory) user.inventory = {};
    if (d.current) { if (typeof d.current.boss !== "boolean") d.current.boss = false; if (!d.current.wave) d.current.wave = 1; if (!d.current.floor) d.current.floor = 1; if (!d.current.maxWave) d.current.maxWave = MAX_WAVE_PER_FLOOR; if (!d.current.maxFloor) d.current.maxFloor = getMaxFloor(dgOf(d.current.id)); if (typeof d.current.bossSpawned !== "boolean") d.current.bossSpawned = false; delete d.current.quest; delete d.current.kills; delete d.current.objDone; delete d.current.bossPending; }
    if (d.bossPending) delete d.bossPending;
    const wpn = safeEquipped(getEquipped, user); const arm = safeEquipped(getEquippedArmor, user); const st = statsOf(user, wpn, arm); regen(d, st);
    const save = () => { user.dungeon = d; updateUserData(senderNumber, { dungeon: d, wp: user.wp, armor: user.armor, level: user.level, exp: user.exp, money: user.money, inventory: user.inventory, scrollUnlocked: user.scrollUnlocked, race: user.race, class: user.class }); };
    let sub, a = [];
    if (command === "de") { sub = "explore"; a = args; } else if (command === "da") { sub = "attack"; a = args; } else if (command === "makan") { sub = "makan"; a = args; } else if (command === "craft") { sub = "craft"; a = args; } else if (command === "use") { sub = "use"; a = args; } else if (command === "status" || command === "info" || command === "stats") { sub = "status"; a = args; } else if (command === "tukar" || command === "exchange") { save(); return send("[X] *.tukar* udah dihapus.\nDungeon sekarang pake *money* langsung, gak ada DCR lagi."); } else { sub = String(args[0] || "status").toLowerCase(); a = args.slice(1); if (/^\d+$/.test(sub)) { a = [sub]; sub = "to"; } }

    if (d.hp <= 0 && ["explore", "attack", "to"].includes(sub)) { save(); return send("[DEAD] *KAMU MATI!* HP 0/" + st.maxHp + "\nMakan dulu: *.makan <nama>*\nCek: *.makan*"); }

    if (["status", "info", "stats"].includes(sub)) {
        const targetNum = resolveStatusTarget(m, a);
        if (targetNum && targetNum !== String(senderNumber).replace(/\D/g, "")) {
            let targetUser = null; try { const db = typeof readDatabase === "function" ? readDatabase() : null; const users = db?.users || db || {}; targetUser = findUserByNumber(users, targetNum); } catch {}
            if (!targetUser) { save(); return send("[X] User itu belum pernah pake bot / gak ketemu di database."); }
            ensureProfile(targetUser); if (!targetUser.dungeon) targetUser.dungeon = {}; const td = targetUser.dungeon;
            if (!td.materials) td.materials = {}; if (typeof td.hp !== "number") td.hp = 100; if (typeof td.stamina !== "number") td.stamina = 100; if (typeof td.lastRegen !== "number") td.lastRegen = Date.now(); if (!td.paused) td.paused = {}; if (!Array.isArray(td.cleared)) td.cleared = []; if (typeof td.unlocked !== "number" || td.unlocked < 1) td.unlocked = 1;
            const twpn = safeEquipped(getEquipped, targetUser); const tarm = safeEquipped(getEquippedArmor, targetUser); const tst = statsOf(targetUser, twpn, tarm); regen(td, tst);
            const nameTxt = targetUser.name || targetUser.pushName || ("+" + targetNum); const base = statusText(targetUser, td, tst, twpn, tarm); save(); return send("👤 *STATUS " + nameTxt + "*\nwa.me/" + targetNum + "\n\n" + base);
        }
        save(); return send(statusText(user, d, st, wpn, arm));
    }
    if (["floors", "floor", "list", "map", "peta"].includes(sub)) {
        const rows = DUNGEONS.map((dg) => { const icon = d.cleared.includes(dg.id) ? "[DONE]" : dg.id <= d.unlocked ? "[OPEN]" : "[LOCK]"; const entryMoney = BigInt(dg.entry) * DCR_TO_MONEY; const paused = getPaused(d, dg.id); const pausedMark = paused ? " [PAUSED] Floor " + (paused.floor || 1) + "/" + (paused.maxFloor || 5) + " Wave " + (paused.wave || 1) + "/" + (paused.maxWave || 5) + (paused.bossSpawned ? " BOSS NUNGGU" : "") + " - balik GRATIS" : ""; return dg.id + ". " + icon + " *" + dg.name + "*" + pausedMark + "\n   " + dg.desc + "\n   " + getMaxFloor(dg) + " Floor x " + MAX_WAVE_PER_FLOOR + " Wave = " + (getMaxFloor(dg) * MAX_WAVE_PER_FLOOR) + " Wave -> Boss: " + ENEMIES[dg.boss].emoji + " " + ENEMIES[dg.boss].name + "\n   Rekomendasi Lv." + dg.recLv + "  -  Masuk " + fmtNum(entryMoney) + " money  -  Clear +" + fmtNum(dg.clearGold); });
        save(); return send("[MAP] *DAFTAR DUNGEON (1-" + DUNGEONS.length + ")*\n\n" + rows.join("\n\n") + "\n\nMoney kamu: " + fmtNum(user.money) + "\nMasuk: *.d to <no>*");
    }
    if (["to", "goto", "masuk", "enter"].includes(sub)) {
        const dg = dgOf(parseInt(a[0])); if (!dg) { save(); return send("[X] Dungeon gak ada.\nContoh: *.d to 1*"); }
        if (d.current) { save(); return send("[!] Kamu masih di *" + dgOf(d.current.id).name + "*.\nSelesaikan atau keluar dulu: *.d exit*"); }
        if (dg.id > d.unlocked) { save(); return send("[LOCK] *" + dg.name + "* belum kebuka."); }
        if (d.hp <= 0) { save(); return send("[DEAD] *KAMU MASIH MATI!* HP 0/" + st.maxHp + "\nMakan dulu: *.makan <nama>*"); }
        if (d.hp < st.maxHp * 0.25) { save(); return send("HP kamu kritis (" + d.hp + "/" + st.maxHp + ").\nIstirahat dulu atau makan: *.makan*"); }
        if (d.stamina <= 0) { save(); return send("[X] Stamina kamu 0/" + st.maxSt + ". Tunggu pulih / makan."); }
        const paused = getPaused(d, dg.id);
        if (paused) { d.current = { id: dg.id, boss: false, encounter: null, lastAttack: Date.now(), enteredAt: Date.now(), fromPaused: true, wave: paused.wave || 1, floor: paused.floor || 1, maxWave: paused.maxWave || MAX_WAVE_PER_FLOOR, maxFloor: paused.maxFloor || getMaxFloor(dg), bossSpawned: !!paused.bossSpawned }; clearPaused(d, dg.id); save(); return send("[TELEPORT] *LANJUT LAGI - " + dg.name + "* (GRATIS)\n_" + dg.desc + "_\n\nStamina: " + d.stamina + "/" + st.maxSt + "\n" + waveLabel(d.current)); }
        const entryMoney = BigInt(dg.entry) * DCR_TO_MONEY; if (toBig(user.money) < entryMoney) { save(); return send("[X] Money kurang! Butuh: " + fmtNum(entryMoney)); }
        if (Object.keys(d.paused || {}).length) { d.paused = {}; }
        subMoney(user, entryMoney); d.current = { id: dg.id, boss: false, encounter: null, lastAttack: Date.now(), enteredAt: Date.now(), wave: 1, floor: 1, maxWave: MAX_WAVE_PER_FLOOR, maxFloor: getMaxFloor(dg), bossSpawned: false }; save();
        const warn = getLv(user) < dg.recLv ? "\n[!] Level kamu (" + getLv(user) + ") di bawah rekomendasi (Lv." + dg.recLv + ")." : "";
        return send("[TELEPORT] *TELEPORTASI - " + dg.name + "*\n_" + dg.desc + "_\n\n- " + fmtNum(entryMoney) + " money (sisa " + fmtNum(user.money) + ")\nStamina: " + d.stamina + "/" + st.maxSt + "\n" + waveLabel(d.current) + warn + "\n\nTips *.de* untuk menjelajah");
    }
    if (["exit", "keluar", "kabur", "leave"].includes(sub)) {
        if (!d.current) { save(); return send("Kamu lagi gak di dalam dungeon."); }
        const dgId = d.current.id; const name = dgOf(dgId).name; const wasBossFight = d.current.encounter?.enemies?.some(e => e.boss); setPaused(d, d.current); d.current = null; save();
        if (wasBossFight) return send("Kamu keluar dari *" + name + "*.\n\n[PAUSED] *BOSS FIGHT DI-PAUSE!*\nBalik gratis: *.d to " + dgId + "*");
        return send("Kamu keluar dari *" + name + "*.\n\n[PAUSED] *PROGRES DISIMPEN!*\nBalik gratis: *.d to " + dgId + "*");
    }
    if (sub === "paused" || sub === "pause") {
        const ids = Object.keys(d.paused || {});
        if (!ids.length) { save(); return send("[PAUSED] Gak ada progres yang di-pause."); }
        const rows = ids.map(id => { const p = d.paused[id]; return "- " + (dgOf(Number(id))?.name || ("Dungeon " + id)) + ": Floor " + (p.floor || 1) + "/" + (p.maxFloor || 5) + " | Wave " + (p.wave || 1) + "/" + (p.maxWave || 5) + (p.bossSpawned ? " BOSS NUNGGU" : "") + " -> *.d to " + id + "* (gratis)"; }).join("\n");
        save(); return send("[PAUSED] *PROGRES DI-PAUSE:*\n" + rows + "\n\nBuang: *.d abandon " + ids[0] + " ya*");
    }
    if (sub === "abandon" || sub === "reset" || sub === "buang") {
        if (String(a[0] || "").toLowerCase() === "all" && String(a[1] || "").toLowerCase() === "ya") { d.paused = {}; save(); return send("Semua progres paused dibuang."); }
        const dgId = parseInt(a[0]) || d.current?.id || null; if (!dgId || !d.paused?.[dgId]) { save(); return send("[X] Gak ada progres yang di-pause."); }
        const confirm = String(a[1] || "").toLowerCase(); if (confirm !== "ya") { const p = d.paused[dgId]; save(); return send("[!] Yakin buang progres di *" + dgOf(dgId).name + "*?\n" + waveLabel(p) + "\nKetik: *.d abandon " + dgId + " ya*"); }
        clearPaused(d, dgId); save(); return send("Progres di *" + dgOf(dgId).name + "* dibuang.");
    }
    if (sub === "explore" || sub === "jelajah") {
        const cur = d.current; if (!cur) { save(); return send("Kamu belum masuk dungeon. *.d to 1*"); } const dg = dgOf(cur.id);
        if (cur.encounter) { save(); return send(encounterText(dg, cur, d, st, arm, wpn)); }
        const now = Date.now(); const COOLDOWN_DE = 15 * 1000; const sisa = COOLDOWN_DE - (now - (d.lastExploreAt || 0)); if (sisa > 0) { save(); return send("Tunggu " + Math.ceil(sisa / 1000) + " detik lagi istirahat"); }
        d.lastExploreAt = now; if (d.stamina < EXPLORE_COST) { save(); return send("Stamina kurang (" + d.stamina + "/" + st.maxSt + ")."); } d.stamina -= EXPLORE_COST; cur.lastAttack = Date.now();
        if (cur.bossSpawned) { cur.boss = true; cur.encounter = { turn: 0, enemies: [mkEnemy(dg.boss, true, dg.id)] }; save(); return send("[BOSS] *Semua wave + floor beres!*\n\n" + encounterText(dg, cur, d, st, arm, wpn)); }
        const roll = Math.random();
        if (roll < 0.10) { const obj = ENEMIES[wpick(dg.pool)]; const baseGold = randRange(obj.gold); const ev = getCurrentEvent(); const gold = Math.floor(rnd(2, 4) * baseGold * floorMult(dg.id) / 4 * (ev.goldMult || 1)); addMoney(user, gold); let extra = ""; if (chance(0.5)) { const [name, , mn, mx] = obj.drops[0]; const q = rnd(mn, mx); const { sisa, masukTotal } = addMat(d, name, q); extra = masukTotal > 0 ? "\n[BOX] " + name + " x" + masukTotal : ""; } save(); return send("[GIFT] *Kamu menemukan peti harta!*\n+ " + fmtNum(gold) + " money" + extra); }
        if (roll < 0.17) { const dmg = Math.max(1, Math.floor(st.maxHp * 0.08)); d.hp = Math.max(0, d.hp - dmg); save(); if (d.hp <= 0) { const lost = toBig(user.money || 0) * 20n / 100n; subMoney(user, lost); setPaused(d, cur); d.current = null; save(); return send("[TRAP] *Jebakan!* Kamu mati.\nKehilangan " + fmtNum(lost) + " money. Makan dulu: *.makan*"); } return send("[TRAP] *Jebakan!* -" + dmg + " HP.\nHP " + d.hp + "/" + st.maxHp); }
        const count = wpick([[1, 50], [2, 35], [3, 15]]); cur.encounter = { turn: 0, enemies: Array.from({ length: count }, () => mkEnemy(wpick(dg.pool), false, dg.id)) }; save(); return send(encounterText(dg, cur, d, st, arm, wpn));
    }
    if (sub === "attack" || sub === "serang") {
        const cur = d.current; if (!cur) { save(); return send("Kamu belum masuk dungeon. *.d to 1*"); } if (!cur.encounter) { save(); return send("Gak ada musuh. *.de*"); }
        const dg = dgOf(cur.id); const enc = cur.encounter; const targetNo = parseInt(a[0]) || 1; const act = ACTIONS[Math.min(Math.max(parseInt(a[1]) || 1, 1), ACTIONS.length) - 1]; const log = []; const killed = []; let weapon = wpn; let armor = arm; let curSt = st;
        if (d.stamina < act.cost) { save(); return send("Stamina habis (butuh " + act.cost + ", sisa " + d.stamina + ")."); } enc.turn++; cur.lastAttack = Date.now(); d.stamina -= act.cost; log.push("\n[FIGHT] *Turn " + enc.turn + "*");
        let tgt = enc.enemies[targetNo - 1]; if (!tgt || tgt.hp <= 0) tgt = enc.enemies.find((e) => e.hp > 0);
        if (tgt) { if (act.miss && chance(act.miss)) { log.push("[PLAYER] " + act.name + ": *MELESET!*"); } else { for (let h = 0; h < act.hits; h++) { let curTarget = tgt.hp > 0 ? tgt : enc.enemies.find((e) => e.hp > 0); if (!curTarget) break; const crit = chance(curSt.crit + (act.critBonus || 0)); const base = curSt.atk * (act.mult / act.hits) * (0.9 + Math.random() * 0.2) * (crit ? 1.7 : 1); const dmgAwal = Math.max(1, Math.round(base - curTarget.def * 0.5)); const startIdx = enc.enemies.indexOf(curTarget); const hasil = applyOverflowDamage(enc.enemies, startIdx, dmgAwal); log.push("[PLAYER] " + act.name + " -> [" + (startIdx + 1) + "] " + curTarget.name + ": *" + dmgAwal + "*" + (crit ? " CRIT" : "")); for (const line of hasil.lines) log.push(line); for (const idx of hasil.killed) { const dead = enc.enemies[idx]; if (dead && !killed.includes(dead)) killed.push(dead); } tgt = enc.enemies.find((e) => e.hp > 0) || null; if (!tgt) break; } } }
        if (weapon && !weapon.broken) { const insts = weapon.insts || (weapon.inst ? [weapon.inst] : []); for (const it of insts) { if (it.dur <= 0) continue; it.dur = Math.max(0, it.dur - 1); if (it.dur <= 0) log.push("[BROKEN] *" + weaponLabel(it) + " rusak!*"); } weapon = safeEquipped(getEquipped, user); curSt = statsOf(user, weapon, armor); }
        if (enc.enemies.some((e) => e.hp > 0) && d.hp > 0) { for (const e of enc.enemies.filter((x) => x.hp > 0)) { const dodge = Math.min(0.3, Math.max(0, (curSt.spd - e.spd) * 0.01)); if (chance(dodge)) { log.push("Kamu menghindari serangan " + e.name + "!"); continue; } const special = e.boss && enc.turn % 3 === 0; let dmg = Math.round(e.atk * (special ? 1.8 : 1) * (0.85 + Math.random() * 0.3) - curSt.def * 0.6); dmg = Math.max(1, act.guard ? Math.floor(dmg * 0.5) : dmg); d.hp = Math.max(0, d.hp - dmg); log.push((special ? "[BOSS SKILL] " : "[HIT] ") + e.name + " -> kamu: *" + dmg + "*"); if (armor && !armor.broken) { armor.inst.dur = Math.max(0, armor.inst.dur - 1); if (armor.inst.dur <= 0) { log.push("[BROKEN] *" + armorLabel(armor.inst) + " rusak!*"); armor = safeEquipped(getEquippedArmor, user); curSt = statsOf(user, weapon, armor); } } if (d.hp <= 0) break; } }
        if (d.hp <= 0) { const lost = toBig(user.money || 0) * 20n / 100n; subMoney(user, lost); setPaused(d, cur); d.current = null; d.hp = 0; d.stamina = Math.min(d.stamina, Math.ceil(st.maxSt * 0.3)); save(); return send(log.join("\n") + "\n\n[DEAD] *KAMU GUGUR di " + dg.name + "...*\nKehilangan " + fmtNum(lost) + " money (20%)\nHP 0/" + st.maxHp + " - Makan dulu buat hidup: *.makan*"); }
        let reward = ""; if (killed.length) { let gold = 0, expPoints = 0; const drops = []; const mult = floorMult(dg.id); const expMult = floorExpMult(dg.id); const ev = getCurrentEvent(); for (const k of killed) { const e = ENEMIES[k.id]; const goldBase = randRange(e.gold); const expBase = randRange(e.exp); const bossBonus = k.boss ? 1.5 : 1; gold += Math.floor(goldBase * mult * bossBonus * (ev.goldMult || 1)); expPoints += Math.floor(expBase * expMult * dungeonExpMult(dg.id) * bossBonus * (ev.expMult || 1)); drops.push(...rollDrops(d, e)); } addMoney(user, gold); const { ups, gain } = addDungeonExp(user, expPoints, safeEquipped(getEquipped, user), safeEquipped(getEquippedArmor, user), d); reward = "\n+ " + fmtNum(gold) + " money  + " + fmtNum(gain) + " EXP (DG " + dg.id + " x" + dungeonExpMult(dg.id).toFixed(1) + " | EVENT " + ev.name + " " + ev.expMult + "x)" + (drops.length ? "\n[BOX] " + drops.join(", ") : "") + (ups ? "\n[LEVEL UP] Level " + getLv(user) : ""); }
        const stNow = statsOf(user, safeEquipped(getEquipped, user), safeEquipped(getEquippedArmor, user)); const armNow = safeEquipped(getEquippedArmor, user); const wpnNow = safeEquipped(getEquipped, user);
        if (!enc.enemies.some((e) => e.hp > 0)) { cur.encounter = null; if (enc.enemies.some((e) => e.boss)) { const first = !d.cleared.includes(dg.id); const bonus = first ? dg.clearGold : Math.floor(dg.clearGold * 0.3); addMoney(user, bonus); if (first) d.cleared.push(dg.id); const unlockedNew = first && dg.id < DUNGEONS.length && d.unlocked < dg.id + 1; if (unlockedNew) d.unlocked = dg.id + 1; clearPaused(d, dg.id); d.current = null; save(); return send(log.join("\n") + "\n" + reward + "\n\n[CLEAR] *DUNGEON CLEAR - " + dg.name + "!*\nBonus: +" + fmtNum(bonus) + " money" + (unlockedNew ? "\n[UNLOCK] *" + dgOf(dg.id + 1).name + "* terbuka!" : "")); } cur.wave = (cur.wave || 1) + 1; if (cur.wave > (cur.maxWave || MAX_WAVE_PER_FLOOR)) { cur.wave = 1; cur.floor = (cur.floor || 1) + 1; if (cur.floor > (cur.maxFloor || getMaxFloor(dg))) { cur.floor = cur.maxFloor || getMaxFloor(dg); cur.bossSpawned = true; cur.boss = true; cur.encounter = { turn: 0, enemies: [mkEnemy(dg.boss, true, dg.id)] }; save(); return send(log.join("\n") + "\n" + reward + "\n\n[CLEAR] *SEMUA WAVE + FLOOR BERES!*\n\n" + encounterText(dg, cur, d, stNow, armNow, wpnNow)); } save(); return send(log.join("\n") + "\n" + reward + "\n\n[WIN] *Floor CLEAR!* Naik ke *" + waveLabel(cur) + "*"); } save(); return send(log.join("\n") + "\n" + reward + "\n\n[WIN] *Wave CLEAR!*\n" + reward + "\nHP " + d.hp + "/" + stNow.maxHp + "  ST " + d.stamina + "/" + stNow.maxSt); }
        save(); return send(log.join("\n") + "\n" + reward + "\n\n" + encounterText(dg, cur, d, stNow, armNow, wpnNow));
    }
    if (sub === "use") {
        if (!user.inventory) user.inventory = {}; const kind = String(a[0] || "").toLowerCase(); const second = String(a[1] || "").toLowerCase();
        if (!["race", "class"].includes(kind)) { save(); return send("Cara pake:\n- *.use race scroll*\n- *.use class scroll*"); }
        const isRace = kind === "race"; const list = isRace ? RACES : CLASSES; const scrollName = isRace ? "Race Scroll" : "Class Scroll"; const curVal = isRace ? user.race : user.class;
        const getQty = (name) => { const v = user.inventory[name]; if (typeof v === "number") return v; if (v && typeof v === "object") return Number(v.qty ?? v.jumlah ?? 0) || 0; return 0; };
        if (second !== "scroll") { save(); return send("🎲 *GACHA " + kind.toUpperCase() + "*\nSaat ini: " + (curVal || "Belum reborn") + "\nPunya: " + getQty(scrollName) + "x\nGacha: *.use " + kind + " scroll*\n\n" + (isRace ? raceListText() : classListText())); }
        if (getQty(scrollName) <= 0) { save(); return send("❌ Lu gak punya " + scrollName + "! Craft: *.craft " + kind + "*"); }
        const curInv = user.inventory[scrollName]; if (typeof curInv === "number") { if (curInv - 1 <= 0) delete user.inventory[scrollName]; else user.inventory[scrollName] = curInv - 1; } else if (curInv && typeof curInv === "object") { const q = (Number(curInv.qty ?? curInv.jumlah ?? 0) || 0) - 1; if (q <= 0) delete user.inventory[scrollName]; else user.inventory[scrollName] = { ...curInv, qty: q, jumlah: q }; }
        const hasil = rollGacha(list); const before = curVal || "Belum reborn"; if (isRace) user.race = hasil.name; else user.class = hasil.name; const stBaru = statsOf(user, safeEquipped(getEquipped, user), safeEquipped(getEquippedArmor, user)); d.hp = Math.min(d.hp, stBaru.maxHp);
        const rarityLow = String(hasil.rarity || "").toLowerCase();
        const isLegendaryPlus = ["legendary", "legendary+", "mythic", "mythical", "secret", "not including scarcity"].some(r => rarityLow.includes(r));
        let notifGachaLagi = "";
        if (isLegendaryPlus) {
            const sisaScroll = getQty(scrollName);
            if (sisaScroll > 0) {
                notifGachaLagi = `\n\n✨ *DAPET LEGENDARY+!*\nMau gacha lagi? Ketik:\n*.use ${kind} scroll*\nSisa scroll lu: ${sisaScroll}x`;
            } else {
                notifGachaLagi = `\n\n✨ *DAPET LEGENDARY+!*\nMau gacha lagi? Lu udah gak punya ${scrollName}.\nCraft lagi: *.craft ${kind}*`;
            }
        }
        save(); return send("🎲 *GACHA BERHASIL!* *" + hasil.name + "* [" + hasil.rarity + "]\nDari: " + before + "\n" + hasil.desc + " | HP " + fmtMult(hasil.hp) + " | ATK " + fmtMult(hasil.atk) + " | DEF " + fmtMult(hasil.def) + " | SPD " + fmtMult(hasil.spd) + " | CRIT +" + (hasil.crit * 100).toFixed(1) + "%" + notifGachaLagi);
    }
    if (sub === "craft") {
        ensureProfile(user); if (!user.wp) user.wp = { bag: [], nextUid: 1 }; if (!user.armor) user.armor = { bag: [], nextUid: 1 }; if (!Array.isArray(user.wp.bag)) user.wp.bag = []; if (!Array.isArray(user.armor.bag)) user.armor.bag = []; if (!user.inventory) user.inventory = {};
        const UNLOCK_COST = 1000000000000000n; const SCROLL_COST = 1000000000000000000000n;
        const isMythic = (item) => { const w = WEAPONS.find(x => x.id === item.wid); return w && String(w.rarity || "").toLowerCase() === "mythic"; };
        const firstArg = String(a[0] || "").toLowerCase(); const secondArg = String(a[1] || "").toLowerCase();
        // ===== FIX: .craft scroll sekarang ada list race + class =====
        if (firstArg === "scroll") {
            const getQty = (name) => { const v = user.inventory[name]; if (typeof v === "number") return v; if (v && typeof v === "object") return Number(v.qty ?? v.jumlah ?? 0) || 0; return 0; };
            const header = "📜 *SCROLL*\nUnlock: " + (user.scrollUnlocked ? "✅ Udah kebuka" : "🔒 Belum kebuka") + "\nRace lu: " + (user.race || "Belum reborn") + " | Class lu: " + (user.class || "Belum reborn") + "\nPunya: Race Scroll " + getQty("Race Scroll") + "x | Class Scroll " + getQty("Class Scroll") + "x\nMoney: " + fmtNum(user.money) + "\n\n*Cara:*\n.craft unlock scroll - buka (Lv.50 + 1 Kuadriliun + 1 Weapon Mythic)\n.craft race [jml/all] - craft Race Scroll (1 Quintiliun / pcs)\n.craft class [jml/all] - craft Class Scroll (1 Quintiliun / pcs)\n.use race scroll - gacha race\n.use class scroll - gacha class\n\n";
            if (secondArg === "race") { save(); return send(header + raceListText() + "\n\nLihat class: *.craft scroll class*"); }
            if (secondArg === "class") { save(); return send(header + classListText() + "\n\nLihat race: *.craft scroll race*"); }
            // default: race + class, dipisah read-more biar ga kepanjangan di WA
            const READ_MORE = "\n" + "\u200B\u200E".repeat(2500) + "\n";
            save(); return send(header + raceListText() + READ_MORE + "\n" + classListText() + "\n\nLihat pisah: *.craft scroll race* / *.craft scroll class*");
        }
        if (firstArg === "unlock") { if (getLv(user) < 50) { save(); return send("[X] Butuh Lv.50"); } if (user.scrollUnlocked) { save(); return send("[DONE] Scroll udah ke-unlock."); } if (toBig(user.money || 0) < UNLOCK_COST) { save(); return send("[X] Butuh 1 Kuadriliun"); } const mythIdx = user.wp.bag.findIndex(isMythic); if (mythIdx === -1) { save(); return send("[X] Butuh 1 Weapon Mythic."); } const korban = user.wp.bag[mythIdx]; const korbanName = WEAPONS.find(x => x.id === korban.wid)?.name || "Weapon Mythic"; if (user.wp.equippedRight === korban.uid) user.wp.equippedRight = null; if (user.wp.equippedLeft === korban.uid) user.wp.equippedLeft = null; subMoney(user, UNLOCK_COST); user.wp.bag.splice(mythIdx, 1); user.scrollUnlocked = true; save(); return send("[UNLOCK] *SCROLL TERBUKA!* -" + korbanName); }
        if (firstArg === "race" || firstArg === "class") { const isRace = firstArg === "race"; const scrollName = isRace ? "Race Scroll" : "Class Scroll"; if (!user.scrollUnlocked) { save(); return send("[LOCK] Buka dulu: *.craft unlock scroll*"); } if (getLv(user) < 50) { save(); return send("[X] Butuh Lv.50"); } let qty = 1; if (!secondArg) qty = 1; else if (["all", "max", "semua", "gas"].includes(secondArg)) { qty = Number(toBig(user.money || 0) / SCROLL_COST); if (qty <= 0) { save(); return send("[X] Money kurang"); } if (qty > 1000) qty = 1000; } else if (secondArg === "stack") qty = 99; else if (/^x\d+$/i.test(secondArg)) qty = parseInt(secondArg.slice(1)); else if (/^\d+$/.test(secondArg)) qty = parseInt(secondArg); else { save(); return send("❌ Jumlah gak valid."); } if (qty < 1 || qty > 1000) { save(); return send("❌ Min 1, max 1000."); } const totalCost = SCROLL_COST * BigInt(qty); if (toBig(user.money || 0) < totalCost) { save(); return send("[X] Money kurang. Kebeli " + Number(toBig(user.money || 0) / SCROLL_COST) + "x"); } subMoney(user, totalCost); const cur = user.inventory[scrollName]; const beforeQty = typeof cur === "number" ? cur : (cur && typeof cur === "object" ? (Number(cur.qty ?? cur.jumlah ?? 0) || 0) : 0); const afterQty = beforeQty + qty; if (typeof cur === "number") user.inventory[scrollName] = afterQty; else if (cur && typeof cur === "object") user.inventory[scrollName] = { ...cur, qty: afterQty, jumlah: afterQty }; else user.inventory[scrollName] = afterQty; save(); return send("[DONE] *CRAFT x" + qty + "!* Dapet " + qty + "x " + scrollName + " (total " + afterQty + "x)"); }
        const MAT_LIST = Object.keys(MATERIAL_PRICE); const READ_MORE = "\n" + "\u200B\u200E".repeat(2500) + "\n";
        if (!a.length) { let txt = "🔨 *CRAFT*\nCara: .craft <noMat> <jml>\nContoh: .craft 10 2 9 1\nScroll: .craft scroll\n"; txt += READ_MORE; txt += "\n*LIST MAT:*\n"; MAT_LIST.forEach((name, i) => { txt += `${i + 1}. ${name} - ${MATERIAL_PRICE[name].toLocaleString("id-ID")} / pcs - Punya: ${matTotal(d, name)}x\n`; }); save(); return send(txt); }
        let nums = [...a].map(String); if (nums.length && nums[nums.length - 1].toLowerCase() === "ya") nums.pop(); let repeat = 1; if (nums.length && /^x\d+$/i.test(nums[nums.length - 1])) { repeat = parseInt(nums.pop().slice(1)); } if (repeat < 1 || repeat > 20) { save(); return send("❌ Max x20."); } if (nums.length % 2 !== 0 || nums.length === 0 || nums.length > 6) { save(); return send("❌ Format salah! .craft 10 2 9 1"); }
        const inputs = []; for (let i = 0; i < nums.length; i += 2) { const no = parseInt(nums[i]); const qtyRaw = String(nums[i + 1]).toLowerCase(); if (!no || no < 1 || no > MAT_LIST.length) { save(); return send("❌ Nomor mat gak ada."); } const matName = MAT_LIST[no - 1]; if (inputs.find(x => x.mat === matName)) { save(); return send("❌ Mat jangan dobel."); } let qty; if (["all", "max", "stack", "semua"].includes(qtyRaw)) { qty = matTotal(d, matName); if (qty <= 0) { save(); return send("❌ " + matName + " lu 0x"); } } else { qty = parseInt(qtyRaw); if (!qty || qty <= 0) { save(); return send("❌ Jumlah gak valid."); } } const needTotal = qty * repeat; if (matTotal(d, matName) < needTotal) { save(); return send("❌ " + matName + " kurang! Butuh " + needTotal + "x, punya " + matTotal(d, matName) + "x"); } inputs.push({ mat: matName, qty, needTotal, price: MATERIAL_PRICE[matName] }); }
        const totalHargaPerCraft = inputs.reduce((acc, x) => acc + x.qty * x.price, 0); const bayarPerCraft = Math.ceil(totalHargaPerCraft * 0.90); const totalHarga = totalHargaPerCraft * repeat; const bayar = bayarPerCraft * repeat; const moneyNow = toBig(String(user.money || 0).replace(/\./g, "").replace(/,/g, "")); if (moneyNow < BigInt(bayar)) { save(); return send("❌ Money kurang!"); } subMoney(user, bayar); const potongLog = []; for (const x of inputs) { const sebelum = matTotal(d, x.mat); const terpotong = removeMat(d, x.mat, x.needTotal); const sesudah = matTotal(d, x.mat); potongLog.push({ mat: x.mat, qty: x.needTotal, perCraft: x.qty, sebelum, sesudah, terpotong }); } const gagal = potongLog.find(p => p.terpotong !== p.qty); if (gagal) { for (const p of potongLog) if (p.terpotong > 0) addMat(d, p.mat, p.terpotong); addMoney(user, bayar); save(); return send("❌ Gagal potong mat. Dibatalin."); }
        const pool = [...WEAPONS.map(w => ({ ...w, _kind: "weapon" })), ...ARMORS.map(a => ({ ...a, _kind: "armor" }))]; const eligible = pool.filter(x => Number(x.price) <= totalHargaPerCraft); if (!eligible.length) { for (const p of potongLog) addMat(d, p.mat, p.qty); addMoney(user, bayar); save(); return send("❌ Total per craft kekecilan! Minimal 400."); } const maxPrice = Math.max(...eligible.map(x => Number(x.price))); const topTier = eligible.filter(x => Number(x.price) >= maxPrice * 0.5); const matTxt = potongLog.map(p => `• ${p.mat} ${p.sebelum}x -> ${p.sesudah}x (-${p.terpotong}x)`).join("\n"); const hasilList = []; for (let r = 0; r < repeat; r++) { const hasil = topTier[Math.floor(Math.random() * topTier.length)]; if (hasil._kind === "weapon") { if (user.wp.bag.length >= 50) break; if (!user.wp.nextUid) user.wp.nextUid = user.wp.bag.length + 1; user.wp.bag.push({ uid: user.wp.nextUid++, wid: hasil.id, upg: 0, dur: hasil.dur }); hasilList.push(`⚔️ *${hasil.name}* [${hasil.rarity}]`); } else { if (user.armor.bag.length >= 50) break; if (!user.armor.nextUid) user.armor.nextUid = user.armor.bag.length + 1; user.armor.bag.push({ uid: user.armor.nextUid++, aid: hasil.id, upg: 0, dur: hasil.dur }); hasilList.push(`🛡️ *${hasil.name}* [${hasil.rarity}]`); } } save(); return send(`✅ *CRAFT BERHASIL x${repeat}!*\n\n${hasilList.map((h, i) => `${i + 1}. ${h}`).join("\n")}\n\nMat kepotong:\n${matTxt}\n💰 Bayar: -${bayar.toLocaleString("id-ID")}`);
    }
    if (["mat", "material"].includes(sub)) { const keys = Object.keys(d.materials).filter(k => (d.materials[k] || 0) > 0).sort((a, b) => { const ba = baseMatName(a), bb = baseMatName(b); if (ba !== bb) return ba.localeCompare(bb); const na = a === ba ? 1 : parseInt(a.split("#")[1]) || 1; const nb = b === bb ? 1 : parseInt(b.split("#")[1]) || 1; return na - nb; }); const rows = keys.map((n, i) => (i + 1) + ". " + baseMatName(n) + " " + d.materials[n] + "x"); save(); if (!rows.length) return send("[BOX] Belum punya material."); return send("[BOX] *MATERIAL* (Slot: " + keys.length + "/" + MAX_MAT_SLOTS + ")\n\n" + rows.join("\n")); }
    if (sub === "jualmat") { const q = a.join(" ").toLowerCase().trim(); if (!q) { save(); return send("Contoh: *.d jualmat tulang 5* / *.d jualmat all*"); } if (q === "all") { let total = 0; for (const [n, c] of Object.entries(d.materials)) { total += matPrice(n) * c; } if (!total) { save(); return send("[BOX] Gak ada material."); } d.materials = {}; addMoney(user, total); save(); return send("Semua material terjual! +" + fmtNum(total) + " money"); } const parts = q.split(/\s+/); const last = parseInt(parts[parts.length - 1]); const qty = Number.isInteger(last) && parts.length > 1 ? last : null; const nameQ = (qty ? parts.slice(0, -1) : parts).join(" "); const base = Object.keys(d.materials).map(baseMatName).find(b => b.toLowerCase().includes(nameQ)); if (!base || matTotal(d, base) <= 0) { save(); return send("[X] Material itu gak ada."); } const totalPunya = matTotal(d, base); const jml = Math.min(qty || totalPunya, totalPunya); const gold = matPrice(base) * jml; removeMat(d, base, jml); addMoney(user, gold); save(); return send("Jual " + base + " x" + jml + "\n+" + fmtNum(gold) + " money"); }
    if (["makan", "eat"].includes(sub)) {
        const inv = user.inventory || {}; const qtyOf = (v) => (typeof v === "number" ? v : Number(v?.qty ?? v?.jumlah ?? 0)) || 0; const healOf = (name) => getHealByName(name); const stamOf = (name) => getStaminaByName(name); const foods = Object.keys(inv).filter((k) => qtyOf(inv[k]) > 0 && (healOf(k) > 0 || stamOf(k) > 0)); const nameQ = a.filter((x) => !/^\d+$/.test(x)).join(" ").toLowerCase();
        if (!nameQ) { if (!foods.length) { save(); return send("[FOOD] Gak punya makanan. Beli di *.shop*"); } save(); return send("[FOOD] *MAKANANMU*\n\n" + foods.map((k) => "- " + k + " x" + qtyOf(inv[k]) + " (+" + healOf(k) + " HP, +" + stamOf(k) + " Stamina)").join("\n") + "\nHP: " + d.hp + "/" + st.maxHp + "  ST: " + d.stamina + "/" + st.maxSt); }
        const key = foods.find((k) => k.toLowerCase().includes(nameQ)); if (!key) { save(); return send("[X] Makanan itu gak ada."); }
        if (d.hp > 0 && d.hp >= st.maxHp && d.stamina >= st.maxSt) { save(); return send("HP & Stamina masih penuh."); }
        const want = parseInt(a.find((x) => /^\d+$/.test(x))) || 1; const needHp = healOf(key) > 0 ? Math.ceil((st.maxHp - d.hp) / healOf(key)) : 0; const needSt = stamOf(key) > 0 ? Math.ceil((st.maxSt - d.stamina) / stamOf(key)) : 0; const need = Math.max(needHp, needSt, 1); const jml = Math.max(1, Math.min(want, qtyOf(inv[key]), need)); const heal = Math.min(st.maxHp - d.hp, healOf(key) * jml); const stamGain = Math.min(st.maxSt - d.stamina, stamOf(key) * jml); d.hp += heal; d.stamina += stamGain; const after = qtyOf(inv[key]) - jml; if (after <= 0) delete inv[key]; else if (typeof inv[key] === "number") inv[key] = after; else inv[key] = { ...inv[key], qty: after, jumlah: after }; user.inventory = inv; save(); return send("Kamu makan " + key + " x" + jml + "\n+ " + heal + " HP -> " + d.hp + "/" + st.maxHp + "\n+ " + stamGain + " Stamina -> " + d.stamina + "/" + st.maxSt);
    }
    save(); return send(statusText(user, d, st, wpn, arm));
}