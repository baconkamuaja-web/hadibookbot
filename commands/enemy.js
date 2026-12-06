// commands/enemy.js
import { MAT } from "./weapon.js";

export const ENEMIES = {
    skeleton:     { name: "Skeleton",      emoji: "💀", hp: [40, 68],   atk: 7,   def: 2,  spd: 3,  exp: [400, 670],    gold: [1400000, 2000000],  drops: [[MAT.TULANG, 0.5, 1, 2], [MAT.BESI, 0.2, 1, 1]] },
    zombie:       { name: "Zombie",        emoji: "🧟", hp: [55, 100],  atk: 8,   def: 1,  spd: 0,  exp: [450, 700],    gold: [1600000, 2800000],  drops: [[MAT.KAIN, 0.45, 1, 2], [MAT.TULANG, 0.2, 1, 1]] },
    giant_rat:    { name: "Giant Rat",     emoji: "🐀", hp: [28, 44],   atk: 6,   def: 0,  spd: 12, exp: [350, 550],    gold: [1000000, 2000000],  drops: [[MAT.KAIN, 0.3, 1, 1]] },
    skeleton_king:{ name: "Skeleton King", emoji: "👑", hp: [260, 358], atk: 15,  def: 5,  spd: 4,  exp: [4000, 6000],  gold: [16000000, 26000000], drops: [[MAT.RAJA_TULANG, 1, 1, 1], [MAT.BESI, 0.8, 2, 4], [MAT.TULANG, 0.8, 3, 5]] },
    cave_spider:  { name: "Cave Spider",   emoji: "🕷️", hp: [110, 210], atk: 16,  def: 5,  spd: 10, exp: [1000, 1600],  gold: [3000000, 5000000],  drops: [[MAT.BENANG, 0.5, 1, 2], [MAT.TARING, 0.25, 1, 1]] },
    bat:          { name: "Giant Bat",     emoji: "🦇", hp: 80,         atk: 14,  def: 2,  spd: 18, exp: [900, 1400],   gold: [2800000, 4500000],  drops: [[MAT.SAYAP, 0.45, 1, 2]] },
    scorpion:     { name: "Venom Scorpion",emoji: "🦂", hp: 140,        atk: 19,  def: 9,  spd: 6,  exp: [1100, 1800],  gold: [3200000, 5500000],  drops: [[MAT.TARING, 0.45, 1, 2], [MAT.BENANG, 0.2, 1, 1]] },
    spider_queen: { name: "Spider Queen",  emoji: "🕸️", hp: 750,        atk: 30,  def: 12, spd: 12, exp: [10000, 15000], gold: [40000000, 60000000], drops: [[MAT.RATU_LABA, 1, 1, 1], [MAT.TARING, 0.9, 3, 5], [MAT.BENANG, 0.9, 4, 7]] },
    goblin:       { name: "Swamp Goblin",  emoji: "👺", hp: 210,        atk: 30,  def: 10, spd: 9,  exp: [2500, 4000],  gold: [8000000, 12000000],  drops: [[MAT.LUMUT, 0.5, 1, 2], [MAT.KULIT, 0.25, 1, 1]] },
    poison_frog:  { name: "Poison Frog",   emoji: "🐸", hp: 170,        atk: 28,  def: 6,  spd: 14, exp: [2200, 3600],  gold: [7000000, 11000000],  drops: [[MAT.KULIT, 0.5, 1, 2]] },
    bog_wraith:   { name: "Bog Wraith",    emoji: "👻", hp: 260,        atk: 36,  def: 14, spd: 8,  exp: [2800, 4300],  gold: [9000000, 14000000],  drops: [[MAT.INTI_RAWA, 0.2, 1, 1], [MAT.LUMUT, 0.4, 1, 2]] },
    swamp_hydra:  { name: "Swamp Hydra",   emoji: "🐉", hp: 1800,       atk: 52,  def: 22, spd: 10, exp: [25000, 38000], gold: [100000000, 150000000], drops: [[MAT.HYDRA, 1, 1, 1], [MAT.INTI_RAWA, 1, 2, 3], [MAT.LUMUT, 0.9, 5, 8]] },
    fire_imp:     { name: "Fire Imp",      emoji: "😈", hp: 420,        atk: 52,  def: 16, spd: 16, exp: [6000, 9000],   gold: [20000000, 30000000],  drops: [[MAT.BARA, 0.5, 1, 2], [MAT.TANDUK, 0.25, 1, 1]] },
    magma_golem:  { name: "Magma Golem",   emoji: "🪨", hp: 760,        atk: 60,  def: 30, spd: 2,  exp: [7000, 10000],  gold: [25000000, 35000000],  drops: [[MAT.MAGMA, 0.5, 1, 2]] },
    hellhound:    { name: "Hellhound",     emoji: "🐕", hp: 480,        atk: 66,  def: 14, spd: 24, exp: [6500, 9500],   gold: [22000000, 32000000],  drops: [[MAT.BARA, 0.4, 1, 2], [MAT.MAGMA, 0.25, 1, 1]] },
    flame_warden: { name: "Flame Warden",  emoji: "🔥", hp: 4200,       atk: 96,  def: 34, spd: 14, exp: [60000, 90000],  gold: [250000000, 350000000], drops: [[MAT.WARDEN, 1, 1, 1], [MAT.MAGMA, 0.9, 4, 7], [MAT.BARA, 0.9, 5, 8]] },
    ice_wolf:     { name: "Ice Wolf",      emoji: "🐺", hp: 800,        atk: 82,  def: 24, spd: 26, exp: [15000, 22000],  gold: [50000000, 70000000],  drops: [[MAT.BULU, 0.5, 1, 2], [MAT.KRISTAL, 0.25, 1, 1]] },
    frost_knight: { name: "Frost Knight",  emoji: "🛡️", hp: 1200,       atk: 92,  def: 40, spd: 10, exp: [17000, 25000],  gold: [55000000, 80000000],  drops: [[MAT.KRISTAL, 0.5, 1, 2]] },
    snow_witch:   { name: "Snow Witch",    emoji: "🧙", hp: 700,        atk: 105, def: 18, spd: 20, exp: [16000, 24000],  gold: [52000000, 75000000],  drops: [[MAT.KRISTAL, 0.35, 1, 2], [MAT.SISIK, 0.15, 1, 1]] },
    frost_dragon: { name: "Frost Dragon",  emoji: "🐲", hp: 5200,       atk: 130, def: 44, spd: 18, exp: [150000, 220000], gold: [600000000, 900000000], drops: [[MAT.NAGA, 1, 1, 1], [MAT.SISIK, 0.9, 3, 5], [MAT.KRISTAL, 0.9, 6, 9]] },
    void_emperor: { name: "Void Emperor",  emoji: "👁️", hp: 6800,       atk: 165, def: 55, spd: 22, exp: [280000, 400000], gold: [900000000, 1300000000], drops: [[MAT.NAGA, 1, 1, 1], [MAT.SISIK, 0.9, 4, 6], [MAT.KRISTAL, 0.9, 7, 10]] },
};

