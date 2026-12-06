import { downloadMediaMessage } from "@whiskeysockets/baileys";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const CHAR_OWNERS_FILE = "./database/charOwners.json";
const LP_PP_DIR = "./database/lp_pp";
const DB_FILE = "./database/database.json";
const cleanNum = (v = "") => String(v).split("@")[0].split(":")[0].replace(/\D/g, "");
const formatRp = (n) => {
    let num = 0;
    try {
        if (typeof n === "bigint") {
            if (n >= 1000000000000000000000n) {
                const s = n.toString();
                const exp = s.length - 1;
                const mant = (s[0] + "." + s.slice(1, 3)).replace(/\.?0+$/, "");
                return mant + "e" + exp;
            }
            return Number(n).toLocaleString("id-ID");
        }
        num = Number(n) || 0;
    } catch { return "0"; }
    const abs = Math.abs(num);
    if (abs >= 1e21) {
        let e = num.toExponential(2);
        e = e.replace(/\.?0+e/, "e").replace("e+", "e");
        return e;
    }
    return Math.floor(num).toLocaleString("id-ID");
};
const OWNER_NUMBERS = ["6289529107162", "628521633394", "60196381032"];
const OWNER_LIDS = ["6289529107162", "60196381032", "628521633394"];
const isOwnerNum = (num) => {
    const cleaned = cleanNum(num);
    return OWNER_NUMBERS.includes(cleaned) || OWNER_LIDS.includes(cleaned);
};

const PROCESSED_FILE = "./database/processed_msg.json";
function alreadyProcessed(msgId) {
    if (!msgId) return false;
    try {
        let arr = [];
        try { arr = JSON.parse(fs.readFileSync(PROCESSED_FILE, "utf-8")); } catch { arr = []; }
        if (!Array.isArray(arr)) arr = [];
        if (arr.includes(msgId)) return true;
        arr.push(msgId);
        if (arr.length > 500) arr = arr.slice(-500);
        fs.mkdirSync(path.dirname(PROCESSED_FILE), { recursive: true });
        fs.writeFileSync(PROCESSED_FILE, JSON.stringify(arr));
        return false;
    } catch { return false; }
}
function isMainBot(sock) { return true; }

const unwrap = (message) => message?.ephemeralMessage?.message || message?.viewOnceMessage?.message || message?.viewOnceMessageV2?.message || message;
const pick = (arr, fallback) => {
    if (!arr || !arr.length) return fallback;
    return arr[Math.floor(Math.random() * arr.length)];
};

const readDB = () => { try { return JSON.parse(fs.readFileSync(DB_FILE, "utf-8")); } catch { return {}; } };
const findUserByNum = (num) => {
    const t = cleanNum(num);
    if (!t) return null;
    const db = readDB();
    for (const [k, v] of Object.entries(db)) {
        if (cleanNum(k) === t || cleanNum(v?.lid) === t || cleanNum(v?.phone) === t || cleanNum(v?.nomor) === t) return { key: k, data: v };
    }
    return null;
};

const MAX_LP = 750;
const NIKAH_MIN_LP = 100;
const PENDING_PP_DIR = "./database/lp_pp_pending";
const PENDING_PP_FILE = "./database/lp_pp_pending.json";
const PENDING_TTL = 24 * 60 * 60 * 1000;
const SETLP_LIMIT_PER_DAY = 3;
const SETLP_COOLDOWN_MS = 60 * 60 * 1000;
const SETLP_MAX_SIZE = 10 * 1024 * 1024;

const TOTAL_KEHAMILAN_JAM = 12;
const TOTAL_KEHAMILAN_MS = TOTAL_KEHAMILAN_JAM * 60 * 60 * 1000;

const MAX_MOOD = 100;
const getMood = (p) => Math.max(0, Math.min(MAX_MOOD, Number(p?.mood ?? 50)));
const moodEmoji = (mood) => mood >= 80 ? "😍" : mood >= 60 ? "😊" : mood >= 40 ? "😐" : mood >= 20 ? "😒" : "😡";
const moodBar = (mood) => {
    const isi = Math.round(mood / 10);
    return "█".repeat(isi) + "░".repeat(10 - isi);
};

const parseGenderAnak = (s = "") => {
    const t = String(s).toLowerCase().trim();
    if (["laki", "laki-laki", "cowo", "cowok", "pria", "l", "boy"].includes(t)) return "laki";
    if (["perempuan", "cewe", "cewek", "wanita", "p", "girl"].includes(t)) return "perempuan";
    return null;
};
const genderAnakEmoji = (g) => g === "perempuan" ? "👧" : "👦";
const genderAnakLabel = (g) => g === "perempuan" ? "Perempuan" : "Laki-laki";
const getOrRollGenderLahir = (p, senderNumber, updateUserData) => {
    if (p?.pendingAnakGender === "laki" || p?.pendingAnakGender === "perempuan") return p.pendingAnakGender;
    const g = Math.random() < 0.5 ? "laki" : "perempuan";
    try { updateUserData(senderNumber, { pasangan: { ...p, pendingAnakGender: g } }); } catch {}
    return g;
};

