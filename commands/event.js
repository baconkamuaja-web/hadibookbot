// commands/event.js - HOURLY EVENT SYSTEM (8 EVENT, GANTI TIAP JAM)
export const EVENTS = [
  {
    id: "double_drop",
    name: "💰 DOUBLE DROP",
    desc: "Drop material 2x lipat! Saatnya farming mat buat craft.",
    emoji: "💰",
    dropMult: 2, expMult: 1, goldMult: 1,
    enemyHpMult: 1, enemyAtkMult: 1,
    playerAtkMult: 1, playerDefMult: 1, playerSpdMult: 1, playerCritBonus: 0,
  },
  {
    id: "hard_mode",
    name: "💀 HARD MODE",
    desc: "Musuh 2x lebih susah (HP + ATK 2x), tapi EXP + Gold 2x! Buat yang berani.",
    emoji: "💀",
    dropMult: 1, expMult: 2, goldMult: 2,
    enemyHpMult: 2, enemyAtkMult: 2,
    playerAtkMult: 1, playerDefMult: 1, playerSpdMult: 1, playerCritBonus: 0,
  },
  {
    id: "berserk",
    name: "🔥 BERSERK",
    desc: "Damage player 2x, tapi DEF -50%! Glass cannon, hit duluan atau mati.",
    emoji: "🔥",
    dropMult: 1, expMult: 1.5, goldMult: 1,
    enemyHpMult: 1, enemyAtkMult: 1,
    playerAtkMult: 2, playerDefMult: 0.5, playerSpdMult: 1, playerCritBonus: 0,
  },
  {
    id: "double_exp",
    name: "✨ DOUBLE EXP",
    desc: "EXP 2x! Saatnya push level secepat mungkin.",
    emoji: "✨",
    dropMult: 1, expMult: 2, goldMult: 1,
    enemyHpMult: 1, enemyAtkMult: 1,
    playerAtkMult: 1, playerDefMult: 1, playerSpdMult: 1, playerCritBonus: 0,
  },
  {
    id: "gold_rush",
    name: "🤑 GOLD RUSH",
    desc: "Gold dari musuh 3x! Kaya mendadak, borong shop.",
    emoji: "🤑",
    dropMult: 1, expMult: 1, goldMult: 3,
    enemyHpMult: 1.2, enemyAtkMult: 1,
    playerAtkMult: 1, playerDefMult: 1, playerSpdMult: 1, playerCritBonus: 0,
  },
  {
    id: "tank_mode",
    name: "🛡️ TANK MODE",
    desc: "DEF player 2x + HP regen, tapi damage -30%. Cocok buat DG gede / Boss.",
    emoji: "🛡️",
    dropMult: 1, expMult: 1, goldMult: 1,
    enemyHpMult: 1, enemyAtkMult: 0.8,
    playerAtkMult: 0.7, playerDefMult: 2, playerSpdMult: 1, playerCritBonus: 0,
  },
  {
    id: "speed_storm",
    name: "💨 SPEED STORM",
    desc: "SPD player 2x + Crit +15%! Dodge musuh gampang, crit terus-terusan.",
    emoji: "💨",
    dropMult: 1, expMult: 1, goldMult: 1,
    enemyHpMult: 1, enemyAtkMult: 1,
    playerAtkMult: 1, playerDefMult: 1, playerSpdMult: 2, playerCritBonus: 0.15,
  },
  {
    id: "crit_party",
    name: "🎯 CRIT PARTY",
    desc: "Crit +25% buat semua! Damage meledak-ledak, boss langsung roboh.",
    emoji: "🎯",
    dropMult: 1.5, expMult: 1.5, goldMult: 1.5,
    enemyHpMult: 1.5, enemyAtkMult: 1,
    playerAtkMult: 1.2, playerDefMult: 1, playerSpdMult: 1, playerCritBonus: 0.25,
  },
  {
    id: "normal",
    name: "🌿 NORMAL",
    desc: "Ga ada event. Santai aja, farming biasa.",
    emoji: "🌿",
    dropMult: 1, expMult: 1, goldMult: 1,
    enemyHpMult: 1, enemyAtkMult: 1,
    playerAtkMult: 1, playerDefMult: 1, playerSpdMult: 1, playerCritBonus: 0,
  },
];

// ===== LOGIC ROTASI TIAP JAM =====
// Jam 0 -> DOUBLE DROP, Jam 1 -> HARD MODE, dst. Muter terus.
export function getCurrentEvent() {
  const hour = Math.floor(Date.now() / (1000 * 60 * 60));
  return EVENTS[hour % EVENTS.length];
}

export function getNextEvent() {
  const hour = Math.floor(Date.now() / (1000 * 60 * 60));
  return EVENTS[(hour + 1) % EVENTS.length];
}

export function getEventById(id) {
  return EVENTS.find(e => e.id === id) || EVENTS[EVENTS.length - 1];
}

export function getEventTimeLeft() {
  const now = Date.now();
  const nextHour = Math.ceil(now / (1000 * 60 * 60)) * (1000 * 60 * 60);
  const sisa = Math.floor((nextHour - now) / 1000);
  const menit = Math.floor(sisa / 60);
  const detik = sisa % 60;
  if (menit <= 0) return detik + " detik lagi";
  return menit + " menit " + detik + " detik lagi";
}

export function getEventTimeLeftMs() {
  const now = Date.now();
  const nextHour = Math.ceil(now / (1000 * 60 * 60)) * (1000 * 60 * 60);
  return nextHour - now;
}

// Buat ditampilin di .d status / encounter / .event
export function eventText() {
  const ev = getCurrentEvent();
  const next = getNextEvent();
  return "🎪 *EVENT: " + ev.name + "*\n" + ev.desc + "\n⏳ Ganti ke *" + next.name + "* dalam " + getEventTimeLeft();
}

// Buat .event list - liat jadwal full
export function eventListText() {
  const cur = getCurrentEvent();
  const nowHour = Math.floor(Date.now() / (1000 * 60 * 60));
  let txt = "🎪 *JADWAL EVENT (Ganti Tiap Jam)*\n\n";
  EVENTS.forEach((ev, i) => {
    const isNow = ev.id === cur.id;
    // Hitung jam ke berapa event ini muncul lagi
    const diff = (i - (nowHour % EVENTS.length) + EVENTS.length) % EVENTS.length;
    const jamTxt = diff === 0 ? "SEKARANG" : "dalam " + diff + " jam";
    txt += (isNow ? "➡️ " : "• ") + ev.name + " - " + jamTxt + "\n   " + ev.desc + "\n";
  });
  txt += "\n⏳ Event sekarang ganti ke *" + getNextEvent().name + "* dalam " + getEventTimeLeft();
  return txt;
}

// Buat detail 1 event - .event <nama>
export function eventDetailText(ev) {
  return "🎪 *" + ev.name + "*\n" + ev.desc + "\n\n📊 *Efek:*\n"
    + "- Drop: " + ev.dropMult + "x\n"
    + "- EXP: " + ev.expMult + "x\n"
    + "- Gold: " + ev.goldMult + "x\n"
    + "- HP Musuh: " + ev.enemyHpMult + "x\n"
    + "- ATK Musuh: " + ev.enemyAtkMult + "x\n"
    + "- ATK Player: " + ev.playerAtkMult + "x\n"
    + "- DEF Player: " + ev.playerDefMult + "x\n"
    + "- SPD Player: " + ev.playerSpdMult + "x\n"
    + "- Crit Player: +" + Math.round((ev.playerCritBonus || 0) * 100) + "%";
}