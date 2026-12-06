import fs from "fs";
import path from "path";
import { OWNER_LIDS, OWNER_PNS } from "../commands/owner/owner.js";

const LID_CACHE_FILE = path.join(process.cwd(), "database", "lidmap.json");

function cleanNum(key) {
    return String(key).split("@")[0].split(":")[0].replace(/\D/g, "");
}
function isLID(key) {
    return String(key).includes("@lid") || cleanNum(key).length > 15;
}
function isNomorHP(num) {
    const n = cleanNum(num);
    return n.startsWith("62") && n.length >= 10 && n.length <= 13;
}

function loadLidCache() {
    try {
        if (fs.existsSync(LID_CACHE_FILE)) {
            const data = JSON.parse(fs.readFileSync(LID_CACHE_FILE, "utf8"));
            return new Map(Object.entries(data));
        }
    } catch {}
    return new Map();
}

function saveLidCache(map) {
    try {
        fs.writeFileSync(LID_CACHE_FILE, JSON.stringify(Object.fromEntries(map), null, 2));
    } catch {}
}

async function resolvePhone(sock, key, data, lidMap, db) {
    const saved = data.phone || data.nomor || data.wa || data.number;
    if (saved && isNomorHP(saved)) return cleanNum(saved);
    if (!isLID(key) && isNomorHP(key)) return cleanNum(key);
    if (lidMap) {
        const fromMap = lidMap.get(cleanNum(key)) || lidMap.get(cleanNum(data.lid || ""));
        if (fromMap && isNomorHP(fromMap)) return cleanNum(fromMap);
    }
    if (db) {
        for (const [k, u] of Object.entries(db)) {
            const phones = [u.phone, u.nomor, u.wa, u.number].map(cleanNum).filter(Boolean);
            const lids = [u.lid, k].map(cleanNum).filter(Boolean);
            if (lids.includes(cleanNum(key)) || lids.includes(cleanNum(data.lid || ""))) {
                const phone = phones.find(p => isNomorHP(p));
                if (phone) return phone;
            }
        }
    }
    if (sock && isLID(key)) {
        try {
            if (typeof sock.getJidFromLid === "function") {
                const jid = await sock.getJidFromLid(key.includes("@") ? key : `${cleanNum(key)}@lid`);
                if (jid && isNomorHP(jid)) {
                    const phone = cleanNum(jid);
                    lidMap.set(cleanNum(key), phone);
                    if (data.lid) lidMap.set(cleanNum(data.lid), phone);
                    saveLidCache(lidMap);
                    return phone;
                }
            }
        } catch {}
    }
    return null;
}

function buildLidMap(db) {
    const map = loadLidCache();
    if (db) {
        for (const [k, u] of Object.entries(db)) {
            const phones = [u.phone, u.nomor, u.wa, u.number].map(cleanNum).filter(Boolean);
            const phone = phones.find(p => isNomorHP(p));
            if (!phone) continue;
            const lids = [u.lid, k].map(cleanNum).filter(Boolean);
            for (const lid of lids) if (lid !== phone) map.set(lid, phone);
        }
    }
    for (let i = 0; i < OWNER_LIDS.length; i++) {
        const lid = cleanNum(OWNER_LIDS[i]);
        const pn = cleanNum(OWNER_PNS[i] || "");
        if (lid && pn && isNomorHP(pn)) map.set(lid, pn);
    }
    saveLidCache(map);
    return map;
}

function getDisplayName(key, data, nomor) {
    if (data.name && data.name.trim() !== "") return data.name;
    if (nomor) return `User ${nomor.slice(-4)}`;
    return `User ${cleanNum(key).slice(-4)}`;
}

