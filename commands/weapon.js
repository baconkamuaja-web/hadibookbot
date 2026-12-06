// commands/weapon.js - MONEY ONLY, 50 TOOLS, DUAL WIELD (KANAN + KIRI) - FIXED DUPE
import fs from "fs";
import { checkWeaponTitle, checkArmorTitle, titleNotif, checkGearTitles } from "./title.js";
import path from "path";

export const MAT = {
    TULANG: "Tulang Rapuh", BESI: "Besi Karat", KAIN: "Kain Lusuh", RAJA_TULANG: "Inti Raja Tulang",
    BENANG: "Benang Laba-laba", TARING: "Taring Racun", SAYAP: "Sayap Kelelawar", RATU_LABA: "Mahkota Ratu Laba",
    LUMUT: "Lumut Beracun", KULIT: "Kulit Katak", INTI_RAWA: "Inti Rawa", HYDRA: "Taring Hydra",
    BARA: "Bara Api", MAGMA: "Batu Magma", TANDUK: "Tanduk Imp", WARDEN: "Segel Penjaga Api",
    KRISTAL: "Kristal Es", BULU: "Bulu Serigala Salju", SISIK: "Sisik Naga Es", NAGA: "Jantung Naga Es",
};

export const MATERIAL_PRICE = {
    [MAT.TULANG]: 12000, [MAT.BESI]: 20000, [MAT.KAIN]: 10000, [MAT.RAJA_TULANG]: 300000,
    [MAT.BENANG]: 3600, [MAT.TARING]: 60000, [MAT.SAYAP]: 44000, [MAT.RATU_LABA]: 800000,
    [MAT.LUMUT]: 90000, [MAT.KULIT]: 80000, [MAT.INTI_RAWA]: 240000, [MAT.HYDRA]: 1800000,
    [MAT.BARA]: 200000, [MAT.MAGMA]: 280000, [MAT.TANDUK]: 220000, [MAT.WARDEN]: 4400000,
    [MAT.KRISTAL]: 520000, [MAT.BULU]: 600000, [MAT.SISIK]: 1040000, [MAT.NAGA]: 12000000,
};

export const WEAPONS = [
    { id: 1,  name: "Wooden Sword",     rarity: "Common",    type: "sword",   upMat: MAT.KAIN,   upStep: 3, atk: 12,  def: 1,  spd: 5,   dur: 80,  price: 500,   upAtk: 2,  upDef: 0, upSpd: 1 },
    { id: 2,  name: "Hunter Bow",       rarity: "Common",    type: "bow",     upMat: MAT.BENANG, upStep: 3, atk: 14,  def: 0,  spd: 9,   dur: 70,  price: 900,   upAtk: 2,  upDef: 0, upSpd: 2 },
    { id: 12, name: "Rusty Mace",       rarity: "Common",    type: "mace",    upMat: MAT.BESI,   upStep: 3, atk: 18,  def: 2,  spd: 0,   dur: 90,  price: 1200,  upAtk: 3,  upDef: 1, upSpd: 0 },
    { id: 13, name: "Stone Hammer",     rarity: "Common",    type: "hammer",  upMat: MAT.BESI,   upStep: 3, atk: 20,  def: 4,  spd: -3,  dur: 100, price: 1500,  upAtk: 3,  upDef: 1, upSpd: 0 },
    { id: 14, name: "Apprentice Staff", rarity: "Common",    type: "staff",   upMat: MAT.KAIN,   upStep: 3, atk: 16,  def: 1,  spd: 6,   dur: 75,  price: 1100,  upAtk: 2,  upDef: 0, upSpd: 1 },
    { id: 3,  name: "Iron Sword",       rarity: "Uncommon",  type: "sword",   upMat: MAT.BESI,   upStep: 4, atk: 26,  def: 3,  spd: 4,   dur: 110, price: 4500,  upAtk: 4,  upDef: 1, upSpd: 1 },
    { id: 4,  name: "Thief Dagger",     rarity: "Uncommon",  type: "dagger",  upMat: MAT.TARING, upStep: 4, atk: 22,  def: 1,  spd: 16,  dur: 100, price: 5200,  upAtk: 3,  upDef: 0, upSpd: 3 },
    { id: 5,  name: "Battle Axe",       rarity: "Uncommon",  type: "axe",     upMat: MAT.BESI,   upStep: 5, atk: 32,  def: 3,  spd: -2,  dur: 120, price: 7500,  upAtk: 5,  upDef: 1, upSpd: 0 },
    { id: 15, name: "Scout Crossbow",   rarity: "Uncommon",  type: "bow",     upMat: MAT.BENANG, upStep: 4, atk: 28,  def: 2,  spd: 8,   dur: 105, price: 6800,  upAtk: 4,  upDef: 1, upSpd: 1 },
    { id: 16, name: "Poison Fang",      rarity: "Uncommon",  type: "dagger",  upMat: MAT.TARING, upStep: 4, atk: 30,  def: 1,  spd: 14,  dur: 95,  price: 7200,  upAtk: 4,  upDef: 0, upSpd: 2 },
    { id: 6,  name: "Gale Spear",       rarity: "Rare",      type: "spear",   upMat: MAT.SAYAP,  upStep: 4, atk: 48,  def: 6,  spd: 10,  dur: 150, price: 28000, upAtk: 7,  upDef: 1, upSpd: 2 },
    { id: 7,  name: "Elven Bow",        rarity: "Rare",      type: "bow",     upMat: MAT.BENANG, upStep: 4, atk: 46,  def: 4,  spd: 16,  dur: 140, price: 32000, upAtk: 7,  upDef: 1, upSpd: 3 },
    { id: 8,  name: "Knight Halberd",   rarity: "Rare",      type: "halberd", upMat: MAT.BESI,   upStep: 5, atk: 58,  def: 8,  spd: 2,   dur: 160, price: 42000, upAtk: 8,  upDef: 2, upSpd: 0 },
    { id: 17, name: "Flamebrand",       rarity: "Rare",      type: "sword",   upMat: MAT.BARA,   upStep: 5, atk: 62,  def: 5,  spd: 6,   dur: 155, price: 48000, upAtk: 8,  upDef: 1, upSpd: 1 },
    { id: 18, name: "Frost Dagger",     rarity: "Rare",      type: "dagger",  upMat: MAT.KRISTAL,upStep: 4, atk: 55,  def: 3,  spd: 20,  dur: 135, price: 52000, upAtk: 7,  upDef: 1, upSpd: 3 },
    { id: 9,  name: "Valkyrie Lance",   rarity: "Epic",      type: "lance",   upMat: MAT.BULU,   upStep: 5, atk: 85,  def: 12, spd: 12,  dur: 200, price: 1360000, upAtk: 12, upDef: 2, upSpd: 2 },
    { id: 10, name: "Shadow Katana",    rarity: "Epic",      type: "katana",  upMat: MAT.BESI,   upStep: 5, atk: 92,  def: 7,  spd: 22,  dur: 190, price: 2130000, upAtk: 13, upDef: 1, upSpd: 4 },
    { id: 19, name: "Hydra Cleaver",    rarity: "Epic",      type: "axe",     upMat: MAT.HYDRA,  upStep: 5, atk: 105, def: 10, spd: 4,   dur: 210, price: 280000, upAtk: 14, upDef: 2, upSpd: 1 },
    { id: 20, name: "Stormbringer",     rarity: "Epic",      type: "sword",   upMat: MAT.BARA,   upStep: 5, atk: 110, def: 9,  spd: 14,  dur: 295, price: 3240000, upAtk: 15, upDef: 1, upSpd: 3 },
    { id: 11, name: "Dragonfang Blade", rarity: "Legendary", type: "sword",   upMat: MAT.SISIK,  upStep: 6, atk: 140, def: 18, spd: 15,  dur: 2160, price: 7350000, upAtk: 18, upDef: 3, upSpd: 2 },
    { id: 21, name: "Doomhammer",       rarity: "Legendary", type: "hammer",  upMat: MAT.MAGMA,  upStep: 6, atk: 165, def: 22, spd: -2,  dur: 2280, price: 15200000, upAtk: 20, upDef: 4, upSpd: 0 },
    { id: 22, name: "Moonlight Bow",    rarity: "Legendary", type: "bow",     upMat: MAT.BULU,   upStep: 6, atk: 135, def: 10, spd: 28,  dur: 2240, price: 9850000, upAtk: 17, upDef: 2, upSpd: 4 },
    { id: 23, name: "Abyss Trident",    rarity: "Legendary", type: "spear",   upMat: MAT.HYDRA,  upStep: 6, atk: 150, def: 14, spd: 18,  dur: 3250, price: 11500000, upAtk: 19, upDef: 2, upSpd: 3 },
    { id: 24, name: "Void Reaper",      rarity: "Mythic",    type: "scythe",  upMat: MAT.NAGA,   upStep: 7, atk: 2500, def: 120, spd: 60, dur: 4400, price: 1000000000000000,      upAtk: 350, upDef: 15, upSpd: 8 },
    { id: 25, name: "Inferno Godblade", rarity: "Mythic",    type: "sword",   upMat: MAT.WARDEN, upStep: 7, atk: 3200, def: 150, spd: 45, dur: 5420, price: 5000000000000000,      upAtk: 420, upDef: 20, upSpd: 6 },
    { id: 26, name: "Celestial Judgement", rarity: "Mythic", type: "hammer", upMat: MAT.NAGA,   upStep: 7, atk: 3800, def: 200, spd: 20, dur: 6450, price: 25000000000000000,     upAtk: 500, upDef: 25, upSpd: 3 },
    { id: 27, name: "Excalibur Prime",  rarity: "Secret",    type: "sword",   upMat: MAT.NAGA,   upStep: 8, atk: 8000, def: 400, spd: 80, dur: 12500, price: 150000000000000000,    upAtk: 1000, upDef: 50, upSpd: 10 },
    { id: 28, name: "Eclipse Devourer", rarity: "Secret",    type: "scythe",  upMat: MAT.NAGA,   upStep: 8, atk: 12000, def: 500, spd: 95, dur: 16500, price: 800000000000000000,    upAtk: 1500, upDef: 60, upSpd: 12 },
    { id: 29, name: "Bone Club", rarity: "Common", type: "mace", upMat: MAT.TULANG, upStep: 3, atk: 22, def: 3, spd: -1, dur: 95, price: 1800, upAtk: 3, upDef: 1, upSpd: 0 },
    { id: 30, name: "Web Dagger", rarity: "Common", type: "dagger", upMat: MAT.BENANG, upStep: 3, atk: 19, def: 1, spd: 12, dur: 80, price: 2100, upAtk: 2, upDef: 0, upSpd: 2 },
    { id: 31, name: "Swamp Axe", rarity: "Uncommon", type: "axe", upMat: MAT.LUMUT, upStep: 4, atk: 36, def: 4, spd: 0, dur: 125, price: 9800, upAtk: 5, upDef: 1, upSpd: 0 },
    { id: 32, name: "Frog Tongue Whip", rarity: "Uncommon", type: "whip", upMat: MAT.KULIT, upStep: 4, atk: 34, def: 2, spd: 15, dur: 110, price: 11200, upAtk: 4, upDef: 0, upSpd: 3 },
    { id: 33, name: "Spider Fang Spear", rarity: "Uncommon", type: "spear", upMat: MAT.TARING, upStep: 4, atk: 38, def: 3, spd: 9, dur: 115, price: 12500, upAtk: 5, upDef: 1, upSpd: 1 },
    { id: 34, name: "Magma Mace", rarity: "Rare", type: "mace", upMat: MAT.MAGMA, upStep: 5, atk: 68, def: 10, spd: -1, dur: 170, price: 65000, upAtk: 9, upDef: 2, upSpd: 0 },
    { id: 35, name: "Ember Bow", rarity: "Rare", type: "bow", upMat: MAT.BARA, upStep: 5, atk: 64, def: 4, spd: 18, dur: 150, price: 72000, upAtk: 8, upDef: 1, upSpd: 3 },
    { id: 36, name: "Frost Hammer", rarity: "Rare", type: "hammer", upMat: MAT.KRISTAL, upStep: 5, atk: 72, def: 12, spd: -2, dur: 180, price: 85000, upAtk: 9, upDef: 2, upSpd: 0 },
    { id: 37, name: "Bone King Sword", rarity: "Epic", type: "sword", upMat: MAT.RAJA_TULANG, upStep: 5, atk: 118, def: 14, spd: 8, dur: 220, price: 420000, upAtk: 15, upDef: 2, upSpd: 2 },
    { id: 38, name: "Queen Web Bow", rarity: "Epic", type: "bow", upMat: MAT.RATU_LABA, upStep: 5, atk: 112, def: 8, spd: 24, dur: 210, price: 480000, upAtk: 14, upDef: 1, upSpd: 4 },
    { id: 39, name: "Swamp Reaper", rarity: "Epic", type: "scythe", upMat: MAT.INTI_RAWA, upStep: 5, atk: 125, def: 10, spd: 12, dur: 230, price: 560000, upAtk: 16, upDef: 2, upSpd: 2 },
    { id: 40, name: "Hellfire Katana", rarity: "Epic", type: "katana", upMat: MAT.TANDUK, upStep: 5, atk: 130, def: 8, spd: 26, dur: 220, price: 640000, upAtk: 16, upDef: 1, upSpd: 4 },
    { id: 41, name: "Ice Wolf Fang", rarity: "Legendary", type: "dagger", upMat: MAT.BULU, upStep: 6, atk: 158, def: 12, spd: 32, dur: 2300, price: 18200000, upAtk: 20, upDef: 2, upSpd: 5 },
    { id: 42, name: "Crystal Lance", rarity: "Legendary", type: "lance", upMat: MAT.KRISTAL, upStep: 6, atk: 172, def: 20, spd: 14, dur: 2400, price: 21000000, upAtk: 21, upDef: 3, upSpd: 2 },
    { id: 43, name: "Warden Greatsword", rarity: "Legendary", type: "sword", upMat: MAT.WARDEN, upStep: 6, atk: 195, def: 26, spd: 6, dur: 2600, price: 28500000, upAtk: 24, upDef: 4, upSpd: 1 },
    { id: 44, name: "Hydra Fang Blade", rarity: "Legendary", type: "sword", upMat: MAT.HYDRA, upStep: 6, atk: 185, def: 18, spd: 18, dur: 2500, price: 24500000, upAtk: 23, upDef: 3, upSpd: 3 },
    { id: 45, name: "Frost Dragon Claw", rarity: "Mythic", type: "claw", upMat: MAT.NAGA, upStep: 7, atk: 3400, def: 160, spd: 55, dur: 4800, price: 8000000000000000, upAtk: 440, upDef: 18, upSpd: 7 },
    { id: 46, name: "Ember God Axe", rarity: "Mythic", type: "axe", upMat: MAT.WARDEN, upStep: 7, atk: 3600, def: 180, spd: 30, dur: 5200, price: 12000000000000000, upAtk: 470, upDef: 22, upSpd: 4 },
    { id: 47, name: "Abyssal Katana", rarity: "Mythic", type: "katana", upMat: MAT.HYDRA, upStep: 7, atk: 3900, def: 140, spd: 70, dur: 5000, price: 18000000000000000, upAtk: 500, upDef: 15, upSpd: 9 },
    { id: 48, name: "King of Bones Hammer", rarity: "Secret", type: "hammer", upMat: MAT.RAJA_TULANG, upStep: 8, atk: 9000, def: 450, spd: 10, dur: 13000, price: 250000000000000000, upAtk: 1100, upDef: 55, upSpd: 2 },
    { id: 49, name: "Spider Queen Sting", rarity: "Secret", type: "dagger", upMat: MAT.RATU_LABA, upStep: 8, atk: 10000, def: 380, spd: 100, dur: 14000, price: 400000000000000000, upAtk: 1300, upDef: 45, upSpd: 12 },
    { id: 50, name: "Genesis Dragonblade", rarity: "Secret", type: "sword", upMat: MAT.NAGA, upStep: 8, atk: 15000, def: 600, spd: 90, dur: 18000, price: 1200000000000000000, upAtk: 1800, upDef: 70, upSpd: 11 },
];

