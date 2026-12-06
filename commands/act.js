import fs from "fs";
import path from "path";

const ACT_FILE = "./database/pendingAct.json";
const CHAR_OWNERS_FILE = "./database/charOwners.json";
const LP_PP_DIR = "./database/lp_pp";
const cleanNum = (v = "") => String(v).split("@")[0].split(":")[0].replace(/\D/g, "");

const ACT_COOLDOWN_MS = 2 * 60 * 1000;
const PENDING_EXPIRE_MS = 2 * 60 * 1000;
const MAX_LP = 750;
const TOTAL_KEHAMILAN_MS = 12 * 60 * 60 * 1000;
const isNikah = (p, lp) => p?.nikah === true || (p?.nikah === undefined && lp >= 1000);
const addLp = (lp, bonus) => Math.min(MAX_LP, lp + bonus);

const MAX_MOOD = 100;
const getMood = (p) => Math.max(0, Math.min(MAX_MOOD, Number(p?.mood ?? 50)));
const moodEmoji = (mood) => mood >= 80 ? "🥰" : mood >= 60 ? "😊" : mood >= 40 ? "😐" : mood >= 20 ? "😒" : "😡";
const addMood = (mood, bonus) => Math.max(0, Math.min(MAX_MOOD, mood + bonus));

function getSuccessRate(mood, married, difficulty = 0.4) {
    if (married) return 1;
    const rate = 0.25 + (mood / 100) * 0.75 - difficulty * 0.2;
    return Math.max(0.05, Math.min(0.95, rate));
}
function getHamilChance(mood, married) {
    if (!married) return 0;
    return Math.min(1, 0.6 + mood / 250);
}

function getHamilInfo(p) {
    if (!p?.pendingHamil) return null;
    const mulai = Number(p.hamilMulai || 0);
    if (!mulai) return { sisaMs: TOTAL_KEHAMILAN_MS, udahLahir: false, persen: 0, bulan: "0.0" };
    const elapsed = Date.now() - mulai;
    const sisaMs = TOTAL_KEHAMILAN_MS - elapsed;
    return {
        sisaMs: Math.max(0, sisaMs),
        udahLahir: sisaMs <= 0,
        persen: Math.min(100, Math.floor((elapsed / TOTAL_KEHAMILAN_MS) * 100)),
        bulan: (Math.min(1, elapsed / TOTAL_KEHAMILAN_MS) * 9).toFixed(1),
    };
}
function formatSisa(ms) {
    const totalMenit = Math.ceil(ms / (1000 * 60));
    const jam = Math.floor(totalMenit / 60);
    const menit = totalMenit % 60;
    if (jam <= 0) return `${menit} menit`;
    return `${jam} jam ${menit} menit`;
}

function readPending() {
    try {
        if (!fs.existsSync("./database")) fs.mkdirSync("./database", { recursive: true });
        if (!fs.existsSync(ACT_FILE)) fs.writeFileSync(ACT_FILE, "{}");
        return JSON.parse(fs.readFileSync(ACT_FILE, "utf-8"));
    } catch { return {}; }
}
function savePending(d) { fs.writeFileSync(ACT_FILE, JSON.stringify(d, null, 2)); }

const pendingKey = (senderNumber, from) => `${cleanNum(senderNumber)}_${cleanNum(from)}`;

function findPending(pending, senderNumber, from) {
    const exact = pendingKey(senderNumber, from);
    if (pending[exact]) return { key: exact, data: pending[exact] };
    const chatSuffix = `_${cleanNum(from)}`;
    for (const k of Object.keys(pending)) {
        if (k.endsWith(chatSuffix) && pending[k]?.chat === from) return { key: k, data: pending[k] };
    }
    for (const k of Object.keys(pending)) {
        if (pending[k]?.chat === from) return { key: k, data: pending[k] };
    }
    return { key: exact, data: null };
}

const pick = (arr, fallback) => {
    if (!arr || !arr.length) return fallback;
    return arr[Math.floor(Math.random() * arr.length)];
};

