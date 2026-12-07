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
  { id: "relic", label: "Svævende Relikvie" },
  { id: "santa_special", label: "🎅 Julemandens Skatte" },
  { id: "limited_aura", label: "Limited & Aura" }
];

export const BAUBLE_CATEGORIES = [
  { id: "bauble_pattern", label: "Mønster" },
  { id: "bauble_top", label: "Top & Ophæng" },
  { id: "bauble_glow", label: "Effekt & Glød" },
  { id: "bauble_ribbon", label: "Bånd & Pynt" },
  { id: "relic", label: "Svævende Relikvie" },
  { id: "santa_special", label: "🎅 Julemandens Skatte" },
  { id: "limited_aura", label: "Limited & Aura" }
];

export const ANGEL_CATEGORIES = [
  { id: "angel_wings", label: "Vinger" },
  { id: "angel_halo", label: "Glorie" },
  { id: "angel_robe", label: "Kjole & Kappe" },
  { id: "angel_prop", label: "I Hånden" },
  { id: "relic", label: "Svævende Relikvie" },
  { id: "santa_special", label: "🎅 Julemandens Skatte" },
  { id: "limited_aura", label: "Limited & Aura" }
];

export const NISSE_CATEGORIES = [
  { id: "hat", label: "Hue & Hat" },
  { id: "scarf", label: "Halstørklæde" },
  { id: "face", label: "Briller & Stil" },
  { id: "hand", label: "I Hånden" },
  { id: "relic", label: "Svævende Relikvie" },
  { id: "santa_special", label: "🎅 Julemandens Skatte" },
  { id: "limited_aura", label: "Limited & Aura" }
];

export const GOD_CATEGORIES = [
  { id: "god_aura", label: "Himmel-Kraft" },
  { id: "relic", label: "Svævende Relikvie" },
  { id: "santa_special", label: "🎅 Julemandens Skatte" },
  { id: "limited_aura", label: "Limited & Aura" }
];

