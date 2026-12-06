// commands/title.js
const toBig = (v) => {
    try {
        if (typeof v === "bigint") return v;
        if (v == null || v === "") return 0n;
        let s = String(v).trim();
        if (s.includes("e") || s.includes("E")) {
            const [mant, exp] = s.toLowerCase().split("e");
            const expN = parseInt(exp);
            const digits = mant.replace("-", "").replace(".", "");
            const dotPos = mant.includes(".") ? mant.split(".")[1].length : 0;
            const val = BigInt(digits + "0".repeat(Math.max(0, expN - dotPos)));
            return mant.startsWith("-") ? -val : val;
        }
        return BigInt(s.replace(/[^0-9-]/g, "") || "0");
    } catch { return 0n; }
};

export const TITLES = {
    LEVEL_50: "⭐ Level 50 Veteran",
    LEVEL_100: "💯 Level 100 Legend",
    LEVEL_500: "🔥 Level 500 Elite",
    LEVEL_1000: "👑 Level 1000 Dewa",
    LEVEL_5000: "🌌 Level 5000 Beyond",
    LEVEL_MAX: "🏆 MAX LEVEL 10000",

    MONEY_0: "💸 Brokeless",
    MONEY_1E9: "💰 Miliarder",
    MONEY_1E12: "💰 Triliuner",
    MONEY_1E15: "👑 Kuadriliuner",
    MONEY_1E18: "👑 Kuintiliuner",
    MONEY_1E21: "👑 Sekstiliuner",
    MONEY_1E24: "👑 Septiliuner",
    MONEY_1E30: "👑 Noniliuner",
    MONEY_1E33: "👑 Desiliuner",

    LEGEND_FISH: (n) => `🌊 Legendary Fisher - ${n}`,
    MYTHIC_FISH: (n) => `👑 Mythic Hunter - ${n}`,
    SECRET_FISH: (n) => `⚫ Secret Fisher - ${n}`,

    LEGEND_WEAPON: (n) => `🟡 Legendary Weapon Owner - ${n}`,
    MYTHIC_WEAPON: (n) => `🔴 Mythic Weapon Owner - ${n}`,
    SECRET_WEAPON: (n) => `⚫ Secret Weapon Owner - ${n}`,

    LEGEND_ARMOR: (n) => `🟡 Legendary Armor Owner - ${n}`,
    MYTHIC_ARMOR: (n) => `🔴 Mythic Armor Owner - ${n}`,
    SECRET_ARMOR: (n) => `⚫ Secret Armor Owner - ${n}`,
};

// FIX: Cegah spam title karena rename. Title disimpan pake nama ASLI, bukan custom.
export function giveTitle(user, tag) {
    if (!user.nametags) user.nametags = [];
    if (user.nametags.includes(tag)) return false;
    const base = String(tag).split(" - ")[0];
    if (base.includes("Weapon Owner") || base.includes("Armor Owner") || base.includes("Fisher") || base.includes("Hunter")) {
        if (user.nametags.some(t => String(t).split(" - ")[0] === base)) return false;
    }
    user.nametags.push(tag);
    return true;
}

export function titleNotif(tag) {
    return `*[New title unlocked: ${tag}]*`;
}

export function normalizeRarity(raw) {
    const s = String(raw || "").toLowerCase();
    if (!s) return "";
    if (s.includes("secret")) return "Secret";
    if (s.includes("mythic")) return "Mythic";
    if (s.includes("legend")) return "Legendary";
    if (s.includes("epic")) return "Epic";
    if (s.includes("rare")) return "Rare";
    if (s.includes("common")) return "Common";
    return String(raw || "");
}

export function cleanGearName(name) {
    return String(name || "").replace(/\s*\+\d+\s*$/, "").trim() || "Senjata";
}

export function checkLevelTitle(user) {
    const lv = Number(user.level || 1);
    let tag = null;
    if (lv >= 10000) tag = TITLES.LEVEL_MAX;
    else if (lv >= 5000) tag = TITLES.LEVEL_5000;
    else if (lv >= 1000) tag = TITLES.LEVEL_1000;
    else if (lv >= 500) tag = TITLES.LEVEL_500;
    else if (lv >= 100) tag = TITLES.LEVEL_100;
    else if (lv >= 50) tag = TITLES.LEVEL_50;
    if (tag && giveTitle(user, tag)) return tag;
    return null;
}