// ===== HOBBY 24 - NO 1-17 NORMAL, 18-24 MESUM~ (LP TURUN) =====
const HOBBIES_LIST = [
    { name: "Warna Favorit", answer: [`"Aku paling suka warna pastel lembut, kayak biru muda atau pink peach gitu! Kalau kamu?"`, `"Suka warna hitam dan putih sih, klasik dan elegan.."`, `"Warna merah menyala! Biar keliatan bersemangat terus.."`] },
    { name: "Makanan Kesukaan", answer: [`"Aku suka banget makanan yang manis-manis atau berkuah hangat!"`, `"Makanan pedas nomor satu! Semakin pedas semakin nagih.."`, `"Suka makanan rumahan buatan kamu dong pastinya.."`] },
    { name: "Minuman Favorit", answer: [`"Es teh manis dingin pas cuaca panas, atau cokelat hangat pas malam hari."`, `"Boba milk tea dengan extra pudding!"`, `"Matcha latte is the best!"`] },
    { name: "Genre Musik", answer: [`"Aku suka musik lofi yang santai buat pengantar tidur."`, `"Pop romantis atau lagu-lagu indie lokal yang melankolis."`, `"Musik pop ceria biar mood naik terus!"`] },
    { name: "Film / Anime Favorit", answer: [`"Suka anime romance slice-of-life yang bikin senyum-senyum sendiri."`, `"Film action petualangan yang seru dan menegangkan!"`, `"Film horor, tapi nanti aku bakal meluk kamu kalau takut hehe.."`] },
    { name: "Hobi Waktu Luang", answer: [`"Biasanya baca novel, dengerin musik, atau rebahan sambil chattan sama kamu."`, `"Main game atau nonton series marathon seharian."`, `"Suka jalan-jalan sore cari angin segar.."`] },
    { name: "Musim Favorit", answer: [`"Musim hujan! Suasananya adem, paling enak pelukan sama kamu."`, `"Musim semi, banyak bunga mekar yang indah.."`] },
    { name: "Hewan Peliharaan", answer: [`"Suka kucing oren yang gemesin dan bobo terus!"`, `"Anjing yang setia dan aktif, atau kelinci yang imut.."`] },
    { name: "Destinasi Impian", answer: [`"Pegunungan yang sejuk dengan pemandangan kabut pagi."`, `"Pantai tropis pas sunset sore-sore bareng kamu."`, `"Jalan-jalan ke kota klasik di luar negeri.."`] },
    { name: "Waktu Favorit Sehari-hari", answer: [`"Jam sore pas matahari mau tenggelam, warnanya bagus banget."`, `"Malam hari yang tenang buat ngobrol santai.."`] },
    { name: "Olahraga Pilihan", answer: [`"Jalan santai keliling taman kompleks."`, `"Badminton atau sepedaan santai.."`] },
    { name: "Aroma / Parfum Kesukaan", answer: [`"Aroma vanilla yang manis atau wangi bunga lavender yang menenangkan."`, `"Wangi citrus yang fresh dan seger.."`] },
    { name: "Hal yang Paling Ditakuti", answer: [`"Takut banget kehilangan kamu ih.. jangan ngomong gitu."`, `"Takut tempat gelap dan sendirian.."`] },
    { name: "Cita-cita / Impian Sederhana", answer: [`"Punya rumah kecil yang nyaman dan hidup bahagia sama kamu selamanya."`, `"Bisa keliling dunia bareng orang tersayang.."`] },
    { name: "Hal yang Bikin Mood Langsung Bagus", answer: [`"Dapat pesan 'Udah makan belum?' dari kamu.."`, `"Dikasih makanan enak atau pujian tulus hari ini.."`] },
    { name: "Lagu yang Lagi Sering Didengerin", answer: [`"Lagu galau yang liriknya kayak cerita kita.."`, `"Lagu ceria biar semangat seharian!"`, `"Lagu lofi buat nemenin belajar.."`] },
    { name: "Momen Paling Berkesan Bareng Kamu", answer: [`"Pas pertama kali kamu bilang kangen.. itu deg-degan banget."`, `"Pas kita jalan sore terus ketawa-tawa gak jelas, itu lucu banget."`, `"Pas kamu ingetin aku makan, itu berasa diperhatiin banget.."`] },
    // ===== MESUM~ MULAI SINI - LP TURUN JELAS =====
    { name: "😈 MESUM~ Tipe Ciuman Favorit", isMesum: true, answer: [`"I-ihh.. kok nanya gitu sih?! Malu tau.. *pipi merah* Jangan nanya yang aneh-aneh lagi ya!"`, `"Hmpft.. kamu tuh ya, nanya nya mulai nakal.. Awas aja kalo berani-berani."`, `"Ehh?! Gak mau jawab! Kamu mesum banget sih hari ini!"`] },
    { name: "😈 MESUM~ Paling Suka Dipeluk Gimana", isMesum: true, answer: [`"Ishh.. kenapa jadi ke situ sih pembahasan nya.. Aku jadi salting tau!"`, `"Peluk biasa aja! Jangan mikir yang macem-macem!"`, `"Kamu lagi pengen diomelin ya? Nanya nya udah mulai nakal nih.."`] },
    { name: "😈 MESUM~ Kalo Lagi Berdua Maunya Ngapain", isMesum: true, answer: [`"Mau nonton film bareng! Bukan yang kamu pikirin itu! Dasar mesum!"`, `"Mau makan bareng terus ngobrol sampe ngantuk. Jangan mikir aneh-aneh!"`, `"Ihh.. pertanyaan kamu udah lampu merah nih! Awas ya!"`] },
    { name: "😈 MESUM~ Pakaian Tidur Favorit", isMesum: true, answer: [`"I-ihh apaan sih nanya gitu! Piyama biasa lah! Kamu tuh yaa..!"`, `"Gak mau jawab! Kamu pasti mikir yang jorok kan? Ketauan!"`, `"Hush! Topik nya ganti aja, aku malu.."`] },
    { name: "😈 MESUM~ Suka Digombalin Nakal?", isMesum: true, answer: [`"GAK SUKA! Eh.. tapi.. kalo dari kamu sih.. hmm.. GAK! Gak suka!"`, `"Dikit.. eh engga! Gak suka! Jangan gombal yang aneh-aneh!"`, `"Kamu tuh pinter banget bikin aku salting, kesel tau!"`] },
    { name: "😈 MESUM~ Kalo Lagi Kangen Maunya Diapain", isMesum: true, answer: [`"Maunya di chat terus sampe tidur, bukan diapa-apain yang lain! Dasar!"`, `"Maunya dipeluk doang! Peluk biasa! Jangan mikir macem-macem!"`, `"Ishh.. kangen nya aku tuh kangen yang normal, bukan yang kamu pikirin!"`] },
    { name: "😈 MESUM~ Paling Gampang Salting Kalo Diapain", isMesum: true, answer: [`"Kalo dielus kepala nya sambil dipanggil sayang.. eh.. kok aku jawab sih?! Malu!"`, `"Kalo dibisikin deket kuping.. ahh.. kenapa aku jawab jujur sih! Kesel!"`, `"Kalo ditatap lama-lama.. ish.. udah ah, jangan nanya lagi!"`] },
];