export function getCategoriesForAvatarType(avatarType) {
  if (avatarType === "bauble") return BAUBLE_CATEGORIES;
  if (avatarType === "angel") return ANGEL_CATEGORIES;
  if (avatarType === "nisse" || avatarType === "nissepige" || avatarType === "santa") return NISSE_CATEGORIES;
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
    {
      id: "hat_purple_knit",
      name: "Hjemmestrikket For Stor Lilla Hue",
      emoji: "🧶",
      cost: 240,
      desc: "Mormors hjemmestrikkede lilla hue — mindst tre numre for stor, men 100% uundværlig!"
    },
    { id: "antlers", name: "Rudolf Gevir", emoji: "🦌", cost: 260 },
    { id: "hat_traffic_cone", name: "Orange Trafikkegle", emoji: "🚧", cost: 290, desc: "Stjålet fra vejarbejdet — maksimal respekt i skolegården." },
    { id: "tophat", name: "Gentleman Tophat", emoji: "🎩", cost: 340 },
    { id: "hat_viking", name: "Jule-Vikingehjelm", emoji: "⚔️", cost: 370, desc: "Klar til at plyndre skolens pebernødde-lager!" },
    { id: "hat_soda_helm", name: "Booster Drikke-Hjelm", emoji: "🥤", cost: 410, desc: "Håndfri energidrik direkte ind via sugerør." },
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
    { id: "face_tape_glasses", name: "Gaffatape-Briller", emoji: "🤓", cost: 210, desc: "Holdt sammen med 100% ægte hvid gaffatape i midten." },
    { id: "shades", name: "Cool Solbriller", emoji: "🕶️", cost: 220 },
    { id: "gold_glasses", name: "Guld-Briller", emoji: "👓", cost: 280 },
    { id: "face_monocle", name: "Guld-Monokel & Overskæg", emoji: "🧐", cost: 350, desc: "Ekstremt fornem jule-detektiv energi." },
    { id: "ski_goggles", name: "Alpe-Skibriller", emoji: "🥽", cost: 380 },
    { id: "santa_beard", name: "Julemands-Skæg", emoji: "🎅", cost: 440 },
    { id: "star_eyes", name: "Stjerne-Øjne", emoji: "⭐", cost: 520 }
  ],
  outfit: [
    { id: "coal", name: "Klassiske Kulknapper", emoji: "⚫", cost: 0, starter: true },
    { id: "sweater", name: "Strik-Julesweater", emoji: "🧶", cost: 250 },
    { id: "outfit_bathrobe", name: "Hyggelig Morgenkåbe", emoji: "🛁", cost: 310, desc: "Når man slet ikke gider ud af sengen i december." },
    { id: "outfit_glitter_undies", name: "Glimmer-Underbukser", emoji: "✨", cost: 330, desc: "Funklende disco-glimmer underbukser med guldstjerner — helt uden skam!" },
    { id: "vest", name: "Nisse-Jakke & Bælte", emoji: "🎄", cost: 360 },
    { id: "outfit_puffer", name: "Kæmpe Puffer-Jakke", emoji: "🧥", cost: 420, desc: "Ekstra oppustet vinterjakke — umulig at fryse i." },
    { id: "fairy_lights", name: "Glødende Lyskæde", emoji: "💡", cost: 460 },
    { id: "tuxedo", name: "Gallasmoking", emoji: "🤵", cost: 560 },
    { id: "cape", name: "Super-Nisse Kappe", emoji: "🦸", cost: 720, maxStock: 4, limitedTag: "KUN 4 STK." }
  ],
  hand: [
    { id: "twigs", name: "Ingen / Standard", emoji: "🌿", cost: 0, starter: true },
    { id: "candycane", name: "Kæmpe Sukkerstok", emoji: "🍬", cost: 175 },
    { id: "hand_sausage_roll", name: "Varmt Pølsehorn", emoji: "🥐", cost: 180, desc: "Friskbagt pølsehorn med ketchup-stribe." },
    { id: "hand_booster", name: "Faxe Kondi Booster", emoji: "⚡", cost: 220, desc: "Iskold Faxe Kondi Booster-dåse i hånden — ren energi til 3.a!" },
    { id: "cocoa", name: "Varm Kakao", emoji: "☕", cost: 230 },
    { id: "hand_rubber_duck", name: "Gummiand i Nissehue", emoji: "🦆", cost: 250, desc: "En trofast gul gummiand med sin egen lille nissehue." },
    { id: "gift", name: "Hemmelig Julegave", emoji: "🎁", cost: 310 },
    { id: "hand_skateboard", name: "Vinter-Skateboard", emoji: "🛹", cost: 380, desc: "Gør klar til kickflip i sneen." },
    { id: "lantern", name: "Glødende Lygte", emoji: "🏮", cost: 420 },
    { id: "trophy", name: "Gyldent Trofæ", emoji: "🏆", cost: 950, maxStock: 3, limitedTag: "KUN 3 STK." }
  ],

  // JULEKUGLENS EGNE ACCESSORIES
  bauble_pattern: [
    { id: "bp_zigzag", name: "Klassisk Guld-Bånd", emoji: "〰️", cost: 0, starter: true },
    { id: "bp_snowflakes", name: "Snefnug-Krystal", emoji: "❄️", cost: 150 },
    { id: "bp_polka", name: "Glimmer-Prikker", emoji: "⚪", cost: 190 },
    { id: "bp_stars", name: "Stjernehimmel", emoji: "⭐", cost: 250 },
    { id: "bp_stripes", name: "Sukkerstok-Striber", emoji: "🍬", cost: 310 },
    { id: "bp_disco", name: "Disco-Kugle Spejle", emoji: "🪩", cost: 360, desc: "Forvandler din julekugle til en ægte 70'er discokugle!" },
    { id: "bp_diamonds", name: "Diamant-Ruder", emoji: "💎", cost: 390 },
    { id: "bp_aurora", name: "Nordlys-Bølge", emoji: "🌌", cost: 520, maxStock: 4, limitedTag: "LIMITED" }
  ],
  bauble_top: [
    { id: "bt_goldcap", name: "Klassisk Guld-Top", emoji: "🔔", cost: 0, starter: true },
    { id: "bt_bow", name: "Rød Fløjlssløjfe", emoji: "🎀", cost: 145 },
    { id: "bt_nissehue", name: "Rød Nissehue", emoji: "🎅", cost: 210 },
    { id: "bt_purple_knit", name: "For Stor Lilla Strikhue", emoji: "🧶", cost: 240, desc: "Hjemmestrikket lilla hue — alt for stor til kuglen!" },
    { id: "bt_antlers", name: "Rudolf Gevir-Top", emoji: "🦌", cost: 270 },
    { id: "bt_traffic_cone", name: "Orange Trafikkegle", emoji: "🚧", cost: 290 },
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
    { id: "br_glitter_undies", name: "Glimmer-Underbukser", emoji: "✨", cost: 330, desc: "Selv en julekugle fortjener funklende glimmer-underbukser!" },
    { id: "br_lights", name: "Mini Lyskæde", emoji: "💡", cost: 370 },
    { id: "br_wings", name: "Små Englevinger", emoji: "🕊️", cost: 460 },
    { id: "br_bell", name: "Gylden Julebjælde", emoji: "🔔", cost: 540 }
  ],

  // JULE-ENGLENS EGNE ACCESSORIES
  angel_wings: [
    { id: "aw_white", name: "Klassiske Hvide Vinger", emoji: "🕊️", cost: 0, starter: true },
    { id: "aw_rose", name: "Rosaguld Vinger", emoji: "🌸", cost: 180 },
    { id: "aw_gold", name: "Gyldne Fjer-Vinger", emoji: "✨", cost: 250 },
    { id: "aw_ice", name: "Krystal-Isvinger", emoji: "❄️", cost: 340 },
    { id: "aw_emerald", name: "Jule-Smaragd Vinger", emoji: "💚", cost: 420 },
    { id: "aw_neon", name: "Neon-Cyber Vinger", emoji: "⚡", cost: 480, desc: "Lyser som neonskilte på en mørk decemberaften." },
    { id: "aw_starlight", name: "Stjernelys-Vinger", emoji: "🌟", cost: 510 },
    { id: "aw_aurora", name: "Nordlys-Vinger", emoji: "🌌", cost: 680, maxStock: 4, limitedTag: "KUN 4 STK." }
  ],
  angel_halo: [
    { id: "ah_gold", name: "Klassisk Guld-Glorie", emoji: "😇", cost: 0, starter: true },
    { id: "ah_rose", name: "Rosaguld Glorie", emoji: "🌸", cost: 170 },
    { id: "ah_purple_knit", name: "For Stor Lilla Strikhue", emoji: "🧶", cost: 240, desc: "Hjemmestrikket lilla hue der dækker hele glorien!" },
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
    { id: "ar_glitter_undies", name: "Glimmer-Underbukser (Super-Stil)", emoji: "✨", cost: 330, desc: "Glimmer-underbukser udenpå kjolen i ægte superhelte-stil!" },
    { id: "ar_emerald", name: "Smaragdgrøn Festkjole", emoji: "💚", cost: 340 },
    { id: "ar_gold", name: "Champagne-Guld Kjole", emoji: "✨", cost: 440 },
    { id: "ar_royal_cape", name: "Kongelig Engle-Kappe", emoji: "🦸", cost: 550 }
  ],
  angel_prop: [
    { id: "ap_star", name: "Gylden Julestjerne", emoji: "🌟", cost: 0, starter: true },
    { id: "ap_heart", name: "Flettet Julehjerte", emoji: "❤️", cost: 170 },
    { id: "ap_booster", name: "Faxe Kondi Booster", emoji: "⚡", cost: 220, desc: "Selv engle har brug for en iskold Faxe Kondi Booster!" },
    { id: "ap_harp", name: "Himmelsk Harpe", emoji: "🎵", cost: 240 },
    { id: "ap_rubber_duck", name: "Gummiand i Nissehue", emoji: "🦆", cost: 250 },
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

  // SVÆVENDE JULEKALENDER-RELIKVIER (Låses op 1 for hver dag i Julekalenderen — svæver ved figuren & giver evner i 3D-spil!)
  relic: [
    { id: "relic_none", name: "Intet Relikvie", emoji: "➖", cost: 0, starter: true, calendarOnly: true, desc: "Ingen svævende genstand udstyret." },
    {
      id: "relic_day1",
      calendarDay: 1,
      calendarOnly: true,
      universal: true,
      itemType: "Quest Item",
      name: "Gulnet julekonkurrence-plakat",
      emoji: "📜",
      cost: 0,
      orbColor: 0xfde047,
      buffLabel: "+12% ekstra Sne i alle 3D-spil",
      buff: { sneMult: 1.12 },
      desc: "Lidt krøllet A3-plakat revet ned fra murstensvæggen i stueetagen. Lover en forårsrejse til Syditalien for vinderklassen, men minder mest om 3.a's knusende nederlag i 1. etape."
    },
    {
      id: "relic_day2",
      calendarDay: 2,
      calendarOnly: true,
      universal: true,
      itemType: "Common Tool",
      name: "Tom Faxe Kondi Booster-dåse",
      emoji: "🥫",
      cost: 0,
      orbColor: 0x22c55e,
      buffLabel: "+12% fart & ekstra turbo-tid i 3D-spil",
      buff: { speedMult: 1.12, turboBonus: 180 },
      desc: "Williams uundværlige rytmeinstrument på kældertrappen. Bulet i bunden og egner sig absolut ikke til at smide i magiske kampestensbrønde."
    },
    {
      id: "relic_day3",
      calendarDay: 3,
      calendarOnly: true,
      universal: true,
      itemType: "Rare Item",
      name: "Klingende Æthel-glaskugle",
      emoji: "🔮",
      cost: 0,
      orbColor: 0x38bdf8,
      buffLabel: "Indbygget gave- & mønt-magnet i 3D-spil",
      buff: { passiveMagnet: true },
      desc: "Plukket fra de vilde grene i Æthelhavens 24-graders sommervarme. Ringer med en ren, uforstyrret C-dur ved den mindste berøring."
    },
    {
      id: "relic_day4",
      calendarDay: 4,
      calendarOnly: true,
      universal: true,
      itemType: "Consumable",
      name: "En håndfuld ferskenbær",
      emoji: "🫐",
      cost: 0,
      orbColor: 0x60a5fa,
      buffLabel: "+1 ekstra liv (4 ❤️) i 3D-spil",
      buff: { extraLives: 1 },
      desc: "Skinnende blå bær fra lysningen under jorden. Smager naturstridigt præcist som den Frisko Fersken-is, der udgik af sortimentet for ti år siden."
    },
    {
      id: "relic_day5",
      calendarDay: 5,
      calendarOnly: true,
      universal: true,
      itemType: "Quest Item",
      name: "Pergamentrulle med Munkesegl",
      emoji: "🗞️",
      cost: 0,
      orbColor: 0xd97706,
      buffLabel: "+18% ekstra XP i alle 3D-spil",
      buff: { xpMult: 1.18 },
      desc: "Spyttet ud af brønden efter et sukkerknaldoffer. Bærer et dybrødt laksegl med en knælende munk under en stjerne – samt hemmelige talkoder til skolens sodavandsdepot."
    },
    {
      id: "relic_day6",
      calendarDay: 6,
      calendarOnly: true,
      universal: true,
      itemType: "Tragisk relikvie",
      name: "Iturevne Von Quar-billetter",
      emoji: "🎟️",
      cost: 0,
      orbColor: 0xf43f5e,
      buffLabel: "Onde ånder jager 20% langsommere",
      buff: { spiritSlowMult: 0.8 },
      desc: "To ubrugte billetter til Lille VEGA. Udløbet grundet et tre døgn langt tidshul i kælderen. Udstråler en svag aura af Williams dybe Weltschmerz."
    },
    {
      id: "relic_day7",
      calendarDay: 7,
      calendarOnly: true,
      universal: true,
      itemType: "Junk / Relic",
      name: "Jonathans deaktiverede nøglekort",
      emoji: "💳",
      cost: 0,
      orbColor: 0xe2e8f0,
      buffLabel: "+40% længere usårlighed efter sammenstød",
      buff: { invulnMult: 1.4 },
      desc: "Hvidt adgangskort mærket Bogindbinder. Giver nul adgang efter NihilTechs udrensning af alle fysiske bøger, men kan i nødstilfælde bruges til at skrabe is af en cykelsadel."
    },
    {
      id: "relic_day8",
      calendarDay: 8,
      calendarOnly: true,
      universal: true,
      itemType: "Lore Item",
      name: "Kopi af 1800-tals munkedagbogen",
      emoji: "📖",
      cost: 0,
      orbColor: 0xb45309,
      buffLabel: "+15% ekstra score fra gaver & mønter",
      buff: { scoreMult: 1.15 },
      desc: "Reddet ud af kapellet på Vestre Kirkegård. Indeholder forjagede håndskrevne advarsler om de nedbrændte sommerklostre og de to sidste kilder mod kulden."
    },
    {
      id: "relic_day9",
      calendarDay: 9,
      calendarOnly: true,
      universal: true,
      itemType: "Tech Gadget / Cursed Item",
      name: "NihilTech AirPods Pro",
      emoji: "🎧",
      cost: 0,
      orbColor: 0xf8fafc,
      buffLabel: "Start hvert 3D-spil med 6 sek. Skjold/Magnet!",
      buff: { startBoostSec: 6 },
      desc: "Kridhvide in-ear høretelefoner med aktiv støjreduktion, uddelt gratis i forhallen af Henrik Midgård. Lukker effektivt larmen ude i G18, men har en sær tendens til at hakke i lyden og lukke ned, hver gang nogen taler om klostre, kældre eller gamle bøger."
    },
    { id: "relic_day10", calendarDay: 10, calendarOnly: true, universal: true, itemType: "Relikvie", name: "Glødende Kælder-Lanternen", emoji: "🏮", cost: 0, orbColor: 0xfbbf24, buffLabel: "+14% ekstra Sne i 3D-spil", buff: { sneMult: 1.14 }, desc: "En lille messinglanterne fundet dybt under G18, som aldrig løber tør for varmt lys." },
    { id: "relic_day11", calendarDay: 11, calendarOnly: true, universal: true, itemType: "Lore Item", name: "Klosterets Kobbernøgle", emoji: "🗝️", cost: 0, orbColor: 0xf59e0b, buffLabel: "+20% ekstra XP i 3D-spil", buff: { xpMult: 1.2 }, desc: "En tung, irgrøn kobbernøgle med indgraverede runer fra det gamle sommerkloster." },
    { id: "relic_day12", calendarDay: 12, calendarOnly: true, universal: true, itemType: "Rare Item", name: "Æthel-Solskår", emoji: "☀️", cost: 0, orbColor: 0xfef08a, buffLabel: "+16% score fra gaver & mønter", buff: { scoreMult: 1.16 }, desc: "Et varmt glaskrystal der udstråler 24-graders sommervarme midt i december." },
    { id: "relic_day13", calendarDay: 13, calendarOnly: true, universal: true, itemType: "Helligt Relikvie", name: "Lucias Levende Vokslys", emoji: "🕯️", cost: 0, orbColor: 0xfef9c3, buffLabel: "Start med 7 sek. Skjold/Magnet + 10% Sne", buff: { startBoostSec: 7, sneMult: 1.1 }, desc: "Et magisk lucialys der aldrig smelter ned — jager mørket og onde ånder på flugt." },
    { id: "relic_day14", calendarDay: 14, calendarOnly: true, universal: true, itemType: "Tech Gadget", name: "Skolens Kantine-Klippekort", emoji: "🥐", cost: 0, orbColor: 0xfb923c, buffLabel: "+1 ekstra liv (4 ❤️) i 3D-spil", buff: { extraLives: 1 }, desc: "Et legendarisk klippekort med uendelige pølsehorn — giver ekstra udholdenhed!" },
    { id: "relic_day15", calendarDay: 15, calendarOnly: true, universal: true, itemType: "Rare Item", name: "Frosset Tidshuls-Kompas", emoji: "🧭", cost: 0, orbColor: 0x38bdf8, buffLabel: "Onde ånder jager 25% langsommere", buff: { spiritSlowMult: 0.75 }, desc: "Nålen peger aldrig mod nord — kun mod det næste hemmelige tidshul." },
    { id: "relic_day16", calendarDay: 16, calendarOnly: true, universal: true, itemType: "Consumable", name: "Sukkerknald fra Brønden", emoji: "🧊", cost: 0, orbColor: 0xffffff, buffLabel: "+14% fart & ekstra turbo-tid", buff: { speedMult: 1.14, turboBonus: 200 }, desc: "Hvidt sukkerknaldoffer med en svag smag af magi og kanel." },
    { id: "relic_day17", calendarDay: 17, calendarOnly: true, universal: true, itemType: "Lore Item", name: "NihilTech Krypteret USB", emoji: "💾", cost: 0, orbColor: 0x818cf8, buffLabel: "+22% ekstra XP i 3D-spil", buff: { xpMult: 1.22 }, desc: "Fyldt med hemmelige filer som Henrik Midgård helst ville have slettet." },
    { id: "relic_day18", calendarDay: 18, calendarOnly: true, universal: true, itemType: "Rare Item", name: "Sølv-Julebjælde fra Vestre", emoji: "🔔", cost: 0, orbColor: 0xcbd5e1, buffLabel: "Indbygget magnet + 10% ekstra score", buff: { passiveMagnet: true, scoreMult: 1.1 }, desc: "Ringer helt af sig selv når en hemmelig nisse er i nærheden." },
    { id: "relic_day19", calendarDay: 19, calendarOnly: true, universal: true, itemType: "Quest Item", name: "3.a's Hemmelige Kridtstykke", emoji: "✏️", cost: 0, orbColor: 0x34d399, buffLabel: "+16% ekstra Sne i alle 3D-spil", buff: { sneMult: 1.16 }, desc: "Kan tegne hemmelige portaler på tavlen når læreren vender ryggen til." },
    { id: "relic_day20", calendarDay: 20, calendarOnly: true, universal: true, itemType: "Rare Item", name: "Krystalliseret Nordlys-Flaske", emoji: "🧪", cost: 0, orbColor: 0x2dd4bf, buffLabel: "+50% længere usårlighed + 10% XP", buff: { invulnMult: 1.5, xpMult: 1.1 }, desc: "Indeholder ægte flydende nordlys tappet en frostklar decembernat." },
    { id: "relic_day21", calendarDay: 21, calendarOnly: true, universal: true, itemType: "Epic Relic", name: "Vintersolhvervs-Krystal", emoji: "💎", cost: 0, orbColor: 0xc084fc, buffLabel: "+18% score & +12% Sne i 3D-spil", buff: { scoreMult: 1.18, sneMult: 1.12 }, desc: "Lyser kraftigst på årets korteste dag." },
    { id: "relic_day22", calendarDay: 22, calendarOnly: true, universal: true, itemType: "Epic Relic", name: "Rudolfs Reserve-Bjælde", emoji: "🦌", cost: 0, orbColor: 0xf43f5e, buffLabel: "+16% fart & indbygget magnet", buff: { speedMult: 1.16, passiveMagnet: true }, desc: "Giver enhver slæde eller løber turbo-ben." },
    { id: "relic_day23", calendarDay: 23, calendarOnly: true, universal: true, itemType: "Epic Relic", name: "Lillejuleaftens Mandel", emoji: "🌰", cost: 0, orbColor: 0xfbbf24, buffLabel: "+1 ekstra liv & +15% ekstra Sne", buff: { extraLives: 1, sneMult: 1.15 }, desc: "Den legendariske hele mandel fra risalamanden!" },
    { id: "relic_day24", calendarDay: 24, calendarOnly: true, universal: true, itemType: "Legendarisk Relikvie", name: "Betlehems-Stjernekompasset", emoji: "🌟", cost: 0, orbColor: 0xfde047, buffLabel: "+1 ❤️, +20% Sne, +25% XP & Magnet!", buff: { extraLives: 1, sneMult: 1.2, xpMult: 1.25, passiveMagnet: true }, desc: "Juleaftens ultimative relikvie — forener alle sommerklostrenes varme og magi!" }
  ],

  // DAGLIGE LIMITED EDITIONS (1 UNIK LIMITED FOR HVER DAG 1.–24. DEC + 2 LUCIAKJOLER D. 13. DEC!)
  limited_aura: [
    { id: "lim_none", name: "Ingen Effekt", emoji: "➖", cost: 0, starter: true },
    { id: "lim_dec1_frost", name: "1. Dec: Frost-Krystal Glorie", emoji: "❄️", cost: 380, maxStock: 5, limitedDate: "12-01", limitedTag: "1. DEC LIMITED", universal: true, desc: "Eksklusiv 1. december-udgave med svævende iskrystaller til alle figurer!" },
    { id: "lim_dec2_aurora", name: "2. Dec: Nordlys-Krystal & Stjerne-Ring", emoji: "🌌", cost: 480, maxStock: 5, limitedDate: "12-02", limitedTag: "2. DEC LIMITED", universal: true, desc: "Super sjælden 2. december Limited Edition til ALLE figurer: Glødende nordlys-ring, diamanter og guldstjerner!" },
    { id: "lim_dec3_candyswirl", name: "3. Dec: Sukkerstok-Hvirvel Aura", emoji: "🍬", cost: 420, maxStock: 5, limitedDate: "12-03", limitedTag: "3. DEC LIMITED", universal: true, desc: "Rød-hvid sukkerstok-hvirvel der danser rundt om din figur!" },
    { id: "lim_dec4_cocoa_steam", name: "4. Dec: Magisk Skumfidus-Sky", emoji: "☕", cost: 410, maxStock: 5, limitedDate: "12-04", limitedTag: "4. DEC LIMITED", universal: true, desc: "Bløde svævende skumfiduser og varm gylden damp rundt om dig." },
    { id: "lim_dec5_emerald_crown", name: "5. Dec: Smaragd-Julekrans", emoji: "🎄", cost: 440, maxStock: 5, limitedDate: "12-05", limitedTag: "5. DEC LIMITED", universal: true, desc: "Flettet gran-krans med røde bær og guldsløjfe omkring din figur." },
    { id: "lim_dec6_nikolaus_cape", name: "6. Dec: Sankt Nikolaus Fløjlskappe", emoji: "🧣", cost: 470, maxStock: 5, limitedDate: "12-06", limitedTag: "6. DEC LIMITED", universal: true, desc: "Dyb rød kongekappe med snehvid pelskant — kun ude 6. december!" },
    { id: "lim_dec7_glitter_snow", name: "7. Dec: Diamant-Snestorm Aura", emoji: "💎", cost: 450, maxStock: 5, limitedDate: "12-07", limitedTag: "7. DEC LIMITED", universal: true, desc: "Funklende blå diamanter og iskrystal-fnug i kredsløb om din figur!" },
    { id: "lim_dec8_gingerbread", name: "8. Dec: Peberkage-Krone & Glasur", emoji: "🍪", cost: 430, maxStock: 5, limitedDate: "12-08", limitedTag: "8. DEC LIMITED", universal: true, desc: "Søde svævende peberkagehjerter og glitrende sukker-glasur." },
    { id: "lim_dec9_cyber_ring", name: "9. Dec: NihilTech Holo-Ring", emoji: "💠", cost: 490, maxStock: 5, limitedDate: "12-09", limitedTag: "9. DEC LIMITED", universal: true, desc: "Futuristisk lysende neon-ring med digitale glitch-gnister!" },
    { id: "lim_dec10_comet", name: "10. Dec: Jule-Komet Stjernehaler", emoji: "☄️", cost: 460, maxStock: 5, limitedDate: "12-10", limitedTag: "10. DEC LIMITED", universal: true, desc: "To gyldne stjerneskud der suser i kredsløb omkring din figur." },
    { id: "lim_dec11_velvet_bow", name: "11. Dec: Kæmpe Julegave-Sløjfe", emoji: "🎀", cost: 440, maxStock: 5, limitedDate: "12-11", limitedTag: "11. DEC LIMITED", universal: true, desc: "Pak dig selv ind som klassens flotteste julegave!" },
    { id: "lim_dec12_ice_wings", name: "12. Dec: Krystal-Frostvinger", emoji: "❄️", cost: 510, maxStock: 4, limitedDate: "12-12", limitedTag: "12. DEC LIMITED", universal: true, desc: "Gennemsigtige, lysende isvinger til enhver figur — kun 12. dec!" },
    {
      id: "lim_dec13_lucia",
      name: "13. Dec: Klassisk Luciakjole & Lyskrone",
      emoji: "🕯️",
      cost: 420,
      maxStock: 8,
      limitedDate: "12-13",
      limitedTag: "13. DEC LUCIA",
      universal: true,
      desc: "Den klassiske hvide Luciakjole med rødt silkebånd og en lysende luciakrone med 5 levende stearinlys — passer på ALLE figurer!"
    },
    {
      id: "lim_dec13_lucia_gold",
      name: "13. Dec: Glimmer & Guld Luciakjole",
      emoji: "✨",
      cost: 790,
      maxStock: 3,
      limitedDate: "12-13",
      limitedTag: "13. DEC ULTRA LIMITED",
      universal: true,
      desc: "ULTRA-SJÆLDEN 13. december udgave (kun 3 stk.): Strålende Guld- & Glimmer-Luciakjole med funklende stjernestøv og gylden luciakrone!"
    },
    { id: "lim_dec14_polar_moon", name: "14. Dec: Arktisk Halvmåne-Glød", emoji: "🌙", cost: 470, maxStock: 5, limitedDate: "12-14", limitedTag: "14. DEC LIMITED", universal: true, desc: "Sølvmåne og funklende nattestjerner bag din figur." },
    { id: "lim_dec15_jingle_orbit", name: "15. Dec: Gyldne Julebjælder", emoji: "🔔", cost: 480, maxStock: 5, limitedDate: "12-15", limitedTag: "15. DEC LIMITED", universal: true, desc: "Tre gyldne bjælder der klinger i takt omkring dig." },
    { id: "lim_dec16_fireworks", name: "16. Dec: Vinter-Fyrværkeri Aura", emoji: "🎆", cost: 520, maxStock: 5, limitedDate: "12-16", limitedTag: "16. DEC LIMITED", universal: true, desc: "Farverige stjernegnister der eksploderer omkring din figur." },
    { id: "lim_dec17_royal_ermine", name: "17. Dec: Kongelig Hermelinskappe", emoji: "👑", cost: 540, maxStock: 4, limitedDate: "12-17", limitedTag: "17. DEC LIMITED", universal: true, desc: "Luksus purpur-kappe med kongekrone-glød!" },
    { id: "lim_dec18_rainbow_frost", name: "18. Dec: Regnbue-Prisme Aura", emoji: "🌈", cost: 500, maxStock: 5, limitedDate: "12-18", limitedTag: "18. DEC LIMITED", universal: true, desc: "En strålende regnbue-halo i ægte vinterkrystal." },
    { id: "lim_dec19_golden_sleigh", name: "19. Dec: Flyvende Mini-Slæde", emoji: "🛷", cost: 550, maxStock: 4, limitedDate: "12-19", limitedTag: "19. DEC LIMITED", universal: true, desc: "En magisk gylden minislæde med stjernespor omkring dig." },
    { id: "lim_dec20_crystal_crown", name: "20. Dec: Isdronningens Krystalkrone", emoji: "🧊", cost: 580, maxStock: 4, limitedDate: "12-20", limitedTag: "20. DEC LIMITED", universal: true, desc: "Høj svævende iskrystal-krone med blå safirer." },
    { id: "lim_dec21_solstice", name: "21. Dec: Vintersolhverv Sol & Måne", emoji: "☀️", cost: 560, maxStock: 4, limitedDate: "12-21", limitedTag: "21. DEC LIMITED", universal: true, desc: "Fejr årets korteste dag med både gylden sol og sølvmåne!" },
    { id: "lim_dec22_gift_rain", name: "22. Dec: Svævende Julegave-Regn", emoji: "🎁", cost: 530, maxStock: 5, limitedDate: "12-22", limitedTag: "22. DEC LIMITED", universal: true, desc: "Små funklende julegaver der svæver omkring din figur." },
    { id: "lim_dec23_lillejuleaften", name: "23. Dec: Lillejuleaftens Juletræs-Glød", emoji: "🎄", cost: 620, maxStock: 4, limitedDate: "12-23", limitedTag: "23. DEC LIMITED", universal: true, desc: "Varm lyskæde-aura og julehjerter til Lillejuleaften!" },
    { id: "lim_dec24_juleaften", name: "24. Dec: Betlehemsstjerne-Glød", emoji: "🌟", cost: 750, maxStock: 5, limitedDate: "12-24", limitedTag: "24. DEC JULEAFTEN", universal: true, desc: "Juleaftens helt særlige, legendariske Betlehemsstjerne over din figur!" },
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
  ],
  santa_special: [
    { id: "santa_none", name: "Ingen Julemandsskat", emoji: "—", cost: 0, starter: true, universal: true },
    {
      id: "santa_sleigh",
      name: "Julemandens Turbo-Kane",
      emoji: "🛷",
      cost: 650,
      defaultStock: 3,
      santaMarket: true,
      universal: true,
      itemType: "Julemandens Skat",
      badgeColor: "#ef4444",
      desc: "Ægte rød og guld julekane med turbo-meder, bjælder og plads til hele klassens gaver."
    },
    {
      id: "santa_gift_sack",
      name: "Hemmelig Kæmpe-Gavesæk",
      emoji: "🎁",
      cost: 380,
      defaultStock: 5,
      santaMarket: true,
      universal: true,
      itemType: "Julemandens Skat",
      badgeColor: "#dc2626",
      desc: "Proppet med bløde og hårde pakker, der rasler mistænkeligt meget hver gang du går."
    },
    {
      id: "santa_home_alone",
      name: "Alene Hjemme på VHS",
      emoji: "📼",
      cost: 240,
      defaultStock: 6,
      santaMarket: true,
      universal: true,
      itemType: "Kult-Film",
      badgeColor: "#38bdf8",
      desc: "Originalt slidt 90'er videobånd med 'Keep the change, ya filthy animal!' skrevet i sprittusch."
    },
    {
      id: "santa_card_album",
      name: "Fyldt Bog med Julesamlekort",
      emoji: "📒",
      cost: 420,
      defaultStock: 4,
      santaMarket: true,
      universal: true,
      itemType: "Samlerobjekt",
      badgeColor: "#f59e0b",
      desc: "Komplet 1. udgave-samlemappe med sjældne glimmerkort og holografisk Julemand i mint condition!"
    },
    {
      id: "santa_old_almond",
      name: "Mandlen fra forgårs risalamande",
      emoji: "🌰",
      cost: 180,
      defaultStock: 5,
      santaMarket: true,
      universal: true,
      itemType: "Tvivlsomt Relikvie",
      badgeColor: "#d97706",
      desc: "Lidt slimet, let skoldet og dufter svagt af kirsebærsovs fra i forgårs — men garanterer ren ære!"
    },
    {
      id: "santa_ancient_cookie",
      name: "Forstenet Pebernød fra 1998",
      emoji: "🍪",
      cost: 150,
      defaultStock: 8,
      santaMarket: true,
      universal: true,
      itemType: "Historisk Bagværk",
      badgeColor: "#b45309",
      desc: "Hårdere end granit. Julemanden sværger den stadig smager fantastisk, hvis man dypper den i gløgg i 3 timer."
    },
    {
      id: "santa_rudolf_bulb",
      name: "Rudolfs Reserve-Næsepære",
      emoji: "🔴",
      cost: 290,
      defaultStock: 5,
      santaMarket: true,
      universal: true,
      itemType: "Nordpols-Gadget",
      badgeColor: "#fb7185",
      desc: "4000 lumen rød LED-næsepære med USB-C oplader og blændende tågelys-funktion."
    },
    {
      id: "santa_chimney_key",
      name: "Julemandens Skorstens-Nøgle",
      emoji: "🗝️",
      cost: 340,
      defaultStock: 4,
      santaMarket: true,
      universal: true,
      itemType: "Magisk Nøgle",
      badgeColor: "#eab308",
      desc: "Antik messing-skeletnøgle der låser op for enhver dansk pejs, kælderdør og kagedåse."
    },
    {
      id: "santa_marzipan_pig",
      name: "Gylden Marcipangris i Æske",
      emoji: "🐷",
      cost: 490,
      defaultStock: 3,
      santaMarket: true,
      universal: true,
      itemType: "Mandelgave Deluxe",
      badgeColor: "#f472b6",
      desc: "Den hellige gral ved julebordet! Pakket i guldæske med rød silkesløjfe og øjeblikkelig respekt."
    },
    {
      id: "santa_nice_list",
      name: "Kopi af Julemandens Artig-Liste",
      emoji: "📜",
      cost: 520,
      defaultStock: 3,
      santaMarket: true,
      universal: true,
      itemType: "Tophemmelig",
      badgeColor: "#10b981",
      desc: "Gulnet pergament med stærkt overstregede navne fra klassen, hemmelige stjerner og kaffepletter."
    }
  ]
};

