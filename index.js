import fs from "fs";
import util from "util";

// ===== BUNGKAM LIBSIGNAL - HARUS PALING ATAS, SEBELUM BAILEYS =====
const _origLog = console.log;
const _origErr = console.error;
const _origStdoutWrite = process.stdout.write.bind(process.stdout);
const _origStderrWrite = process.stderr.write.bind(process.stderr);

const SILENCE_RE = /bad mac|failed to decrypt|session error|decrypt|closing open session|prekey bundle|libsignal|session_cipher|queue_job|crypto\.js|session_cipher\.js|closing session|retry receipt|no session|sending retry/i;
const BUFFER_DUMP_RE = /<Buffer|lastRemoteEphemeralKey|remoteEphemeralKey|rootKey|chainKey|pendingPreKey|preKey|signedPreKey|identityKey|privkey|pubkey|SessionEntry|sessionEntry|ephemeral|indexInfo|registrationId|ratchet|senderKey|groupSenderKey/i;

function shouldSilenceStr(s) {
    if (!s) return true;
    if (SILENCE_RE.test(s)) return true;
    if (BUFFER_DUMP_RE.test(s)) return true;
    if (/^\s*at\s/.test(s)) return true;
    return false;
}
function shouldSilence(args) {
    const s = args.map(x => {
        try {
            if (typeof x === "string") return x;
            if (x instanceof Error) return (x.stack || x.message || "");
            return util.inspect(x, { depth: 5, maxArrayLength: 50, breakLength: 200 });
        } catch { return String(x); }
    }).join(" ");
    return shouldSilenceStr(s);
}
console.error = (...a) => { if (shouldSilence(a)) return; _origErr(...a); };
console.log = (...a) => { if (shouldSilence(a)) return; _origLog(...a); };
process.stdout.write = function(chunk, ...rest) {
    try {
        const s = typeof chunk === "string" ? chunk : chunk?.toString?.() || "";
        if (shouldSilenceStr(s)) return true;
    } catch {}
    return _origStdoutWrite(chunk, ...rest);
};
process.stderr.write = function(chunk, ...rest) {
    try {
        const s = typeof chunk === "string" ? chunk : chunk?.toString?.() || "";
        if (shouldSilenceStr(s)) return true;
    } catch {}
    return _origStderrWrite(chunk, ...rest);
};

const log = (...a) => _origLog(...a);

// ===== IMPORT BAILEYS SETELAH FILTER =====
const { makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers } = await import("@whiskeysockets/baileys");
const pino = (await import("pino")).default;
const qrcode = (await import("qrcode-terminal")).default;
const { handleMessages } = await import("./handlers/messageHandler.js");
const { setMainSock, restoreJadibot } = await import("./commands/jadibot.js");
const { HttpsProxyAgent } = await import("https-proxy-agent");
const { SocksProxyAgent } = await import("socks-proxy-agent");

const LOGIN_METHOD = "pairing";
const PHONE_NUMBER = "6289529107162";
const AUTH_DIR = "./auth-test";
const PROXY_URL = process.env.PROXY_URL || "";

let isReconnecting = false;
let reconnectCount = 0;
let pairingRequested = false;
let jadibotCacheLoaded = false;
const MAX_RECONNECT = 5;

globalThis.AUTO_DELETE_MS = 5 * 60 * 60 * 1000;
globalThis.AUTO_DELETE_ENABLED = true;

function clearAuth() {
    try {
        fs.rmSync(AUTH_DIR, { recursive: true, force: true });
        log("Auth lama dihapus, silahkan pairing ulang");
    } catch {}
}

function getProxyAgent() {
    if (!PROXY_URL) return undefined;
    try {
        if (PROXY_URL.startsWith("socks")) return new SocksProxyAgent(PROXY_URL);
        return new HttpsProxyAgent(PROXY_URL);
    } catch { return undefined; }
}