export const DUNGEONS = [
    { id: 1,  name: "The Forgotten Path",  recLv: 1,  entry: 100,  clearGold: 4000000,    pool: [["skeleton", 5], ["zombie", 3], ["giant_rat", 2]],  boss: "skeleton_king", desc: "Lorong tua penuh sisa prajurit yang tak mau mati." },
    { id: 2,  name: "Webbed Cavern",       recLv: 5,  entry: 150,  clearGold: 12000000,   pool: [["cave_spider", 5], ["bat", 3], ["scorpion", 2]], boss: "spider_queen",  desc: "Gua gelap yang dipenuhi jaring raksasa." },
    { id: 3,  name: "Rotten Swamp",        recLv: 10, entry: 239,  clearGold: 35000000,   pool: [["goblin", 5], ["poison_frog", 3], ["bog_wraith", 2]], boss: "swamp_hydra", desc: "Rawa busuk, udaranya aja udah beracun." },
    { id: 4,  name: "Ember Ruins",         recLv: 16, entry: 360,  clearGold: 90000000,   pool: [["fire_imp", 5], ["hellhound", 3], ["magma_golem", 2]], boss: "flame_warden", desc: "Reruntuhan kuno yang masih membara." },
    { id: 5,  name: "Frozen Citadel",      recLv: 22, entry: 432,  clearGold: 200000000,  pool: [["ice_wolf", 5], ["frost_knight", 3], ["snow_witch", 2]], boss: "frost_dragon", desc: "Benteng es abadi, rumah sang naga beku." },
    { id: 6,  name: "Crimson Hollow",      recLv: 28, entry: 540,  clearGold: 350000000,  pool: [["hellhound", 4], ["fire_imp", 3], ["magma_golem", 3]], boss: "flame_warden", desc: "Lembah merah yang membara tanpa henti." },
    { id: 7,  name: "Whispering Grave",    recLv: 34, entry: 654,  clearGold: 550000000,  pool: [["bog_wraith", 4], ["skeleton", 3], ["zombie", 3]], boss: "skeleton_king", desc: "Kuburan yang bisikannya bikin merinding." },
    { id: 8,  name: "Venom Pits",          recLv: 40, entry: 7037,  clearGold: 800000000,  pool: [["scorpion", 4], ["cave_spider", 3], ["poison_frog", 3]], boss: "spider_queen", desc: "Lubang beracun, satu gigitan bisa tamat." },
    { id: 9,  name: "Iron Wasteland",      recLv: 46, entry: 8025,  clearGold: 1200000000, pool: [["magma_golem", 4], ["frost_knight", 3], ["goblin", 3]], boss: "flame_warden", desc: "Gurun besi penuh golem yang tak kenal lelah." },
    { id: 10, name: "Abyssal Rift",        recLv: 52, entry: 9245,  clearGold: 1800000000, pool: [["bog_wraith", 4], ["snow_witch", 3], ["hellhound", 3]], boss: "swamp_hydra", desc: "Celah jurang menuju kehampaan." },
    { id: 11, name: "Storm Spire",         recLv: 58, entry: 10402, clearGold: 2600000000, pool: [["bat", 4], ["ice_wolf", 3], ["fire_imp", 3]], boss: "frost_dragon", desc: "Menara badai di atas awan." },
    { id: 12, name: "Blood Marsh",         recLv: 64, entry: 11203, clearGold: 3600000000, pool: [["poison_frog", 4], ["goblin", 3], ["bog_wraith", 3]], boss: "swamp_hydra", desc: "Rawa darah, bau amisnya nempel di baju." },
    { id: 13, name: "Obsidian Tomb",       recLv: 70, entry: 12024, clearGold: 5000000000, pool: [["skeleton", 4], ["magma_golem", 3], ["frost_knight", 3]], boss: "skeleton_king", desc: "Makam obsidian para raja yang dikutuk." },
    { id: 14, name: "Frostfall Depths",    recLv: 76, entry: 13224, clearGold: 6800000000, pool: [["ice_wolf", 4], ["snow_witch", 3], ["frost_knight", 3]], boss: "frost_dragon", desc: "Dasar jurang beku yang tak pernah cair." },
    { id: 15, name: "Inferno Core",        recLv: 82, entry: 14256, clearGold: 9000000000, pool: [["hellhound", 4], ["fire_imp", 3], ["magma_golem", 3]], boss: "flame_warden", desc: "Jantung gunung berapi." },
    { id: 16, name: "Silent Cathedral",    recLv: 88, entry: 15423, clearGold: 12000000000, pool: [["bog_wraith", 4], ["skeleton", 3], ["snow_witch", 3]], boss: "skeleton_king", desc: "Katedral sunyi, doa di sini tak pernah dijawab." },
    { id: 17, name: "Thorn Labyrinth",     recLv: 94, entry: 16637, clearGold: 16000000000, pool: [["scorpion", 4], ["cave_spider", 3], ["goblin", 3]], boss: "spider_queen", desc: "Labirin duri yang melilit siapa aja yang masuk." },
    { id: 18, name: "Void Sanctum",        recLv: 100, entry: 17937, clearGold: 21000000000, pool: [["bog_wraith", 4], ["frost_knight", 3], ["hellhound", 3]], boss: "swamp_hydra", desc: "Tempat suci yang ditinggalkan tuhan." },
    { id: 19, name: "Dragon's Maw",        recLv: 106, entry: 18724, clearGold: 28000000000, pool: [["ice_wolf", 4], ["fire_imp", 3], ["magma_golem", 3]], boss: "frost_dragon", desc: "Mulut naga raksasa yang masih bernapas." },
    { id: 20, name: "Eternal Night",       recLv: 112, entry: 192557, clearGold: 37000000000, pool: [["bat", 4], ["bog_wraith", 3], ["snow_witch", 3]], boss: "spider_queen", desc: "Malam abadi tanpa bintang." },
    { id: 21, name: "Chaos Forge",         recLv: 118, entry: 2287455, clearGold: 48000000000, pool: [["magma_golem", 4], ["hellhound", 3], ["frost_knight", 3]], boss: "flame_warden", desc: "Tempa kekacauan, semua senjata ditempa di sini." },
    { id: 22, name: "Spectral Realm",      recLv: 124, entry: 2148288, clearGold: 62000000000, pool: [["bog_wraith", 4], ["skeleton", 3], ["zombie", 3]], boss: "skeleton_king", desc: "Alam arwah, semua yang mati berkumpul di sini." },
    { id: 23, name: "Titan's Fall",        recLv: 130, entry: 2248823, clearGold: 80000000000, pool: [["frost_knight", 4], ["magma_golem", 3], ["ice_wolf", 3]], boss: "frost_dragon", desc: "Tempat jatuhnya titan terakhir." },
    { id: 24, name: "Demon's Throne",      recLv: 136, entry: 2304824, clearGold: 100000000000, pool: [["hellhound", 4], ["fire_imp", 3], ["snow_witch", 3]], boss: "flame_warden", desc: "Takhta iblis, singgasana dari tulang." },
    { id: 25, name: "The Final Abyss",     recLv: 142, entry: 25057895, clearGold: 130000000000, pool: [["frost_dragon", 2], ["flame_warden", 2], ["swamp_hydra", 2], ["spider_queen", 2], ["skeleton_king", 2]], boss: "frost_dragon", desc: "Jurang terakhir. Yang keluar dari sini, legenda." },
    { id: 26, name: "The Hollow Void",     recLv: 148, entry: 32000000, clearGold: 170000000000, pool: [["bog_wraith", 4], ["frost_knight", 3], ["snow_witch", 3]], boss: "void_emperor", desc: "Kekosongan yang menatap balik. Kaisar kehampaan menunggu." },
    { id: 27, name: "Ember Throne",        recLv: 154, entry: 38000000, clearGold: 210000000000, pool: [["hellhound", 4], ["fire_imp", 3], ["magma_golem", 3]], boss: "flame_warden", desc: "Takhta api yang tak pernah padam." },
    { id: 28, name: "Grave of Kings",      recLv: 160, entry: 45000000, clearGold: 260000000000, pool: [["skeleton", 4], ["zombie", 3], ["bog_wraith", 3]], boss: "skeleton_king", desc: "Semua raja yang mati bangkit di sini." },
    { id: 29, name: "Silk Abyss",          recLv: 166, entry: 52000000, clearGold: 320000000000, pool: [["cave_spider", 4], ["scorpion", 3], ["bat", 3]], boss: "spider_queen", desc: "Jaringnya lebih tebal dari baja." },
    { id: 30, name: "Mire of Titans",      recLv: 172, entry: 60000000, clearGold: 390000000000, pool: [["goblin", 4], ["poison_frog", 3], ["bog_wraith", 3]], boss: "swamp_hydra", desc: "Rawa tempat titan tenggelam." },
    { id: 31, name: "Glacier Hell",        recLv: 178, entry: 70000000, clearGold: 470000000000, pool: [["ice_wolf", 4], ["frost_knight", 3], ["snow_witch", 3]], boss: "frost_dragon", desc: "Neraka yang beku, bukan panas." },
    { id: 32, name: "Eye of Nothing",      recLv: 184, entry: 82000000, clearGold: 560000000000, pool: [["bog_wraith", 4], ["snow_witch", 3], ["frost_knight", 3]], boss: "void_emperor", desc: "Sekali lu liat mata itu, lu gak bisa lupa." },
    { id: 33, name: "Crimson Purgatory",   recLv: 190, entry: 95000000, clearGold: 670000000000, pool: [["hellhound", 4], ["fire_imp", 3], ["magma_golem", 3]], boss: "flame_warden", desc: "Api penyucian yang membakar dosa." },
    { id: 34, name: "Bone Colosseum",      recLv: 196, entry: 110000000, clearGold: 800000000000, pool: [["skeleton", 4], ["zombie", 3], ["frost_knight", 3]], boss: "skeleton_king", desc: "Arena tulang, penontonnya semua tengkorak." },
    { id: 35, name: "Venom Hive",         recLv: 202, entry: 128000000, clearGold: 950000000000, pool: [["scorpion", 4], ["cave_spider", 3], ["poison_frog", 3]], boss: "spider_queen", desc: "Sarang racun, udaranya aja mematikan." },
    { id: 36, name: "Drowned Kingdom",     recLv: 208, entry: 148000000, clearGold: 1130000000000, pool: [["bog_wraith", 4], ["goblin", 3], ["poison_frog", 3]], boss: "swamp_hydra", desc: "Kerajaan yang tenggelam tapi belum mati." },
    { id: 37, name: "Winter's End",        recLv: 214, entry: 170000000, clearGold: 1340000000000, pool: [["ice_wolf", 4], ["snow_witch", 3], ["frost_knight", 3]], boss: "frost_dragon", desc: "Akhir musim dingin yang gak pernah datang." },
    { id: 38, name: "Void Cathedral",      recLv: 220, entry: 195000000, clearGold: 1590000000000, pool: [["bog_wraith", 4], ["skeleton", 3], ["snow_witch", 3]], boss: "void_emperor", desc: "Katedral tanpa tuhan, hanya kehampaan." },
    { id: 39, name: "Magma Heart",         recLv: 226, entry: 224000000, clearGold: 1880000000000, pool: [["magma_golem", 4], ["hellhound", 3], ["fire_imp", 3]], boss: "flame_warden", desc: "Jantung dunia yang masih berdenyut api." },
    { id: 40, name: "Throne of Bones",     recLv: 232, entry: 257000000, clearGold: 2230000000000, pool: [["skeleton", 4], ["bog_wraith", 3], ["zombie", 3]], boss: "skeleton_king", desc: "Takhta dari tulang semua yang kalah." },
    { id: 41, name: "Widow's Web",         recLv: 238, entry: 295000000, clearGold: 2640000000000, pool: [["cave_spider", 4], ["bat", 3], ["scorpion", 3]], boss: "spider_queen", desc: "Sarang janda hitam, jangan sampai terjerat." },
    { id: 42, name: "Hydra's Nest",        recLv: 244, entry: 339000000, clearGold: 3120000000000, pool: [["poison_frog", 4], ["goblin", 3], ["bog_wraith", 3]], boss: "swamp_hydra", desc: "Sarang hydra, potong 1 kepala tumbuh 2." },
    { id: 43, name: "Frostfall Throne",    recLv: 250, entry: 389000000, clearGold: 3690000000000, pool: [["frost_knight", 4], ["ice_wolf", 3], ["snow_witch", 3]], boss: "frost_dragon", desc: "Takhta es, siapa yang duduk jadi beku selamanya." },
    { id: 44, name: "Null Dimension",      recLv: 256, entry: 447000000, clearGold: 4360000000000, pool: [["bog_wraith", 4], ["frost_knight", 3], ["hellhound", 3]], boss: "void_emperor", desc: "Dimensi nol, gak ada atas gak ada bawah." },
    { id: 45, name: "Inferno Crown",       recLv: 262, entry: 513000000, clearGold: 5150000000000, pool: [["hellhound", 4], ["magma_golem", 3], ["fire_imp", 3]], boss: "flame_warden", desc: "Mahkota api, yang make jadi raja neraka." },
    { id: 46, name: "Eternal Grave",       recLv: 268, entry: 589000000, clearGold: 6080000000000, pool: [["skeleton", 4], ["zombie", 3], ["bog_wraith", 3]], boss: "skeleton_king", desc: "Kuburan abadi, gak ada yang benar-benar mati." },
    { id: 47, name: "Queen's Lair",        recLv: 274, entry: 676000000, clearGold: 7180000000000, pool: [["cave_spider", 4], ["scorpion", 3], ["poison_frog", 3]], boss: "spider_queen", desc: "Sarang ratu, semua jaring menuju ke dia." },
    { id: 48, name: "Abyssal Kingdom",     recLv: 280, entry: 776000000, clearGold: 8480000000000, pool: [["bog_wraith", 4], ["goblin", 3], ["snow_witch", 3]], boss: "swamp_hydra", desc: "Kerajaan jurang, rajanya gak pernah tidur." },
    { id: 49, name: "Dragon's Eternity",   recLv: 286, entry: 891000000, clearGold: 10000000000000, pool: [["ice_wolf", 4], ["frost_knight", 3], ["fire_imp", 3]], boss: "frost_dragon", desc: "Keabadian naga, dia udah liat semua zaman." },
    { id: 50, name: "The True Void",       recLv: 292, entry: 1024000000, clearGold: 11800000000000, pool: [["frost_dragon", 2], ["flame_warden", 2], ["swamp_hydra", 2], ["spider_queen", 2], ["skeleton_king", 2], ["void_emperor", 2]], boss: "void_emperor", desc: "Kehampaan sejati. Yang keluar dari sini, bukan manusia lagi." },
];