export function getSantaMarketCatalogItems() {
  return (SNOWMAN_CATALOG.santa_special || []).filter((it) => it.santaMarket);
}

export function getCalendarRelicForDay(dayNum) {
  const d = Number(dayNum);
  return (SNOWMAN_CATALOG.relic || []).find((r) => r.calendarDay === d) || null;
}

export function getRelicBuffInfo(relicId) {
  if (!relicId || relicId === "relic_none") return null;
  return (SNOWMAN_CATALOG.relic || []).find((r) => r.id === relicId) || null;
}

// Keep an immutable baseline snapshot so Julemanden's live shop config can cleanly override/add/remove items!
const BASE_CATALOG_SNAPSHOT = JSON.parse(JSON.stringify(SNOWMAN_CATALOG));
const BASE_FIGURES_SNAPSHOT = [
  { id: "snowman", name: "Snemand", emoji: "⛄", desc: "2–5 kugler & fuldt tøjskab", purchaseCost: 0 },
  { id: "bauble", name: "Julekugle", emoji: "🎄", desc: "Blank 3D-glaskugle med mønster", purchaseCost: 0 },
  { id: "angel", name: "Jule-Engel", emoji: "👼", desc: "Lysende vinger, glorie & hånd-ting", purchaseCost: 0 },
  { id: "nisse", name: "Nissen", emoji: "🧝", desc: "Eksklusiv jule-nisse med spidse ører", purchaseCost: 5000, limitedTag: "EKSKLUSIV FIGUR" },
  { id: "nissepige", name: "Nissepigen", emoji: "🧝‍♀️", desc: "Eksklusiv nissepige med fletninger", purchaseCost: 5000, limitedTag: "EKSKLUSIV FIGUR" },
  { id: "santa", name: "Julemanden", emoji: "🎅", desc: "Julemandens egen legendariske figur — gives kun af Julemanden!", adminOnlyGrant: true, purchaseCost: 0 },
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
    relic: "relic_none",
    santa_special: "santa_none",
    limited_aura: "lim_none",
    unlockedFigures: ["snowman", "bauble", "angel"],
    unlockedItems: [
      "nissehue_red", "none", "classic", "coal", "twigs",
      "bp_zigzag", "bt_goldcap", "bg_soft", "br_none",
      "aw_white", "ah_gold", "ar_classic", "ap_star",
      "ga_sunburst", "relic_none", "santa_none", "lim_none"
    ],
    selectedBalls: null,
    lastQuizDate: "",
    quizStreak: 0
  };
}