async function startBot() {
    log("================================");
    log("       WHATSAPP BOT - V6");
    log("================================");
    log("Menyiapkan koneksi...");
    log(PROXY_URL ? `Proxy AKTIF: ${PROXY_URL}` : "Proxy TIDAK AKTIF");

    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const agent = getProxyAgent();

    const sock = makeWASocket({
        version: [2, 3000, 1025848690],
        logger: pino({ level: "silent" }),
        auth: state,
        browser: Browsers.ubuntu("Chrome"),
        printQRInTerminal: false,
        syncFullHistory: false,
        markOnlineOnConnect: false,
        shouldSyncHistoryMessage: () => false,
        retryRequestDelayMs: 2000,
        maxMsgRetryCount: 5,
        getMessage: async () => undefined,
        ...(agent ? { agent, fetchAgent: agent } : {}),
    });

    const groupMetaCache = new Map();
    const origSend = sock.sendMessage.bind(sock);
    let lastSendTime = 0;
    sock.sendMessage = async (jid, content, options = {}) => {
        const now = Date.now();
        const diff = now - lastSendTime;
        if (diff < 1000) {
            await new Promise(r => setTimeout(r, 1000 - diff));
        }
        lastSendTime = Date.now();

        if (String(jid).endsWith("@g.us")) {
            if (!groupMetaCache.has(jid)) {
                try {
                    const meta = await sock.groupMetadata(jid).catch(() => null);
                    if (meta?.ephemeralDuration) {
                        groupMetaCache.set(jid, meta.ephemeralDuration);
                        options.messageExpiration = meta.ephemeralDuration;
                    }
                } catch {}
                setTimeout(() => groupMetaCache.delete(jid), 5 * 60 * 1000);
            } else {
                options.messageExpiration = groupMetaCache.get(jid);
            }
        }
        const res = await origSend(jid, content, options);
        try {
            const msgId = res?.key?.id;
            if (msgId && String(jid).endsWith("@g.us") && globalThis.AUTO_DELETE_ENABLED) {
                const delay = globalThis.AUTO_DELETE_MS || 5 * 60 * 1000;
                setTimeout(async () => {
                    try {
                        await origSend(jid, { delete: { remoteJid: jid, id: msgId, fromMe: true } });
                    } catch {}
                }, delay);
            }
        } catch {}
        return res;
    };

    sock.ev.on("group-participants.update", async ({ id, participants, action }) => {
        if (action === "add" && participants.includes(sock.user.id)) {
            try {
                await sock.groupToggleEphemeral(id, 86400);
                log(`[EPHEMERAL] Chat sementara 24h di-ON untuk ${id}`);
            } catch (e) {
                log("[EPHEMERAL] Gagal ON:", e.message);
            }
        }
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async ({ connection, qr, lastDisconnect }) => {
        if (connection === "connecting") {
            log("Menghubungkan ke WhatsApp...");
        }

        if (LOGIN_METHOD === "pairing" && !state.creds.registered && !pairingRequested && (qr || connection === "connecting")) {
            pairingRequested = true;
            try {
                await new Promise(resolve => setTimeout(resolve, 3000));
                const code = await sock.requestPairingCode(PHONE_NUMBER);
                log("\n================================");
                log("KODE PAIRING:", code);
                log("================================");
                log("Masukkan kode melalui Perangkat Tertaut WhatsApp.");
            } catch (error) {
                log("PAIRING GAGAL:", error.message);
                pairingRequested = false;
            }
        }

        if (qr && LOGIN_METHOD === "qr" && !state.creds.registered) {
            log("\nSCAN QR CODE INI:");
            qrcode.generate(qr, { small: true });
        }

        if (connection === "open") {
            log("\nBOT BERHASIL TERHUBUNG!");
            reconnectCount = 0;
            isReconnecting = false;
            pairingRequested = false;
            setMainSock(sock);

            if (!jadibotCacheLoaded) {
                jadibotCacheLoaded = true;
                restoreJadibot();
            }
        }

        if (connection === "close") {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            log("\nKONEKSI TERPUTUS");
            log("Status:", statusCode);
            log("Reason:", lastDisconnect?.error?.message);

            if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
                log("Sesi logout/ditolak (401). Menghapus auth lama...");
                clearAuth();
                log("Silahkan Start ulang & pairing lagi.");
                setTimeout(() => process.exit(1), 1000);
                return;
            }

            if (statusCode === 405) {
                log("Error 405: WhatsApp nolak koneksi.");
                log("Cek: Baileys harus versi terbaru (npm i @whiskeysockets/baileys@latest),");
                log("node_modules + package-lock.json dihapus lalu install ulang,");
                log("dan kalau masih 405, IP hosting kemungkinan diblokir WA (coba node/host lain).");
                setTimeout(() => process.exit(1), 1000);
                return;
            }

            if (statusCode === DisconnectReason.restartRequired) {
                log("Restart diperlukan (normal setelah pairing), reconnect...");
                startBot().catch(e => log("restart err:", e.message));
                return;
            }

            reconnectCount++;
            if (reconnectCount >= MAX_RECONNECT) {
                log(`Putus ${reconnectCount}x berturut-turut, berhenti. Start ulang manual.`);
                setTimeout(() => process.exit(1), 1000);
                return;
            }

            if (isReconnecting) return;
            isReconnecting = true;
            log(`Reconnect dalam 5 detik... (percobaan ${reconnectCount}/${MAX_RECONNECT})`);
            setTimeout(() => {
                isReconnecting = false;
                startBot().catch(e => log("reconnect err:", e.message));
            }, 5000);
        }
    });

    sock.ev.on("messages.upsert", (m) => {
        try {
            const msg = m?.messages?.[0];
            if (!msg) return;
            const from = msg.key?.remoteJid || "";
            if (from.includes("status@broadcast") || from.includes("@newsletter")) return;
            if (m.type !== "notify" && m.type !== "append") return;
            handleMessages(sock, m).catch(e => log("handleMessages err:", e.message));
        } catch (e) { log("upsert err:", e.message); }
    });
}

startBot().catch(error => {
    _origErr("BOT ERROR:", error);
    setTimeout(() => process.exit(1), 1000);
});