// ===== SAFE 28 =====
const SAFE = [
    { id: "peluk", label: "🫂 Peluk Hangat", min: 3, max: 7, mood: 3, respon: [`"Hmm.. hangat banget, jangan lepasin ya.."`, `"Pelukan kamu tuh paling nyaman sedunia.."`, `"Ehehe.. kalo gini terus aku betah nih, gak mau lepas.."`] },
    { id: "cium", label: "💋 Cium Manis", min: 5, max: 12, mood: 4, respon: [`"Ihh.. pipi aku jadi panas nih.. (≧ ﹏ ≦)"`, `"Cium lagi dong, sekali lagi aja.."`, `"Mmuach! Nih balasan buat kamu.."`] },
    { id: "elus", label: "🌸 Elus Kepala", min: 2, max: 6, mood: 2, respon: [`"Hehe.. enak banget dielus gini, kayak kucing.."`, `"Jangan berhenti.. aku ngantuk kalo gini.."`, `"Ehehe.. rambut aku jadi berantakan nih, tapi suka.."`] },
    { id: "gandeng", label: "🤝 Gandengan Tangan", min: 2, max: 5, mood: 2, respon: [`"Tangan kamu gede ya, enak digenggam.."`, `"Jangan dilepas ya, gandeng terus.."`, `"Hehe, tangan kita cocok banget gak sih?"`] },
    { id: "tanya_hobby", label: "💬 Tanya Hobby & Kesukaan", min: 3, max: 8, mood: 2, isHobbyMenu: true, respon: [] },
    { id: "kasih_bunga", label: "💐 Kasih Bunga Spesial", min: 4, max: 9, mood: 4, respon: [`"Waaah bunganya cantik banget! Buat aku? Makasih.."`, `"Kamu romantis banget sih hari ini.."`, `"Aku simpen baik-baik ya, biar gak layu.."`] },
    { id: "nonton", label: "🍿 Nonton Film Romantis", min: 5, max: 10, mood: 3, respon: [`"Filmnya romantis banget, apalagi nontonnya sama kamu.."`, `"Boleh sandar di bahu kamu gak? Hihi.."`, `"Kalo ada adegan sedih, peluk aku ya.."`] },
    { id: "makan", label: "🍜 Suap-suapan Makan", min: 4, max: 8, mood: 3, respon: [`"Hehe, makasih udah manjain aku.. (⸝⸝๑﹏๑⸝⸝)"`, `"Aaa~ enak banget, suapin lagi dong.."`, `"Kamu tuh ya, bikin aku jadi manja aja.."`] },
    { id: "pijit", label: "💆 Pijit Bahu Capek", min: 4, max: 9, mood: 4, respon: [`"Aahh.. enak banget.. sini pijitin terus.. pegel banget tadi."`, `"Wah pinter juga kamu mijit, boleh buka jasa pijit nih.."`, `"Hmm.. jangan berhenti dulu, masih pegel nih.."`] },
    { id: "suapin_eskrim", label: "🍦 Suapin Es Krim", min: 3, max: 7, mood: 3, respon: [`"Es krim nya manis, tapi kamu lebih manis.. ehehe."`, `"Dingin-dingin enak! Suapin lagi dong, yang rasa coklat!"`, `"Awas ya kalo kena hidung aku! Hahaha.."`] },
    { id: "main_game", label: "🎮 Main Game Bareng", min: 3, max: 8, mood: 3, respon: [`"Yah kalah lagi! Kamu curang ya? Hahaha.. main lagi!"`, `"Seru banget main bareng kamu, apalagi kalo aku yang menang.."`, `"Kalo aku menang, kamu traktir ya!"`] },
    { id: "karaoke", label: "🎤 Karaoke Duet", min: 4, max: 9, mood: 4, respon: [`"Suara kamu bagus banget! Duet lagi yuk, yang lagu galau!"`, `"Hahaha fals! Tapi gapapa, yang penting seru!"`, `"Kita duet nya cocok banget, kayak udah latihan setahun!"`] },
    { id: "jalan_sore", label: "🌇 Jalan Sore Bareng", min: 3, max: 7, mood: 3, respon: [`"Langit sore nya bagus banget ya, apalagi jalan nya sama kamu.."`, `"Jalan sore gini tuh paling enak, adem + ada kamu."`, `"Nanti kita foto di sini ya, buat kenang-kenangan.."`] },
    { id: "foto_bareng", label: "📸 Foto Bareng", min: 3, max: 8, mood: 3, respon: [`"Cieee fotonya bagus! Kita keliatan cocok banget!"`, `"Pose nya yang gemes ya, yang kayak gini nih.."`, `"Nanti foto ini aku jadiin wallpaper ya!"`] },
    { id: "curhat", label: "💭 Dengerin Curhat", min: 4, max: 10, mood: 4, respon: [`"Makasih ya udah mau dengerin, jadi lega banget cerita ke kamu.."`, `"Kamu tuh pendengar yang baik banget, berasa dipahami.."`, `"Kalo ada apa-apa, aku cerita ke kamu terus ya.."`] },
    { id: "masak_bareng", label: "🍳 Masak Bareng", min: 5, max: 11, mood: 4, respon: [`"Masakan kita enak banget! Kita emang cocok jadi tim dapur!"`, `"Ihh dapur jadi berantakan, tapi seru banget!"`, `"Kamu potong nya hati-hati ya, jangan sampe kena tangan!"`] },
    { id: "belanja", label: "🛍️ Belanja Bareng", min: 3, max: 8, mood: 3, respon: [`"Baju ini bagus gak di aku? Pilihin dong.."`, `"Jangan boros-boros ya, tapi kalo buat kamu sih gapapa.."`, `"Hehe.. kalap belanja nih gara-gara kamu yang ngajak!"`] },
    { id: "ngopi", label: "☕ Ngopi Santai", min: 3, max: 7, mood: 3, respon: [`"Ngopi sambil ngobrol gini tuh paling enak, tenang banget.."`, `"Kopi nya enak, apalagi yang bikinin kamu.."`, `"Besok ngopi lagi ya, di tempat yang lebih bagus."`] },
    { id: "gambar_bareng", label: "🎨 Gambar Bareng", min: 3, max: 7, mood: 3, respon: [`"Gambar kamu jelek banget! Tapi lucu.. hahaha!"`, `"Gambar aku yang paling bagus kan? Ngaku deh!"`, `"Kita gambar satu sama lain yuk, pasti kocak hasilnya."`] },
    { id: "baca_buku", label: "📚 Baca Buku Bareng", min: 2, max: 6, mood: 2, respon: [`"Buku nya seru banget, apalagi baca nya sambil sandaran ke kamu.."`, `"Shhh.. jangan berisik, lagi seru nih baca nya.."`, `"Nanti ceritain ke aku ya isi buku kamu, aku penasaran."`] },
    { id: "stargazing", label: "🌌 Liat Bintang Bareng", min: 5, max: 10, mood: 4, respon: [`"Bintang nya banyak banget malam ini, tapi kamu yang paling terang.."`, `"Kalo ada bintang jatuh, kamu mau wish apa?"`, `"Dingin-dingin gini enaknya pelukan sambil liat bintang.."`] },
    { id: "hujan_hujanan", label: "🌧️ Hujan-hujanan Bareng", min: 4, max: 9, mood: 4, respon: [`"Hahaha basah semua! Seru banget! Nanti kita mandi air anget ya!"`, `"Ihh baju aku basah! Kamu sih ngajak hujan-hujanan!"`, `"Hujan nya deres, tapi ketawa nya kita lebih deres!"`] },
    { id: "tiktok_bareng", label: "📱 Bikin TikTok Bareng", min: 3, max: 8, mood: 3, respon: [`"Hahaha video nya kocak banget! Upload ya, biar FYP!"`, `"Joget nya jangan kaku-kaku gitu dong! Hahaha.."`, `"Kita harus bikin lagi, yang lebih lucu!"`] },
    { id: "piknik", label: "🧺 Piknik di Taman", min: 4, max: 9, mood: 4, respon: [`"Piknik nya seru! Makanan nya enak-enak semua!"`, `"Rumput nya empuk, enak buat rebahan sambil ngobrol.."`, `"Besok piknik lagi ya, bawa bekal lebih banyak!"`] },
    { id: "puji", label: "🥰 Puji Dia Habis-habisan", min: 3, max: 8, mood: 4, respon: [`"Ihh.. kamu tuh bisa aja bikin aku salting.. makasih ya.."`, `"Dih.. gombal mulu! Tapi aku suka sih.. hehe.."`, `"Pipi aku merah ya? Gara-gara kamu muji mulu!"`] },
    { id: "kasih_coklat", label: "🍫 Kasih Coklat", min: 4, max: 9, mood: 4, respon: [`"Coklat nya manis banget! Makasih ya, kamu tau aja aku lagi pengen."`, `"Kamu romantis banget sih, dikasih coklat gini.."`, `"Aku bagi dua ya coklat nya, biar kita sama-sama manis.."`] },
    { id: "video_call", label: "📞 Video Call Seharian", min: 2, max: 6, mood: 2, respon: [`"Walaupun cuma video call, berasa deket banget sama kamu.."`, `"Jangan matiin dulu ya, temenin aku sampe tidur.."`, `"Kamu di kamera keliatan lebih gemes tau!"`] },
    { id: "ngerjain_tugas", label: "✏️ Ngerjain Tugas Bareng", min: 2, max: 6, mood: 2, respon: [`"Makasih udah bantuin, kalo gak ada kamu udah nyerah aku.."`, `"Tugas nya susah, tapi kalo bareng kamu jadi gampang.."`, `"Nanti kalo udah kelar, kita main ya!"`] },
];

