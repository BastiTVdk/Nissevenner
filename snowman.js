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

export const SNOWMAN_CATEGORIES = [
  { id: "hat", label: "🎅 Hue & Hat" },
  { id: "scarf", label: "🧣 Halstørklæde" },
  { id: "face", label: "🕶️ Briller & Stil" },
  { id: "outfit", label: "🧥 Tøj & Knapper" },
  { id: "hand", label: "🎁 I Hånden" }
];

export const SNOWMAN_CATALOG = {
  hat: [
    { id: "nissehue_red", name: "Rød Nissehue", emoji: "🎅", cost: 0, starter: true },
    { id: "nissehue_ice", name: "Nordlys-Nissehue", emoji: "❄️", cost: 60 },
    { id: "beanie", name: "Hygge-Strikkehue", emoji: "🧶", cost: 75 },
    { id: "antlers", name: "Rudolf Gevir", emoji: "🦌", cost: 95 },
    { id: "tophat", name: "Gentleman Tophat", emoji: "🎩", cost: 120 },
    { id: "nissehue_gold", name: "Guld-Nissehue", emoji: "✨", cost: 160 },
    { id: "halo", name: "Jule-Glorie", emoji: "😇", cost: 210 },
    { id: "crown", name: "Snemands-Krone", emoji: "👑", cost: 260 }
  ],
  scarf: [
    { id: "none", name: "Ingen", emoji: "➖", cost: 0, starter: true },
    { id: "scarf_red", name: "Rød/Hvid Stribet", emoji: "🧣", cost: 50 },
    { id: "scarf_emerald", name: "Smaragdgrøn Strik", emoji: "💚", cost: 70 },
    { id: "bowtie", name: "Festlig Rød Sløjfe", emoji: "🎀", cost: 85 },
    { id: "scarf_gold", name: "Champagne Silke", emoji: "✨", cost: 125 },
    { id: "scarf_aurora", name: "Nordlys-Tørklæde", emoji: "🌌", cost: 185 }
  ],
  face: [
    { id: "classic", name: "Klassisk Gulerod", emoji: "🥕", cost: 0, starter: true },
    { id: "shades", name: "Cool Solbriller", emoji: "🕶️", cost: 80 },
    { id: "gold_glasses", name: "Guld-Briller", emoji: "👓", cost: 95 },
    { id: "ski_goggles", name: "Alpe-Skibriller", emoji: "🥽", cost: 135 },
    { id: "santa_beard", name: "Julemands-Skæg", emoji: "🎅", cost: 155 },
    { id: "star_eyes", name: "Stjerne-Øjne", emoji: "🤩", cost: 180 }
  ],
  outfit: [
    { id: "coal", name: "Klassiske Kulknapper", emoji: "⚫", cost: 0, starter: true },
    { id: "sweater", name: "Strik-Julesweater", emoji: "🧶", cost: 90 },
    { id: "vest", name: "Nisse-Jakke & Bælte", emoji: "🎄", cost: 135 },
    { id: "fairy_lights", name: "Glødende Lyskæde", emoji: "💡", cost: 165 },
    { id: "tuxedo", name: "Gallasmoking", emoji: "🤵", cost: 195 },
    { id: "cape", name: "Super-Nisse Kappe", emoji: "🦸", cost: 230 }
  ],
  hand: [
    { id: "twigs", name: "Klassiske Trægrene", emoji: "🌿", cost: 0, starter: true },
    { id: "candycane", name: "Kæmpe Sukkerstok", emoji: "🍬", cost: 65 },
    { id: "cocoa", name: "Varm Kakao", emoji: "☕", cost: 85 },
    { id: "gift", name: "Hemmelig Julegave", emoji: "🎁", cost: 110 },
    { id: "lantern", name: "Glødende Lygte", emoji: "🏮", cost: 150 },
    { id: "trophy", name: "Gyldent Trofæ", emoji: "🏆", cost: 260 }
  ]
};

export const AVATAR_TYPES = [
  { id: "snowman", name: "Snemand", emoji: "⛄", desc: "2–5 kugler & fuldt tøjskab" },
  { id: "bauble", name: "Julekugle", emoji: "🎄", desc: "Blank 3D-glaskugle med hue" },
  { id: "angel", name: "Jule-Engel", emoji: "👼", desc: "Lysende vinger & glorie" },
  { id: "god", name: "GUD", emoji: "⚡👑", desc: "Eksklusivt for William!", onlyForWilliam: true }
];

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
    hat: "nissehue_red",
    scarf: "none",
    face: "classic",
    outfit: "coal",
    hand: "twigs",
    unlockedItems: ["nissehue_red", "none", "classic", "coal", "twigs"],
    selectedBalls: null, // null = automatically show highest unlocked tier
    lastQuizDate: "",
    quizStreak: 0
  };
}