const MAX_FOOD_PER_SLOT = 99;
const MAX_FOOD_SLOTS = 15;
const baseFoodName = (k) => String(k || "").replace(/\s*#\d+$/, "");
const foodCountOf = (v) => (typeof v === "number" ? v : Number(v?.qty ?? v?.jumlah ?? v?.count ?? v?.amount ?? 0)) || 0;
const countFoodSlots = (user) => {
    const inv = user?.inventory || {};
    return Object.keys(inv).filter(k => foodCountOf(inv[k]) > 0).length;
};
const foodTotal = (user, base) => {
    const inv = user?.inventory || {};
    return Object.keys(inv).filter(k => baseFoodName(k) === base).reduce((a, k) => a + foodCountOf(inv[k]), 0);
};
const foodStacks = (user, base) => {
    const inv = user?.inventory || {};
    return Object.keys(inv).filter(k => baseFoodName(k) === base && foodCountOf(inv[k]) > 0).sort((a, b) => {
        const na = a === base ? 1 : parseInt(a.split("#")[1]) || 1;
        const nb = b === base ? 1 : parseInt(b.split("#")[1]) || 1;
        return na - nb;
    });
};
const normalizeFood = (inv, base) => {
    let total = Object.keys(inv).filter(k => baseFoodName(k) === base).reduce((a, k) => a + foodCountOf(inv[k]), 0);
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
export const addFoodSlot = (user, name, qty) => {
    if (!user.inventory) user.inventory = {};
    const inv = user.inventory;
    const base = baseFoodName(name);
    let sisa = qty;
    let masuk = 0;
    for (const k of foodStacks(user, base)) {
        if (sisa <= 0) break;
        const bisa = MAX_FOOD_PER_SLOT - foodCountOf(inv[k]);
        if (bisa <= 0) continue;
        const m = Math.min(sisa, bisa);
        const old = inv[k];
        inv[k] = typeof old === "number" ? old + m : { ...old, qty: foodCountOf(old) + m, jumlah: foodCountOf(old) + m, count: foodCountOf(old) + m };
        sisa -= m; masuk += m;
    }
    let idx = 1;
    const stacks = foodStacks(user, base);
    if (stacks.length) idx = Math.max(...stacks.map(k => k === base ? 1 : parseInt(k.split("#")[1]) || 1)) + 1;
    while (sisa > 0) {
        if (countFoodSlots(user) >= MAX_FOOD_SLOTS) break;
        const key = idx === 1 && !inv[base] ? base : `${base} #${idx}`;
        if (inv[key]) { idx++; continue; }
        const m = Math.min(sisa, MAX_FOOD_PER_SLOT);
        inv[key] = m;
        sisa -= m; masuk += m;
        idx++;
    }
    return { masuk, sisa };
};
const removeFoodSlot = (inv, base, qty) => {
    const total = Object.keys(inv).filter(k => baseFoodName(k) === base).reduce((a, k) => a + foodCountOf(inv[k]), 0);
    const ambil = Math.min(qty, total);
    if (ambil <= 0) return 0;
    let sisaAmbil = ambil;
    const stacks = Object.keys(inv).filter(k => baseFoodName(k) === base && foodCountOf(inv[k]) > 0).sort((a, b) => {
        const na = a === base ? 1 : parseInt(a.split("#")[1]) || 1;
        const nb = b === base ? 1 : parseInt(b.split("#")[1]) || 1;
        return na - nb;
    });
    for (const k of stacks) {
        if (sisaAmbil <= 0) break;
        const kurang = Math.min(sisaAmbil, foodCountOf(inv[k]));
        const after = foodCountOf(inv[k]) - kurang;
        if (after <= 0) delete inv[k];
        else if (typeof inv[k] === "number") inv[k] = after;
        else inv[k] = { ...inv[k], qty: after, jumlah: after, count: after };
        sisaAmbil -= kurang;
    }
    normalizeFood(inv, base);
    return ambil;
};

function applyMoodDecay(user, key, updateUserData) {
    const p = user?.pasangan;
    if (!p) return user;
    const now = Date.now();
    if (!p.moodAt) {
        const np = { ...p, moodAt: now };
        try { updateUserData(key, { pasangan: np }); } catch {}
        return { ...user, pasangan: np };
    }
    const jamLewat = Math.floor((now - Number(p.moodAt)) / (60 * 60 * 1000));
    if (jamLewat <= 0) return user;
    const moodBaru = Math.max(0, getMood(p) - jamLewat);
    const np = { ...p, mood: moodBaru, moodAt: Number(p.moodAt) + jamLewat * 60 * 60 * 1000 };
    try { updateUserData(key, { pasangan: np }); } catch {}
    return { ...user, pasangan: np };
}

function getHamilInfo(p) {
    if (!p?.pendingHamil) return null;
    const mulai = Number(p.hamilMulai || 0);
    if (!mulai) return { sisaMs: TOTAL_KEHAMILAN_MS, udahLahir: false, persen: 0, bulan: "0.0", mulai: 0 };
    const elapsed = Date.now() - mulai;
    const sisaMs = TOTAL_KEHAMILAN_MS - elapsed;
    return {
        sisaMs: Math.max(0, sisaMs),
        udahLahir: sisaMs <= 0,
        persen: Math.min(100, Math.floor((elapsed / TOTAL_KEHAMILAN_MS) * 100)),
        bulan: (Math.min(1, elapsed / TOTAL_KEHAMILAN_MS) * 9).toFixed(1),
        mulai,
    };
}
function formatSisa(ms) {
    const totalMenit = Math.ceil(ms / (1000 * 60));
    const jam = Math.floor(totalMenit / 60);
    const menit = totalMenit % 60;
    if (jam <= 0) return `${menit} menit`;
    return `${jam} jam ${menit} menit`;
}

const MAHAR = [
    { emoji: "💍", name: "Cincin Perak", price: 50000 },
    { emoji: "💎", name: "Cincin Berlian", price: 250000 },
    { emoji: "🏡", name: "Rumah Impian", price: 1000000 },
    { emoji: "🏰", name: "Istana Kerajaan", price: 5000000 },
];

const readPending = () => { try { return JSON.parse(fs.readFileSync(PENDING_PP_FILE, "utf-8")); } catch { return {}; } };
const writePending = (obj) => {
    try {
        fs.mkdirSync(path.dirname(PENDING_PP_FILE), { recursive: true });
        fs.writeFileSync(PENDING_PP_FILE, JSON.stringify(obj, null, 2));
    } catch (e) { console.log("[setlp] gagal tulis pending:", e.message); }
};
const rmFile = (f) => { try { if (f && fs.existsSync(f)) fs.unlinkSync(f); } catch {} };
const isNikah = (p, lp) => p?.nikah === true || (p?.nikah === undefined && lp >= 1000);

function installPp(numKey, buf, isVideo) {
    if (!fs.existsSync(LP_PP_DIR)) fs.mkdirSync(LP_PP_DIR, { recursive: true });
    for (const ext of [".jpg", ".png", ".mp4"]) rmFile(path.join(LP_PP_DIR, numKey + ext));
    fs.writeFileSync(path.join(LP_PP_DIR, numKey + (isVideo ? ".mp4" : ".jpg")), buf);
}

const ppInfoCaption = (r) => {
    const numKey = cleanNum(r.senderNumber);
    return `*SETLP PP - OWNER ONLY*\nID: ${r.reqId}\n\n👤 Pengirim: ${r.pushName || "-"} (${numKey})\n💘 Pasangan: ${r.pasangan}\n💬 Chat: ${String(r.chat).endsWith("@g.us") ? "Grup" : "Private"}\n🎞️ Tipe: ${r.isVideo ? "Video (PTV)" : "Foto"}\n\nReply di DM ini aja:\n1. Accept\n2. Decline <alasan>\n\nAtau ketik: *.setlp acc ${r.reqId}* / *.setlp decline ${r.reqId} <alasan>*`;
};

async function notifyOwners(sock, content) {
    const berhasil = [];
    const coba = async (jids) => {
        for (const jid of jids) {
            try {
                const res = await sock.sendMessage(jid, content);
                console.log(`[SETLP] kekirim ke ${jid} msgId=${res?.key?.id || "?"}`);
                return true;
            } catch (e) {
                console.log(`[SETLP] GAGAL kirim ke ${jid}:`, e.message);
            }
        }
        return false;
    };
    for (const num of OWNER_NUMBERS) {
        const kandidat = [num + "@s.whatsapp.net"];
        if (await coba(kandidat)) berhasil.push(num);
    }
    if (!berhasil.length) {
        for (const lid of OWNER_LIDS) {
            if (await coba([lid + "@lid"])) berhasil.push(lid);
        }
    }
    return berhasil;
}

async function processSetlp(sock, from, m, reqId, isAcc, reason = "") {
    const pend = readPending();
    const r = pend[reqId];
    if (!r) return sock.sendMessage(from, { text: "⚠️ Request ini sudah diproses atau sudah kedaluwarsa." }, { quoted: m });
    const who = r.pushName || cleanNum(r.senderNumber);
    if (isAcc) {
        try {
            installPp(cleanNum(r.senderNumber), fs.readFileSync(r.file), r.isVideo);
        } catch (e) {
            return sock.sendMessage(from, { text: "❌ Gagal masang PP: " + e.message }, { quoted: m });
        }
        rmFile(r.file);
        delete pend[reqId];
        writePending(pend);
        try { await sock.sendMessage(r.chat, { text: `✅ PP *${r.pasangan}* punya ${who} di-Accept!\nCek: *.lp*` }); } catch (e) { console.log("[SETLP] gagal kabari pemohon:", e.message); }
        return sock.sendMessage(from, { text: `✅ ACCEPT. ${who} sudah dikabari.` }, { quoted: m });
    }
    const alasan = String(reason || "").trim() || "Tanpa alasan";
    rmFile(r.file);
    delete pend[reqId];
    writePending(pend);
    try { await sock.sendMessage(r.chat, { text: `❌ PP *${r.pasangan}* punya ${who} ditolak Staff.\nAlasan: ${alasan}` }); } catch (e) { console.log("[SETLP] gagal kabari pemohon:", e.message); }
    return sock.sendMessage(from, { text: `❌ Ditolak. ${who} sudah dikabari.` }, { quoted: m });
}

const MONEY_PER_LP = 500;
const MAX_QTY = 100;

const FOODS = [
    { emoji: "🍙", name: "Onigiri", price: 2500, lp: 5, mood: 4, respon: [
        `"Waaah Onigiri! Makasih ya, aku suka banget yang isi tuna.."`,
        `"Hmm, nasinya pulen banget, kamu yang bikin?"`,
        `"Hehe, aku makan yaa.. aam!"`,
    ]},
    { emoji: "🍡", name: "Dango", price: 5000, lp: 11, mood: 6, respon: [
        `"Dango! Manis banget, kayak kamu.. ehehe.."`,
        `"Satu tusuk buat aku, satu buat kamu ya, suap-suapan.."`,
        `"Kenyal-kenyal gini enak banget.."`,
    ]},
    { emoji: "🍜", name: "Ramen", price: 10000, lp: 23, mood: 10, respon: [
        `"Ramen! Kuahnya anget banget, cocok buat hujan-hujan gini.."`,
        `"Slurpp.. enak banget! Mie-nya kenyal, kamu tau aja selera aku.."`,
        `"Hati-hati, kuahnya muncrat kemana-mana nih, lapin dong.."`,
    ]},
    { emoji: "🍣", name: "Sushi", price: 25000, lp: 30, mood: 12, respon: [
        `"Sushi! Kamu royal banget sih hari ini.."`,
        `"Yang salmonnya buat aku ya, yang tuna buat kamu.."`,
        `"Hmm! Seger banget, makasih udah traktir.."`,
    ]},
    { emoji: "🍱", name: "Bento Spesial", price: 50000, lp: 105, mood: 20, respon: [
        `"Waaah bentonya lucu banget! Dibentuk-bentuk gini, sayang mau dimakan.."`,
        `"Kamu bikinin bento buat aku? Romantis banget sih.."`,
        `"Isinya lengkap banget, ada ayam, telur, sayur.. makasih yaa.."`,
    ]},
    { emoji: "🎂", name: "Kue Ulang Tahun", price: 100000, lp: 160, mood: 25, respon: [
        `"KUE! Buat aku? Hari ini bukan ultah aku, tapi makasih banget.."`,
        `"Tiup lilinnya bareng yuk, terus make a wish.."`,
        `"Manis banget, tapi masih kalah manis sama kamu, ehehe.."`,
    ]},
];

const GIFT_STATS = [
    { keys: ["onigiri"], emoji: "🍙", lp: 5, mood: 4 },
    { keys: ["kue", "kue ulang tahun", "cake"], emoji: "🎂", lp: 15, mood: 10 },
    { keys: ["coklat", "cokelat", "chocolate", "choco"], emoji: "🍫", lp: 10, mood: 8 },
    { keys: ["dango"], emoji: "🍡", lp: 11, mood: 6 },
    { keys: ["ramen"], emoji: "🍜", lp: 23, mood: 10 },
    { keys: ["sushi"], emoji: "🍣", lp: 30, mood: 12 },
    { keys: ["bento"], emoji: "🍱", lp: 105, mood: 20 },
];
const getGiftStat = (nama) => {
    const n = String(nama || "").toLowerCase();
    for (const s of GIFT_STATS) if (s.keys.some(k => n.includes(k))) return s;
    const f = FOODS.find(x => n.includes(x.name.toLowerCase()));
    if (f) return { emoji: f.emoji, lp: f.lp, mood: f.mood };
    return { emoji: "🍽️", lp: 3, mood: 4 };
};
const getShopInvList = (user) => {
    const seen = new Map();
    for (const field of ["inventory", "makanan", "items", "food", "foods", "shopInventory", "shopItems"]) {
        const obj = user?.[field];
        if (!obj || typeof obj !== "object") continue;
        if (Array.isArray(obj)) {
            for (const it of obj) {
                const nama = typeof it === "string" ? it : (it?.name || it?.nama);
                if (!nama || seen.has(nama.toLowerCase())) continue;
                seen.set(nama.toLowerCase(), { field, key: nama, nama, count: typeof it === "object" ? (it.count || it.qty || it.jumlah || 1) : 1, emoji: it?.emoji || "" });
            }
        } else {
            for (const [k, v] of Object.entries(obj)) {
                if (seen.has(k.toLowerCase())) continue;
                const count = foodCountOf(v);
                if (!count) continue;
                seen.set(k.toLowerCase(), { field, key: k, nama: (typeof v === "object" && (v.name || v.nama)) || k, count, emoji: (typeof v === "object" && v.emoji) || "" });
            }
        }
    }
    const list = [...seen.values()];
    list.sort((a, b) => {
        const ba = baseFoodName(a.nama), bb = baseFoodName(b.nama);
        if (ba !== bb) return ba.localeCompare(bb);
        const na = a.nama === ba ? 1 : parseInt(a.nama.split("#")[1]) || 1;
        const nb = b.nama === bb ? 1 : parseInt(b.nama.split("#")[1]) || 1;
        return na - nb;
    });
    return list;
};

const HOBBIES_LIST = [
    { name: "Warna Favorit", answer: [
        `"Aku paling suka warna pastel lembut, kayak biru muda atau pink peach gitu! Kalau kamu?"`,
        `"Suka warna hitam dan putih sih, klasik dan elegan.."`,
        `"Warna merah menyala! Biar keliatan bersemangat terus.."`,
    ]},
    { name: "Makanan Kesukaan", answer: [
        `"Aku suka banget makanan yang manis-manis atau berkuah hangat!"`,
        `"Makanan pedas nomor satu! Semakin pedas semakin nagih.."`,
        `"Suka makanan rumahan buatan kamu dong pastinya.."`,
    ]},
    { name: "Minuman Favorit", answer: [
        `"Es teh manis dingin pas cuaca panas, atau cokelat hangat pas malam hari."`,
        `"Boba milk tea dengan extra pudding!"`,
        `"Matcha latte is the best!"`,
    ]},
    { name: "Genre Musik", answer: [
        `"Aku suka musik lofi yang santai buat pengantar tidur."`,
        `"Pop romantis atau lagu-lagu indie lokal yang melankolis."`,
        `"Musik pop ceria biar mood naik terus!"`,
    ]},
    { name: "Film / Anime Favorit", answer: [
        `"Suka anime romance slice-of-life yang bikin senyum-senyum sendiri."`,
        `"Film action petualangan yang seru dan menegangkan!"`,
        `"Film horor, tapi nanti aku bakal meluk kamu kalau takut hehe.."`,
    ]},
    { name: "Hobi Waktu Luang", answer: [
        `"Biasanya baca novel, dengerin musik, atau rebahan sambil chattan sama kamu."`,
        `"Main game atau nonton series marathon seharian."`,
        `"Suka jalan-jalan sore cari angin segar."`,
    ]},
    { name: "Musim Favorit", answer: [
        `"Musim hujan! Suasananya adem, paling enak pelukan sama kamu."`,
        `"Musim semi, banyak bunga mekar yang indah."`,
    ]},
    { name: "Hewan Peliharaan", answer: [
        `"Suka kucing oren yang gemesin dan bobo terus!"`,
        `"Anjing yang setia dan aktif, atau kelinci yang imut."`,
    ]},
    { name: "Destinasi Impian", answer: [
        `"Pegunungan yang sejuk dengan pemandangan kabut pagi."`,
        `"Pantai tropis pas sunset sore-sore bareng kamu."`,
        `"Jalan-jalan ke kota klasik di luar negeri."`,
    ]},
    { name: "Waktu Favorit Sehari-hari", answer: [
        `"Jam sore pas matahari mau tenggelam, warnanya bagus banget."`,
        `"Malam hari yang tenang buat ngobrol santai."`,
    ]},
    { name: "Olahraga Pilihan", answer: [
        `"Jalan santai keliling taman kompleks."`,
        `"Badminton atau sepedaan santai."`,
    ]},
    { name: "Aroma / Parfum Kesukaan", answer: [
        `"Aroma vanilla yang manis atau wangi bunga lavender yang menenangkan."`,
        `"Wangi citrus yang fresh dan seger."`,
    ]},
    { name: "Hal yang Paling Ditakuti", answer: [
        `"Takut banget kehilangan kamu ih.. jangan ngomong gitu."`,
        `"Takut tempat gelap dan sendirian."`,
    ]},
    { name: "Cita-cita / Impian Sederhana", answer: [
        `"Punya rumah kecil yang nyaman dan hidup bahagia sama kamu selamanya."`,
        `"Bisa keliling dunia bareng orang tersayang."`,
    ]},
    { name: "Hal yang Bikin Mood Langsung Bagus", answer: [
        `"Dapat pesan 'Udah makan belum?' dari kamu.."`,
        `"Dikasih makanan enak atau pujian tulus hari ini."`,
    ]}
];

function parseUang(s = "") {
    let t = String(s).toLowerCase().replace(/rp|_/g, "").replace(/\s/g, "");
    if (!t) return 0;
    const eMatch = t.match(/^([\d.,]+)e(\d+)$/);
    if (eMatch) {
        const base = parseFloat(eMatch[1].replace(",", "."));
        if (isNaN(base)) return 0;
        return Math.floor(base * Math.pow(10, Number(eMatch[2])));
    }
    const m = t.match(/^([\d.,]+)(k|rb|jt|jta|m|b|t|tr)?$/);
    if (!m) return 0;
    const mult = { k: 1e3, rb: 1e3, jt: 1e6, jta: 1e6, m: 1e6, b: 1e9, t: 1e12, tr: 1e12 }[m[2]] || 1;
    const num = m[2]
        ? parseFloat(m[1].replace(",", "."))
        : parseInt(m[1].replace(/[.,]/g, ""), 10);
    if (isNaN(num)) return 0;
    return Math.floor(num * mult) || 0;
}

async function downloadImg(img) {
    if (!img) return null;
    const tries = [img, `https://wsrv.nl/?url=${encodeURIComponent(img)}&output=jpg`];
    for (const u of tries) {
        try {
            const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(10000) });
            if (!r.ok) continue;
            const b = Buffer.from(await r.arrayBuffer());
            if (b.length < 2000) continue;
            if (b.slice(0, 10).toString().toLowerCase().includes("<html")) continue;
            return b;
        } catch {}
    }
    return null;
}
function getLpPpPath(senderNumber) {
    if (!fs.existsSync(LP_PP_DIR)) fs.mkdirSync(LP_PP_DIR, { recursive: true });
    const base = path.join(LP_PP_DIR, cleanNum(senderNumber));
    if (fs.existsSync(base + ".mp4")) return { file: base + ".mp4", type: "video" };
    if (fs.existsSync(base + ".jpg")) return { file: base + ".jpg", type: "image" };
    if (fs.existsSync(base + ".png")) return { file: base + ".png", type: "image" };
    return null;
}