// ===== RISKY 12 =====
const RISKY = [
    { id: "tidur_bareng", label: "🛌 Pelukan Semaleman di Kasur", min: 10, max: 25, difficulty: 0.35, moodSukses: 5, moodGagal: 10,
        responSukses: [`"Hmm.. nyaman banget di pelukan kamu, jangan kemana-mana ya.."`, `"Aku betah banget gini, temenin tidur sampe pagi ya.."`],
        responGagal: [`"Ihh belum saatnya tidur bareng! Modus ya?"`, `"Gak mau! Kasur aku kecil, nanti jatuh!"`] },
    { id: "nginap", label: "🏠 Nginap di Kamar Dia Diam-diam", min: 12, max: 28, difficulty: 0.4, moodSukses: 5, moodGagal: 12,
        responSukses: [`"Yaudah, tapi jangan berisik ya, nanti ketauan.."`, `"Boleh nginap, tapi kamu tidur di lantai ya! Ehehe.."`],
        responGagal: [`"Gak boleh nginap! Pulang sana, udah malem!"`, `"Mau ngapain nginap-nginap? Pulang!"`] },
    { id: "mandi_bareng", label: "🚿 Mandi Bareng Berdua", min: 18, max: 35, difficulty: 0.5, moodSukses: 6, moodGagal: 15,
        responSukses: [`"I-ihh.. malu banget.. tapi yaudah, kamu yang sabunin punggung aku ya.."`, `"Awas ya kalo ngintip! Hmm.. airnya anget.."`],
        responGagal: [`"GAK MAU! Mandi sendiri sana!"`, `"Ihh apaan sih! Jorok tau!"`] },
    { id: "pangkuan", label: "😳 Tiduran di Pangkuan Dia", min: 8, max: 18, difficulty: 0.2, moodSukses: 4, moodGagal: 8,
        responSukses: [`"Hehe.. paha aku empuk ya? Tidur aja, aku elus-elus.."`, `"Boleh, tapi jangan ngiler ya!"`],
        responGagal: [`"Ihh, berat tau! Bangun!"`, `"Gak mau dipangkuin, geli!"`] },
    { id: "gendong", label: "🤸 Digendong Muter-muter", min: 8, max: 18, difficulty: 0.25, moodSukses: 4, moodGagal: 8,
        responSukses: [`"Waaah! Turunin! Pusing! Hahaha seru banget!"`, `"Kamu kuat banget sih gendong aku!"`],
        responGagal: [`"Ihh berat! Turunin! Nanti kita jatuh berdua!"`, `"Gak mau digendong, malu diliatin orang!"`] },
    { id: "suapin_ice", label: "🍧 Suapin Es Serut Mesra", min: 6, max: 15, difficulty: 0.2, moodSukses: 4, moodGagal: 6,
        responSukses: [`"Dingin! Tapi enak.. suapin lagi dong yang banyak!"`, `"Es nya dingin, tapi pipi aku yang panas.. hihi.."`],
        responGagal: [`"Gak mau! Nanti baju aku basah!"`, `"Makan sendiri aja! Gak mau disuapin!"`] },
    { id: "bantal_paha", label: "🦵 Dijadiin Bantal Paha", min: 7, max: 16, difficulty: 0.2, moodSukses: 4, moodGagal: 7,
        responSukses: [`"Hehe.. nyaman ya jadi bantal aku? Tidur aja, aku jagain.."`, `"Paha aku pegel, tapi gapapa deh buat kamu.."`],
        responGagal: [`"Ihh kesemutan! Bangun bangun!"`, `"Gak mau, paha aku pegel!"`] },
    { id: "peluk_dari_belakang", label: "🫂 Peluk Dari Belakang", min: 8, max: 18, difficulty: 0.25, moodSukses: 5, moodGagal: 8,
        responSukses: [`"Kaget! Kirain siapa.. ternyata kamu.. hmm.. jangan lepas ya.."`, `"Peluk dari belakang gini bikin deg-degan tau.."`],
        responGagal: [`"Ihh kaget! Jangan ngagetin gitu!"`, `"Lepasin! Ada orang liat!"`] },
    { id: "bisik_mesra", label: "👂 Bisik-bisik Mesra", min: 6, max: 15, difficulty: 0.2, moodSukses: 4, moodGagal: 6,
        responSukses: [`"I-ihh.. kuping aku jadi panas.. jangan bisik-bisik gitu.."`, `"Bisikan kamu bikin merinding.. tapi suka.."`],
        responGagal: [`"Ihh geli! Jangan bisik-bisik deket kuping!"`, `"Apaan sih bisik-bisik, ngomong biasa aja!"`] },
    { id: "sisir_rambut", label: "💇 Sisirin Rambut Dia", min: 5, max: 12, difficulty: 0.15, moodSukses: 3, moodGagal: 5,
        responSukses: [`"Enak banget disisirin.. jadi ngantuk.."`, `"Kamu pinter banget sisirin, rambut aku jadi rapi.."`],
        responGagal: [`"Aww sakit! Pelan-pelan dong nyisir nya!"`, `"Gak usah! Rambut aku udah rapi!"`] },
    { id: "main_air", label: "💦 Main Air Bareng", min: 7, max: 16, difficulty: 0.25, moodSukses: 4, moodGagal: 7,
        responSukses: [`"Hahaha basah! Kamu yang mulai ya! Rasain nih!"`, `"Seru banget main air nya! Lagi lagi!"`],
        responGagal: [`"Ihh baju aku basah semua! Kesel!"`, `"Gak mau main air, dingin!"`] },
    { id: "dance_mesra", label: "💃 Dance Berdua Pelan-pelan", min: 8, max: 18, difficulty: 0.25, moodSukses: 5, moodGagal: 8,
        responSukses: [`"Dance sama kamu tuh romantis banget.. jangan berhenti ya.."`, `"Kaki kamu jangan nginjek kaki aku mulu dong! Hahaha.."`],
        responGagal: [`"Gak mau dance! Aku gak bisa joget!"`, `"Malu ah dance berdua, diliatin orang!"`] },
];

