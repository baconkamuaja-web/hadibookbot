import fs from "fs";

export const COINS = [
    { id: 1, name: "SGD", symbol: "BTC", min: 4000, max: 50000, vol: 0.15 },
    { id: 2, name: "HCC", symbol: "NMC", min: 60000, max: 100000, vol: 0.15 },
    { id: 3, name: "LCLS", symbol: "XRP", min: 200000, max: 500000, vol: 0.15 },
    { id: 4, name: "EXSC", symbol: "ETH", min: 550000, max: 1000000, vol: 0.15 },
    { id: 5, name: "LPPJ", symbol: "BNB", min: 1500000, max: 5000000, vol: 0.15 },
    { id: 6, name: "DDMC", symbol: "SOL", min: 10000000, max: 25000000, vol: 0.15 },
];

// ===== READMORE WA - biar .cr gak kepanjangan =====
// 4000x invisible, WA otomatis motong jadi "baca selengkapnya"
const READMORE = "\u200e".repeat(4000);

const toBig = (v) => {
    try {
        if (typeof v === "bigint") return v;
        if (v === null || v === undefined || v === "") return 0n;
        let s = String(v).trim();
        if (s.includes("e") || s.includes("E")) {
            const [mantissa, exp] = s.toLowerCase().split("e");
            const expN = parseInt(exp);
            const digits = mantissa.replace(".", "");
            const dotPos = mantissa.includes(".") ? mantissa.split(".")[1].length : 0;
            const zeros = expN - dotPos;
            return BigInt(digits + "0".repeat(Math.max(0, zeros)));
        }
        s = s.replace(/[^0-9-]/g, "");
        if (!s || s === "-") return 0n;
        return BigInt(s);
    } catch { return 0n; }
};
const fromBig = (b) => {
    const MAX_SAFE = 9007199254740991n;
    if (b <= MAX_SAFE) return Number(b);
    return b.toString();
};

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
function parseInputNumber(inputStr) {
    if (!inputStr) return null;
    const s = String(inputStr).trim().toLowerCase();
    if (s === "all") return "all";
    try {
        if (s.includes("e")) {
            const [mantissa, exp] = s.split("e");
            const expN = parseInt(exp);
            const digits = mantissa.replace(".", "");
            const dotPos = mantissa.includes(".") ? mantissa.split(".")[1].length : 0;
            const zeros = expN - dotPos;
            if (zeros < 0) return null;
            return BigInt(digits + "0".repeat(zeros));
        }
        const clean = s.replace(/[^0-9]/g, "");
        return clean ? BigInt(clean) : null;
    } catch { return null; }
}
const findCoin = (input) => {
    if (!input) return null;
    const q = String(input).trim().toLowerCase();
    if (/^\d+$/.test(q)) {
        const byId = COINS.find(c => c.id === parseInt(q));
        if (byId) return byId;
    }
    return COINS.find(c => c.name.toLowerCase() === q || c.symbol.toLowerCase() === q);
};
const parseBuySellArgs = (args) => {
    if (!args || args.length < 3) return null;
    const amountStr = args[args.length - 1];
    const coinInput = args.slice(1, -1).join(" ").trim();
    if (!coinInput || !amountStr) return null;
    return { coinInput, amountStr };
};