export function normalizeSnowmanProfile(raw) {
  const base = getDefaultSnowmanProfile();
  if (!raw || typeof raw !== "object") return base;
  const validFigures = ["snowman", "bauble", "angel", "nisse", "nissepige", "santa", "god"];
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
  // Don't randomly drop date-gated Limited Editions, calendar relics, Santa Market treasures, scarce stock items, or hidden items!
  const isNormalDrop = (item) => !item.starter && !item.hidden && !item.limitedDate && !item.maxStock && !item.calendarOnly && !item.santaMarket && !owned.has(item.id);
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
// FLOATING CALENDAR RELIC OVERLAY (Hovers beside ALL 6 Figures!)
// ============================================================================
function renderFloatingRelicSvg(sm, uid) {
  if (!sm.relic || sm.relic === "relic_none") return "";
  const relic = getRelicBuffInfo(sm.relic);
  if (!relic) return "";

  const hexCol = "#" + (relic.orbColor || 0x38bdf8).toString(16).padStart(6, "0");
  let artSvg = `<text x="0" y="6" text-anchor="middle" font-size="18">${relic.emoji || "✨"}</text>`;

  if (sm.relic === "relic_day1") {
    // Gulnet julekonkurrence-plakat (krøllet A3-plakat!)
    artSvg = `
      <g transform="rotate(-8)">
        <path d="M -11 -13 L 10 -12 L 12 12 L -9 14 L -12 3 Z" fill="#fef08a" stroke="#b45309" stroke-width="1.3"/>
        <line x1="-7" y1="-6" x2="6" y2="-6" stroke="#b91c1c" stroke-width="2.2"/>
        <line x1="-7" y1="0" x2="7" y2="0" stroke="#78350f" stroke-width="1.4"/>
        <line x1="-6" y1="5" x2="5" y2="5" stroke="#78350f" stroke-width="1.4"/>
        <circle cx="5" cy="9" r="2.2" fill="#e11d48"/>
      </g>`;
  } else if (sm.relic === "relic_day2") {
    // Tom bulet Faxe Kondi Booster-dåse
    artSvg = `
      <g transform="rotate(12)">
        <rect x="-8" y="-12" width="16" height="24" rx="3" fill="#0f172a" stroke="#22c55e" stroke-width="1.6"/>
        <path d="M -8 5 L -5 8 L -8 10" fill="none" stroke="#86efac" stroke-width="1.4"/>
        <ellipse cx="0" cy="-12" rx="7.5" ry="2.2" fill="#cbd5e1"/>
        <polygon points="1,-8 -4,1 1,1 -2,9 5,-1 0,-1" fill="#4ade80"/>
      </g>`;
  } else if (sm.relic === "relic_day3") {
    // Klingende Æthel-glaskugle (ren C-dur!)
    artSvg = `
      <g>
        <circle cx="0" cy="1" r="12" fill="url(#${uid}_relGlow)" stroke="#bae6fd" stroke-width="1.6"/>
        <circle cx="0" cy="1" r="10" fill="rgba(56,189,248,0.45)"/>
        <ellipse cx="-4" cy="-3" rx="3.5" ry="2" fill="rgba(255,255,255,0.8)" transform="rotate(-30 -4 -3)"/>
        <text x="10" y="-8" font-size="11" fill="#fde047">♪</text>
      </g>`;
  } else if (sm.relic === "relic_day4") {
    // En håndfuld skinnende blå ferskenbær
    artSvg = `
      <g>
        <circle cx="-5" cy="3" r="5.5" fill="#2563eb" stroke="#93c5fd" stroke-width="1.2"/>
        <circle cx="5" cy="4" r="5.5" fill="#1d4ed8" stroke="#93c5fd" stroke-width="1.2"/>
        <circle cx="0" cy="-4" r="5.8" fill="#3b82f6" stroke="#bfdbfe" stroke-width="1.2"/>
        <circle cx="-1.5" cy="-6" r="1.6" fill="#ffffff" opacity="0.85"/>
        <path d="M -2 -10 Q 3 -15 8 -10 Q 3 -8 -2 -10 Z" fill="#22c55e"/>
      </g>`;
  } else if (sm.relic === "relic_day5") {
    // Pergamentrulle med dybrødt munkesegl
    artSvg = `
      <g transform="rotate(-10)">
        <rect x="-10" y="-12" width="20" height="24" rx="4" fill="#fde68a" stroke="#92400e" stroke-width="1.4"/>
        <line x1="-6" y1="-5" x2="6" y2="-5" stroke="#78350f" stroke-width="1.2"/>
        <line x1="-6" y1="0" x2="4" y2="0" stroke="#78350f" stroke-width="1.2"/>
        <circle cx="2" cy="7" r="4.8" fill="#991b1b" stroke="#fca5a5" stroke-width="1"/>
        <circle cx="2" cy="7" r="1.5" fill="#fef08a"/>
      </g>`;
  } else if (sm.relic === "relic_day6") {
    // Iturevne Von Quar-billetter (Lille VEGA)
    artSvg = `
      <g>
        <path d="M -13 -8 L -1 -8 L 1 -3 L -2 2 L 1 7 L -13 7 Z" fill="#fda4af" stroke="#be123c" stroke-width="1.2" transform="rotate(-12 -6 0)"/>
        <path d="M 2 -6 L 13 -6 L 13 9 L 2 9 L 4 4 L 1 -1 Z" fill="#fecdd3" stroke="#be123c" stroke-width="1.2" transform="rotate(14 8 2)"/>
        <line x1="-10" y1="-1" x2="-4" y2="-1" stroke="#881337" stroke-width="1.5"/>
        <line x1="5" y1="2" x2="10" y2="2" stroke="#881337" stroke-width="1.5"/>
      </g>`;
  } else if (sm.relic === "relic_day7") {
    // Jonathans deaktiverede nøglekort (Bogindbinder)
    artSvg = `
      <g transform="rotate(-6)">
        <rect x="-13" y="-9" width="26" height="18" rx="3" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.4"/>
        <rect x="-13" y="-5" width="26" height="4" fill="#334155"/>
        <rect x="-9" y="2" width="11" height="2.4" rx="1" fill="#64748b"/>
        <circle cx="8" cy="4" r="2.6" fill="#ef4444"/>
      </g>`;
  } else if (sm.relic === "relic_day8") {
    // Kopi af 1800-tals munkedagbogen
    artSvg = `
      <g transform="rotate(-8)">
        <rect x="-10" y="-12" width="20" height="24" rx="2.5" fill="#78350f" stroke="#fbbf24" stroke-width="1.4"/>
        <rect x="-10" y="-12" width="4.5" height="24" fill="#451a03"/>
        <path d="M 2 -5 L 2 5 M -2 0 L 6 0" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/>
      </g>`;
  } else if (sm.relic === "relic_day9") {
    // NihilTech AirPods Pro (kridhvide in-ear høretelefoner)
    artSvg = `
      <g>
        <path d="M -7 -7 C -12 -7, -12 1, -7 1 L -6 10 L -3 10 L -4 1 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.1"/>
        <path d="M 7 -7 C 12 -7, 12 1, 7 1 L 6 10 L 3 10 L 4 1 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.1"/>
        <circle cx="-8.5" cy="-3" r="1.4" fill="#0f172a"/>
        <circle cx="8.5" cy="-3" r="1.4" fill="#0f172a"/>
        <path d="M -2 -11 Q 0 -14 2 -11" stroke="#38bdf8" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      </g>`;
  }

  return `
    <g class="floating-relic-badge" transform="translate(30, 88)">
      <defs>
        <radialGradient id="${uid}_relGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${hexCol}" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="${hexCol}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="0" cy="0" r="24" fill="url(#${uid}_relGlow)"/>
      <circle cx="0" cy="0" r="18" fill="rgba(9, 18, 32, 0.72)" stroke="${hexCol}" stroke-width="1.8"/>
      ${artSvg}
      <circle cx="-13" cy="-13" r="2.2" fill="#fef08a"/>
      <circle cx="14" cy="12" r="1.8" fill="#ffffff"/>
    </g>
  `;
}

// ============================================================================
// FLOATING SANTA TREASURE OVERLAY (10 Julemandens Skatte — Works on ALL 6 Figures!)
// ============================================================================
function renderSantaTreasureSvg(sm, uid) {
  if (!sm.santa_special || sm.santa_special === "santa_none") return "";
  const item = (SNOWMAN_CATALOG.santa_special || []).find((x) => x.id === sm.santa_special);
  if (!item) return "";

  const col = item.badgeColor || "#f59e0b";
  let artSvg = `<text x="0" y="6" text-anchor="middle" font-size="18">${item.emoji || "🎅"}</text>`;

  if (sm.santa_special === "santa_sleigh") {
    // Julemandens Turbo-Kane
    artSvg = `
      <g transform="translate(0, 2)">
        <path d="M -13 6 Q -14 11 -8 11 L 11 11 Q 15 11 14 6" fill="none" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M -12 5 L -10 -4 Q -6 -4 -4 0 L 9 0 Q 12 -6 14 -6 L 12 6 Z" fill="#dc2626" stroke="#fde047" stroke-width="1.3"/>
        <line x1="-6" y1="6" x2="-6" y2="11" stroke="#fde047" stroke-width="1.6"/>
        <line x1="6" y1="6" x2="6" y2="11" stroke="#fde047" stroke-width="1.6"/>
        <rect x="-4" y="-8" width="7" height="7" rx="1.2" fill="#22c55e" stroke="#fde047" stroke-width="0.9"/>
        <line x1="-0.5" y1="-8" x2="-0.5" y2="-1" stroke="#fde047" stroke-width="1.2"/>
      </g>`;
  } else if (sm.santa_special === "santa_gift_sack") {
    // Hemmelig Kæmpe-Gavesæk
    artSvg = `
      <g>
        <path d="M -9 -3 C -13 4 -12 13 0 13 C 12 13 13 4 9 -3 L 5 -8 L -5 -8 Z" fill="#b91c1c" stroke="#fca5a5" stroke-width="1.2"/>
        <path d="M -6 -7 Q 0 -4 6 -7" stroke="#fde047" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <rect x="-5" y="-13" width="6" height="6" rx="1" fill="#38bdf8" stroke="#fff" stroke-width="0.8"/>
        <rect x="2" y="-12" width="6" height="5" rx="1" fill="#fde047" stroke="#b91c1c" stroke-width="0.8"/>
      </g>`;
  } else if (sm.santa_special === "santa_home_alone") {
    // Alene Hjemme på VHS
    artSvg = `
      <g transform="rotate(-7)">
        <rect x="-13" y="-9" width="26" height="17" rx="2.2" fill="#1e293b" stroke="#94a3b8" stroke-width="1.3"/>
        <rect x="-10" y="-6.5" width="20" height="6" rx="1" fill="#fef3c7"/>
        <line x1="-7" y1="-3.5" x2="7" y2="-3.5" stroke="#dc2626" stroke-width="2"/>
        <circle cx="-6" cy="3.5" r="2.8" fill="#0f172a" stroke="#cbd5e1" stroke-width="1.1"/>
        <circle cx="6" cy="3.5" r="2.8" fill="#0f172a" stroke="#cbd5e1" stroke-width="1.1"/>
        <rect x="-2" y="1.5" width="4" height="4" fill="#38bdf8" opacity="0.8"/>
      </g>`;
  } else if (sm.santa_special === "santa_card_album") {
    // Fyldt Bog med Julesamlekort
    artSvg = `
      <g transform="rotate(-5)">
        <rect x="-11" y="-12" width="22" height="24" rx="2.4" fill="#991b1b" stroke="#fde047" stroke-width="1.5"/>
        <rect x="-11" y="-12" width="4.5" height="24" rx="1" fill="#7f1d1d"/>
        <rect x="-3.5" y="-7.5" width="11" height="14" rx="1.4" fill="#38bdf8" stroke="#fef08a" stroke-width="1.2"/>
        <polygon points="2,-5 3.5,-1.5 7,-1.5 4.2,0.8 5.2,4.2 2,2.1 -1.2,4.2 -0.2,0.8 -3,-1.5 0.5,-1.5" fill="#fde047"/>
      </g>`;
  } else if (sm.santa_special === "santa_old_almond") {
    // Mandlen fra forgårs risalamande
    artSvg = `
      <g transform="rotate(14)">
        <ellipse cx="0" cy="2" rx="11" ry="7" fill="#f8fafc" opacity="0.35"/>
        <path d="M 0 -11 C 7 -5 8 5 0 11 C -8 5 -7 -5 0 -11 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>
        <path d="M -2 -5 Q 1 0 -1 6" stroke="#b45309" stroke-width="1" fill="none" opacity="0.6"/>
        <circle cx="4" cy="4" r="3" fill="#be123c" opacity="0.85"/>
        <circle cx="-4" cy="-3" r="1.7" fill="#be123c" opacity="0.7"/>
      </g>`;
  } else if (sm.santa_special === "santa_ancient_cookie") {
    // Forstenet Pebernød fra 1998
    artSvg = `
      <g>
        <circle cx="0" cy="1" r="11" fill="#92400e" stroke="#f59e0b" stroke-width="1.4"/>
        <path d="M -6 -4 L -1 0 L -4 6 M 3 -6 L 1 2 L 6 5" stroke="#451a03" stroke-width="1.5" fill="none"/>
        <circle cx="-4" cy="2" r="1.4" fill="#fde68a" opacity="0.65"/>
        <circle cx="4" cy="-2" r="1.2" fill="#fde68a" opacity="0.65"/>
        <text x="0" y="13.5" text-anchor="middle" font-size="6.5" font-weight="900" fill="#fde68a">1998</text>
      </g>`;
  } else if (sm.santa_special === "santa_rudolf_bulb") {
    // Rudolfs Reserve-Næsepære
    artSvg = `
      <g>
        <circle cx="0" cy="-3" r="11.5" fill="#fb7185" opacity="0.35"/>
        <circle cx="0" cy="-3" r="8.2" fill="#ef4444" stroke="#fecdd3" stroke-width="1.3"/>
        <circle cx="-2.5" cy="-5.5" r="2.6" fill="#fff" opacity="0.7"/>
        <rect x="-4" y="5" width="8" height="5.5" rx="1.2" fill="#94a3b8" stroke="#475569" stroke-width="1"/>
        <line x1="-4" y1="7.8" x2="4" y2="7.8" stroke="#334155" stroke-width="1"/>
      </g>`;
  } else if (sm.santa_special === "santa_chimney_key") {
    // Julemandens Skorstens-Nøgle
    artSvg = `
      <g transform="rotate(-32)">
        <circle cx="-7" cy="0" r="6" fill="none" stroke="#fde047" stroke-width="2.6"/>
        <circle cx="-7" cy="0" r="2.2" fill="#b45309"/>
        <line x1="-1" y1="0" x2="12" y2="0" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="7" y1="0" x2="7" y2="5.5" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="11" y1="0" x2="11" y2="4.5" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>
      </g>`;
  } else if (sm.santa_special === "santa_marzipan_pig") {
    // Gylden Marcipangris i Æske
    artSvg = `
      <g>
        <rect x="-12" y="2" width="24" height="10" rx="2" fill="#f59e0b" stroke="#fef08a" stroke-width="1.2"/>
        <line x1="0" y1="2" x2="0" y2="12" stroke="#dc2626" stroke-width="2.6"/>
        <ellipse cx="0" cy="-2" rx="9" ry="6.2" fill="#f9a8d4" stroke="#db2777" stroke-width="1.2"/>
        <ellipse cx="8" cy="-1.5" rx="3" ry="2.2" fill="#f472b6" stroke="#be185d" stroke-width="0.9"/>
        <circle cx="4.5" cy="-4" r="1" fill="#1e293b"/>
        <polygon points="-5,-7 -2,-11 0,-7" fill="#f472b6"/>
      </g>`;
  } else if (sm.santa_special === "santa_nice_list") {
    // Kopi af Julemandens Artig-Liste
    artSvg = `
      <g transform="rotate(6)">
        <rect x="-10" y="-11" width="20" height="22" rx="2" fill="#fef3c7" stroke="#d97706" stroke-width="1.4"/>
        <rect x="-12" y="-13" width="24" height="3.8" rx="1.9" fill="#b45309"/>
        <rect x="-12" y="9.2" width="24" height="3.8" rx="1.9" fill="#b45309"/>
        <line x1="-6" y1="-5" x2="4" y2="-5" stroke="#15803d" stroke-width="1.8"/>
        <line x1="-6" y1="0" x2="6" y2="0" stroke="#dc2626" stroke-width="1.8"/>
        <line x1="-6" y1="5" x2="3" y2="5" stroke="#15803d" stroke-width="1.8"/>
      </g>`;
  }

  return `
    <g class="floating-relic-badge floating-santa-badge" transform="translate(170, 92)">
      <defs>
        <radialGradient id="${uid}_santaGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${col}" stop-opacity="0.7"/>
          <stop offset="100%" stop-color="${col}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="0" cy="0" r="24" fill="url(#${uid}_santaGlow)"/>
      <circle cx="0" cy="0" r="18.5" fill="rgba(36, 12, 18, 0.82)" stroke="#f5cf7b" stroke-width="2"/>
      ${artSvg}
      <circle cx="13" cy="-13" r="2.2" fill="#fef08a"/>
      <circle cx="-13" cy="12" r="1.8" fill="#fca5a5"/>
    </g>
  `;
}

// ============================================================================
// UNIVERSAL LIMITED EDITION AURA & LUCIA DRESS OVERLAY (Applies to ALL 6 Figures!)
// ============================================================================
function renderLimitedAuraOverlaySvg(sm, uid) {
  const relicSvg = renderFloatingRelicSvg(sm, uid);
  const santaSvg = renderSantaTreasureSvg(sm, uid);
  const companionsSvg = `${relicSvg}${santaSvg}`;
  if (!sm.limited_aura || sm.limited_aura === "lim_none") return companionsSvg;

  const lim = sm.limited_aura;

  // 13. DECEMBER: KLASSISK LUCIAKJOLE & LYSKRONE (Passer på ALLE figurer!)
  if (lim === "lim_dec13_lucia") {
    return `
      ${companionsSvg}
      <g>
        <!-- Hvid Luciakjole nederdel & rødt silkebånd -->
        <path d="M 68 142 Q 100 134 132 142 L 152 216 Q 100 228 48 216 Z" fill="rgba(255,255,255,0.92)" stroke="#e2e8f0" stroke-width="2"/>
        <path d="M 64 152 Q 100 162 136 152" stroke="#dc2626" stroke-width="8" stroke-linecap="round" fill="none"/>
        <path d="M 96 156 L 88 188 M 104 156 L 112 188" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="100" cy="156" r="5" fill="#ef4444"/>
        <!-- Grøn Luciakrone med 5 levende stearinlys på toppen! -->
        <g transform="translate(100, 44)">
          <ellipse cx="0" cy="8" rx="30" ry="7" fill="none" stroke="#15803d" stroke-width="6"/>
          <ellipse cx="0" cy="8" rx="30" ry="7" fill="none" stroke="#4ade80" stroke-width="2" stroke-dasharray="5 5"/>
          <rect x="-22" y="-12" width="4.5" height="17" rx="1.5" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.6"/>
          <rect x="-11" y="-16" width="4.5" height="20" rx="1.5" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.6"/>
          <rect x="-2.2" y="-19" width="4.5" height="22" rx="1.5" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.6"/>
          <rect x="6.5" y="-16" width="4.5" height="20" rx="1.5" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.6"/>
          <rect x="17.5" y="-12" width="4.5" height="17" rx="1.5" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.6"/>
          <g fill="#fde047">
            <ellipse cx="-19.8" cy="-16" rx="2.6" ry="4.5"/><ellipse cx="-8.8" cy="-20" rx="2.6" ry="4.5"/>
            <ellipse cx="0" cy="-23" rx="3" ry="5"/><ellipse cx="8.8" cy="-20" rx="2.6" ry="4.5"/>
            <ellipse cx="19.8" cy="-16" rx="2.6" ry="4.5"/>
          </g>
          <g fill="#f97316">
            <circle cx="-19.8" cy="-15" r="1.3"/><circle cx="-8.8" cy="-19" r="1.3"/>
            <circle cx="0" cy="-22" r="1.5"/><circle cx="8.8" cy="-19" r="1.3"/><circle cx="19.8" cy="-15" r="1.3"/>
          </g>
        </g>
      </g>
    `;
  }

  // 13. DECEMBER ULTRA LIMITED: GLIMMER & GULD LUCIAKJOLE!
  if (lim === "lim_dec13_lucia_gold") {
    return `
      ${companionsSvg}
      <g>
        <defs>
          <linearGradient id="${uid}_lucGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fffbeb"/>
            <stop offset="40%" stop-color="#fde047"/>
            <stop offset="80%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#fef08a"/>
          </linearGradient>
        </defs>
        <circle cx="100" cy="126" r="88" fill="none" stroke="rgba(253,224,71,0.65)" stroke-width="2.6" stroke-dasharray="8 6"/>
        <!-- Gylden Glimmer Luciakjole & Champagne-Guld Bånd -->
        <path d="M 66 140 Q 100 132 134 140 L 156 218 Q 100 230 44 218 Z" fill="url(#${uid}_lucGold)" stroke="#fef9c3" stroke-width="2.2" opacity="0.94"/>
        <path d="M 62 152 Q 100 163 138 152" stroke="#b45309" stroke-width="8" stroke-linecap="round" fill="none"/>
        <path d="M 62 152 Q 100 163 138 152" stroke="#fef08a" stroke-width="3" stroke-dasharray="6 5" stroke-linecap="round" fill="none"/>
        <path d="M 96 157 L 86 192 M 104 157 L 114 192" stroke="#d97706" stroke-width="4.5" stroke-linecap="round"/>
        <!-- Glimmer-stjerner på kjolen & omkring figuren -->
        <g fill="#ffffff">
          <path d="M 76 184 L 78 178 L 80 184 L 86 186 L 80 188 L 78 194 L 76 188 L 70 186 Z"/>
          <path d="M 120 192 L 122 186 L 124 192 L 130 194 L 124 196 L 122 202 L 120 196 L 114 194 Z"/>
          <path d="M 98 202 L 100 197 L 102 202 L 107 204 L 102 206 L 100 211 L 98 206 L 93 204 Z"/>
          <circle cx="62" cy="204" r="2.5" fill="#fef9c3"/><circle cx="136" cy="206" r="2.5" fill="#fef9c3"/>
          <circle cx="170" cy="84" r="3.2" fill="#fde047"/><circle cx="164" cy="154" r="2.8" fill="#fef9c3"/>
        </g>
        <!-- Gylden Glorie-Luciakrone med 5 strålende guldlys -->
        <g transform="translate(100, 42)">
          <circle cx="0" cy="-8" r="28" fill="rgba(254,240,138,0.28)"/>
          <ellipse cx="0" cy="8" rx="31" ry="7.5" fill="none" stroke="#f59e0b" stroke-width="6"/>
          <ellipse cx="0" cy="8" rx="31" ry="7.5" fill="none" stroke="#fef9c3" stroke-width="2.2"/>
          <rect x="-22" y="-12" width="4.5" height="17" rx="1.5" fill="#fef08a" stroke="#d97706" stroke-width="0.7"/>
          <rect x="-11" y="-16" width="4.5" height="20" rx="1.5" fill="#fef08a" stroke="#d97706" stroke-width="0.7"/>
          <rect x="-2.2" y="-20" width="4.5" height="23" rx="1.5" fill="#fef08a" stroke="#d97706" stroke-width="0.7"/>
          <rect x="6.5" y="-16" width="4.5" height="20" rx="1.5" fill="#fef08a" stroke="#d97706" stroke-width="0.7"/>
          <rect x="17.5" y="-12" width="4.5" height="17" rx="1.5" fill="#fef08a" stroke="#d97706" stroke-width="0.7"/>
          <g fill="#ffffff">
            <ellipse cx="-19.8" cy="-16" rx="3" ry="5"/><ellipse cx="-8.8" cy="-20" rx="3" ry="5"/>
            <ellipse cx="0" cy="-24" rx="3.4" ry="5.6"/><ellipse cx="8.8" cy="-20" rx="3" ry="5"/>
            <ellipse cx="19.8" cy="-16" rx="3" ry="5"/>
          </g>
        </g>
      </g>
    `;
  }

  if (lim === "lim_dec2_aurora") {
    return `
      ${companionsSvg}
      <g>
        <defs>
          <linearGradient id="${uid}_lim2Grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#34d399"/><stop offset="45%" stop-color="#38bdf8"/>
            <stop offset="80%" stop-color="#c084fc"/><stop offset="100%" stop-color="#fde047"/>
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="126" rx="88" ry="96" fill="none" stroke="url(#${uid}_lim2Grad)" stroke-width="3.2" stroke-dasharray="14 8" opacity="0.88"/>
        <ellipse cx="100" cy="126" rx="80" ry="88" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.2"/>
        <polygon points="24,78 30,66 36,78 30,90" fill="#bae6fd" stroke="#ffffff" stroke-width="1.2"/>
        <polygon points="164,78 170,66 176,78 170,90" fill="#bae6fd" stroke="#ffffff" stroke-width="1.2"/>
        <polygon points="100,14 106,4 112,14 106,24" fill="#fde047" stroke="#ffffff" stroke-width="1"/>
        <path d="M 28 168 L 31 160 L 34 168 L 42 171 L 34 174 L 31 182 L 28 174 L 20 171 Z" fill="#fef08a"/>
        <path d="M 166 164 L 169 156 L 172 164 L 180 167 L 172 170 L 169 178 L 166 170 L 158 167 Z" fill="#34d399"/>
      </g>
    `;
  }

  if (lim === "lim_dec1_frost") {
    return `
      ${companionsSvg}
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

  if (lim === "lim_gold_storm") {
    return `
      ${companionsSvg}
      <g>
        <circle cx="100" cy="126" r="88" fill="none" stroke="rgba(253,224,71,0.72)" stroke-width="2.4" stroke-dasharray="10 6"/>
        <path d="M 24 94 L 27 86 L 30 94 L 38 97 L 30 100 L 27 108 L 24 100 L 16 97 Z" fill="#fde047"/>
        <path d="M 170 92 L 173 84 L 176 92 L 184 95 L 176 98 L 173 106 L 170 98 L 162 95 Z" fill="#fde047"/>
        <path d="M 97 16 L 100 8 L 103 16 L 111 19 L 103 22 L 100 30 L 97 22 L 89 19 Z" fill="#fef9c3"/>
        <circle cx="34" cy="172" r="3.2" fill="#fbbf24"/><circle cx="168" cy="174" r="3.2" fill="#fbbf24"/>
      </g>
    `;
  }

  // Unique thematic styles for ALL daily December Limited Editions (Dec 3..24)!
  const dailyThemeMap = {
    lim_dec3_candyswirl: { c1: "#f43f5e", c2: "#ffffff", ico: "🍬" },
    lim_dec4_cocoa_steam: { c1: "#f59e0b", c2: "#fef3c7", ico: "☕" },
    lim_dec5_emerald_crown: { c1: "#10b981", c2: "#f43f5e", ico: "🎄" },
    lim_dec6_nikolaus_cape: { c1: "#dc2626", c2: "#fef08a", ico: "👑" },
    lim_dec7_glitter_snow: { c1: "#38bdf8", c2: "#e0f2fe", ico: "💎" },
    lim_dec8_gingerbread: { c1: "#d97706", c2: "#fde68a", ico: "🍪" },
    lim_dec9_cyber_ring: { c1: "#06b6d4", c2: "#c084fc", ico: "💠" },
    lim_dec10_comet: { c1: "#fde047", c2: "#fb923c", ico: "☄️" },
    lim_dec11_velvet_bow: { c1: "#e11d48", c2: "#fda4af", ico: "🎀" },
    lim_dec12_ice_wings: { c1: "#7dd3fc", c2: "#ffffff", ico: "❄️" },
    lim_dec14_polar_moon: { c1: "#cbd5e1", c2: "#fef08a", ico: "🌙" },
    lim_dec15_jingle_orbit: { c1: "#fbbf24", c2: "#fef08a", ico: "🔔" },
    lim_dec16_fireworks: { c1: "#f472b6", c2: "#38bdf8", ico: "🎆" },
    lim_dec17_royal_ermine: { c1: "#9333ea", c2: "#fde047", ico: "👑" },
    lim_dec18_rainbow_frost: { c1: "#34d399", c2: "#f472b6", ico: "🌈" },
    lim_dec19_golden_sleigh: { c1: "#f59e0b", c2: "#ef4444", ico: "🛷" },
    lim_dec20_crystal_crown: { c1: "#60a5fa", c2: "#ffffff", ico: "🧊" },
    lim_dec21_solstice: { c1: "#facc15", c2: "#93c5fd", ico: "☀️" },
    lim_dec22_gift_rain: { c1: "#10b981", c2: "#fbbf24", ico: "🎁" },
    lim_dec23_lillejuleaften: { c1: "#ef4444", c2: "#34d399", ico: "🎄" },
    lim_dec24_juleaften: { c1: "#fde047", c2: "#ffffff", ico: "🌟" }
  };

  const theme = dailyThemeMap[lim];
  if (theme) {
    return `
      ${companionsSvg}
      <g>
        <ellipse cx="100" cy="126" rx="87" ry="94" fill="none" stroke="${theme.c1}" stroke-width="3" stroke-dasharray="11 7" opacity="0.82"/>
        <ellipse cx="100" cy="126" rx="79" ry="86" fill="none" stroke="${theme.c2}" stroke-width="1.4" opacity="0.55"/>
        <text x="100" y="26" text-anchor="middle" font-size="22">${theme.ico}</text>
        <text x="172" y="102" text-anchor="middle" font-size="17">${theme.ico}</text>
        <text x="166" y="176" text-anchor="middle" font-size="16">✨</text>
        <circle cx="30" cy="176" r="3.5" fill="${theme.c1}"/>
        <circle cx="174" cy="64" r="3" fill="${theme.c2}"/>
      </g>
    `;
  }

  return companionsSvg;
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
  } else if (sm.bauble_pattern === "bp_disco") {
    patternSvg = `<g fill="rgba(255,255,255,0.45)" stroke="rgba(255,255,255,0.35)" stroke-width="1"><rect x="60" y="106" width="16" height="14"/><rect x="76" y="106" width="16" height="14" fill="rgba(56,189,248,0.45)"/><rect x="108" y="106" width="16" height="14" fill="rgba(253,224,71,0.45)"/><rect x="124" y="106" width="16" height="14"/><rect x="52" y="120" width="16" height="14" fill="rgba(244,114,182,0.45)"/><rect x="132" y="120" width="16" height="14" fill="rgba(52,211,153,0.45)"/><rect x="60" y="168" width="16" height="14" fill="rgba(253,224,71,0.45)"/><rect x="124" y="168" width="16" height="14" fill="rgba(56,189,248,0.45)"/></g>`;
  } else if (sm.bauble_pattern === "bp_aurora") {
    patternSvg = `<path d="M 38 158 Q 70 132 100 156 T 162 152" stroke="url(#${uid}_bPrism)" stroke-width="8" fill="none" stroke-linecap="round" opacity="0.78"/>`;
  }

  // Bauble Top Accessory
  let topSvg = "";
  if (sm.bauble_top === "bt_bow") {
    topSvg = `<g transform="translate(100, 74)"><path d="M 0 0 C -26 -20, -34 10, -4 6 Z" fill="#e11d48" stroke="#fda4af" stroke-width="1.4"/><path d="M 0 0 C 26 -20, 34 10, 4 6 Z" fill="#e11d48" stroke="#fda4af" stroke-width="1.4"/><path d="M -5 4 L -14 24 M 5 4 L 14 24" stroke="#e11d48" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="2" r="5.5" fill="#fbbf24"/></g>`;
  } else if (sm.bauble_top === "bt_nissehue") {
    topSvg = `<g transform="translate(100, 74)"><path d="M -30 2 C -26 -34, 14 -46, 44 -16 C 28 -18, 16 -8, 16 2 Z" fill="#e11d48"/><rect x="-34" y="-4" width="54" height="12" rx="6" fill="#ffffff"/><circle cx="46" cy="-14" r="9" fill="#ffffff"/></g>`;
  } else if (sm.bauble_top === "bt_purple_knit") {
    topSvg = `<g transform="translate(100, 82) rotate(-7)"><path d="M -52 10 C -50 -48, 22 -64, 52 -16 C 60 0, 56 16, 46 14 L -48 14 Z" fill="#7e22ce" stroke="#d8b4fe" stroke-width="1.8"/><path d="M -42 -8 L -28 -20 L -14 -8 L 0 -20 L 14 -8 L 28 -20 L 42 -8" stroke="#c084fc" stroke-width="3" fill="none" opacity="0.7"/><rect x="-56" y="4" width="110" height="18" rx="9" fill="#9333ea" stroke="#e9d5ff" stroke-width="1.6"/><circle cx="52" cy="-18" r="12" fill="#e9d5ff" stroke="#a855f7" stroke-width="1.4"/></g>`;
  } else if (sm.bauble_top === "bt_traffic_cone") {
    topSvg = `<g transform="translate(100, 76)"><rect x="-26" y="0" width="52" height="7" rx="3" fill="#ea580c"/><polygon points="-18,0 18,0 6,-42 -6,-42" fill="#f97316" stroke="#fed7aa" stroke-width="1.2"/><polygon points="-13,-14 13,-14 10,-24 -10,-24" fill="#ffffff"/></g>`;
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
  } else if (sm.bauble_ribbon === "br_glitter_undies") {
    ribbonSvg = `<g><path d="M 46 168 L 154 168 L 140 198 L 110 206 L 100 192 L 90 206 L 60 198 Z" fill="#ec4899" stroke="#fde047" stroke-width="2.2"/><rect x="46" y="164" width="108" height="8" rx="4" fill="#fde047"/><circle cx="76" cy="184" r="2.6" fill="#ffffff"/><circle cx="100" cy="180" r="3" fill="#fef08a"/><circle cx="124" cy="184" r="2.6" fill="#38bdf8"/><circle cx="112" cy="192" r="2" fill="#ffffff"/></g>`;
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
  if (propId === "ap_booster") {
    return `
      <g transform="translate(144, 146) rotate(10)">
        <rect x="-8" y="-14" width="16" height="28" rx="3" fill="#090d16" stroke="#22c55e" stroke-width="1.8"/>
        <ellipse cx="0" cy="-14" rx="7.5" ry="2.2" fill="#e2e8f0"/>
        <polygon points="1,-9 -4,1 1,1 -2,10 6,-1 0,-1" fill="#4ade80"/>
        <text x="0" y="12" text-anchor="middle" font-size="5" font-weight="900" fill="#86efac">BOOST</text>
      </g>`;
  }
  if (propId === "ap_rubber_duck") {
    return `
      <g transform="translate(144, 148)">
        <ellipse cx="0" cy="6" rx="12" ry="8" fill="#facc15" stroke="#eab308" stroke-width="1.2"/>
        <circle cx="-4" cy="-3" r="7" fill="#facc15" stroke="#eab308" stroke-width="1.2"/>
        <polygon points="-10,-3 -16,-1 -10,1" fill="#f97316"/>
        <circle cx="-6" cy="-5" r="1.4" fill="#0f172a"/>
        <path d="M -9 -8 Q -4 -17 3 -9 Z" fill="#dc2626"/>
        <circle cx="3" cy="-10" r="2.2" fill="#ffffff"/>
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
      : sm.angel_wings === "aw_neon"
      ? "#06b6d4"
      : sm.angel_wings === "aw_aurora"
      ? `url(#${uid}_angAurora)`
      : "rgba(255,255,255,0.93)";
  const wingStroke = sm.angel_wings === "aw_neon" ? "#f472b6" : sm.angel_wings === "aw_gold" || sm.angel_wings === "aw_starlight" ? "#fef08a" : "#e0f2fe";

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
  const angelUndiesSvg =
    sm.angel_robe === "ar_glitter_undies"
      ? `<g><path d="M 68 156 L 132 156 L 122 184 L 106 190 L 100 179 L 94 190 L 78 184 Z" fill="#ec4899" stroke="#fde047" stroke-width="2"/><rect x="68" y="152" width="64" height="7" rx="3.5" fill="#fde047"/><circle cx="84" cy="168" r="2.2" fill="#ffffff"/><circle cx="100" cy="166" r="2.6" fill="#fef08a"/><circle cx="116" cy="168" r="2.2" fill="#38bdf8"/></g>`
      : "";

  let haloSvg = `<ellipse cx="100" cy="44" rx="24" ry="7" fill="none" stroke="#fde047" stroke-width="4.8"/><ellipse cx="100" cy="44" rx="24" ry="7" fill="none" stroke="#ffffff" stroke-width="1.4"/>`;
  if (sm.angel_halo === "ah_purple_knit") {
    haloSvg = `<g transform="translate(100, 62) rotate(-8)"><path d="M -40 10 C -38 -36, 18 -50, 42 -10 C 48 4, 44 16, 36 14 L -38 14 Z" fill="#7e22ce" stroke="#d8b4fe" stroke-width="1.6"/><path d="M -32 -4 L -20 -14 L -8 -4 L 4 -14 L 16 -4 L 28 -14" stroke="#c084fc" stroke-width="2.4" fill="none" opacity="0.7"/><rect x="-44" y="4" width="88" height="14" rx="7" fill="#9333ea" stroke="#e9d5ff" stroke-width="1.4"/><circle cx="42" cy="-12" r="10" fill="#e9d5ff" stroke="#a855f7" stroke-width="1.2"/></g>`;
  } else if (sm.angel_halo === "ah_rose") {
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
      ${angelUndiesSvg}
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
  } else if (sm.hat === "hat_purple_knit") {
    hatSvg = `
      <g transform="translate(100, 68) rotate(-8)">
        <path d="M -42 10 C -40 -40, 18 -54, 44 -12 C 50 4, 46 16, 38 14 L -40 14 Z" fill="#7e22ce" stroke="#d8b4fe" stroke-width="1.6"/>
        <path d="M -34 -6 L -22 -16 L -10 -6 L 2 -16 L 14 -6 L 26 -16 L 36 -6" stroke="#c084fc" stroke-width="2.6" fill="none" opacity="0.75"/>
        <rect x="-46" y="4" width="90" height="15" rx="7.5" fill="#9333ea" stroke="#e9d5ff" stroke-width="1.5"/>
        <circle cx="44" cy="-14" r="10.5" fill="#e9d5ff" stroke="#a855f7" stroke-width="1.3"/>
      </g>`;
  } else if (sm.hat === "hat_traffic_cone") {
    hatSvg = `<g transform="translate(100, 62)"><rect x="-26" y="0" width="52" height="7" rx="3" fill="#ea580c"/><polygon points="-18,0 18,0 6,-40 -6,-40" fill="#f97316" stroke="#fed7aa" stroke-width="1.2"/><polygon points="-12,-14 12,-14 9,-24 -9,-24" fill="#ffffff"/></g>`;
  } else if (sm.hat === "hat_viking") {
    hatSvg = `<g transform="translate(100, 64)"><path d="M -26 2 A 26 24 0 0 1 26 2 Z" fill="#64748b" stroke="#cbd5e1" stroke-width="1.5"/><rect x="-28" y="-3" width="56" height="8" rx="4" fill="#fbbf24"/><path d="M -24 -4 Q -42 -12 -38 -30 Q -32 -18 -20 -14 Z" fill="#f8fafc"/><path d="M 24 -4 Q 42 -12 38 -30 Q 32 -18 20 -14 Z" fill="#f8fafc"/></g>`;
  } else if (sm.hat === "hat_soda_helm") {
    hatSvg = `<g transform="translate(100, 62)"><path d="M -26 4 A 26 24 0 0 1 26 4 Z" fill="#dc2626" stroke="#fca5a5" stroke-width="1.4"/><rect x="-34" y="-22" width="11" height="20" rx="2" fill="#090d16" stroke="#22c55e" stroke-width="1.4"/><rect x="23" y="-22" width="11" height="20" rx="2" fill="#090d16" stroke="#22c55e" stroke-width="1.4"/><path d="M -28 -22 Q -22 -30 -4 20 M 28 -22 Q 22 -30 4 20" stroke="#86efac" stroke-width="2" fill="none"/></g>`;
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
  } else if (sm.hand === "hand_booster") {
    propSvg = `<g transform="translate(148, 146) rotate(10)"><rect x="-8" y="-14" width="16" height="28" rx="3" fill="#090d16" stroke="#22c55e" stroke-width="1.8"/><ellipse cx="0" cy="-14" rx="7.5" ry="2.2" fill="#e2e8f0"/><polygon points="1,-9 -4,1 1,1 -2,10 6,-1 0,-1" fill="#4ade80"/><text x="0" y="12" text-anchor="middle" font-size="5" font-weight="900" fill="#86efac">BOOST</text></g>`;
  } else if (sm.hand === "hand_sausage_roll") {
    propSvg = `<g transform="translate(148, 146) rotate(-18)"><ellipse cx="0" cy="0" rx="14" ry="8" fill="#d97706" stroke="#fde68a" stroke-width="1.3"/><rect x="-17" y="-3" width="34" height="6" rx="3" fill="#b91c1c"/><ellipse cx="0" cy="0" rx="12" ry="7" fill="#f59e0b"/><path d="M -9 -1 Q -4 -5 0 -1 T 9 -1" stroke="#dc2626" stroke-width="2" fill="none"/></g>`;
  } else if (sm.hand === "hand_rubber_duck") {
    propSvg = `<g transform="translate(148, 148)"><ellipse cx="0" cy="6" rx="12" ry="8" fill="#facc15" stroke="#eab308" stroke-width="1.2"/><circle cx="-4" cy="-3" r="7" fill="#facc15" stroke="#eab308" stroke-width="1.2"/><polygon points="-10,-3 -16,-1 -10,1" fill="#f97316"/><circle cx="-6" cy="-5" r="1.4" fill="#0f172a"/><path d="M -9 -8 Q -4 -17 3 -9 Z" fill="#dc2626"/><circle cx="3" cy="-10" r="2.2" fill="#ffffff"/></g>`;
  } else if (sm.hand === "hand_skateboard") {
    propSvg = `<g transform="translate(148, 148) rotate(24)"><rect x="-6" y="-22" width="12" height="44" rx="6" fill="#0ea5e9" stroke="#fde047" stroke-width="1.6"/><circle cx="-6" cy="-12" r="3.2" fill="#f43f5e"/><circle cx="6" cy="-12" r="3.2" fill="#f43f5e"/><circle cx="-6" cy="12" r="3.2" fill="#f43f5e"/><circle cx="6" cy="12" r="3.2" fill="#f43f5e"/></g>`;
  } else if (sm.hand === "trophy") {
    propSvg = `<g transform="translate(138, 132)"><path d="M 3 0 L 19 0 L 16 14 Q 11 19 6 14 Z" fill="#fbbf24" stroke="#fef08a" stroke-width="1.2"/><rect x="9.5" y="16" width="3" height="7" fill="#f59e0b"/><rect x="5" y="22" width="12" height="4" rx="1.5" fill="#b45309"/></g>`;
  }

  // Face extras
  let faceExtra = "";
  if (sm.face === "shades") {
    faceExtra = `<rect x="81" y="79" width="16" height="9" rx="3" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/><rect x="103" y="79" width="16" height="9" rx="3" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/><line x1="97" y1="83" x2="103" y2="83" stroke="#38bdf8" stroke-width="1.8"/>`;
  } else if (sm.face === "gold_glasses") {
    faceExtra = `<g fill="rgba(254,240,138,0.16)" stroke="#fbbf24" stroke-width="1.8"><circle cx="90" cy="84" r="6.5"/><circle cx="110" cy="84" r="6.5"/><line x1="96.5" y1="84" x2="103.5" y2="84"/></g>`;
  } else if (sm.face === "face_tape_glasses") {
    faceExtra = `<g><rect x="81" y="79" width="15" height="9" rx="2.5" fill="rgba(255,255,255,0.2)" stroke="#0f172a" stroke-width="2"/><rect x="104" y="79" width="15" height="9" rx="2.5" fill="rgba(255,255,255,0.2)" stroke="#0f172a" stroke-width="2"/><rect x="95" y="79.5" width="10" height="7" rx="1" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.9"/></g>`;
  } else if (sm.face === "face_monocle") {
    faceExtra = `<g><circle cx="110" cy="84" r="7" fill="rgba(254,240,138,0.2)" stroke="#fbbf24" stroke-width="2"/><path d="M 117 86 Q 122 102 115 114" stroke="#fbbf24" stroke-width="1.2" fill="none"/><path d="M 88 94 Q 94 89 100 94 Q 106 89 112 94 Q 106 99 100 96 Q 94 99 88 94 Z" fill="#78350f"/></g>`;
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

// ============================================================================
// 🎅 JULEMANDEN AVATAR RENDERER (Julemandens egen eksklusive figur!)
// ============================================================================
function renderSantaAvatarSvg(sm, col, uid, sizePx) {
  const coatMain = sm.colorIdx === 0 ? "#c81e2b" : col.accent1 || "#c81e2b";
  const coatDark = sm.colorIdx === 0 ? "#88131d" : col.body2 || "#88131d";

  // Hat (default = royal plush Santa hat; also supports all custom hats!)
  let hatSvg = `
    <g transform="translate(100, 62)">
      <path d="M -30 4 C -24 -32, 6 -44, 30 -24 C 42 -14, 46 -2, 48 6 C 34 0, 26 -6, 22 4 Z" fill="${coatMain}" stroke="${coatDark}" stroke-width="1.5"/>
      <path d="M -22 -14 Q 2 -28 24 -12" stroke="rgba(255,255,255,0.22)" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="-34" y="-4" width="68" height="14" rx="7" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.1"/>
      <circle cx="49" cy="8" r="9" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
      <polygon points="0,-24 2,-19 7,-19 3,-16 4.5,-11 0,-14 -4.5,-11 -3,-16 -7,-19 -2,-19" fill="#fde047"/>
    </g>`;
  if (sm.hat === "crown") {
    hatSvg = `<polygon points="72,64 70,34 88,49 100,26 112,49 130,34 128,64" fill="#fbbf24" stroke="#fef08a" stroke-width="2"/>`;
  } else if (sm.hat === "tophat") {
    hatSvg = `<g transform="translate(100, 62)"><rect x="-30" y="-2" width="60" height="6" rx="3" fill="#0f172a"/><rect x="-19" y="-32" width="38" height="30" rx="3" fill="#1e293b"/><rect x="-19" y="-10" width="38" height="6" fill="#dc2626"/></g>`;
  } else if (sm.hat === "antlers") {
    hatSvg = `<g transform="translate(100, 62)" stroke="#92400e" stroke-width="4.4" stroke-linecap="round" fill="none"><path d="M -12 2 Q -25 -12 -30 -28 M -20 -12 L -12 -22 M -26 -18 L -35 -18"/><path d="M 12 2 Q 25 -12 30 -28 M 20 -12 L 12 -22 M 26 -18 L 35 -18"/></g>`;
  } else if (sm.hat === "halo") {
    hatSvg = `<ellipse cx="100" cy="38" rx="26" ry="7.5" fill="none" stroke="#fde047" stroke-width="4.5"/>`;
  } else if (sm.hat === "beanie") {
    hatSvg = `<g transform="translate(100, 62)"><path d="M -28 3 A 28 26 0 0 1 28 3 Z" fill="#0d9488"/><rect x="-30" y="-1" width="60" height="9" rx="4.5" fill="#14b8a6"/><circle cx="0" cy="-26" r="7.5" fill="#fef3c7"/></g>`;
  } else if (sm.hat === "hat_purple_knit") {
    hatSvg = `
      <g transform="translate(100, 68) rotate(-8)">
        <path d="M -42 10 C -40 -40, 18 -54, 44 -12 C 50 4, 46 16, 38 14 L -40 14 Z" fill="#7e22ce" stroke="#d8b4fe" stroke-width="1.6"/>
        <path d="M -34 -6 L -22 -16 L -10 -6 L 2 -16 L 14 -6 L 26 -16 L 36 -6" stroke="#c084fc" stroke-width="2.6" fill="none" opacity="0.75"/>
        <rect x="-46" y="4" width="90" height="15" rx="7.5" fill="#9333ea" stroke="#e9d5ff" stroke-width="1.5"/>
        <circle cx="44" cy="-14" r="10.5" fill="#e9d5ff" stroke="#a855f7" stroke-width="1.3"/>
      </g>`;
  } else if (sm.hat === "hat_traffic_cone") {
    hatSvg = `<g transform="translate(100, 62)"><rect x="-26" y="0" width="52" height="7" rx="3" fill="#ea580c"/><polygon points="-18,0 18,0 6,-40 -6,-40" fill="#f97316" stroke="#fed7aa" stroke-width="1.2"/><polygon points="-12,-14 12,-14 9,-24 -9,-24" fill="#ffffff"/></g>`;
  } else if (sm.hat === "hat_viking") {
    hatSvg = `<g transform="translate(100, 64)"><path d="M -28 2 A 28 24 0 0 1 28 2 Z" fill="#64748b" stroke="#cbd5e1" stroke-width="1.5"/><rect x="-30" y="-3" width="60" height="8" rx="4" fill="#fbbf24"/><path d="M -26 -4 Q -44 -12 -40 -30 Q -34 -18 -22 -14 Z" fill="#f8fafc"/><path d="M 26 -4 Q 44 -12 40 -30 Q 34 -18 22 -14 Z" fill="#f8fafc"/></g>`;
  } else if (sm.hat === "hat_soda_helm") {
    hatSvg = `<g transform="translate(100, 62)"><path d="M -28 4 A 28 24 0 0 1 28 4 Z" fill="#dc2626" stroke="#fca5a5" stroke-width="1.4"/><rect x="-36" y="-22" width="11" height="20" rx="2" fill="#090d16" stroke="#22c55e" stroke-width="1.4"/><rect x="25" y="-22" width="11" height="20" rx="2" fill="#090d16" stroke="#22c55e" stroke-width="1.4"/><path d="M -30 -22 Q -22 -30 -4 20 M 30 -22 Q 22 -30 4 20" stroke="#86efac" stroke-width="2" fill="none"/></g>`;
  } else if (sm.hat === "tinka_hat") {
    hatSvg = `
      <g transform="translate(100, 62)">
        <path d="M -28 4 C -24 -28, 4 -44, 24 -24 C 38 -10, 44 12, 52 24 C 36 16, 26 4, 22 4 Z" fill="#b91c1c" stroke="#7f1d1d" stroke-width="1.4"/>
        <path d="M -24 -4 L -16 -12 L -8 -4 L 0 -12 L 8 -4 L 16 -12 L 22 -4" stroke="#f8fafc" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
        <rect x="-30" y="-2" width="58" height="11" rx="5.5" fill="#d6d3d1" stroke="#991b1b" stroke-width="1.5"/>
        <circle cx="53" cy="25" r="7.5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>
      </g>`;
  }

  // Hand prop (supports all standard & fun hand items!)
  let propSvg = "";
  if (sm.hand === "candycane") {
    propSvg = `<g transform="translate(152, 128) rotate(12)"><path d="M 0 38 L 0 8 A 8 8 0 0 1 16 8" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M 0 38 L 0 8 A 8 8 0 0 1 16 8" stroke="#e11d48" stroke-width="6" stroke-dasharray="5 5" fill="none" stroke-linecap="round"/></g>`;
  } else if (sm.hand === "cocoa") {
    propSvg = `<g transform="translate(144, 140)"><rect x="0" y="0" width="18" height="17" rx="4" fill="#dc2626" stroke="#fde68a" stroke-width="1.5"/><path d="M 18 4 C 24 4, 24 13, 18 13" stroke="#dc2626" stroke-width="2.6" fill="none"/><ellipse cx="9" cy="1" rx="8" ry="3" fill="#fffbeb"/></g>`;
  } else if (sm.hand === "gift") {
    propSvg = `<g transform="translate(142, 138) rotate(-6)"><rect x="0" y="4" width="22" height="20" rx="3" fill="#10b981" stroke="#a7f3d0" stroke-width="1.2"/><rect x="9" y="4" width="4" height="20" fill="#fbbf24"/><rect x="0" y="12" width="22" height="4" fill="#fbbf24"/></g>`;
  } else if (sm.hand === "lantern") {
    propSvg = `<g transform="translate(144, 140)"><circle cx="9" cy="14" r="18" fill="rgba(251,191,36,0.28)"/><rect x="2" y="2" width="14" height="20" rx="4" fill="#1e293b" stroke="#fbbf24" stroke-width="1.8"/><rect x="5" y="6" width="8" height="12" rx="2" fill="#fef08a"/></g>`;
  } else if (sm.hand === "hand_booster") {
    propSvg = `<g transform="translate(152, 146) rotate(10)"><rect x="-8" y="-14" width="16" height="28" rx="3" fill="#090d16" stroke="#22c55e" stroke-width="1.8"/><ellipse cx="0" cy="-14" rx="7.5" ry="2.2" fill="#e2e8f0"/><polygon points="1,-9 -4,1 1,1 -2,10 6,-1 0,-1" fill="#4ade80"/><text x="0" y="12" text-anchor="middle" font-size="5" font-weight="900" fill="#86efac">BOOST</text></g>`;
  } else if (sm.hand === "hand_sausage_roll") {
    propSvg = `<g transform="translate(152, 146) rotate(-18)"><ellipse cx="0" cy="0" rx="14" ry="8" fill="#d97706" stroke="#fde68a" stroke-width="1.3"/><rect x="-17" y="-3" width="34" height="6" rx="3" fill="#b91c1c"/><ellipse cx="0" cy="0" rx="12" ry="7" fill="#f59e0b"/><path d="M -9 -1 Q -4 -5 0 -1 T 9 -1" stroke="#dc2626" stroke-width="2" fill="none"/></g>`;
  } else if (sm.hand === "hand_rubber_duck") {
    propSvg = `<g transform="translate(152, 148)"><ellipse cx="0" cy="6" rx="12" ry="8" fill="#facc15" stroke="#eab308" stroke-width="1.2"/><circle cx="-4" cy="-3" r="7" fill="#facc15" stroke="#eab308" stroke-width="1.2"/><polygon points="-10,-3 -16,-1 -10,1" fill="#f97316"/><circle cx="-6" cy="-5" r="1.4" fill="#0f172a"/><path d="M -9 -8 Q -4 -17 3 -9 Z" fill="#dc2626"/><circle cx="3" cy="-10" r="2.2" fill="#ffffff"/></g>`;
  } else if (sm.hand === "hand_skateboard") {
    propSvg = `<g transform="translate(152, 148) rotate(24)"><rect x="-6" y="-22" width="12" height="44" rx="6" fill="#0ea5e9" stroke="#fde047" stroke-width="1.6"/><circle cx="-6" cy="-12" r="3.2" fill="#f43f5e"/><circle cx="6" cy="-12" r="3.2" fill="#f43f5e"/><circle cx="-6" cy="12" r="3.2" fill="#f43f5e"/><circle cx="6" cy="12" r="3.2" fill="#f43f5e"/></g>`;
  } else if (sm.hand === "trophy") {
    propSvg = `<g transform="translate(142, 132)"><path d="M 3 0 L 19 0 L 16 14 Q 11 19 6 14 Z" fill="#fbbf24" stroke="#fef08a" stroke-width="1.2"/><rect x="9.5" y="16" width="3" height="7" fill="#f59e0b"/><rect x="5" y="22" width="12" height="4" rx="1.5" fill="#b45309"/></g>`;
  } else {
    // Classic golden Christmas bell in Santa's hand!
    propSvg = `
      <g transform="translate(152, 148) rotate(14)">
        <path d="M -8 6 Q -9 -8 0 -10 Q 9 -8 8 6 Z" fill="#fbbf24" stroke="#fef08a" stroke-width="1.2"/>
        <circle cx="0" cy="7.5" r="2.6" fill="#b45309"/>
        <rect x="-1.6" y="-15" width="3.2" height="6" rx="1.2" fill="#78350f"/>
      </g>`;
  }

  // Face extras (Santa always has twinkling eyes + rosy cheeks + grand snowy beard; glasses layer on top!)
  let faceExtra = "";
  if (sm.face === "shades") {
    faceExtra = `<rect x="80" y="76" width="17" height="9" rx="3" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/><rect x="103" y="76" width="17" height="9" rx="3" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/><line x1="97" y1="80" x2="103" y2="80" stroke="#38bdf8" stroke-width="1.8"/>`;
  } else if (sm.face === "gold_glasses") {
    faceExtra = `<g fill="rgba(254,240,138,0.2)" stroke="#fbbf24" stroke-width="1.9"><circle cx="89" cy="81" r="6.8"/><circle cx="111" cy="81" r="6.8"/><line x1="95.8" y1="81" x2="104.2" y2="81"/></g>`;
  } else if (sm.face === "face_tape_glasses") {
    faceExtra = `<g><rect x="80" y="76" width="16" height="9" rx="2.5" fill="rgba(255,255,255,0.2)" stroke="#0f172a" stroke-width="2"/><rect x="104" y="76" width="16" height="9" rx="2.5" fill="rgba(255,255,255,0.2)" stroke="#0f172a" stroke-width="2"/><rect x="95" y="77" width="10" height="7" rx="1" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.9"/></g>`;
  } else if (sm.face === "face_monocle") {
    faceExtra = `<g><circle cx="111" cy="81" r="7" fill="rgba(254,240,138,0.22)" stroke="#fbbf24" stroke-width="2"/><path d="M 118 83 Q 123 100 116 114" stroke="#fbbf24" stroke-width="1.2" fill="none"/></g>`;
  } else {
    // Classic warm Santa spectacles!
    faceExtra = `<g fill="rgba(255,255,255,0.14)" stroke="#fde68a" stroke-width="1.3"><circle cx="89" cy="81" r="6.2"/><circle cx="111" cy="81" r="6.2"/><line x1="95.2" y1="81" x2="104.8" y2="81"/></g>`;
  }

  return `
    <svg width="${sizePx}" height="${Math.round(sizePx * 1.18)}" viewBox="0 0 200 236" fill="none" xmlns="http://www.w3.org/2000/svg" class="snowman-svg-art">
      <defs>
        <radialGradient id="${uid}_santaAura" cx="50%" cy="46%" r="52%">
          <stop offset="0%" stop-color="rgba(250, 204, 21, 0.42)"/>
          <stop offset="55%" stop-color="rgba(220, 38, 38, 0.22)"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
        </radialGradient>
        <linearGradient id="${uid}_santaCoat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${coatMain}"/>
          <stop offset="100%" stop-color="${coatDark}"/>
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="224" rx="54" ry="8" fill="rgba(0,0,0,0.38)"/>
      <circle cx="100" cy="122" r="90" fill="url(#${uid}_santaAura)"/>

      <!-- Gleaming Black Winter Boots -->
      <path d="M 70 198 L 70 216 Q 54 220 53 209 Q 60 204 70 204 Z" fill="#0f172a" stroke="#334155" stroke-width="1.2"/>
      <path d="M 130 198 L 130 216 Q 146 220 147 209 Q 140 204 130 204 Z" fill="#0f172a" stroke="#334155" stroke-width="1.2"/>
      <rect x="73" y="186" width="16" height="20" rx="5" fill="${coatDark}"/>
      <rect x="111" y="186" width="16" height="20" rx="5" fill="${coatDark}"/>

      <!-- Jolly Round Crimson Santa Coat -->
      <ellipse cx="100" cy="156" rx="48" ry="42" fill="url(#${uid}_santaCoat)" stroke="rgba(254,240,199,0.28)" stroke-width="1.8"/>
      <!-- Center Plush White Fur Trim & Hem -->
      <rect x="92" y="114" width="16" height="82" rx="7" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.9"/>
      <path d="M 54 186 Q 100 202 146 186 Q 148 198 100 206 Q 52 198 54 186 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
      <!-- Shiny Leather Belt & Big Gleaming Gold Buckle -->
      <path d="M 54 156 Q 100 166 146 156 L 146 168 Q 100 178 54 168 Z" fill="#0f172a"/>
      <rect x="88" y="154" width="24" height="19" rx="4" fill="#0f172a" stroke="#fbbf24" stroke-width="3.2"/>
      <rect x="96" y="159" width="8" height="9" rx="1.5" fill="#fde047"/>

      <!-- Cozy Fur-Cuffed Arms & Mittens -->
      <path d="M 60 128 Q 42 144 48 160" stroke="${coatMain}" stroke-width="14" stroke-linecap="round" fill="none"/>
      <circle cx="48" cy="158" r="8.5" fill="#ffffff"/>
      <circle cx="48" cy="164" r="7.2" fill="#dc2626" stroke="#fde68a" stroke-width="1"/>
      <path d="M 140 128 Q 156 140 152 156" stroke="${coatMain}" stroke-width="14" stroke-linecap="round" fill="none"/>
      <circle cx="152" cy="154" r="8.5" fill="#ffffff"/>
      <circle cx="152" cy="160" r="7.2" fill="#dc2626" stroke="#fde68a" stroke-width="1"/>

      <!-- Santa Head, Rosy Cheeks & Jolly Smile -->
      <circle cx="100" cy="84" r="27" fill="#fde6d2" stroke="#f5c6a5" stroke-width="1.3"/>
      <circle cx="81" cy="89" r="5.5" fill="#fb7185" opacity="0.5"/>
      <circle cx="119" cy="89" r="5.5" fill="#fb7185" opacity="0.5"/>

      <!-- Grand Flowing Snow-White Santa Beard & Curly Mustache -->
      <path d="M 71 92 C 66 118, 78 144, 100 148 C 122 144, 134 118, 129 92 Q 100 104 71 92 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3"/>
      <path d="M 80 100 Q 90 130 100 138 Q 110 130 120 100" stroke="#e2e8f0" stroke-width="1.2" fill="none" opacity="0.7"/>
      <path d="M 80 96 Q 90 88 100 95 Q 110 88 120 96 Q 112 104 100 99 Q 88 104 80 96 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>

      <!-- Twinkling Eyes, Snowy Eyebrows & Rosy Nose -->
      <path d="M 82 74 Q 89 70 95 74" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" fill="none"/>
      <path d="M 105 74 Q 111 70 118 74" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" fill="none"/>
      <circle cx="89" cy="81" r="3" fill="#0f172a"/><circle cx="90" cy="80" r="1.1" fill="#ffffff"/>
      <circle cx="111" cy="81" r="3" fill="#0f172a"/><circle cx="112" cy="80" r="1.1" fill="#ffffff"/>
      <ellipse cx="100" cy="89" rx="4.5" ry="3.4" fill="#f43f5e"/>

      ${faceExtra}
      ${hatSvg}
      ${propSvg}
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
  if (sm.avatarType === "santa") return renderSantaAvatarSvg(sm, col, uid, sizePx);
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
  } else if (sm.hand === "hand_booster") {
    handPropSvg = `
      <g transform="translate(${rightEndX - 4}, ${rightEndY - 8}) rotate(12)">
        <rect x="-8" y="-14" width="16" height="28" rx="3" fill="#090d16" stroke="#22c55e" stroke-width="1.8"/>
        <ellipse cx="0" cy="-14" rx="7.5" ry="2.2" fill="#e2e8f0"/>
        <polygon points="1,-9 -4,1 1,1 -2,10 6,-1 0,-1" fill="#4ade80"/>
        <text x="0" y="12" text-anchor="middle" font-size="5" font-weight="900" fill="#86efac">BOOST</text>
      </g>`;
  } else if (sm.hand === "hand_sausage_roll") {
    handPropSvg = `
      <g transform="translate(${rightEndX - 2}, ${rightEndY - 6}) rotate(-18)">
        <rect x="-16" y="-3" width="32" height="6" rx="3" fill="#b91c1c"/>
        <ellipse cx="0" cy="0" rx="12" ry="7" fill="#f59e0b" stroke="#fde68a" stroke-width="1.2"/>
        <path d="M -8 -1 Q -4 -5 0 -1 T 8 -1" stroke="#dc2626" stroke-width="2" fill="none"/>
      </g>`;
  } else if (sm.hand === "hand_rubber_duck") {
    handPropSvg = `
      <g transform="translate(${rightEndX - 2}, ${rightEndY - 6})">
        <ellipse cx="0" cy="6" rx="12" ry="8" fill="#facc15" stroke="#eab308" stroke-width="1.2"/>
        <circle cx="-4" cy="-3" r="7" fill="#facc15" stroke="#eab308" stroke-width="1.2"/>
        <polygon points="-10,-3 -16,-1 -10,1" fill="#f97316"/>
        <circle cx="-6" cy="-5" r="1.4" fill="#0f172a"/>
        <path d="M -9 -8 Q -4 -17 3 -9 Z" fill="#dc2626"/>
        <circle cx="3" cy="-10" r="2.2" fill="#ffffff"/>
      </g>`;
  } else if (sm.hand === "hand_skateboard") {
    handPropSvg = `
      <g transform="translate(${rightEndX - 2}, ${rightEndY - 6}) rotate(22)">
        <rect x="-6" y="-22" width="12" height="44" rx="6" fill="#0ea5e9" stroke="#fde047" stroke-width="1.6"/>
        <circle cx="-6" cy="-12" r="3.2" fill="#f43f5e"/><circle cx="6" cy="-12" r="3.2" fill="#f43f5e"/>
        <circle cx="-6" cy="12" r="3.2" fill="#f43f5e"/><circle cx="6" cy="12" r="3.2" fill="#f43f5e"/>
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
  } else if (sm.outfit === "outfit_glitter_undies") {
    // Funklende Glimmer-Underbukser nederst på snemanden!
    const br = bottom.r;
    const uy = bottom.cy + br * 0.08;
    outfitSvg = `
      <g>
        <path d="M ${cx - br * 0.92} ${uy} L ${cx + br * 0.92} ${uy} L ${cx + br * 0.68} ${uy + br * 0.62} L ${cx + br * 0.16} ${uy + br * 0.72} L ${cx} ${uy + br * 0.44} L ${cx - br * 0.16} ${uy + br * 0.72} L ${cx - br * 0.68} ${uy + br * 0.62} Z" fill="#ec4899" stroke="#fde047" stroke-width="2.2"/>
        <rect x="${cx - br * 0.92}" y="${uy - 5}" width="${br * 1.84}" height="8" rx="4" fill="#fde047"/>
        <circle cx="${cx - br * 0.36}" cy="${uy + br * 0.28}" r="2.6" fill="#ffffff"/>
        <circle cx="${cx}" cy="${uy + br * 0.2}" r="3.2" fill="#fef08a"/>
        <circle cx="${cx + br * 0.36}" cy="${uy + br * 0.28}" r="2.6" fill="#38bdf8"/>
        <circle cx="${cx - br * 0.18}" cy="${uy + br * 0.44}" r="2" fill="#ffffff"/>
        <circle cx="${cx + br * 0.2}" cy="${uy + br * 0.42}" r="2.2" fill="#fde047"/>
      </g>`;
  } else if (sm.outfit === "outfit_puffer") {
    const r = torso.r * 1.08;
    outfitSvg = `
      <g>
        <rect x="${cx - r}" y="${torso.cy - torso.r * 0.72}" width="${r * 2}" height="${torso.r * 1.5}" rx="18" fill="#0284c7" stroke="#bae6fd" stroke-width="2"/>
        <line x1="${cx - r + 4}" y1="${torso.cy - torso.r * 0.2}" x2="${cx + r - 4}" y2="${torso.cy - torso.r * 0.2}" stroke="#0369a1" stroke-width="2.4"/>
        <line x1="${cx - r + 4}" y1="${torso.cy + torso.r * 0.3}" x2="${cx + r - 4}" y2="${torso.cy + torso.r * 0.3}" stroke="#0369a1" stroke-width="2.4"/>
        <line x1="${cx}" y1="${torso.cy - torso.r * 0.72}" x2="${cx}" y2="${torso.cy + torso.r * 0.78}" stroke="#e0f2fe" stroke-width="2.4"/>
      </g>`;
  } else if (sm.outfit === "outfit_bathrobe") {
    const r = torso.r * 0.96;
    outfitSvg = `
      <g>
        <ellipse cx="${cx}" cy="${torso.cy + 2}" rx="${r}" ry="${torso.r * 0.8}" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2"/>
        <path d="M ${cx - 12} ${torso.cy - torso.r * 0.65} L ${cx} ${torso.cy + 8} L ${cx + 12} ${torso.cy - torso.r * 0.65}" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.4"/>
        <rect x="${cx - r + 2}" y="${torso.cy + torso.r * 0.22}" width="${(r - 2) * 2}" height="7" rx="3.5" fill="#ffffff"/>
        <path d="M ${cx - 6} ${torso.cy + torso.r * 0.26} L ${cx - 12} ${torso.cy + torso.r * 0.7} M ${cx + 6} ${torso.cy + torso.r * 0.26} L ${cx + 12} ${torso.cy + torso.r * 0.7}" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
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
  } else if (sm.face === "face_tape_glasses") {
    faceSvg += `
      <g>
        <rect x="${cx - 17 * hs}" y="${eyeY - 5 * hs}" width="${13.5 * hs}" height="${9.5 * hs}" rx="${2.5 * hs}" fill="rgba(255,255,255,0.2)" stroke="#0f172a" stroke-width="2"/>
        <rect x="${cx + 3.5 * hs}" y="${eyeY - 5 * hs}" width="${13.5 * hs}" height="${9.5 * hs}" rx="${2.5 * hs}" fill="rgba(255,255,255,0.2)" stroke="#0f172a" stroke-width="2"/>
        <rect x="${cx - 4.5 * hs}" y="${eyeY - 4 * hs}" width="${9 * hs}" height="${7 * hs}" rx="1" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>
      </g>`;
  } else if (sm.face === "face_monocle") {
    faceSvg += `
      <g>
        <circle cx="${cx + eyeX}" cy="${eyeY}" r="${6.8 * hs}" fill="rgba(254,240,138,0.2)" stroke="#fbbf24" stroke-width="2"/>
        <path d="M ${cx + eyeX + 6.5 * hs} ${eyeY + 2 * hs} Q ${cx + eyeX + 12 * hs} ${eyeY + 18 * hs} ${cx + eyeX + 4 * hs} ${eyeY + 28 * hs}" stroke="#fbbf24" stroke-width="1.2" fill="none"/>
        <path d="M ${cx - 13 * hs} ${head.cy + 8 * hs} Q ${cx - 6 * hs} ${head.cy + 2 * hs} ${cx} ${head.cy + 8 * hs} Q ${cx + 6 * hs} ${head.cy + 2 * hs} ${cx + 13 * hs} ${head.cy + 8 * hs} Q ${cx + 6 * hs} ${head.cy + 13 * hs} ${cx} ${head.cy + 10 * hs} Q ${cx - 6 * hs} ${head.cy + 13 * hs} ${cx - 13 * hs} ${head.cy + 8 * hs} Z" fill="#78350f"/>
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
  } else if (sm.hat === "hat_purple_knit") {
    // Hjemmestrikket for stor lilla hue — alt for stor, skæv og mega hyggelig!
    hatSvg = `
      <g transform="translate(${cx}, ${hatY + 4 * hs}) scale(${hs}) rotate(-8)">
        <path d="M -42 10 C -40 -42, 18 -56, 44 -12 C 50 4, 46 16, 38 14 L -40 14 Z" fill="#7e22ce" stroke="#d8b4fe" stroke-width="1.6"/>
        <path d="M -34 -6 L -22 -16 L -10 -6 L 2 -16 L 14 -6 L 26 -16 L 36 -6" stroke="#c084fc" stroke-width="2.6" fill="none" opacity="0.75"/>
        <rect x="-46" y="4" width="90" height="15" rx="7.5" fill="#9333ea" stroke="#e9d5ff" stroke-width="1.5"/>
        <line x1="-30" y1="5" x2="-30" y2="18" stroke="#7e22ce" stroke-width="1.4" opacity="0.6"/>
        <line x1="-10" y1="5" x2="-10" y2="18" stroke="#7e22ce" stroke-width="1.4" opacity="0.6"/>
        <line x1="10" y1="5" x2="10" y2="18" stroke="#7e22ce" stroke-width="1.4" opacity="0.6"/>
        <line x1="30" y1="5" x2="30" y2="18" stroke="#7e22ce" stroke-width="1.4" opacity="0.6"/>
        <circle cx="44" cy="-14" r="11" fill="#e9d5ff" stroke="#a855f7" stroke-width="1.3"/>
      </g>`;
  } else if (sm.hat === "hat_traffic_cone") {
    hatSvg = `
      <g transform="translate(${cx}, ${hatY}) scale(${hs})">
        <rect x="-26" y="0" width="52" height="7" rx="3" fill="#ea580c"/>
        <polygon points="-18,0 18,0 6,-42 -6,-42" fill="#f97316" stroke="#fed7aa" stroke-width="1.2"/>
        <polygon points="-13,-14 13,-14 10,-24 -10,-24" fill="#ffffff"/>
      </g>`;
  } else if (sm.hat === "hat_viking") {
    hatSvg = `
      <g transform="translate(${cx}, ${hatY + 2 * hs}) scale(${hs})">
        <path d="M -26 2 A 26 24 0 0 1 26 2 Z" fill="#64748b" stroke="#cbd5e1" stroke-width="1.5"/>
        <rect x="-28" y="-3" width="56" height="8" rx="4" fill="#fbbf24"/>
        <path d="M -24 -4 Q -42 -12 -38 -30 Q -32 -18 -20 -14 Z" fill="#f8fafc"/>
        <path d="M 24 -4 Q 42 -12 38 -30 Q 32 -18 20 -14 Z" fill="#f8fafc"/>
      </g>`;
  } else if (sm.hat === "hat_soda_helm") {
    hatSvg = `
      <g transform="translate(${cx}, ${hatY}) scale(${hs})">
        <path d="M -26 4 A 26 24 0 0 1 26 4 Z" fill="#dc2626" stroke="#fca5a5" stroke-width="1.4"/>
        <rect x="-34" y="-22" width="11" height="20" rx="2" fill="#090d16" stroke="#22c55e" stroke-width="1.4"/>
        <rect x="23" y="-22" width="11" height="20" rx="2" fill="#090d16" stroke="#22c55e" stroke-width="1.4"/>
        <path d="M -28 -22 Q -22 -30 -4 20 M 28 -22 Q 22 -30 4 20" stroke="#86efac" stroke-width="2" fill="none"/>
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