// ===== DANGER 8 =====
const DANGER = [
    { id: "bikin_anak", label: "🔞 Ajak segs", min: 30, max: 70, difficulty: 0.4, moodSukses: 8, moodGagal: 15,
        responSukses: [`"Ahh.. kamu hebat banget malam ini, aku cinta kamu.. (⸝⸝๑﹏๑⸝⸝)"`, `"Hmm.. aku sayang banget sama kamu.. jangan tinggalin aku ya.."`],
        responGagal: [`"Kamu gila ya?! Kita belum siap mental dan fisik buat begituan!"`, `"Tampar! *Plak!* Gak usah kurang ajar ya kamu!"`] },
    { id: "malam_spesial", label: "🌙 Malam Spesial Berdua", min: 25, max: 60, difficulty: 0.35, moodSukses: 8, moodGagal: 12,
        responSukses: [`"Malam ini.. spesial banget ya.. aku gak bakal lupa.."`, `"Kamu lembut banget.. makasih udah jaga aku.."`],
        responGagal: [`"Belum siap aku buat yang kayak gini.. maaf.."`, `"Jangan maksa ya, aku belum nyaman.."`] },
    { id: "cium_leher", label: "💋 Cium Leher Mesra", min: 20, max: 45, difficulty: 0.3, moodSukses: 7, moodGagal: 12,
        responSukses: [`"Hmm.. jangan di situ.. geli.. tapi.. jangan berhenti.."`, `"I-ihh.. leher aku jadi merah nih.. kamu sih.."`],
        responGagal: [`"Ihh jangan di leher! Geli tau!"`, `"Gak boleh cium situ! Nakal ya kamu!"`] },
    { id: "peluk_erat", label: "🫂 Peluk Erat Sampe Sesek", min: 18, max: 40, difficulty: 0.25, moodSukses: 6, moodGagal: 10,
        responSukses: [`"Hmm.. erat banget.. tapi aku suka.. jangan lepas.."`, `"Pelukan kamu tuh bikin tenang banget.."`],
        responGagal: [`"Ihh sesek! Lepasin dikit!"`, `"Peluk nya jangan kenceng-kenceng!"`] },
    { id: "gigit_telinga", label: "👂 Gigit Telinga Gemes", min: 15, max: 35, difficulty: 0.3, moodSukses: 6, moodGagal: 10,
        responSukses: [`"Aww.. geli! Jangan gigit-gigit! Hmm.. gemes!"`, `"Telinga aku merah kan? Gara-gara kamu!"`],
        responGagal: [`"Aww sakit! Jangan gigit!"`, `"Ihh jorok! Gak mau digigit!"`] },
    { id: "elus_punggung", label: "🤲 Elus Punggung Mesra", min: 15, max: 35, difficulty: 0.25, moodSukses: 6, moodGagal: 9,
        responSukses: [`"Hmm.. enak banget dielus punggung nya.. jangan berhenti.."`, `"Tangan kamu anget.. enak.." `],
        responGagal: [`"Ihh geli! Jangan elus-elus punggung!"`, `"Gak mau dielus! geli tau!"`] },
    { id: "cium_kepala_tidur", label: "😴 Cium Kening Sebelum Tidur", min: 18, max: 40, difficulty: 0.2, moodSukses: 6, moodGagal: 8,
        responSukses: [`"Mimpi indah ya.. cium kening nya bikin tenang.."`, `"Selamat tidur.. jangan mimpiin yang lain ya.." `],
        responGagal: [`"Aku belum ngantuk! Jangan disuruh tidur!"`, `"Gak mau tidur dulu, masih pengen ngobrol!"`] },
    { id: "peluk_bantal", label: "🧸 Pelukan Sambil Rebahan", min: 20, max: 45, difficulty: 0.3, moodSukses: 7, moodGagal: 10,
        responSukses: [`"Rebahan sambil pelukan gini tuh paling enak sedunia.."`, `"Jangan kemana-mana ya, temenin rebahan sampe ngantuk.."`],
        responGagal: [`"Gak mau rebahan! Masih siang!"`, `"Rebahan mulu! Ayo jalan-jalan!"`] },
];