export function checkMoneyTitle(user, totalWealth = null) {
    const m = totalWealth != null ? toBig(totalWealth) : toBig(user.money || 0);
    if (m === 0n) {
        if (giveTitle(user, TITLES.MONEY_0)) return TITLES.MONEY_0;
        return null;
    }
    let tag = null;
    if (m >= 10n ** 33n) tag = TITLES.MONEY_1E33;
    else if (m >= 10n ** 30n) tag = TITLES.MONEY_1E30;
    else if (m >= 10n ** 24n) tag = TITLES.MONEY_1E24;
    else if (m >= 10n ** 21n) tag = TITLES.MONEY_1E21;
    else if (m >= 10n ** 18n) tag = TITLES.MONEY_1E18;
    else if (m >= 10n ** 15n) tag = TITLES.MONEY_1E15;
    else if (m >= 10n ** 12n) tag = TITLES.MONEY_1E12;
    else if (m >= 10n ** 9n) tag = TITLES.MONEY_1E9;
    if (tag && giveTitle(user, tag)) return tag;
    return null;
}

export function checkFishTitle(user, fishName, rarity) {
    const r = normalizeRarity(rarity);
    const name = cleanGearName(fishName);
    let tag = null;
    if (r === "Secret") tag = TITLES.SECRET_FISH(name);
    else if (r === "Mythic") tag = TITLES.MYTHIC_FISH(name);
    else if (r === "Legendary") tag = TITLES.LEGEND_FISH(name);
    if (!tag) return null;
    if (giveTitle(user, tag)) return tag;
    return null;
}

export function checkWeaponTitle(user, weapon) {
    if (!weapon) return null;
    const rarity = normalizeRarity(weapon.rarity);
    const name = cleanGearName(weapon.name);
    let tag = null;
    if (rarity === "Secret") tag = TITLES.SECRET_WEAPON(name);
    else if (rarity === "Mythic") tag = TITLES.MYTHIC_WEAPON(name);
    else if (rarity === "Legendary") tag = TITLES.LEGEND_WEAPON(name);
    if (!tag) return null;
    if (giveTitle(user, tag)) return tag;
    return null;
}

export function checkArmorTitle(user, armor) {
    if (!armor) return null;
    const rarity = normalizeRarity(armor.rarity);
    const name = cleanGearName(armor.name);
    let tag = null;
    if (rarity === "Secret") tag = TITLES.SECRET_ARMOR(name);
    else if (rarity === "Mythic") tag = TITLES.MYTHIC_ARMOR(name);
    else if (rarity === "Legendary") tag = TITLES.LEGEND_ARMOR(name);
    if (!tag) return null;
    if (giveTitle(user, tag)) return tag;
    return null;
}

export function checkGearTitles(user, getWeapon, getArmor) {
    const dapet = [];
    for (const inst of user.wp?.bag || []) {
        const w = getWeapon(inst.wid);
        if (!w) continue;
        const t = checkWeaponTitle(user, w);
        if (t) dapet.push(t);
    }
    for (const inst of user.armor?.bag || []) {
        const a = getArmor(inst.aid);
        if (!a) continue;
        const t = checkArmorTitle(user, a);
        if (t) dapet.push(t);
    }
    return dapet;
}

// ===== FIX: checkAllTitles yang dicari messageHandler.js =====
export function checkAllTitles(user, getWeapon, getArmor, totalWealth = null) {
    if (!user) return [];
    const dapet = [];
    try {
        const t1 = checkLevelTitle(user);
        if (t1) dapet.push(t1);
    } catch {}
    try {
        const t2 = checkMoneyTitle(user, totalWealth);
        if (t2) dapet.push(t2);
    } catch {}
    try {
        if (typeof getWeapon === "function" && typeof getArmor === "function") {
            const t3 = checkGearTitles(user, getWeapon, getArmor);
            if (Array.isArray(t3)) dapet.push(...t3);
        }
    } catch {}
    return dapet;
}