import { checkFishTitle, titleNotif } from "./title.js";
const FISH = [
    { name: "🐟 Ikan Cupang",      rarity: "Common",    min: 1000,  max: 3000,  weight: 48 },
    { name: "🐟 Ikan Lele",       rarity: "Common",    min: 1000,  max: 3000,  weight: 48 },
    { name: "🐟 Ikan Mujair",     rarity: "Common",    min: 1000,  max: 3000,  weight: 48 },
    { name: "🐟 Ikan Nila",       rarity: "Common",    min: 1200,  max: 3200,  weight: 46 },
    { name: "🐟 Ikan Sepat",      rarity: "Common",    min: 1000,  max: 2800,  weight: 46 },
    { name: "🦐 Udang Kecil",     rarity: "Common",    min: 800,   max: 2500,  weight: 44 },
    { name: "🦀 Kepiting Bakau",  rarity: "Common",    min: 1500,  max: 3500,  weight: 42 },
    { name: "🐚 Kerang",          rarity: "Common",    min: 500,   max: 2000,  weight: 42 },
    { name: "🐟 Ikan Gabus",      rarity: "Common",    min: 1200,  max: 3000,  weight: 40 },
    { name: "🥾 Sendal Jepit",    rarity: "Common",    min: 100,   max: 500,   weight: 40 },
    { name: "🐠 Ikan Nemo",       rarity: "Uncommon",  min: 2000,  max: 5000,  weight: 26 },
    { name: "🐠 Ikan Koi",        rarity: "Uncommon",  min: 2500,  max: 5500,  weight: 24 },
    { name: "🐠 Ikan Koki",       rarity: "Uncommon",  min: 2000,  max: 4800,  weight: 24 },
    { name: "🐠 Ikan Discus",     rarity: "Uncommon",  min: 2800,  max: 6000,  weight: 22 },
    { name: "🐠 Ikan Manfish",    rarity: "Uncommon",  min: 2200,  max: 5200,  weight: 22 },
    { name: "🐟 Ikan Belut",      rarity: "Uncommon",  min: 2500,  max: 5500,  weight: 22 },
    { name: "🦑 Cumi Kecil",      rarity: "Uncommon",  min: 3000,  max: 6000,  weight: 20 },
    { name: "🐢 Penyu Kecil",     rarity: "Uncommon",  min: 3000,  max: 6500,  weight: 18 },
    { name: "🦈 Ikan Hiu",        rarity: "Rare",      min: 5000,  max: 12000, weight: 13 },
    { name: "🐟 Ikan Tuna",       rarity: "Rare",      min: 5500,  max: 12000, weight: 13 },
    { name: "🐟 Ikan Kakap",      rarity: "Rare",      min: 5000,  max: 11000, weight: 12 },
    { name: "🐟 Ikan Kerapu",     rarity: "Rare",      min: 5200,  max: 11500, weight: 12 },
    { name: "🦞 Lobster",         rarity: "Rare",      min: 6000,  max: 13000, weight: 11 },
    { name: "🐟 Ikan Marlin",     rarity: "Rare",      min: 6000,  max: 14000, weight: 11 },
    { name: "🐡 Ikan Buntal",     rarity: "Rare",      min: 4500,  max: 10000, weight: 10 },
    { name: "🐙 Gurita Raksasa",  rarity: "Epic",      min: 8000,  max: 18000, weight: 6 },
    { name: "🐟 Arwana Emas",     rarity: "Epic",      min: 9000,  max: 20000, weight: 5 },
    { name: "🐠 Koi Kohaku",      rarity: "Epic",      min: 8500,  max: 19000, weight: 5 },
    { name: "🐟 Ikan Napoleon",    rarity: "Epic",      min: 8000,  max: 17500, weight: 5 },
    { name: "🐋 Pari Manta",      rarity: "Epic",      min: 99000,  max: 120000, weight: 4 },
    { name: "🦑 Kraken",          rarity: "Legendary", min: 415000, max: 530000, weight: 2.5 },
    { name: "🦈 Megalodon",       rarity: "Legendary", min: 718000, max: 835000, weight: 2 },
    { name: "🐋 Paus Biru",       rarity: "Legendary", min: 816000, max: 832000, weight: 2 },
    { name: "🐉 Naga Laut",       rarity: "Legendary", min: 950000, max: 1400000, weight: 1.5 },
    { name: "👑 God Salmonella",  rarity: "Mythic",    min: 3000000, max: 8000000, weight: 1 },
    { name: "🔱 God Lord Poseidon", rarity: "Mythic", min: 5000000, max: 10000000, weight: 0.7 },
    { name: "🐉 Dragon Calamity", rarity: "Mythic", min: 15000000, max: 28000000, weight: 0.7 },
    { name: "🩲 Oi sempak owner", rarity: "Secret", min: 200000000000, max: 500000000000, weight: 0.3 },
];

