// jadibot-runner.js - FULL FIX v3: SEMUA BOT BISA LIAT SEMUA JADIBOT
import makeWASocket, { useMultiFileAuthState, fetchLatestBaileysVersion, DisconnectReason } from "@whiskeysockets/baileys";
import pino from "pino";
import fs from "fs";
import path from "path";
import util from "util";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const nomor = process.argv[2];
const authPath = process.argv[3];
const MODE = (process.argv[4] || "pairing").toLowerCase() === "qr" ? "qr" : "pairing";

if (!nomor || !authPath) {
    console.log("[JADIBOT-RUNNER] Nomor / authPath gak ada, exit");
    process.exit(1);
}

process.env.BOT_NOMOR = nomor;

const _origErr = console.error;
const _origLog = console.log;
const SILENCE_RE = /bad mac|failed to decrypt|session error|decrypt|closing open session|prekey bundle|libsignal|session_cipher|queue_job|crypto\.js|session_cipher\.js|closing session|retry receipt|no session|sending retry/i;
const BUFFER_DUMP_RE = /<Buffer|lastRemoteEphemeralKey|remoteEphemeralKey|rootKey|chainKey|pendingPreKey|preKey|signedPreKey|identityKey|privkey|pubkey|SessionEntry|sessionEntry|ephemeral|indexInfo|registrationId|ratchet|senderKey|groupSenderKey/i;

function shouldSilence(args) {
    const s = args.map(x => {
        try {
            if (typeof x === "string") return x;
            if (x instanceof Error) return (x.stack || x.message || "");
            return util.inspect(x, { depth: 3, maxArrayLength: 20, breakLength: 200 });
        } catch { return String(x); }
    }).join(" ");
    if (SILENCE_RE.test(s)) return true;
    if (BUFFER_DUMP_RE.test(s)) return true;
    if (/^\s*at\s/.test(s)) return true;
    if (s.trim().startsWith("at ")) return true;
    return false;
}
console.error = (...a) => { if (shouldSilence(a)) return; _origErr(...a); };
console.log = (...a) => { if (shouldSilence(a)) return; _origLog(...a); };

let handleMessages = null;
let handlerSource = "fallback";
try {
    const m1 = await import("./handlers/messageHandler.js");
    handleMessages = m1.handleMessages || m1.handleMessage || m1.default || m1.messageHandler || m1.handle;
    handlerSource = "handlers/messageHandler.js (" + Object.keys(m1).join(",") + ")";
    console.log(`[JADIBOT ${nomor}] Loaded handlers/messageHandler.js -> ${typeof handleMessages} | exports: ${Object.keys(m1).join(",")}`);
} catch (e1) {
    try {
        const m2 = await import("./handlers/message.js");
        handleMessages = m2.handleMessages || m2.default || m2.handleMessage;
        handlerSource = "handlers/message.js";
        console.log(`[JADIBOT ${nomor}] Loaded handlers/message.js -> ${typeof handleMessages}`);
    } catch (e2) {
        console.log(`[JADIBOT ${nomor}] handleMessages GAK KETEMU! ${e1.message} / ${e2.message}`);
        handleMessages = async (sock, m) => {
            const msg = m.messages?.[0];
            if (!msg?.message) return;
            const from = msg.key.remoteJid;
            const text = msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || "";
            const t = text.toLowerCase().trim();
            console.log(`[JADIBOT ${nomor}] FALLBACK msg from ${from}: ${text}`);
            if (t === ".menu" || t === "menu") {
                await sock.sendMessage(from, { text: "✅ *JADIBOT ONLINE!*\n\nHandler utama belum ke-load, tapi gua udah bales.\n\nCek log: handleMessages GAK KETEMU\nFile yang dicari: handlers/messageHandler.js" }, { quoted: msg });
            } else if (t === ".ping") {
                await sock.sendMessage(from, { text: "🏓 Pong! Jadibot hidup." }, { quoted: msg });
            } else if (t.startsWith(".")) {
                await sock.sendMessage(from, { text: `⚠️ Jadibot online tapi handler utama ga ke-load.\n\nKetik *.menu* buat tes.\n\nError: ${e1.message}` }, { quoted: msg });
            }
        };
    }
}

let pairingRequested = false;
let pairingTries = 0;
let currentSock = null;
let isShuttingDown = false;
let qrSentAt = 0;
let heartbeatTimer = null;
let alreadyExited = false;
let reconnectTries = 0;
let reconnectTimer = null;
const MAX_PAIRING_TRIES = 5;
const MAX_RECONNECT = 5;

function sendToParent(msg) {
    try { if (process.send) process.send(msg); } catch {}
}

