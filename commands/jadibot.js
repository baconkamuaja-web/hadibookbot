import fs from "fs";
import pino from "pino";
import { makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, Browsers } from "@whiskeysockets/baileys";
import { handleMessages } from "../handlers/messageHandler.js";

let mainSock = null;
const jadibotMap = new Map();
const AUTH_BASE = "./auth-jadibot";
const pendingChoice = new Map();
// nomor yang lagi dalam proses dimatiin, biar start/retry yang telat nggak bikin folder auth lagi
const stopping = new Set();

const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
const cleanN = (v) => String(v || "").split("@")[0].split(":")[0].replace(/\D/g, "");

function setMainSock(sock) { mainSock = sock; }

async function getWaVersion() {
    try { const { version } = await fetchLatestBaileysVersion(); return version; } catch { return undefined; }
}

async function startJadibot(nomor, parentNomor, mode = "pairing", targetJid = null) {
    if (stopping.has(nomor)) return null;

    // kalau ada socket lama (misal retry), matiin dulu biar nggak numpuk
    const old = jadibotMap.get(nomor);
    if (old) {
        old.stopping = true;
        try { old.sock.end(undefined); } catch {}
    }

    const AUTH_DIR = `${AUTH_BASE}/${nomor}`;
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const version = await getWaVersion();

    // kalau pas nunggu di atas ternyata di-stop, hapus folder yang kebuat lagi lalu batal
    if (stopping.has(nomor)) {
        try { fs.rmSync(AUTH_DIR, { recursive: true, force: true }); } catch {}
        return null;
    }

    const sock = makeWASocket({
        ...(version ? { version } : {}),
        logger: pino({ level: "silent" }),
        auth: state,
        browser: Browsers.ubuntu("Chrome"),
        printQRInTerminal: false,
        syncFullHistory: false,
        markOnlineOnConnect: false,
        shouldSyncHistoryMessage: () => false,
        getMessage: async () => undefined,
    });

    jadibotMap.set(nomor, { sock, parent: parentNomor, mode, targetJid, stopping: false });
    sock.ev.on("creds.update", () => {
        // jangan nulis creds kalau udah di-stop
        if (stopping.has(nomor)) return;
        if (jadibotMap.get(nomor)?.sock !== sock) return;
        saveCreds();
    });

    let pairingRequested = false;
    let pairingRetry = 0;

    sock.ev.on("connection.update", async ({ connection, qr, lastDisconnect }) => {
        // socket lama / udah di-stop -> abaikan semua event
        const cur = jadibotMap.get(nomor);
        if (!cur || cur.sock !== sock || cur.stopping) return;

        // QR MODE - API BUFFER
        if (mode === "qr" && qr) {
            if (sock.lastQr === qr) return;
            sock.lastQr = qr;
            const sendTo = targetJid || (mainSock ? mainSock.user.id.split(":")[0] + "@s.whatsapp.net" : null);
            if (sendTo) {
                const qrLink = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(qr)}`;
                try {
                    const res = await fetch(qrLink);
                    const buffer = Buffer.from(await res.arrayBuffer());
                    await (mainSock || sock).sendMessage(sendTo, {
                        image: buffer,
                        caption: `📱 *QR JADIBOT*\n\nNomor: ${nomor}\n\nScan foto ini dari WA > Perangkat Tertaut > Tautkan Perangkat.\n\nKalo gak kebaca, buka link ini:\n${qrLink}\n\nKalo QR expired, ketik *.jadibot ${nomor}* lagi.`
                    });
                    console.log(`[JADIBOT ${nomor}] QR BUFFER SENT`);
                } catch (e) {
                    console.log(`[JADIBOT ${nomor}] QR BUFFER GAGAL:`, e.message);
                    await (mainSock || sock).sendMessage(sendTo, {
                        text: `📱 *QR JADIBOT*\n\nNomor: ${nomor}\n\nBuka link ini buat scan:\n${qrLink}`
                    }).catch(() => {});
                }
            }
        }

        // PAIRING MODE
        if (mode === "pairing" && !state.creds.registered && !pairingRequested && (qr || connection === "connecting")) {
            pairingRequested = true;
            try {
                await new Promise(r => setTimeout(r, 5000));
                // bisa aja di-stop selama nunggu 5 detik tadi
                if (jadibotMap.get(nomor)?.sock !== sock || stopping.has(nomor)) return;
                const code = await sock.requestPairingCode(nomor);
                console.log(`[JADIBOT ${nomor}] KODE PAIRING:`, code);
                const sendTo = targetJid || (mainSock ? mainSock.user.id.split(":")[0] + "@s.whatsapp.net" : null);
                if (sendTo) {
                    await (mainSock || sock).sendMessage(sendTo, {
                        text: `🔗 *KODE PAIRING JADIBOT*\n\nNomor: ${nomor}\nKode: *${code}*\n\nMasukkan di Perangkat Tertaut > Tautkan dengan nomor telepon.\n\nKalo kode gak muncul, ketik *.jadibot ${nomor}* lagi.`
                    });
                }
            } catch (e) {
                console.log(`[JADIBOT ${nomor}] PAIRING GAGAL:`, e.message);
                pairingRequested = false;
                pairingRetry++;
                if (pairingRetry < 3) {
                    console.log(`[JADIBOT ${nomor}] RETRY PAIRING ${pairingRetry}/3...`);
                    setTimeout(() => {
                        if (jadibotMap.get(nomor)?.sock === sock && !stopping.has(nomor)) startJadibot(nomor, parentNomor, mode, targetJid).catch(() => {});
                    }, 3000);
                }
            }
        }

        if (connection === "open") {
            console.log(`[JADIBOT ${nomor}] ONLINE - Parent: ${parentNomor}`);
            const sendTo = targetJid || (mainSock ? mainSock.user.id.split(":")[0] + "@s.whatsapp.net" : null);
            if (sendTo) {
                await (mainSock || sock).sendMessage(sendTo, {
                    text: `✅ *JADIBOT ONLINE*\n\nNomor: ${nomor}\nParent: ${parentNomor}\nStatus: 🟢 online`
                }).catch(() => {});
            }
        }

        if (connection === "close") {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            console.log(`[JADIBOT ${nomor}] CLOSE:`, statusCode, lastDisconnect?.error?.message);

            if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
                console.log(`[JADIBOT ${nomor}] LOGGED OUT, hapus auth`);
                await stopJadibot(nomor, true, false);
                return;
            }

            const ulang = (ms) => setTimeout(() => {
                if (jadibotMap.get(nomor)?.sock === sock && !stopping.has(nomor)) startJadibot(nomor, parentNomor, mode, targetJid).catch(() => {});
            }, ms);

            if (statusCode === DisconnectReason.timedOut || statusCode === 408 || statusCode === 428) {
                console.log(`[JADIBOT ${nomor}] QR EXPIRED, restart...`);
                ulang(3000);
                return;
            }

            if (statusCode === DisconnectReason.restartRequired) {
                ulang(0);
                return;
            }

            ulang(5000);
        }
    });

    sock.ev.on("messages.upsert", (m) => {
        try {
            if (jadibotMap.get(nomor)?.sock !== sock) return;
            const msg = m?.messages?.[0];
            if (!msg) return;
            const from = msg.key?.remoteJid || "";
            if (from.includes("status@broadcast") || from.includes("@newsletter")) return;
            if (m.type !== "notify" && m.type !== "append") return;
            handleMessages(sock, m).catch(() => {});
        } catch {}
    });

    return sock;
}

// hapusAuth: hapus folder auth. logout: coba logout dari WA (cuma kalau nomor udah terdaftar, max 4 detik)
async function stopJadibot(nomor, hapusAuth = true, logout = true) {
    const data = jadibotMap.get(nomor);
    const dir = `${AUTH_BASE}/${nomor}`;
    if (!data && !fs.existsSync(dir)) return false;

    stopping.add(nomor);
    if (data) data.stopping = true;
    jadibotMap.delete(nomor); // dihapus duluan biar close handler nggak restart / dobel

    if (data) {
        const terdaftar = !!data.sock.authState?.creds?.registered;
        if (logout && terdaftar) {
            await withTimeout(data.sock.logout().catch(() => {}), 4000);
        }
        try { data.sock.end(undefined); } catch {}
    }

    if (hapusAuth) {
        const hapus = () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} };
        hapus();
        setTimeout(hapus, 5000); // jaga-jaga ada tulis telat dari socket sisa
    }

    setTimeout(() => stopping.delete(nomor), 8000);
    for (const [, c] of jadibotMap.entries()) {
        if (c.parent === nomor) c.parent = "independent";
    }
    return true;
}

function getJadibotList() {
    const list = [];
    for (const [nomor, data] of jadibotMap.entries()) {
        list.push({ nomor, status: data.sock.user ? "online" : "offline", mode: data.mode, parent: data.parent });
    }
    return list;
}

function isJadibotActive(nomor) {
    return jadibotMap.has(String(nomor).replace(/\D/g, ""));
}

async function restoreJadibot() {
    try {
        if (!fs.existsSync(AUTH_BASE)) return;
        for (const nomor of fs.readdirSync(AUTH_BASE)) {
            if (!fs.existsSync(`${AUTH_BASE}/${nomor}/creds.json`)) continue;
            console.log(`[JADIBOT RESTORE] ${nomor}`);
            await startJadibot(nomor, "restored", "pairing", null).catch(() => {});
        }
    } catch {}
}

async function handleJadibotCommands(sock, from, command, fullArgs, text, msg, m, user, userKey, updateUserData, ownerCheck) {
    const args = Array.isArray(fullArgs) ? fullArgs.slice(1) : [];

    if (command === "jadibot") {
        const nomor = String(args[0] || "").replace(/\D/g, "");
        if (!nomor) {
            await sock.sendMessage(from, { text: "❌ Contoh: *.jadibot 628xxx*" }, { quoted: m });
            return true;
        }
        const parent = sock.user.id.split(":")[0];
        pendingChoice.set(from, { nomor, parent, from });
        await sock.sendMessage(from, {
            text: `🤖 *JADIBOT*\n\nNomor: ${nomor}\nParent: ${parent}\n\nPilih metode login:\n\n*1* - QR Code (foto + link)\n*2* - Pairing Code (WA)\n\nBalas *1* atau *2*`
        }, { quoted: m });
        return true;
    }

    if (command === "listjadibot") {
        let list = [];
        for (const [nomor, data] of jadibotMap.entries()) {
            list.push({ nomor, status: data.sock.user ? "🟢 online" : "🔴 offline", mode: data.mode, parent: data.parent });
        }
        if (list.length === 0 && fs.existsSync(AUTH_BASE)) {
            for (const nomor of fs.readdirSync(AUTH_BASE)) {
                if (fs.existsSync(`${AUTH_BASE}/${nomor}/creds.json`)) {
                    list.push({ nomor, status: "🟡 di folder, belum restore", mode: "?", parent: "?" });
                }
            }
        }
        if (list.length === 0) {
            await sock.sendMessage(from, { text: "📋 *LIST JADIBOT (0)*\n\nBelum ada jadibot.\nCoba *.jadibot 628xxx* dulu." }, { quoted: m });
            return true;
        }
        let teks = `📋 *LIST JADIBOT (${list.length})*\n\n`;
        let i = 1;
        for (const item of list) {
            teks += `${i}. ${item.nomor}\n   Status: ${item.status}\n   Mode: ${item.mode}\n   Parent: ${item.parent}\n\n`;
            i++;
        }
        teks += `Matiin: *.stopjadibot <nomor>*`;
        await sock.sendMessage(from, { text: teks }, { quoted: m });
        return true;
    }

    if (command === "stopjadibot") {
        const nomor = String(args[0] || "").replace(/\D/g, "");
        if (!nomor) {
            await sock.sendMessage(from, { text: "❌ Contoh: *.stopjadibot 628xxx*\n*.stopjadibot 628xxx pause* (matiin tanpa logout, auth disimpen)" }, { quoted: m });
            return true;
        }
        const pengirim = [m.key?.participant, m.key?.participantAlt, m.key?.remoteJid, m.key?.remoteJidAlt].map(cleanN);
        const pemilik = pengirim.includes(nomor) || (!!m.key?.fromMe && cleanN(sock.user?.id) === nomor);
        if (!ownerCheck && !pemilik) {
            await sock.sendMessage(from, { text: "❌ Cuma owner atau pemilik nomor itu yang bisa matiin." }, { quoted: m });
            return true;
        }
        const pause = String(args[1] || "").toLowerCase() === "pause";
        const ok = await stopJadibot(nomor, !pause, !pause);
        await sock.sendMessage(from, {
            text: ok
                ? (pause
                    ? `⏸️ *JADIBOT DIMATIIN*\n\nNomor: ${nomor}\nAuth disimpen, nyala lagi pas bot restart.`
                    : `✅ *JADIBOT DIMATIIN*\n\nNomor: ${nomor}\nLogout + auth dihapus. Mau nyala lagi: *.jadibot ${nomor}* + pairing ulang.`)
                : `❌ Jadibot ${nomor} gak ketemu`
        }, { quoted: m });
        return true;
    }

    return false;
}

async function handleJadibotChoiceReply(sock, from, textOrChoice, quotedTextOrNull, m, senderJid) {
    const pending = pendingChoice.get(from);
    if (!pending) return false;
    const choice = String(textOrChoice || "").trim().toLowerCase();
    if (!["1", "2", "qr", "pairing", "pair", "kode"].includes(choice)) return false;

    const { nomor, parent } = pending;
    pendingChoice.delete(from);

    const mode = (choice === "1" || choice === "qr") ? "qr" : "pairing";
    const label = mode === "qr" ? "QR CODE" : "PAIRING CODE";

    await sock.sendMessage(from, { text: `🔗 *${label} MODE*\n\nNomor: ${nomor}\nTunggu ${label.toLowerCase()}...` }, { quoted: m });
    stopping.delete(nomor); // biar bisa langsung jadibot lagi abis stop
    await startJadibot(nomor, parent, mode, from);
    return true;
}

export { setMainSock, startJadibot, stopJadibot, restoreJadibot, getJadibotList, isJadibotActive, handleJadibotCommands, handleJadibotChoiceReply, jadibotMap };