export function normalizeSnowmanProfile(raw) {
  const base = getDefaultSnowmanProfile();
  if (!raw || typeof raw !== "object") return base;
  const merged = {
    ...base,
    ...raw,
    avatarType: ["snowman", "bauble", "angel", "god"].includes(raw.avatarType) ? raw.avatarType : "snowman",
    colorIdx: Number.isFinite(Number(raw.colorIdx)) ? Math.max(0, Math.min(AVATAR_COLORS.length - 1, Number(raw.colorIdx))) : 0,
    points: Math.max(0, Number(raw.points) || 0),
    quizStreak: Math.max(0, Number(raw.quizStreak) || 0)
  };
  const unlockedSet = new Set([...base.unlockedItems, ...(Array.isArray(raw.unlockedItems) ? raw.unlockedItems : [])]);
  merged.unlockedItems = Array.from(unlockedSet);
  return merged;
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
  const maxUnlocked = getMaxUnlockedSnowballs(norm.points);
  if (norm.selectedBalls && norm.selectedBalls >= 2 && norm.selectedBalls <= maxUnlocked) {
    return norm.selectedBalls;
  }
  return maxUnlocked;
}

export function getAllCatalogItemsFlat() {
  const out = [];
  for (const cat of SNOWMAN_CATEGORIES) {
    for (const item of SNOWMAN_CATALOG[cat.id]) {
      out.push({ ...item, category: cat.id });
    }
  }
  return out;
}

export function pickRandomLockedItem(sm) {
  const norm = normalizeSnowmanProfile(sm);
  const owned = new Set(norm.unlockedItems);
  const locked = getAllCatalogItemsFlat().filter((item) => !item.starter && !owned.has(item.id));
  if (!locked.length) return null;
  return locked[Math.floor(Math.random() * locked.length)];
}

export function getTodayDateKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// ============================================================================
// 🎨 HIGH-CRAFT VECTOR SVG AVATAR RENDERER (Snemand / Julekugle / Engel / ⚡ GUD!)
// ============================================================================
let svgInstanceCounter = 0;