export const ARMORS = [
    { id: 1,  name: "Cloth Robe",       rarity: "Common",    type: "robe",   upMat: MAT.KAIN,   upStep: 3, def: 2,  hp: 20,  spd: 4,   dur: 80,  price: 400,   upDef: 1, upHp: 5,  upSpd: 1 },
    { id: 2,  name: "Leather Armor",    rarity: "Common",    type: "light",  upMat: MAT.KULIT,  upStep: 3, def: 4,  hp: 30,  spd: 2,   dur: 90,  price: 800,   upDef: 1, upHp: 8,  upSpd: 0 },
    { id: 12, name: "Wooden Shield",    rarity: "Common",    type: "shield", upMat: MAT.KAIN,   upStep: 3, def: 5,  hp: 25,  spd: -1,  dur: 85,  price: 650,   upDef: 1, upHp: 6,  upSpd: 0 },
    { id: 13, name: "Rag Cloak",        rarity: "Common",    type: "light",  upMat: MAT.KAIN,   upStep: 3, def: 3,  hp: 15,  spd: 6,   dur: 70,  price: 500,   upDef: 1, upHp: 4,  upSpd: 1 },
    { id: 3,  name: "Iron Armor",       rarity: "Uncommon",  type: "medium", upMat: MAT.BESI,   upStep: 4, def: 8,  hp: 50,  spd: 0,   dur: 120, price: 4000,  upDef: 2, upHp: 12, upSpd: 0 },
    { id: 4,  name: "Hunter Cloak",     rarity: "Uncommon",  type: "light",  upMat: MAT.BULU,   upStep: 4, def: 5,  hp: 35,  spd: 8,   dur: 100, price: 4800,  upDef: 1, upHp: 8,  upSpd: 2 },
    { id: 5,  name: "Chainmail",        rarity: "Uncommon",  type: "medium", upMat: MAT.BESI,   upStep: 4, def: 10, hp: 60,  spd: -1,  dur: 130, price: 7000,  upDef: 2, upHp: 15, upSpd: 0 },
    { id: 14, name: "Bone Guard",       rarity: "Uncommon",  type: "medium", upMat: MAT.TULANG, upStep: 4, def: 9,  hp: 55,  spd: 1,   dur: 115, price: 6200,  upDef: 2, upHp: 12, upSpd: 1 },
    { id: 6,  name: "Knight Plate",     rarity: "Rare",      type: "heavy",  upMat: MAT.BESI,   upStep: 5, def: 16, hp: 100, spd: -2,  dur: 160, price: 26000, upDef: 3, upHp: 25, upSpd: 0 },
    { id: 7,  name: "Mage Robe",        rarity: "Rare",      type: "robe",   upMat: MAT.BENANG, upStep: 4, def: 9,  hp: 70,  spd: 10,  dur: 140, price: 30000, upDef: 2, upHp: 15, upSpd: 2 },
    { id: 8,  name: "Shadow Garb",      rarity: "Rare",      type: "light",  upMat: MAT.KULIT,  upStep: 4, def: 11, hp: 60,  spd: 14,  dur: 150, price: 38000, upDef: 2, upHp: 12, upSpd: 3 },
    { id: 15, name: "Ember Mantle",     rarity: "Rare",      type: "robe",   upMat: MAT.BARA,   upStep: 5, def: 13, hp: 85,  spd: 5,   dur: 150, price: 42000, upDef: 2, upHp: 20, upSpd: 1 },
    { id: 9,  name: "Dragon Scale",     rarity: "Epic",      type: "heavy",  upMat: MAT.SISIK,  upStep: 5, def: 24, hp: 180, spd: 2,   dur: 210, price: 150000, upDef: 4, upHp: 40, upSpd: 1 },
    { id: 10, name: "Frostguard Plate", rarity: "Epic",      type: "heavy",  upMat: MAT.KRISTAL,upStep: 5, def: 28, hp: 220, spd: -1,  dur: 230, price: 200000, upDef: 5, upHp: 50, upSpd: 0 },
    { id: 16, name: "Hydra Hide",       rarity: "Epic",      type: "medium", upMat: MAT.HYDRA,  upStep: 5, def: 26, hp: 200, spd: 4,   dur: 320, price: 260000, upDef: 4, upHp: 45, upSpd: 1 },
    { id: 17, name: "Phantom Cloak",    rarity: "Epic",      type: "light",  upMat: MAT.SAYAP,  upStep: 5, def: 20, hp: 140, spd: 22,  dur: 1190, price: 240000, upDef: 3, upHp: 30, upSpd: 4 },
    { id: 11, name: "Celestial Aegis",  rarity: "Legendary", type: "heavy",  upMat: MAT.NAGA,   upStep: 6, def: 40, hp: 350, spd: 5,   dur: 1280, price: 700000, upDef: 6, upHp: 70, upSpd: 1 },
    { id: 18, name: "Inferno Plate",    rarity: "Legendary", type: "heavy",  upMat: MAT.WARDEN, upStep: 6, def: 45, hp: 400, spd: 0,   dur: 1300, price: 1100000, upDef: 7, upHp: 80, upSpd: 0 },
    { id: 19, name: "Void Aegis",       rarity: "Mythic",    type: "heavy",  upMat: MAT.NAGA,   upStep: 7, def: 800, hp: 15000, spd: 30, dur: 4200, price: 3000000000000000,      upDef: 100, upHp: 2000, upSpd: 4 },
    { id: 20, name: "Godking Mantle",   rarity: "Mythic",    type: "robe",   upMat: MAT.WARDEN, upStep: 7, def: 600, hp: 12000, spd: 50, dur: 4500, price: 9000000000000000,      upDef: 80,  upHp: 1500, upSpd: 6 },
    { id: 21, name: "Eclipse Armor",    rarity: "Secret",    type: "heavy",  upMat: MAT.NAGA,   upStep: 8, def: 2000, hp: 50000, spd: 60, dur: 6000, price: 200000000000000000,    upDef: 250, upHp: 6000, upSpd: 8 },
    { id: 22, name: "Genesis Robe",     rarity: "Secret",    type: "robe",   upMat: MAT.NAGA,   upStep: 8, def: 1500, hp: 40000, spd: 90, dur: 6500, price: 600000000000000000,    upDef: 200, upHp: 5000, upSpd: 12 },
    { id: 23, name: "Bone Vest", rarity: "Common", type: "medium", upMat: MAT.TULANG, upStep: 3, def: 6, hp: 40, spd: 0, dur: 95, price: 900, upDef: 1, upHp: 10, upSpd: 0 },
    { id: 24, name: "Web Cloak", rarity: "Common", type: "light", upMat: MAT.BENANG, upStep: 3, def: 4, hp: 25, spd: 7, dur: 80, price: 1100, upDef: 1, upHp: 6, upSpd: 1 },
    { id: 25, name: "Swamp Hide", rarity: "Uncommon", type: "medium", upMat: MAT.LUMUT, upStep: 4, def: 11, hp: 70, spd: 0, dur: 135, price: 8200, upDef: 2, upHp: 16, upSpd: 0 },
    { id: 26, name: "Frog Skin Cloak", rarity: "Uncommon", type: "light", upMat: MAT.KULIT, upStep: 4, def: 8, hp: 55, spd: 10, dur: 115, price: 9500, upDef: 1, upHp: 12, upSpd: 2 },
    { id: 27, name: "Venom Guard", rarity: "Uncommon", type: "medium", upMat: MAT.TARING, upStep: 4, def: 12, hp: 65, spd: 2, dur: 125, price: 10800, upDef: 2, upHp: 14, upSpd: 0 },
    { id: 28, name: "Magma Plate", rarity: "Rare", type: "heavy", upMat: MAT.MAGMA, upStep: 5, def: 18, hp: 120, spd: -2, dur: 175, price: 52000, upDef: 3, upHp: 28, upSpd: 0 },
    { id: 29, name: "Ember Robe", rarity: "Rare", type: "robe", upMat: MAT.BARA, upStep: 5, def: 14, hp: 95, spd: 7, dur: 155, price: 58000, upDef: 2, upHp: 22, upSpd: 1 },
    { id: 30, name: "Frost Cloak", rarity: "Rare", type: "light", upMat: MAT.KRISTAL, upStep: 5, def: 13, hp: 85, spd: 16, dur: 160, price: 64000, upDef: 2, upHp: 18, upSpd: 3 },
    { id: 31, name: "Imp Hide Armor", rarity: "Rare", type: "medium", upMat: MAT.TANDUK, upStep: 5, def: 17, hp: 110, spd: 3, dur: 165, price: 70000, upDef: 3, upHp: 24, upSpd: 1 },
    { id: 32, name: "King Bone Plate", rarity: "Epic", type: "heavy", upMat: MAT.RAJA_TULANG, upStep: 5, def: 30, hp: 240, spd: 0, dur: 240, price: 380000, upDef: 5, upHp: 55, upSpd: 0 },
    { id: 33, name: "Queen Web Robe", rarity: "Epic", type: "robe", upMat: MAT.RATU_LABA, upStep: 5, def: 22, hp: 160, spd: 24, dur: 220, price: 420000, upDef: 3, upHp: 35, upSpd: 4 },
    { id: 34, name: "Bog Wraith Mantle", rarity: "Epic", type: "robe", upMat: MAT.INTI_RAWA, upStep: 5, def: 26, hp: 200, spd: 8, dur: 230, price: 480000, upDef: 4, upHp: 45, upSpd: 1 },
    { id: 35, name: "Hellhound Fur", rarity: "Epic", type: "light", upMat: MAT.BARA, upStep: 5, def: 24, hp: 180, spd: 20, dur: 225, price: 520000, upDef: 4, upHp: 40, upSpd: 3 },
    { id: 36, name: "Ice Wolf Pelt", rarity: "Legendary", type: "light", upMat: MAT.BULU, upStep: 6, def: 42, hp: 380, spd: 18, dur: 1350, price: 15000000, upDef: 6, upHp: 75, upSpd: 3 },
    { id: 37, name: "Crystal Aegis", rarity: "Legendary", type: "heavy", upMat: MAT.KRISTAL, upStep: 6, def: 48, hp: 420, spd: 2, dur: 1400, price: 18500000, upDef: 7, upHp: 85, upSpd: 1 },
    { id: 38, name: "Warden Mantle", rarity: "Legendary", type: "robe", upMat: MAT.WARDEN, upStep: 6, def: 44, hp: 400, spd: 12, dur: 1450, price: 22000000, upDef: 6, upHp: 80, upSpd: 2 },
    { id: 39, name: "Hydra Scale Plate", rarity: "Legendary", type: "heavy", upMat: MAT.HYDRA, upStep: 6, def: 50, hp: 450, spd: 0, dur: 1500, price: 26000000, upDef: 7, upHp: 90, upSpd: 0 },
    { id: 40, name: "Dragon Heart Armor", rarity: "Mythic", type: "heavy", upMat: MAT.NAGA, upStep: 7, def: 850, hp: 16000, spd: 25, dur: 4300, price: 4000000000000000, upDef: 110, upHp: 2200, upSpd: 4 },
    { id: 41, name: "Inferno God Mantle", rarity: "Mythic", type: "robe", upMat: MAT.WARDEN, upStep: 7, def: 650, hp: 13000, spd: 55, dur: 4600, price: 10000000000000000, upDef: 85, upHp: 1600, upSpd: 6 },
    { id: 42, name: "Abyssal Hide", rarity: "Mythic", type: "medium", upMat: MAT.HYDRA, upStep: 7, def: 750, hp: 14500, spd: 40, dur: 4400, price: 7000000000000000, upDef: 95, upHp: 1900, upSpd: 5 },
    { id: 43, name: "Bone King Aegis", rarity: "Secret", type: "heavy", upMat: MAT.RAJA_TULANG, upStep: 8, def: 2100, hp: 55000, spd: 10, dur: 6200, price: 300000000000000000, upDef: 260, upHp: 6500, upSpd: 1 },
    { id: 44, name: "Spider Queen Gown", rarity: "Secret", type: "robe", upMat: MAT.RATU_LABA, upStep: 8, def: 1700, hp: 45000, spd: 95, dur: 6600, price: 450000000000000000, upDef: 220, upHp: 5500, upSpd: 12 },
    { id: 45, name: "Genesis Plate", rarity: "Secret", type: "heavy", upMat: MAT.NAGA, upStep: 8, def: 2500, hp: 60000, spd: 20, dur: 7000, price: 800000000000000000, upDef: 300, upHp: 7000, upSpd: 2 },
    { id: 46, name: "Shadow Bat Cloak", rarity: "Rare", type: "light", upMat: MAT.SAYAP, upStep: 4, def: 12, hp: 65, spd: 18, dur: 145, price: 38000, upDef: 2, upHp: 14, upSpd: 3 },
    { id: 47, name: "Bat Wing Mantle", rarity: "Uncommon", type: "light", upMat: MAT.SAYAP, upStep: 4, def: 7, hp: 45, spd: 12, dur: 105, price: 7600, upDef: 1, upHp: 10, upSpd: 2 },
    { id: 48, name: "Rawa Plate", rarity: "Epic", type: "heavy", upMat: MAT.INTI_RAWA, upStep: 5, def: 28, hp: 230, spd: -1, dur: 235, price: 440000, upDef: 5, upHp: 50, upSpd: 0 },
    { id: 49, name: "Frost Dragon Scale", rarity: "Legendary", type: "heavy", upMat: MAT.SISIK, upStep: 6, def: 46, hp: 410, spd: 6, dur: 1420, price: 20000000, upDef: 6, upHp: 82, upSpd: 1 },
    { id: 50, name: "Celestial Dragon Robe", rarity: "Secret", type: "robe", upMat: MAT.NAGA, upStep: 8, def: 1900, hp: 50000, spd: 80, dur: 6800, price: 600000000000000000, upDef: 240, upHp: 6000, upSpd: 10 },
];
const RARITY_EMOJI = { Common: "⚪", Uncommon: "🟢", Rare: "🔵", Epic: "🟣", Legendary: "🟡", Mythic: "🔴", Secret: "⚫" };

