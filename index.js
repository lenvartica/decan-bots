// ==============================
// DECAN XMD - PAIRING CODE VERSION
// ==============================

const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const readline = require("readline");

// ==============================
// INPUT FROM TERMINAL
// ==============================

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function askQuestion(question) {
    return new Promise((resolve) => rl.question(question, resolve));
}

// ==============================
// START BOT
// ==============================

async function startDecanXMD() {

    const { state, saveCreds } = await useMultiFileAuthState("auth_info");

    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        logger: pino({ level: "silent" }),
        auth: state,
        browser: ["Decan XMD", "Chrome", "1.0.0"]
    });

    // ==============================
    // CONNECTION HANDLER
    // ==============================

    sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect } = update;

        if (connection === "close") {
            const shouldReconnect =
                lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;

            console.log("❌ Disconnected. Reconnecting:", shouldReconnect);

            if (shouldReconnect) startDecanXMD();
        } else if (connection === "open") {
            console.log("✅ Decan XMD Connected Successfully!");
        }
    });

    sock.ev.on("creds.update", saveCreds);

    // ==============================
    // PAIRING CODE LOGIC
    // ==============================

    if (!sock.authState.creds.registered) {

        const phoneNumber = await askQuestion(
            "📱 Enter your WhatsApp number (e.g. 2547XXXXXXXX): "
        );

        const code = await sock.requestPairingCode(phoneNumber.trim());

        console.log("\n🔐 YOUR PAIRING CODE:");
        console.log("➡️ ", code);
        console.log("\n📌 Go to WhatsApp > Linked Devices > Link with code\n");
    }

    // ==============================
    // MESSAGE HANDLER
    // ==============================

    sock.ev.on("messages.upsert", async (m) => {
        try {
            const msg = m.messages[0];
            if (!msg.message) return;
            if (msg.key.fromMe) return;

            const sender = msg.key.remoteJid;

            const messageText =
                msg.message.conversation ||
                msg.message.extendedTextMessage?.text ||
                "";

            const text = messageText.toLowerCase();

            console.log("📩", text);

            // ==============================
            // MENU
            // ==============================
            if (text === "menu" || text === ".menu") {
                await sock.sendMessage(sender, {
                    text: "🤖 *Decan XMD Bot*\n\nChoose an option:",
                    footer: "Decan Technologies",
                    buttons: [
                        {
                            buttonId: "ping",
                            buttonText: { displayText: "📡 Ping" },
                            type: 1
                        },
                        {
                            buttonId: "about",
                            buttonText: { displayText: "ℹ️ About" },
                            type: 1
                        }
                    ],
                    headerType: 1
                });
            }

            // ==============================
            // PING
            // ==============================
            if (text === "ping") {
                await sock.sendMessage(sender, {
                    text: "🏓 Pong! Bot is alive."
                });
            }

            // ==============================
            // ABOUT
            // ==============================
            if (text === "about") {
                await sock.sendMessage(sender, {
                    text: "🚀 *Decan XMD*\nRunning with pairing code system.\nNo QR needed!"
                });
            }

        } catch (err) {
            console.error("Error:", err);
        }
    });
}

// ==============================
// RUN
// ==============================

startDecanXMD();