export const RODS = {
    kayu:    { id: "stick rod",    name: "🎣 Stick Rod",    price: 0,       maxDur: 70,  baseChance: 0,  baseSpeed: 0,  baseCd: 120000 },
    bambu:   { id: "bamboo rod",   name: "🎋 Bamboo Rod",   price: 50000,   maxDur: 100, baseChance: 5,  baseSpeed: 5,  baseCd: 60000 },
    besi:    { id: "iron rod",    name: "🔩 Iron Rod",    price: 1500000,  maxDur: 150, baseChance: 10, baseSpeed: 10, baseCd: 60000 },
    carbon:  { id: "carbon rod",  name: "💎 Carbon Rod",  price: 4000000,  maxDur: 220, baseChance: 18, baseSpeed: 18, baseCd: 60000 },
    legenda : { id: "legend rod", name: "👑 Legend Rod", price: 10000000, maxDur: 350, baseChance: 30, baseSpeed: 30, baseCd: 60000 },
};

const UPGRADE = {
    ch: { step: 0.5, max: 50, label: "Chance" },
    sp: { step: 0.5, max: 53, label: "Speed" },
    cd: { step: 0.5, max: 30, label: "Cooldown" },
};

// ===== FIX BUG MONEY >1e15 / 1e18 / 1e19 =====
function toBig(n) {
    try {
        if (typeof n === "bigint") return n;
        if (typeof n === "string") {
            // handle "1e+21" / "9.5e+54" dari data lama
            if (/e/i.test(n)) {
                const [mant, exp] = n.toLowerCase().split("e");
                const e = parseInt(exp);
                const [intPart, decPart = ""] = mant.split(".");
                const digits = intPart + decPart;
                const shift = e - decPart.length;
                if (shift >= 0) return BigInt(digits) * (10n ** BigInt(shift));
                return BigInt(digits) / (10n ** BigInt(-shift));
            }
            return BigInt(n.replace(/[^0-9-]/g, "") || "0");
        }
        if (typeof n === "number") {
            if (!isFinite(n)) return 0n;
            if (Math.abs(n) < 1e15) return BigInt(Math.floor(n));
            // Number besar -> convert via string biar gak Infinity
            return toBig(String(n));
        }
        return BigInt(Math.floor(Number(n) || 0));
    } catch { return 0n; }
}
function formatE(n) {
    const num = toBig(n);
    const neg = num < 0n ? "-" : "";
    const abs = num < 0n ? -num : num;
    if (abs < 1000000000000000n) return `${neg}Rp ${Number(abs).toLocaleString("id-ID")}`;
    const s = abs.toString();
    const exp = s.length - 1;
    let mant = s.slice(0, 3);
    if (s.length > 3) mant += "." + s.slice(3, 5).replace(/0+$/, "");
    if (mant.endsWith(".")) mant = mant.slice(0, -1);
    return `${neg}Rp ${mant}E+${exp}`;
}
function formatNum(n) {
    const num = toBig(n);
    const neg = num < 0n ? "-" : "";
    const abs = num < 0n ? -num : num;
    if (abs < 1000000000000000n) return `${neg}${Number(abs).toLocaleString("id-ID")}`;
    const s = abs.toString();
    const exp = s.length - 1;
    let mant = s.slice(0, 3);
    if (s.length > 3) mant += "." + s.slice(3, 5).replace(/0+$/, "");
    if (mant.endsWith(".")) mant = mant.slice(0, -1);
    return `${neg}${mant}E+${exp}`;
}
// helper buat hitung money tanpa overflow
function addMoney(money, add) { return (toBig(money) + toBig(add)).toString(); }
function subMoney(money, sub) { const r = toBig(money) - toBig(sub); return (r < 0n ? 0n : r).toString(); }
function hasMoney(money, need) { return toBig(money) >= toBig(need); }