const ROTATE_MS = 15 * 60 * 1000;
const ROTATE_WEAPON_COUNT = 10;
const ROTATE_ARMOR_COUNT = 10;
const SHOP_ROT_FILE = "./database/shop_rotation.json";
function seededRandom(seed) {
    let a = seed >>> 0;
    return () => {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function pickRandom(arr, count, rand) {
    const copy = [...arr];
    const out = [];
    while (copy.length && out.length < count) {
        out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
    }
    return out;
}
function pickWithRare(all, count, rand) {
    const out = [];
    const biasa = all.filter(x => x.rarity !== "Mythic" && x.rarity !== "Secret");
    const mythic = all.filter(x => x.rarity === "Mythic");
    const secret = all.filter(x => x.rarity === "Secret");
    out.push(...pickRandom(biasa, count - 1, rand));
    const roll = rand();
    if (roll < 0.02 && secret.length) out.push(secret[Math.floor(rand() * secret.length)]);
    else if (roll < 0.10 && mythic.length) out.push(mythic[Math.floor(rand() * mythic.length)]);
    else out.push(...pickRandom(biasa.filter(x => !out.includes(x)), 1, rand));
    return out;
}
function readShopRot() {
    try {
        if (!fs.existsSync(SHOP_ROT_FILE)) return null;
        return JSON.parse(fs.readFileSync(SHOP_ROT_FILE, "utf-8"));
    } catch { return null; }
}
function writeShopRot(obj) {
    try {
        fs.mkdirSync(path.dirname(SHOP_ROT_FILE), { recursive: true });
        fs.writeFileSync(SHOP_ROT_FILE, JSON.stringify(obj, null, 2));
    } catch {}
}
export function getShopRotation(now = Date.now()) {
    const period = Math.floor(now / ROTATE_MS);
    const nextReset = (period + 1) * ROTATE_MS;
    let data = readShopRot();
    if (!data || data.period !== period) {
        const rand = seededRandom(period * 7919 + 13);
        const weapons = pickWithRare(WEAPONS, ROTATE_WEAPON_COUNT, rand);
        const armors = pickWithRare(ARMORS, ROTATE_ARMOR_COUNT, rand);
        data = {
            period,
            weapons: weapons.map(w => ({ id: w.id, stock: 1 })),
            armors: armors.map(a => ({ id: a.id, stock: 1 })),
        };
        writeShopRot(data);
    }
    return {
        period,
        weapons: data.weapons.map(s => ({ ...WEAPONS.find(w => w.id === s.id), stock: s.stock })),
        armors: data.armors.map(s => ({ ...ARMORS.find(a => a.id === s.id), stock: s.stock })),
        expiresInMs: nextReset - now,
        expiresAt: nextReset,
    };
}
export function takeShopStock(kind, id) {
    const data = readShopRot();
    if (!data) return false;
    const list = kind === "weapon" ? data.weapons : data.armors;
    const item = list.find(x => x.id === id);
    if (!item || item.stock <= 0) return false;
    item.stock = 0;
    writeShopRot(data);
    return true;
}
function formatSisaRotasi(ms) {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m} menit ${s} detik`;
}

export const MAX_UPG = 10;
const UPG_RATE = [1.00, 0.95, 0.90, 0.80, 0.70, 0.60, 0.50, 0.40, 0.30, 0.20];
const UPG_MAT_QTY = [8, 15, 25, 30, 40, 55, 57, 70, 85, 100];
const RARITY_MULT = { Common: 1.0, Uncommon: 1.2, Rare: 1.4, Epic: 1.7, Legendary: 2.0, Mythic: 2.5, Secret: 3.0 };
const BOSS_MAT = {
    [MAT.TULANG]: MAT.RAJA_TULANG, [MAT.BESI]: MAT.RAJA_TULANG, [MAT.KAIN]: MAT.RAJA_TULANG,
    [MAT.BENANG]: MAT.RATU_LABA, [MAT.TARING]: MAT.RATU_LABA, [MAT.SAYAP]: MAT.RATU_LABA,
    [MAT.LUMUT]: MAT.HYDRA, [MAT.KULIT]: MAT.HYDRA, [MAT.INTI_RAWA]: MAT.HYDRA,
    [MAT.BARA]: MAT.WARDEN, [MAT.MAGMA]: MAT.WARDEN, [MAT.TANDUK]: MAT.WARDEN,
    [MAT.KRISTAL]: MAT.NAGA, [MAT.BULU]: MAT.NAGA, [MAT.SISIK]: MAT.NAGA, [MAT.NAGA]: MAT.NAGA,
};
export const baseMatName = (k) => String(k || "").replace(/\s*#\d+$/, "");
export const matTotal = (materials, base) => {
    if (!materials) return 0;
    return Object.keys(materials).filter(k => baseMatName(k) === base).reduce((a, k) => a + (materials[k] || 0), 0);
};
export const removeMatTotal = (materials, base, qty) => {
    if (!materials || qty <= 0) return 0;
    let sisa = qty;
    const keys = Object.keys(materials).filter(k => baseMatName(k) === base).sort((a, b) => {
        const na = a === base ? 1 : parseInt(a.split("#")[1]) || 1;
        const nb = b === base ? 1 : parseInt(b.split("#")[1]) || 1;
        return nb - na;
    });
    for (const k of keys) {
        if (sisa <= 0) break;
        const ambil = Math.min(sisa, materials[k] || 0);
        materials[k] -= ambil;
        sisa -= ambil;
        if (materials[k] <= 0) delete materials[k];
    }
    let total = matTotal(materials, base);
    for (const k of Object.keys(materials)) if (baseMatName(k) === base) delete materials[k];
    let idx = 1;
    while (total > 0) {
        const q = Math.min(total, 99);
        materials[idx === 1 ? base : base + " #" + idx] = q;
        total -= q;
        idx++;
    }
    return qty - sisa;
};
export const getUpgradeNeed = (kind, inst) => {
    const target = (inst.upg || 0) + 1;
    if (target > MAX_UPG) return { target, need: null };
    const item = kind === "armor" ? armorOf(inst.aid) : weaponOf(inst.wid);
    const upMat = item?.upMat || MAT.BESI;
    const upStep = item?.upStep || 5;
    const rarityMult = RARITY_MULT[item?.rarity] || 1;
    const stepMult = 0.6 + upStep * 0.1;
    const qty = Math.ceil(UPG_MAT_QTY[target - 1] * stepMult * rarityMult);
    const mats = [[upMat, qty]];
    if (target >= 6) {
        const boss = BOSS_MAT[upMat];
        if (boss && boss !== upMat) mats.push([boss, Math.ceil(target / 3 * rarityMult)]);
    }
    if (target >= 9) mats.push([MAT.MAGMA, Math.ceil(2 * rarityMult)]);
    const price = Number(toBig(item?.price || 0));
    const statGain = kind === "armor"
        ? (item?.upDef || 0) + (item?.upHp || 0) / 10 + (item?.upSpd || 0)
        : (item?.upAtk || 0) + (item?.upDef || 0) + (item?.upSpd || 0);
    const statMult = 1 + Math.log10(1 + Math.max(0, statGain)) * 0.5;
    const cost = Math.floor(300 * target * target * rarityMult + price * 0.05 * target * statMult);
    const need = { cost, gold: cost, rate: UPG_RATE[target - 1], mats, upMat, qty };
    return { target, need, upMat, qty };
};
export const UPGRADE = { 1: { cost: 300, gold: 300, rate: 1, mats: [[MAT.TULANG, 3]] } };
const BAG_MAX = 50;
const BUY_MAX = 5;

export const toBig = (v) => {
    try {
        if (typeof v === "bigint") return v;
        if (v == null || v === "") return 0n;
        let s = String(v).trim();
        if (s.includes("e") || s.includes("E")) {
            const [mantissa, exp] = s.toLowerCase().split("e");
            const expN = parseInt(exp);
            const digits = mantissa.replace(".", "");
            const dotPos = mantissa.includes(".") ? mantissa.split(".")[1].length : 0;
            return BigInt(digits + "0".repeat(Math.max(0, expN - dotPos)));
        }
        return BigInt(s.replace(/[^0-9-]/g, "") || "0");
    } catch { return 0n; }
};
export const fromBig = (b) => b <= 9007199254740991n ? Number(b) : b.toString();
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
export function fmtNum(v) {
    const n = toBig(v);
    const abs = n < 0n ? -n : n;
    if (abs > SCI_THRESHOLD) return toSci(n);
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
const getMoney = (user) => toBig(user.money || 0);
const hasMoney = (user, amount) => getMoney(user) >= toBig(amount);
const addMoney = (user, amount) => { user.money = fromBig(getMoney(user) + toBig(amount)); };
const subMoney = (user, amount) => { user.money = fromBig(getMoney(user) - toBig(amount)); };

export function ensureProfile(user) {
    let created = false;
    if (!user.dungeon) {
        user.dungeon = { hp: 100, stamina: 100, lastRegen: Date.now(), unlocked: 1, cleared: [], materials: {}, current: null };
        created = true;
    }
    if (user.dungeon.gold !== undefined) { addMoney(user, user.dungeon.gold); delete user.dungeon.gold; }
    if (user.dungeon.dcr !== undefined) { addMoney(user, toBig(user.dungeon.dcr) * 10000n); delete user.dungeon.dcr; }
    if (user.dungeon.dlv !== undefined) delete user.dungeon.dlv;
    if (user.dungeon.dexp !== undefined) delete user.dungeon.dexp;
    if (user.dungeon.ex !== undefined) delete user.dungeon.ex;
    if (user.money === undefined) user.money = 0;
    if (!user.wp) {
        user.wp = { bag: [{ uid: 1, wid: 1, upg: 0, dur: WEAPONS.find(w => w.id === 1).dur }], equipped: 1, equippedRight: 1, equippedLeft: null, nextUid: 2 };
        created = true;
    }
    if (user.wp.equippedRight === undefined) {
        user.wp.equippedRight = user.wp.equipped ?? null;
        if (user.wp.equippedLeft === undefined) user.wp.equippedLeft = null;
    }
    if (!user.armor) {
        user.armor = { bag: [], equipped: null, nextUid: 1 };
        created = true;
    }
    return created;
}
export const weaponOf = (wid) => WEAPONS.find((w) => w.id === wid);
export const armorOf = (aid) => ARMORS.find((a) => a.id === aid);
export function weaponStats(inst) {
    const w = weaponOf(inst.wid);
    const upg = inst.upg || 0;
    return { inst, w, atk: w.atk + (w.upAtk || 0) * upg, def: w.def + (w.upDef || 0) * upg, spd: w.spd + (w.upSpd || 0) * upg, dur: inst.dur, maxDur: w.dur, broken: inst.dur <= 0 };
}
export function armorStats(inst) {
    if (!inst) return null;
    const a = armorOf(inst.aid);
    const upg = inst.upg || 0;
    return { inst, a, def: a.def + (a.upDef || 0) * upg, hp: a.hp + (a.upHp || 0) * upg, spd: a.spd + (a.upSpd || 0) * upg, dur: inst.dur, maxDur: a.dur, broken: inst.dur <= 0 };
}
export function getEquippedRight(user) {
    const wp = user?.wp;
    if (!wp?.equippedRight) return null;
    const inst = wp.bag.find((b) => b.uid === wp.equippedRight);
    return inst ? weaponStats(inst) : null;
}
export function getEquippedLeft(user) {
    const wp = user?.wp;
    if (!wp?.equippedLeft) return null;
    const inst = wp.bag.find((b) => b.uid === wp.equippedLeft);
    return inst ? weaponStats(inst) : null;
}
export function getEquippedWeapons(user) {
    const out = [];
    const r = getEquippedRight(user);
    const l = getEquippedLeft(user);
    if (r) out.push({ ...r, hand: "right", side: "right", label: "Kanan" });
    if (l) out.push({ ...l, hand: "left", side: "left", label: "Kiri" });
    return out;
}
export function isWeaponEquipped(user, uid) {
    return user?.wp?.equippedRight === uid || user?.wp?.equippedLeft === uid;
}
export function equippedLabel(user, uid) {
    if (user?.wp?.equippedRight === uid) return " ✅ (kanan)";
    if (user?.wp?.equippedLeft === uid) return " ✅ (kiri)";
    return "";
}
export function getEquipped(user) {
    const list = getEquippedWeapons(user);
    if (!list.length) return null;
    const atk = list.reduce((a, s) => a + s.atk, 0);
    const def = list.reduce((a, s) => a + s.def, 0);
    const spd = Math.round(list.reduce((a, s) => a + s.spd, 0) / list.length);
    const dur = list.reduce((a, s) => a + s.dur, 0);
    const maxDur = list.reduce((a, s) => a + s.maxDur, 0);
    const broken = list.every(s => s.broken);
    const first = list[0];
    return { ...first, inst: first.inst, insts: list.map(s => s.inst), weapons: list, atk, def, spd, dur, maxDur, broken, dual: list.length === 2 };
}
export function getEquippedArmor(user) {
    const ar = user?.armor;
    if (!ar?.equipped) return null;
    const inst = ar.bag.find((b) => b.uid === ar.equipped);
    return inst ? armorStats(inst) : null;
}
export const weaponLabel = (inst) => {
    if (!inst) return "Tangan kosong";
    const w = weaponOf(inst.wid);
    if (!w) return `Senjata ${inst.wid}`;
    const nama = inst.name || inst.customName || w.name;
    return `${RARITY_EMOJI[w.rarity]} ${nama}${inst.upg ? ` +${inst.upg}` : ""}`;
};
export const armorLabel = (inst) => {
    if (!inst) return "Tanpa armor";
    const a = armorOf(inst.aid);
    if (!a) return `Armor ${inst.aid}`;
    const nama = inst.name || inst.customName || a.name;
    return `${RARITY_EMOJI[a.rarity]} ${nama}${inst.upg ? ` +${inst.upg}` : ""}`;
};
export const weaponDisplay = (inst) => {
    if (!inst) return "-";
    const s = weaponStats(inst);
    return `"${inst.name || inst.customName || s.w.name}${inst.upg ? ` +${inst.upg}` : ""}"\nstats: ${s.atk}, ${s.def}, ${s.spd}, ${s.dur}/${s.maxDur}`;
};
export const armorDisplay = (inst) => {
    if (!inst) return "-";
    const s = armorStats(inst);
    return `"${inst.name || inst.customName || s.a.name}${inst.upg ? ` +${inst.upg}` : ""}"\nstats: ${s.hp}, ${s.def}, ${s.spd}, ${s.dur}/${s.maxDur}`;
};
const renameCostWeapon = (inst) => toBig(weaponOf(inst.wid)?.price || 0) / 2n;
const renameCostArmor = (inst) => toBig(armorOf(inst.aid)?.price || 0) / 2n;
const sellPrice = (inst) => fromBig(toBig(weaponOf(inst.wid).price) * 20n / 100n * BigInt(10 + 3 * (inst.upg || 0)) / 10n);
const sellPriceArmor = (inst) => fromBig(toBig(armorOf(inst.aid).price) * 20n / 100n * BigInt(10 + 3 * (inst.upg || 0)) / 10n);
const repairCost = (inst) => { const w = weaponOf(inst.wid); return Math.ceil(Math.max(0, w.dur - inst.dur) * Number(toBig(w.price) / 400n)); };
const repairCostArmor = (inst) => { const a = armorOf(inst.aid); return Math.ceil(Math.max(0, a.dur - inst.dur) * Number(toBig(a.price) / 400n)); };
const statLine = (s) => `⚔️ ${s.atk}  🛡️ ${s.def}  💨 ${s.spd}  🔧 ${s.dur}/${s.maxDur}`;
const armorStatLine = (s) => `🛡️ ${s.def}  ❤️ +${s.hp} HP  💨 ${s.spd}  🔧 ${s.dur}/${s.maxDur}`;
const parseSide = (raw) => {
    const s = String(raw || "").toLowerCase().trim();
    if (["r", "right", "kanan", "k", "1"].includes(s)) return "right";
    if (["l", "left", "kiri", "kiri2", "2"].includes(s)) return "left";
    return null;
};
const parseInvCode = (raw) => {
    const s = String(raw || "").toLowerCase().trim();
    if (!s) return null;
    if (s.startsWith("w")) { const n = parseInt(s.slice(1)); if (!n) return null; return { kind: "wp", idx: n - 1 }; }
    if (s.startsWith("a")) { const n = parseInt(s.slice(1)); if (!n) return null; return { kind: "armor", idx: n - 1 }; }
    if (/^\d+$/.test(s)) return { kind: "wp", idx: parseInt(s) - 1 };
    return null;
};
const parseJualKind = (raw) => {
    const s = String(raw || "").toLowerCase().trim();
    if (["wp", "w", "weapon", "senjata"].includes(s)) return "wp";
    if (["ar", "a", "armor", "armour", "baju"].includes(s)) return "armor";
    return null;
};
export const isWeaponCommand = (command) => ["ws", "weaponshop", "wp", "weapon", "bs", "blacksmith", "upgrade", "upg", "armor", "as", "armorshop", "shopm", "materialshop", "jual", "sell", "inv", "inventory", "tas", "tools"].includes(command);
const NPC_LINES = [
    `"Senjata bagus itu investasi. Tapi pedang terbaik tetap tangan yang berani."`,
    `"Material dari dungeon lebih berharga dari emas. Simpan buat upgrade!"`,
    `"Senjata rusak itu percuma. Perbaiki sebelum berangkat: .bs repair w1"`,
    `"Upgrade tinggi itu judi. Peluangnya makin kecil, jangan nangis kalau gagal."`,
    `"Stok toko ganti tiap 15 menit. Kalau ada yang bagus, sikat sekarang!"`,
];

export async function handleWeaponCommands(sock, from, command, args, m, user, senderNumber, updateUserData) {
    const send = (text) => sock.sendMessage(from, { text }, { quoted: m });
    const sub = String(args[0] || "").toLowerCase();
    const created = ensureProfile(user);
    const d = user.dungeon, wp = user.wp, ar = user.armor;
    if (wp.equipped !== undefined) wp.equipped = wp.equippedRight;
    const save = () => updateUserData(senderNumber, { dungeon: d, wp, armor: ar, money: user.money, nametags: user.nametags });
    const claimGearTitles = () => {
        try {
            if (typeof checkGearTitles !== "function") return [];
            if (user._lastTitleCheck && Date.now() - user._lastTitleCheck < 5000) return [];
            user._lastTitleCheck = Date.now();
            const dapet = checkGearTitles(user, (k) => WEAPONS.find(w => w.id === k), (k) => ARMORS.find(a => a.id === k));
            if (dapet && dapet.length) save();
            return dapet || [];
        } catch (e) {
            console.log("[TITLE ERROR]", e?.message);
            return [];
        }
    };
    const titleSuffix = (dapet) => (dapet && dapet.length) ? `\n\n${dapet.map(t => titleNotif(t)).join("\n")}` : "";
    if (created) save();

    if (command === "inv" || command === "inventory" || command === "tas" || command === "tools") {
        const dapetTitle = claimGearTitles();
        const filter = command === "tools" ? "tools" : String(args[0] || "tools").toLowerCase();
        if (["wp", "w", "weapon", "senjata"].includes(filter)) {
            if (!wp.bag.length) return send("🎒 Tas senjata kosong.\nBeli: *.ws*" + titleSuffix(dapetTitle));
            const rows = wp.bag.map((inst, i) => {
                const s = weaponStats(inst);
                const item = weaponOf(inst.wid);
                return `[W${i + 1}] ${weaponLabel(inst)}${equippedLabel(user, inst.uid)}${s.broken ? " 💔" : ""}\n   ${statLine(s)}\n   🔨 Up: ${item.upMat} (step ${item.upStep}) • 📈 +${item.upAtk}/${item.upDef}/${item.upSpd}`;
            });
            return send(`🎒 *INV - SENJATA* (${wp.bag.length}/50)\n\n${rows.join("\n")}\n\nPakai: *.wp equip <no> r* / *.wp equip <no> l*\nLepas: *.wp unequip right* / *.wp unequip left*\nUpgrade: *.bs up w<no>*` + titleSuffix(dapetTitle));
        }
        if (["ar", "a", "armor", "baju"].includes(filter)) {
            if (!ar.bag.length) return send("🛡️ Tas armor kosong.\nBeli: *.as*" + titleSuffix(dapetTitle));
            const rows = ar.bag.map((inst, i) => {
                const s = armorStats(inst);
                const item = armorOf(inst.aid);
                return `[A${i + 1}] ${armorLabel(inst)}${ar.equipped === inst.uid ? " ✅" : ""}${s.broken ? " 💔" : ""}\n   ${armorStatLine(s)}\n   🔨 Up: ${item.upMat} (step ${item.upStep}) • 📈 +${item.upDef}/${item.upHp}/${item.upSpd}`;
            });
            return send(`🛡️ *INV - ARMOR* (${ar.bag.length}/50)\n\n${rows.join("\n")}\n\nPakai: *.armor equip <no>* • Upgrade: *.bs up a<no>*` + titleSuffix(dapetTitle));
        }
        const wRows = wp.bag.length ? wp.bag.map((inst, i) => {
            const s = weaponStats(inst);
            const item = weaponOf(inst.wid);
            return `[W${i + 1}] ${weaponLabel(inst)}${equippedLabel(user, inst.uid)}${s.broken ? " 💔" : ""}\n   ${statLine(s)} • 🔨 ${item.upMat}`;
        }).join("\n") : "Belum punya senjata.";
        const aRows = ar.bag.length ? ar.bag.map((inst, i) => {
            const s = armorStats(inst);
            const item = armorOf(inst.aid);
            return `[A${i + 1}] ${armorLabel(inst)}${ar.equipped === inst.uid ? " ✅" : ""}${s.broken ? " 💔" : ""}\n   ${armorStatLine(s)} • 🔨 ${item.upMat}`;
        }).join("\n") : "Belum punya armor.";
        const matRows = Object.keys(d.materials || {}).length
            ? [...new Set(Object.keys(d.materials).map(baseMatName))].map(k => `• ${k}: ${matTotal(d.materials, k)}x`).join("\n")
            : "Belum punya material.";
        const eq = getEquippedWeapons(user);
        const eqTxt = eq.length ? eq.map(s => `• ${s.label}: ${weaponLabel(s.inst)} (${statLine(s)})`).join("\n") : "Belum pakai senjata.";
        return send(`🎒 *INV - TOOLS & MATERIAL*\n\n⚔️ *DIPAKAI*\n${eqTxt}\n\n⚔️ *SENJATA* (${wp.bag.length}/50)\n${wRows}\n\n🛡️ *ARMOR* (${ar.bag.length}/50)\n${aRows}\n\n📦 *MATERIAL*\n${matRows}\n\n💰 Money: ${fmtNum(user.money)}\n\nPakai: *.wp equip <no> r/l* • Lepas: *.wp unequip right/left*\nUpgrade: *.bs up w1* / *.bs up a1*\nJual: *.jual wp 1* / *.jual ar 1*` + titleSuffix(dapetTitle));
    }

    if (command === "bs" || command === "blacksmith" || command === "upgrade" || command === "upg") {
        if (!sub || sub === "inv" || sub === "list" || sub === "tas") {
            const dapetTitle = claimGearTitles();
            const wRows = wp.bag.length ? wp.bag.map((inst, i) => {
                const s = weaponStats(inst);
                const item = weaponOf(inst.wid);
                return `[W${i + 1}] ${weaponLabel(inst)}${equippedLabel(user, inst.uid)}${s.broken ? " 💔 RUSAK" : ""}\n   ${statLine(s)} • 🔨 ${item.upMat}`;
            }).join("\n") : "Belum punya senjata.";
            const aRows = ar.bag.length ? ar.bag.map((inst, i) => {
                const s = armorStats(inst);
                const item = armorOf(inst.aid);
                return `[A${i + 1}] ${armorLabel(inst)}${ar.equipped === inst.uid ? " ✅" : ""}${s.broken ? " 💔 RUSAK" : ""}\n   ${armorStatLine(s)} • 🔨 ${item.upMat}`;
            }).join("\n") : "Belum punya armor. Beli: *.as*";
            return send(`🔨 *BLACKSMITH - Darius*\n_${NPC_LINES[Math.floor(Math.random() * NPC_LINES.length)]}_\n\n⚔️ *SENJATA* (${wp.bag.length}/${BAG_MAX})\n${wRows}\n\n🛡️ *ARMOR* (${ar.bag.length}/${BAG_MAX})\n${aRows}\n\n💰 Money: ${fmtNum(user.money)}\n\nUpgrade: *.bs up w1* / *.bs up a1*\nPerbaiki: *.bs repair w1* / *.bs repair a1* / *.bs repair all*\nInfo: *.bs info w1*\nJual: *.jual wp 1* / *.jual ar 1*` + titleSuffix(dapetTitle));
        }
        if (sub === "info") {
            const p = parseInvCode(args[1]);
            if (!p) return send("❌ Contoh: *.bs info w1* / *.bs info a1*");
            if (p.kind === "wp") {
                const inst = wp.bag[p.idx];
                if (!inst) return send("❌ Senjata itu gak ada. Cek: *.bs*");
                const w = weaponOf(inst.wid);
                const s = weaponStats(inst);
                const { need } = getUpgradeNeed("wp", inst);
                return send(`🔎 *${weaponLabel(inst)}* [${w.rarity}] (${w.type})\n${statLine(s)}\n🔨 Material upgrade: ${w.upMat} (step ${w.upStep})\n📈 Naik per +1: ATK +${w.upAtk} / DEF +${w.upDef} / SPD +${w.upSpd}\n\n💰 Harga jual: ${fmtNum(sellPrice(inst))} Money\n🔧 Biaya perbaikan: ${fmtNum(repairCost(inst))} Money\n${need ? `🔨 Upgrade +${(inst.upg || 0) + 1}: ${fmtNum(need.cost)} Money + ${need.mats.map(([n, q]) => `${n} x${q} (punya ${matTotal(d.materials, n)})`).join(", ")}, peluang ${Math.round(need.rate * 100)}%` : "✨ Sudah maksimal"}`);
            } else {
                const inst = ar.bag[p.idx];
                if (!inst) return send("❌ Armor itu gak ada. Cek: *.bs*");
                const a = armorOf(inst.aid);
                const s = armorStats(inst);
                const { need } = getUpgradeNeed("armor", inst);
                return send(`🔎 *${armorLabel(inst)}* [${a.rarity}] (${a.type})\n${armorStatLine(s)}\n🔨 Material upgrade: ${a.upMat} (step ${a.upStep})\n📈 Naik per +1: DEF +${a.upDef} / HP +${a.upHp} / SPD +${a.upSpd}\n\n💰 Harga jual: ${fmtNum(sellPriceArmor(inst))} Money\n🔧 Biaya perbaikan: ${fmtNum(repairCostArmor(inst))} Money\n${need ? `🔨 Upgrade +${(inst.upg || 0) + 1}: ${fmtNum(need.cost)} Money + ${need.mats.map(([n, q]) => `${n} x${q} (punya ${matTotal(d.materials, n)})`).join(", ")}, peluang ${Math.round(need.rate * 100)}%` : "✨ Sudah maksimal"}`);
            }
        }
        if (sub === "repair" || sub === "perbaiki") {
            const target = String(args[1] || "").toLowerCase();
            if (target === "all") {
                const wList = wp.bag.filter(i => i.dur < weaponOf(i.wid).dur);
                const aList = ar.bag.filter(i => i.dur < armorOf(i.aid).dur);
                if (!wList.length && !aList.length) return send("✅ Gak ada yang perlu diperbaiki.");
                const total = wList.reduce((a, i) => a + repairCost(i), 0) + aList.reduce((a, i) => a + repairCostArmor(i), 0);
                if (!hasMoney(user, total)) return send(`❌ Money kurang!\nButuh: ${fmtNum(total)}\nMoney kamu: ${fmtNum(user.money)}`);
                subMoney(user, total);
                for (const i of wList) i.dur = weaponOf(i.wid).dur;
                for (const i of aList) i.dur = armorOf(i.aid).dur;
                save();
                return send(`🔧 ${wList.length + aList.length} item diperbaiki.\n💰 -${fmtNum(total)} Money (sisa ${fmtNum(user.money)})`);
            }
            const p = parseInvCode(args[1]);
            if (!p) return send("❌ Contoh: *.bs repair w1* / *.bs repair a1* / *.bs repair all*");
            if (p.kind === "wp") {
                const inst = wp.bag[p.idx];
                if (!inst) return send("❌ Senjata itu gak ada. Cek: *.bs*");
                if (inst.dur >= weaponOf(inst.wid).dur) return send("✅ Senjata itu masih penuh.");
                const cost = repairCost(inst);
                if (!hasMoney(user, cost)) return send(`❌ Money kurang! Butuh ${fmtNum(cost)}, punya ${fmtNum(user.money)}`);
                subMoney(user, cost); inst.dur = weaponOf(inst.wid).dur; save();
                return send(`🔧 ${weaponLabel(inst)} diperbaiki.\n💰 -${fmtNum(cost)} Money (sisa ${fmtNum(user.money)})`);
            } else {
                const inst = ar.bag[p.idx];
                if (!inst) return send("❌ Armor itu gak ada. Cek: *.bs*");
                if (inst.dur >= armorOf(inst.aid).dur) return send("✅ Armor itu masih penuh.");
                const cost = repairCostArmor(inst);
                if (!hasMoney(user, cost)) return send(`❌ Money kurang! Butuh ${fmtNum(cost)}, punya ${fmtNum(user.money)}`);
                subMoney(user, cost); inst.dur = armorOf(inst.aid).dur; save();
                return send(`🔧 ${armorLabel(inst)} diperbaiki.\n💰 -${fmtNum(cost)} Money (sisa ${fmtNum(user.money)})`);
            }
        }
        if (sub === "up" || sub === "upgrade" || sub === "upg") {
            const p = parseInvCode(args[1]);
            if (!p) return send("❌ Contoh: *.bs up w1* / *.bs up a1*\nCek list: *.bs*");
            const confirm = String(args[2] || "").toLowerCase();
            const isArmor = p.kind === "armor";
            const inst = isArmor ? ar.bag[p.idx] : wp.bag[p.idx];
            if (!inst) return send(`❌ ${isArmor ? "Armor" : "Senjata"} itu gak ada. Cek: *.bs*`);
            const label = isArmor ? armorLabel(inst) : weaponLabel(inst);
            const { target, need } = getUpgradeNeed(isArmor ? "armor" : "wp", inst);
            if (!need) return send(`✨ *${label}* udah mentok di +${MAX_UPG}.`);
            const matRows = need.mats.map(([n, q]) => `${matTotal(d.materials, n) >= q ? "✅" : "❌"} ${n}: ${matTotal(d.materials, n)}/${q}`);
            const moneyOk = hasMoney(user, need.cost);
            const matOk = need.mats.every(([n, q]) => matTotal(d.materials, n) >= q);
            const code = isArmor ? `a${p.idx + 1}` : `w${p.idx + 1}`;
            if (confirm !== "ya") {
                const before = isArmor ? armorStats(inst) : weaponStats(inst);
                const after = isArmor ? armorStats({ ...inst, upg: target }) : weaponStats({ ...inst, upg: target });
                const beforeTxt = isArmor ? armorStatLine(before) : statLine(before);
                const afterTxt = isArmor ? armorStatLine(after) : statLine(after);
                const upTxt = isArmor ? `DEF +${armorOf(inst.aid).upDef} / HP +${armorOf(inst.aid).upHp} / SPD +${armorOf(inst.aid).upSpd} per +1` : `ATK +${weaponOf(inst.wid).upAtk} / DEF +${weaponOf(inst.wid).upDef} / SPD +${weaponOf(inst.wid).upSpd} per +1`;
                return send(`🔨 *UPGRADE ${label} -> +${target}*\n\n${beforeTxt}\n↓\n${afterTxt}\n\n📈 Naik per level: ${upTxt}\n\n${moneyOk ? "✅" : "❌"} Money: ${fmtNum(user.money)}/${fmtNum(need.cost)}\n${matRows.join("\n")}\n\n🎲 Peluang berhasil: *${Math.round(need.rate * 100)}%*\n⚠️ Kalau gagal, money & material tetap habis.\n\nLanjut? Ketik *.bs up ${code} ya*`);
            }
            if (!moneyOk || !matOk) return send(`❌ Money atau material belum cukup!\n\n${moneyOk ? "✅" : "❌"} Money: ${fmtNum(user.money)}/${fmtNum(need.cost)}\n${matRows.join("\n")}`);
            subMoney(user, need.cost);
            for (const [n, q] of need.mats) removeMatTotal(d.materials, n, q);
            if (Math.random() < need.rate) {
                inst.upg = target;
                save();
                const s = isArmor ? armorStats(inst) : weaponStats(inst);
                const line = isArmor ? armorStatLine(s) : statLine(s);
                return send(`✨ *UPGRADE BERHASIL!* ✨\n\n${isArmor ? armorLabel(inst) : weaponLabel(inst)}\n${line}\n\n💰 Sisa Money: ${fmtNum(user.money)}`);
            }
            save();
            return send(`💥 *UPGRADE GAGAL...*\n\n${label} tetap di +${inst.upg || 0}.\nMoney dan material kamu habis.\n\n💰 Sisa Money: ${fmtNum(user.money)}`);
        }
        return send("❓ Blacksmith: *.bs* (list), *.bs up w1 / a1*, *.bs repair w1 / a1 / all*, *.bs info w1*");
    }

    if (command === "jual" || command === "sell") {
        let kind = parseJualKind(args[0]);
        let idx;
        if (!kind && /^\d+$/.test(String(args[0] || ""))) {
            kind = "wp";
            idx = parseInt(args[0]) - 1;
        } else {
            idx = parseInt(args[1]) - 1;
        }
        if (!kind || isNaN(idx)) return send("❌ Contoh: *.jual wp 1* (jual senjata) / *.jual ar 1* (jual armor)\nCek list: *.bs*");
        if (kind === "wp") {
            const inst = wp.bag[idx];
            if (!inst) return send("❌ Nomor senjata gak ada. Cek: *.bs*");
            if (isWeaponEquipped(user, inst.uid)) return send(`❌ Senjata itu lagi dipakai (${wp.equippedRight === inst.uid ? "kanan" : "kiri"}). Lepas dulu: *.wp unequip ${wp.equippedRight === inst.uid ? "right" : "left"}*`);
            const price = sellPrice(inst);
            const label = weaponLabel(inst);
            wp.bag.splice(idx, 1);
            addMoney(user, price); save();
            return send(`💰 Kamu jual ${label}\n+${fmtNum(price)} Money (total ${fmtNum(user.money)})`);
        } else {
            const inst = ar.bag[idx];
            if (!inst) return send("❌ Nomor armor gak ada. Cek: *.bs*");
            if (ar.equipped === inst.uid) return send("❌ Armor itu lagi dipakai. Lepas dulu: *.armor lepas*");
            const price = sellPriceArmor(inst);
            const label = armorLabel(inst);
            ar.bag.splice(idx, 1);
            addMoney(user, price); save();
            return send(`💰 Kamu jual ${label}\n+${fmtNum(price)} Money (total ${fmtNum(user.money)})`);
        }
    }

    if (command === "shopm" || command === "materialshop") {
        if (!sub || sub === "list") {
            const rows = Object.keys(MATERIAL_PRICE).map((name, i) => {
                const punya = matTotal(d.materials, name);
                return `[${i + 1}] 📦 ${name}\n   💰 ${fmtNum(MATERIAL_PRICE[name])} Money / pcs  •  Punya: ${punya}x\n   Beli: \`.shopm buy ${i + 1} 1\``;
            });
            return send(`📦 *TOKO MATERIAL*\n_Beli material buat upgrade, gak perlu nunggu drop._\n\n${rows.join("\n\n")}\n\n💰 Money kamu: ${fmtNum(user.money)}\n\nBeli: *.shopm buy <no/nama> [jml]*\nContoh: *.shopm buy tulang 5* / *.shopm buy 1 10*`);
        }
        if (["beli", "buy"].includes(sub)) {
            const qRaw = args.slice(1).join(" ").trim();
            if (!qRaw) return send("❌ Contoh: *.shopm buy tulang 5*");
            let nameQ = qRaw, qty = 1;
            const mq = qRaw.match(/^(.*)\s+(\d+)$/);
            if (mq) { nameQ = mq[1].trim(); qty = parseInt(mq[2]); }
            let matName = null;
            if (/^\d+$/.test(nameQ)) {
                matName = Object.keys(MATERIAL_PRICE)[parseInt(nameQ) - 1];
            } else {
                const s = nameQ.toLowerCase().replace(/[^a-z0-9]/g, "");
                matName = Object.keys(MATERIAL_PRICE).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, "") === s || k.toLowerCase().includes(nameQ.toLowerCase()));
            }
            if (!matName) return send(`❌ Material "${nameQ}" gak ada.\nCek: *.shopm*`);
            const total = MATERIAL_PRICE[matName] * qty;
            if (!hasMoney(user, total)) return send(`❌ Money kurang!\nButuh: ${fmtNum(total)} Money\nMoney kamu: ${fmtNum(user.money)}`);
            subMoney(user, total);
            d.materials[matName] = (d.materials[matName] || 0) + qty;
            if (d.materials[matName] > 99) {
                const totalMat = matTotal(d.materials, matName);
                for (const k of Object.keys(d.materials)) if (baseMatName(k) === matName) delete d.materials[k];
                let sisa = totalMat, idx = 1;
                while (sisa > 0) { const q = Math.min(sisa, 99); d.materials[idx === 1 ? matName : matName + " #" + idx] = q; sisa -= q; idx++; }
            }
            save();
            return send(`✅ Beli ${matName} x${qty}\n💰 -${fmtNum(total)} Money (sisa ${fmtNum(user.money)})\n📦 Sekarang punya: ${matTotal(d.materials, matName)}x\n\nUpgrade: *.bs up w1*`);
        }
        return send("❓ Perintah: *.shopm*, *.shopm buy <no/nama> [jml]*");
    }

    if (command === "as" || command === "armorshop") {
        const rot = getShopRotation();
        if (["beli", "buy"].includes(sub)) {
            const w = rot.armors[parseInt(args[1]) - 1];
            if (!w) return send(`❌ Nomor armor gak ada di stok kali ini.\nStok ganti tiap 15 menit. Cek: *.as*`);
            if (w.stock <= 0) return send(`❌ *${w.name}* udah HABIS! Diborong orang lain. Tunggu ${formatSisaRotasi(rot.expiresInMs)} lagi.`);
            if (ar.bag.length + 1 > BAG_MAX) return send(`❌ Tas armor penuh! Maks ${BAG_MAX}.`);
            const total = toBig(w.price);
            if (!hasMoney(user, total)) return send(`❌ Money kurang!\nButuh: ${fmtNum(total)}\nMoney kamu: ${fmtNum(user.money)}`);
            if (!takeShopStock("armor", w.id)) return send(`❌ Keduluan! *${w.name}* baru aja dibeli orang lain.`);
            subMoney(user, total);
            ar.bag.push({ uid: ar.nextUid++, aid: w.id, upg: 0, dur: w.dur });
            save();
            let tArmor = null;
            try { tArmor = checkArmorTitle(user, w); if (tArmor) save(); } catch {}
            return send(`✅ Beli 1x ${RARITY_EMOJI[w.rarity]} *${w.name}*\n💰 -${fmtNum(total)} Money (sisa ${fmtNum(user.money)})\n📦 Stok toko: 0/1 (habis buat semua orang)\n\nPakai: *.armor equip ${ar.bag.length}*` + (tArmor ? `\n\n${titleNotif(tArmor)}` : ""));
        }
        if (!sub || sub === "list" || sub === "shop" || sub === "toko") {
            const dapetTitle = claimGearTitles();
            const rows = rot.armors.map((a, i) => `[${i + 1}] ${RARITY_EMOJI[a.rarity]} *${a.name}* [${a.rarity}]\n   🛡️ ${a.def}  ❤️ +${a.hp} HP  💨 ${a.spd}  🔧 ${a.dur}\n   💰 ${fmtNum(a.price)} Money  •  📦 Stok: ${a.stock}/1${a.stock <= 0 ? " ❌ HABIS" : ""}`);
            return send(`🛡️ *TOKO ARMOR*\n_Stok ngacak tiap 15 menit, sikat kalau ada yang bagus!_\n\n${rows.join("\n\n")}\n\n💰 Money kamu: ${fmtNum(user.money)}\n🔄 Ganti stok dalam: ${formatSisaRotasi(rot.expiresInMs)}\n\nBeli: *.as beli <no>*\nTas: *.armor*  •  Jual: *.jual ar <no>*` + titleSuffix(dapetTitle));
        }
        return send("❓ Perintah toko armor: *.as*, *.as beli <no>*");
    }

    if (command === "armor") {
        if (!sub || ["tas", "bag", "list", "listtas", "inv"].includes(sub)) {
            const dapetTitle = claimGearTitles();
            if (!ar.bag.length) return send("🛡️ Tas armor kosong.\nBeli di toko: *.as*" + titleSuffix(dapetTitle));
            const rows = ar.bag.map((inst, i) => {
                const s = armorStats(inst);
                const item = armorOf(inst.aid);
                return `[${i + 1}] ${armorLabel(inst)}${ar.equipped === inst.uid ? " ✅ (dipakai)" : ""}${s.broken ? " 💔 RUSAK" : ""}\n   ${armorStatLine(s)} • 🔨 ${item.upMat}`;
            });
            return send(`🛡️ *TAS ARMOR* (${ar.bag.length}/${BAG_MAX})\n\n${rows.join("\n\n")}\n\nPakai: *.armor equip <no>*  •  Lepas: *.armor lepas*\nInfo: *.bs info a<no>*  •  Perbaiki: *.bs repair a<no>*  •  Toko: *.as*\nRename: *.armor rename <no> <nama baru>* (½ harga armor)` + titleSuffix(dapetTitle));
        }
        if (sub === "rename" || sub === "namain") {
            const no = parseInt(args[1]);
            const inst = ar.bag[no - 1];
            if (!no || !inst) return send("❌ Nomor gak ada.\nContoh: *.armor rename 1 Hama*");
            const namaBaruRaw = args.slice(2).join(" ").trim();
            if (!namaBaruRaw) return send(`❌ Nama baru nya mana?\nContoh: *.armor rename ${no} Hama*\nBiaya: ${fmtNum(renameCostArmor(inst))} Money (½ harga armor)`);
            if (["reset", "default", "asli"].includes(namaBaruRaw.toLowerCase())) {
                delete inst.name; delete inst.customName;
                user._lastTitleCheck = Date.now() + 10000;
                save();
                return send(`🔄 Nama dibalikin ke asli!\n🛡️ ${armorLabel(inst)} (GRATIS)`);
            }
            if (namaBaruRaw.length > 20) return send("❌ Nama kepanjangan, max 20 huruf.");
            if (/[<>@\n]/.test(namaBaruRaw)) return send("❌ Nama gak boleh ada karakter aneh.");
            const namaAsli = armorOf(inst.aid).name;
            if (namaBaruRaw.toLowerCase() === namaAsli.toLowerCase()) return send("❌ Itu nama asli nya, gak perlu rename.");
            if ((inst.name || inst.customName) === namaBaruRaw) return send("❌ Nama nya udah itu.");
            const cost = renameCostArmor(inst);
            const confirm = String(args[args.length - 1] || "").toLowerCase();
            if (confirm !== "ya") {
                return send(`✏️ *RENAME ARMOR?*\n\n🛡️ ${armorLabel(inst)} -> *${namaBaruRaw}*\n💰 Biaya: ${fmtNum(cost)} Money (½ harga ${namaAsli})\n💰 Money kamu: ${fmtNum(user.money)}\n\nLanjut? Ketik *.armor rename ${no} ${namaBaruRaw} ya*`);
            }
            const namaBaru = args.slice(2, -1).join(" ").trim();
            if (!namaBaru) return send("❌ Nama nya kehapus pas konfirmasi, ulangi tanpa 'ya'.");
            if (!hasMoney(user, cost)) return send(`❌ Money kurang!\nButuh: ${fmtNum(cost)}\nMoney kamu: ${fmtNum(user.money)}`);
            subMoney(user, cost);
            inst.name = namaBaru;
            user._lastTitleCheck = Date.now() + 10000;
            save();
            return send(`✏️ *RENAME BERHASIL!*\n\n🛡️ ${namaAsli} -> *${namaBaru}*\n💰 -${fmtNum(cost)} Money (sisa ${fmtNum(user.money)})\nStats tetep sama, cuma nama yang ganti.\n\nBalikin: *.armor rename ${no} reset* (GRATIS)`);
        }
        if (["equip", "pakai"].includes(sub)) {
            const inst = ar.bag[parseInt(args[1]) - 1];
            if (!inst) return send("❌ Nomor tas armor gak ada. Cek: *.armor*");
            ar.equipped = inst.uid;
            save();
            return send(`✅ Sekarang kamu pakai ${armorLabel(inst)}\n${armorStatLine(armorStats(inst))}${inst.dur <= 0 ? "\n\n💔 Armor ini rusak! Perbaiki dulu." : ""}`);
        }
        if (["lepas", "unequip"].includes(sub)) {
            ar.equipped = null;
            save();
            return send("✅ Armor dilepas.");
        }
        if (sub === "info") {
            const inst = ar.bag[parseInt(args[1]) - 1];
            if (!inst) return send("❌ Nomor tas armor gak ada. Cek: *.armor*");
            const a = armorOf(inst.aid);
            const s = armorStats(inst);
            const { need } = getUpgradeNeed("armor", inst);
            return send(`🔎 *${armorLabel(inst)}* [${a.rarity}] (${a.type})\n${armorStatLine(s)}\n🔨 Up: ${a.upMat} (step ${a.upStep})\n\n💰 Harga jual: ${fmtNum(sellPriceArmor(inst))} Money\n🔧 Biaya perbaikan: ${fmtNum(repairCostArmor(inst))} Money\n✏️ Biaya rename: ${fmtNum(renameCostArmor(inst))} Money (½ harga)\n${need ? `🔨 Next: ${fmtNum(need.cost)} Money + ${need.mats.map(([n, q]) => `${n} x${q}`).join(", ")}` : "✨ Max"}`);
        }
        if (["repair", "perbaiki"].includes(sub)) return send(`Pindah ke Blacksmith ya!\n*.bs repair a${args[1] || "1"}*`);
        if (["jual", "sell"].includes(sub)) return send(`Pindah ke: *.jual ar ${args[1] || "1"}*`);
        if (["beli", "buy"].includes(sub)) return send(`Toko armor pindah ke: *.as*\nContoh: *.as beli ${args[1] || "1"}*`);
        return send("❓ Perintah armor: *.armor* (tas), *.armor equip <no>*, *.armor lepas*, *.armor rename <no> <nama>*, *.as* (toko)");
    }

    if (command === "ws" || command === "weaponshop") {
        const rot = getShopRotation();
        if (!sub || sub === "list") {
            const dapetTitle = claimGearTitles();
            const rows = rot.weapons.map((w, i) => `[${i + 1}] ${RARITY_EMOJI[w.rarity]} *${w.name}* [${w.rarity}]\n   ⚔️ ${w.atk}  🛡️ ${w.def}  💨 ${w.spd}  🔧 ${w.dur}\n   💰 ${fmtNum(w.price)} Money  •  📦 Stok: ${w.stock}/1${w.stock <= 0 ? " ❌ HABIS" : ""}  •  jual ${fmtNum(Math.floor(Number(toBig(w.price)) * 0.2))}`);
            return send(`🏪 *TOKO SENJATA*\n_Stok ngacak tiap 15 menit, sikat kalau ada yang bagus!_\n\n${rows.join("\n\n")}\n\n💰 Money kamu: ${fmtNum(user.money)}\n🔄 Ganti stok dalam: ${formatSisaRotasi(rot.expiresInMs)}\n\nBeli: *.ws beli <no>*\nJual: *.jual wp <no_tas>*  (cek tas: *.wp*)\nNgobrol: *.ws bicara*  •  Armor: *.as*  •  Material: *.shopm*` + titleSuffix(dapetTitle));
        }
        if (["beli", "buy"].includes(sub)) {
            const w = rot.weapons[parseInt(args[1]) - 1];
            if (!w) return send(`❌ Nomor senjata gak ada di stok kali ini.\nStok ganti tiap 15 menit. Cek: *.ws*`);
            if (w.stock <= 0) return send(`❌ *${w.name}* udah HABIS! Diborong orang lain. Tunggu ${formatSisaRotasi(rot.expiresInMs)} lagi.`);
            if (wp.bag.length + 1 > BAG_MAX) return send(`❌ Tas penuh! Maksimal ${BAG_MAX} senjata.`);
            const total = toBig(w.price);
            if (!hasMoney(user, total)) return send(`❌ Money kurang!\nButuh: ${fmtNum(total)}\nMoney kamu: ${fmtNum(user.money)}`);
            if (!takeShopStock("weapon", w.id)) return send(`❌ Keduluan! *${w.name}* baru aja dibeli orang lain.`);
            subMoney(user, total);
            wp.bag.push({ uid: wp.nextUid++, wid: w.id, upg: 0, dur: w.dur });
            save();
            let tWeapon = null;
            try { tWeapon = checkWeaponTitle(user, w); if (tWeapon) save(); } catch {}
            return send(`✅ Beli 1x ${RARITY_EMOJI[w.rarity]} *${w.name}*\n💰 -${fmtNum(total)} Money (sisa ${fmtNum(user.money)})\n📦 Stok toko: 0/1 (habis buat semua orang)\n\nPakai: *.wp equip ${wp.bag.length} r*` + (tWeapon ? `\n\n${titleNotif(tWeapon)}` : ""));
        }
        if (["jual", "sell"].includes(sub)) {
            return send(`Pindah ke: *.jual wp ${args[1] || "1"}*`);
        }
        if (["bicara", "talk", "sapa"].includes(sub)) return send(`🧔 *Darius:*\n${NPC_LINES[Math.floor(Math.random() * NPC_LINES.length)]}`);
        return send("❓ Perintah toko: *.ws*, *.ws beli <no>*, *.jual wp <no>*, *.ws bicara*");
    }

    if (command === "wp" || command === "weapon") {
        if (!sub || sub === "tas" || sub === "list") {
            const dapetTitle = claimGearTitles();
            if (!wp.bag.length) return send("🎒 Tas senjata kosong.\nBeli di toko: *.ws*" + titleSuffix(dapetTitle));
            const rows = wp.bag.map((inst, i) => {
                const s = weaponStats(inst);
                const item = weaponOf(inst.wid);
                return `[${i + 1}] ${weaponLabel(inst)}${equippedLabel(user, inst.uid)}${s.broken ? " 💔 RUSAK" : ""}\n   ${statLine(s)} • 🔨 ${item.upMat}`;
            });
            const eq = getEquippedWeapons(user);
            const eqTxt = eq.length
                ? eq.map(s => `• ${s.label} (🖐️ ${s.side === "right" ? "Kanan" : "Kiri"}): ${weaponLabel(s.inst)} (${statLine(s)})`).join("\n")
                : "Belum pakai senjata.";
            const combined = getEquipped(user);
            const combinedTxt = combined ? `\n⚔️ Total gabungan: ${statLine(combined)}${combined.dual ? " (DUAL WIELD ⚔️⚔️)" : ""}` : "";
            const armorNow = getEquippedArmor(user);
            const armorTxt = armorNow ? `\n\n🛡️ Armor dipakai: ${armorLabel(armorNow.inst)} (${armorStatLine(armorNow)})` : `\n\n🛡️ Armor: belum pakai (cek: *.armor*)`;
            return send(`🎒 *TAS SENJATA* (${wp.bag.length}/${BAG_MAX})\n\n⚔️ *DIPAKAI*\n${eqTxt}${combinedTxt}\n\n${rows.join("\n\n")}${armorTxt}\n\nPakai: *.wp equip <no> r/l* • Lepas: *.wp unequip right/left*\nUpgrade: *.bs up w<no>* • Info: *.bs info w<no>*\nRename: *.wp rename <no> <nama>* (½ harga)` + titleSuffix(dapetTitle));
        }
        if (sub === "rename" || sub === "namain") {
            const no = parseInt(args[1]);
            const inst = wp.bag[no - 1];
            if (!no || !inst) return send("❌ Nomor gak ada.\nContoh: *.wp rename 1 Hama*");
            const namaBaruRaw = args.slice(2).join(" ").trim();
            if (!namaBaruRaw) return send(`❌ Nama baru nya mana?\nContoh: *.wp rename ${no} Hama*\nBiaya: ${fmtNum(renameCostWeapon(inst))} Money (½ harga senjata)`);
            if (["reset", "default", "asli"].includes(namaBaruRaw.toLowerCase())) {
                delete inst.name; delete inst.customName;
                user._lastTitleCheck = Date.now() + 10000;
                save();
                return send(`🔄 Nama dibalikin ke asli!\n⚔️ ${weaponLabel(inst)} (GRATIS)`);
            }
            if (namaBaruRaw.length > 20) return send("❌ Nama kepanjangan, max 20 huruf.");
            if (/[<>@\n]/.test(namaBaruRaw)) return send("❌ Nama gak boleh ada karakter aneh.");
            const namaAsli = weaponOf(inst.wid).name;
            if (namaBaruRaw.toLowerCase() === namaAsli.toLowerCase()) return send("❌ Itu nama asli nya, gak perlu rename.");
            if ((inst.name || inst.customName) === namaBaruRaw) return send("❌ Nama nya udah itu.");
            const cost = renameCostWeapon(inst);
            const confirm = String(args[args.length - 1] || "").toLowerCase();
            if (confirm !== "ya") {
                return send(`✏️ *RENAME SENJATA?*\n\n⚔️ ${weaponLabel(inst)} -> *${namaBaruRaw}*\n💰 Biaya: ${fmtNum(cost)} Money (½ harga ${namaAsli})\n💰 Money kamu: ${fmtNum(user.money)}\n\nLanjut? Ketik *.wp rename ${no} ${namaBaruRaw} ya*`);
            }
            const namaBaru = args.slice(2, -1).join(" ").trim();
            if (!namaBaru) return send("❌ Nama nya kehapus pas konfirmasi, ulangi tanpa 'ya'.");
            if (!hasMoney(user, cost)) return send(`❌ Money kurang!\nButuh: ${fmtNum(cost)}\nMoney kamu: ${fmtNum(user.money)}`);
            subMoney(user, cost);
            inst.name = namaBaru;
            user._lastTitleCheck = Date.now() + 10000;
            save();
            return send(`✏️ *RENAME BERHASIL!*\n\n⚔️ ${namaAsli} -> *${namaBaru}*\n💰 -${fmtNum(cost)} Money (sisa ${fmtNum(user.money)})\nStats tetep sama, cuma nama yang ganti.\n\nBalikin: *.wp rename ${no} reset* (GRATIS)`);
        }
        if (["equip", "pakai"].includes(sub)) {
            const no = parseInt(args[1]);
            const side = parseSide(args[2]) || "right";
            const inst = wp.bag[no - 1];
            if (!inst) return send("❌ Nomor tas senjata gak ada. Cek: *.wp*");
            if (side === "right") { if (wp.equippedLeft === inst.uid) wp.equippedLeft = null; wp.equippedRight = inst.uid; }
            else { if (wp.equippedRight === inst.uid) wp.equippedRight = null; wp.equippedLeft = inst.uid; }
            save();
            return send(`✅ Sekarang kamu pakai ${weaponLabel(inst)} di ${side === "right" ? "kanan" : "kiri"}\n${statLine(weaponStats(inst))}${inst.dur <= 0 ? "\n\n💔 Senjata ini rusak! Perbaiki dulu." : ""}`);
        }
        if (["unequip", "lepas"].includes(sub)) {
            const side = parseSide(args[1]);
            if (side === "right") wp.equippedRight = null;
            else if (side === "left") wp.equippedLeft = null;
            else { wp.equippedRight = null; wp.equippedLeft = null; }
            save();
            return send("✅ Senjata dilepas.");
        }
        if (sub === "info") {
            const inst = wp.bag[parseInt(args[1]) - 1];
            if (!inst) return send("❌ Nomor tas senjata gak ada. Cek: *.wp*");
            const w = weaponOf(inst.wid);
            const s = weaponStats(inst);
            const { need } = getUpgradeNeed("wp", inst);
            return send(`🔎 *${weaponLabel(inst)}* [${w.rarity}] (${w.type})\n${statLine(s)}\n🔨 Up: ${w.upMat} (step ${w.upStep})\n\n💰 Harga jual: ${fmtNum(sellPrice(inst))} Money\n🔧 Biaya perbaikan: ${fmtNum(repairCost(inst))} Money\n✏️ Biaya rename: ${fmtNum(renameCostWeapon(inst))} Money (½ harga)\n${need ? `🔨 Next: ${fmtNum(need.cost)} Money + ${need.mats.map(([n, q]) => `${n} x${q}`).join(", ")}` : "✨ Max"}`);
        }
        if (["repair", "perbaiki"].includes(sub)) return send(`Pindah ke Blacksmith ya!\n*.bs repair w${args[1] || "1"}*`);
        if (["jual", "sell"].includes(sub)) return send(`Pindah ke: *.jual wp ${args[1] || "1"}*`);
        if (["beli", "buy"].includes(sub)) return send(`Toko senjata pindah ke: *.ws*\nContoh: *.ws beli ${args[1] || "1"}*`);
        return send("❓ Perintah wp: *.wp* (tas), *.wp equip <no> r/l*, *.wp unequip right/left*, *.wp rename <no> <nama>*, *.ws* (toko)");
    }
}