function toBigInt(v) {
    try {
        if (v === null || v === undefined || v === "") return 0n;
        if (typeof v === "bigint") return v;
        let s = String(v).trim().replace(/,/g, "").replace(/_/g, "").toLowerCase();
        if (s === "" || s === "-" || s === "-0") return 0n;
        let isNeg = false;
        if (s.startsWith("-")) { isNeg = true; s = s.slice(1); }
        if (s.startsWith("+")) s = s.slice(1);
        if (s.includes("e")) {
            const [mantissa, expStr] = s.split("e");
            const exp = parseInt(expStr, 10);
            if (!isFinite(exp)) return 0n;
            const parts = mantissa.split(".");
            const intPart = parts[0] || "";
            const fracPart = parts[1] || "";
            let digits = (intPart + fracPart).replace(/^0+/, "") || "0";
            const shift = exp - fracPart.length;
            let out;
            if (shift >= 0) out = digits + "0".repeat(shift);
            else {
                if (digits.length + shift <= 0) return 0n;
                out = digits.slice(0, digits.length + shift);
            }
            out = out.replace(/^0+/, "") || "0";
            const result = BigInt(out);
            return isNeg ? -result : result;
        }
        if (s.includes(".")) s = s.split(".")[0];
        if (s === "") return 0n;
        const result = BigInt(s);
        return isNeg ? -result : result;
    } catch { return 0n; }
}