const REPAIR_PER_DUR = { kayu: 500, bambu: 1200, besi: 4500, carbon: 9000, legenda: 20000 };
const baca = "\u200e".repeat(4000);
const ROD_ALIAS = {};
for (const [key, r] of Object.entries(RODS)) {
    ROD_ALIAS[key] = key;
    ROD_ALIAS[r.id.toLowerCase()] = key;
    ROD_ALIAS[r.id.toLowerCase().replace(/\s+/g, "")] = key;
    ROD_ALIAS[r.name.toLowerCase()] = key;
    ROD_ALIAS[r.name.toLowerCase().replace(/[^a-z0-9]/g, "")] = key;
}
function resolveRod(input) {
    if (!input) return null;
    const clean = input.toLowerCase().trim();
    const key = ROD_ALIAS[clean] || ROD_ALIAS[clean.replace(/\s+/g, "")];
    return key ? { key, rod: RODS[key] } : null;
}
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const WAIT_BY_ROD = { kayu: 9000, bambu: 7000, besi: 6000, carbon: 5000, legenda: 3500 };
const getWaitMs = (man, stats) => {
    const base = WAIT_BY_ROD[man.rod] || 7000;
    return Math.max(2500, base - (stats.speedBonus * 40));
};
function findFishKey(inv, query) {
    if (!query) return null;
    const q = query.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
    const keys = Object.keys(inv);
    for (const k of keys) {
        const clean = k.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
        if (clean === q) return k;
    }
    for (const k of keys) {
        const clean = k.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
        if (clean.includes(q) || q.includes(clean)) return k;
    }
    return null;
}
const MAT_PRICE = {
    "Tulang": 6, "Besi": 10, "Kain": 5, "Raja Tulang": 150,
    "Benang": 18, "Taring": 30, "Sayap": 22, "Ratu Laba-laba": 400, "Ratu Laba": 400,
    "Lumut": 45, "Kulit": 40, "Inti Rawa": 120, "Hydra": 900,
    "Bara": 100, "Magma": 140, "Tanduk": 110, "Warden": 2200,
    "Kristal": 260, "Bulu": 300, "Sisik": 520, "Naga": 6000,
};
const baseMatName = (k) => String(k || "").replace(/\s*#\d+$/, "");
const matPrice = (k) => MAT_PRICE[baseMatName(k)] || MAT_PRICE[k] || 0;
const matTotal = (mats, base) => Object.keys(mats || {}).filter(k => baseMatName(k) === base).reduce((a, k) => a + (mats[k] || 0), 0);
const matStacks = (mats, base) => Object.keys(mats || {}).filter(k => baseMatName(k) === base && (mats[k] || 0) > 0).sort((a, b) => {
    const na = a === base ? 1 : parseInt(a.split("#")[1]) || 1;
    const nb = b === base ? 1 : parseInt(b.split("#")[1]) || 1;
    return na - nb;
});
const normalizeMat = (mats, base) => {
    let total = matTotal(mats, base);
    for (const k of Object.keys(mats)) if (baseMatName(k) === base) delete mats[k];
    if (total <= 0) return;
    let idx = 1;
    while (total > 0) {
        const q = Math.min(total, 99);
        mats[idx === 1 ? base : `${base} #${idx}`] = q;
        total -= q;
        idx++;
    }
};
const removeMat = (mats, base, qty) => {
    const total = matTotal(mats, base);
    const ambil = Math.min(qty, total);
    if (ambil <= 0) return 0;
    let sisa = ambil;
    for (const k of matStacks(mats, base)) {
        if (sisa <= 0) break;
        const kurang = Math.min(sisa, mats[k]);
        mats[k] -= kurang;
        sisa -= kurang;
        if (mats[k] <= 0) delete mats[k];
    }
    normalizeMat(mats, base);
    return ambil;
};
const findMatBase = (mats, query) => {
    const q = String(query || "").toLowerCase().trim();
    if (!q) return null;
    const bases = [...new Set(Object.keys(mats || {}).map(baseMatName))];
    for (const b of bases) if (b.toLowerCase() === q) return b;
    for (const b of bases) if (b.toLowerCase().includes(q) || q.includes(b.toLowerCase())) return b;
    const allBases = Object.keys(MAT_PRICE);
    for (const b of allBases) if (b.toLowerCase() === q) return b;
    for (const b of allBases) if (b.toLowerCase().includes(q)) return b;
    return null;
};
function getMancing(user) {
    if (!user.mancing) {
        user.mancing = { rod: "kayu", durability: RODS.kayu.maxDur, upCh: 0, upSp: 0, upCd: 0, lastMancing: 0, totalFish: 0, inventory: {}, invSlots: 15, isFishing: false };
    }
    if (!RODS[user.mancing.rod]) {
        const found = resolveRod(user.mancing.rod);
        user.mancing.rod = found ? found.key : "kayu";
        user.mancing.durability = RODS[user.mancing.rod].maxDur;
    }
    if (!user.mancing.inventory) user.mancing.inventory = {};
    if (user.mancing.upCh === undefined) user.mancing.upCh = 0;
    if (user.mancing.upSp === undefined) user.mancing.upSp = 0;
    if (user.mancing.upCd === undefined) user.mancing.upCd = 0;
    if (user.mancing.invSlots === undefined) user.mancing.invSlots = 15;
    if (user.mancing.isFishing === undefined) user.mancing.isFishing = false;
    return user.mancing;
}
function getStats(man) {
    const rod = RODS[man.rod] || RODS.kayu;
    return { rod, chance: rod.baseChance + man.upCh, speedBonus: rod.baseSpeed + man.upSp, cooldown: Math.max(10000, Math.floor(rod.baseCd * (1 - man.upCd / 100))) };
}
// ===== FIX UPGRADE COST OVERFLOW =====
function upgradeCost(currentPct, step) {
    const lvl = Math.floor(currentPct / step);
    if (lvl <= 4) return 20000 + (lvl * 25000);
    // pake BigInt + cap di 1e21 biar gak Infinity
    const cost = 120000n * (74n ** BigInt(lvl - 4)) / (10n ** BigInt(lvl - 4)); // approx 7.4^(lvl-4) tanpa float overflow
    // alternatif aman: pake Math.pow tapi cap
    let c = Math.floor(120000 * Math.pow(7.4, lvl - 4));
    if (!isFinite(c) || c > 1e21) c = 1e21;
    return c;
}
function getInvUpgradeCost(currentSlots) { const extraUpgrades = currentSlots - 15; return 1000000 + (extraUpgrades * 500000); }

// ===== FIX RARITY =====
function pickFish(chanceBonus) {
    const shift = Math.min(chanceBonus, 80);
    const weights = FISH.map(f => {
        let w = f.weight;
        if (f.rarity === "Common") w = Math.max(0.5, w - shift * 0.8);
        else if (f.rarity === "Uncommon") w = w + shift * 0.4;
        else if (f.rarity === "Rare") w = w + shift * 0.6;
        else if (f.rarity === "Epic") w = w + shift * 0.8;
        else if (f.rarity === "Legendary") w = w + shift * 1.2;
        else if (f.rarity === "Mythic") w = w + shift * 1.8;
        else if (f.rarity === "Secret") w = w + shift * 2.5;
        return Math.max(0.1, w);
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * total;
    for (let i = 0; i < FISH.length; i++) { roll -= weights[i]; if (roll <= 0) return FISH[i]; }
    return FISH[0];
}

function claimFishTitles(user) {
    const dapet = [];
    try {
        if (typeof checkFishTitle !== "function") return dapet;
        const inv = user?.mancing?.inventory || {};
        for (const key of Object.keys(inv)) {
            const fishDef = FISH.find(f => f.name === key);
            if (!fishDef) continue;
            if (!["Legendary", "Mythic", "Secret"].includes(fishDef.rarity)) continue;
            const t = checkFishTitle(user, fishDef);
            if (t) dapet.push(t);
        }
    } catch (e) { console.log("[FISH TITLE ERROR]", e?.message); }
    return dapet;
}

export async function handleMancingCommands(sock, from, command, args, user, senderNumber, updateUserData, m) {
    if (!user) return;
    const man = getMancing(user);
    const stats = getStats(man);

    if (["mancing", "fish", "pancing", "fh"].includes(command)) {
        if (man.durability <= 0) return sock.sendMessage(from, { text: `❌ *Rod lu rusak!* Durability 0/${stats.rod.maxDur}\n\nKetik \`.rod repair\` buat benerin dulu.` }, { quoted: m });
        if (man.isFishing) return sock.sendMessage(from, { text: `🎣 *LU LAGI MANCING!*\n\nTungguin kail lu dulu, jangan lempar 2x.` }, { quoted: m });
        const currentUniqueTypes = Object.keys(man.inventory).length;
        const targetFishName = pickFish(stats.chance).name;
        if (!man.inventory[targetFishName] && currentUniqueTypes >= man.invSlots) {
            return sock.sendMessage(from, { text: `📦 *TAS LU PENUH!*\n\nKapasitas unik jenis ikan sudah mencapai batas (${currentUniqueTypes}/${man.invSlots} slot).\n\nJual ikan dulu dengan \`.jualikan\` atau upgrade tas dengan \`.inv up\`` }, { quoted: m });
        }
        const now = Date.now();
        const sisa = stats.cooldown - (now - man.lastMancing);
        if (sisa > 0) return sock.sendMessage(from, { text: `⏳ *Masih cooldown!*\nTunggu ${Math.ceil(sisa / 1000)} detik lagi.\n\nUpgrade \`.rod up cd\` biar makin cepet.` }, { quoted: m });
        man.isFishing = true;
        updateUserData(senderNumber, { mancing: man, nametags: user.nametags });
        const waitMs = getWaitMs(man, stats);
        const waitDetik = (waitMs / 1000).toFixed(1);
        const tahap = Math.floor(waitMs / 3);
        const rodName = stats.rod.name;
        const expBase = user.exp || 0;
        let waitMsg = null;
        try { waitMsg = await sock.sendMessage(from, { text: `🎣 *MEMANCING...*\n\nMelempar kail ke air...\nRod: ${rodName} | Estimasi: ~${waitDetik} detik\nMenunggu ikan nyangkut...` }, { quoted: m }); }
        catch (e) { man.isFishing = false; updateUserData(senderNumber, { mancing: man, nametags: user.nametags }); return; }
        setTimeout(async () => {
            try {
                await delay(tahap);
                try { await sock.sendMessage(from, { text: `🎣 *MEMANCING...*\n\nKail udah di air...\nRod: ${rodName}\nMenunggu ikan nyangkut... 🎣`, edit: waitMsg.key }); } catch {}
                await delay(tahap);
                try { await sock.sendMessage(from, { text: `🎣 *MENUNGGU STRIKE...*\n\nUmpan goyang-goyang...\nAda yang mendekat...`, edit: waitMsg.key }); } catch {}
                await delay(tahap);
                const fish = FISH.find(f => f.name === targetFishName) || pickFish(stats.chance);
                const price = Math.floor(Math.random() * (fish.max - fish.min + 1)) + fish.min;
                const expGain = 15 + Math.floor(Math.random() * 20);
                man.durability -= 1;
                man.lastMancing = Date.now();
                man.totalFish += 1;
                if (!man.inventory[fish.name]) man.inventory[fish.name] = { count: 0, totalPrice: 0 };
                man.inventory[fish.name].count += 1;
                man.inventory[fish.name].totalPrice += price;
                man.isFishing = false;
                let titleDapet = null;
                try { titleDapet = checkFishTitle(user, fish); } catch (e) { console.log("[FISH TITLE ERROR]", e?.message); }
                updateUserData(senderNumber, { exp: expBase + expGain, mancing: man, nametags: user.nametags });
                const titleTxt = titleDapet ? `\n\n${titleNotif(titleDapet)}` : "";
                const hasilTxt = `🎣 *STRIKE!*\n${baca}\n${fish.name}\n⭐ Rarity: *${fish.rarity}*\n💰 Estimasi: ${formatE(price)}\n✨ +${expGain} EXP\n📦 Masuk tas! Slot: ${Object.keys(man.inventory).length}/${man.invSlots}\n${titleTxt}`;
                try { await sock.sendMessage(from, { text: hasilTxt, edit: waitMsg.key }); }
                catch { await sock.sendMessage(from, { text: hasilTxt }, { quoted: m }); }
            } catch (e) {
                man.isFishing = false;
                updateUserData(senderNumber, { mancing: man, nametags: user.nametags });
                console.log("mancing err:", e.message);
                try { await sock.sendMessage(from, { text: `❌ Gagal mancing: ${e.message}` }, { quoted: m }); } catch {}
            }
        }, 0);
        return;
    }

    if (["inv", "tas", "inventory"].includes(command)) {
        const sub = (args[1] || "").toLowerCase();
        if (sub === "up") {
            const cost = getInvUpgradeCost(man.invSlots);
            if (!hasMoney(user.money, cost)) return sock.sendMessage(from, { text: `❌ *Money lu kurang!*\nButuh: ${formatE(cost)}\nMoney lu: ${formatE(user.money)}` }, { quoted: m });
            man.invSlots += 1;
            updateUserData(senderNumber, { money: subMoney(user.money, cost), mancing: man, nametags: user.nametags });
            return sock.sendMessage(from, { text: `⬆️ *UPGRADE TAS BERHASIL!*\n\n📦 Kapasitas slot tas naik menjadi: *${man.invSlots} slot*\n💸 Biaya: ${formatE(cost)}\nMoney tersisa: ${formatE(subMoney(user.money, cost))}` }, { quoted: m });
        }
        const dapetTitle = claimFishTitles(user);
        if (dapetTitle.length) updateUserData(senderNumber, { mancing: man, nametags: user.nametags });
        const titleSuffix = dapetTitle.length ? `\n\n${dapetTitle.map(t => titleNotif(t)).join("\n")}` : "";
        const inv = man.inventory || {};
        const keys = Object.keys(inv);
        let t = `📦 *TAS IKAN LU* (${keys.length}/${man.invSlots} Slot)\n\n`;
        if (keys.length === 0) t += `Tas lu masih kosong! Mancing dulu: \`.mancing\`\n\n`;
        else {
            let totalEst = 0;
            for (const k of keys) {
                const rarity = FISH.find(f => f.name === k)?.rarity || "";
                t += `${k} [${rarity}] x${inv[k].count} = ${formatE(inv[k].totalPrice)}\n`;
                totalEst += inv[k].totalPrice;
            }
            t += `\n💰 Total jual: ${formatE(totalEst)}\n`;
        }
        t += `\n🛠️ *Upgrade Tas:* \`.inv up\` (Biaya: ${formatE(getInvUpgradeCost(man.invSlots))})\nJual satuan: \`.jual lele\` / \`.jual cupang 3\`\nJual semua: \`.jualikan\``;
        return sock.sendMessage(from, { text: t + titleSuffix }, { quoted: m });
    }

    if (["jualikan", "sellfish", "jual"].includes(command)) {
        const inv = man.inventory || {};
        const d = user.dungeon || {};
        if (!d.materials) d.materials = {};
        const rawArgs = args.slice(1).join(" ").trim();
        const rawLow = rawArgs.toLowerCase();
        if (command === "jual" && (rawLow.startsWith("mat ") || rawLow === "mat" || rawLow.startsWith("material"))) {
            const rest = rawArgs.replace(/^mat(erial)?\s*/i, "").trim();
            if (!rest || rest.toLowerCase() === "all" || rest.toLowerCase() === "semua") {
                let total = 0;
                for (const [n, c] of Object.entries(d.materials)) total += matPrice(n) * c;
                if (!total) return sock.sendMessage(from, { text: "📦 Gak ada material buat dijual. Cek: *.d mat*" }, { quoted: m });
                d.materials = {};
                d.gold = (d.gold || 0) + total;
                updateUserData(senderNumber, { dungeon: d });
                return sock.sendMessage(from, { text: `💰 Semua material terjual!\n🪙 +${formatNum(total)} Gold (total ${formatNum(d.gold)})\n📦 Slot material: 0/15` }, { quoted: m });
            }
            let namaQ = rest, jumlah = 0;
            const qm = rest.match(/^(.*)\s+(\d+)$/);
            if (qm) { namaQ = qm[1].trim(); jumlah = parseInt(qm[2]); }
            const base = findMatBase(d.materials, namaQ);
            if (!base || matTotal(d.materials, base) <= 0) return sock.sendMessage(from, { text: `❌ Material "${namaQ}" gak ada / stok 0. Cek: *.d mat*` }, { quoted: m });
            const punya = matTotal(d.materials, base);
            const jml = jumlah > 0 ? Math.min(jumlah, punya) : punya;
            const gold = matPrice(base) * jml;
            removeMat(d.materials, base, jml);
            d.gold = (d.gold || 0) + gold;
            updateUserData(senderNumber, { dungeon: d });
            const slotNow = Object.keys(d.materials).filter(k => d.materials[k] > 0).length;
            return sock.sendMessage(from, { text: `💰 Jual ${base} x${jml}\n🪙 +${formatNum(gold)} Gold (total ${formatNum(d.gold)})\n📦 Sisa ${base}: ${matTotal(d.materials, base)}x | Slot: ${slotNow}/15` }, { quoted: m });
        }
        if (command === "jual" && rawArgs && rawLow !== "all" && rawLow !== "semua") {
            let namaQ = rawArgs, jumlah = 0;
            const qm = rawArgs.match(/^(.*)\s+(\d+)$/);
            if (qm) { namaQ = qm[1].trim(); jumlah = parseInt(qm[2]); }
            const base = findMatBase(d.materials, namaQ);
            if (base && matTotal(d.materials, base) > 0) {
                const punya = matTotal(d.materials, base);
                const jml = jumlah > 0 ? Math.min(jumlah, punya) : punya;
                const gold = matPrice(base) * jml;
                removeMat(d.materials, base, jml);
                d.gold = (d.gold || 0) + gold;
                updateUserData(senderNumber, { dungeon: d });
                const slotNow = Object.keys(d.materials).filter(k => d.materials[k] > 0).length;
                return sock.sendMessage(from, { text: `💰 Jual ${base} x${jml}\n🪙 +${formatNum(gold)} Gold (total ${formatNum(d.gold)})\n📦 Sisa ${base}: ${matTotal(d.materials, base)}x | Slot: ${slotNow}/15` }, { quoted: m });
            }
            if (base && !findFishKey(inv, namaQ)) return sock.sendMessage(from, { text: `❌ Material "${base}" stok 0. Cek: *.d mat*` }, { quoted: m });
            args._jualNamaQ = namaQ;
            args._jualJumlah = jumlah;
        }
        const keys = Object.keys(inv);
        const isJualSatuan = command === "jual" && rawArgs && rawLow !== "all" && rawLow !== "semua";
        if (isJualSatuan) {
            let namaQuery = args._jualNamaQ || rawArgs;
            let jumlah = args._jualJumlah || 0;
            if (!args._jualNamaQ) {
                const qtyMatch = rawArgs.match(/^(.*)\s+(\d+)$/);
                if (qtyMatch) { namaQuery = qtyMatch[1].trim(); jumlah = parseInt(qtyMatch[2]); }
            }
            const key = findFishKey(inv, namaQuery);
            if (!key) {
                let listIkan = keys.length ? Object.keys(inv).map(k => `• ${k} x${inv[k].count}`).join("\n") : "(kosong)";
                let listMat = Object.keys(d.materials).filter(k => d.materials[k] > 0).map(k => `• ${k} x${d.materials[k]}`).join("\n") || "(kosong)";
                return sock.sendMessage(from, { text: `❌ "${namaQuery}" gak ada di tas lu!\n\n🐟 Ikan:\n${listIkan}\n\n📦 Material:\n${listMat}\n\nContoh: \`.jual lele\` / \`.jual tulang 5\` / \`.jual mat all\`` }, { quoted: m });
            }
            const punya = inv[key].count;
            const jualCount = jumlah > 0 ? Math.min(jumlah, punya) : punya;
            if (jualCount <= 0) return sock.sendMessage(from, { text: `❌ Lu gak punya ${key}` }, { quoted: m });
            const hargaPerEkor = Math.floor(inv[key].totalPrice / punya);
            const total = hargaPerEkor * jualCount;
            const bonus = Math.floor(total * stats.speedBonus / 100);
            const finalTotal = total + bonus;
            inv[key].count -= jualCount;
            inv[key].totalPrice -= hargaPerEkor * jualCount;
            if (inv[key].count <= 0) delete inv[key];
            man.inventory = inv;
            const newMoney = addMoney(user.money, finalTotal);
            updateUserData(senderNumber, { money: newMoney, mancing: man, nametags: user.nametags });
            return sock.sendMessage(from, { text: `💰 *IKAN TERJUAL!*\n\n${key} x${jualCount} terjual\n💵 Harga dasar: ${formatE(total)}\n⚡ Bonus Speed (+${stats.speedBonus}%): +${formatE(bonus)}\n\n✅ Total dapet: ${formatE(finalTotal)}\nMoney lu sekarang: ${formatE(newMoney)}\n📦 Sisa ${key}: ${inv[key]?.count || 0}x` }, { quoted: m });
        }
        if (keys.length === 0) return sock.sendMessage(from, { text: "❌ Tas ikan lu kosong, gak ada yang bisa dijual.\nMaterial gak ikut ke-jual, pake `.jual mat all` kalo mau jual material." }, { quoted: m });
        let total = 0, totalCount = 0;
        for (const k of keys) { total += inv[k].totalPrice; totalCount += inv[k].count; }
        const bonus = Math.floor(total * stats.speedBonus / 100);
        const finalTotal = total + bonus;
        man.inventory = {};
        const newMoney = addMoney(user.money, finalTotal);
        updateUserData(senderNumber, { money: newMoney, mancing: man, nametags: user.nametags });
        return sock.sendMessage(from, { text: `💰 *IKAN TERJUAL SEMUA!*\n\n🐟 ${totalCount} ikan terjual\n💵 Harga dasar: ${formatE(total)}\n⚡ Bonus Speed (+${stats.speedBonus}%): +${formatE(bonus)}\n\n✅ Total dapet: ${formatE(finalTotal)}\nMoney lu sekarang: ${formatE(newMoney)}` }, { quoted: m });
    }

    if (command === "rod") {
        const sub = (args[1] || "info").toLowerCase();
        if (sub === "info" || sub === "") {
            const costCh = man.upCh >= UPGRADE.ch.max ? "MAX" : formatE(upgradeCost(man.upCh, UPGRADE.ch.step));
            const costSp = man.upSp >= UPGRADE.sp.max ? "MAX" : formatE(upgradeCost(man.upSp, UPGRADE.sp.step));
            const costCd = man.upCd >= UPGRADE.cd.max ? "MAX" : formatE(upgradeCost(man.upCd, UPGRADE.cd.step));
            const repairCost = (stats.rod.maxDur - man.durability) * (REPAIR_PER_DUR[man.rod] || 500);
            return sock.sendMessage(from, { text: `🎣 *ROD*\n\n${stats.rod.name}\n💰 Money lu: ${formatE(user.money)}\nDurability: ${man.durability}/${stats.rod.maxDur}\n\n🍀 Chance: +${stats.chance}% / +${UPGRADE.ch.max}%\n   Biaya up berikutnya: ${costCh}\n   Command: \`.rod up ch\`\n\n⚡ Speed: +${stats.speedBonus}% / +${UPGRADE.sp.max}%\n   Biaya up berikutnya: ${costSp}\n   Command: \`.rod up sp\`\n\n⏳ Cooldown: ${stats.cooldown / 1000} detik\n   Up Cd: +${man.upCd}% / +${UPGRADE.cd.max}%\n   Biaya up berikutnya: ${costCd}\n   Command: \`.rod up cd\`\n\n🔧 Repair: ${formatE(repairCost)} (${stats.rod.maxDur - man.durability} durability hilang)\nBenerin: \`.rod repair\`\nBeli rod baru: \`.shop rod\`` }, { quoted: m });
        }
        if (sub === "repair") {
            if (man.durability >= stats.rod.maxDur) return sock.sendMessage(from, { text: "✅ Rod lu masih full, gak perlu repair." }, { quoted: m });
            const hilang = stats.rod.maxDur - man.durability;
            const perDur = REPAIR_PER_DUR[man.rod] || 500;
            const cost = hilang * perDur;
            if (!hasMoney(user.money, cost)) return sock.sendMessage(from, { text: `❌ Money lu gak cukup!\nButuh ${formatE(cost)} buat repair ${hilang} durability.\nMoney lu: ${formatE(user.money)}` }, { quoted: m });
            man.durability = stats.rod.maxDur;
            updateUserData(senderNumber, { money: subMoney(user.money, cost), mancing: man, nametags: user.nametags });
            return sock.sendMessage(from, { text: `🔧 *ROD BERHASIL DI-REPAIR!*\n\nDurability: ${man.durability}/${stats.rod.maxDur}\nBiaya: ${formatE(cost)}\nSisa money: ${formatE(subMoney(user.money, cost))}` }, { quoted: m });
        }
        if (sub === "up") {
            const tipe = (args[2] || "").toLowerCase();
            if (!["ch", "sp", "cd"].includes(tipe)) return sock.sendMessage(from, { text: "❌ Pake: `.rod up ch` / `.rod up sp` / `.rod up cd`" }, { quoted: m });
            const cfg = UPGRADE[tipe];
            const key = tipe === "ch" ? "upCh" : tipe === "sp" ? "upSp" : "upCd";
            const cur = man[key];
            if (cur >= cfg.max) return sock.sendMessage(from, { text: `❌ Udah max ${cfg.label} +${cfg.max}%!` }, { quoted: m });
            const cost = upgradeCost(cur, cfg.step);
            if (!hasMoney(user.money, cost)) return sock.sendMessage(from, { text: `❌ Money gak cukup!\nButuh: ${formatE(cost)}\nMoney lu: ${formatE(user.money)}\nKurang: ${formatE(toBig(cost) - toBig(user.money))}` }, { quoted: m });
            man[key] += cfg.step;
            updateUserData(senderNumber, { money: subMoney(user.money, cost), mancing: man, nametags: user.nametags });
            const nextCost = man[key] >= cfg.max ? "MAX" : formatE(upgradeCost(man[key], cfg.step));
            return sock.sendMessage(from, { text: `⬆️ *UPGRADE BERHASIL!*\n\n${cfg.label} +${cfg.step}% -> sekarang +${man[key]}% / +${cfg.max}%\nBiaya: ${formatE(cost)}\nSisa money: ${formatE(subMoney(user.money, cost))}\nBiaya upgrade berikutnya: ${nextCost}` }, { quoted: m });
        }
        return;
    }

    if (command === "shoprod") {
        const sub = (args[1] || "list").toLowerCase();
        if (sub === "list" || sub === "") {
            let t = `🛒 *SHOP ROD*\n\nRod lu sekarang: *${stats.rod.name}*\nMoney lu: ${formatE(user.money)}\n\n`;
            for (const [key, r] of Object.entries(RODS)) {
                const punya = key === man.rod ? "✅ DIPAKE" : formatE(r.price);
                t += `${r.name}\n   ❤️ Dur: ${r.maxDur} | 🍀 +${r.baseChance}% | ⚡ +${r.baseSpeed}% | ⏳ ${r.baseCd / 1000}s\n   ${punya} | Beli: \`.shop buy ${key}\`\n\n`;
            }
            return sock.sendMessage(from, { text: t.trim() }, { quoted: m });
        }
        if (sub === "buy") {
            const input = args.slice(2).join(" ").trim();
            const found = resolveRod(input);
            if (!found) return sock.sendMessage(from, { text: `❌ Rod "${input}" gak ada! Cek \`.shop\`\n\nYang bener:\n\`.shop buy kayu\`\n\`.shop buy bambu\`\n\`.shop buy besi\`\n\`.shop buy carbon\`\n\`.shop buy legenda\`` }, { quoted: m });
            const { key, rod } = found;
            if (man.rod === key) return sock.sendMessage(from, { text: "❌ Itu rod yang lagi lu pake." }, { quoted: m });
            if (!hasMoney(user.money, rod.price)) return sock.sendMessage(from, { text: `❌ Money gak cukup! Butuh ${formatE(rod.price)}` }, { quoted: m });
            man.rod = key;
            man.durability = rod.maxDur;
            man.upCh = 0; man.upSp = 0; man.upCd = 0;
            updateUserData(senderNumber, { money: subMoney(user.money, rod.price), mancing: man, nametags: user.nametags });
            return sock.sendMessage(from, { text: `🎉 *BERHASIL BELI ${rod.name}!*\n\nDurability full: ${rod.maxDur}/${rod.maxDur}\nUpgrade ke-reset ke +0%, silahkan upgrade lagi.` }, { quoted: m });
        }
    }
}