function seededRandom(seed) {
    let t = seed + 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function stepPrice(coin, oldPrice, block) {
    const mid = (coin.min + coin.max) / 2;
    const vol = coin.vol || 0.20;
    const rand = seededRandom(block * 1000 + coin.id * 7919);
    let changePct = (rand * 2 - 1) * vol;
    const distFromMid = (oldPrice - mid) / mid;
    changePct -= distFromMid * 0.05;
    if (Math.abs(changePct) < 0.01) changePct = changePct >= 0 ? 0.01 : -0.01;
    changePct = Math.max(-vol, Math.min(vol, changePct));
    let newPrice = Math.floor(oldPrice * (1 + changePct));
    if (newPrice < coin.min) newPrice = coin.min + Math.floor(seededRandom(block * 31 + coin.id) * coin.min * 0.05);
    if (newPrice > coin.max) newPrice = coin.max - Math.floor(seededRandom(block * 17 + coin.id) * coin.max * 0.05);
    if (newPrice === oldPrice) newPrice = Math.floor(oldPrice * 1.01);
    const diff = newPrice - oldPrice;
    const percent = oldPrice > 0 ? Number(((diff / oldPrice) * 100).toFixed(2)) : 0;
    return { price: newPrice, change: percent };
}

export function getMarketPrices(DB_DIR, MARKET_FILE) {
    try {
        if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
        let marketData = {};
        const now = Date.now();
        const intervalMs = 60 * 1000;
        const currentBlock = Math.floor(now / intervalMs);
        if (fs.existsSync(MARKET_FILE)) {
            try { marketData = JSON.parse(fs.readFileSync(MARKET_FILE, "utf-8")); } catch { marketData = {}; }
        }
        const hasPrices = !!marketData.prices;
        let lastBlock = marketData.lastBlock;
        if (typeof lastBlock !== "number") lastBlock = hasPrices ? currentBlock - 1 : currentBlock - 1;
        const shouldUpdate = !hasPrices || lastBlock !== currentBlock;
        if (shouldUpdate) {
            const oldPrices = marketData.prices || {};
            const newPrices = {};
            const missed = Math.min(Math.max(1, currentBlock - lastBlock), 60);
            COINS.forEach(coin => {
                if (coin.max <= 0 || coin.min <= 0) {
                    newPrices[coin.id] = { name: coin.name, price: 0, change: 0 };
                    return;
                }
                const mid = (coin.min + coin.max) / 2;
                let price = oldPrices[coin.id]?.price || Math.floor(mid);
                let lastChange = 0;
                for (let i = 0; i < missed; i++) {
                    const block = lastBlock + 1 + i;
                    const useBlock = (i === missed - 1) ? currentBlock : block;
                    const r = stepPrice(coin, price, useBlock);
                    price = r.price;
                    lastChange = r.change;
                }
                newPrices[coin.id] = { name: coin.name, price, change: lastChange };
            });
            marketData.prices = newPrices;
            marketData.lastUpdate = now;
            marketData.lastBlock = currentBlock;
            fs.writeFileSync(MARKET_FILE, JSON.stringify(marketData, null, 2));
            const d = new Date(now);
            const jam = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
            console.log(`[market] ${jam} block ${currentBlock} (+${missed} menit):`, Object.values(newPrices).map(p => `${p.name} ${p.price} (${p.change}%)`).join(" | "));
        }
        return marketData.prices;
    } catch (error) {
        console.log("Error Market:", error.message);
        return {};
    }
}

export async function handleCryptoCommands(sock, from, command, args, u, senderNumber, updateUserData, DB_DIR, MARKET_FILE, m, readDatabase) {
    if (["cr", "crypto"].includes(command)) {
        const prices = getMarketPrices(DB_DIR, MARKET_FILE);
        let totalPortfolioValue = 0n;
        let portfolioText = "";
        COINS.forEach((coin, idx) => {
            const owned = toBig(u.crypto[coin.id] || 0);
            const coinPrice = BigInt(prices[coin.id] ? prices[coin.id].price : 0);
            const val = owned * coinPrice;
            totalPortfolioValue += val;
            portfolioText += `${idx + 1}. ${coin.name}: ${formatRupiah(owned)}\n`;
        });
        let marketListText = "";
        COINS.forEach((coin) => {
            const pData = prices[coin.id] || { price: coin.min, change: 0 };
            const arrow = pData.change > 0 ? "📈" : pData.change < 0 ? "📉" : "➖";
            const sign = pData.change >= 0 ? "+" : "";
            marketListText += `${arrow} ${coin.name} | Rp ${formatRupiah(pData.price)} (${sign}${pData.change}%)\n`;
        });
        const nowD = new Date();
        const jamStr = `${String(nowD.getHours()).padStart(2, "0")}:${String(nowD.getMinutes()).padStart(2, "0")}`;
        await sock.sendMessage(from, {
            text: `_Harga Crypto Hadibook_\n────────────────────\n*_Harga Pasaran_*\n${marketListText}────────────────────\n${READMORE}\n*_Portofolio Anda_*\n\n${portfolioText}Total Portofolio: *Rp ${formatRupiah(totalPortfolioValue)}*\n────────────────────`
        }, { quoted: m });
    }
    else if (command === "cbuy") {
        const parsed = parseBuySellArgs(args);
        if (!parsed) { await sock.sendMessage(from, { text: "❌ Format salah!\nContoh: `.cbuy 1 100` atau `.cbuy SGD 100` atau `.cbuy SGD all`" }, { quoted: m }); return; }
        const { coinInput, amountStr: q2 } = parsed;
        const targetCoin = findCoin(coinInput);
        if (!targetCoin) { await sock.sendMessage(from, { text: `❌ Saham *${coinInput}* gak ketemu!\nCek \`.cr\` - bisa pake nomor (1-6) atau nama (SGD / HCC / LCLS / dll)` }, { quoted: m }); return; }
        const coinId = targetCoin.id;
        const prices = getMarketPrices(DB_DIR, MARKET_FILE);
        const coinPrice = BigInt(prices[coinId].price);
        const myMoney = toBig(u.money);
        let amount = 0n;
        if (q2.toLowerCase() === "all") {
            if (coinPrice === 0n) { await sock.sendMessage(from, { text: "❌ Harga koin 0, gak bisa beli" }, { quoted: m }); return; }
            amount = (myMoney * 1000n) / (coinPrice * 1025n);
            if (amount <= 0n) { await sock.sendMessage(from, { text: "❌ Uang kamu tidak cukup (termasuk biaya pajak 2.5%)!" }, { quoted: m }); return; }
        } else {
            const parsedAmt = parseInputNumber(q2);
            if (parsedAmt === null || parsedAmt <= 0n) { await sock.sendMessage(from, { text: "❌ Jumlah beli harus angka yang valid! (Contoh: 500 atau 1e3)" }, { quoted: m }); return; }
            amount = parsedAmt;
        }
        const baseCost = amount * coinPrice;
        const tax = (baseCost * 25n) / 1000n;
        const totalCost = baseCost + tax;
        if (myMoney < totalCost) {
            await sock.sendMessage(from, { text: `❌ Uang tidak cukup!\n- Harga: Rp ${formatRupiah(baseCost)}\n- Pajak (2.5%): Rp ${formatRupiah(tax)}\n- Total: Rp ${formatRupiah(totalCost)}\n- Uangmu: Rp ${formatRupiah(myMoney)}` }, { quoted: m });
            return;
        }
        const newMoney = myMoney - totalCost;
        const newOwned = toBig(u.crypto[coinId] || 0) + amount;
        u.money = fromBig(newMoney);
        u.crypto[coinId] = fromBig(newOwned);
        updateUserData(senderNumber, { money: u.money, crypto: u.crypto });
        await sock.sendMessage(from, { text: `_Succes_\n\nBuy: _*${formatRupiah(amount)}* koin *${targetCoin.name}*_.\n- Harga: Rp ${formatRupiah(baseCost)}\n- Pajak (2.5%): Rp ${formatRupiah(tax)}\n- Total: Rp ${formatRupiah(totalCost)}` }, { quoted: m });
    }
    else if (command === "csell") {
        const parsed = parseBuySellArgs(args);
        if (!parsed) { await sock.sendMessage(from, { text: "❌ Format salah!\nContoh: `.csell 1 100` atau `.csell SGD 100` atau `.csell SGD all`" }, { quoted: m }); return; }
        const { coinInput, amountStr: q2 } = parsed;
        const targetCoin = findCoin(coinInput);
        if (!targetCoin) { await sock.sendMessage(from, { text: `❌ Saham *${coinInput}* gak ketemu!\nCek \`.cr\` - bisa pake nomor (1-6) atau nama (SGD / HCC / LCLS / dll)` }, { quoted: m }); return; }
        const coinId = targetCoin.id;
        const owned = toBig(u.crypto[coinId] || 0);
        if (owned <= 0n) { await sock.sendMessage(from, { text: `❌ Kamu tidak memiliki koin *${targetCoin.name}* untuk dijual!` }, { quoted: m }); return; }
        let amount = 0n;
        if (q2.toLowerCase() === "all") amount = owned;
        else {
            const parsedAmt = parseInputNumber(q2);
            if (parsedAmt === null || parsedAmt <= 0n) { await sock.sendMessage(from, { text: "❌ Jumlah jual harus angka yang valid!" }, { quoted: m }); return; }
            amount = parsedAmt;
        }
        if (amount > owned) { await sock.sendMessage(from, { text: `❌ Kamu hanya memiliki *${formatRupiah(owned)}* koin *${targetCoin.name}*!` }, { quoted: m }); return; }
        const prices = getMarketPrices(DB_DIR, MARKET_FILE);
        const coinPrice = BigInt(prices[coinId].price);
        const grossEarned = amount * coinPrice;
        const tax = (grossEarned * 25n) / 1000n;
        const netEarned = grossEarned - tax;
        const newMoney = toBig(u.money) + netEarned;
        u.money = fromBig(newMoney);
        u.crypto[coinId] = fromBig(owned - amount);
        updateUserData(senderNumber, { money: u.money, crypto: u.crypto });
        await sock.sendMessage(from, { text: `_Succes_\n\nSell: _*${formatRupiah(amount)}* koin *${targetCoin.name}*_.\n- Uang Kotor: Rp ${formatRupiah(grossEarned)}\n- Pajak (2.5%): Rp ${formatRupiah(tax)}\n- Diterima Bersih: Rp ${formatRupiah(netEarned)}` }, { quoted: m });
    }
}