const SUFFIX = [
    { val: 10n ** 306n, name: "Unsentiliun" }, { val: 10n ** 303n, name: "Sentiliun" },
    { val: 10n ** 300n, name: "Novemnonagintiliun" }, { val: 10n ** 297n, name: "Oktononagintiliun" },
    { val: 10n ** 294n, name: "Septennonagintiliun" }, { val: 10n ** 291n, name: "Seksnonagintiliun" },
    { val: 10n ** 288n, name: "Kuinkuanonagintiliun" }, { val: 10n ** 285n, name: "Kuattornonagintiliun" },
    { val: 10n ** 282n, name: "Trenonagintiliun" }, { val: 10n ** 279n, name: "Duononagintiliun" },
    { val: 10n ** 276n, name: "Unnonagintiliun" }, { val: 10n ** 273n, name: "Nonagintiliun" },
    { val: 10n ** 270n, name: "Novemoktogintiliun" }, { val: 10n ** 267n, name: "Oktooktogintiliun" },
    { val: 10n ** 264n, name: "Septo-oktogintiliun" }, { val: 10n ** 261n, name: "Seksoktogintiliun" },
    { val: 10n ** 258n, name: "Kuinkuaoktogintiliun" }, { val: 10n ** 255n, name: "Kuattoroktogintiliun" },
    { val: 10n ** 252n, name: "Treoktogintiliun" }, { val: 10n ** 249n, name: "Duooktogintiliun" },
    { val: 10n ** 246n, name: "Unoktogintiliun" }, { val: 10n ** 243n, name: "Oktogintiliun" },
    { val: 10n ** 240n, name: "Novemseptuagintiliun" }, { val: 10n ** 237n, name: "Oktoseptuagintiliun" },
    { val: 10n ** 234n, name: "Septenseptuagintiliun" }, { val: 10n ** 231n, name: "Seksseptuagintiliun" },
    { val: 10n ** 228n, name: "Kuinkuaseptuagintiliun" }, { val: 10n ** 225n, name: "Kuattorseptuagintiliun" },
    { val: 10n ** 222n, name: "Treseptuagintiliun" }, { val: 10n ** 219n, name: "Duoseptuagintiliun" },
    { val: 10n ** 216n, name: "Unseptuagintiliun" }, { val: 10n ** 213n, name: "Septuagintiliun" },
    { val: 10n ** 210n, name: "Novemseksagintiliun" }, { val: 10n ** 207n, name: "Oktoseksagintiliun" },
    { val: 10n ** 204n, name: "Septenseksagintiliun" }, { val: 10n ** 201n, name: "Seksseksagintiliun" },
    { val: 10n ** 198n, name: "Kuinkuaseksagintiliun" }, { val: 10n ** 195n, name: "Kuattorseksagintiliun" },
    { val: 10n ** 192n, name: "Treseksagintiliun" }, { val: 10n ** 189n, name: "Duoseksagintiliun" },
    { val: 10n ** 186n, name: "Unseksagintiliun" }, { val: 10n ** 183n, name: "Seksagintiliun" },
    { val: 10n ** 180n, name: "Novemkuinkuagintiliun" }, { val: 10n ** 177n, name: "Oktokuinkuagintiliun" },
    { val: 10n ** 174n, name: "Septenkuinkuagintiliun" }, { val: 10n ** 171n, name: "Sekskuinkuagintiliun" },
    { val: 10n ** 168n, name: "Kuinkuakuinkuagintiliun" }, { val: 10n ** 165n, name: "Kuattorkuinkuagintiliun" },
    { val: 10n ** 162n, name: "Treskuinkuagintiliun" }, { val: 10n ** 159n, name: "Duokuinkuagintiliun" },
    { val: 10n ** 156n, name: "Unkuinkuagintiliun" }, { val: 10n ** 153n, name: "Kuinkuagintiliun" },
    { val: 10n ** 150n, name: "Novemkuadragintiliun" }, { val: 10n ** 147n, name: "Oktokuadragintiliun" },
    { val: 10n ** 144n, name: "Septenkuadragintiliun" }, { val: 10n ** 141n, name: "Sekskuadragintiliun" },
    { val: 10n ** 138n, name: "Kuinkuakuadragintiliun" }, { val: 10n ** 135n, name: "Kuattorkuadragintiliun" },
    { val: 10n ** 132n, name: "Treskuadragintiliun" }, { val: 10n ** 129n, name: "Duokuadragintiliun" },
    { val: 10n ** 126n, name: "Unkuadragintiliun" }, { val: 10n ** 123n, name: "Kuadragintiliun" },
    { val: 10n ** 120n, name: "Novemtrigintiliun" }, { val: 10n ** 117n, name: "Oktotrigintiliun" },
    { val: 10n ** 114n, name: "Septentrigintiliun" }, { val: 10n ** 111n, name: "Sekstrigintiliun" },
    { val: 10n ** 108n, name: "Kuinkuatrigintiliun" }, { val: 10n ** 105n, name: "Kuattortrigintiliun" },
    { val: 10n ** 102n, name: "Tretrigintiliun" }, { val: 10n ** 99n, name: "Duotrigintiliun" },
    { val: 10n ** 96n, name: "Untrigintiliun" }, { val: 10n ** 93n, name: "Trigintiliun" },
    { val: 10n ** 90n, name: "Novemvigintiliun" }, { val: 10n ** 87n, name: "Oktovigintiliun" },
    { val: 10n ** 84n, name: "Septenvigintiliun" }, { val: 10n ** 81n, name: "Seksvigintiliun" },
    { val: 10n ** 78n, name: "Kuinkuavigintiliun" }, { val: 10n ** 75n, name: "Kuattorvigintiliun" },
    { val: 10n ** 72n, name: "Tresvigintiliun" }, { val: 10n ** 69n, name: "Duovigintiliun" },
    { val: 10n ** 66n, name: "Unvigintiliun" }, { val: 10n ** 63n, name: "Vigintiliun" },
    { val: 10n ** 60n, name: "Novemdesiliun" }, { val: 10n ** 57n, name: "Oktodesiliun" },
    { val: 10n ** 54n, name: "Septendesiliun" }, { val: 10n ** 51n, name: "Seksdesiliun" },
    { val: 10n ** 48n, name: "Kuindesiliun" }, { val: 10n ** 45n, name: "Kuattordesiliun" },
    { val: 10n ** 42n, name: "Tredesiliun" }, { val: 10n ** 39n, name: "Dodesiliun" },
    { val: 10n ** 36n, name: "Undesiliun" }, { val: 10n ** 33n, name: "Desiliun" },
    { val: 10n ** 30n, name: "Noniliun" }, { val: 10n ** 27n, name: "Oktiliun" },
    { val: 10n ** 24n, name: "Septiliun" }, { val: 10n ** 21n, name: "Sekstiliun" },
    { val: 10n ** 18n, name: "Kuintiliun" }, { val: 10n ** 15n, name: "Kuadriliun" },
    { val: 10n ** 12n, name: "Triliun" }, { val: 10n ** 9n, name: "Miliar" },
    { val: 10n ** 6n, name: "Juta" }, { val: 10n ** 3n, name: "Ribu" },
];