const menuMakanan = (user) => {
    const rows = FOODS.map((f, i) => `${i + 1}. ${f.emoji} ${f.name} — Rp ${formatRp(f.price)} (+${f.lp} LP, +${f.mood} Mood)`);
    const moodNow = getMood(user.pasangan);
    return `💖 *GIVELP - ${user.pasangan.name}*\n\n🍽️ *Menu Makanan*\n\n${rows.join("\n")}\n\n💖 LP: ${user.pasangan.lp || user.pasangan.affection || 0} / ${MAX_LP}\n${moodEmoji(moodNow)} Mood: ${moodNow} / ${MAX_MOOD} [${moodBar(moodNow)}]\n💰 Duit lu: Rp ${formatRp(user.money)}\n\nReply pesan ini pake nomor makanan.\nMau lebih dari 1? Tulis jumlahnya: *2 3* (nomor 2, sebanyak 3)`;
};

export async function handleLoveCommands(sock, from, command, args, text, msg, m, user, senderNumber, updateUserData, isOwner = false) {
    if (args?.[0] && String(args[0]).toLowerCase() === String(command).toLowerCase()) args = args.slice(1);
    const ownerFlag = isOwner === true || isOwnerNum(senderNumber);
    user = applyMoodDecay(user, senderNumber, updateUserData);

    if (["lp", "lovepartner"].includes(command)) {
        const ctx = msg?.extendedTextMessage?.contextInfo || msg?.imageMessage?.contextInfo || msg?.videoMessage?.contextInfo;
        const botNums = [sock.user?.id, sock.user?.lid].filter(Boolean).map(cleanNum);
        let targetRaw = ctx?.mentionedJid?.[0] || ctx?.participant || null;
        if (targetRaw && botNums.includes(cleanNum(targetRaw))) targetRaw = null;
        if (!targetRaw) {
            const digits = (args || []).map((a) => String(a).replace(/\D/g, "")).find((d) => d.length >= 9);
            if (digits) targetRaw = digits + "@s.whatsapp.net";
        }
        let tUser = user, tKey = senderNumber, isOther = false;
        if (targetRaw) {
            const found = findUserByNum(targetRaw);
            const sameAsMe = cleanNum(targetRaw) === cleanNum(senderNumber) || (found && cleanNum(found.key) === cleanNum(senderNumber));
            if (!sameAsMe) {
                if (!found) {
                    return sock.sendMessage(from, { text: `❌ @${cleanNum(targetRaw)} belum terdaftar di bot.`, mentions: [targetRaw] }, { quoted: m });
                }
                tUser = applyMoodDecay(found.data, found.key, updateUserData);
                tKey = found.key;
                isOther = true;
            }
        }
        const tName = isOther ? (tUser?.name || cleanNum(tKey)) : (m.pushName || "User");
        if (!tUser?.pasangan) {
            if (isOther) return sock.sendMessage(from, { text: `💔 *${tName}* masih jomblo.` }, { quoted: m });
            return sock.sendMessage(from, { text: "💔 Lu masih jomblo.\nCari dulu: *.char <nama>* -> reply *1*" }, { quoted: m });
        }
        const p = tUser.pasangan;
        const lp = p.lp || p.affection || 0;
        const married = isNikah(p, lp);
        const status = married ? "💍 Nikah" : "💘 Pacaran";
        const sejak = p.dilamarAt ? new Date(p.dilamarAt).toLocaleDateString("id-ID") : "-";
        let nikahInfo = "";
        if (married) nikahInfo = `\n💍 Mahar: ${p.mahar || "-"}`;
        else if (!isOther && lp >= NIKAH_MIN_LP) nikahInfo = `\n💍 Udah bisa nikah! Ketik *.nikah*`;
        else if (!isOther) nikahInfo = `\n💍 Bisa nikah di ${NIKAH_MIN_LP} LP (kurang ${NIKAH_MIN_LP - lp})`;
        const uangPasangan = Number(p.uang || p.money || 0);
        const menuBawah = isOther ? "" : ``;
        const hamil = getHamilInfo(p);
        const hamilLine = hamil ? (hamil.udahLahir ? `\n👶 Udah lahir! ${p.pendingAnakGender ? `${genderAnakEmoji(p.pendingAnakGender)} ${genderAnakLabel(p.pendingAnakGender)}` : "Gender di-random bot"} - Kasih nama: .cknd <nama>` : `\n🤰 Hamil ${hamil.bulan} bulan (${hamil.persen}%) - lahir ${formatSisa(hamil.sisaMs)} lagi`) : "";
        const moodNow = getMood(p);
        const txt = `*──────── ୨୧ ─────────*\n👤 ${tName} ❤️ ${p.name}\n*───────────────────────*\n*${p.name}*\n_↓from↓_\n📺 ${p.anime || "-"}\n*──────── ୨୧ ─────────*\n*╭─────────────────────*\n│Status: ${status}\n│💖 Love: ${Math.min(lp, MAX_LP)} / ${MAX_LP}\n│${moodEmoji(moodNow)} Mood: ${moodNow} / ${MAX_MOOD} [${moodBar(moodNow)}]\n│💰 Uang Pasangan: Rp ${formatRp(uangPasangan)}\n│📅 Sejak: ${sejak}${hamilLine}${menuBawah}\n*╰─────∞─────*`;
        const custom = getLpPpPath(tKey);
        if (custom) {
            const buf = fs.readFileSync(custom.file);
            if (custom.type === "video") {
                await sock.sendMessage(from, { video: buf, ptv: true }, { quoted: m });
                return sock.sendMessage(from, { text: txt }, { quoted: m });
            }
            return sock.sendMessage(from, { image: buf, caption: txt }, { quoted: m });
        }
        const imgBuf = await downloadImg(p.image);
        if (imgBuf) return sock.sendMessage(from, { image: imgBuf, caption: txt }, { quoted: m });
        return sock.sendMessage(from, { text: txt + (isOther ? "" : `\n\n_(Belum ada PP, set pake .setlp pp)_`) }, { quoted: m });
    }

    if (["act", "aksi", "interaksi"].includes(command)) {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "❌ Lu jomblo, mau interaksi sama siapa?\nCari dulu: *.char <nama>*" }, { quoted: m });
        const p = user.pasangan;
        return sock.sendMessage(from, {
            text: `💖 *MENU AKSI & INTERAKSI - ${p.name}*\n\nPilih aktivitas romantis bersama pasanganmu:\n\n1. 🤗 *Peluk Mesra* (Makin dekat & nambah keintiman)\n2. 🌸 *Kencan Santai* (Jalan-jalan berdua)\n3. 💬 *Tanya Hobby & Kesukaan* (Ngobrol santai seputar hal favorit)\n4. 🎁 *Beri Kejutan Kecil* (Bikin pasangan senyum-senyum)\n5. 📸 *Foto Bareng* (Abadikan momen kebersamaan)\n\nReply pesan ini dengan mengetik *nomor* pilihan aksi di atas!`
        }, { quoted: m });
    }

    if (command === "__REPLY_ACT__") {
        if (!user?.pasangan) return;
        const p = user.pasangan;
        const pilihan = String(text || "").trim();
        if (pilihan === "1") {
            const responsPeluk = [
                `"Ehmm.. pelukan sama kamu selalu bikin aku tenang dan nyaman banget.."`,
                `"Erat banget pelukannya! Jangan dilepas dulu ya.."`,
                `"Duh, hangat banget.. makasih udah meluk aku hari ini!"`
            ];
            return sock.sendMessage(from, { text: `🤗 *PELUK MESRA*\n\nLu meluk *${p.name}* dengan erat dan penuh kasih sayang.\n\n${p.name}: ${pick(responsPeluk, "")}` }, { quoted: m });
        }
        if (pilihan === "2") {
            const responsKencan = [
                `"Kencan hari ini seru banget! Makasih ya udah ajak aku jalan-jalan.."`,
                `"Aku seneng banget bisa menghabiskan waktu berdua sama kamu di kafe tadi."`,
                `"Next time kita kencan ke tempat yang lebih seru lagi ya!"`
            ];
            return sock.sendMessage(from, { text: `🌸 *KENCAN SANTAI*\n\nKalian menghabiskan waktu sore berdua menikmati suasana romantis.\n\n${p.name}: ${pick(responsKencan, "")}` }, { quoted: m });
        }
        if (pilihan === "3") {
            let listHobby = `💬 *TANYA HOBBY & KESUKAAN*\n\n${p.name} seneng banget diajak ngobrol! Pilih topik apa yang mau kamu tanyakan:\n\n`;
            HOBBIES_LIST.forEach((h, idx) => {
                listHobby += `${idx + 1}. ${h.name}\n`;
            });
            listHobby += `\nReply pesan ini dengan mengetik *nomor 1 sampai 15* untuk tahu jawabannya!`;
            return sock.sendMessage(from, { text: listHobby }, { quoted: m });
        }
        if (pilihan === "4") {
            const responsKejutan = [
                `"Wah, ada kejutan buat aku?! Suka banget, kamu perhatian banget sih.."`,
                `"Terharu ih dapet kejutan manis gini dari kamu. Makasih ya sayang!"`,
                `"Kamu selalu tahu caranya bikin aku senyum seharian!"`
            ];
            return sock.sendMessage(from, { text: `🎁 *BERI KEJUTAN KECIL*\n\nLu memberikan hadiah kecil tak terduga ke *${p.name}*.\n\n${p.name}: ${pick(responsKejutan, "")}` }, { quoted: m });
        }
        if (pilihan === "5") {
            const responsFoto = [
                `"Cekrek! Wah, hasil fotonya bagus banget, kita keliatan serasi.."`,
                `"Nanti fotonya dipajang di dompet ya biar gak lupa sama aku hehe.."`,
                `"Senyum dong! Nah gitu kan manis kalau foto bareng."`
            ];
            return sock.sendMessage(from, { text: `📸 *FOTO BARENG*\n\nKalian berfoto selfie berdua dengan gaya paling romantis.\n\n${p.name}: ${pick(responsFoto, "")}` }, { quoted: m });
        }
        return;
    }

    if (command === "__REPLY_HOBBY__") {
        if (!user?.pasangan) return;
        const p = user.pasangan;
        const numHobby = parseInt(String(text || "").trim());
        if (isNaN(numHobby) || numHobby < 1 || numHobby > HOBBIES_LIST.length) {
            return sock.sendMessage(from, { text: `❌ Pilihan tidak valid! Pilih nomor antara 1 sampai ${HOBBIES_LIST.length}.` }, { quoted: m });
        }
        const selected = HOBBIES_LIST[numHobby - 1];
        const jawabanRandom = pick(selected.answer, `"${selected.name} ya? Aku suka banget hal itu kalau sama kamu!"`);
        return sock.sendMessage(from, { text: `✨ *TENTANG: ${selected.name.toUpperCase()}*\n\nLu nanya soal *${selected.name}* ke ${p.name}.\n\n${p.name}: ${jawabanRandom}` }, { quoted: m });
    }

    if (["mantan", "ex", "riwayat"].includes(command)) {
        const list = user?.mantan || user?.exChars || [];
        if (!list.length) return sock.sendMessage(from, { text: "📜 Lu belum punya mantan.\nBelum pernah putus sama siapa-siapa." }, { quoted: m });
        let t = `📜 *MANTAN LU (${list.length})*\n\n`;
        list.forEach((e, i) => {
            const nama = typeof e === "string" ? e : e.name;
            const tgl = e?.putusAt ? new Date(e.putusAt).toLocaleDateString("id-ID") : "-";
            t += `${i + 1}. ${nama}\n   Putus: ${tgl}\n   ❌ Gak bisa dilamar lagi\n`;
        });
        t += `\nChar di atas udah ke-lock buat lu selamanya.`;
        return sock.sendMessage(from, { text: t }, { quoted: m });
    }

    if (["anak", "listanak"].includes(command)) {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "❌ Lu belum punya pasangan! Cari dulu dengan .char <nama>" }, { quoted: m });
        const p = user.pasangan;
        const anakList = p.anak || [];
        if (String(args?.[0] || "").toLowerCase() === "rename") {
            const idx = parseInt(args?.[1]) - 1;
            const namaBaru = (args || []).slice(2).join(" ").trim();
            if (!anakList.length) return sock.sendMessage(from, { text: "❌ Lu belum punya anak." }, { quoted: m });
            if (isNaN(idx) || idx < 0 || idx >= anakList.length) return sock.sendMessage(from, { text: `❌ Nomor anak gak valid! Pilih 1-${anakList.length}.\nCek: *.anak*` }, { quoted: m });
            if (!namaBaru || namaBaru.length < 2) return sock.sendMessage(from, { text: "❌ Nama baru terlalu pendek!\nContoh: *.anak rename 1 Johny*" }, { quoted: m });
            if (namaBaru.length > 30) return sock.sendMessage(from, { text: "❌ Nama baru kepanjangan, max 30 huruf!" }, { quoted: m });
            const lama = anakList[idx].nama;
            const g = anakList[idx].gender || "laki";
            anakList[idx] = { ...anakList[idx], nama: namaBaru };
            updateUserData(senderNumber, { pasangan: { ...p, anak: anakList } });
            return sock.sendMessage(from, { text: `✏️ *GANTI NAMA ANAK BERHASIL!*\n\n${genderAnakEmoji(g)} Anak ke-${idx + 1}:\n*${lama}* → *${namaBaru}* (${genderAnakLabel(g)})\n\nGender, tanggal lahir, urutan gak berubah, cuma namanya aja.\nCek: *.anak*` }, { quoted: m });
        }
        if (!anakList.length) {
            return sock.sendMessage(from, { text: `👶 *DAFTAR ANAK*\n\nPasangan: *${p.name}*\nKalian belum memiliki anak.` }, { quoted: m });
        }
        let txt = `👶 *DAFTAR ANAK KELUARGA* 👶\nPasangan: *${p.name}*\nTotal Anak: ${anakList.length}\n\n`;
        anakList.forEach((anak, i) => {
            const tgl = new Date(anak.lahirAt || Date.now()).toLocaleDateString("id-ID");
            const g = anak.gender || "laki";
            txt += `${i + 1}. ${genderAnakEmoji(g)} *${anak.nama}* (${genderAnakLabel(g)} | Lahir: ${tgl})\n`;
        });
        txt += `\n✏️ Ganti nama: *.anak rename <nomor> <nama baru>*\nContoh: *.anak rename 1 Johny*`;
        return sock.sendMessage(from, { text: txt }, { quoted: m });
    }

    if (["cknd", "cekkandungan", "kandungan"].includes(command)) {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "❌ Lu belum punya pasangan!" }, { quoted: m });
        const p = user.pasangan;
        const married = isNikah(p, p.lp || p.affection || 0);
        if (!married) {
            return sock.sendMessage(from, { text: `❌ Kalian belum menikah! Status saat ini masih pacaran. Nikah dulu pakai .nikah supaya sah punya anak.` }, { quoted: m });
        }
        const anakList = p.anak || [];
        const hamil = getHamilInfo(p);
        if (!hamil) {
            return sock.sendMessage(from, { text: `🩺 *${p.name} tidak hamil*` }, { quoted: m });
        }
        if (!hamil.udahLahir) {
            if (!hamil.mulai) {
                updateUserData(senderNumber, { pasangan: { ...p, hamilMulai: Date.now() } });
            }
            if (args?.length > 0) {
                return sock.sendMessage(from, { text: `${p.name} masih mengandung (${hamil.bulan} bulan / ${hamil.persen}%)\n⏳ Sisa: *${formatSisa(hamil.sisaMs)}* lagi sampai lahir.\n\nTunggu sampai lahir, baru kasih nama: *.cknd <nama>*` }, { quoted: m });
            }
            return sock.sendMessage(from, { text: `${p.name} sedang mengandung\n📅 Usia kandungan: *${hamil.bulan} bulan* (${hamil.persen}%)\n⏳ Sisa waktu menuju kelahiran: *${formatSisa(hamil.sisaMs)}* lagi.` }, { quoted: m });
        }
        const gender = getOrRollGenderLahir(p, senderNumber, updateUserData);
        if (args?.length > 0) {
            const argsCopy = [...args];
            const last = String(argsCopy[argsCopy.length - 1] || "").toLowerCase();
            if (parseGenderAnak(last)) argsCopy.pop();
            const namaAnakBaru = argsCopy.join(" ").trim();
            if (!namaAnakBaru || namaAnakBaru.length < 2) {
                return sock.sendMessage(from, { text: "❌ Nama anak terlalu pendek atau tidak valid!" }, { quoted: m });
            }
            anakList.push({ nama: namaAnakBaru, gender, lahirAt: Date.now() });
            updateUserData(senderNumber, {
                pasangan: { ...p, anak: anakList, pendingHamil: false, hamilMulai: null, pendingAnakGender: null }
            });
            return sock.sendMessage(from, { text: `🎉 *SELAMAT!* ${genderAnakEmoji(gender)}\n\nSetelah 12 jam mengandung, akhirnya lahir!\nBayi lahir *${genderAnakLabel(gender)}*!\nAkta kelahiran telah diterbitkan!\nNama buah hati kalian resmi adalah: *${namaAnakBaru}* (${genderAnakLabel(gender)}) 💖\n\nGender nya random ya, bukan kita yang tentuin!\nCek daftar anak dengan mengetik: *.anak*` }, { quoted: m });
        }
        return sock.sendMessage(from, { text: `👶 *UDAH LAHIR!* ${genderAnakEmoji(gender)}\n\n${p.name} udah melahirkan!\nBayi nya *${genderAnakLabel(gender)}* ${genderAnakEmoji(gender)}\n\nSekarang waktunya kasih nama, gendernya udah ketauan dari lahir ya, bukan pas kasih nama!\n\nKetik: *.cknd <nama>*\nContoh: *.cknd Asep*\nContoh: *.cknd Siti*` }, { quoted: m });
    }

    if (command === "setlp") {
        if (alreadyProcessed(m?.key?.id)) return;
        const sub = (args?.[0] || "").toLowerCase();
        if (["list", "lihat", "acc", "decline", "tolak"].includes(sub)) {
            if (!ownerFlag) return sock.sendMessage(from, { text: "❌ Khusus owner!" }, { quoted: m });
            const pend = readPending();
            const now = Date.now();
            for (const [id, r] of Object.entries(pend)) {
                if (now - r.createdAt > PENDING_TTL) { rmFile(r.file); delete pend[id]; }
            }
            writePending(pend);
            if (sub === "list") {
                const items = Object.values(pend).sort((a, b) => a.createdAt - b.createdAt);
                if (!items.length) return sock.sendMessage(from, { text: "📭 Gak ada request PP yang nunggu." }, { quoted: m });
                const rows = items.map((r, i) => {
                    const menit = Math.max(0, Math.floor((now - r.createdAt) / 60000));
                    return `${i + 1}. 🆔 *${r.reqId}* - ${r.pushName || cleanNum(r.senderNumber)} / ${r.pasangan} / ${r.isVideo ? "Video" : "Foto"} / ${menit} mnt lalu`;
                });
                return sock.sendMessage(from, { text: `📋 *REQUEST PP (${items.length})*\n\n${rows.join("\n")}\n\nLihat: *.setlp lihat <id>*\nSetujui: *.setlp acc <id>*\nTolak: *.setlp decline <id> <alasan>*` }, { quoted: m });
            }
            const reqId = String(args?.[1] || "").toLowerCase();
            if (!/^[a-f0-9]{6}$/.test(reqId)) {
                return sock.sendMessage(from, { text: `❌ Format: *.setlp ${sub} <id>*\nCek ID lewat *.setlp list*` }, { quoted: m });
            }
            if (sub === "lihat") {
                const r = pend[reqId];
                if (!r) return sock.sendMessage(from, { text: "⚠️ Request ini sudah diproses atau sudah kedaluwarsa." }, { quoted: m });
                try {
                    const buf = fs.readFileSync(r.file);
                    return sock.sendMessage(from, r.isVideo ? { video: buf, caption: ppInfoCaption(r) } : { image: buf, caption: ppInfoCaption(r) }, { quoted: m });
                } catch (e) {
                    return sock.sendMessage(from, { text: "❌ File request hilang: " + e.message }, { quoted: m });
                }
            }
            if (sub === "acc") return processSetlp(sock, from, m, reqId, true);
            return processSetlp(sock, from, m, reqId, false, args.slice(2).join(" "));
        }
        if (!user?.pasangan) return sock.sendMessage(from, { text: "❌ Lu jomblo, mau set PP siapa?" }, { quoted: m });
        if (sub !== "pp") {
            return sock.sendMessage(from, { text: "❌ Format: *.setlp pp*\nKirim foto/video dengan caption *.setlp pp*, atau reply foto/video terus ketik *.setlp pp*" }, { quoted: m });
        }
        const nowLimit = Date.now();
        const lastSetlp = user?.lastSetlpAt || 0;
        const setlpDay = user?.setlpDay || "";
        const today = new Date(nowLimit).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" });
        let setlpCount = user?.setlpCount || 0;
        if (setlpDay !== today) { setlpCount = 0; }
        if (nowLimit - lastSetlp < SETLP_COOLDOWN_MS) {
            const sisa = Math.ceil((SETLP_COOLDOWN_MS - (nowLimit - lastSetlp)) / 60000);
            return sock.sendMessage(from, { text: `⏳ *SETLP PP COOLDOWN*\n\nLu baru aja set PP, tunggu *${sisa} menit* lagi.\nBiar owner gak kebanjiran.` }, { quoted: m });
        }
        if (setlpCount >= SETLP_LIMIT_PER_DAY) {
            return sock.sendMessage(from, { text: `❌ *SETLP PP HABIS*\n\nLu udah set PP *${SETLP_LIMIT_PER_DAY}x* hari ini.\nReset besok ya.` }, { quoted: m });
        }
        try {
            let mediaMsg = null;
            let isVideo = false;
            if (msg?.imageMessage || msg?.videoMessage) {
                mediaMsg = { key: m.key, message: msg };
                isVideo = !!msg.videoMessage;
            } else {
                const qInfo = msg?.extendedTextMessage?.contextInfo;
                const real = unwrap(qInfo?.quotedMessage);
                if (real?.imageMessage || real?.videoMessage) {
                    isVideo = !!real.videoMessage;
                    mediaMsg = {
                        key: { remoteJid: from, id: qInfo.stanzaId, participant: qInfo.participantAlt || qInfo.participant },
                        message: isVideo ? { videoMessage: real.videoMessage } : { imageMessage: real.imageMessage },
                    };
                }
            }
            if (!mediaMsg) return sock.sendMessage(from, { text: "❌ Gak ada foto/video-nya!\nKirim foto/video dengan caption *.setlp pp*, atau reply foto/video terus ketik *.setlp pp*" }, { quoted: m });
            const buf = await downloadMediaMessage(mediaMsg, "buffer", {}, { reuploadRequest: sock.updateMediaMessage });
            if (!buf || !buf.length) return sock.sendMessage(from, { text: "❌ Gagal download foto/video." }, { quoted: m });
            if (buf.length > SETLP_MAX_SIZE) {
                return sock.sendMessage(from, { text: `❌ File terlalu gede!\nMax: 10 MB\nFile lu: ${(buf.length / 1024 / 1024).toFixed(2)} MB` }, { quoted: m });
            }
            const numKey = cleanNum(senderNumber);
            const pend = readPending();
            const now = Date.now();
            for (const [id, r] of Object.entries(pend)) {
                if (now - r.createdAt > PENDING_TTL) { rmFile(r.file); delete pend[id]; }
            }
            const existing = Object.values(pend).find((r) => cleanNum(r.senderNumber) === numKey);
            if (existing) {
                writePending(pend);
                return sock.sendMessage(from, { text: `⏳ Request PP lu sebelumnya (ID: ${existing.reqId}) masih nunggu ACC owner.\nSabar dulu ya.` }, { quoted: m });
            }
            const reqId = crypto.randomBytes(3).toString("hex");
            fs.mkdirSync(PENDING_PP_DIR, { recursive: true });
            const file = path.join(PENDING_PP_DIR, reqId + (isVideo ? ".mp4" : ".jpg"));
            fs.writeFileSync(file, buf);
            const req = { reqId, senderNumber, pushName: m.pushName || "", chat: from, pasangan: user.pasangan.name, isVideo, file, createdAt: now };
            pend[reqId] = req;
            writePending(pend);
            try {
                updateUserData(senderNumber, { setlpCount: setlpCount + 1, setlpDay: today, lastSetlpAt: now });
            } catch {}
            const infoOwner = ppInfoCaption(req);
            await notifyOwners(sock, isVideo ? { video: buf, caption: infoOwner } : { image: buf, caption: infoOwner });
            return sock.sendMessage(from, { text: `Succes kirim ke staff.....\nID: ${reqId}\nTunggu di Accept Staff, nanti dikabarin di sini.` }, { quoted: m });
        } catch (e) {
            console.log("[SETLP ERR]", e.message);
            return sock.sendMessage(from, { text: "❌ Gagal set PP: " + e.message }, { quoted: m });
        }
    }

    if (command === "__REPLY_SETLP__") {
        if (!ownerFlag) return;
        if (alreadyProcessed(m?.key?.id)) return;
        const qMsg = unwrap(msg?.extendedTextMessage?.contextInfo?.quotedMessage);
        if (!qMsg?.imageMessage && !qMsg?.videoMessage) return;
        const cap = qMsg?.imageMessage?.caption || qMsg?.videoMessage?.caption || "";
        if (!cap.includes("SETLP PP - OWNER ONLY")) return;
        if (cap.includes("REQUEST PP")) return;
        const reqId = (cap.match(/ID:\s*([a-f0-9]{6})/i) || [])[1];
        if (!reqId) return;
        const t = String(text || "").trim();
        const low = t.toLowerCase();
        const isAcc = /^(1|acc|approve|setuju|ok|oke|accept)\b/.test(low);
        const isDec = /^(2|decline|tolak|reject)\b/.test(low);
        if (!isAcc && !isDec) return;
        if (isAcc) return processSetlp(sock, from, m, reqId.toLowerCase(), true);
        return processSetlp(sock, from, m, reqId.toLowerCase(), false, t.replace(/^(2|decline|tolak|reject)\b[:\s-]*/i, ""));
    }

    if (command === "gift") {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "❌ Lu jomblo, mau gift ke siapa?\nCari dulu: *.char <nama>*" }, { quoted: m });
        const list = getShopInvList(user);
        if (!list.length) return sock.sendMessage(from, { text: "❌ Inventory makanan lu kosong!\nBeli dulu di `.shop` / `.shop lp`" }, { quoted: m });
        const slotNow = countFoodSlots(user);
        if (!args?.length) {
            const rows = list.map((it, i) => {
                const st = getGiftStat(it.nama);
                return `${i + 1}. ${st.emoji} ${it.nama} x${it.count} (+${st.lp} LP, +${st.mood} Mood / pcs)`;
            });
            return sock.sendMessage(from, { text: `🎁 *GIFT - ${user.pasangan.name}* (Slot: ${slotNow}/${MAX_FOOD_SLOTS} | max 99/slot)\n\n${rows.join("\n")}\n\nCara: *.gift <nomor> <jumlah>*\nContoh: *.gift 1 3*\nAtau: *.gift onigiri 3*` }, { quoted: m });
        }
        let target = null;
        const pertama = String(args[0] || "").toLowerCase();
        const qty = Math.min(Math.max(parseInt(args[1]) || 1, 1), MAX_QTY);
        if (/^\d+$/.test(pertama)) {
            target = list[parseInt(pertama) - 1];
            if (!target) return sock.sendMessage(from, { text: `❌ Nomor gak ada (1-${list.length}).\nCek: *.gift*` }, { quoted: m });
        } else {
            target = list.find(it => it.nama.toLowerCase().includes(pertama));
            if (!target) return sock.sendMessage(from, { text: `❌ Gak nemu "${args[0]}" di inventory lu.\nCek: *.gift*` }, { quoted: m });
        }
        const base = baseFoodName(target.nama);
        const totalPunya = foodTotal(user, base);
        if (totalPunya < qty) return sock.sendMessage(from, { text: `❌ Stok ${base} kurang!\nPunya: ${totalPunya}x (total semua slot), mau gift: ${qty}x` }, { quoted: m });
        const stat = getGiftStat(base);
        const p = user.pasangan;
        const lpLama = p.lp || p.affection || 0;
        const moodLama = getMood(p);
        const lpBaru = Math.min(MAX_LP, lpLama + stat.lp * qty);
        const moodBaru = Math.min(MAX_MOOD, moodLama + stat.mood * qty);
        const upd = {};
        if (target.field === "inventory" || !user[target.field]) {
            if (!user.inventory) user.inventory = {};
            removeFoodSlot(user.inventory, base, qty);
            upd.inventory = user.inventory;
        } else {
            const oldObj = user[target.field];
            if (Array.isArray(oldObj)) {
                let sisaQ = qty;
                upd[target.field] = oldObj.map(it => {
                    const nm = typeof it === "string" ? it : (it?.name || it?.nama);
                    if (baseFoodName(nm) !== base || sisaQ <= 0) return it;
                    if (typeof it === "string") { sisaQ -= 1; return sisaQ < 0 ? it : null; }
                    const c = foodCountOf(it) - Math.min(sisaQ, foodCountOf(it));
                    sisaQ -= Math.min(sisaQ, foodCountOf(it));
                    return c <= 0 ? null : { ...it, count: c, qty: c };
                }).filter(Boolean);
            } else {
                const newObj = { ...oldObj };
                removeFoodSlot(newObj, base, qty);
                upd[target.field] = newObj;
            }
        }
        upd.pasangan = { ...p, lp: lpBaru, affection: lpBaru, mood: moodBaru, moodAt: Date.now() };
        updateUserData(senderNumber, upd);
        const food = FOODS.find(x => base.toLowerCase().includes(x.name.toLowerCase()));
        const respon = food ? pick(food.respon, "") : pick([`"Waaah makasih! Aku suka banget dikasih ${base}.."`, `"Hehe, enak banget! Makasih yaa.."`], "");
        let nikahHint = "";
        if (lpLama < NIKAH_MIN_LP && lpBaru >= NIKAH_MIN_LP && !isNikah(p, lpBaru)) nikahHint = `\n\n💍 LP udah cukup buat nikah! Ketik *.nikah*`;
        const maxInfo = lpBaru >= MAX_LP && lpLama < MAX_LP ? `\n💖 LP mentok di ${MAX_LP}.` : "";
        const sisaTotal = totalPunya - qty;
        const slotAfter = countFoodSlots({ inventory: upd.inventory || user.inventory });
        return sock.sendMessage(from, {
            text: `🎁 Lu ngasih ${stat.emoji} ${base} x${qty} ke *${p.name}*\n\n${p.name}: ${respon}\n\n💖 LP: ${lpLama} -> ${lpBaru} / ${MAX_LP} (+${lpBaru - lpLama})\n${moodEmoji(moodBaru)} Mood: ${moodLama} -> ${moodBaru} / ${MAX_MOOD} (+${moodBaru - moodLama}) [${moodBar(moodBaru)}]\n📦 Sisa ${base}: ${sisaTotal}x | Slot: ${slotAfter}/${MAX_FOOD_SLOTS}${maxInfo}${nikahHint}`
        }, { quoted: m });
    }

    if (["givelp", "givelove"].includes(command)) {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "❌ Lu jomblo, mau givelp ke siapa?\nCari dulu: *.char <nama>*" }, { quoted: m });
        const jenis = (args?.[0] || "").toLowerCase();
        if (["food", "makanan"].includes(jenis)) {
            const nomor = parseInt(args?.[1]);
            if (nomor) return giveFood(sock, from, m, user, senderNumber, updateUserData, nomor, parseInt(args?.[2]) || 1);
            return sock.sendMessage(from, { text: menuMakanan(user) }, { quoted: m });
        }
        if (jenis === "money") {
            const raw = String(args?.[1] || "").toLowerCase();
            const uang = ["all", "semua", "max", "full", "semuanya"].includes(raw)
                ? Number(user.money || 0)
                : parseUang(raw);
            if (!uang) {
                return sock.sendMessage(from, { text: `❌ Masukin jumlah uangnya.\n.givelp money all / 5000 / 5k / 1e6` }, { quoted: m });
            }
            if (uang < MONEY_PER_LP) {
                return sock.sendMessage(from, { text: `❌ Minimal Rp ${formatRp(MONEY_PER_LP)} (1 LP).` }, { quoted: m });
            }
            const lp = Math.floor(uang / MONEY_PER_LP);
            const moodDapat = Math.min(20, 5 + Math.floor(uang / 10000));
            return applyLp(sock, from, m, user, senderNumber, updateUserData, {
                lpDapat: lp,
                harga: uang,
                label: `uang Rp ${formatRp(uang)}`,
                uangPasanganDapat: uang,
                moodDapat,
                respon: pick([
                    `"Waaah! Makasih uangnya! Aku tabung buat jajan bareng kamu ya.."`,
                    `"Hmm, kamu baik banget.. uangnya aku simpen, nanti kita pake buat ngedate.."`,
                    `"Ehehe, dapet uang jajan nih! Makasih sayang.."`,
                ], ""),
            });
        }
        return sock.sendMessage(from, { text: `💖 *CARA GIVELP*\n\n🍽️ *.givelp food* -> liat menu makanan\n💰 *.givelp money <uang>* -> kasih uang langsung (TANPA LIMIT)\n\n.givelp money all / 5000 / 5k / 1e6\n1 LP = Rp ${formatRp(MONEY_PER_LP)}\nLP mentok di ${MAX_LP}, tapi duit tetep masuk full ke pasangan.` }, { quoted: m });
    }

    if (command === "__REPLY_GIVELP__") {
        if (!user?.pasangan) return;
        const parts = String(text || "").trim().split(/\s+/);
        const nomor = parseInt(parts[0]);
        if (!nomor) return;
        const qty = parseInt(parts[1]) || 1;
        return giveFood(sock, from, m, user, senderNumber, updateUserData, nomor, qty);
    }

    if (command === "nikah") {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "❌ Lu jomblo, mau nikah sama siapa?\nCari dulu: *.char <nama>*" }, { quoted: m });
        const p = user.pasangan;
        const lp = p.lp || p.affection || 0;
        if (isNikah(p, lp)) return sock.sendMessage(from, { text: `💍 Lu udah nikah sama *${p.name}*.` }, { quoted: m });
        if (lp < NIKAH_MIN_LP) {
            return sock.sendMessage(from, { text: `💔 Belum bisa nikah.\nLove Point: ${lp} / ${NIKAH_MIN_LP} (kurang ${NIKAH_MIN_LP - lp} LP lagi)\nKasih LP: *.givelp*` }, { quoted: m });
        }
        const rows = MAHAR.map((x, i) => `${i + 1}. ${x.emoji} ${x.name} — Rp ${formatRp(x.price)}`);
        return sock.sendMessage(from, {
            text: `💍 *NIKAH - ${p.name}*\n\nLove Point kalian: ${lp} / ${MAX_LP}\nPilih mahar buat *${p.name}*:\n\n${rows.join("\n")}\n\n💰 Duit lu: Rp ${formatRp(user.money)}\n\nReply pesan ini pake nomor mahar.\nBatal? Reply *batal*.`
        }, { quoted: m });
    }

    if (command === "__REPLY_NIKAH__") {
        if (!user?.pasangan) return;
        const t = String(text || "").trim().toLowerCase();
        if (t === "batal") return sock.sendMessage(from, { text: "Oke, nikahnya ditunda dulu." }, { quoted: m });
        const item = MAHAR[parseInt(t) - 1];
        if (!item) return;
        const p = user.pasangan;
        const lp = p.lp || p.affection || 0;
        if (isNikah(p, lp)) return sock.sendMessage(from, { text: `💍 Lu udah nikah sama *${p.name}*.` }, { quoted: m });
        if (lp < NIKAH_MIN_LP) return sock.sendMessage(from, { text: `💔 Love Point belum cukup (${lp} / ${NIKAH_MIN_LP}).` }, { quoted: m });
        const duit = Number(user.money || 0);
        if (duit < item.price) {
            return sock.sendMessage(from, { text: `❌ Duit kurang buat mahar ${item.name}!\nButuh: Rp ${formatRp(item.price)}\nDuit lu: Rp ${formatRp(duit)}` }, { quoted: m });
        }
        updateUserData(senderNumber, {
            money: duit - item.price,
            pasangan: { ...p, nikah: true, mahar: item.name, maharHarga: item.price, nikahAt: Date.now(), mood: Math.min(MAX_MOOD, getMood(p) + 20), moodAt: Date.now() },
        });
        return sock.sendMessage(from, {
            text: `🎉 *SAH!* 💍\n\nLu resmi nikah sama *${p.name}*!\n${item.emoji} Mahar: ${item.name} (Rp ${formatRp(item.price)})\n💰 Duit: Rp ${formatRp(duit)} -> Rp ${formatRp(duit - item.price)}\n😍 Mood ${p.name} naik jadi ${Math.min(MAX_MOOD, getMood(p) + 20)}!\n\nSelamat menempuh hidup baru~ 🥰`
        }, { quoted: m });
    }

    if (command === "putus") {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "❌ Lu aja jomblo." }, { quoted: m });
        const p = user.pasangan;
        const uangPasangan = Number(p.uang || p.money || 0);
        const bagiDua = Math.floor(uangPasangan / 2);
        return sock.sendMessage(from, {
            text: `💔 *PUTUS - ${p.name}*\n\nYakin mau putus?\n\nKalo *YA*, harta pasangan dibagi dua:\n💰 Uang pasangan: Rp ${formatRp(uangPasangan)}\n➡️ Lu dapet: Rp ${formatRp(bagiDua)}\n\n⚠️ Abis putus, *${p.name} gak bisa lu lamar lagi selamanya.*\n\nReply pesan ini:\n1. Ya, putus\n2. Tidak`
        }, { quoted: m });
    }

    if (command === "__REPLY_PUTUS__") {
        const pilih = String(text || "").trim();
        if (pilih === "2") return;
        if (pilih !== "1") return;
        if (!user?.pasangan) return;
        const nama = user.pasangan.name;
        const malId = user.pasangan.mal_id;
        const anime = user.pasangan.anime;
        const uangPasangan = Number(user.pasangan.uang || user.pasangan.money || 0);
        const bagiDua = Math.floor(uangPasangan / 2);
        try {
            if (fs.existsSync(CHAR_OWNERS_FILE)) {
                const owners = JSON.parse(fs.readFileSync(CHAR_OWNERS_FILE, "utf-8"));
                if (malId && owners[malId]) {
                    delete owners[malId];
                    fs.writeFileSync(CHAR_OWNERS_FILE, JSON.stringify(owners, null, 2));
                }
            }
        } catch (e) { console.log("[putus] gagal hapus owners:", e.message); }
        for (const ext of [".jpg", ".png", ".mp4"]) {
            const f = path.join(LP_PP_DIR, cleanNum(senderNumber) + ext);
            if (fs.existsSync(f)) try { fs.unlinkSync(f); } catch {}
        }
        const mantanLama = user.mantan || user.exChars || [];
        const udahAda = mantanLama.some(e => String(typeof e === "string" ? e : e.mal_id) === String(malId));
        const mantanBaru = udahAda ? mantanLama : [...mantanLama, { mal_id: malId, name: nama, anime, putusAt: Date.now() }];
        updateUserData(senderNumber, {
            money: (user.money || 0) + bagiDua,
            pasangan: null,
            char: null,
            mantan: mantanBaru,
            exChars: mantanBaru
        });
        return sock.sendMessage(from, {
            text: `💔 Udah putus sama *${nama}*.\n\n💰 Harta dibagi dua, lu dapet: *Rp ${formatRp(bagiDua)}*\n💰 Duit lu sekarang: Rp ${formatRp((user.money || 0) + bagiDua)}\n\n⚠️ *${nama}* masuk daftar mantan. Lu gak bisa lamar dia lagi selamanya.\nTapi orang lain masih bisa lamar dia.\n\nCek mantan: *.mantan*`
        }, { quoted: m });
    }
}

