// ============================================================================
// ⛄ SNEMANDS-STUDIE, KUGLE-LEVELS & DAGENS JULE-QUIZ
// Alle starter som en 2-kugle snemand med nissehue og opgraderer med point!
// ============================================================================

export const SNOWBALL_TIERS = [
  { balls: 2, minPoints: 0, title: "Lille Nisse-Snemand", badge: "2 Kugler" },
  { balls: 3, minPoints: 150, title: "Klassisk Snemand", badge: "3 Kugler" },
  { balls: 4, minPoints: 400, title: "Tårn-Snemand", badge: "4 Kugler" },
  { balls: 5, minPoints: 800, title: "Legendarisk Mega-Snemand", badge: "5 Kugler 👑" }
];

export const AVATAR_SWITCH_COST = 20;

export const SNOWMAN_CATEGORIES = [
  { id: "hat", label: "Hue & Hat" },
  { id: "scarf", label: "Halstørklæde" },
  { id: "face", label: "Briller & Stil" },
  { id: "outfit", label: "Tøj & Knapper" },
  { id: "hand", label: "I Hånden" },
  { id: "limited_aura", label: "Limited & Aura" }
];

export const BAUBLE_CATEGORIES = [
  { id: "bauble_pattern", label: "Mønster" },
  { id: "bauble_top", label: "Top & Ophæng" },
  { id: "bauble_glow", label: "Effekt & Glød" },
  { id: "bauble_ribbon", label: "Bånd & Pynt" },
  { id: "limited_aura", label: "Limited & Aura" }
];

export const ANGEL_CATEGORIES = [
  { id: "angel_wings", label: "Vinger" },
  { id: "angel_halo", label: "Glorie" },
  { id: "angel_robe", label: "Kjole & Kappe" },
  { id: "angel_prop", label: "I Hånden" },
  { id: "limited_aura", label: "Limited & Aura" }
];

export const NISSE_CATEGORIES = [
  { id: "hat", label: "Hue & Hat" },
  { id: "scarf", label: "Halstørklæde" },
  { id: "face", label: "Briller & Stil" },
  { id: "hand", label: "I Hånden" },
  { id: "limited_aura", label: "Limited & Aura" }
];

export const GOD_CATEGORIES = [
  { id: "god_aura", label: "Himmel-Kraft" },
  { id: "limited_aura", label: "Limited & Aura" }
];

export function getCategoriesForAvatarType(avatarType) {
  if (avatarType === "bauble") return BAUBLE_CATEGORIES;
  if (avatarType === "angel") return ANGEL_CATEGORIES;
  if (avatarType === "nisse" || avatarType === "nissepige") return NISSE_CATEGORIES;
  if (avatarType === "god") return GOD_CATEGORIES;
  return SNOWMAN_CATEGORIES;
}