function renderBaubleAvatarSvg(sm, col, uid, sizePx, initials = "🎄") {
  const hatFill =
    sm.hat === "nissehue_ice" ? "#38bdf8" : sm.hat === "nissehue_gold" ? "#f59e0b" : "#e11d48";
  const topHatSvg =
    sm.hat === "crown"
      ? `<polygon points="78,72 74,46 90,59 100,40 110,59 126,46 122,72" fill="#fbbf24" stroke="#fef08a" stroke-width="2"/>`
      : sm.hat === "tophat"
      ? `<g><rect x="70" y="64" width="60" height="8" rx="4" fill="#0f172a"/><rect x="81" y="34" width="38" height="32" rx="4" fill="#1e293b"/><rect x="81" y="54" width="38" height="7" fill="#dc2626"/></g>`
      : sm.hat === "halo"
      ? `<ellipse cx="100" cy="48" rx="28" ry="8" fill="none" stroke="#fde047" stroke-width="5"/>`
      : `<g transform="translate(100, 74)">
          <path d="M -30 2 C -26 -34, 14 -46, 44 -16 C 28 -18, 16 -8, 16 2 Z" fill="${hatFill}"/>
          <rect x="-34" y="-4" width="54" height="12" rx="6" fill="#ffffff"/>
          <circle cx="46" cy="-14" r="9" fill="#ffffff"/>
        </g>`;

  const faceExtras =
    sm.face === "shades"
      ? `<g><rect x="68" y="132" width="26" height="15" rx="5" fill="#090d16" stroke="#38bdf8" stroke-width="2"/><rect x="106" y="132" width="26" height="15" rx="5" fill="#090d16" stroke="#38bdf8" stroke-width="2"/><line x1="94" y1="138" x2="106" y2="138" stroke="#38bdf8" stroke-width="2.5"/></g>`
      : sm.face === "gold_glasses"
      ? `<g fill="rgba(254,240,138,0.16)" stroke="#fbbf24" stroke-width="2.4"><circle cx="82" cy="140" r="11"/><circle cx="118" cy="140" r="11"/><line x1="93" y1="140" x2="107" y2="140"/></g>`
      : "";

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
      </defs>
      <ellipse cx="100" cy="222" rx="48" ry="8" fill="rgba(0,0,0,0.35)"/>
      <circle cx="100" cy="142" r="82" fill="url(#${uid}_bAura)"/>
      <!-- Golden Cap & Ring -->
      <circle cx="100" cy="60" r="8" stroke="#fde68a" stroke-width="3" fill="none"/>
      <rect x="84" y="68" width="32" height="16" rx="4" fill="#eab308" stroke="#fef08a" stroke-width="1.5"/>
      <!-- Glossy 3D Christmas Bauble Sphere -->
      <circle cx="100" cy="146" r="64" fill="url(#${uid}_bGlass)" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>
      <!-- Decorative Gold Zigzag Band -->
      <path d="M 40 162 L 60 150 L 80 164 L 100 150 L 120 164 L 140 150 L 160 162" stroke="rgba(254,240,199,0.55)" stroke-width="2.5" fill="none"/>
      <!-- Specular Highlight -->
      <ellipse cx="74" cy="116" rx="18" ry="10" fill="rgba(255,255,255,0.45)" transform="rotate(-32 74 116)"/>
      ${faceExtras || `<text x="100" y="148" text-anchor="middle" font-size="30" font-weight="800" fill="#ffffff" style="font-family: Plus Jakarta Sans, sans-serif;">${initials}</text>`}
      ${topHatSvg}
    </svg>
  `;
}

function renderAngelAvatarSvg(sm, col, uid, sizePx) {
  return `
    <svg width="${sizePx}" height="${Math.round(sizePx * 1.18)}" viewBox="0 0 200 236" fill="none" xmlns="http://www.w3.org/2000/svg" class="snowman-svg-art">
      <defs>
        <radialGradient id="${uid}_angAura" cx="50%" cy="48%" r="50%">
          <stop offset="0%" stop-color="${col.glow}"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
        </radialGradient>
        <linearGradient id="${uid}_angRobe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="${col.snowMid}"/>
          <stop offset="100%" stop-color="${col.accent1}"/>
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="224" rx="46" ry="7" fill="rgba(0,0,0,0.32)"/>
      <circle cx="100" cy="128" r="88" fill="url(#${uid}_angAura)"/>
      <!-- Glowing Angel Wings -->
      <path d="M 88 122 C 42 84, 16 108, 28 148 C 36 168, 66 164, 88 148 Z" fill="rgba(255,255,255,0.92)" stroke="#e0f2fe" stroke-width="2"/>
      <path d="M 112 122 C 158 84, 184 108, 172 148 C 164 168, 134 164, 112 148 Z" fill="rgba(255,255,255,0.92)" stroke="#e0f2fe" stroke-width="2"/>
      <!-- Angel Robe -->
      <path d="M 78 118 Q 100 110 122 118 L 144 210 Q 100 222 56 210 Z" fill="url(#${uid}_angRobe)" stroke="rgba(254,240,199,0.75)" stroke-width="2"/>
      <!-- Golden Sash -->
      <path d="M 76 138 Q 100 148 124 138" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/>
      <!-- Head -->
      <circle cx="100" cy="86" r="27" fill="#fde6d2" stroke="#fcd5b5" stroke-width="1.5"/>
      <!-- Golden Hair Halo Framing -->
      <path d="M 73 84 C 73 56, 127 56, 127 84 C 118 68, 82 68, 73 84 Z" fill="#f59e0b"/>
      <!-- Sweet Eyes & Blush -->
      <circle cx="91" cy="86" r="2.8" fill="#1e293b"/>
      <circle cx="109" cy="86" r="2.8" fill="#1e293b"/>
      <circle cx="83" cy="92" r="4" fill="#fda4af" opacity="0.5"/>
      <circle cx="117" cy="92" r="4" fill="#fda4af" opacity="0.5"/>
      <path d="M 93 96 Q 100 102 107 96" stroke="#9f1239" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- Floating Golden Halo -->
      <ellipse cx="100" cy="44" rx="24" ry="7" fill="none" stroke="#fde047" stroke-width="4.8"/>
      <ellipse cx="100" cy="44" rx="24" ry="7" fill="none" stroke="#ffffff" stroke-width="1.4"/>
      <!-- Star Held in Hands -->
      <text x="100" y="176" text-anchor="middle" font-size="28">🌟</text>
    </svg>
  `;
}

function renderGodAvatarSvg(sm, col, uid, sizePx) {
  return `
    <svg width="${sizePx}" height="${Math.round(sizePx * 1.18)}" viewBox="0 0 200 236" fill="none" xmlns="http://www.w3.org/2000/svg" class="snowman-svg-art">
      <defs>
        <radialGradient id="${uid}_godSun" cx="50%" cy="42%" r="54%">
          <stop offset="0%" stop-color="rgba(254, 240, 138, 0.78)"/>
          <stop offset="52%" stop-color="rgba(245, 158, 11, 0.32)"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
        </radialGradient>
        <linearGradient id="${uid}_godGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="50%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
      </defs>
      <!-- Radiant Celestial Sunburst -->
      <circle cx="100" cy="112" r="95" fill="url(#${uid}_godSun)"/>
      <g stroke="rgba(254,240,138,0.55)" stroke-width="2.4" stroke-linecap="round">
        <line x1="100" y1="8" x2="100" y2="26"/><line x1="30" y1="38" x2="46" y2="52"/>
        <line x1="170" y1="38" x2="154" y2="52"/><line x1="12" y1="106" x2="32" y2="106"/>
        <line x1="188" y1="106" x2="168" y2="106"/>
      </g>
      <!-- Giant Majestic Wings -->
      <path d="M 84 114 C 24 62, 6 98, 22 146 C 34 176, 68 168, 88 148 Z" fill="rgba(255,251,235,0.95)" stroke="#fde047" stroke-width="2.2"/>
      <path d="M 116 114 C 176 62, 194 98, 178 146 C 166 176, 132 168, 112 148 Z" fill="rgba(255,251,235,0.95)" stroke="#fde047" stroke-width="2.2"/>
      <!-- Divine White & Gold Robe -->
      <path d="M 74 114 Q 100 104 126 114 L 146 196 Q 100 208 54 196 Z" fill="#ffffff" stroke="#fbbf24" stroke-width="2.4"/>
      <path d="M 78 114 L 128 194" stroke="url(#${uid}_godGold)" stroke-width="10" stroke-linecap="round" opacity="0.9"/>
      <!-- Fluffy Cloud Throne -->
      <g fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2">
        <circle cx="56" cy="204" r="18"/><circle cx="80" cy="208" r="21"/><circle cx="106" cy="208" r="22"/>
        <circle cx="132" cy="206" r="19"/><circle cx="150" cy="202" r="15"/>
      </g>
      <!-- Head & Flowing Divine White Beard -->
      <circle cx="100" cy="82" r="25" fill="#fde6d2"/>
      <path d="M 76 88 Q 76 122 100 130 Q 124 122 124 88 Q 100 98 76 88 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.2"/>
      <!-- Glowing Celestial Eyes -->
      <circle cx="91" cy="80" r="3" fill="#0284c7"/><circle cx="91" cy="80" r="1.4" fill="#ffffff"/>
      <circle cx="109" cy="80" r="3" fill="#0284c7"/><circle cx="109" cy="80" r="1.4" fill="#ffffff"/>
      <!-- Supreme Golden Crown + Halo -->
      <ellipse cx="100" cy="34" rx="28" ry="7" fill="none" stroke="#fde047" stroke-width="4.2"/>
      <polygon points="78,60 76,38 90,50 100,32 110,50 124,38 122,60" fill="url(#${uid}_godGold)" stroke="#fef9c3" stroke-width="1.6"/>
      <!-- Lightning Bolt Scepter in Hand -->
      <text x="158" y="138" text-anchor="middle" font-size="30">⚡</text>
      <text x="42" y="138" text-anchor="middle" font-size="22">✨</text>
    </svg>
  `;
}

export function renderSnowmanSvg(rawSnowman, sizePx = 180, options = {}) {
  const sm = normalizeSnowmanProfile(rawSnowman);
  const col = AVATAR_COLORS[sm.colorIdx] || AVATAR_COLORS[0];
  const uid = `sm${++svgInstanceCounter}`;

  if (sm.avatarType === "god") return renderGodAvatarSvg(sm, col, uid, sizePx);
  if (sm.avatarType === "angel") return renderAngelAvatarSvg(sm, col, uid, sizePx);
  if (sm.avatarType === "bauble") return renderBaubleAvatarSvg(sm, col, uid, sizePx, options.initials || "🎄");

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