export const ACTIONS = [
    { name: "Slash",        cost: 5,  mult: 1.0, hits: 1, overflow: true, desc: "Seimbang" },
    { name: "Guard Strike", cost: 9,  mult: 0.8, hits: 1, guard: true, overflow: true, desc: "Damage musuh -50% ronde ini" },
    { name: "Heavy Strike", cost: 14, mult: 1.9, hits: 1, miss: 0.12, critBonus: 0.1, overflow: true, desc: "Damage besar, bisa meleset" },
    { name: "Blade Dance",  cost: 20, mult: 1.6, hits: 2, overflow: true, desc: "Serangan beruntun 2x" },
    { name: "Ultimate All out", cost: 54, mult: 3, hits: 4, overflow: true, desc: "All out" },
];

export const MATERIAL_VALUE = {
    [MAT.TULANG]: 600000, [MAT.BESI]: 1000000, [MAT.KAIN]: 800000, [MAT.RAJA_TULANG]: 8000000,
    [MAT.BENANG]: 1800000, [MAT.TARING]: 3500000, [MAT.SAYAP]: 2200000, [MAT.RATU_LABA]: 25000000,
    [MAT.LUMUT]: 4500000, [MAT.KULIT]: 5000000, [MAT.INTI_RAWA]: 12000000, [MAT.HYDRA]: 30000000,
    [MAT.BARA]: 15000000, [MAT.MAGMA]: 14000000, [MAT.TANDUK]: 11000000, [MAT.WARDEN]: 80000000,
    [MAT.KRISTAL]: 26000000, [MAT.BULU]: 30000000, [MAT.SISIK]: 52000000, [MAT.NAGA]: 150000000,
};
export const dgOf = (id) => DUNGEONS.find((x) => x.id === id);

