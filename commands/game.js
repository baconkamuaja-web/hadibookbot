// commands/game.js - FINAL FIX: 50 soal/game + reward bener
// .math e/n/h/th | .tebakkata | .tebakwarna | .family100 | .tebaklagu | .tebakbendera | .tebakhewan | .nyerah

const activeGames = new Map();
function getKey(from, sender) { return `${from}|${sender}`; }
function random(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function formatRp(n) { return `Rp. ${Number(n).toLocaleString("id-ID")}`; }
function makeClue(s) { return s.split("").map((c, i) => c === " " ? " " : i === 0 ? c : "_").join(" "); }

// ===== REWARD - UBAH DI SINI AJA KALO MAU GEDEIN =====
const REWARD = {
    math_e: { money: 500, exp: 50 },
    math_n: { money: 1000, exp: 124 },
    math_h: { money: 2000, exp: 345 },
    math_th: { money: 5000, exp: 3000 },
    tebakkata: { money: 1000, exp: 100 },
    tebakwarna: { money: 1000, exp: 100 },
    tebakhewan: { money: 1000, exp: 100 },
    tebakbendera: { money: 1500, exp: 150 },
    tebaklagu: { money: 1500, exp: 150 },
    family100_per: { money: 500, exp: 50 },
    family100_win: { money: 5000, exp: 200 },
};

// ===== 50 TEBAK KATA =====
const KATA = [
    { kata: "KUCING", hint: "Hewan peliharaan yang suka tidur" }, { kata: "PAYUNG", hint: "Dipake pas hujan" },
    { kata: "KERETA", hint: "Kendaraan di rel" }, { kata: "BUNGA", hint: "Tumbuh di taman, wangi" },
    { kata: "LAPTOP", hint: "Buat ngetik & ngoding" }, { kata: "PISANG", hint: "Buah kuning, monyet suka" },
    { kata: "GUNUNG", hint: "Tempat mendaki" }, { kata: "SEPATU", hint: "Dipake di kaki" },
    { kata: "KAMERA", hint: "Buat foto" }, { kata: "GITAR", hint: "Alat musik petik" },
    { kata: "BULAN", hint: "Terlihat di malam hari" }, { kata: "MATAHARI", hint: "Bintang paling dekat bumi" },
    { kata: "KOMPUTER", hint: "Kakaknya laptop" }, { kata: "JENDELA", hint: "Buat ngintip keluar" },
    { kata: "PINTU", hint: "Buat masuk rumah" }, { kata: "MEJA", hint: "Buat naruh barang, ada kaki 4" },
    { kata: "KURSI", hint: "Buat duduk" }, { kata: "BANTAL", hint: "Buat tidur, di kepala" },
    { kata: "SELIMUT", hint: "Buat anget pas tidur" }, { kata: "KULKAS", hint: "Buat nyimpen makanan biar dingin" },
    { kata: "KOMPOR", hint: "Buat masak, ada api" }, { kata: "SENDOK", hint: "Buat makan, pasangannya garpu" },
    { kata: "GARPU", hint: "Buat makan, ada gigi" }, { kata: "PIRING", hint: "Buat naruh nasi" },
    { kata: "GELAS", hint: "Buat minum" }, { kata: "BOTOL", hint: "Wadah air minum" },
    { kata: "TAS", hint: "Buat bawa barang" }, { kata: "DOMPET", hint: "Buat nyimpen duit" },
    { kata: "KUNCI", hint: "Buat buka pintu" }, { kata: "JAM", hint: "Buat liat waktu" },
    { kata: "KACA", hint: "Buat ngaca" }, { kata: "LAMPU", hint: "Buat terangin kamar" },
    { kata: "KIPAS", hint: "Buat angin-angin" }, { kata: "TELEVISI", hint: "Buat nonton" },
    { kata: "RADIO", hint: "Buat dengerin lagu jaman dulu" }, { kata: "TELEPON", hint: "Buat nelpon" },
    { kata: "MOTOR", hint: "Kendaraan roda 2" }, { kata: "MOBIL", hint: "Kendaraan roda 4" },
    { kata: "PESAWAT", hint: "Kendaraan terbang" }, { kata: "KAPAL", hint: "Kendaraan di laut" },
    { kata: "PERAHU", hint: "Kapal kecil" }, { kata: "SEPEDA", hint: "Kendaraan diayuh" },
    { kata: "SEKOLAH", hint: "Tempat belajar" }, { kata: "RUMAH", hint: "Tempat tinggal" },
    { kata: "PASAR", hint: "Tempat belanja, banyak pedagang" }, { kata: "TOKO", hint: "Tempat jualan" },
    { kata: "HUTAN", hint: "Banyak pohon" }, { kata: "PANTAI", hint: "Ada pasir & ombak" },
    { kata: "SUNGAI", hint: "Air mengalir" }, { kata: "LAUT", hint: "Air asin, luas banget" },
].map(x => ({ ...x, clue: makeClue(x.kata) }));

// ===== 50 TEBAK WARNA =====
const WARNA = [
    { warna: "MERAH", hint: "Warna darah" }, { warna: "BIRU", hint: "Warna langit" },
    { warna: "HIJAU", hint: "Warna daun" }, { warna: "KUNING", hint: "Warna pisang" },
    { warna: "UNGU", hint: "Merah + biru" }, { warna: "PINK", hint: "Merah muda" },
    { warna: "ORANGE", hint: "Warna jeruk" }, { warna: "HITAM", hint: "Warna malam" },
    { warna: "PUTIH", hint: "Warna susu" }, { warna: "COKLAT", hint: "Warna kayu" },
    { warna: "ABU ABU", hint: "Antara hitam & putih" }, { warna: "TOSCA", hint: "Biru kehijauan" },
    { warna: "MARUN", hint: "Merah gelap" }, { warna: "NAVY", hint: "Biru dongker" },
    { warna: "KREM", hint: "Putih kekuningan" }, { warna: "EMAS", hint: "Warna medali juara 1" },
    { warna: "PERAK", hint: "Warna medali juara 2" }, { warna: "PERUNGGU", hint: "Warna medali juara 3" },
    { warna: "MAGENTA", hint: "Pink keunguan" }, { warna: "CYAN", hint: "Biru muda terang" },
    { warna: "LIME", hint: "Hijau jeruk nipis" }, { warna: "OLIVE", hint: "Hijau zaitun" },
    { warna: "SALMON", hint: "Pink keoranyean, nama ikan" }, { warna: "PEACH", hint: "Warna buah persik" },
    { warna: "LAVENDER", hint: "Ungu muda, nama bunga" }, { warna: "MINT", hint: "Hijau daun mint" },
    { warna: "KORAL", hint: "Orange kemerahan, nama terumbu" }, { warna: "TEAL", hint: "Biru hijau gelap" },
    { warna: "BEIGE", hint: "Coklat muda pucat" }, { warna: "KHAKI", hint: "Warna seragam pramuka" },
    { warna: "INDIGO", hint: "Biru keunguan gelap" }, { warna: "VIOLET", hint: "Ungu kebiruan" },
    { warna: "AMBER", hint: "Kuning kecoklatan, kayak getah" }, { warna: "RUBY", hint: "Merah batu mulia" },
    { warna: "SAFIR", hint: "Biru batu mulia" }, { warna: "ZAMRUD", hint: "Hijau batu mulia" },
    { warna: "TURKUS", hint: "Biru pirus" }, { warna: "MUSTARD", hint: "Kuning sawi" },
    { warna: "BURGUNDY", hint: "Merah anggur" }, { warna: "CHERRY", hint: "Merah ceri" },
    { warna: "LEMON", hint: "Kuning lemon" }, { warna: "APEL", hint: "Hijau apel / merah apel" },
    { warna: "LANGIT", hint: "Biru langit cerah" }, { warna: "LAUT", hint: "Biru laut dalam" },
    { warna: "PASIR", hint: "Coklat pasir pantai" }, { warna: "BATU", hint: "Abu-abu batu" },
    { warna: "KAYU", hint: "Coklat kayu" }, { warna: "DAUN", hint: "Hijau daun" },
    { warna: "API", hint: "Orange api" }, { warna: "SALJU", hint: "Putih salju" },
];

// ===== 50 FAMILY 100 =====
const FAMILY100 = [
    { soal: "Buah yang sering dimakan monyet?", jawaban: ["PISANG", "APEL", "MANGGA", "JERUK", "ANGGUR"] },
    { soal: "Benda yang ada di kamar tidur?", jawaban: ["KASUR", "BANTAL", "SELIMUT", "LEMARI", "KACA"] },
    { soal: "Hewan peliharaan?", jawaban: ["KUCING", "ANJING", "IKAN", "BURUNG", "HAMSTER"] },
    { soal: "Makanan yang pedas?", jawaban: ["SAMBAL", "SEBLAK", "MIE", "BASO", "CABE"] },
    { soal: "Yang dilakukan pas hujan?", jawaban: ["TIDUR", "MAIN HP", "NGOPI", "NONTON", "MAKAN"] },
    { soal: "Alat untuk masak?", jawaban: ["KOMPOR", "PANCI", "WAJAN", "SENDOK", "PISAU"] },
    { soal: "Tempat liburan?", jawaban: ["PANTAI", "GUNUNG", "MALL", "BALI", "TAMAN"] },
    { soal: "Warna bendera Indonesia?", jawaban: ["MERAH", "PUTIH"] },
    { soal: "Buah yang warna merah?", jawaban: ["APEL", "STRAWBERRY", "SEMANGKA", "CERI", "TOMAT"] },
    { soal: "Sayur yang hijau?", jawaban: ["BAYAM", "KANGKUNG", "SAWI", "BROKOLI", "TIMUN"] },
    { soal: "Minuman yang panas?", jawaban: ["KOPI", "TEH", "SUSU", "JAHE", "COKLAT"] },
    { soal: "Minuman yang dingin?", jawaban: ["ES TEH", "JUS", "SODA", "ES KOPI", "BOBA"] },
    { soal: "Makanan manis?", jawaban: ["COKLAT", "PERMEN", "KUE", "ES KRIM", "DONAT"] },
    { soal: "Makanan asin?", jawaban: ["KERIPIK", "GORONGAN", "KACANG", "IKAN ASIN", "TELUR ASIN"] },
    { soal: "Hewan yang berkaki 4?", jawaban: ["KUCING", "ANJING", "SAPI", "KUDA", "KAMBING"] },
    { soal: "Hewan yang bisa terbang?", jawaban: ["BURUNG", "KELELAWAR", "KUPU KUPU", "LEBAH", "CAPUNG"] },
    { soal: "Hewan yang hidup di air?", jawaban: ["IKAN", "CUMI", "UDANG", "HIU", "PAUS"] },
    { soal: "Kendaraan di jalan?", jawaban: ["MOTOR", "MOBIL", "BUS", "TRUK", "SEPEDA"] },
    { soal: "Benda di dapur?", jawaban: ["KOMPOR", "KULKAS", "PISAU", "PIRING", "GELAS"] },
    { soal: "Benda di sekolah?", jawaban: ["MEJA", "KURSI", "PAPAN TULIS", "BUKU", "PENSIL"] },
    { soal: "Pelajaran di sekolah?", jawaban: ["MATEMATIKA", "BAHASA", "IPA", "IPS", "OLAHRAGA"] },
    { soal: "Olahraga yang pake bola?", jawaban: ["SEPAK BOLA", "BASKET", "VOLI", "TENIS", "GOLF"] },
    { soal: "Olahraga di air?", jawaban: ["RENANG", "SELANCAR", "DAYUNG", "LONCAT INDAH", "POLO AIR"] },
    { soal: "Benda yang dibawa ke sekolah?", jawaban: ["TAS", "BUKU", "PENSIL", "BEKAL", "BOTOL"] },
    { soal: "Yang ada di mall?", jawaban: ["TOKO", "BIOSKOP", "FOOD COURT", "ESKALATOR", "PARKIR"] },
    { soal: "Yang ada di pantai?", jawaban: ["PASIR", "OMBAK", "KERANG", "KELAPA", "PAYUNG"] },
    { soal: "Yang bikin ngantuk?", jawaban: ["BEGADANG", "LELAH", "BOSAN", "KENYANG", "HUJAN"] },
    { soal: "Yang dilakukan pagi hari?", jawaban: ["MANDI", "SARAPAN", "OLAH RAGA", "SEKOLAH", "KERJA"] },
    { soal: "Yang dilakukan malam hari?", jawaban: ["TIDUR", "NONTON", "MAIN HP", "BELAJAR", "NGOBROL"] },
    { soal: "Alasan telat sekolah?", jawaban: ["BANGUN SIANG", "MACET", "HUJAN", "SAKIT", "KETIDURAN"] },
    { soal: "Makanan khas Indonesia?", jawaban: ["RENDANG", "NASI GORENG", "SATE", "GADO GADO", "SOTO"] },
    { soal: "Buah tropis?", jawaban: ["MANGGA", "DURIAN", "RAMBUTAN", "PISANG", "KELAPA"] },
    { soal: "Hobi anak muda?", jawaban: ["MAIN GAME", "NONTON", "MUSIK", "FOTO", "OLAHRAGA"] },
    { soal: "Aplikasi sosmed?", jawaban: ["WHATSAPP", "INSTAGRAM", "TIKTOK", "YOUTUBE", "TELEGRAM"] },
    { soal: "Yang ada di HP?", jawaban: ["KAMERA", "GALERI", "CHAT", "GAME", "MUSIK"] },
    { soal: "Profesi di rumah sakit?", jawaban: ["DOKTER", "PERAWAT", "APOTEKER", "BIDAN", "ADMIN"] },
    { soal: "Warna pelangi?", jawaban: ["MERAH", "JINGGA", "KUNING", "HIJAU", "BIRU", "UNGU"] },
    { soal: "Hari dalam seminggu?", jawaban: ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT"] },
    { soal: "Bulan dalam setahun?", jawaban: ["JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI"] },
    { soal: "Negara di Asia?", jawaban: ["INDONESIA", "JEPANG", "KOREA", "CHINA", "THAILAND"] },
    { soal: "Ibukota negara?", jawaban: ["JAKARTA", "TOKYO", "SEOUL", "BANGKOK", "SINGAPURA"] },
    { soal: "Benda yang terbuat dari kayu?", jawaban: ["MEJA", "KURSI", "PINTU", "LEMARI", "JENDELA"] },
    { soal: "Benda yang terbuat dari plastik?", jawaban: ["BOTOL", "EMBER", "KURSI", "MAINAN", "GELAS"] },
    { soal: "Yang ada di dalam tas?", jawaban: ["DOMPET", "HP", "KUNCI", "BUKU", "MINUM"] },
    { soal: "Yang ada di dompet?", jawaban: ["UANG", "KTP", "KARTU", "FOTO", "STRUK"] },
    { soal: "Yang dilakukan saat ulang tahun?", jawaban: ["TIUP LILIN", "POTONG KUE", "NYANYI", "KASIH KADO", "FOTO"] },
    { soal: "Yang ada di pesta?", jawaban: ["BALON", "KUE", "MUSIK", "TAMU", "KADO"] },
    { soal: "Yang ada di bioskop?", jawaban: ["LAYAR", "KURSI", "POPCORN", "FILM", "TIKET"] },
    { soal: "Yang ada di kebun binatang?", jawaban: ["GAJAH", "SINGA", "HARIMAU", "MONYET", "JERAPAH"] },
    { soal: "Yang ada di taman?", jawaban: ["POHON", "BUNGA", "AYUNAN", "RUMPUT", "BANGKU"] },
];

// ===== 50 TEBAK LAGU =====
const LAGU = [
    { judul: "LASKAR PELANGI", hint: "Nidji" }, { judul: "KUPU KUPU", hint: "Tiara Andini" },
    { judul: "TAK SEGAMPANG ITU", hint: "Anggi Marito" }, { judul: "SIAL", hint: "Mahalini" },
    { judul: "BERMUARA", hint: "Adera" }, { judul: "HATI HATI DI JALAN", hint: "Tulus" },
    { judul: "MONOKROM", hint: "Tulus" }, { judul: "INTERAKSI", hint: "Tulus" },
    { judul: "CINTA", hint: "Vina Panduwinata" }, { judul: "KEMESRAAN", hint: "Iwan Fals" },
    { judul: "BENTO", hint: "Iwan Fals" }, { judul: "YANG TERDALAM", hint: "Peterpan" },
    { judul: "MUNGKIN NANTI", hint: "Peterpan" }, { judul: "ADA APA DENGANMU", hint: "Peterpan" },
    { judul: "SEPARUH AKU", hint: "Noah" }, { judul: "MENUNGGU", hint: "Noah" },
    { judul: "DIA", hint: "Anji" }, { judul: "BIDADARI", hint: "Anji" },
    { judul: "RESAH", hint: "Payung Teduh" }, { judul: "AKAD", hint: "Payung Teduh" },
    { judul: "MENEMUKANMU", hint: "Seventeen" }, { judul: "KEMARIN", hint: "Seventeen" },
    { judul: "JANJI SUCI", hint: "Yovie & Nuno" }, { judul: "MENJAGA HATI", hint: "Yovie & Nuno" },
    { judul: "PERGI", hint: "Cakra Khan" }, { judul: "HARUS TERPISAH", hint: "Cakra Khan" },
    { judul: "CINTA DAN BENCI", hint: "Geisha" }, { judul: "LUMPUH", hint: "Geisha" },
    { judul: "KAU ADALAH", hint: "Isyana Sarasvati" }, { judul: "TETAP DALAM JIWA", hint: "Isyana" },
    { judul: "KALA CINTA MENGGODA", hint: "Chrisye" }, { judul: "DAMAI BERSAMAMU", hint: "Chrisye" },
    { judul: "BUNGA TERAKHIR", hint: "Bebi Romeo" }, { judul: "BIMBANG", hint: "Melly Goeslaw" },
    { judul: "GANTUNG", hint: "Melly Goeslaw" }, { judul: "DENTING", hint: "Melly Goeslaw" },
    { judul: "MERINDUNG", hint: "Andmesh" }, { judul: "CINTA LUAR BIASA", hint: "Andmesh" },
    { judul: "HANYA RINDU", hint: "Andmesh" }, { judul: "SELAMAT TINGGAL", hint: "Andmesh" },
    { judul: "PAMIT", hint: "Tulus" }, { judul: "RUANG SENDIRI", hint: "Tulus" },
    { judul: "SATU HARI", hint: "Tulus" }, { judul: "KISAH SEBELAH MATA", hint: "Tulus" },
    { judul: "AKU YANG MALANG", hint: "Superman Is Dead" }, { judul: "KUTA ROCK CITY", hint: "Superman Is Dead" },
    { judul: "LUKA", hint: "For Revenge" }, { judul: "SERANA", hint: "For Revenge" },
    { judul: "AKU BUKAN JODOHNYA", hint: "Tri Suaka" }, { judul: "AKU IKHLAS", hint: "Aftershine" },
];

// ===== 50 TEBAK BENDERA =====
const BENDERA = [
    { negara: "INDONESIA", hint: "Merah putih, tetangga Malaysia" }, { negara: "MALAYSIA", hint: "Jalur gemilang" },
    { negara: "SINGAPURA", hint: "Merah putih + bulan + 5 bintang" }, { negara: "THAILAND", hint: "Merah putih biru, 5 garis" },
    { negara: "VIETNAM", hint: "Merah + bintang kuning" }, { negara: "FILIPINA", hint: "Biru merah putih + matahari" },
    { negara: "JEPANG", hint: "Putih + lingkaran merah" }, { negara: "KOREA SELATAN", hint: "Putih + taegeuk" },
    { negara: "CHINA", hint: "Merah + 5 bintang kuning" }, { negara: "INDIA", hint: "Saffron putih hijau + roda" },
    { negara: "PAKISTAN", hint: "Hijau putih + bulan sabit" }, { negara: "BANGLADESH", hint: "Hijau + lingkaran merah" },
    { negara: "SRI LANKA", hint: "Ada singa megang pedang" }, { negara: "NEPAL", hint: "Satu-satunya bendera gak kotak" },
    { negara: "MYANMAR", hint: "Kuning hijau merah + bintang" }, { negara: "KAMBOJA", hint: "Ada gambar Angkor Wat" },
    { negara: "LAOS", hint: "Merah biru merah + lingkaran putih" }, { negara: "BRUNEI", hint: "Kuning hitam putih" },
    { negara: "TIMOR LESTE", hint: "Merah kuning hitam + bintang" }, { negara: "AUSTRALIA", hint: "Ada Union Jack" },
    { negara: "SELANDIA BARU", hint: "Mirip Australia, bintang merah" }, { negara: "AMERIKA", hint: "Merah putih + 50 bintang" },
    { negara: "KANADA", hint: "Merah putih + daun maple" }, { negara: "MEKSIKO", hint: "Hijau putih merah + elang" },
    { negara: "BRAZIL", hint: "Hijau kuning biru + bintang" }, { negara: "ARGENTINA", hint: "Biru putih + matahari" },
    { negara: "CHILE", hint: "Merah putih biru + bintang" }, { negara: "PERU", hint: "Merah putih merah vertikal" },
    { negara: "KOLOMBIA", hint: "Kuning biru merah" }, { negara: "VENEZUELA", hint: "Mirip Kolombia + bintang" },
    { negara: "INGGRIS", hint: "Union Jack" }, { negara: "PRANCIS", hint: "Biru putih merah vertikal" },
    { negara: "JERMAN", hint: "Hitam merah emas" }, { negara: "ITALIA", hint: "Hijau putih merah vertikal" },
    { negara: "SPANYOL", hint: "Merah kuning merah" }, { negara: "PORTUGAL", hint: "Hijau merah + bola kuning" },
    { negara: "BELANDA", hint: "Merah putih biru" }, { negara: "BELGIA", hint: "Hitam kuning merah vertikal" },
    { negara: "SWISS", hint: "Merah + salib putih, kotak" }, { negara: "AUSTRIA", hint: "Merah putih merah" },
    { negara: "SWEDIA", hint: "Biru + salib kuning" }, { negara: "NORWEGIA", hint: "Merah putih biru + salib" },
    { negara: "DENMARK", hint: "Merah + salib putih" }, { negara: "FINLANDIA", hint: "Putih + salib biru" },
    { negara: "YUNANI", hint: "Biru putih + salib" }, { negara: "TURKI", hint: "Merah + bulan sabit putih" },
    { negara: "RUSIA", hint: "Putih biru merah" }, { negara: "UKRAINA", hint: "Biru kuning" },
    { negara: "POLANDIA", hint: "Putih merah" }, { negara: "MESIR", hint: "Merah putih hitam + elang" },
];

// ===== 50 TEBAK HEWAN =====
const HEWAN = [
    { hewan: "GAJAH", hint: "Belalai panjang" }, { hewan: "SINGA", hint: "Raja hutan" },
    { hewan: "HARIMAU", hint: "Loreng orange" }, { hewan: "JERAPAH", hint: "Leher paling panjang" },
    { hewan: "ZEBRA", hint: "Hitam putih belang" }, { hewan: "KANGURU", hint: "Lompat, ada kantong" },
    { hewan: "PANDA", hint: "Hitam putih, makan bambu" }, { hewan: "KOALA", hint: "Tidur di pohon eucalyptus" },
    { hewan: "PENGUIN", hint: "Bisa berenang, gak bisa terbang" }, { hewan: "BURUNG HANTU", hint: "Mata besar, malam hari" },
    { hewan: "KELELAWAR", hint: "Tidur kebalik" }, { hewan: "ULAR", hint: "Melata, gak ada kaki" },
    { hewan: "BUAYA", hint: "Rahang kuat, di sungai" }, { hewan: "KURA KURA", hint: "Jalan lambat, ada cangkang" },
    { hewan: "KATAK", hint: "Lompat" }, { hewan: "KUPU KUPU", hint: "Dari ulat jadi cantik" },
    { hewan: "LEBAH", hint: "Bikin madu" }, { hewan: "SEMUT", hint: "Kecil, kerja keras" },
    { hewan: "LABA LABA", hint: "Bikin jaring, kaki 8" }, { hewan: "KELINCI", hint: "Telinga panjang, suka wortel" },
    { hewan: "HAMSTER", hint: "Pipi tembem" }, { hewan: "TUPAI", hint: "Ekor besar, suka kacang" },
    { hewan: "MONYET", hint: "Suka pisang" }, { hewan: "GORILA", hint: "Kera besar" },
    { hewan: "ORANGUTAN", hint: "Kera merah dari Kalimantan" }, { hewan: "KUDA", hint: "Lari kenceng" },
    { hewan: "SAPI", hint: "Menghasilkan susu" }, { hewan: "KAMBING", hint: "Jenggotan, mbeee" },
    { hewan: "DOMBA", hint: "Bulunya tebel buat wol" }, { hewan: "BABI", hint: "Suka lumpur, oink" },
    { hewan: "AYAM", hint: "Bertelur, kokok pagi" }, { hewan: "BEBEK", hint: "Kwek kwek" },
    { hewan: "ANGSA", hint: "Leher panjang, putih" }, { hewan: "MERPATI", hint: "Simbol perdamaian" },
    { hewan: "ELANG", hint: "Burung pemangsa" }, { hewan: "RAJAWALI", hint: "Garuda" },
    { hewan: "PAUS", hint: "Mamalia laut terbesar" }, { hewan: "HIU", hint: "Gigi tajam" },
    { hewan: "LUMBA LUMBA", hint: "Pinter, suka loncat" }, { hewan: "GURITA", hint: "Kaki 8" },
    { hewan: "CUMI", hint: "Bisa nyemprot tinta" }, { hewan: "KEPITING", hint: "Jalan miring, capit besar" },
    { hewan: "UDANG", hint: "Kecil, bengkok" }, { hewan: "SIPUT", hint: "Jalan pelan, bawa rumah" },
    { hewan: "CACING", hint: "Di tanah" }, { hewan: "KALAJENGKING", hint: "Ekor beracun" },
    { hewan: "LIPAN", hint: "Kaki banyak banget" }, { hewan: "KUMBANG", hint: "Kumbang tanduk" },
    { hewan: "KUNANG KUNANG", hint: "Pantiknya nyala malam" }, { hewan: "KURA KURA", hint: "Jalan lambat" },
];

function genMath(diff) {
    let a, b, op, answer, soal;
    if (diff === "e" || diff === "easy") {
        a = Math.floor(Math.random() * 20) + 1; b = Math.floor(Math.random() * 20) + 1;
        op = random(["+", "-"]); answer = op === "+" ? a + b : a - b;
    } else if (diff === "n" || diff === "normal") {
        a = Math.floor(Math.random() * 50) + 10; b = Math.floor(Math.random() * 12) + 2;
        op = random(["+", "-", "x"]); answer = op === "+" ? a + b : op === "-" ? a - b : a * b;
    } else if (diff === "h" || diff === "hard") {
        a = Math.floor(Math.random() * 100) + 20; b = Math.floor(Math.random() * 20) + 2;
        op = random(["x", ":", "+", "-"]);
        if (op === ":") { answer = Math.floor(Math.random() * 20) + 2; a = answer * b; }
        else answer = op === "x" ? a * b : op === "+" ? a + b : a - b;
    } else {
        a = Math.floor(Math.random() * 200) + 50; b = Math.floor(Math.random() * 30) + 5; const c = Math.floor(Math.random() * 10) + 2;
        op = random(["x+", "x-", "+x"]);
        if (op === "x+") { answer = a * b + c; soal = `${a} x ${b} + ${c}`; }
        else if (op === "x-") { answer = a * b - c; soal = `${a} x ${b} - ${c}`; }
        else { answer = a + b * c; soal = `${a} + ${b} x ${c}`; }
        return { soal, answer };
    }
    soal = `${a} ${op} ${b}`; return { soal, answer };
}

// FIX: return true/false, jangan langsung send di sini biar gak double kirim
function startGame(sock, from, sender, m, type, data) {
    const key = getKey(from, sender);
    if (activeGames.has(key)) return false;
    const timeout = setTimeout(async () => {
        const g = activeGames.get(key); if (!g) return;
        activeGames.delete(key);
        await sock.sendMessage(from, { text: `⏰ Waktu habis!\nJawabannya: *${g.answerDisplay || g.answer}*\nKetik .${g.type} lagi buat main lagi.` }, { quoted: m }).catch(() => {});
    }, 60000);
    activeGames.set(key, { ...data, type, timeout });
    return true;
}

export async function handleGameCommands(sock, from, command, args, text, msg, m, user, senderNumber, updateUserData) {
    const key = getKey(from, senderNumber);
    if (["nyerah", "skip", "giveup"].includes(command)) {
        const g = activeGames.get(key);
        if (!g) return sock.sendMessage(from, { text: "Gak ada game yang jalan." }, { quoted: m });
        clearTimeout(g.timeout); activeGames.delete(key);
        return sock.sendMessage(from, { text: `Yah nyerah 😿\nJawabannya: *${g.answerDisplay || g.answer}*` }, { quoted: m });
    }
    // FIX: cek game jalan di awal semua command, biar gak numpuk
    if (activeGames.has(key) && ["math", "tebakkata", "tebakwarna", "family100", "tebaklagu", "tebakbendera", "tebakhewan"].includes(command)) {
        return sock.sendMessage(from, { text: `Masih ada game jalan! Jawab dulu atau *.nyerah*` }, { quoted: m });
    }

    if (command === "math") {
        let diff = (args[0] || "").toLowerCase();
        if (!["e", "easy", "n", "normal", "h", "hard", "th", "tryhard"].includes(diff)) diff = random(["e", "n", "h", "th"]);
        const k = diff.startsWith("e") ? "e" : diff.startsWith("n") ? "n" : diff.startsWith("th") ? "th" : "h";
        const label = k === "e" ? "EASY" : k === "n" ? "NORMAL" : k === "th" ? "TRY HARD" : "HARD";
        const rw = REWARD[`math_${k}`];
        const { soal, answer } = genMath(diff);
        startGame(sock, from, senderNumber, m, "math", { answer: String(answer), answerDisplay: String(answer), soal, reward: rw });
        return sock.sendMessage(from, { text: `🧮 *MATH - ${label}*\n\nSoal: *${soal} = ?*\n\nHadiah: *${formatRp(rw.money)}* | +${rw.exp} EXP\nKetik jawabannya aja!\nWaktu: 60 detik | Nyerah: *.nyerah*` }, { quoted: m });
    }
    if (["tebakkata", "tebakata"].includes(command)) {
        const item = random(KATA); const rw = REWARD.tebakkata;
        startGame(sock, from, senderNumber, m, "tebakkata", { answer: item.kata, answerDisplay: item.kata, reward: rw });
        return sock.sendMessage(from, { text: `🔤 *TEBAK KATA*\n\nKata: *${item.clue}*\nHint: ${item.hint}\n\nHadiah: *${formatRp(rw.money)}* | +${rw.exp} EXP\nKetik jawabannya aja!\nWaktu: 60 detik` }, { quoted: m });
    }
    if (["tebakwarna", "warna"].includes(command)) {
        const item = random(WARNA); const rw = REWARD.tebakwarna;
        startGame(sock, from, senderNumber, m, "tebakwarna", { answer: item.warna, answerDisplay: item.warna, reward: rw });
        return sock.sendMessage(from, { text: `🎨 *TEBAK WARNA*\n\nWarna: *${makeClue(item.warna)}*\nHint: ${item.hint}\n\nHadiah: *${formatRp(rw.money)}* | +${rw.exp} EXP\nKetik jawabannya aja!` }, { quoted: m });
    }
    if (["family100", "family", "f100"].includes(command)) {
        const item = random(FAMILY100);
        startGame(sock, from, senderNumber, m, "family100", { answer: item.jawaban, answerDisplay: item.jawaban.join(", "), soal: item.soal, terjawab: [], sisa: [...item.jawaban] });
        return sock.sendMessage(from, { text: `👨‍👩‍👧 *FAMILY 100*\n\nSoal: *${item.soal}*\n\nAda *${item.jawaban.length} jawaban*!\nPer jawaban: *${formatRp(REWARD.family100_per.money)}* | +${REWARD.family100_per.exp} EXP\nTamat semua: *${formatRp(REWARD.family100_win.money)}* | +${REWARD.family100_win.exp} EXP\nKetik satu-satu!\nWaktu: 60 detik` }, { quoted: m });
    }
    if (["tebaklagu", "lagu"].includes(command)) {
        const item = random(LAGU); const rw = REWARD.tebaklagu;
        startGame(sock, from, senderNumber, m, "tebaklagu", { answer: item.judul, answerDisplay: item.judul, reward: rw });
        return sock.sendMessage(from, { text: `🎵 *TEBAK LAGU*\n\nPenyanyi: ${item.hint}\nClue: *${makeClue(item.judul)}*\n\nHadiah: *${formatRp(rw.money)}* | +${rw.exp} EXP\nKetik judul lagunya!` }, { quoted: m });
    }
    if (["tebakbendera", "bendera"].includes(command)) {
        const item = random(BENDERA); const rw = REWARD.tebakbendera;
        startGame(sock, from, senderNumber, m, "tebakbendera", { answer: item.negara, answerDisplay: item.negara, reward: rw });
        return sock.sendMessage(from, { text: `🏳️ *TEBAK BENDERA*\n\nNegara: *${makeClue(item.negara)}*\nHint: ${item.hint}\n\nHadiah: *${formatRp(rw.money)}* | +${rw.exp} EXP\nKetik nama negaranya!` }, { quoted: m });
    }
    if (["tebakhewan", "hewan"].includes(command)) {
        const item = random(HEWAN); const rw = REWARD.tebakhewan;
        startGame(sock, from, senderNumber, m, "tebakhewan", { answer: item.hewan, answerDisplay: item.hewan, reward: rw });
        return sock.sendMessage(from, { text: `🐾 *TEBAK HEWAN*\n\nHewan: *${makeClue(item.hewan)}*\nHint: ${item.hint}\n\nHadiah: *${formatRp(rw.money)}* | +${rw.exp} EXP\nKetik nama hewannya!` }, { quoted: m });
    }
}

export async function handleGameAnswer(sock, from, senderNumber, text, m, user, updateUserData) {
    const key = getKey(from, senderNumber);
    const g = activeGames.get(key);
    if (!g) return false;
    const jawab = text.trim().toUpperCase();
    if (!jawab || jawab.startsWith(".")) return false;

    const giveReward = (rw) => {
        if (!user || !updateUserData || !rw) return;
        updateUserData(senderNumber, { money: (user.money || 0) + rw.money, exp: (user.exp || 0) + rw.exp });
    };

    if (g.type === "family100") {
        const idx = g.sisa.findIndex(j => j.toUpperCase() === jawab);
        if (idx === -1) { await sock.sendMessage(from, { text: `❌ *${text}* salah / udah ditebak!\nSisa: *${g.sisa.length}* lagi.` }, { quoted: m }); return true; }
        const benar = g.sisa.splice(idx, 1)[0]; g.terjawab.push(benar);
        if (g.sisa.length === 0) {
            clearTimeout(g.timeout); activeGames.delete(key);
            giveReward(REWARD.family100_win);
            await sock.sendMessage(from, { text: `🎉 *FAMILY 100 TAMAT!*\nJawaban: *${g.terjawab.join(", ")}*\nBonus tamat: *${formatRp(REWARD.family100_win.money)}* | +${REWARD.family100_win.exp} EXP` }, { quoted: m });
        } else {
            giveReward(REWARD.family100_per);
            await sock.sendMessage(from, { text: `✅ Benar! *${benar}* | +${formatRp(REWARD.family100_per.money)}\nTerjawab: *${g.terjawab.join(", ")}*\nSisa: *${g.sisa.length}* lagi, gas!` }, { quoted: m });
        }
        return true;
    }

    if (jawab === String(g.answer).toUpperCase()) {
        clearTimeout(g.timeout); activeGames.delete(key);
        const rw = g.reward || { money: 1000, exp: 10 };
        giveReward(rw);
        await sock.sendMessage(from, { text: `✅ *BENAR!*\nJawabannya *${g.answerDisplay}*\nHadiah: *${formatRp(rw.money)}* | +${rw.exp} EXP\nMain lagi? *.math* / *.tebakkata*` }, { quoted: m });
        return true;
    } else {
        await sock.sendMessage(from, { text: `❌ Salah! Coba lagi.` }, { quoted: m });
        return true;
    }
}