function acak(arr, n) {
    const copy = [...arr];
    const out = [];
    while (out.length < n && copy.length) {
        out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
    }
    return out;
}

export async function handleActCommands(sock, from, command, args, text, msg, m, user, senderNumber, updateUserData) {

    if (command === "act") {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "Lu jomblo, mau act sama siapa?\nCari dulu: .char <nama>" }, { quoted: m });

        const now = Date.now();
        const lastAct = user.lastAct || 0;
        const sisa = ACT_COOLDOWN_MS - (now - lastAct);
        if (sisa > 0) {
            return sock.sendMessage(from, { text: `⏳ *${user.pasangan.name}* masih capek.\nTunggu *${Math.ceil(sisa / 1000)} detik* lagi.` }, { quoted: m });
        }

        const p = user.pasangan;
        const lp = p.lp || p.affection || 0;

        let pilihan = [];
        if (lp >= 500) pilihan = [...acak(SAFE, 2), ...acak(RISKY, 1), ...acak(DANGER, 1)];
        else if (lp >= 100) pilihan = [...acak(SAFE, 3), ...acak(RISKY, 1)];
        else pilihan = acak(SAFE, 3);

        const pending = readPending();
        const key = pendingKey(senderNumber, from);
        pending[key] = { pilihan, at: Date.now(), chat: from, user: cleanNum(senderNumber) };
        savePending(pending);

        let txt = `✨ ACT - ${p.name.toUpperCase()} ✨\n\n`;
        pilihan.forEach((a, i) => { txt += `${i + 1}. ${a.label}\n`; });
        return sock.sendMessage(from, { text: txt }, { quoted: m });
    }

    if (command === "__REPLY_ACT__") {
        if (!user?.pasangan) return sock.sendMessage(from, { text: "Lu jomblo." }, { quoted: m });

        const pending = readPending();
        const found = findPending(pending, senderNumber, from);
        const key = found.key;
        const data = found.data;

        if (!data) return sock.sendMessage(from, { text: "Pilihannya udah expired. Ketik .act lagi." }, { quoted: m });
        if (Date.now() - data.at > PENDING_EXPIRE_MS) {
            delete pending[key];
            savePending(pending);
            return sock.sendMessage(from, { text: "Pilihannya udah expired. Ketik .act lagi." }, { quoted: m });
        }

        const inputVal = String(text || "").trim();
        const idx = parseInt(inputVal) - 1;
        const aksi = data.pilihan[idx];
        if (!aksi) return sock.sendMessage(from, { text: "Pilihan angka tidak valid!" }, { quoted: m });

        delete pending[key];
        savePending(pending);

        const p = user.pasangan;
        const lp = p.lp || p.affection || 0;
        const mood = getMood(p);
        const married = isNikah(p, lp);
        const hasil = (lpBaru, moodBaru) => `💖 LP: ${lp} -> ${lpBaru} | ${moodEmoji(moodBaru)} Mood: ${mood} -> ${moodBaru}`;

        if (aksi.isHobbyMenu) {
            let listHobbyText = `💬 *TANYA HOBBY*\n\n*BIASA (LP +2):*\n`;
            HOBBIES_LIST.forEach((h, i) => {
                if (i < 17) listHobbyText += `${i + 1}. ${h.name}\n`;
            });
            listHobbyText += `\n*😈 MESUM~ (LP -8, MOOD -6):*\n`;
            HOBBIES_LIST.forEach((h, i) => {
                if (i >= 17) listHobbyText += `${i + 1}. ${h.name}\n`;
            });
            listHobbyText += `\n⚠️ Yang MESUM~ jelas nurunin LP! Jangan kaget kalo dia marah.\nReply pake nomornya.`;
            pending[key] = { isHobbyWaiting: true, at: Date.now(), chat: from, user: cleanNum(senderNumber) };
            savePending(pending);
            return sock.sendMessage(from, { text: listHobbyText }, { quoted: m });
        }

        const saveAct = (newLp, newMood, extra = {}) => {
            updateUserData(senderNumber, {
                lastAct: Date.now(),
                pasangan: { ...p, lp: newLp, affection: newLp, mood: newMood, ...extra }
            });
        };

        const doPutus = (alasan) => {
            const lama = Array.isArray(user.mantan) ? user.mantan
                : Array.isArray(user.exChars) ? user.exChars
                : (typeof user.mantan === "string" && user.mantan ? [{ name: user.mantan }] : []);
            const udahAda = lama.some(e => String(typeof e === "string" ? e : e.mal_id) === String(p.mal_id));
            const mantanBaru = udahAda ? lama : [...lama, { mal_id: p.mal_id, name: p.name, anime: p.anime, putusAt: Date.now() }];
            try {
                if (fs.existsSync(CHAR_OWNERS_FILE)) {
                    const owners = JSON.parse(fs.readFileSync(CHAR_OWNERS_FILE, "utf-8"));
                    if (p.mal_id && owners[p.mal_id]) {
                        delete owners[p.mal_id];
                        fs.writeFileSync(CHAR_OWNERS_FILE, JSON.stringify(owners, null, 2));
                    }
                }
            } catch (e) { console.log("[act putus] gagal hapus owners:", e.message); }
            for (const ext of [".jpg", ".png", ".mp4"]) {
                const f = path.join(LP_PP_DIR, cleanNum(senderNumber) + ext);
                try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {}
            }
            updateUserData(senderNumber, {
                lastAct: Date.now(),
                pasangan: null,
                char: null,
                mantan: mantanBaru,
                exChars: mantanBaru,
            });
            return sock.sendMessage(from, { text: `💔 *${p.name} MUTUSIN KAMU!*\n\n${p.name}: ${alasan}` }, { quoted: m });
        };

        const isRiskyAct = RISKY.find(r => r.id === aksi.id);
        const isDangerAct = DANGER.find(d => d.id === aksi.id);

        if (lp < 100 && (isRiskyAct || isDangerAct)) {
            const moodBaru = addMood(mood, -20);
            if (moodBaru <= 0 && mood <= 0) {
                return doPutus(isDangerAct
                    ? `"BARU KENAL UDAH NGAJAK YANG KAYAK GINI?! KITA PUTUS!"`
                    : `"Udah aku bilang jangan yang aneh-aneh! KITA PUTUS!"`
                );
            }
            saveAct(lp, moodBaru);
            return sock.sendMessage(from, { text: `Lu ngajak ${aksi.label}\n\n${p.name}: "IH! BARU JUGA KENAL UDAH MIKIR KE SITU?!"\n\n${hasil(lp, moodBaru)}` }, { quoted: m });
        }

        if (isDangerAct) {
            if (lp < 500 && !married) return sock.sendMessage(from, { text: `❌ Butuh minimal 500 LP.` }, { quoted: m });

            if (isDangerAct.id === "bikin_anak") {
                if (!married) {
                    return sock.sendMessage(from, { text: `💍 ${p.name}: "Kita kan belum nikah! Nikah dulu baru boleh punya anak.."` }, { quoted: m });
                }
                const hamil = getHamilInfo(p);
                if (hamil) {
                    if (hamil.udahLahir) {
                        return sock.sendMessage(from, { text: `👶 ${p.name} udah melahirkan! Kasih nama: *.cknd <nama>*` }, { quoted: m });
                    }
                    return sock.sendMessage(from, { text: `🤰 ${p.name} masih mengandung! Cek: *.cknd*` }, { quoted: m });
                }
            }

            const rate = getSuccessRate(mood, married, isDangerAct.difficulty);
            const berhasil = married ? true : Math.random() < rate;

            if (!berhasil) {
                const moodBaru = addMood(mood, -isDangerAct.moodGagal);
                saveAct(lp, moodBaru);
                return sock.sendMessage(from, { text: `Lu mencoba ${aksi.label}...\n\n${p.name}: ${pick(isDangerAct.responGagal, `"Gak mau!"`)}\n\n${hasil(lp, moodBaru)}` }, { quoted: m });
            }

            const bonus = Math.floor(Math.random() * (isDangerAct.max - isDangerAct.min + 1)) + isDangerAct.min;
            const baru = addLp(lp, bonus);
            const moodBaru = addMood(mood, isDangerAct.moodSukses);

            const hamilLama = getHamilInfo(p);
            const hamilChance = getHamilChance(moodBaru, married);
            const rollHamil = ["bikin_anak", "malam_spesial"].includes(isDangerAct.id) && Math.random() < hamilChance;
            let extraText = "";
            let pendingHamilStatus = p.pendingHamil || false;
            let hamilMulaiBaru = p.hamilMulai || null;

            if (hamilLama && !hamilLama.udahLahir) {
                pendingHamilStatus = true;
                hamilMulaiBaru = p.hamilMulai;
                extraText = `\n\n🤰 Masih mengandung. Cek: *.cknd*`;
            } else if (rollHamil) {
                pendingHamilStatus = true;
                hamilMulaiBaru = Date.now();
                extraText = `\n\n🤰 Hamil! Cek: *.cknd*`;
            }
            saveAct(baru, moodBaru, { pendingHamil: pendingHamilStatus, hamilMulai: hamilMulaiBaru });
            return sock.sendMessage(from, { text: `🔥 Lu berhasil ${aksi.label} sama ${p.name}!\n\n${p.name}: ${pick(isDangerAct.responSukses, `"Aku cinta kamu.."`)} \n\n${hasil(baru, moodBaru)}${extraText}` }, { quoted: m });
        }

        if (isRiskyAct) {
            const rate = getSuccessRate(mood, married, isRiskyAct.difficulty);
            const berhasil = married ? true : Math.random() < rate;
            if (!berhasil) {
                const moodBaru = addMood(mood, -isRiskyAct.moodGagal);
                saveAct(lp, moodBaru);
                return sock.sendMessage(from, { text: `Lu ngajak ${aksi.label}\n\n${p.name}: ${pick(isRiskyAct.responGagal, `"Gak mau!"`)}\n\n${hasil(lp, moodBaru)}` }, { quoted: m });
            }
            const bonus = Math.floor(Math.random() * (isRiskyAct.max - isRiskyAct.min + 1)) + isRiskyAct.min;
            const baru = addLp(lp, bonus);
            const moodBaru = addMood(mood, isRiskyAct.moodSukses);
            saveAct(baru, moodBaru);
            return sock.sendMessage(from, { text: `Lu ${aksi.label} sama ${p.name}\n\n${p.name}: ${pick(isRiskyAct.responSukses, `"Hmm.. nyaman banget.."`)} \n\n${hasil(baru, moodBaru)}` }, { quoted: m });
        }

        const bonus = Math.floor(Math.random() * (aksi.max - aksi.min + 1)) + aksi.min;
        const baru = addLp(lp, bonus);
        const moodBaru = addMood(mood, aksi.mood || 2);
        saveAct(baru, moodBaru);
        return sock.sendMessage(from, { text: `Lu ${aksi.label} ${p.name}\n\n${p.name}: ${pick(aksi.respon, `"Hehe, seneng banget rasanya diginiin sama kamu."`)}\n\n${hasil(baru, moodBaru)}` }, { quoted: m });
    }

    if (command === "__REPLY_HOBBY__" || command === "REPLY_HOBBY") {
        if (!user?.pasangan) return;
        const pending = readPending();
        const found = findPending(pending, senderNumber, from);
        const key = found.key;
        const data = found.data;

        if (!data || !data.isHobbyWaiting) return;

        delete pending[key];
        savePending(pending);

        const p = user.pasangan;
        const numHobby = parseInt(String(text || "").trim());
        if (isNaN(numHobby) || numHobby < 1 || numHobby > HOBBIES_LIST.length) {
            return sock.sendMessage(from, { text: `❌ Nomor tidak valid!` }, { quoted: m });
        }

        const selectedHobby = HOBBIES_LIST[numHobby - 1];
        const jawabanHobby = pick(selectedHobby.answer, `"Aku suka banget hal itu kalau ngobrolnya sama kamu!"`);

        const lpLama = p.lp || p.affection || 0;
        const moodLama = getMood(p);
        // ===== MESUM~ JELAS NURUN LP =====
        if (selectedHobby.isMesum) {
            const lpBaru = Math.max(0, lpLama - 8);
            const moodBaru = addMood(moodLama, -6);
            updateUserData(senderNumber, {
                lastAct: Date.now(),
                pasangan: { ...p, lp: lpBaru, affection: lpBaru, mood: moodBaru }
            });
            return sock.sendMessage(from, {
                text: `😈 *${selectedHobby.name}*\n\n${p.name}: ${jawabanHobby}\n\n⚠️ *MESUM~ KETAUAN!*\n💔 LP: ${lpLama} -> ${lpBaru} (-8)\n😒 Mood: ${moodLama} -> ${moodBaru} (-6)\n\nDia jadi ilfeel, jangan nanya mesum-mesum lagi!`
            }, { quoted: m });
        }

        const lpBaru = addLp(lpLama, 2);
        const moodBaru = addMood(moodLama, 2);
        updateUserData(senderNumber, {
            lastAct: Date.now(),
            pasangan: { ...p, lp: lpBaru, affection: lpBaru, mood: moodBaru }
        });

        return sock.sendMessage(from, {
            text: `💬 *${selectedHobby.name}*\n\n${p.name}: ${jawabanHobby}\n\n💖 LP: ${lpLama} -> ${lpBaru} | ${moodEmoji(moodBaru)} Mood: ${moodLama} -> ${moodBaru}`
        }, { quoted: m });
    }
}