function formatRupiah(number) {
    const n = toBigInt(number);
    if (n < 0n) return "-" + formatRupiah(-n);
    if (n < 1000n) return n.toString();
    for (const s of SUFFIX) {
        if (n >= s.val) {
            const bulat = n / s.val;
            const sisa = ((n % s.val) * 100n) / s.val;
            const sisaStr = sisa.toString().padStart(2, "0").replace(/0$/, "").replace(/0$/, "");
            return sisaStr ? `${bulat}.${sisaStr} ${s.name}` : `${bulat} ${s.name}`;
        }
    }
    const str = n.toString();
    const exp = str.length - 1;
    const mantissa = str.slice(0, 3).replace(/0$/, "").replace(/0$/, "");
    const mantissaFmt = mantissa.length > 1 ? `${mantissa[0]}.${mantissa.slice(1)}` : mantissa;
    return `${mantissaFmt}e+${exp}`;
}

export async function handleLeaderboard(sock, from, command, readDatabase, m) {
    const db = readDatabase();
    const users = Object.entries(db);
    if (users.length === 0) return await sock.sendMessage(from, { text: "Belum ada data!" }, { quoted: m });

    let title = "", sortFn = null, getValueText = null;

    if (["leaderboard", "lb"].includes(command)) {
        title = `🏆 *LEADERBOARD LEVEL* 🏆\n\n`;
        sortFn = (a, b) => {
            const lvlA = toBigInt(a[1].level || 0), lvlB = toBigInt(b[1].level || 0);
            if (lvlB !== lvlA) return lvlB > lvlA ? 1 : -1;
            const expA = toBigInt(a[1].exp || 0), expB = toBigInt(b[1].exp || 0);
            if (expB !== expA) return expB > expA ? 1 : -1;
            return 0;
        };
        getValueText = (d) => `Level *${d.level}* | EXP ${formatRupiah(d.exp)}`;
    } else if (command === "lbm") {
        title = `💰 *LEADERBOARD MONEY* 💰\n\n`;
        sortFn = (a, b) => {
            const ma = toBigInt(a[1].money || 0), mb = toBigInt(b[1].money || 0);
            return mb === ma ? 0 : mb > ma ? 1 : -1;
        };
        getValueText = (d) => `Rp ${formatRupiah(d.money)} | ${d.tier || "Misqueen"}`;
    } else if (command === "lbd") {
        title = `🎁 *LEADERBOARD DONASI* 🎁\n\n`;
        sortFn = (a, b) => {
            const da = toBigInt(a[1].donasi || 0), db2 = toBigInt(b[1].donasi || 0);
            return db2 === da ? 0 : db2 > da ? 1 : -1;
        };
        getValueText = (d) => `Rp ${formatRupiah(d.donasi || 0)}`;
    } else return;

    users.sort(sortFn);
    const top = users.slice(0, 10);

    const lidMap = buildLidMap(db);

    const resolved = await Promise.all(top.map(async ([key, data]) => {
        const nomor = await resolvePhone(sock, key, data, lidMap, db);
        return { key, data, nomor };
    }));

    let text = title;
    resolved.forEach(({ key, data, nomor }, i) => {
        const nama = getDisplayName(key, data, nomor);
        const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i+1}.`;
        let nomorLine;
        if (nomor) nomorLine = `     https://wa.me/${nomor}`;
        else nomorLine = `     -`;
        text += `${medal} *${nama}*\n${nomorLine}\n     ${getValueText(data)}\n\n`;
    });

    await sock.sendMessage(from, { text: text.trim() }, { quoted: m });
}