// Simulated date override for Julemandens Test-Tilstand (e.g. "2026-12-02")
let simulatedDateIso = null;
export function setSimulatedDateOverride(isoOrNull) {
  simulatedDateIso = isoOrNull || null;
}
export function getSimulatedDateOverride() {
  return simulatedDateIso;
}
export function getEffectiveDate() {
  if (simulatedDateIso) {
    const [y, m, d] = simulatedDateIso.split("-").map(Number);
    if (y && m && d) return new Date(y, m - 1, d, 12, 0, 0);
  }
  return new Date();
}
export function getEffectiveMonthDay() {
  const d = getEffectiveDate();
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const SNOWMAN_CATALOG = {
  hat: [
    { id: "nissehue_red", name: "Rød Nissehue", emoji: "🎅", cost: 0, starter: true },
    { id: "nissehue_ice", name: "Nordlys-Nissehue", emoji: "❄️", cost: 160 },
    { id: "beanie", name: "Hygge-Strikkehue", emoji: "🧶", cost: 190 },
    { id: "antlers", name: "Rudolf Gevir", emoji: "🦌", cost: 260 },
    { id: "tophat", name: "Gentleman Tophat", emoji: "🎩", cost: 340 },
    { id: "nissehue_gold", name: "Guld-Nissehue", emoji: "✨", cost: 460 },
    { id: "halo", name: "Jule-Glorie", emoji: "😇", cost: 580 },
    {
      id: "tinka_hat",
      name: "Tinka-Nissehue",
      emoji: "🧶",
      cost: 200,
      maxStock: 2,
      limitedTag: "KUN 2 STK.",
      desc: "Den legendariske strikkede Tinka-nissehue med nordisk mønster og lang kvast! Kun 2 stk. i hele klassen."
    },
    { id: "crown", name: "Snemands-Krone", emoji: "👑", cost: 850, maxStock: 4, limitedTag: "KUN 4 STK." }
  ],
  scarf: [
    { id: "none", name: "Ingen", emoji: "➖", cost: 0, starter: true },
    { id: "scarf_red", name: "Rød/Hvid Stribet", emoji: "🧣", cost: 140 },
    { id: "scarf_emerald", name: "Smaragdgrøn Strik", emoji: "💚", cost: 185 },
    { id: "bowtie", name: "Festlig Rød Sløjfe", emoji: "🎀", cost: 240 },
    { id: "scarf_gold", name: "Champagne Silke", emoji: "✨", cost: 360 },
    { id: "scarf_aurora", name: "Nordlys-Tørklæde", emoji: "🌌", cost: 560, maxStock: 5, limitedTag: "LIMITED" }
  ],
  face: [
    { id: "classic", name: "Klassisk", emoji: "🥕", cost: 0, starter: true },
    { id: "shades", name: "Cool Solbriller", emoji: "🕶️", cost: 220 },
    { id: "gold_glasses", name: "Guld-Briller", emoji: "👓", cost: 280 },
    { id: "ski_goggles", name: "Alpe-Skibriller", emoji: "🥽", cost: 380 },
    { id: "santa_beard", name: "Julemands-Skæg", emoji: "🎅", cost: 440 },
    { id: "star_eyes", name: "Stjerne-Øjne", emoji: "⭐", cost: 520 }
  ],
  outfit: [
    { id: "coal", name: "Klassiske Kulknapper", emoji: "⚫", cost: 0, starter: true },
    { id: "sweater", name: "Strik-Julesweater", emoji: "🧶", cost: 250 },
    { id: "vest", name: "Nisse-Jakke & Bælte", emoji: "🎄", cost: 360 },
    { id: "fairy_lights", name: "Glødende Lyskæde", emoji: "💡", cost: 460 },
    { id: "tuxedo", name: "Gallasmoking", emoji: "🤵", cost: 560 },
    { id: "cape", name: "Super-Nisse Kappe", emoji: "🦸", cost: 720, maxStock: 4, limitedTag: "KUN 4 STK." }
  ],
  hand: [
    { id: "twigs", name: "Ingen / Standard", emoji: "🌿", cost: 0, starter: true },
    { id: "candycane", name: "Kæmpe Sukkerstok", emoji: "🍬", cost: 175 },
    { id: "cocoa", name: "Varm Kakao", emoji: "☕", cost: 230 },
    { id: "gift", name: "Hemmelig Julegave", emoji: "🎁", cost: 310 },
    { id: "lantern", name: "Glødende Lygte", emoji: "🏮", cost: 420 },
    { id: "trophy", name: "Gyldent Trofæ", emoji: "🏆", cost: 950, maxStock: 3, limitedTag: "KUN 3 STK." }
  ],

  // JULEKUGLENS EGNE ACCESSORIES (24 købbare ting — matcher Snemand & Engel!)
  bauble_pattern: [
    { id: "bp_zigzag", name: "Klassisk Guld-Bånd", emoji: "〰️", cost: 0, starter: true },
    { id: "bp_snowflakes", name: "Snefnug-Krystal", emoji: "❄️", cost: 150 },
    { id: "bp_polka", name: "Glimmer-Prikker", emoji: "⚪", cost: 190 },
    { id: "bp_stars", name: "Stjernehimmel", emoji: "⭐", cost: 250 },
    { id: "bp_stripes", name: "Sukkerstok-Striber", emoji: "🍬", cost: 310 },
    { id: "bp_diamonds", name: "Diamant-Ruder", emoji: "💎", cost: 390 },
    { id: "bp_aurora", name: "Nordlys-Bølge", emoji: "🌌", cost: 520, maxStock: 4, limitedTag: "LIMITED" }
  ],
  bauble_top: [
    { id: "bt_goldcap", name: "Klassisk Guld-Top", emoji: "🔔", cost: 0, starter: true },
    { id: "bt_bow", name: "Rød Fløjlssløjfe", emoji: "🎀", cost: 145 },
    { id: "bt_nissehue", name: "Rød Nissehue", emoji: "🎅", cost: 210 },
    { id: "bt_antlers", name: "Rudolf Gevir-Top", emoji: "🦌", cost: 270 },
    { id: "bt_star", name: "Krystal-Stjerne", emoji: "🌟", cost: 340 },
    { id: "bt_halo", name: "Gylden Top-Glorie", emoji: "😇", cost: 430 },
    { id: "bt_crown", name: "Kongekrone", emoji: "👑", cost: 620, maxStock: 4, limitedTag: "KUN 4 STK." }
  ],
  bauble_glow: [
    { id: "bg_soft", name: "Blød Glasglans", emoji: "✨", cost: 0, starter: true },
    { id: "bg_frost", name: "Frost-Krystaller", emoji: "🧊", cost: 180 },
    { id: "bg_emerald", name: "Smaragd-Skær", emoji: "💚", cost: 240 },
    { id: "bg_stardust", name: "Stjernestøv-Aura", emoji: "🌠", cost: 340 },
    { id: "bg_goldring", name: "Gylden Orbit-Ring", emoji: "⭕", cost: 420 },
    { id: "bg_prism", name: "Regnbue-Prisme", emoji: "🌈", cost: 520 }
  ],
  bauble_ribbon: [
    { id: "br_none", name: "Ingen Ekstra Pynt", emoji: "➖", cost: 0, starter: true },
    { id: "br_holly", name: "Kristtjørn & Bær", emoji: "🌿", cost: 165 },
    { id: "br_scarf", name: "Stribet Halstørklæde", emoji: "🧣", cost: 220 },
    { id: "br_shades", name: "Cool Solbriller", emoji: "🕶️", cost: 280 },
    { id: "br_lights", name: "Mini Lyskæde", emoji: "💡", cost: 370 },
    { id: "br_wings", name: "Små Englevinger", emoji: "🕊️", cost: 460 },
    { id: "br_bell", name: "Gylden Julebjælde", emoji: "🔔", cost: 540 }
  ],

  // JULE-ENGLENS EGNE ACCESSORIES (24 købbare ting — matcher Snemand & Julekugle!)
  angel_wings: [
    { id: "aw_white", name: "Klassiske Hvide Vinger", emoji: "🕊️", cost: 0, starter: true },
    { id: "aw_rose", name: "Rosaguld Vinger", emoji: "🌸", cost: 180 },
    { id: "aw_gold", name: "Gyldne Fjer-Vinger", emoji: "✨", cost: 250 },
    { id: "aw_ice", name: "Krystal-Isvinger", emoji: "❄️", cost: 340 },
    { id: "aw_emerald", name: "Jule-Smaragd Vinger", emoji: "💚", cost: 420 },
    { id: "aw_starlight", name: "Stjernelys-Vinger", emoji: "🌟", cost: 510 },
    { id: "aw_aurora", name: "Nordlys-Vinger", emoji: "🌌", cost: 680, maxStock: 4, limitedTag: "KUN 4 STK." }
  ],
  angel_halo: [
    { id: "ah_gold", name: "Klassisk Guld-Glorie", emoji: "😇", cost: 0, starter: true },
    { id: "ah_rose", name: "Rosaguld Glorie", emoji: "🌸", cost: 170 },
    { id: "ah_stars", name: "Stjerne-Glorie", emoji: "⭐", cost: 250 },
    { id: "ah_crown", name: "Engle-Diadem", emoji: "👑", cost: 330 },
    { id: "ah_diamond", name: "Diamant-Glorie", emoji: "💎", cost: 410 },
    { id: "ah_aurora", name: "Nordlys-Glorie", emoji: "🌌", cost: 490 },
    { id: "ah_sun", name: "Strålende Sol-Glorie", emoji: "☀️", cost: 640, maxStock: 4, limitedTag: "LIMITED" }
  ],
  angel_robe: [
    { id: "ar_classic", name: "Klassisk Hvid Kjole", emoji: "🤍", cost: 0, starter: true },
    { id: "ar_crimson", name: "Julerød Fløjlskjole", emoji: "❤️", cost: 190 },
    { id: "ar_midnight", name: "Midnatsblå Stjernekjole", emoji: "🌌", cost: 270 },
    { id: "ar_emerald", name: "Smaragdgrøn Festkjole", emoji: "💚", cost: 340 },
    { id: "ar_gold", name: "Champagne-Guld Kjole", emoji: "✨", cost: 440 },
    { id: "ar_royal_cape", name: "Kongelig Engle-Kappe", emoji: "🦸", cost: 550 }
  ],
  angel_prop: [
    { id: "ap_star", name: "Gylden Julestjerne", emoji: "🌟", cost: 0, starter: true },
    { id: "ap_heart", name: "Flettet Julehjerte", emoji: "❤️", cost: 170 },
    { id: "ap_harp", name: "Himmelsk Harpe", emoji: "🎵", cost: 240 },
    { id: "ap_candycane", name: "Sukkerstok-Stav", emoji: "🍬", cost: 270 },
    { id: "ap_wand", name: "Stjerne-Tryllestav", emoji: "✨", cost: 320 },
    { id: "ap_gift", name: "Gylden Julegave", emoji: "🎁", cost: 350 },
    { id: "ap_lantern", name: "Glødende Julelygte", emoji: "🏮", cost: 420 }
  ],

  // GUD (Eksklusivt for William!)
  god_aura: [
    { id: "ga_sunburst", name: "Gylden Solstråle", emoji: "☀️", cost: 0, starter: true },
    { id: "ga_lightning", name: "Torden-Lyn", emoji: "⚡", cost: 260 },
    { id: "ga_cosmos", name: "Galakse-Glød", emoji: "🌌", cost: 450 }
  ],

  // LIMITED EDITION UNIVERSAL AURA & EFFEKTER (VIRKER PÅ ALLE FIGURER!)
  limited_aura: [
    { id: "lim_none", name: "Ingen Effekt", emoji: "➖", cost: 0, starter: true },
    {
      id: "lim_dec1_frost",
      name: "1. Dec: Frost-Krystal Glorie",
      emoji: "❄️",
      cost: 380,
      maxStock: 5,
      limitedDate: "12-01",
      limitedTag: "1. DEC LIMITED",
      universal: true,
      desc: "Eksklusiv 1. december-udgave med svævende iskrystaller til alle figurer!"
    },
    {
      id: "lim_dec2_aurora",
      name: "2. Dec: Nordlys-Krystal & Stjerne-Ring",
      emoji: "🌌",
      cost: 480,
      maxStock: 5,
      limitedDate: "12-02",
      limitedTag: "2. DEC LIMITED",
      universal: true,
      desc: "Super sjælden 2. december Limited Edition til ALLE figurer: Glødende nordlys-ring, diamanter og guldstjerner!"
    },
    {
      id: "lim_gold_storm",
      name: "Gylden Stjernestorm-Aura",
      emoji: "✨",
      cost: 750,
      maxStock: 3,
      limitedTag: "KUN 3 STK.",
      universal: true,
      desc: "Sjælden eksklusiv aura med gyldne stjerner der omringer enhver figur."
    }
  ]
};

// Keep an immutable baseline snapshot so Julemanden's live shop config can cleanly override/add/remove items!
const BASE_CATALOG_SNAPSHOT = JSON.parse(JSON.stringify(SNOWMAN_CATALOG));
const BASE_FIGURES_SNAPSHOT = [
  { id: "snowman", name: "Snemand", emoji: "⛄", desc: "2–5 kugler & fuldt tøjskab", purchaseCost: 0 },
  { id: "bauble", name: "Julekugle", emoji: "🎄", desc: "Blank 3D-glaskugle med mønster", purchaseCost: 0 },
  { id: "angel", name: "Jule-Engel", emoji: "👼", desc: "Lysende vinger, glorie & hånd-ting", purchaseCost: 0 },
  { id: "nisse", name: "Nissen", emoji: "🧝", desc: "Eksklusiv jule-nisse med spidse ører", purchaseCost: 5000, limitedTag: "EKSKLUSIV FIGUR" },
  { id: "nissepige", name: "Nissepigen", emoji: "🧝‍♀️", desc: "Eksklusiv nissepige med fletninger", purchaseCost: 5000, limitedTag: "EKSKLUSIV FIGUR" },
  { id: "god", name: "GUD", emoji: "⚡", desc: "Eksklusivt for William!", onlyForWilliam: true, purchaseCost: 0 }
];

export const AVATAR_TYPES = JSON.parse(JSON.stringify(BASE_FIGURES_SNAPSHOT));

// Map custom item IDs -> their chosen visual style template ID so Julemanden's custom items render visibly on avatars!
const CUSTOM_VISUAL_STYLE_MAP = {};

export function resolveVisualItemId(catId, itemId) {
  return CUSTOM_VISUAL_STYLE_MAP[`${catId}:${itemId}`] || itemId;
}

export function applyShopConfigOverrides(config) {
  const cfg = config && typeof config === "object" ? config : {};
  const itemOverrides = cfg.itemOverrides || {};
  const figureOverrides = cfg.figureOverrides || {};
  const customItems = Array.isArray(cfg.customItems) ? cfg.customItems : [];

  Object.keys(CUSTOM_VISUAL_STYLE_MAP).forEach((k) => delete CUSTOM_VISUAL_STYLE_MAP[k]);

  // Rebuild SNOWMAN_CATALOG cleanly from baseline + overrides + custom items
  for (const catId of Object.keys(BASE_CATALOG_SNAPSHOT)) {
    const rebuilt = BASE_CATALOG_SNAPSHOT[catId].map((baseItem) => {
      const ov = itemOverrides[baseItem.id];
      if (!ov) return { ...baseItem };
      const next = { ...baseItem };
      if (ov.name !== undefined && String(ov.name).trim()) next.name = String(ov.name).trim();
      if (ov.cost !== undefined && Number.isFinite(Number(ov.cost))) next.cost = Math.max(0, Math.floor(Number(ov.cost)));
      if (ov.maxStock !== undefined) {
        const ms = Number(ov.maxStock);
        if (ms > 0) {
          next.maxStock = Math.floor(ms);
          if (!next.limitedTag) next.limitedTag = `KUN ${next.maxStock} STK.`;
        } else {
          delete next.maxStock;
          if (!next.limitedDate) delete next.limitedTag;
        }
      }
      if (ov.limitedDate !== undefined) {
        if (String(ov.limitedDate).trim()) next.limitedDate = String(ov.limitedDate).trim();
        else delete next.limitedDate;
      }
      if (ov.hidden !== undefined) next.hidden = Boolean(ov.hidden);
      return next;
    });

    // Append Julemanden's custom-created items in this category
    customItems
      .filter((ci) => ci && ci.catId === catId && ci.id)
      .forEach((ci) => {
        const entry = {
          id: ci.id,
          name: String(ci.name || "Ny Vare").trim(),
          emoji: ci.emoji || "✨",
          cost: Math.max(0, Math.floor(Number(ci.cost) || 100)),
          desc: ci.desc || "",
          custom: true,
          hidden: Boolean(ci.hidden),
          universal: catId === "limited_aura"
        };
        if (Number(ci.maxStock) > 0) {
          entry.maxStock = Math.floor(Number(ci.maxStock));
          entry.limitedTag = ci.limitedTag || `KUN ${entry.maxStock} STK.`;
        }
        if (ci.limitedDate && String(ci.limitedDate).trim()) {
          entry.limitedDate = String(ci.limitedDate).trim();
          entry.limitedTag = ci.limitedTag || "LIMITED";
        }
        if (ci.visualStyle) {
          entry.visualStyle = ci.visualStyle;
          CUSTOM_VISUAL_STYLE_MAP[`${catId}:${ci.id}`] = ci.visualStyle;
        }
        rebuilt.push(entry);
      });

    SNOWMAN_CATALOG[catId] = rebuilt;
  }

  // Rebuild AVATAR_TYPES prices
  AVATAR_TYPES.length = 0;
  BASE_FIGURES_SNAPSHOT.forEach((fig) => {
    const ov = figureOverrides[fig.id];
    const next = { ...fig };
    if (ov && ov.purchaseCost !== undefined && Number.isFinite(Number(ov.purchaseCost))) {
      next.purchaseCost = Math.max(0, Math.floor(Number(ov.purchaseCost)));
    }
    AVATAR_TYPES.push(next);
  });
}

export const AVATAR_COLORS = [
  { id: 0, name: "Klassisk Sne / Rød", swatch: "radial-gradient(circle at 30% 30%, #ffffff, #f43f5e)", snowTop: "#ffffff", snowMid: "#f1f5f9", snowEdge: "#cbd5e1", accent1: "#fb7185", accent2: "#9f1239", glow: "rgba(251, 113, 133, 0.34)" },
  { id: 1, name: "Frost-Blå", swatch: "radial-gradient(circle at 30% 30%, #e0f2fe, #0284c7)", snowTop: "#f0f9ff", snowMid: "#bae6fd", snowEdge: "#7dd3fc", accent1: "#38bdf8", accent2: "#0369a1", glow: "rgba(56, 189, 248, 0.38)" },
  { id: 2, name: "Nordlys-Grøn", swatch: "radial-gradient(circle at 30% 30%, #d1fae5, #059669)", snowTop: "#ecfdf5", snowMid: "#a7f3d0", snowEdge: "#6ee7b7", accent1: "#34d399", accent2: "#047857", glow: "rgba(52, 211, 153, 0.36)" },
  { id: 3, name: "Stjerne-Lilla", swatch: "radial-gradient(circle at 30% 30%, #f3e8ff, #7e22ce)", snowTop: "#faf5ff", snowMid: "#e9d5ff", snowEdge: "#c084fc", accent1: "#c084fc", accent2: "#6b21a8", glow: "rgba(192, 132, 252, 0.38)" },
  { id: 4, name: "Champagne-Guld", swatch: "radial-gradient(circle at 30% 30%, #fef9c3, #b45309)", snowTop: "#fffbeb", snowMid: "#fef3c7", snowEdge: "#fcd34d", accent1: "#fde047", accent2: "#b45309", glow: "rgba(251, 191, 36, 0.42)" },
  { id: 5, name: "Rosaguld", swatch: "radial-gradient(circle at 30% 30%, #fce7f3, #be185d)", snowTop: "#fdf2f8", snowMid: "#fbcfe8", snowEdge: "#f472b6", accent1: "#f472b6", accent2: "#9d174d", glow: "rgba(244, 114, 182, 0.38)" }
];

export function isWilliamPerson(originalName) {
  const first = String(originalName || "").trim().split(/\s+/)[0] || "";
  return first.toLowerCase() === "william";
}

export function getDefaultSnowmanProfile() {
  return {
    avatarType: "snowman",
    colorIdx: 0,
    points: 0,
    xp: 0,
    hat: "nissehue_red",
    scarf: "none",
    face: "classic",
    outfit: "coal",
    hand: "twigs",
    bauble_pattern: "bp_zigzag",
    bauble_top: "bt_goldcap",
    bauble_glow: "bg_soft",
    bauble_ribbon: "br_none",
    angel_wings: "aw_white",
    angel_halo: "ah_gold",
    angel_robe: "ar_classic",
    angel_prop: "ap_star",
    god_aura: "ga_sunburst",
    limited_aura: "lim_none",
    unlockedFigures: ["snowman", "bauble", "angel"],
    unlockedItems: [
      "nissehue_red", "none", "classic", "coal", "twigs",
      "bp_zigzag", "bt_goldcap", "bg_soft", "br_none",
      "aw_white", "ah_gold", "ar_classic", "ap_star",
      "ga_sunburst", "lim_none"
    ],
    selectedBalls: null,
    lastQuizDate: "",
    quizStreak: 0
  };
}

export function normalizeSnowmanProfile(raw) {
  const base = getDefaultSnowmanProfile();
  if (!raw || typeof raw !== "object") return base;
  const validFigures = ["snowman", "bauble", "angel", "nisse", "nissepige", "god"];
  const pts = Math.max(0, Number(raw.points) || 0);
  const rawXp = raw.xp !== undefined && Number.isFinite(Number(raw.xp)) ? Math.max(0, Number(raw.xp)) : pts;
  const merged = {
    ...base,
    ...raw,
    avatarType: validFigures.includes(raw.avatarType) ? raw.avatarType : "snowman",
    colorIdx: Number.isFinite(Number(raw.colorIdx)) ? Math.max(0, Math.min(AVATAR_COLORS.length - 1, Number(raw.colorIdx))) : 0,
    points: pts,
    xp: rawXp,
    quizStreak: Math.max(0, Number(raw.quizStreak) || 0)
  };
  const unlockedSet = new Set([...base.unlockedItems, ...(Array.isArray(raw.unlockedItems) ? raw.unlockedItems : [])]);
  merged.unlockedItems = Array.from(unlockedSet);
  const figSet = new Set([...base.unlockedFigures, ...(Array.isArray(raw.unlockedFigures) ? raw.unlockedFigures : [])]);
  merged.unlockedFigures = Array.from(figSet);
  return merged;
}

export function getXpLevelInfo(xp) {
  const cleanXp = Math.max(0, Math.floor(Number(xp) || 0));
  const level = Math.floor(cleanXp / 100) + 1;
  const intoLevel = cleanXp % 100;
  return {
    level,
    xp: cleanXp,
    intoLevel,
    nextLevelXp: level * 100,
    neededForNext: level * 100 - cleanXp,
    progressPct: intoLevel
  };
}

export function getMaxUnlockedSnowballs(points) {
  const p = Number(points) || 0;
  let maxBalls = 2;
  for (const tier of SNOWBALL_TIERS) {
    if (p >= tier.minPoints) maxBalls = tier.balls;
  }
  return maxBalls;
}

export function getSnowballTierInfo(points) {
  const p = Number(points) || 0;
  let current = SNOWBALL_TIERS[0];
  let next = SNOWBALL_TIERS[1] || null;
  for (let i = 0; i < SNOWBALL_TIERS.length; i++) {
    if (p >= SNOWBALL_TIERS[i].minPoints) {
      current = SNOWBALL_TIERS[i];
      next = SNOWBALL_TIERS[i + 1] || null;
    }
  }
  const progressPct = next
    ? Math.min(100, Math.max(0, Math.round(((p - current.minPoints) / (next.minPoints - current.minPoints)) * 100)))
    : 100;
  return { current, next, progressPct };
}

export function getActiveSnowballsCount(sm) {
  const norm = normalizeSnowmanProfile(sm);
  const maxUnlocked = getMaxUnlockedSnowballs(Math.max(norm.xp, norm.points));
  if (norm.selectedBalls && norm.selectedBalls >= 2 && norm.selectedBalls <= maxUnlocked) {
    return norm.selectedBalls;
  }
  return maxUnlocked;
}

export function getAllCatalogItemsFlat(avatarType = null) {
  const cats = avatarType
    ? getCategoriesForAvatarType(avatarType)
    : [...SNOWMAN_CATEGORIES, ...BAUBLE_CATEGORIES, ...ANGEL_CATEGORIES];
  const out = [];
  for (const cat of cats) {
    for (const item of SNOWMAN_CATALOG[cat.id] || []) {
      out.push({ ...item, category: cat.id });
    }
  }
  return out;
}

export function pickRandomLockedItem(sm) {
  const norm = normalizeSnowmanProfile(sm);
  const owned = new Set(norm.unlockedItems);
  // Don't randomly drop date-gated Limited Editions, scarce stock items, or hidden items!
  const isNormalDrop = (item) => !item.starter && !item.hidden && !item.limitedDate && !item.maxStock && !owned.has(item.id);
  const currentFigLocked = getAllCatalogItemsFlat(norm.avatarType).filter(isNormalDrop);
  if (currentFigLocked.length) {
    return currentFigLocked[Math.floor(Math.random() * currentFigLocked.length)];
  }
  const anyLocked = getAllCatalogItemsFlat(null).filter(isNormalDrop);
  if (!anyLocked.length) return null;
  return anyLocked[Math.floor(Math.random() * anyLocked.length)];
}

export function getTodayDateKey() {
  const d = getEffectiveDate();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// ============================================================================
// UNIVERSAL LIMITED EDITION AURA OVERLAY (Applies to ALL 6 Figures!)
// ============================================================================
function renderLimitedAuraOverlaySvg(sm, uid) {
  if (!sm.limited_aura || sm.limited_aura === "lim_none") return "";

  if (sm.limited_aura === "lim_dec2_aurora") {
    // 2. DECEMBER LIMITED EDITION: Northern Lights Crystal Ring + Floating Ice Diamonds + Gold Stars!
    return `
      <g>
        <defs>
          <linearGradient id="${uid}_lim2Grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#34d399"/>
            <stop offset="45%" stop-color="#38bdf8"/>
            <stop offset="80%" stop-color="#c084fc"/>
            <stop offset="100%" stop-color="#fde047"/>
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="126" rx="88" ry="96" fill="none" stroke="url(#${uid}_lim2Grad)" stroke-width="3.2" stroke-dasharray="14 8" opacity="0.88"/>
        <ellipse cx="100" cy="126" rx="80" ry="88" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.2"/>
        <!-- Floating Ice Diamonds -->
        <polygon points="24,78 30,66 36,78 30,90" fill="#bae6fd" stroke="#ffffff" stroke-width="1.2"/>
        <polygon points="164,78 170,66 176,78 170,90" fill="#bae6fd" stroke="#ffffff" stroke-width="1.2"/>
        <polygon points="100,14 106,4 112,14 106,24" fill="#fde047" stroke="#ffffff" stroke-width="1"/>
        <!-- 4-point Sparkle Stars -->
        <path d="M 28 168 L 31 160 L 34 168 L 42 171 L 34 174 L 31 182 L 28 174 L 20 171 Z" fill="#fef08a"/>
        <path d="M 166 164 L 169 156 L 172 164 L 180 167 L 172 170 L 169 178 L 166 170 L 158 167 Z" fill="#34d399"/>
      </g>
    `;
  }

  if (sm.limited_aura === "lim_dec1_frost") {
    return `
      <g>
        <circle cx="100" cy="124" r="86" fill="none" stroke="rgba(186,230,253,0.7)" stroke-width="2.6" stroke-dasharray="6 9"/>
        <g stroke="#e0f2fe" stroke-width="1.8" stroke-linecap="round">
          <path d="M 26 66 L 26 82 M 18 74 L 34 74 M 21 69 L 31 79 M 31 69 L 21 79"/>
          <path d="M 174 66 L 174 82 M 166 74 L 182 74 M 169 69 L 179 79 M 179 69 L 169 79"/>
          <path d="M 100 10 L 100 26 M 92 18 L 108 18 M 95 13 L 105 23 M 105 13 L 95 23"/>
        </g>
      </g>
    `;
  }

  if (sm.limited_aura === "lim_gold_storm") {
    return `
      <g>
        <circle cx="100" cy="126" r="88" fill="none" stroke="rgba(253,224,71,0.72)" stroke-width="2.4" stroke-dasharray="10 6"/>
        <path d="M 24 94 L 27 86 L 30 94 L 38 97 L 30 100 L 27 108 L 24 100 L 16 97 Z" fill="#fde047"/>
        <path d="M 170 92 L 173 84 L 176 92 L 184 95 L 176 98 L 173 106 L 170 98 L 162 95 Z" fill="#fde047"/>
        <path d="M 97 16 L 100 8 L 103 16 L 111 19 L 103 22 L 100 30 L 97 22 L 89 19 Z" fill="#fef9c3"/>
        <circle cx="34" cy="172" r="3.2" fill="#fbbf24"/>
        <circle cx="168" cy="174" r="3.2" fill="#fbbf24"/>
      </g>
    `;
  }
  return "";
}

// ============================================================================
// 🎨 HIGH-CRAFT VECTOR SVG AVATAR RENDERER (Snemand / Julekugle / Engel / ⚡ GUD!)
// ============================================================================
let svgInstanceCounter = 0;

function renderBaubleAvatarSvg(sm, col, uid, sizePx, initials = "🎄") {
  // Bauble Pattern
  let patternSvg = `<path d="M 40 162 L 60 150 L 80 164 L 100 150 L 120 164 L 140 150 L 160 162" stroke="rgba(254,240,199,0.65)" stroke-width="2.6" fill="none"/>`;
  if (sm.bauble_pattern === "bp_snowflakes") {
    patternSvg = `<g fill="rgba(255,255,255,0.8)" font-size="16" text-anchor="middle"><text x="64" y="130">❄️</text><text x="136" y="132">❄️</text><text x="72" y="182">❄️</text><text x="128" y="182">❄️</text></g>`;
  } else if (sm.bauble_pattern === "bp_polka") {
    patternSvg = `<g fill="rgba(254,240,199,0.72)"><circle cx="62" cy="126" r="5"/><circle cx="136" cy="124" r="4.5"/><circle cx="56" cy="162" r="4"/><circle cx="144" cy="160" r="5"/><circle cx="76" cy="186" r="4.5"/><circle cx="124" cy="188" r="4"/></g>`;
  } else if (sm.bauble_pattern === "bp_stars") {
    patternSvg = `<g font-size="14" text-anchor="middle"><text x="64" y="124">⭐</text><text x="138" y="130">✨</text><text x="66" y="184">✨</text><text x="134" y="184">⭐</text></g>`;
  } else if (sm.bauble_pattern === "bp_stripes") {
    patternSvg = `<g stroke="rgba(255,255,255,0.42)" stroke-width="6" stroke-linecap="round"><path d="M 48 118 Q 100 132 152 118" fill="none"/><path d="M 40 150 Q 100 164 160 150" fill="none"/><path d="M 52 182 Q 100 194 148 182" fill="none"/></g>`;
  } else if (sm.bauble_pattern === "bp_diamonds") {
    patternSvg = `<g fill="none" stroke="rgba(254,240,199,0.75)" stroke-width="2"><polygon points="68,146 80,130 92,146 80,162"/><polygon points="108,146 120,130 132,146 120,162"/></g>`;
  } else if (sm.bauble_pattern === "bp_aurora") {
    patternSvg = `<path d="M 38 158 Q 70 132 100 156 T 162 152" stroke="url(#${uid}_bPrism)" stroke-width="8" fill="none" stroke-linecap="round" opacity="0.78"/>`;
  }

  // Bauble Top Accessory
  let topSvg = "";
  if (sm.bauble_top === "bt_bow") {
    topSvg = `<g transform="translate(100, 74)"><path d="M 0 0 C -26 -20, -34 10, -4 6 Z" fill="#e11d48" stroke="#fda4af" stroke-width="1.4"/><path d="M 0 0 C 26 -20, 34 10, 4 6 Z" fill="#e11d48" stroke="#fda4af" stroke-width="1.4"/><path d="M -5 4 L -14 24 M 5 4 L 14 24" stroke="#e11d48" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="2" r="5.5" fill="#fbbf24"/></g>`;
  } else if (sm.bauble_top === "bt_nissehue") {
    topSvg = `<g transform="translate(100, 74)"><path d="M -30 2 C -26 -34, 14 -46, 44 -16 C 28 -18, 16 -8, 16 2 Z" fill="#e11d48"/><rect x="-34" y="-4" width="54" height="12" rx="6" fill="#ffffff"/><circle cx="46" cy="-14" r="9" fill="#ffffff"/></g>`;
  } else if (sm.bauble_top === "bt_antlers") {
    topSvg = `<g transform="translate(100, 68)" stroke="#92400e" stroke-width="4.2" stroke-linecap="round" fill="none"><path d="M -14 2 Q -26 -14 -30 -28 M -22 -12 L -14 -24"/><path d="M 14 2 Q 26 -14 30 -28 M 22 -12 L 14 -24"/></g>`;
  } else if (sm.bauble_top === "bt_star") {
    topSvg = `<polygon points="100,36 105,52 122,52 108,62 113,78 100,68 87,78 92,62 78,52 95,52" fill="#fde047" stroke="#ffffff" stroke-width="1.4"/>`;
  } else if (sm.bauble_top === "bt_halo") {
    topSvg = `<ellipse cx="100" cy="46" rx="28" ry="7" fill="none" stroke="#fde047" stroke-width="4.5"/><ellipse cx="100" cy="46" rx="28" ry="7" fill="none" stroke="#ffffff" stroke-width="1.4"/>`;
  } else if (sm.bauble_top === "bt_crown") {
    topSvg = `<polygon points="74,76 70,46 88,60 100,38 112,60 130,46 126,76" fill="#fbbf24" stroke="#fef08a" stroke-width="2"/>`;
  }

  // Bauble Glow Effect
  let glowFxSvg = "";
  if (sm.bauble_glow === "bg_frost") {
    glowFxSvg = `<circle cx="100" cy="146" r="69" stroke="rgba(186,230,253,0.75)" stroke-width="3" stroke-dasharray="6 7"/>`;
  } else if (sm.bauble_glow === "bg_emerald") {
    glowFxSvg = `<circle cx="100" cy="146" r="71" stroke="rgba(52,211,153,0.75)" stroke-width="3.5"/>`;
  } else if (sm.bauble_glow === "bg_stardust") {
    glowFxSvg = `<g fill="#fef08a"><circle cx="34" cy="108" r="3"/><circle cx="168" cy="112" r="2.6"/><circle cx="28" cy="168" r="2.4"/><circle cx="174" cy="166" r="3.2"/><circle cx="100" cy="36" r="2.8"/></g>`;
  } else if (sm.bauble_glow === "bg_goldring") {
    glowFxSvg = `<ellipse cx="100" cy="146" rx="78" ry="22" fill="none" stroke="#fde047" stroke-width="3" transform="rotate(-18 100 146)" opacity="0.85"/>`;
  } else if (sm.bauble_glow === "bg_prism") {
    glowFxSvg = `<circle cx="100" cy="146" r="72" stroke="url(#${uid}_bPrism)" stroke-width="4" opacity="0.8"/>`;
  }

  // Bauble Extra Ribbon / Decoration
  let ribbonSvg = "";
  if (sm.bauble_ribbon === "br_holly") {
    ribbonSvg = `<g transform="translate(100, 84)"><ellipse cx="-14" cy="4" rx="13" ry="6" fill="#15803d" transform="rotate(-20 -14 4)"/><ellipse cx="14" cy="4" rx="13" ry="6" fill="#15803d" transform="rotate(20 14 4)"/><circle cx="0" cy="6" r="4.5" fill="#e11d48"/><circle cx="-6" cy="9" r="3.5" fill="#f43f5e"/><circle cx="6" cy="9" r="3.5" fill="#f43f5e"/></g>`;
  } else if (sm.bauble_ribbon === "br_scarf") {
    ribbonSvg = `<g><path d="M 42 170 Q 100 186 158 170" stroke="#e11d48" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M 42 170 Q 100 186 158 170" stroke="#ffffff" stroke-width="11" stroke-dasharray="10 12" stroke-linecap="round" fill="none"/></g>`;
  } else if (sm.bauble_ribbon === "br_shades") {
    ribbonSvg = `<g><rect x="64" y="122" width="30" height="17" rx="5" fill="#090d16" stroke="#38bdf8" stroke-width="2"/><rect x="106" y="122" width="30" height="17" rx="5" fill="#090d16" stroke="#38bdf8" stroke-width="2"/><line x1="94" y1="129" x2="106" y2="129" stroke="#38bdf8" stroke-width="2.5"/></g>`;
  } else if (sm.bauble_ribbon === "br_lights") {
    ribbonSvg = `<g><path d="M 40 130 Q 100 154 160 130" stroke="#334155" stroke-width="2" fill="none"/><circle cx="58" cy="136" r="4.5" fill="#fde047"/><circle cx="86" cy="142" r="4.5" fill="#fb7185"/><circle cx="114" cy="142" r="4.5" fill="#38bdf8"/><circle cx="142" cy="136" r="4.5" fill="#34d399"/></g>`;
  } else if (sm.bauble_ribbon === "br_wings") {
    ribbonSvg = `<path d="M 42 134 C 14 106, 6 134, 24 156 C 34 166, 44 158, 46 150 Z" fill="rgba(255,255,255,0.9)" stroke="#e0f2fe" stroke-width="1.6"/><path d="M 158 134 C 186 106, 194 134, 176 156 C 166 166, 156 158, 154 150 Z" fill="rgba(255,255,255,0.9)" stroke="#e0f2fe" stroke-width="1.6"/>`;
  } else if (sm.bauble_ribbon === "br_bell") {
    ribbonSvg = `<g transform="translate(100, 198)"><path d="M -11 0 C -11 -12, 11 -12, 11 0 L 14 8 L -14 8 Z" fill="#fbbf24" stroke="#fef08a" stroke-width="1.4"/><circle cx="0" cy="10" r="3.5" fill="#b45309"/></g>`;
  }

  return `
    <svg width="${sizePx}" height="${Math.round(sizePx * 1.18)}" viewBox="0 0 200 236" fill="none" xmlns="http://www.w3.org/2000/svg" class="snowman-svg-art">
      <defs>
        <radialGradient id="${uid}_bGlass" cx="34%" cy="28%" r="70%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
          <stop offset="22%" stop-color="${col.accent1}"/>
          <stop offset="88%" stop-color="${col.accent2}"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </radialGradient>
        <radialGradient id="${uid}_bAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${col.glow}"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
        </radialGradient>
        <linearGradient id="${uid}_bPrism" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fb7185"/><stop offset="35%" stop-color="#fde047"/>
          <stop offset="70%" stop-color="#34d399"/><stop offset="100%" stop-color="#38bdf8"/>
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="222" rx="48" ry="8" fill="rgba(0,0,0,0.35)"/>
      <circle cx="100" cy="142" r="84" fill="url(#${uid}_bAura)"/>
      ${glowFxSvg}
      <circle cx="100" cy="60" r="8" stroke="#fde68a" stroke-width="3" fill="none"/>
      <rect x="84" y="68" width="32" height="16" rx="4" fill="#eab308" stroke="#fef08a" stroke-width="1.5"/>
      <circle cx="100" cy="146" r="64" fill="url(#${uid}_bGlass)" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>
      ${patternSvg}
      <ellipse cx="74" cy="116" rx="18" ry="10" fill="rgba(255,255,255,0.45)" transform="rotate(-32 74 116)"/>
      <text x="100" y="156" text-anchor="middle" font-size="30" font-weight="800" fill="#ffffff" style="font-family: Plus Jakarta Sans, sans-serif;">${initials}</text>
      ${ribbonSvg}
      ${topSvg}
      ${renderLimitedAuraOverlaySvg(sm, uid)}
    </svg>
  `;
}

function renderAngelPropVectorSvg(propId, uid) {
  // Drawn right in the angel's right hand around (146, 152)!
  if (propId === "ap_heart") {
    return `
      <g transform="translate(145, 146) rotate(8)">
        <path d="M 0 18 C -16 6, -18 -10, -7 -12 C -2 -13, 0 -8, 0 -6 C 0 -8, 2 -13, 7 -12 C 18 -10, 16 6, 0 18 Z" fill="#e11d48" stroke="#ffffff" stroke-width="2"/>
        <path d="M -8 -2 L 8 -2 M 0 -8 L 0 12" stroke="#ffffff" stroke-width="2.2" opacity="0.85"/>
        <path d="M -5 -12 Q 0 -22 5 -12" stroke="#fde047" stroke-width="2" fill="none"/>
      </g>`;
  }
  if (propId === "ap_harp") {
    return `
      <g transform="translate(144, 145) rotate(-6)">
        <path d="M -10 16 L -10 -16 C 4 -18, 14 -6, 12 16 Z" fill="none" stroke="#fbbf24" stroke-width="3.6" stroke-linejoin="round"/>
        <line x1="-5" y1="-13" x2="-5" y2="15" stroke="#fef08a" stroke-width="1.3"/>
        <line x1="0" y1="-12" x2="0" y2="15" stroke="#fef08a" stroke-width="1.3"/>
        <line x1="5" y1="-8" x2="5" y2="15" stroke="#fef08a" stroke-width="1.3"/>
        <rect x="-12" y="14" width="26" height="4.5" rx="2" fill="#d97706"/>
      </g>`;
  }
  if (propId === "ap_wand") {
    return `
      <g transform="translate(144, 148) rotate(22)">
        <line x1="0" y1="22" x2="0" y2="-16" stroke="#fde68a" stroke-width="3.6" stroke-linecap="round"/>
        <polygon points="0,-28 4,-19 14,-19 6,-13 9,-4 0,-9 -9,-4 -6,-13 -14,-19 -4,-19" fill="#fde047" stroke="#ffffff" stroke-width="1.2"/>
        <circle cx="-11" cy="-26" r="2.2" fill="#38bdf8"/>
        <circle cx="12" cy="-24" r="2" fill="#f472b6"/>
      </g>`;
  }
  if (propId === "ap_lantern") {
    return `
      <g transform="translate(136, 144)">
        <circle cx="10" cy="14" r="19" fill="rgba(251,191,36,0.34)"/>
        <path d="M 5 3 Q 10 -4 15 3" stroke="#f59e0b" stroke-width="2.2" fill="none"/>
        <rect x="2" y="3" width="16" height="21" rx="4" fill="#1e293b" stroke="#fbbf24" stroke-width="2"/>
        <rect x="6" y="7" width="8" height="13" rx="2" fill="#fef08a"/>
      </g>`;
  }
  if (propId === "ap_candycane") {
    return `
      <g transform="translate(142, 128) rotate(14)">
        <path d="M 0 36 L 0 8 A 7.5 7.5 0 0 1 15 8" stroke="#ffffff" stroke-width="5.5" fill="none" stroke-linecap="round"/>
        <path d="M 0 36 L 0 8 A 7.5 7.5 0 0 1 15 8" stroke="#e11d48" stroke-width="5.5" stroke-dasharray="5 5" fill="none" stroke-linecap="round"/>
      </g>`;
  }
  if (propId === "ap_gift") {
    return `
      <g transform="translate(134, 138) rotate(-6)">
        <rect x="0" y="4" width="22" height="20" rx="3" fill="#f59e0b" stroke="#fef08a" stroke-width="1.4"/>
        <rect x="9" y="4" width="4" height="20" fill="#e11d48"/>
        <rect x="0" y="12" width="22" height="4" fill="#e11d48"/>
        <circle cx="8" cy="3" r="3.4" fill="#fb7185"/><circle cx="14" cy="3" r="3.4" fill="#fb7185"/>
      </g>`;
  }
  // Default: ap_star (Golden Christmas Star!)
  return `
    <g transform="translate(146, 146)">
      <circle cx="0" cy="0" r="18" fill="rgba(253,224,71,0.3)"/>
      <polygon points="0,-16 4.5,-5 16,-5 7,2 10.5,14 0,7 -10.5,14 -7,2 -16,-5 -4.5,-5" fill="#fde047" stroke="#ffffff" stroke-width="1.4"/>
    </g>`;
}

function renderAngelAvatarSvg(sm, col, uid, sizePx) {
  const wingFill =
    sm.angel_wings === "aw_gold"
      ? `url(#${uid}_angGold)`
      : sm.angel_wings === "aw_rose"
      ? "#fbcfe8"
      : sm.angel_wings === "aw_emerald"
      ? "#6ee7b7"
      : sm.angel_wings === "aw_starlight"
      ? "#fef08a"
      : sm.angel_wings === "aw_ice"
      ? "rgba(186,230,253,0.9)"
      : sm.angel_wings === "aw_aurora"
      ? `url(#${uid}_angAurora)`
      : "rgba(255,255,255,0.93)";
  const wingStroke = sm.angel_wings === "aw_gold" || sm.angel_wings === "aw_starlight" ? "#fef08a" : "#e0f2fe";

  const robeColors = {
    ar_crimson: { top: "#fb7185", mid: "#e11d48", bot: "#881337" },
    ar_midnight: { top: "#60a5fa", mid: "#1e3a8a", bot: "#0f172a" },
    ar_emerald: { top: "#6ee7b7", mid: "#059669", bot: "#064e3b" },
    ar_gold: { top: "#fef9c3", mid: "#f59e0b", bot: "#92400e" },
    ar_royal_cape: { top: "#ffffff", mid: "#e2e8f0", bot: "#94a3b8" }
  }[sm.angel_robe] || { top: "#ffffff", mid: col.snowMid, bot: col.accent1 };

  const angelCapeSvg =
    sm.angel_robe === "ar_royal_cape"
      ? `<path d="M 74 116 L 44 214 Q 100 226 156 214 L 126 116 Z" fill="#9f1239" stroke="#fde047" stroke-width="2" opacity="0.9"/>`
      : "";

  let haloSvg = `<ellipse cx="100" cy="44" rx="24" ry="7" fill="none" stroke="#fde047" stroke-width="4.8"/><ellipse cx="100" cy="44" rx="24" ry="7" fill="none" stroke="#ffffff" stroke-width="1.4"/>`;
  if (sm.angel_halo === "ah_rose") {
    haloSvg = `<ellipse cx="100" cy="44" rx="25" ry="7" fill="none" stroke="#f472b6" stroke-width="4.8"/><ellipse cx="100" cy="44" rx="25" ry="7" fill="none" stroke="#fdf2f8" stroke-width="1.5"/>`;
  } else if (sm.angel_halo === "ah_stars") {
    haloSvg = `<ellipse cx="100" cy="44" rx="26" ry="7" fill="none" stroke="#fde047" stroke-width="3.6"/><polygon points="100,26 102,32 108,32 103,36 105,42 100,38 95,42 97,36 92,32 98,32" fill="#fef08a"/>`;
  } else if (sm.angel_halo === "ah_crown") {
    haloSvg = `<polygon points="78,56 76,36 88,46 100,30 112,46 124,36 122,56" fill="#fbbf24" stroke="#fef08a" stroke-width="1.6"/>`;
  } else if (sm.angel_halo === "ah_diamond") {
    haloSvg = `<ellipse cx="100" cy="44" rx="25" ry="7" fill="none" stroke="#38bdf8" stroke-width="4.5"/><ellipse cx="100" cy="44" rx="25" ry="7" fill="none" stroke="#ffffff" stroke-width="1.6"/><polygon points="100,24 108,34 100,44 92,34" fill="#bae6fd" stroke="#ffffff" stroke-width="1.2"/>`;
  } else if (sm.angel_halo === "ah_aurora") {
    haloSvg = `<ellipse cx="100" cy="44" rx="27" ry="7.5" fill="none" stroke="url(#${uid}_angAurora)" stroke-width="5"/>`;
  } else if (sm.angel_halo === "ah_sun") {
    haloSvg = `<circle cx="100" cy="60" r="36" fill="rgba(254,240,138,0.28)"/><ellipse cx="100" cy="42" rx="28" ry="8" fill="none" stroke="#f59e0b" stroke-width="5"/><ellipse cx="100" cy="42" rx="28" ry="8" fill="none" stroke="#fef9c3" stroke-width="2"/>`;
  }

  return `
    <svg width="${sizePx}" height="${Math.round(sizePx * 1.18)}" viewBox="0 0 200 236" fill="none" xmlns="http://www.w3.org/2000/svg" class="snowman-svg-art">
      <defs>
        <radialGradient id="${uid}_angAura" cx="50%" cy="48%" r="50%">
          <stop offset="0%" stop-color="${col.glow}"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
        </radialGradient>
        <linearGradient id="${uid}_angRobe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${robeColors.top}"/>
          <stop offset="55%" stop-color="${robeColors.mid}"/>
          <stop offset="100%" stop-color="${robeColors.bot}"/>
        </linearGradient>
        <linearGradient id="${uid}_angGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fef9c3"/><stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
        <linearGradient id="${uid}_angAurora" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#34d399"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#c084fc"/>
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="224" rx="46" ry="7" fill="rgba(0,0,0,0.32)"/>
      <circle cx="100" cy="128" r="88" fill="url(#${uid}_angAura)"/>
      ${angelCapeSvg}
      <!-- Glowing Angel Wings -->
      <path d="M 88 122 C 38 80, 12 106, 26 148 C 36 170, 66 164, 88 148 Z" fill="${wingFill}" stroke="${wingStroke}" stroke-width="2"/>
      <path d="M 112 122 C 162 80, 188 106, 174 148 C 164 170, 134 164, 112 148 Z" fill="${wingFill}" stroke="${wingStroke}" stroke-width="2"/>
      <!-- Angel Robe -->
      <path d="M 78 118 Q 100 110 122 118 L 144 210 Q 100 222 56 210 Z" fill="url(#${uid}_angRobe)" stroke="rgba(254,240,199,0.75)" stroke-width="2"/>
      <path d="M 76 138 Q 100 148 124 138" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/>
      <!-- Angel Sleeves & Hands (Holding the prop clearly!) -->
      <path d="M 78 128 Q 58 140 62 154" stroke="#ffffff" stroke-width="10" stroke-linecap="round" fill="none"/>
      <circle cx="62" cy="155" r="6" fill="#fde6d2"/>
      <path d="M 122 128 Q 140 138 142 152" stroke="#ffffff" stroke-width="10" stroke-linecap="round" fill="none"/>
      <circle cx="143" cy="153" r="6.5" fill="#fde6d2"/>
      <!-- Head -->
      <circle cx="100" cy="86" r="27" fill="#fde6d2" stroke="#fcd5b5" stroke-width="1.5"/>
      <path d="M 73 84 C 73 56, 127 56, 127 84 C 118 68, 82 68, 73 84 Z" fill="#f59e0b"/>
      <circle cx="91" cy="86" r="2.8" fill="#1e293b"/>
      <circle cx="109" cy="86" r="2.8" fill="#1e293b"/>
      <circle cx="83" cy="92" r="4" fill="#fda4af" opacity="0.5"/>
      <circle cx="117" cy="92" r="4" fill="#fda4af" opacity="0.5"/>
      <path d="M 93 96 Q 100 102 107 96" stroke="#9f1239" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${haloSvg}
      ${renderAngelPropVectorSvg(sm.angel_prop, uid)}
      ${renderLimitedAuraOverlaySvg(sm, uid)}
    </svg>
  `;
}

// ============================================================================
// 🧝 NISSEN & 🧝‍♀️ NISSEPIGEN (5.000 SNE EKSKLUSIVE FIGURER!)
// ============================================================================
function renderNisseAvatarSvg(sm, col, uid, sizePx, isGirl = false) {
  const tunicMain = isGirl ? "#be123c" : "#047857";
  const tunicTrim = isGirl ? "#f8fafc" : "#e11d48";
  const hatFill =
    sm.hat === "nissehue_ice"
      ? "#38bdf8"
      : sm.hat === "nissehue_gold"
      ? "#f59e0b"
      : "#dc2626";

  // Hat options on Nisse / Nissepige
  let hatSvg = `
    <g transform="translate(100, 62)">
      <path d="M -29 4 C -24 -34, 16 -46, 44 -14 C 28 -16, 16 -6, 16 4 Z" fill="${hatFill}"/>
      <rect x="-32" y="-2" width="52" height="11" rx="5.5" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.9"/>
      <circle cx="45" cy="-12" r="8" fill="#ffffff"/>
    </g>`;
  if (sm.hat === "crown") {
    hatSvg = `<polygon points="74,64 72,36 88,50 100,28 112,50 128,36 126,64" fill="#fbbf24" stroke="#fef08a" stroke-width="2"/>`;
  } else if (sm.hat === "tophat") {
    hatSvg = `<g transform="translate(100, 62)"><rect x="-28" y="-2" width="56" height="6" rx="3" fill="#0f172a"/><rect x="-18" y="-30" width="36" height="28" rx="3" fill="#1e293b"/><rect x="-18" y="-9" width="36" height="6" fill="#dc2626"/></g>`;
  } else if (sm.hat === "antlers") {
    hatSvg = `<g transform="translate(100, 62)" stroke="#92400e" stroke-width="4.2" stroke-linecap="round" fill="none"><path d="M -12 2 Q -24 -12 -28 -26 M -20 -12 L -12 -22 M -25 -18 L -34 -18"/><path d="M 12 2 Q 24 -12 28 -26 M 20 -12 L 12 -22 M 25 -18 L 34 -18"/></g>`;
  } else if (sm.hat === "halo") {
    hatSvg = `<ellipse cx="100" cy="40" rx="24" ry="7" fill="none" stroke="#fde047" stroke-width="4.5"/>`;
  } else if (sm.hat === "beanie") {
    hatSvg = `<g transform="translate(100, 62)"><path d="M -26 3 A 26 26 0 0 1 26 3 Z" fill="#0d9488"/><rect x="-28" y="-1" width="56" height="9" rx="4.5" fill="#14b8a6"/><circle cx="0" cy="-25" r="7" fill="#fef3c7"/></g>`;
  } else if (sm.hat === "tinka_hat") {
    // Iconic Danish Tinka knitted elf hat with Nordic diamond band & long hanging tail!
    hatSvg = `
      <g transform="translate(100, 62)">
        <path d="M -28 4 C -24 -28, 4 -44, 24 -24 C 38 -10, 44 12, 52 24 C 36 16, 26 4, 22 4 Z" fill="#b91c1c" stroke="#7f1d1d" stroke-width="1.4"/>
        <path d="M -24 -4 L -16 -12 L -8 -4 L 0 -12 L 8 -4 L 16 -12 L 22 -4" stroke="#f8fafc" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
        <rect x="-30" y="-2" width="58" height="11" rx="5.5" fill="#d6d3d1" stroke="#991b1b" stroke-width="1.5"/>
        <path d="M -24 3 L -18 0 L -12 6 L -6 0 L 0 6 L 6 0 L 12 6 L 18 0 L 24 3" stroke="#991b1b" stroke-width="1.6" fill="none"/>
        <circle cx="53" cy="25" r="7.5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>
      </g>`;
  }

  // Hand prop (shares Snowman hand catalog!)
  let propSvg = "";
  if (sm.hand === "candycane") {
    propSvg = `<g transform="translate(148, 128) rotate(12)"><path d="M 0 38 L 0 8 A 8 8 0 0 1 16 8" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M 0 38 L 0 8 A 8 8 0 0 1 16 8" stroke="#e11d48" stroke-width="6" stroke-dasharray="5 5" fill="none" stroke-linecap="round"/></g>`;
  } else if (sm.hand === "cocoa") {
    propSvg = `<g transform="translate(140, 140)"><rect x="0" y="0" width="18" height="17" rx="4" fill="#dc2626" stroke="#fde68a" stroke-width="1.5"/><path d="M 18 4 C 24 4, 24 13, 18 13" stroke="#dc2626" stroke-width="2.6" fill="none"/><ellipse cx="9" cy="1" rx="8" ry="3" fill="#fffbeb"/></g>`;
  } else if (sm.hand === "gift") {
    propSvg = `<g transform="translate(138, 138) rotate(-6)"><rect x="0" y="4" width="22" height="20" rx="3" fill="#10b981" stroke="#a7f3d0" stroke-width="1.2"/><rect x="9" y="4" width="4" height="20" fill="#fbbf24"/><rect x="0" y="12" width="22" height="4" fill="#fbbf24"/></g>`;
  } else if (sm.hand === "lantern") {
    propSvg = `<g transform="translate(140, 140)"><circle cx="9" cy="14" r="18" fill="rgba(251,191,36,0.28)"/><rect x="2" y="2" width="14" height="20" rx="4" fill="#1e293b" stroke="#fbbf24" stroke-width="1.8"/><rect x="5" y="6" width="8" height="12" rx="2" fill="#fef08a"/></g>`;
  } else if (sm.hand === "trophy") {
    propSvg = `<g transform="translate(138, 132)"><path d="M 3 0 L 19 0 L 16 14 Q 11 19 6 14 Z" fill="#fbbf24" stroke="#fef08a" stroke-width="1.2"/><rect x="9.5" y="16" width="3" height="7" fill="#f59e0b"/><rect x="5" y="22" width="12" height="4" rx="1.5" fill="#b45309"/></g>`;
  }

  // Face extras
  let faceExtra = "";
  if (sm.face === "shades") {
    faceExtra = `<rect x="81" y="79" width="16" height="9" rx="3" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/><rect x="103" y="79" width="16" height="9" rx="3" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/><line x1="97" y1="83" x2="103" y2="83" stroke="#38bdf8" stroke-width="1.8"/>`;
  } else if (sm.face === "gold_glasses") {
    faceExtra = `<g fill="rgba(254,240,138,0.16)" stroke="#fbbf24" stroke-width="1.8"><circle cx="90" cy="84" r="6.5"/><circle cx="110" cy="84" r="6.5"/><line x1="96.5" y1="84" x2="103.5" y2="84"/></g>`;
  } else if (sm.face === "santa_beard") {
    faceExtra = `<path d="M 83 94 Q 84 114 100 118 Q 116 114 117 94 Q 100 101 83 94 Z" fill="#ffffff"/>`;
  }

  // Braids for Nissepigen
  const braidsSvg = isGirl
    ? `<g>
         <path d="M 74 88 C 62 104, 62 126, 68 140" stroke="#b45309" stroke-width="9" stroke-linecap="round" fill="none"/>
         <path d="M 126 88 C 138 104, 138 126, 132 140" stroke="#b45309" stroke-width="9" stroke-linecap="round" fill="none"/>
         <circle cx="67" cy="138" r="5" fill="#e11d48"/>
         <circle cx="133" cy="138" r="5" fill="#e11d48"/>
       </g>`
    : "";

  return `
    <svg width="${sizePx}" height="${Math.round(sizePx * 1.18)}" viewBox="0 0 200 236" fill="none" xmlns="http://www.w3.org/2000/svg" class="snowman-svg-art">
      <defs>
        <radialGradient id="${uid}_nAura" cx="50%" cy="48%" r="50%">
          <stop offset="0%" stop-color="${col.glow}"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="224" rx="46" ry="7" fill="rgba(0,0,0,0.34)"/>
      <circle cx="100" cy="126" r="84" fill="url(#${uid}_nAura)"/>
      <!-- Boots -->
      <path d="M 76 196 L 76 214 Q 62 218 60 208 Q 66 204 76 204 Z" fill="#1e293b"/>
      <path d="M 124 196 L 124 214 Q 138 218 140 208 Q 134 204 124 204 Z" fill="#1e293b"/>
      <rect x="80" y="182" width="12" height="24" rx="4" fill="#f8fafc"/>
      <rect x="108" y="182" width="12" height="24" rx="4" fill="#f8fafc"/>
      <!-- Elf Tunic / Dress -->
      ${
        isGirl
          ? `<path d="M 76 116 Q 100 108 124 116 L 146 196 Q 100 208 54 196 Z" fill="${tunicMain}" stroke="${col.accent1}" stroke-width="2"/>
             <path d="M 80 156 L 120 156 L 130 194 Q 100 202 70 194 Z" fill="#ffffff" opacity="0.92"/>`
          : `<path d="M 74 116 Q 100 108 126 116 L 138 188 L 124 180 L 112 192 L 100 180 L 88 192 L 76 180 L 62 188 Z" fill="${tunicMain}" stroke="${col.accent1}" stroke-width="2"/>`
      }
      <!-- Gold Belt -->
      <rect x="68" y="152" width="64" height="10" rx="4" fill="#0f172a"/>
      <rect x="92" y="150" width="16" height="14" rx="3" fill="none" stroke="#fbbf24" stroke-width="2.6"/>
      <!-- White Collar -->
      <polygon points="78,118 90,132 100,122 110,132 122,118" fill="${tunicTrim}"/>
      <!-- Arms & Hands -->
      <path d="M 74 126 Q 54 140 58 156" stroke="${tunicMain}" stroke-width="11" stroke-linecap="round" fill="none"/>
      <circle cx="58" cy="157" r="6.5" fill="#fde6d2"/>
      <path d="M 126 126 Q 144 138 144 152" stroke="${tunicMain}" stroke-width="11" stroke-linecap="round" fill="none"/>
      <circle cx="144" cy="153" r="6.5" fill="#fde6d2"/>
      ${braidsSvg}
      <!-- Pointed Elf Ears -->
      <polygon points="73,82 54,74 71,94" fill="#fde6d2" stroke="#f5c6a5" stroke-width="1.2"/>
      <polygon points="127,82 146,74 129,94" fill="#fde6d2" stroke="#f5c6a5" stroke-width="1.2"/>
      <!-- Head -->
      <circle cx="100" cy="84" r="28" fill="#fde6d2" stroke="#fcd5b5" stroke-width="1.5"/>
      <path d="M 73 78 C 75 56, 125 56, 127 78 C 116 66, 84 66, 73 78 Z" fill="${isGirl ? "#b45309" : "#92400e"}"/>
      <circle cx="90" cy="84" r="3" fill="#0f172a"/>
      <circle cx="110" cy="84" r="3" fill="#0f172a"/>
      <circle cx="81" cy="91" r="4.5" fill="#fb7185" opacity="0.45"/>
      <circle cx="119" cy="91" r="4.5" fill="#fb7185" opacity="0.45"/>
      <path d="M 92 95 Q 100 102 108 95" stroke="#9f1239" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      ${faceExtra}
      ${hatSvg}
      ${propSvg}
      ${renderLimitedAuraOverlaySvg(sm, uid)}
    </svg>
  `;
}

function renderGodAvatarSvg(sm, col, uid, sizePx) {
  const auraColor =
    sm.god_aura === "ga_cosmos"
      ? "rgba(168, 85, 247, 0.55)"
      : sm.god_aura === "ga_lightning"
      ? "rgba(56, 189, 248, 0.55)"
      : "rgba(254, 240, 138, 0.78)";
  return `
    <svg width="${sizePx}" height="${Math.round(sizePx * 1.18)}" viewBox="0 0 200 236" fill="none" xmlns="http://www.w3.org/2000/svg" class="snowman-svg-art">
      <defs>
        <radialGradient id="${uid}_godSun" cx="50%" cy="42%" r="54%">
          <stop offset="0%" stop-color="${auraColor}"/>
          <stop offset="52%" stop-color="rgba(245, 158, 11, 0.28)"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
        </radialGradient>
        <linearGradient id="${uid}_godGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="50%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
      </defs>
      <circle cx="100" cy="112" r="95" fill="url(#${uid}_godSun)"/>
      <g stroke="rgba(254,240,138,0.55)" stroke-width="2.4" stroke-linecap="round">
        <line x1="100" y1="8" x2="100" y2="26"/><line x1="30" y1="38" x2="46" y2="52"/>
        <line x1="170" y1="38" x2="154" y2="52"/><line x1="12" y1="106" x2="32" y2="106"/>
        <line x1="188" y1="106" x2="168" y2="106"/>
      </g>
      <path d="M 84 114 C 24 62, 6 98, 22 146 C 34 176, 68 168, 88 148 Z" fill="rgba(255,251,235,0.95)" stroke="#fde047" stroke-width="2.2"/>
      <path d="M 116 114 C 176 62, 194 98, 178 146 C 166 176, 132 168, 112 148 Z" fill="rgba(255,251,235,0.95)" stroke="#fde047" stroke-width="2.2"/>
      <path d="M 74 114 Q 100 104 126 114 L 146 196 Q 100 208 54 196 Z" fill="#ffffff" stroke="#fbbf24" stroke-width="2.4"/>
      <path d="M 78 114 L 128 194" stroke="url(#${uid}_godGold)" stroke-width="10" stroke-linecap="round" opacity="0.9"/>
      <g fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2">
        <circle cx="56" cy="204" r="18"/><circle cx="80" cy="208" r="21"/><circle cx="106" cy="208" r="22"/>
        <circle cx="132" cy="206" r="19"/><circle cx="150" cy="202" r="15"/>
      </g>
      <circle cx="100" cy="82" r="25" fill="#fde6d2"/>
      <path d="M 76 88 Q 76 122 100 130 Q 124 122 124 88 Q 100 98 76 88 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.2"/>
      <circle cx="91" cy="80" r="3" fill="#0284c7"/><circle cx="91" cy="80" r="1.4" fill="#ffffff"/>
      <circle cx="109" cy="80" r="3" fill="#0284c7"/><circle cx="109" cy="80" r="1.4" fill="#ffffff"/>
      <ellipse cx="100" cy="34" rx="28" ry="7" fill="none" stroke="#fde047" stroke-width="4.2"/>
      <polygon points="78,60 76,38 90,50 100,32 110,50 124,38 122,60" fill="url(#${uid}_godGold)" stroke="#fef9c3" stroke-width="1.6"/>
      <text x="158" y="138" text-anchor="middle" font-size="30">${sm.god_aura === "ga_cosmos" ? "🌌" : "⚡"}</text>
      <text x="42" y="138" text-anchor="middle" font-size="22">✨</text>
      ${renderLimitedAuraOverlaySvg(sm, uid)}
    </svg>
  `;
}

export function renderSnowmanSvg(rawSnowman, sizePx = 180, options = {}) {
  const norm = normalizeSnowmanProfile(rawSnowman);
  // Resolve any custom Julemanden-added item IDs to their visual SVG template!
  const sm = { ...norm };
  for (const catId of Object.keys(SNOWMAN_CATALOG)) {
    if (sm[catId]) sm[catId] = resolveVisualItemId(catId, sm[catId]);
  }
  const col = AVATAR_COLORS[sm.colorIdx] || AVATAR_COLORS[0];
  const uid = `sm${++svgInstanceCounter}`;

  if (sm.avatarType === "god") return renderGodAvatarSvg(sm, col, uid, sizePx);
  if (sm.avatarType === "angel") return renderAngelAvatarSvg(sm, col, uid, sizePx);
  if (sm.avatarType === "bauble") return renderBaubleAvatarSvg(sm, col, uid, sizePx, options.initials || "🎄");
  if (sm.avatarType === "nisse") return renderNisseAvatarSvg(sm, col, uid, sizePx, false);
  if (sm.avatarType === "nissepige") return renderNisseAvatarSvg(sm, col, uid, sizePx, true);

  const balls = getActiveSnowballsCount(sm);

  // Layout coordinates inside 200x240 viewBox depending on ball count (2..5)
  const layouts = {
    2: [
      { cy: 174, r: 44 }, // Bottom body
      { cy: 112, r: 30 }  // Head
    ],
    3: [
      { cy: 186, r: 40 }, // Bottom
      { cy: 136, r: 31 }, // Middle
      { cy: 92, r: 25 }   // Head
    ],
    4: [
      { cy: 194, r: 36 },
      { cy: 152, r: 29 },
      { cy: 114, r: 24 },
      { cy: 80, r: 20 }
    ],
    5: [
      { cy: 199, r: 33 },
      { cy: 163, r: 27 },
      { cy: 130, r: 23 },
      { cy: 100, r: 19.5 },
      { cy: 72, r: 17 }
    ]
  };

  const stack = layouts[balls] || layouts[2];
  const head = stack[stack.length - 1];
  const torso = stack.length >= 2 ? stack[stack.length - 2] : stack[0];
  const bottom = stack[0];
  const cx = 100;

  // Aura glow for high-tier 4 & 5 ball snowmen
  const auraSvg =
    balls >= 4
      ? `<circle cx="${cx}" cy="134" r="${balls === 5 ? 86 : 76}" fill="url(#${uid}_aura)" opacity="0.85" />`
      : "";

  // Superhero cape goes BEHIND the snowballs
  const capeSvg =
    sm.outfit === "cape"
      ? `<path d="M ${cx - torso.r * 0.75} ${torso.cy - torso.r * 0.6} L ${cx - torso.r * 1.45} ${bottom.cy + bottom.r * 0.65} Q ${cx} ${bottom.cy + bottom.r * 0.95} ${cx + torso.r * 1.45} ${bottom.cy + bottom.r * 0.65} L ${cx + torso.r * 0.75} ${torso.cy - torso.r * 0.6} Z" fill="url(#${uid}_redGrad)" stroke="#fde68a" stroke-width="2" />`
      : "";

  // Arms (left & right twig arms + held prop on the right hand!)
  const armY = torso.cy - torso.r * 0.1;
  const leftEndX = cx - torso.r - 24;
  const leftEndY = armY - 14;
  const rightEndX = cx + torso.r + 24;
  const rightEndY = armY - 16;

  let armsSvg = `
    <g stroke="#784421" stroke-width="4.2" stroke-linecap="round" fill="none">
      <path d="M ${cx - torso.r + 3} ${armY} Q ${cx - torso.r - 12} ${armY - 3} ${leftEndX} ${leftEndY}" />
      <path d="M ${leftEndX + 8} ${leftEndY + 5} L ${leftEndX + 2} ${leftEndY - 9}" stroke-width="2.6" />
      <path d="M ${cx + torso.r - 3} ${armY} Q ${cx + torso.r + 12} ${armY - 4} ${rightEndX} ${rightEndY}" />
      <path d="M ${rightEndX - 8} ${rightEndY + 5} L ${rightEndX - 2} ${rightEndY - 9}" stroke-width="2.6" />
    </g>
  `;

  // Held items on right hand
  let handPropSvg = "";
  if (sm.hand === "candycane") {
    handPropSvg = `
      <g transform="translate(${rightEndX - 2}, ${rightEndY - 22}) rotate(14)">
        <path d="M 0 38 L 0 8 A 8 8 0 0 1 16 8" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M 0 38 L 0 8 A 8 8 0 0 1 16 8" stroke="#e11d48" stroke-width="6" stroke-dasharray="5 5" fill="none" stroke-linecap="round"/>
      </g>`;
  } else if (sm.hand === "cocoa") {
    handPropSvg = `
      <g transform="translate(${rightEndX - 10}, ${rightEndY - 12})">
        <path d="M 5 -4 Q 3 -10 7 -14 M 12 -4 Q 10 -10 14 -14" stroke="#e2e8f0" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.75"/>
        <rect x="0" y="0" width="18" height="17" rx="4" fill="#dc2626" stroke="#fde68a" stroke-width="1.5"/>
        <path d="M 18 4 C 24 4, 24 13, 18 13" stroke="#dc2626" stroke-width="2.6" fill="none"/>
        <ellipse cx="9" cy="1" rx="8" ry="3" fill="#fffbeb"/>
      </g>`;
  } else if (sm.hand === "gift") {
    handPropSvg = `
      <g transform="translate(${rightEndX - 12}, ${rightEndY - 14}) rotate(-8)">
        <rect x="0" y="4" width="22" height="20" rx="3" fill="#10b981" stroke="#a7f3d0" stroke-width="1.2"/>
        <rect x="9" y="4" width="4" height="20" fill="#fbbf24"/>
        <rect x="0" y="12" width="22" height="4" fill="#fbbf24"/>
        <circle cx="8" cy="3" r="3.5" fill="#fbbf24"/><circle cx="14" cy="3" r="3.5" fill="#fbbf24"/>
      </g>`;
  } else if (sm.hand === "lantern") {
    handPropSvg = `
      <g transform="translate(${rightEndX - 9}, ${rightEndY - 6})">
        <circle cx="9" cy="14" r="18" fill="rgba(251,191,36,0.28)"/>
        <path d="M 4 2 Q 9 -5 14 2" stroke="#f59e0b" stroke-width="2" fill="none"/>
        <rect x="2" y="2" width="14" height="20" rx="4" fill="#1e293b" stroke="#fbbf24" stroke-width="1.8"/>
        <rect x="5" y="6" width="8" height="12" rx="2" fill="#fef08a"/>
      </g>`;
  } else if (sm.hand === "trophy") {
    handPropSvg = `
      <g transform="translate(${rightEndX - 11}, ${rightEndY - 18})">
        <path d="M 3 0 L 19 0 L 16 14 Q 11 19 6 14 Z" fill="url(#${uid}_goldGrad)" stroke="#fef08a" stroke-width="1.2"/>
        <path d="M 3 3 C -2 3, -2 10, 4 10 M 19 3 C 24 3, 24 10, 18 10" stroke="#fbbf24" stroke-width="2" fill="none"/>
        <rect x="9.5" y="16" width="3" height="7" fill="#f59e0b"/>
        <rect x="5" y="22" width="12" height="4" rx="1.5" fill="#b45309"/>
      </g>`;
  }

  // Snowball Spheres (bottom to top)
  const ballsSvg = stack
    .map(
      (b) => `
      <circle cx="${cx}" cy="${b.cy}" r="${b.r}" fill="url(#${uid}_snowGrad)" stroke="rgba(186,230,253,0.55)" stroke-width="1.4" />
      <ellipse cx="${cx - b.r * 0.28}" cy="${b.cy - b.r * 0.28}" rx="${b.r * 0.25}" ry="${b.r * 0.16}" fill="rgba(255,255,255,0.75)" transform="rotate(-24 ${cx - b.r * 0.28} ${b.cy - b.r * 0.28})" />
    `
    )
    .join("");

  // Outfit / Buttons on torso (and extra balls)
  let outfitSvg = "";
  if (sm.outfit === "coal" || sm.outfit === "cape") {
    outfitSvg = `
      <circle cx="${cx}" cy="${torso.cy - torso.r * 0.25}" r="3.4" fill="#1e293b"/>
      <circle cx="${cx}" cy="${torso.cy + torso.r * 0.18}" r="3.4" fill="#1e293b"/>
      <circle cx="${cx}" cy="${torso.cy + torso.r * 0.56}" r="3.4" fill="#1e293b"/>
    `;
  } else if (sm.outfit === "sweater") {
    const swR = torso.r * 0.94;
    outfitSvg = `
      <g>
        <ellipse cx="${cx}" cy="${torso.cy + 2}" rx="${swR}" ry="${torso.r * 0.72}" fill="#be123c" opacity="0.94"/>
        <path d="M ${cx - swR + 4} ${torso.cy - 2} L ${cx - swR * 0.45} ${torso.cy - 9} L ${cx} ${torso.cy - 2} L ${cx + swR * 0.45} ${torso.cy - 9} L ${cx + swR - 4} ${torso.cy - 2}" stroke="#fde68a" stroke-width="2.4" fill="none"/>
        <circle cx="${cx - 10}" cy="${torso.cy + 8}" r="2.2" fill="#ecfdf5"/>
        <circle cx="${cx}" cy="${torso.cy + 8}" r="2.6" fill="#fde68a"/>
        <circle cx="${cx + 10}" cy="${torso.cy + 8}" r="2.2" fill="#ecfdf5"/>
      </g>`;
  } else if (sm.outfit === "vest") {
    const r = torso.r * 0.94;
    outfitSvg = `
      <g>
        <ellipse cx="${cx}" cy="${torso.cy + 2}" rx="${r}" ry="${torso.r * 0.74}" fill="#047857" opacity="0.94"/>
        <rect x="${cx - r + 2}" y="${torso.cy + torso.r * 0.22}" width="${(r - 2) * 2}" height="7" rx="3" fill="#0f172a"/>
        <rect x="${cx - 6}" y="${torso.cy + torso.r * 0.17}" width="12" height="10" rx="2" fill="none" stroke="#fbbf24" stroke-width="2.4"/>
        <circle cx="${cx}" cy="${torso.cy - 6}" r="2.6" fill="#fde68a"/>
      </g>`;
  } else if (sm.outfit === "tuxedo") {
    const r = torso.r * 0.9;
    outfitSvg = `
      <g>
        <ellipse cx="${cx}" cy="${torso.cy + 3}" rx="${r}" ry="${torso.r * 0.72}" fill="#0f172a"/>
        <polygon points="${cx - 10},${torso.cy - torso.r * 0.55} ${cx + 10},${torso.cy - torso.r * 0.55} ${cx},${torso.cy + torso.r * 0.45}" fill="#f8fafc"/>
        <circle cx="${cx}" cy="${torso.cy - 3}" r="2.2" fill="#1e293b"/>
        <circle cx="${cx}" cy="${torso.cy + 6}" r="2.2" fill="#1e293b"/>
      </g>`;
  } else if (sm.outfit === "fairy_lights") {
    const r = torso.r * 0.95;
    outfitSvg = `
      <g>
        <path d="M ${cx - r} ${torso.cy - 6} Q ${cx} ${torso.cy + 14} ${cx + r} ${torso.cy - 6}" stroke="#334155" stroke-width="2" fill="none"/>
        <circle cx="${cx - r * 0.65}" cy="${torso.cy + 1}" r="4.2" fill="#fbbf24"/>
        <circle cx="${cx - r * 0.22}" cy="${torso.cy + 5}" r="4.2" fill="#f43f5e"/>
        <circle cx="${cx + r * 0.22}" cy="${torso.cy + 5}" r="4.2" fill="#38bdf8"/>
        <circle cx="${cx + r * 0.65}" cy="${torso.cy + 1}" r="4.2" fill="#34d399"/>
      </g>`;
  }

  // Scarf right between head and torso
  const neckY = head.cy + head.r - 3;
  const neckW = head.r * 1.15;
  let scarfSvg = "";
  if (sm.scarf === "scarf_red" || sm.scarf === "scarf_emerald" || sm.scarf === "scarf_gold" || sm.scarf === "scarf_aurora") {
    const colors = {
      scarf_red: { main: "#dc2626", stripe: "#ffffff" },
      scarf_emerald: { main: "#059669", stripe: "#fde68a" },
      scarf_gold: { main: "#d97706", stripe: "#fef3c7" },
      scarf_aurora: { main: `url(#${uid}_auroraGrad)`, stripe: "#e0f2fe" }
    }[sm.scarf];
    scarfSvg = `
      <g>
        <rect x="${cx - neckW}" y="${neckY - 4}" width="${neckW * 2}" height="10" rx="5" fill="${colors.main}" />
        <path d="M ${cx + neckW * 0.32} ${neckY + 3} L ${cx + neckW * 0.56} ${neckY + 26} L ${cx + neckW * 0.14} ${neckY + 28} L ${cx + neckW * 0.04} ${neckY + 3} Z" fill="${colors.main}" />
        <line x1="${cx - neckW * 0.5}" y1="${neckY - 4}" x2="${cx - neckW * 0.5}" y2="${neckY + 6}" stroke="${colors.stripe}" stroke-width="3" />
        <line x1="${cx + neckW * 0.1}" y1="${neckY - 4}" x2="${cx + neckW * 0.1}" y2="${neckY + 6}" stroke="${colors.stripe}" stroke-width="3" />
        <line x1="${cx + neckW * 0.12}" y1="${neckY + 18}" x2="${cx + neckW * 0.48}" y2="${neckY + 17}" stroke="${colors.stripe}" stroke-width="3" />
      </g>`;
  } else if (sm.scarf === "bowtie") {
    scarfSvg = `
      <g transform="translate(${cx}, ${neckY + 1})">
        <polygon points="-14,-6 0,0 -14,6" fill="#e11d48" stroke="#fda4af" stroke-width="1"/>
        <polygon points="14,-6 0,0 14,6" fill="#e11d48" stroke="#fda4af" stroke-width="1"/>
        <circle cx="0" cy="0" r="3.5" fill="#fbbf24"/>
      </g>`;
  }

  // Face (Cheeks, Eyes, Carrot Nose, Smile + Eyewear / Beard)
  const hs = head.r / 28; // scale factor relative to a 28px head
  const eyeY = head.cy - 4 * hs;
  const eyeX = 8.5 * hs;
  let faceSvg = `
    <circle cx="${cx - 13 * hs}" cy="${head.cy + 4 * hs}" r="${4.2 * hs}" fill="#fda4af" opacity="0.45"/>
    <circle cx="${cx + 13 * hs}" cy="${head.cy + 4 * hs}" r="${4.2 * hs}" fill="#fda4af" opacity="0.45"/>
  `;

  if (sm.face === "star_eyes") {
    faceSvg += `
      <text x="${cx - eyeX}" y="${eyeY + 3.5 * hs}" text-anchor="middle" font-size="${11 * hs}">⭐</text>
      <text x="${cx + eyeX}" y="${eyeY + 3.5 * hs}" text-anchor="middle" font-size="${11 * hs}">⭐</text>
    `;
  } else {
    faceSvg += `
      <circle cx="${cx - eyeX}" cy="${eyeY}" r="${2.8 * hs}" fill="#0f172a"/>
      <circle cx="${cx - eyeX - 0.8 * hs}" cy="${eyeY - 0.9 * hs}" r="${0.9 * hs}" fill="#ffffff"/>
      <circle cx="${cx + eyeX}" cy="${eyeY}" r="${2.8 * hs}" fill="#0f172a"/>
      <circle cx="${cx + eyeX - 0.8 * hs}" cy="${eyeY - 0.9 * hs}" r="${0.9 * hs}" fill="#ffffff"/>
    `;
  }

  // Cute Smile & Carrot Nose
  faceSvg += `
    <path d="M ${cx - 8 * hs} ${head.cy + 8.5 * hs} Q ${cx} ${head.cy + 14.5 * hs} ${cx + 8 * hs} ${head.cy + 8.5 * hs}" stroke="#1e293b" stroke-width="${2 * hs}" fill="none" stroke-linecap="round"/>
    <polygon points="${cx},${head.cy - 1 * hs} ${cx + 17 * hs},${head.cy + 3.5 * hs} ${cx},${head.cy + 5.5 * hs}" fill="#f97316" stroke="#ea580c" stroke-width="0.8"/>
  `;

  // Extra Face Accessories
  if (sm.face === "shades") {
    faceSvg += `
      <g>
        <rect x="${cx - 17 * hs}" y="${eyeY - 4.5 * hs}" width="${14 * hs}" height="${9 * hs}" rx="${3 * hs}" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/>
        <rect x="${cx + 3 * hs}" y="${eyeY - 4.5 * hs}" width="${14 * hs}" height="${9 * hs}" rx="${3 * hs}" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/>
        <line x1="${cx - 3 * hs}" y1="${eyeY - 1 * hs}" x2="${cx + 3 * hs}" y2="${eyeY - 1 * hs}" stroke="#38bdf8" stroke-width="1.8"/>
      </g>`;
  } else if (sm.face === "gold_glasses") {
    faceSvg += `
      <g fill="rgba(254,240,138,0.16)" stroke="#fbbf24" stroke-width="1.8">
        <circle cx="${cx - eyeX}" cy="${eyeY}" r="${6.2 * hs}"/>
        <circle cx="${cx + eyeX}" cy="${eyeY}" r="${6.2 * hs}"/>
        <line x1="${cx - eyeX + 6.2 * hs}" y1="${eyeY}" x2="${cx + eyeX - 6.2 * hs}" y2="${eyeY}"/>
      </g>`;
  } else if (sm.face === "ski_goggles") {
    faceSvg += `
      <g>
        <rect x="${cx - 18 * hs}" y="${eyeY - 6 * hs}" width="${36 * hs}" height="${11 * hs}" rx="${5 * hs}" fill="url(#${uid}_auroraGrad)" stroke="#f8fafc" stroke-width="1.8"/>
        <path d="M ${cx - 12 * hs} ${eyeY - 3 * hs} L ${cx - 4 * hs} ${eyeY + 2 * hs}" stroke="rgba(255,255,255,0.6)" stroke-width="2"/>
      </g>`;
  } else if (sm.face === "santa_beard") {
    faceSvg += `
      <path d="M ${cx - 15 * hs} ${head.cy + 6 * hs} Q ${cx - 14 * hs} ${head.cy + 26 * hs} ${cx} ${head.cy + 29 * hs} Q ${cx + 14 * hs} ${head.cy + 26 * hs} ${cx + 15 * hs} ${head.cy + 6 * hs} Q ${cx} ${head.cy + 13 * hs} ${cx - 15 * hs} ${head.cy + 6 * hs} Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
    `;
  }

  // Hat sitting cleanly on top of head!
  const hatY = head.cy - head.r + 5 * hs;
  let hatSvg = "";

  if (sm.hat === "nissehue_red" || sm.hat === "nissehue_ice" || sm.hat === "nissehue_gold") {
    const hatFill =
      sm.hat === "nissehue_ice"
        ? `url(#${uid}_iceGrad)`
        : sm.hat === "nissehue_gold"
        ? `url(#${uid}_goldGrad)`
        : `url(#${uid}_redGrad)`;
    hatSvg = `
      <g transform="translate(${cx}, ${hatY}) scale(${hs})">
        <path d="M -25 2 C -22 -28, 10 -38, 36 -14 C 22 -16, 12 -8, 12 2 Z" fill="${hatFill}" />
        <rect x="-28" y="-3" width="44" height="10.5" rx="5.2" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.8"/>
        <circle cx="37" cy="-12" r="7.5" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.8"/>
      </g>`;
  } else if (sm.hat === "tophat") {
    hatSvg = `
      <g transform="translate(${cx}, ${hatY}) scale(${hs})">
        <rect x="-27" y="-2" width="54" height="6" rx="3" fill="#0f172a" stroke="#334155" stroke-width="1"/>
        <rect x="-17" y="-30" width="34" height="29" rx="3" fill="#1e293b"/>
        <rect x="-17" y="-9" width="34" height="6" fill="#dc2626"/>
      </g>`;
  } else if (sm.hat === "crown") {
    hatSvg = `
      <g transform="translate(${cx}, ${hatY}) scale(${hs})">
        <polygon points="-22,2 -24,-22 -10,-10 0,-28 10,-10 24,-22 22,2" fill="url(#${uid}_goldGrad)" stroke="#fef08a" stroke-width="1.5"/>
        <circle cx="0" cy="-28" r="3" fill="#f43f5e"/>
        <circle cx="-24" cy="-22" r="2.6" fill="#38bdf8"/>
        <circle cx="24" cy="-22" r="2.6" fill="#34d399"/>
      </g>`;
  } else if (sm.hat === "antlers") {
    hatSvg = `
      <g transform="translate(${cx}, ${hatY}) scale(${hs})" stroke="#92400e" stroke-width="4.2" stroke-linecap="round" fill="none">
        <path d="M -12 2 Q -24 -12 -28 -26 M -20 -12 L -12 -22 M -25 -18 L -34 -18"/>
        <path d="M 12 2 Q 24 -12 28 -26 M 20 -12 L 12 -22 M 25 -18 L 34 -18"/>
      </g>`;
  } else if (sm.hat === "beanie") {
    hatSvg = `
      <g transform="translate(${cx}, ${hatY}) scale(${hs})">
        <path d="M -24 2 A 24 24 0 0 1 24 2 Z" fill="#0d9488"/>
        <rect x="-26" y="-2" width="52" height="9" rx="4.5" fill="#14b8a6" stroke="#99f6e4" stroke-width="1"/>
        <circle cx="0" cy="-24" r="7" fill="#fef3c7"/>
      </g>`;
  } else if (sm.hat === "halo") {
    hatSvg = `
      <g transform="translate(${cx}, ${hatY}) scale(${hs})">
        <ellipse cx="0" cy="-16" rx="22" ry="6.5" fill="none" stroke="#fde047" stroke-width="4.5" opacity="0.95"/>
        <ellipse cx="0" cy="-16" rx="22" ry="6.5" fill="none" stroke="#ffffff" stroke-width="1.4"/>
      </g>`;
  } else if (sm.hat === "tinka_hat") {
    // Iconic Danish Tinka knitted elf hat with Nordic knit pattern & long hanging pom-pom!
    hatSvg = `
      <g transform="translate(${cx}, ${hatY}) scale(${hs})">
        <path d="M -26 3 C -22 -28, 4 -42, 22 -22 C 36 -8, 42 14, 48 26 C 34 17, 24 5, 20 3 Z" fill="#b91c1c" stroke="#7f1d1d" stroke-width="1.3"/>
        <path d="M -22 -5 L -14 -12 L -6 -5 L 2 -12 L 10 -5 L 18 -12" stroke="#f8fafc" stroke-width="2.3" fill="none" stroke-linejoin="round"/>
        <rect x="-28" y="-3" width="54" height="10.5" rx="5.2" fill="#d6d3d1" stroke="#991b1b" stroke-width="1.4"/>
        <path d="M -22 2 L -16 -1 L -10 5 L -4 -1 L 2 5 L 8 -1 L 14 5 L 20 2" stroke="#991b1b" stroke-width="1.5" fill="none"/>
        <circle cx="49" cy="27" r="7.2" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>
      </g>`;
  }

  return `
    <svg width="${sizePx}" height="${Math.round(sizePx * 1.18)}" viewBox="0 0 200 236" fill="none" xmlns="http://www.w3.org/2000/svg" class="snowman-svg-art">
      <defs>
        <radialGradient id="${uid}_snowGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="${col.snowTop}"/>
          <stop offset="68%" stop-color="${col.snowMid}"/>
          <stop offset="100%" stop-color="${col.snowEdge}"/>
        </radialGradient>
        <radialGradient id="${uid}_aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${balls === 5 ? "rgba(251,191,36,0.38)" : col.glow}"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
        </radialGradient>
        <linearGradient id="${uid}_redGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f43f5e"/>
          <stop offset="100%" stop-color="#be123c"/>
        </linearGradient>
        <linearGradient id="${uid}_iceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#1d4ed8"/>
        </linearGradient>
        <linearGradient id="${uid}_goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="55%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
        <linearGradient id="${uid}_auroraGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#34d399"/>
          <stop offset="50%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#c084fc"/>
        </linearGradient>
      </defs>

      <!-- Soft Snow Shadow -->
      <ellipse cx="${cx}" cy="224" rx="${bottom.r + 12}" ry="8" fill="rgba(0,0,0,0.35)" />
      ${auraSvg}
      ${capeSvg}
      ${armsSvg}
      ${ballsSvg}
      ${outfitSvg}
      ${scarfSvg}
      ${faceSvg}
      ${hatSvg}
      ${handPropSvg}
      ${renderLimitedAuraOverlaySvg(sm, uid)}
    </svg>
  `;
}

// ============================================================================
// 🧠 DAGENS JULE-QUIZ (30+ Sjove Danske Jule-Spørgsmål – 3 Nye Hver Dag!)
// ============================================================================
const DAILY_QUIZ_BANK = [
  { q: "Hvilken berømt julesang starter med ordene 'På loftet sidder nissen...'?", options: ["Med sin julegrød", "Med en pose slik", "Og kigger på stjerner", "Og pakker gaver ind"], correct: 0 },
  { q: "Hvad hedder rensdyret med den lysende røde tud?", options: ["Bambi", "Rudolf", "Komet", "Blitzen"], correct: 1 },
  { q: "Hvilken dato fejrer vi juleaften i Danmark?", options: ["23. december", "24. december", "25. december", "31. december"], correct: 1 },
  { q: "Hvad gemmer man traditionelt nede i risalamanden?", options: ["En pebernød", "En chokolademønt", "En hel mandel", "En lille nisse"], correct: 2 },
  { q: "Hvilket land siges at have opfundet traditionen med at pynte juletræ indendørs?", options: ["USA", "Tyskland", "Italien", "Spanien"], correct: 1 },
  { q: "Hvad hedder nissen i 'Tinkas Juleeventyr'?", options: ["Lasse", "Tinka", "Nisse-Pelle", "Pyrus"], correct: 1 },
  { q: "Hvor mange låger er der i en klassisk dansk julekalender?", options: ["12 låger", "20 låger", "24 låger", "31 låger"], correct: 2 },
  { q: "Hvilken krydderi giver brunkager og pebernødder deres klassiske juleduft?", options: ["Karry", "Kanel & Nelliker", "Oregano", "Basilikum"], correct: 1 },
  { q: "Hvad hedder den kendte DR-julekalender fra 2003 om en nissepige i en skov?", options: ["Jesus & Josefine", "Nissebanden i Grønland", "Absalons Hemmelighed", "Jul på Slottet"], correct: 0 },
  { q: "Hvad får man traditionelt, hvis man finder mandlen i risalamanden?", options: ["Opvasken", "Mandelgaven", "En ekstra nissehue", "Fri fra skole"], correct: 1 },
  { q: "Hvor mange rensdyr trækker oprindeligt Julemandens slæde (inkl. Rudolf)?", options: ["4 rensdyr", "6 rensdyr", "9 rensdyr", "12 rensdyr"], correct: 2 },
  { q: "Hvad er den klassiske drik som nisser elsker til deres risengrød?", options: ["Kold mælk", "Hvidtøl / Nisseøl", "Appelsinjuice", "Kaffe"], correct: 1 },
  { q: "Hvilken kendt dansk julekalender handler om nissen Pyrus i Rigsarkivet?", options: ["Alletiders Jul", "Bamses Julerejse", "Pagten", "Tidsrejsen"], correct: 0 },
  { q: "Hvad kalder man de runde julekager man ofte spiser med flormelis og syltetøj?", options: ["Klejner", "Æbleskiver", "Vaniljekranse", "Jødekager"], correct: 1 },
  { q: "Hvilken farve har Julemandens dragt i dag næsten overalt i verden?", options: ["Grøn og gul", "Rød og hvid", "Blå og sølv", "Lilla og guld"], correct: 1 },
  { q: "Hvad hedder sangen hvor vi synger 'Nu er det jul igen, og nu er det jul igen...'?", options: ["Højt fra træets grønne top", "Nu er det jul igen", "Glade Jul", "Bjældeklang"], correct: 1 },
  { q: "Hvilken slags fugl spiser mange danskere juleaften sammen med flæskesteg?", options: ["And", "Struds", "Måge", "Pingvin"], correct: 0 },
  { q: "Hvad hedder nissen fra 'Nissebanden' der altid siger 'Hva' så?' og laver grød?", options: ["Lunte", "Hr. Mortensen", "Skipper", "Gemyse"], correct: 0 },
  { q: "Hvilken figur sætter man typisk helt øverst i toppen af juletræet?", options: ["En snemand", "En julestjerne", "En julekugle", "En sok"], correct: 1 },
  { q: "Hvad hedder den berømte amerikanske julefilm om drengen Kevin der bliver glemt?", options: ["Alene Hjemme", "Polarekspressen", "Elf", "Grinchen"], correct: 0 },
  { q: "Hvilken grøn skabning forsøger at stjæle julen fra Hvem-by?", options: ["Shrek", "Grinchen", "Yoda", "Hulk"], correct: 1 },
  { q: "Hvad hedder det store julemarked midt i København med millioner af julelys?", options: ["Bakken", "Tivoli", "BonBon-Land", "Lalandia"], correct: 1 },
  { q: "Hvor bor Julemanden ifølge dansk juletradition?", options: ["På Grønland / Nordpolen", "På Bornholm", "I Sahara", "På Hawaii"], correct: 0 },
  { q: "Hvad hedder den hvide, søde sauce eller røde sauce man hælder over risalamande?", options: ["Ketchup", "Kirsebærsauce", "Bearnaise", "Pesto"], correct: 1 },
  { q: "Hvilken sang har omkvædet 'Jingle bells, jingle bells, jingle all the way'?", options: ["Silent Night", "Bjældeklang (Jingle Bells)", "Last Christmas", "White Christmas"], correct: 1 },
  { q: "Hvilken popgruppe lavede julehittet 'Last Christmas'?", options: ["ABBA", "Wham!", "Queen", "Coldplay"], correct: 1 },
  { q: "Hvad plejer man at hænge op ved pejsen eller sengen, så nissen kan lægge små gaver i den?", options: ["En gummistøvle", "En julesok", "En cykelhjelm", "Et tørklæde"], correct: 1 },
  { q: "Hvad fletter man typisk af glanspapir og hænger på juletræet i Danmark?", options: ["Julehjerter", "Papirfly", "Origami-frøer", "Kasketter"], correct: 0 },
  { q: "Hvor mange søndage er der i advent?", options: ["2 søndage", "3 søndage", "4 søndage", "5 søndage"], correct: 2 },
  { q: "Hvad kalder man lyset man brænder lidt ned hver dag fra 1. til 24. december?", options: ["Kalenderlys", "Fødselsdagslys", "Stjernekaster", "Lommelygte"], correct: 0 }
];

export function getTodaysQuizQuestions() {
  const key = getTodayDateKey();
  // Deterministic seed from today's date so everyone in class gets the SAME 3 questions today!
  let seed = 0;
  for (let i = 0; i < key.length; i++) {
    seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
  }
  const indices = new Set();
  let step = 0;
  while (indices.size < 3) {
    const idx = (seed + step * 7) % DAILY_QUIZ_BANK.length;
    indices.add(idx);
    step++;
  }
  return Array.from(indices).map((i) => DAILY_QUIZ_BANK[i]);
}
