import { RODS as MANCING_RODS } from "./mancing.js";
import { MATERIAL_VALUE } from "./enemy.js";
import fs from "fs";
import path from "path";

const norm = (s = "") => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const baca = "\u200e".repeat(4000);

const MAX_FOOD_PER_SLOT = 99;
const MAX_FOOD_SLOTS = 15;
const baseFoodName = (k) => String(k || "").replace(/\s*#\d+$/, "");

const MAX_MAT_PER_SLOT = 99;
const MAX_MAT_SLOTS = 15;
const baseMatName = (k) => String(k || "").replace(/\s*#\d+$/, "");
const matPrice = (k) => MATERIAL_VALUE[baseMatName(k)] || MATERIAL_VALUE[k] || 1;
const countMatSlots = (mats) => Object.keys(mats || {}).filter(k => (mats[k] || 0) > 0).length;
const matTotal = (mats, base) => Object.keys(mats || {}).filter(k => baseMatName(k) === base).reduce((a, k) => a + (mats[k] || 0), 0);
const normalizeMat = (mats, base) => {
    let total = matTotal(mats, base);
    for (const k of Object.keys(mats || {})) if (baseMatName(k) === base) delete mats[k];
    if (total <= 0) return;
    let idx = 1;
    while (total > 0) {
        const q = Math.min(total, MAX_MAT_PER_SLOT);
        mats[idx === 1 ? base : `${base} #${idx}`] = q;
        total -= q;
        idx++;
    }
};
const removeMatSlot = (mats, base, qty) => {
    const total = matTotal(mats, base);
    const ambil = Math.min(qty, total);
    if (ambil <= 0) return 0;
    let sisaAmbil = ambil;
    const stacks = Object.keys(mats || {}).filter(k => baseMatName(k) === base && (mats[k] || 0) > 0).sort((a, b) => {
        const na = a === base ? 1 : parseInt(a.split("#")[1]) || 1;
        const nb = b === base ? 1 : parseInt(b.split("#")[1]) || 1;
        return na - nb;
    });
    for (const k of stacks) {
        if (sisaAmbil <= 0) break;
        const kurang = Math.min(sisaAmbil, mats[k]);
        mats[k] -= kurang;
        sisaAmbil -= kurang;
        if (mats[k] <= 0) delete mats[k];
    }
    normalizeMat(mats, base);
    return ambil;
};
const addMatSlot = (mats, base, qty) => {
    let sisa = qty, masuk = 0;
    const stacks = Object.keys(mats || {}).filter(k => baseMatName(k) === base && (mats[k] || 0) > 0).sort((a, b) => {
        const na = a === base ? 1 : parseInt(a.split("#")[1]) || 1;
        const nb = b === base ? 1 : parseInt(b.split("#")[1]) || 1;
        return na - nb;
    });
    for (const k of stacks) {
        if (sisa <= 0) break;
        const bisa = MAX_MAT_PER_SLOT - (mats[k] || 0);
        if (bisa <= 0) continue;
        const msk = Math.min(sisa, bisa);
        mats[k] += msk; sisa -= msk; masuk += msk;
    }
    let idx = stacks.length ? Math.max(...stacks.map(k => k === base ? 1 : parseInt(k.split("#")[1]) || 1)) + 1 : 1;
    if (!mats[base] && !stacks.length) idx = 1;
    while (sisa > 0) {
        if (countMatSlots(mats) >= MAX_MAT_SLOTS) break;
        const key = idx === 1 ? base : `${base} #${idx}`;
        if (mats[key]) { idx++; continue; }
        const msk = Math.min(sisa, MAX_MAT_PER_SLOT);
        mats[key] = msk; sisa -= msk; masuk += msk; idx++;
    }
    return { masuk, sisa };
};

// ===== FIX: BANGUN DAFTAR YANG SAMA PERSIS KAYAK .inv =====
const qtyOfInv = (v) => (typeof v === "number" ? v : Number(v?.qty ?? v?.jumlah ?? v?.count ?? 0)) || 0;
function buildInvList(user) {
    const list = [];
    const wpBag = user?.wp?.bag || [];
    for (const inst of wpBag) {
        list.push({ kind: "weapon", name: inst?.name || inst?.customName || `Senjata ${inst?.wid}`, qty: 1, inst });
    }
    const inv = user?.inventory || {};
    for (const k of Object.keys(inv)) {
        const q = qtyOfInv(inv[k]);
        if (q <= 0) continue;
        list.push({ kind: "food", name: baseFoodName(k), key: k, qty: q });
    }
    const mats = user?.dungeon?.materials || {};
    const bases = [...new Set(Object.keys(mats).map(baseMatName))].filter(b => matTotal(mats, b) > 0).sort((a, b) => a.localeCompare(b));
    for (const base of bases) {
        list.push({ kind: "material", name: base, qty: matTotal(mats, base) });
    }
    const fishInv = user?.mancing?.inventory || {};
    for (const k of Object.keys(fishInv)) {
        const q = qtyOfInv(fishInv[k]);
        if (q <= 0) continue;
        list.push({ kind: "fish", name: k, qty: q });
    }
    return list;
}
const matByName = (nameQ) => {
    const q = String(nameQ || "").toLowerCase().trim();
    if (!q) return null;
    return Object.keys(MATERIAL_VALUE).find(b => b.toLowerCase() === q || b.toLowerCase().includes(q) || q.includes(b.toLowerCase())) || null;
};

// ===== SHOPM - 7 ITEM RANDOM TIAP 15 MENIT, STOK UNLIMITED =====
const SHOPM_ROTATE_MS = 15 * 60 * 1000;
const SHOPM_STOCK_FILE = "./database/shopm_stock.json";
const SHOPM_DISPLAY_COUNT = 7;
const SHOPM_MAX_STOCK = {
    "Tulang Rapuh": 99999, "Besi Karat": 99999, "Kain Lusuh": 99999, "Inti Raja Tulang": 99999,
    "Benang Laba-laba": 99999, "Taring Racun": 99999, "Sayap Kelelawar": 99999, "Mahkota Ratu Laba": 99999,
    "Lumut Beracun": 99999, "Kulit Katak": 99999, "Inti Rawa": 99999, "Taring Hydra": 99999,
    "Bara Api": 99999, "Batu Magma": 99999, "Tanduk Imp": 99999, "Segel Penjaga Api": 99999,
    "Kristal Es": 99999, "Bulu Serigala Salju": 99999, "Sisik Naga Es": 99999, "Jantung Naga Es": 99999,
};
function shopmSeededRandom(seed) {
    let a = seed >>> 0;
    return () => {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function rollShopmStock(period) {
    const rand = shopmSeededRandom(period * 7919 + 99);
    const all = Object.keys(MATERIAL_VALUE);
    const shuffled = [...all];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const items = shuffled.slice(0, SHOPM_DISPLAY_COUNT);
    const stock = {};
    for (const name of items) {
        stock[name] = 99999;
    }
    return { items, stock };
}
const readShopmStock = () => {
    try {
        if (!fs.existsSync(SHOPM_STOCK_FILE)) return null;
        return JSON.parse(fs.readFileSync(SHOPM_STOCK_FILE, "utf-8"));
    } catch { return null; }
};
const writeShopmStock = (obj) => {
    try {
        fs.mkdirSync(path.dirname(SHOPM_STOCK_FILE), { recursive: true });
        fs.writeFileSync(SHOPM_STOCK_FILE, JSON.stringify(obj, null, 2));
    } catch {}
};
const getShopmStock = () => {
    const now = Date.now();
    const period = Math.floor(now / SHOPM_ROTATE_MS);
    let data = readShopmStock();
    if (!data || data.period !== period || !Array.isArray(data.items) || data.items.length !== SHOPM_DISPLAY_COUNT) {
        const { items, stock } = rollShopmStock(period);
        data = { period, lastRestock: period * SHOPM_ROTATE_MS, items, stock };
        writeShopmStock(data);
        return { ...data, baruRandom: true };
    }
    return { ...data, baruRandom: false };
};
const sisaGantiStok = () => {
    const period = Math.floor(Date.now() / SHOPM_ROTATE_MS);
    const next = (period + 1) * SHOPM_ROTATE_MS;
    return Math.max(0, next - Date.now());
};
const sisaRestockMat = () => sisaGantiStok();
const fmtSisaRestock = (ms) => {
    const mnt = Math.floor(ms / 60000);
    const dtk = Math.floor((ms % 60000) / 1000);
    if (mnt <= 0) return `${dtk} detik`;
    return `${mnt} mnt ${dtk} dtk`;
};

const toBig = (v) => {
    try {
        if (typeof v === "bigint") return v;
        if (v == null || v === "") return 0n;
        let s = String(v).trim().toLowerCase().replace(/,/g, "").replace(/_/g, "");
        if (s.includes("e")) {
            const [man, exp] = s.split("e");
            const e = parseInt(exp);
            const parts = man.split(".");
            const digits = (parts[0] + (parts[1] || "")).replace(/^0+/, "") || "0";
            const shift = e - (parts[1]?.length || 0);
            if (shift >= 0) return BigInt(digits + "0".repeat(shift));
            if (digits.length + shift <= 0) return 0n;
            return BigInt(digits.slice(0, digits.length + shift));
        }
        if (s.includes(".")) s = s.split(".")[0];
        return BigInt(s.replace(/[^0-9-]/g, "") || "0");
    } catch { return 0n; }
};
const fromBig = (b) => b <= 9007199254740991n ? Number(b) : b.toString();
const fmt = (n) => {
    const b = toBig(n);
    const neg = b < 0n;
    const s = (neg ? -b : b).toString();
    if (s.length <= 18) return (neg ? "-" : "") + s.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (neg ? "-" : "") + `${s[0]}.${s.slice(1, 3).replace(/0+$/, "")}e+${s.length - 1}`;
};
const getMoney = (u) => toBig(u.money || 0);
const addMoney = (u, amt) => { u.money = fromBig(getMoney(u) + toBig(amt)); };
const subMoney = (u, amt) => { u.money = fromBig(getMoney(u) - toBig(amt)); };

export const HOUSES = [
    { id: "gubuk",      name: "🛖 Gubuk",           price: 500000,            bonus: 0 },
    { id: "kontrakan",  name: "🏠 Kontrakan",       price: 5000000,           bonus: 5 },
    { id: "rumah",      name: "🏡 Rumah Sederhana", price: 50000000,          bonus: 10 },
    { id: "villa",      name: "🏘️ Villa",           price: 500000000,         bonus: 15 },
    { id: "apartemen",  name: "🏢 Apartemen Mewah",  price: 5000000000,        bonus: 20 },
    { id: "istana_kecil", name: "🏰 Istana Kecil",   price: 50000000000,       bonus: 30 },
    { id: "istana",     name: "👑 Istana",           price: 100000000000000,  bonus: 40 },
    { id: "mansion",    name: "💎 Mansion",         price: 1000000000000000, bonus: 50 },
];
export const getHouse = (u) => HOUSES.find(h => h.id === (u?.house?.id || u?.rumah)) || null;
export const getHouseBonus = (u) => getHouse(u)?.bonus || 0;
const findHouse = (q) => {
    if (!q) return null;
    const s = norm(q);
    if (/^\d+$/.test(s)) return HOUSES[parseInt(s) - 1] || null;
    return HOUSES.find(h => norm(h.id) === s || norm(h.name) === s || norm(h.name).includes(s));
};

// BOOST EXP DIHAPUS TOTAL - EXP_BOOSTS / getExpBoost / getExpMultiplier / getExpBoostSisa / hasPendingExpAll dihapus

export const ROD_ORDER = ["kayu", "bambu", "besi", "carbon", "legenda"];
export const RODS = MANCING_RODS;
export function resolveRodKey(input) {
    if (!input) return null;
    const raw = String(input).trim().toLowerCase();
    if (/^\d+$/.test(raw)) return ROD_ORDER[parseInt(raw) - 1] || null;
    const n = norm(raw);
    for (const key of ROD_ORDER) {
        const r = MANCING_RODS[key];
        if (!r) continue;
        if (norm(key) === n) return key;
        if (norm(r.id) === n) return key;
        if (norm(r.name) === n) return key;
    }
    for (const key of ROD_ORDER) {
        const r = MANCING_RODS[key];
        if (norm(r.id).includes(n) || norm(r.name).includes(n) || n.includes(norm(r.id))) return key;
    }
    return null;
}
export const getRodKey = (u) => {
    const r = u?.mancing?.rod;
    if (typeof r === "string" && MANCING_RODS[r]) return r;
    if (r?.id && MANCING_RODS[r.id]) return r.id;
    if (r?.key && MANCING_RODS[r.key]) return r.key;
    if (typeof u?.rod === "string" && MANCING_RODS[u.rod]) return u.rod;
    return "kayu";
};
export const getRod = (u) => MANCING_RODS[getRodKey(u)] || MANCING_RODS.kayu;
export const getRodBonus = (u) => getRod(u)?.baseChance || 0;
function renderRodShop(user) {
    const curKey = getRodKey(user);
    const cur = MANCING_RODS[curKey];
    let t = `🎣 *SHOP ROD*\n\nRod used: *${cur.name}*\nMoney: Rp ${fmt(user.money)}\n${baca}\n`;
    ROD_ORDER.forEach((key, i) => {
        const r = MANCING_RODS[key];
        const isMine = key === curKey;
        t += `${i + 1}. ${r.name}\n   💰 Rp ${fmt(r.price)} | ❤️ Dur ${r.maxDur} | 🍀 +${r.baseChance}% Chance | ⚡ +${r.baseSpeed}% Speed | ⏳ ${r.baseCd / 1000}s CD\n   ${isMine ? "✅ DIPAKE" : `Reply: ${i + 1}`}\n\n`;
    });
    t += `Reply pesan ini pake nomor rod.\nContoh reply: *2*`;
    return t;
}
function buyRod(sock, from, m, user, senderNumber, updateUserData, input) {
    const key = resolveRodKey(input);
    if (!key) return sock.sendMessage(from, { text: `❌ Rod "${input}" gak ada!` }, { quoted: m });
    const rod = MANCING_RODS[key];
    const curKey = getRodKey(user);
    if (curKey === key) return sock.sendMessage(from, { text: "❌ Itu rod yang lagi lu pake." }, { quoted: m });
    if (toBig(user.money) < BigInt(rod.price)) return sock.sendMessage(from, { text: `❌ Duit kurang!\nButuh: Rp ${fmt(rod.price)}\nDuit lu: Rp ${fmt(user.money)}` }, { quoted: m });
    const man = { ...(user.mancing || {}), rod: key, durability: rod.maxDur, upCh: 0, upSp: 0, upCd: 0, lastMancing: user.mancing?.lastMancing || 0, totalFish: user.mancing?.totalFish || 0, inventory: user.mancing?.inventory || {}, invSlots: user.mancing?.invSlots ?? 15 };
    updateUserData(senderNumber, { money: fromBig(toBig(user.money) - BigInt(rod.price)), mancing: man });
    return sock.sendMessage(from, { text: `🎉 *BERHASIL BELI ${rod.name}!*\n\n💰 Bayar: Rp ${fmt(rod.price)}\n❤️ Durability full: ${rod.maxDur}/${rod.maxDur}\n🍀 Chance +${rod.baseChance}% | ⚡ Speed +${rod.baseSpeed}%\n⚠️ Upgrade ke-reset ke +0%\n\nGas: *.mancing*` }, { quoted: m });
}

export const LP_ITEMS = [
    { id: "onigiri",        name: "🍙 Onigiri",        price: 1500,       lp: 3,   heal: 40,   stamina: 10 },
    { id: "nasi_goreng",    name: "🍛 Nasi Goreng",    price: 2500,       lp: 5,   heal: 60,   stamina: 19 },
    { id: "dango",          name: "🍡 Dango",          price: 3000,       lp: 6,   heal: 70,   stamina: 23 },
    { id: "ramen",          name: "🍜 Ramen",          price: 5000,       lp: 8,   heal: 130,  stamina: 32 },
    { id: "sushi",          name: "🍣 Sushi",          price: 10000,      lp: 12,  heal: 200,  stamina: 43 },
    { id: "bento",          name: "🍱 Bento",          price: 12000,      lp: 18,  heal: 320,  stamina: 55 },
    { id: "kue",            name: "🍰 Kue",            price: 15000,      lp: 20,  heal: 500,  stamina: 67 },
    { id: "coklat",         name: "🍫 Coklat",         price: 5000,       lp: 10,  heal: 80,   stamina: 56 },
    { id: "bunga",          name: "🌹 Buket Bunga",    price: 7500,       lp: 15,  heal: 0,    stamina: 0 },
    { id: "boneka",         name: "🧸 Boneka",         price: 15000,      lp: 25,  heal: 0,    stamina: 0 },
    { id: "parfum",         name: "💐 Parfum",         price: 25000,      lp: 35,  heal: 0,    stamina: 0 },
    { id: "cincin_emas",    name: "💍 Cincin Emas",    price: 50000,      lp: 50,  heal: 0,    stamina: 0 },
    { id: "kalung_emas",    name: "📿 Kalung Emas",    price: 80000,      lp: 70,  heal: 0,    stamina: 0 },
    { id: "kalung_berlian", name: "💎 Kalung Berlian", price: 150000,     lp: 100, heal: 0,    stamina: 0 },
    { id: "mahkota",        name: "👑 Mahkota",        price: 500000,     lp: 200, heal: 0,    stamina: 0 },
    { id: "mie_ayam",       name: "🍜 Mie Ayam",       price: 1000000000, lp: 750, heal: 1000, stamina: 1000 },
];
export const FOOD_HEAL = Object.fromEntries(LP_ITEMS.filter(i => i.heal > 0).map(i => [i.id, i.heal]));
export const FOOD_STAMINA = Object.fromEntries(LP_ITEMS.filter(i => i.stamina > 0).map(i => [i.id, i.stamina]));
export const findItemByName = (name) => {
    if (!name) return null;
    const s = norm(name);
    if (!s) return null;
    let it = LP_ITEMS.find(i => norm(i.id) === s || norm(i.name) === s);
    if (it) return it;
    const candidates = LP_ITEMS.filter(i => norm(i.id).includes(s) || norm(i.name).includes(s) || s.includes(norm(i.id)));
    if (!candidates.length) return null;
    candidates.sort((a, b) => norm(b.id).length - norm(a.id).length);
    return candidates[0];
};
export const getHealByName = (name) => findItemByName(name)?.heal || 0;
export const getStaminaByName = (name) => findItemByName(name)?.stamina || 0;
export const getLpItemByName = findItemByName;
const findLpItem = (q) => {
    if (!q) return null;
    const s = String(q).trim();
    if (/^\d+$/.test(s)) return LP_ITEMS[parseInt(s) - 1] || null;
    return findItemByName(s);
};
const qtyOf = (v) => (typeof v === "number" ? v : Number(v?.qty ?? v?.jumlah ?? v?.count ?? 0)) || 0;
const setQty = (inv, key, qty) => {
    if (qty <= 0) { delete inv[key]; return; }
    if (inv[key] && typeof inv[key] === "object") inv[key] = { ...inv[key], qty, jumlah: qty, count: qty };
    else inv[key] = qty;
};
const getInv = (u) => {
    if (!u.inventory || Array.isArray(u.inventory)) u.inventory = {};
    return u.inventory;
};
const countFoodSlots = (inv) => Object.keys(inv || {}).filter(k => qtyOf(inv[k]) > 0).length;
const foodTotal = (inv, base) => Object.keys(inv || {}).filter(k => baseFoodName(k) === base).reduce((a, k) => a + qtyOf(inv[k]), 0);
const normalizeFood = (inv, base) => {
    let total = foodTotal(inv, base);
    for (const k of Object.keys(inv)) if (baseFoodName(k) === base) delete inv[k];
    if (total <= 0) return;
    let idx = 1;
    while (total > 0) {
        const q = Math.min(total, MAX_FOOD_PER_SLOT);
        inv[idx === 1 ? base : `${base} #${idx}`] = q;
        total -= q;
        idx++;
    }
};
const addFoodSlot = (inv, base, qty) => {
    let sisa = qty, masuk = 0;
    const stacks = Object.keys(inv).filter(k => baseFoodName(k) === base && qtyOf(inv[k]) > 0).sort((a, b) => {
        const na = a === base ? 1 : parseInt(a.split("#")[1]) || 1;
        const nb = b === base ? 1 : parseInt(b.split("#")[1]) || 1;
        return na - nb;
    });
    for (const k of stacks) {
        if (sisa <= 0) break;
        const bisa = MAX_FOOD_PER_SLOT - qtyOf(inv[k]);
        if (bisa <= 0) continue;
        const m = Math.min(sisa, bisa);
        setQty(inv, k, qtyOf(inv[k]) + m);
        sisa -= m; masuk += m;
    }
    let idx = stacks.length ? Math.max(...stacks.map(k => k === base ? 1 : parseInt(k.split("#")[1]) || 1)) + 1 : 1;
    if (!inv[base] && !stacks.length) idx = 1;
    while (sisa > 0) {
        if (countFoodSlots(inv) >= MAX_FOOD_SLOTS) break;
        const key = idx === 1 ? base : `${base} #${idx}`;
        if (inv[key]) { idx++; continue; }
        const m = Math.min(sisa, MAX_FOOD_PER_SLOT);
        inv[key] = m;
        sisa -= m; masuk += m;
        idx++;
    }
    return { masuk, sisa };
};
const removeFoodSlot = (inv, base, qty) => {
    const total = foodTotal(inv, base);
    const ambil = Math.min(qty, total);
    if (ambil <= 0) return 0;
    let sisaAmbil = ambil;
    const stacks = Object.keys(inv).filter(k => baseFoodName(k) === base && qtyOf(inv[k]) > 0).sort((a, b) => {
        const na = a === base ? 1 : parseInt(a.split("#")[1]) || 1;
        const nb = b === base ? 1 : parseInt(b.split("#")[1]) || 1;
        return na - nb;
    });
    for (const k of stacks) {
        if (sisaAmbil <= 0) break;
        const kurang = Math.min(sisaAmbil, qtyOf(inv[k]));
        setQty(inv, k, qtyOf(inv[k]) - kurang);
        sisaAmbil -= kurang;
    }
    normalizeFood(inv, base);
    return ambil;
};
const renderLpShop = (user) => {
    const inv = getInv(user);
    const slotNow = countFoodSlots(inv);
    let t = `🎁 *SHOP MAKANAN & HADIAH - Buat Pasangan*\n\nMoney lu: Rp ${fmt(user.money)}\nBonus rumah lu: +${getHouseBonus(user)}% LP\n📦 Slot makanan: ${slotNow}/${MAX_FOOD_SLOTS} (max 99/slot)\n${baca}\n`;
    LP_ITEMS.forEach((it, i) => {
        const healTxt = it.heal ? ` | ❤️ +${it.heal} HP` : "";
        const stamTxt = it.stamina ? ` | ⚡ +${it.stamina} Stamina` : "";
        t += `${i + 1}. ${it.name}\n   💰 Rp ${fmt(it.price)} | 💖 +${it.lp} LP${healTxt}${stamTxt}\n\n`;
    });
    t += `Reply pesan ini:\n• *3 100* = beli no 3 (Dango) x100\n• *3* = beli no 3 x1\n• *3 all* = beli no 3 semampunya duit (tapi tetep kena limit slot)\n\nAbis beli:\n• Kasih ke pasangan: *.gift coklat*\n• Makan sendiri: *.makan ramen*`;
    return t;
};

// ===== SHOPM =====
const renderMatShop = (user) => {
    const d = user?.dungeon || {};
    const mats = d.materials || {};
    const { items, stock, baruRandom } = getShopmStock();
    const rowsBeli = items.map((n, i) => {
        const v = matPrice(n);
        return `${i + 1}. ${n} — Jual: ${v} Money | Beli: ${v * 2}\n| Punya lu: ${matTotal(mats, n)}x\n`;
    });
    const invList = buildInvList(user);
    const rowsInv = invList.map((it, i) => {
        if (it.kind === "material") return `${i + 1}. ${it.name} (x${it.qty}) [Material] — Jual: ${matPrice(it.name)} Money`;
        if (it.kind === "weapon") return `${i + 1}. ${it.name} [Weapon] — bukan material`;
        if (it.kind === "food") return `${i + 1}. ${it.name} (x${it.qty}) [Makanan] — bukan material`;
        return `${i + 1}. ${it.name} (x${it.qty}) [${it.kind}] — bukan material`;
    }).join("\n");
    return `⛏️ *SHOP MATERIAL*\n\n💰 Money lu: ${fmt(user.money)}\n📦 Slot material: ${countMatSlots(mats)}/${MAX_MAT_SLOTS} (max 99/slot)\n🎲 Restock: ${baruRandom ? "BARU DIACAK!" : fmtSisaRestock(sisaGantiStok()) + " lagi ganti 7 item"} | Stok: ∞\n${baca}\n*🛒 BELI (cuma 7 item ini, random tiap 15 mnt):*\n${rowsBeli.join("\n")}\n\n*💰 JUAL — Pake nomor .inv yang SAMA (cek .inv dulu):*\n\nJual: *.shopm jual 1* (jual semua) / *.shopm jual 1 all* / *.shopm jual 1 2* (jual 2) / *.shopm jual all*\nBeli: *.shopm beli <no 1-7 dari list BELI> [jml]*\nReply pesan ini: *beli 1 5* / *jual 1* / *jual 1 all*`;
};
function doShopm(sock, from, m, user, senderNumber, updateUserData, subRaw, restRaw) {
    const d = user.dungeon || {};
    if (!d.materials) d.materials = {};
    const mats = d.materials;
    if (d.gold !== undefined) { addMoney(user, d.gold); delete d.gold; }
    if (d.dcr !== undefined) { addMoney(user, toBig(d.dcr) * 10000n); delete d.dcr; }
    const sub = String(subRaw || "").toLowerCase();
    if (!sub || sub === "list" || sub === "m" || sub === "menu") {
        return sock.sendMessage(from, { text: renderMatShop(user) }, { quoted: m });
    }
    if (sub === "jual" || sub === "sell" || sub === "jualmat") {
        const q = String(restRaw || "").toLowerCase().trim();
        if (!q) return sock.sendMessage(from, { text: "Contoh: *.shopm jual 18* (jual semua) / *.shopm jual 18 all* / *.shopm jual 18 2* / *.shopm jual tulang 5* / *.shopm jual all*\nNomornya SAMA kayak .inv, cek: *.inv*" }, { quoted: m });
        if (q === "all" || q === "semua") {
            let total = 0;
            for (const [n, c] of Object.entries(mats)) total += matPrice(n) * c;
            if (!total) return sock.sendMessage(from, { text: "📦 Gak ada material buat dijual." }, { quoted: m });
            d.materials = {}; addMoney(user, total);
            updateUserData(senderNumber, { dungeon: d, money: user.money });
            return sock.sendMessage(from, { text: `💰 Semua material terjual!\n💰 +${fmt(total)} Money (total ${fmt(user.money)})\n📦 Slot: 0/${MAX_MAT_SLOTS}` }, { quoted: m });
        }
        const parts = q.split(/\s+/);
        if (/^\d+$/.test(parts[0])) {
            const invList = buildInvList(user);
            const no = parseInt(parts[0]);
            const target = invList[no - 1];
            if (!target) return sock.sendMessage(from, { text: `❌ No.${no} gak ada di .inv lu.\nCek: *.inv*` }, { quoted: m });
            if (target.kind !== "material") {
                const hint = target.kind === "weapon" ? "Jual senjata pake: *.jual wp <no>* — tapi itu nomor .wp, bukan .inv" : target.kind === "food" ? "Makanan gak bisa dijual di .shopm. Makan: *.makan <nama>* / Gift: *.gift <nama>*" : "Item ini bukan material, gak bisa dijual di .shopm.";
                return sock.sendMessage(from, { text: `❌ No.${no} itu ${target.name} [${target.kind === "weapon" ? "Weapon" : target.kind === "food" ? "Makanan" : target.kind}], bukan Material.\n${hint}\nCek: *.inv*` }, { quoted: m });
            }
            const base = target.name;
            let qty = null;
            if (parts.length >= 2) {
                if (["all", "semua", "semuanya", "max"].includes(parts[1])) qty = matTotal(mats, base);
                else qty = parseInt(parts[1]) || 1;
            }
            if (matTotal(mats, base) <= 0) return sock.sendMessage(from, { text: `❌ ${base} stok 0. Cek: *.inv* / *.d mat*` }, { quoted: m });
            const jml = Math.min(qty || matTotal(mats, base), matTotal(mats, base));
            const gold = matPrice(base) * jml;
            removeMatSlot(mats, base, jml);
            addMoney(user, gold);
            updateUserData(senderNumber, { dungeon: d, money: user.money });
            return sock.sendMessage(from, { text: `💰 Jual ${base} x${jml} (No.${no} di .inv)\n💰 +${fmt(gold)} Money (total ${fmt(user.money)})\n?? Sisa ${base}: ${matTotal(mats, base)}x | Slot: ${countMatSlots(mats)}/${MAX_MAT_SLOTS}` }, { quoted: m });
        }
        let qty = null, base = null;
        if (parts.length >= 2 && ["all", "semua", "semuanya", "max"].includes(parts[parts.length - 1])) {
            base = matByName(parts.slice(0, -1).join(" "));
            qty = base ? matTotal(mats, base) : null;
        } else if (parts.length >= 2 && /^\d+$/.test(parts[parts.length - 1])) {
            qty = parseInt(parts[parts.length - 1]);
            base = matByName(parts.slice(0, -1).join(" "));
        } else {
            base = matByName(q);
        }
        if (!base || matTotal(mats, base) <= 0) return sock.sendMessage(from, { text: `❌ Material itu gak ada / stok 0. Cek: *.inv* / *.d mat*` }, { quoted: m });
        const jml = Math.min(qty || matTotal(mats, base), matTotal(mats, base));
        const gold = matPrice(base) * jml;
        removeMatSlot(mats, base, jml);
        addMoney(user, gold);
        updateUserData(senderNumber, { dungeon: d, money: user.money });
        return sock.sendMessage(from, { text: `💰 Jual ${base} x${jml}\n💰 +${fmt(gold)} Money (total ${fmt(user.money)})\n📦 Sisa ${base}: ${matTotal(mats, base)}x | Slot: ${countMatSlots(mats)}/${MAX_MAT_SLOTS}` }, { quoted: m });
    }
    if (sub === "beli" || sub === "buy") {
        const q = String(restRaw || "").toLowerCase().trim();
        if (!q) return sock.sendMessage(from, { text: "Contoh: *.shopm beli 1 5* / *.shopm beli tulang 5*" }, { quoted: m });
        const shopStock = getShopmStock();
        let nameQ = q, qty = 1;
        const parts = q.split(/\s+/);
        if (/^\d+$/.test(parts[0]) && parts.length >= 2) {
            const baseByNum = shopStock.items[parseInt(parts[0]) - 1];
            if (!baseByNum) return sock.sendMessage(from, { text: `❌ Nomor BELI cuma 1-${SHOPM_DISPLAY_COUNT} yang lagi tampil.\nCek: *.shopm*` }, { quoted: m });
            nameQ = baseByNum.toLowerCase(); qty = parseInt(parts[1]) || 1;
        } else if (/^\d+$/.test(parts[0]) && parts.length === 1) {
            const baseByNum = shopStock.items[parseInt(parts[0]) - 1];
            if (!baseByNum) return sock.sendMessage(from, { text: `❌ Nomor BELI cuma 1-${SHOPM_DISPLAY_COUNT} yang lagi tampil.` }, { quoted: m });
            nameQ = baseByNum.toLowerCase(); qty = 1;
        } else {
            const last = parseInt(parts[parts.length - 1]);
            if (Number.isInteger(last) && parts.length > 1) { qty = last; nameQ = parts.slice(0, -1).join(" "); }
        }
        const base = shopStock.items.find(b => b.toLowerCase() === nameQ || b.toLowerCase().includes(nameQ) || nameQ.includes(b.toLowerCase()));
        if (!base) {
            const allNames = shopStock.items.join(", ");
            return sock.sendMessage(from, { text: `❌ "${nameQ}" gak lagi tampil di toko.\nYang lagi tampil (7 item): ${allNames}\nTunggu ${fmtSisaRestock(sisaGantiStok())} lagi buat ganti stok.` }, { quoted: m });
        }
        const harga = matPrice(base) * 2 * qty;
        if (getMoney(user) < BigInt(harga)) return sock.sendMessage(from, { text: `❌ Money kurang! Butuh ${fmt(harga)} Money, lu punya ${fmt(user.money)}` }, { quoted: m });
        const { masuk, sisa } = addMatSlot(mats, base, qty);
        if (masuk <= 0) return sock.sendMessage(from, { text: `📦 Slot material penuh (${countMatSlots(mats)}/${MAX_MAT_SLOTS})! Money gak kepotong.` }, { quoted: m });
        const bayar = matPrice(base) * 2 * masuk;
        subMoney(user, bayar);
        updateUserData(senderNumber, { dungeon: d, money: user.money });
        const kurangTxt = sisa > 0 ? ` (${sisa}x gagal — slot penuh)` : "";
        return sock.sendMessage(from, { text: `🛒 Beli ${base} x${masuk}${kurangTxt}\n💰 -${fmt(bayar)} Money (sisa ${fmt(user.money)})\n📦 Stok ${base}: ${matTotal(mats, base)}x | Slot: ${countMatSlots(mats)}/${MAX_MAT_SLOTS}\n🏪 Stok toko ${base}: ∞ | 7 item baru diacak ${fmtSisaRestock(sisaGantiStok())} lagi` }, { quoted: m });
    }
    return sock.sendMessage(from, { text: "❌ Format: *.shopm* / *.shopm jual 18* / *.shopm jual 18 all* / *.shopm beli 1 5*" }, { quoted: m });
}

function doBuyLp(sock, from, m, user, senderNumber, updateUserData, nomor, qtyRaw) {
    const item = findLpItem(String(nomor));
    if (!item) return sock.sendMessage(from, { text: `❌ Nomor gak ada (1-${LP_ITEMS.length}).` }, { quoted: m });
    let qty = 1;
    if (String(qtyRaw || "").toLowerCase() === "all" || String(qtyRaw || "").toLowerCase() === "max") {
        qty = Number(toBig(user.money) / BigInt(item.price));
        if (qty <= 0) return sock.sendMessage(from, { text: `❌ Duit kurang buat ${item.name}.\nButuh: Rp ${fmt(item.price)}\nDuit lu: Rp ${fmt(user.money)}` }, { quoted: m });
    } else {
        qty = Math.max(1, parseInt(qtyRaw) || 1);
    }
    const inv = getInv(user);
    const { masuk } = (() => {
        let sisaSim = qty;
        let masukSim = 0;
        const stacks = Object.keys(inv).filter(k => baseFoodName(k) === item.name && qtyOf(inv[k]) > 0);
        for (const k of stacks) {
            const bisa = MAX_FOOD_PER_SLOT - qtyOf(inv[k]);
            const m = Math.min(sisaSim, Math.max(0, bisa));
            sisaSim -= m; masukSim += m;
        }
        const slotKosong = MAX_FOOD_SLOTS - countFoodSlots(inv);
        const bisaBaru = slotKosong * MAX_FOOD_PER_SLOT;
        const m2 = Math.min(sisaSim, Math.max(0, bisaBaru));
        masukSim += m2;
        return { masuk: masukSim };
    })();
    if (masuk <= 0) return sock.sendMessage(from, { text: `📦 *SLOT MAKANAN PENUH!* (${countFoodSlots(inv)}/${MAX_FOOD_SLOTS})\n\n${item.name} gak bisa masuk. Habisin / gift dulu: *.gift ${item.id}* / *.makan ${item.id}*` }, { quoted: m });
    if (masuk < qty) {
        const total = BigInt(item.price) * BigInt(masuk);
        if (toBig(user.money) < total) return sock.sendMessage(from, { text: `❌ Duit kurang!\nButuh: Rp ${fmt(total)} (${item.name} x${masuk})\nDuit lu: Rp ${fmt(user.money)}` }, { quoted: m });
        addFoodSlot(inv, item.name, masuk);
        updateUserData(senderNumber, { money: fromBig(toBig(user.money) - total), inventory: inv });
        return sock.sendMessage(from, { text: `🛒 *BERHASIL BELI (SEBAGIAN)!*\n\n${item.name} x${masuk} (minta ${qty}x, ${qty - masuk}x gagal — slot penuh ${countFoodSlots(inv)}/${MAX_FOOD_SLOTS})\n💰 Bayar: Rp ${fmt(total)} (cuma buat yang masuk)\n📦 Sekarang punya: ${foodTotal(inv, item.name)}x\n\nKasih: *.gift ${item.id}* • Makan: *.makan ${item.id}*` }, { quoted: m });
    }
    const total = BigInt(item.price) * BigInt(qty);
    if (toBig(user.money) < total) return sock.sendMessage(from, { text: `❌ Duit kurang!\nButuh: Rp ${fmt(total)} (${item.name} x${qty})\nDuit lu: Rp ${fmt(user.money)}\nMaksimal bisa beli: ${Number(toBig(user.money) / BigInt(item.price))}x` }, { quoted: m });
    addFoodSlot(inv, item.name, qty);
    updateUserData(senderNumber, { money: fromBig(toBig(user.money) - total), inventory: inv });
    return sock.sendMessage(from, { text: `🛒 *BERHASIL BELI!*\n\n${item.name} x${qty}\n💰 Bayar: Rp ${fmt(total)}\n📦 Sekarang punya: ${foodTotal(inv, item.name)}x | Slot: ${countFoodSlots(inv)}/${MAX_FOOD_SLOTS}\n\nKasih: *.gift ${item.id}* • Makan: *.makan ${item.id}*` }, { quoted: m });
}
function doBuyHome(sock, from, m, user, senderNumber, updateUserData, nomor) {
    const h = findHouse(String(nomor));
    if (!h) return sock.sendMessage(from, { text: `❌ Rumah gak ketemu.` }, { quoted: m });
    const curIdx = user.house ? HOUSES.findIndex(x => x.id === user.house.id) : -1;
    const newIdx = HOUSES.findIndex(x => x.id === h.id);
    if (newIdx === curIdx) return sock.sendMessage(from, { text: `❌ Itu rumah yang lagi lu tempatin.` }, { quoted: m });
    if (newIdx < curIdx) return sock.sendMessage(from, { text: `❌ Gak bisa downgrade.` }, { quoted: m });
    const curPrice = curIdx >= 0 ? HOUSES[curIdx].price : 0;
    const bayar = BigInt(h.price) - BigInt(curPrice);
    if (toBig(user.money) < bayar) return sock.sendMessage(from, { text: `❌ Duit kurang!\nButuh: Rp ${fmt(bayar)}\nDuit lu: Rp ${fmt(user.money)}` }, { quoted: m });
    updateUserData(senderNumber, { money: fromBig(toBig(user.money) - bayar), house: { id: h.id, name: h.name, price: h.price, boughtAt: Date.now() }, rumah: h.id });
    return sock.sendMessage(from, { text: `🏠 *PINDAH RUMAH!*\n\nLu sekarang tinggal di *${h.name}*\n💰 Bayar upgrade: Rp ${fmt(bayar)}\n✨ Bonus LP baru: +${h.bonus}%` }, { quoted: m });
}

function handleReplyShop(sock, from, m, user, senderNumber, updateUserData, text, msg) {
    const q = msg?.extendedTextMessage?.contextInfo?.quotedMessage;
    const cap = q?.extendedTextMessage?.text || q?.conversation || "";
    const t = String(text || "").trim().toLowerCase();
    const parts = t.split(/\s+/);
    const no = parts[0], qty = parts[1] || "1";
    if (cap.includes("SHOP EXP BOOST")) {
        return sock.sendMessage(from, { text: "❌ Fitur EXP Boost udah dihapus." }, { quoted: m });
    }
    if (cap.includes("SHOP MAKANAN")) {
        return doBuyLp(sock, from, m, user, senderNumber, updateUserData, no, qty);
    }
    if (cap.includes("SHOP RUMAH")) {
        return doBuyHome(sock, from, m, user, senderNumber, updateUserData, no);
    }
    if (cap.includes("SHOP ROD")) {
        return buyRod(sock, from, m, user, senderNumber, updateUserData, no);
    }
    if (cap.includes("SHOP MATERIAL")) {
        if (t.startsWith("jual") || t.startsWith("sell")) return doShopm(sock, from, m, user, senderNumber, updateUserData, "jual", t.replace(/^(jual|sell)\s*/i, ""));
        if (t.startsWith("beli") || t.startsWith("buy")) return doShopm(sock, from, m, user, senderNumber, updateUserData, "beli", t.replace(/^(beli|buy)\s*/i, ""));
        if (t === "jual all" || t === "jual semua") return doShopm(sock, from, m, user, senderNumber, updateUserData, "jual", "all");
        return doShopm(sock, from, m, user, senderNumber, updateUserData, "beli", t);
    }
    return null;
}

export async function handleShopCommands(sock, from, command, args, text, msg, m, user, senderNumber, updateUserData) {
    if (command === "__REPLY_SHOP__") {
        const r = await handleReplyShop(sock, from, m, user, senderNumber, updateUserData, text, msg);
        if (r) return r;
        return;
    }
    if (command === "shopm") {
        let realSub = "", realRest = "";
        if ((args[0] || "").toLowerCase() === "shopm") { realSub = (args[1] || "").toLowerCase(); realRest = args.slice(2).join(" "); }
        else { realSub = (args[0] || "").toLowerCase(); realRest = args.slice(1).join(" "); }
        return doShopm(sock, from, m, user, senderNumber, updateUserData, realSub, realRest);
    }
    if (command === "buyexp") {
        return sock.sendMessage(from, { text: "❌ Fitur EXP Boost udah dihapus." }, { quoted: m });
    }
    if (command === "shoprod") {
        const sub = (args[1] || "list").toLowerCase();
        if (sub === "buy" || sub === "beli") return buyRod(sock, from, m, user, senderNumber, updateUserData, args.slice(2).join(" "));
        return sock.sendMessage(from, { text: renderRodShop(user) }, { quoted: m });
    }
    if (["makanan", "food"].includes(command)) return sock.sendMessage(from, { text: renderLpShop(user) }, { quoted: m });
    if (["exp", "expboost", "boost"].includes(command)) return sock.sendMessage(from, { text: "❌ Fitur EXP Boost udah dihapus." }, { quoted: m });
    if (command === "home") {
        const h = getHouse(user);
        if (!h) return sock.sendMessage(from, { text: `🏠 Lu belum punya rumah.\n\nCek: *.shop home*\nBeli: reply list *.shop home*` }, { quoted: m });
        return sock.sendMessage(from, { text: `🏠 *RUMAH LU*\n\n${h.name}\n💰 Harga beli: Rp ${fmt(h.price)}\n✨ Bonus LP: +${h.bonus}% (dari .act + .gift)\n\nUpgrade: *.shop home*` }, { quoted: m });
    }
    if (["gift", "kasih", "giveitem"].includes(command)) {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "❌ Lu jomblo, mau gift ke siapa?\nCari dulu: *.char <nama>*" }, { quoted: m });
        const raw = args.slice(1).join(" ").trim();
        if (!raw) return sock.sendMessage(from, { text: "❌ Contoh: *.gift coklat* / *.gift bunga 2*\nCek barang lu: *.inv*" }, { quoted: m });
        let namaQ = raw, qty = 1;
        const mq = raw.match(/^(.*)\s+(\d+)$/);
        if (mq && findLpItem(mq[1].trim())) { namaQ = mq[1].trim(); qty = parseInt(mq[2]); }
        const item = findLpItem(namaQ);
        if (!item) return sock.sendMessage(from, { text: `❌ Barang "${namaQ}" gak ada.\nCek: *.shop lp* / *.makanan*` }, { quoted: m });
        const inv = getInv(user);
        const punya = foodTotal(inv, item.name);
        if (punya < qty) return sock.sendMessage(from, { text: `❌ Lu cuma punya ${item.name} x${punya} (total semua slot).\nBeli dulu: reply list *.shop lp*` }, { quoted: m });
        const bonusPct = getHouseBonus(user);
        const lpDapat = Math.floor(item.lp * qty * (1 + bonusPct / 100));
        const p = user.pasangan;
        const lpLama = p.lp || p.affection || 0;
        const lpBaru = Math.min(750, lpLama + lpDapat);
        removeFoodSlot(inv, item.name, qty);
        let naik = "";
        if (lpLama < 100 && lpBaru >= 100) naik = "\n\n🎉 *NAIK LEVEL!* Serius ❤️";
        else if (lpLama < 500 && lpBaru >= 500) naik = "\n\n🎉 *NAIK LEVEL!* Tunangan 💞";
        else if (lpLama < 1000 && lpBaru >= 1000) naik = "\n\n🎉 *NAIK LEVEL!* Nikah 💍";
        updateUserData(senderNumber, { inventory: inv, pasangan: { ...p, lp: lpBaru, affection: lpBaru } });
        return sock.sendMessage(from, { text: `🎁 Lu ngasih *${item.name} x${qty}* ke *${p.name}*\n\n💖 LP: ${lpLama} -> ${lpBaru} (+${lpBaru - lpLama}${bonusPct ? `, udah +${bonusPct}% bonus rumah` : ""})\n📦 Sisa ${item.name}: ${foodTotal(inv, item.name)}x | Slot: ${countFoodSlots(inv)}/${MAX_FOOD_SLOTS}${naik}` }, { quoted: m });
    }
    if (command !== "shop") return;
    const sub = (args[1] || "").toLowerCase();
    if (sub === "rod" || sub === "pancing" || sub === "shoprod") return sock.sendMessage(from, { text: renderRodShop(user) }, { quoted: m });
    if (sub === "exp" || sub === "expboost" || sub === "boost" || sub === "xp") return sock.sendMessage(from, { text: "❌ Fitur EXP Boost udah dihapus." }, { quoted: m });
    if (sub === "lp" || sub === "gift" || sub === "makanan" || sub === "food") return sock.sendMessage(from, { text: renderLpShop(user) }, { quoted: m });
    if (sub === "m" || sub === "mat" || sub === "material" || sub === "shopm") return doShopm(sock, from, m, user, senderNumber, updateUserData, (args[2] || "").toLowerCase(), args.slice(3).join(" "));
    if (!sub || sub === "list" || sub === "menu" || sub === "all") {
        return sock.sendMessage(from, { text:
`🛒 *SHOP - SEMUA CABANG*

Money lu: Rp ${fmt(user.money)}
Rumah lu: ${getHouse(user)?.name || "Belum punya"}
Rod lu: ${getRod(user).name}

1. 🍜 *.shop lp* - Makanan / Bunga / Emas (reply listnya buat beli)
2. 🏠 *.shop home* - Rumah (reply listnya buat beli)
3. 🎣 *.shop rod* - Pancing (reply listnya buat beli)
4. ⛏️ *.shopm* / *.shop m* - Toko Material Dungeon (jual pake nomor .inv, beli cuma 7 item random, ganti 15 mnt)

Cara beli sekarang: buka listnya, terus REPLY listnya.
Contoh: reply list LP pake *3 100*`
        }, { quoted: m });
    }
    if (sub === "home" || sub === "rumah") {
        let t = `🏠 *SHOP RUMAH*\n\nMoney lu: Rp ${fmt(user.money)}\nRumah lu: ${getHouse(user)?.name || "Belum punya"}\n\n`;
        HOUSES.forEach((h, i) => {
            const isMine = getHouse(user)?.id === h.id;
            const isBelow = user.house && HOUSES.findIndex(x => x.id === user.house.id) > i;
            t += `${i + 1}. ${h.name}\n   💰 Rp ${fmt(h.price)} | ✨ Bonus LP +${h.bonus}%\n   ${isMine ? "✅ PUNYA" : isBelow ? "⬇️ Downgrade" : `Reply: ${i + 1}`}\n\n`;
        });
        t += `Reply pesan ini pake nomor rumah.\nContoh reply: *2*`;
        return sock.sendMessage(from, { text: t.trim() }, { quoted: m });
    }
    if (sub === "buy" || sub === "beli") {
        const kat = (args[2] || "").toLowerCase();
        if (kat === "exp" || kat === "expboost" || kat === "boost" || kat === "xp") return sock.sendMessage(from, { text: "❌ Fitur EXP Boost udah dihapus." }, { quoted: m });
        if (kat === "rod" || kat === "pancing") return buyRod(sock, from, m, user, senderNumber, updateUserData, args.slice(3).join(" "));
        if (resolveRodKey(kat)) return buyRod(sock, from, m, user, senderNumber, updateUserData, kat);
        if (kat === "home" || kat === "rumah") return doBuyHome(sock, from, m, user, senderNumber, updateUserData, args.slice(3).join(" "));
        if (kat === "m" || kat === "mat" || kat === "material" || kat === "shopm") return doShopm(sock, from, m, user, senderNumber, updateUserData, args[3] || "", args.slice(4).join(" "));
        const raw = args.slice(2).join(" ").trim();
        if (!raw) return sock.sendMessage(from, { text: `❌ Cara baru: buka *.shop lp* terus reply listnya.\nContoh reply: *3 100*` }, { quoted: m });
        let namaQ = raw, qty = 1;
        const mq = raw.match(/^(.*)\s+(\d+)$/);
        if (mq && findLpItem(mq[1].trim())) { namaQ = mq[1].trim(); qty = parseInt(mq[2]); }
        const item = findLpItem(namaQ);
        if (!item) return sock.sendMessage(from, { text: `❌ Barang "${namaQ}" gak ada.` }, { quoted: m });
        return doBuyLp(sock, from, m, user, senderNumber, updateUserData, LP_ITEMS.indexOf(item) + 1, qty);
    }
}