export function normalizeHp(hp) {
    if (Array.isArray(hp)) return hp;
    if (typeof hp === "number") return [hp, hp];
    return [50, 50];
}
export function rollEnemyHp(key) {
    const e = ENEMIES[key];
    if (!e) return 50;
    const min = normalizeHp(e.hp)[0];
    const max = normalizeHp(e.hp)[1];
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function applyOverflowDamage(enemies, startIdx, damage) {
    const lines = [];
    const killed = [];
    let sisa = Math.max(0, Math.floor(damage));
    let totalDealt = 0;
    const order = [];
    for (let i = startIdx; i < enemies.length; i++) order.push(i);
    for (let i = 0; i < startIdx; i++) order.push(i);
    for (let k = 0; k < order.length; k++) {
        const idx = order[k];
        if (sisa <= 0) break;
        const musuh = enemies[idx];
        if (!musuh || musuh.hp <= 0) continue;
        const kena = Math.min(sisa, musuh.hp);
        musuh.hp -= kena;
        sisa -= kena;
        totalDealt += kena;
        if (musuh.hp <= 0) {
            musuh.hp = 0;
            musuh.dead = true;
            killed.push(idx);
            lines.push(musuh.name + " roboh!");
            if (sisa > 0) lines.push("Overflow " + sisa + " nyebar ke musuh berikutnya!");
        }
    }
    return { lines: lines, killed: killed, totalDealt: totalDealt, leftover: sisa };
}