function wipeAuthNow() {
    try { fs.rmSync(authPath, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(path.join("/tmp", `jadibot-hb-${nomor}.json`), { force: true }); } catch {}
    try {
        const regFile = "./database/jadibot-registry.json";
        let reg = {};
        try { reg = JSON.parse(fs.readFileSync(regFile, "utf-8")); } catch {}
        delete reg[nomor];
        fs.writeFileSync(regFile, JSON.stringify(reg, null, 2));
    } catch {}
}

function updateRegistry(status, pairingCode = null) {
    try {
        const regFile = "./database/jadibot-registry.json";
        if (!fs.existsSync("./database")) fs.mkdirSync("./database", { recursive: true });
        let reg = {};
        try { reg = JSON.parse(fs.readFileSync(regFile, "utf-8")); } catch {}
        reg[nomor] = {
            nomor,
            status,
            mode: MODE,
            pairingCode,
            createdAt: reg[nomor]?.createdAt || Date.now(),
            updatedAt: Date.now(),
            parent: process.env.PARENT_NOMOR || "main",
            targetChat: reg[nomor]?.targetChat || null
        };
        fs.writeFileSync(regFile, JSON.stringify(reg, null, 2));
    } catch {}
}

const hbFile = path.join("/tmp", `jadibot-hb-${nomor}.json`);
function startHeartbeat() {
    try {
        const writeHb = () => {
            if (isShuttingDown) return;
            try { fs.writeFileSync(hbFile, JSON.stringify({ nomor, at: Date.now(), mode: MODE })); } catch {}
        };
        writeHb();
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        heartbeatTimer = setInterval(writeHb, 30000);
    } catch {}
}
function stopHeartbeat() {
    try { if (heartbeatTimer) clearInterval(heartbeatTimer); } catch {}
    try { fs.rmSync(hbFile, { force: true }); } catch {}
}

function dieClean(reason) {
    if (alreadyExited) return;
    alreadyExited = true;
    isShuttingDown = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    console.log(`[JADIBOT ${nomor}] Mati (${reason}). Auth DIHAPUS, ga disimpen.`);
    stopHeartbeat();
    try { currentSock?.ev?.removeAllListeners?.(); } catch {}
    try { currentSock?.end?.(); } catch {}
    wipeAuthNow();
    sendToParent({ type: "dead", nomor, reason });
    if (reason === "loggedOut" || reason === "logged_out") sendToParent({ type: "logged_out", nomor, reason });
    setTimeout(() => process.exit(0), 500);
}

function shutdown(reason) {
    if (isShuttingDown) return;
    isShuttingDown = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    console.log(`[JADIBOT ${nomor}] Parent mati / shutdown (${reason}), jadibot ikut mati, auth DIHAPUS.`);
    stopHeartbeat();
    try { currentSock?.ev?.removeAllListeners?.(); } catch {}
    try { currentSock?.end?.(); } catch {}
    wipeAuthNow();
    setTimeout(() => process.exit(0), 500);
}

process.on("disconnect", () => shutdown("parent disconnect"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("uncaughtException", (e) => {
    const msg = String(e?.message || "");
    if (msg.includes("ENOENT") && msg.includes("creds.json")) {
        console.log(`[JADIBOT ${nomor}] creds.json kehapus sesaat, bikin ulang folder, lanjut...`);
        try { fs.mkdirSync(authPath, { recursive: true }); } catch {}
        return;
    }
    if (!shouldSilence([e])) _origErr(`[JADIBOT ${nomor}] uncaught:`, e.message);
    dieClean("uncaughtException");
});
if (!process.send) {
    console.log(`[JADIBOT ${nomor}] Dijalanin tanpa parent, exit biar gak jadi zombie.`);
    wipeAuthNow();
    process.exit(1);
}

async function requestPairingWithRetry(sock) {
    if (pairingRequested) return;
    if (MODE !== "pairing") return;
    pairingRequested = true;
    pairingTries = 0;
    while (pairingTries < MAX_PAIRING_TRIES && !isShuttingDown) {
        pairingTries++;
        try {
            console.log(`[JADIBOT ${nomor}] Minta pairing... percobaan ${pairingTries}/${MAX_PAIRING_TRIES}`);
            await new Promise(r => setTimeout(r, 4000));
            if (isShuttingDown) return;
            const code = await sock.requestPairingCode(nomor);
            console.log(`[JADIBOT ${nomor}] KODE PAIRING: ${code}`);
            updateRegistry("waiting_pairing", code);
            sendToParent({ type: "pairing", nomor, code });
            return;
        } catch (e) {
            console.log(`[JADIBOT ${nomor}] PAIRING GAGAL (${pairingTries}/${MAX_PAIRING_TRIES}):`, e.message);
            if (String(e.message).includes("515") || String(e.message).includes("Stream Errored") || String(e.message).includes("Connection Closed")) {
                console.log(`[JADIBOT ${nomor}] Pairing gagal gara-gara 515 / koneksi keputus, tunggu reconnect, jangan mati dulu...`);
                pairingRequested = false;
                return;
            }
            if (pairingTries >= MAX_PAIRING_TRIES) {
                updateRegistry("pairing_fail");
                sendToParent({ type: "pairing_fail", nomor, error: e.message });
                pairingRequested = false;
                dieClean("pairing_fail");
                return;
            }
            await new Promise(r => setTimeout(r, 3000));
        }
    }
}

async function startJadibot() {
    if (isShuttingDown) return;
    console.log(`[JADIBOT ${nomor}] Start... mode=${MODE} auth: ${authPath} (reconnect ke-${reconnectTries}) handler=${handlerSource} parent=${process.env.PARENT_NOMOR || "main"}`);
    updateRegistry("starting");
    const { state, saveCreds } = await useMultiFileAuthState(authPath);
    const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({
        version,
        logger: pino({ level: "silent" }),
        auth: state,
        printQRInTerminal: false,
        browser: ["Ubuntu", "Chrome", "20.0.04"],
        syncFullHistory: false,
        markOnlineOnConnect: false,
        shouldSyncHistoryMessage: () => false,
        retryRequestDelayMs: 2000,
        maxMsgRetryCount: 5,
        getMessage: async () => undefined,
    });
    currentSock = sock;
    startHeartbeat();
    sock.ev.on("creds.update", saveCreds);
    sock.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
        if (isShuttingDown) return;
        if (qr && MODE === "qr") {
            if (Date.now() - qrSentAt > 20000) {
                qrSentAt = Date.now();
                console.log(`[JADIBOT ${nomor}] QR baru, kirim ke parent...`);
                updateRegistry("waiting_qr");
                sendToParent({ type: "qr", nomor, qr });
            }
        }
        if (connection === "connecting") {
            console.log(`[JADIBOT ${nomor}] Menghubungkan...`);
            updateRegistry("connecting");
            if (!state.creds.registered && MODE === "pairing" && !pairingRequested) {
                requestPairingWithRetry(sock);
            }
        }
        if (connection === "open") {
            console.log(`[JADIBOT ${nomor}] BERHASIL NYAMBUNG!`);
            reconnectTries = 0;
            updateRegistry("online");
            if (!state.creds.registered && MODE === "pairing" && !pairingRequested) {
                requestPairingWithRetry(sock);
            } else {
                pairingRequested = false;
                pairingTries = 0;
            }
            sendToParent({ type: "connected", nomor });
        }
        if (connection === "close") {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            const msg = lastDisconnect?.error?.message || "";
            console.log(`[JADIBOT ${nomor}] Putus. Status: ${statusCode} | ${msg}`);
            if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
                console.log(`[JADIBOT ${nomor}] Sesi beneran logout (401). Auth DIHAPUS, user harus jadibot ulang.`);
                dieClean("loggedOut");
                return;
            }
            const isTransient = [515, 408, 503, 500, 502, 504, DisconnectReason.restartRequired, DisconnectReason.timedOut, DisconnectReason.connectionClosed, DisconnectReason.connectionLost, DisconnectReason.connectionReplaced].includes(statusCode)
                || /515|Stream Errored|restart required|timed out|connection closed|connection lost|ECONNRESET|EPIPE/i.test(msg);
            if (isTransient) {
                if (reconnectTries >= MAX_RECONNECT) {
                    console.log(`[JADIBOT ${nomor}] Reconnect udah ${MAX_RECONNECT}x masih gagal, baru mati. Auth DIHAPUS.`);
                    dieClean("reconnect_max");
                    return;
                }
                reconnectTries++;
                const delay = Math.min(3000 * reconnectTries, 15000);
                console.log(`[JADIBOT ${nomor}] Putus sementara (${statusCode}), RECONNECT ${reconnectTries}/${MAX_RECONNECT} dalam ${delay/1000}s. Auth DIJAGA, jangan hapus!`);
                updateRegistry("reconnecting");
                sendToParent({ type: "reconnecting", nomor, tries: reconnectTries, statusCode });
                try { sock.ev.removeAllListeners(); } catch {}
                try { sock.end(); } catch {}
                pairingRequested = false;
                reconnectTimer = setTimeout(() => { if (!isShuttingDown) startJadibot(); }, delay);
                return;
            }
            console.log(`[JADIBOT ${nomor}] Putus permanen (${statusCode}), mati. Auth DIHAPUS.`);
            dieClean("disconnected");
            return;
        }
    });
    sock.ev.on("messages.upsert", async (m) => {
        try {
            const msg = m.messages?.[0];
            if (msg?.message) {
                const from = msg.key.remoteJid;
                const text = msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || "";
                console.log(`[JADIBOT ${nomor}] MSG from ${from}: ${text.slice(0, 80)} | handler=${handlerSource}`);
            }
            await handleMessages(sock, m);
        } catch (e) {
            console.log(`[JADIBOT ${nomor}] handleMessages err:`, e.message);
            console.log(e.stack?.slice(0, 500));
        }
    });
}

startJadibot().catch(e => {
    console.error(`[JADIBOT ${nomor}] ERROR:`, e);
    sendToParent({ type: "pairing_fail", nomor, error: e.message });
    wipeAuthNow();
    setTimeout(() => process.exit(1), 1000);
});