async function giveFood(sock, from, m, user, senderNumber, updateUserData, nomor, qty) {
    const item = FOODS[nomor - 1];
    if (!item) {
        return sock.sendMessage(from, { text: `❌ Nomor makanan gak ada (1-${FOODS.length}).\nCek menu: *.givelp food*` }, { quoted: m });
    }
    const jumlah = Math.min(Math.max(qty, 1), MAX_QTY);
    return applyLp(sock, from, m, user, senderNumber, updateUserData, {
        lpDapat: item.lp * jumlah,
        harga: item.price * jumlah,
        label: `${item.emoji} ${jumlah}x ${item.name}`,
        uangPasanganDapat: 0,
        moodDapat: item.mood * jumlah,
        respon: pick(item.respon, ""),
    });
}

async function applyLp(sock, from, m, user, senderNumber, updateUserData, { lpDapat, harga, label, uangPasanganDapat = 0, moodDapat = 0, respon = "" }) {
    const p = user.pasangan;
    const duit = Number(user.money || 0);
    const lpLama = p.lp || p.affection || 0;
    const moodLama = getMood(p);
    if (duit < harga) {
        return sock.sendMessage(from, { text: `❌ Duit kurang!\nButuh: Rp ${formatRp(harga)}\nDuit lu: Rp ${formatRp(duit)}` }, { quoted: m });
    }
    const lpBaru = Math.min(MAX_LP, lpLama + lpDapat);
    const lpEfektif = lpBaru - lpLama;
    const moodBaru = Math.min(MAX_MOOD, moodLama + moodDapat);
    const uangPasanganLama = Number(p.uang || p.money || 0);
    const uangPasanganBaru = uangPasanganLama + uangPasanganDapat;
    updateUserData(senderNumber, {
        money: duit - harga,
        pasangan: { ...p, lp: lpBaru, affection: lpBaru, mood: moodBaru, moodAt: Date.now(), uang: uangPasanganBaru, money: uangPasanganBaru }
    });
    const maxInfo = lpLama >= MAX_LP ? `\n💖 LP udah MAX (${MAX_LP}), tapi duit & mood tetep masuk.` : (lpBaru >= MAX_LP && lpDapat > lpEfektif ? `\n💖 LP mentok di ${MAX_LP} (kelebihan ${lpDapat - lpEfektif} LP hangus, duit tetep full).` : "");
    let nikahHint = "";
    if (lpLama < NIKAH_MIN_LP && lpBaru >= NIKAH_MIN_LP && !isNikah(p, lpBaru)) {
        nikahHint = `\n\n💍 Love Point udah cukup buat nikah! Ketik *.nikah*`;
    }
    const responText = respon ? `\n\n${p.name}: ${respon}` : "";
    const uangPasanganText = uangPasanganDapat > 0
        ? `\n💰 Uang ${p.name}: Rp ${formatRp(uangPasanganLama)} -> Rp ${formatRp(uangPasanganBaru)} (+Rp ${formatRp(uangPasanganDapat)})`
        : "";
    const moodText = moodDapat > 0 ? `\n${moodEmoji(moodBaru)} Mood: ${moodLama} -> ${moodBaru} / ${MAX_MOOD} (+${moodBaru - moodLama})` : "";
    return sock.sendMessage(from, {
        text: `💖 Lu ngasih ${label} ke *${p.name}*${responText}\n\n💖 LP: ${lpLama} -> ${lpBaru} / ${MAX_LP} (+${lpEfektif})${moodText}\n💰 Duit: Rp ${formatRp(duit)} -> Rp ${formatRp(duit - harga)} (-Rp ${formatRp(harga)})${uangPasanganText}${maxInfo}${nikahHint}`
    }, { quoted: m });
}