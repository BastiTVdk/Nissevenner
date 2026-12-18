// ============================================================================
// 🎬 KLASSENS STORE AFSLØRINGS-SHOW (SPOTIFY WRAPPED × NORDIC GALA!)
// Fuldskærms storskærms-show med musik, trommehvirvel, konfetti & live afsløring
// ============================================================================
import {
  playSound,
  playShowSfx,
  playRevealDrumroll,
  stopRevealDrumroll,
  startRevealShowMusic,
  stopRevealShowAudio,
  toggleChristmasMusic,
  isChristmasMusicPlaying,
  nextChristmasTrack,
  toggleSoundMute,
  isSoundMuted
} from "./sound.js?v=43";
import { renderSnowmanSvg, getXpLevelInfo, getSantaMarketCatalogItems, SNOWMAN_CATALOG } from "./snowman.js?v=43";

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatClockHHMM(dateObj) {
  return `${String(dateObj.getHours()).padStart(2, "0")}:${String(dateObj.getMinutes()).padStart(2, "0")}`;
}

function formatDayMonthDK(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("da-DK", { day: "numeric", month: "short" });
}

// STRICT RULE: If MORE THAN 2 students have the same thing/category, DO NOT MENTION IT AT ALL!
const MAX_SHARED_ALLOWED = 2;

const FUN_STYLE_ITEM_IDS = new Set([
  "hat_purple_knit",
  "bt_purple_knit",
  "ah_purple_knit",
  "hand_booster",
  "ap_booster",
  "outfit_glitter_undies",
  "br_glitter_undies",
  "ar_glitter_undies",
  "hat_traffic_cone",
  "bt_traffic_cone",
  "hat_viking",
  "hat_soda_helm",
  "face_tape_glasses",
  "face_monocle",
  "hand_sausage_roll",
  "hand_rubber_duck",
  "ap_rubber_duck",
  "hand_skateboard"
]);

function findItemMetaById(itemId) {
  for (const list of Object.values(SNOWMAN_CATALOG)) {
    const found = (list || []).find((it) => it && it.id === itemId);
    if (found) return found;
  }
  return null;
}

export function computeClassWrappedEasterEggs({
  students,
  recipientToSantaMap,
  activityEvents = [],
  classChatMessages = [],
  getPersonProfile,
  getDisplayName
}) {
  const santaCatalogById = new Map(getSantaMarketCatalogItems().map((it) => [it.id, it]));
  const statsByName = new Map();

  // 1) Count how many classmates guessed each person as their Secret Santa!
  const timesGuessedMap = new Map();
  students.forEach((st) => {
    const g = st.finalGuess || st.topGuess || "";
    if (g) timesGuessedMap.set(g, (timesGuessedMap.get(g) || 0) + 1);
  });

  // 2) Count how many students own each non-starter item across the entire class!
  const itemOwnersMap = new Map();
  const getOwnedItems = (sm) =>
    Array.isArray(sm?.unlockedItems)
      ? sm.unlockedItems
      : Array.isArray(sm?.unlocked)
      ? sm.unlocked
      : [];

  students.forEach((st) => {
    const prof = getPersonProfile(st.name);
    const owned = getOwnedItems(prof.snowman);
    const seen = new Set();
    owned.forEach((id) => {
      if (seen.has(id)) return;
      seen.add(id);
      const meta = findItemMetaById(id);
      if (!meta || meta.starter) return;
      if (!itemOwnersMap.has(id)) itemOwnersMap.set(id, []);
      itemOwnersMap.get(id).push(st.name);
    });
  });

  const POSITIVE_WORDS = new Set([
    "sød", "gavmild", "hyggelig", "sjov", "kreativ", "legendarisk", "bedst", "fantastisk",
    "dejlig", "venlig", "omsorgsfuld", "opmærksom", "skøn", "fed", "sej", "betænksom", "flink"
  ]);

  students.forEach((st) => {
    const prof = getPersonProfile(st.name);
    const sm = prof.snowman;
    const owned = getOwnedItems(sm);
    const unlockedFigs = Array.isArray(sm.unlockedFigures) ? sm.unlockedFigures : [];
    const relicsCount = owned.filter((id) => String(id).startsWith("relic_day")).length;

    const regMs = prof.registeredAt ? Date.parse(prof.registeredAt) : NaN;
    const submitMs = st.finalSubmitted && st.noteUpdatedAt ? Date.parse(st.noteUpdatedAt) : NaN;
    const wishRaw = `${prof.wishNote || ""} ${prof.christmasWish || ""}`.trim();
    const wishLen = wishRaw.length;
    const likesLen = String(prof.likesText || "").trim().length;
    const nicknameLen = String(prof.nickname || "").trim().length;
    const giftDescLen = String(st.receivedGifts || "").trim().length;
    const descWords = splitDescriptorWords(st.nisseWords);
    const positiveWordsCount = descWords.filter((w) => POSITIVE_WORDS.has(w.toLowerCase())).length;
    const totalNotesChars = Object.values(st.notes || {}).reduce((acc, txt) => acc + String(txt || "").trim().length, 0);
    const guessHistoryKeys = st.guessHistory && typeof st.guessHistory === "object" ? Object.keys(st.guessHistory) : [];

    const entry = {
      st,
      name: st.name,
      displayName: st.displayName,
      prof,
      sm,
      owned,
      xp: Number(sm.xp) || 0,
      points: Number(sm.points) || 0,
      wardrobeCount: owned.length,
      relicsCount,
      hasSantaFig: unlockedFigs.includes("santa"),
      hasLuxuryFig: unlockedFigs.includes("nisse") || unlockedFigs.includes("nissepige"),
      quizStreak: Number(sm.quizStreak) || 0,
      notesCount: Object.keys(st.notes || {}).filter((k) => String(st.notes[k] || "").trim()).length,
      totalNotesChars,
      suspectsCount: Array.isArray(st.suspects) ? st.suspects.length : 0,
      excludedCount: Array.isArray(st.excluded) ? st.excluded.filter((x) => x !== st.name).length : 0,
      guessChangesCount: guessHistoryKeys.length,
      timesGuessedByOthers: timesGuessedMap.get(st.name) || 0,
      wishLen,
      likesLen,
      nicknameLen,
      giftDescLen,
      descWordsCount: descWords.length,
      positiveWordsCount,
      regMs: Number.isFinite(regMs) ? regMs : null,
      submitMs: Number.isFinite(submitMs) ? submitMs : null,
      totalEventsCount: 0,
      weekendCount: 0,
      schoolHoursGameCount: 0,
      nightCount: 0,
      nightSampleClock: "",
      morningCount: 0,
      morningSampleClock: "",
      gameCount: 0,
      shopCount: 0,
      chatCount: 0,
      correctGuessMs: null,
      correctGuessIso: ""
    };

    [prof.lastLoginAt, prof.lastSeenAt, prof.registeredAt].forEach((iso) => {
      if (!iso) return;
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return;
      const h = d.getHours();
      if (h >= 23 || h < 5) {
        entry.nightCount += 1;
        if (!entry.nightSampleClock) entry.nightSampleClock = formatClockHHMM(d);
      } else if (h >= 5 && h < 7) {
        entry.morningCount += 1;
        if (!entry.morningSampleClock) entry.morningSampleClock = formatClockHHMM(d);
      }
    });

    const realNisse = recipientToSantaMap[st.name] || "";
    const finalGuess = st.finalGuess || st.topGuess || "";
    if (realNisse && finalGuess === realNisse) {
      const histIso = (st.guessHistory && st.guessHistory[realNisse]) || st.noteUpdatedAt || "";
      const ms = histIso ? Date.parse(histIso) : NaN;
      if (Number.isFinite(ms)) {
        entry.correctGuessMs = ms;
        entry.correctGuessIso = histIso;
      }
    }

    statsByName.set(st.name, entry);
  });

  // Tally Live Server Activity Log events
  (activityEvents || []).forEach((ev) => {
    const rec = statsByName.get(ev.actor);
    if (!rec) return;
    rec.totalEventsCount += 1;
    if (ev.cat === "game") rec.gameCount += 1;
    if (ev.cat === "shop") rec.shopCount += 1;
    const d = ev.ts ? new Date(ev.ts) : ev.iso ? new Date(ev.iso) : null;
    if (d && !Number.isNaN(d.getTime())) {
      const h = d.getHours();
      const day = d.getDay();
      if (day === 0 || day === 6) rec.weekendCount += 1;
      if (ev.cat === "game" && day >= 1 && day <= 5 && h >= 8 && h < 15) {
        rec.schoolHoursGameCount += 1;
      }
      if (h >= 23 || h < 5) {
        rec.nightCount += 1;
        if (!rec.nightSampleClock || (h >= 0 && h < 5)) {
          rec.nightSampleClock = formatClockHHMM(d);
        }
      } else if (h >= 5 && h < 7) {
        rec.morningCount += 1;
        if (!rec.morningSampleClock) rec.morningSampleClock = formatClockHHMM(d);
      }
    }
  });

  // Tally Klasse-Chat messages
  (classChatMessages || []).forEach((m) => {
    const rec = statsByName.get(m.sender);
    if (!rec) return;
    rec.chatCount += 1;
    const d = m.createdAtMs ? new Date(m.createdAtMs) : m.createdAt ? new Date(m.createdAt) : null;
    if (d && !Number.isNaN(d.getTime())) {
      const h = d.getHours();
      if (h >= 23 || h < 5) {
        rec.nightCount += 1;
        if (!rec.nightSampleClock) rec.nightSampleClock = formatClockHHMM(d);
      }
    }
  });

  const allStats = Array.from(statsByName.values());
  const spotlightEggsByName = new Map(students.map((s) => [s.name, []]));
  const revealEggsByName = new Map(students.map((s) => [s.name, []]));
  const categoryGrantCounts = new Map();

  // STRICT UNIQUE-LEADER HELPER:
  // Picks the #1 (or 2-way tie for #1). If >2 people tie for the exact top value, SKIP IT COMPLETELY!
  function getStrictTopLeaders(valueFn, filterFn = () => true, findMin = false) {
    const pool = allStats.filter(filterFn);
    if (!pool.length) return [];
    let bestVal = findMin ? Infinity : -Infinity;
    for (const s of pool) {
      const v = valueFn(s);
      if (findMin ? v < bestVal : v > bestVal) bestVal = v;
    }
    const tied = pool.filter((s) => valueFn(s) === bestVal);
    if (tied.length > MAX_SHARED_ALLOWED) return []; // >2 tied => DO NOT MENTION!
    return tied;
  }

  // STRICT RARE-GROUP HELPER:
  // If MORE THAN 2 people have this thing/qualify, DO NOT MENTION IT AT ALL!
  function grantIfRare(targetMap, catId, qualifiers, buildEggFn, maxPerStudent = 3) {
    if (!qualifiers || qualifiers.length === 0) return;
    if (qualifiers.length > MAX_SHARED_ALLOWED) {
      categoryGrantCounts.set(catId, 0);
      return; // STRICT: >2 have the same thing -> SKIP!
    }
    let granted = 0;
    for (const s of qualifiers) {
      const list = targetMap.get(s.name);
      if (!list || list.length >= maxPerStudent) continue;
      if (list.some((e) => e.catId === catId)) continue;
      const egg = buildEggFn(s, qualifiers.length);
      if (!egg) continue;
      list.push({ ...egg, catId });
      granted++;
    }
    categoryGrantCounts.set(catId, granted);
  }

  // ============================================================================
  // A. UNIQUE CLASS RECORDS (#1 — Skipped if >2 tied!)
  // ============================================================================
  const topXp = getStrictTopLeaders((s) => s.xp, (s) => s.xp >= 50);
  grantIfRare(spotlightEggsByName, "top_xp", topXp, (s) => ({
    leadIn: "DU ER...",
    icon: "⭐",
    title: "KLASSENS XP-KONGE!",
    detail: `Flest XP i hele klassen (${s.xp.toLocaleString("da-DK")} XP)!`,
    tone: "gold"
  }));

  const topSne = getStrictTopLeaders((s) => s.points, (s) => s.points >= 50);
  grantIfRare(spotlightEggsByName, "top_sne", topSne, (s) => ({
    leadIn: "DU ER...",
    icon: "💸",
    title: "KLASSENS SNE-MILLIARDÆR!",
    detail: `Rigest i klassen med ${s.points.toLocaleString("da-DK")} Sne på kontoen!`,
    tone: "gold"
  }));

  const topNight = getStrictTopLeaders((s) => s.nightCount, (s) => s.nightCount >= 1);
  grantIfRare(spotlightEggsByName, "top_night_owl", topNight, (s) => ({
    leadIn: "DU ER...",
    icon: "🦉",
    title: "KLASSENS STØRSTE NATUGLE!",
    detail: `Spottet aktiv kl. ${s.nightSampleClock || "01:30"} om natten (${s.nightCount}×) — sover du overhovedet i december?!`,
    tone: "purple"
  }));

  const mostGuessed = getStrictTopLeaders((s) => s.timesGuessedByOthers, (s) => s.timesGuessedByOthers >= 2);
  grantIfRare(spotlightEggsByName, "most_guessed", mostGuessed, (s) => ({
    leadIn: "HOV — DER VAR VIST NOGET MISTÆNKELIGT...",
    icon: "🎯",
    title: "DEN DER BLEV GÆTTET MEST PÅ!",
    detail: `Hele ${s.timesGuessedByOthers} personer i klassen gættede på at DU var deres nisse! 😂`,
    tone: "pink"
  }));

  // Den der blev gættet MINDST på (kun hvis <= 2 deler rekorden!)
  const totalGuessesInClass = Array.from(timesGuessedMap.values()).reduce((a, b) => a + b, 0);
  const leastGuessed = totalGuessesInClass >= 3
    ? getStrictTopLeaders((s) => s.timesGuessedByOthers, () => true, true)
    : [];
  grantIfRare(spotlightEggsByName, "least_guessed", leastGuessed, (s) => ({
    leadIn: "DU ER...",
    icon: "👻",
    title: "DEN DER BLEV GÆTTET MINDST PÅ!",
    detail:
      s.timesGuessedByOthers === 0
        ? `INGEN i hele klassen gættede på dig — 100% usynlig ninja-nisse! 🥷`
        : `Kun ${s.timesGuessedByOthers} person i hele klassen mistænkte dig!`,
    tone: "purple"
  }));

  const topGamer = getStrictTopLeaders((s) => s.gameCount, (s) => s.gameCount >= 2);
  grantIfRare(spotlightEggsByName, "top_gamer", topGamer, (s) => ({
    leadIn: "DU ER...",
    icon: "🎮",
    title: "ARKADE-LEGENDEN!",
    detail: `Flest spillede runder i Nisse-Arkaden (${s.gameCount} spil)!`,
    tone: "ice"
  }));

  const topChatter = getStrictTopLeaders((s) => s.chatCount, (s) => s.chatCount >= 3);
  grantIfRare(spotlightEggsByName, "top_chatter", topChatter, (s) => ({
    leadIn: "DU ER...",
    icon: "💬",
    title: "KLASSENS SNAKKEØRE!",
    detail: `Sendte hele ${s.chatCount} beskeder i Klasse-Chatten!`,
    tone: "ice"
  }));

  const topFashion = getStrictTopLeaders((s) => s.wardrobeCount, (s) => s.wardrobeCount >= 18);
  grantIfRare(spotlightEggsByName, "top_fashion", topFashion, (s) => ({
    leadIn: "DU ER...",
    icon: "🛍️",
    title: "KLASSENS MODE-IKON!",
    detail: `Største garderobe i hele klassen (${s.wardrobeCount} ejede ting)!`,
    tone: "pink"
  }));

  const topShopper = getStrictTopLeaders((s) => s.shopCount, (s) => s.shopCount >= 3);
  grantIfRare(spotlightEggsByName, "top_shopaholic", topShopper, (s) => ({
    leadIn: "DU ER...",
    icon: "🛒",
    title: "KLASSENS SHOPAHOLIC!",
    detail: `Flest køb & handler i Julebutikken (${s.shopCount} handler)!`,
    tone: "pink"
  }));

  const topNotes = getStrictTopLeaders((s) => s.notesCount, (s) => s.notesCount >= 2);
  grantIfRare(spotlightEggsByName, "top_notes", topNotes, (s) => ({
    leadIn: "DU ER...",
    icon: "🕵️‍♂️",
    title: "KLASSENS SHERLOCK HOLMES!",
    detail: `Flest detektiv-noter i klassen (${s.notesCount} hemmelige noter)!`,
    tone: "gold"
  }));

  const topGuessChanges = getStrictTopLeaders((s) => s.guessChangesCount, (s) => s.guessChangesCount >= 3);
  grantIfRare(spotlightEggsByName, "most_guess_changes", topGuessChanges, (s) => ({
    leadIn: "HOV — DER VAR VIST LIDT TVIVL...",
    icon: "🔄",
    title: "KLASSENS MEST UDECIDEREDE!",
    detail: `Du skiftede hovedgæt hele ${s.guessChangesCount} gange i løbet af december!`,
    tone: "ice"
  }));

  const topExcluded = getStrictTopLeaders((s) => s.excludedCount, (s) => s.excludedCount >= 5);
  grantIfRare(spotlightEggsByName, "most_excluded", topExcluded, (s) => ({
    leadIn: "DU ER...",
    icon: "❄️",
    title: "KOLDBLODIG UDELUKKER!",
    detail: `Du udelukkede hele ${s.excludedCount} klassekammerater på din detektiv-tavle!`,
    tone: "ice"
  }));

  const topParanoid = getStrictTopLeaders((s) => s.suspectsCount, (s) => s.suspectsCount >= 4);
  grantIfRare(spotlightEggsByName, "most_paranoid", topParanoid, (s) => ({
    leadIn: "DU ER...",
    icon: "👀",
    title: "MEST PARANOIDE DETEKTIV!",
    detail: `Du havde ${s.suspectsCount} hovedmistænkte på én gang — du stolede ikke på NOGEN!`,
    tone: "purple"
  }));

  const firstReg = getStrictTopLeaders((s) => s.regMs, (s) => s.regMs !== null, true);
  grantIfRare(spotlightEggsByName, "first_reg", firstReg, () => ({
    leadIn: "DU ER...",
    icon: "⚡",
    title: "FØRST I NISSEHUSET!",
    detail: `Den allerførste i hele klassen der oprettede sin profil!`,
    tone: "gold"
  }));

  const lastReg = getStrictTopLeaders((s) => s.regMs, (s) => s.regMs !== null && !firstReg.some((f) => f.name === s.name));
  grantIfRare(spotlightEggsByName, "last_reg", lastReg, () => ({
    leadIn: "DU ER...",
    icon: "🐢",
    title: "BEDRE SENT END ALDRIG!",
    detail: `Sidste elev i klassen til at oprette sin profil — stilfuld entré!`,
    tone: "ice"
  }));

  const topQuiz = getStrictTopLeaders((s) => s.quizStreak, (s) => s.quizStreak >= 2);
  grantIfRare(spotlightEggsByName, "top_quiz", topQuiz, (s) => ({
    leadIn: "DU ER...",
    icon: "🧠",
    title: "KLASSENS QUIZ-MESTER!",
    detail: `Længste stime i Dagens Jule-Quiz (${s.quizStreak} dage i træk)!`,
    tone: "gold"
  }));

  const longestWish = getStrictTopLeaders((s) => s.wishLen, (s) => s.wishLen >= 35);
  grantIfRare(spotlightEggsByName, "longest_wish", longestWish, () => ({
    leadIn: "HOV — DER VAR VIST EN LANG LISTE...",
    icon: "📜",
    title: "JULEMANDENS LÆNGSTE ØNSKELISTE!",
    detail: `Julemanden måtte hente læsebrillerne for at læse alle dine ønsker!`,
    tone: "gold"
  }));

  const topPoet = getStrictTopLeaders((s) => s.descWordsCount, (s) => s.descWordsCount >= 4);
  grantIfRare(spotlightEggsByName, "top_poet", topPoet, (s) => ({
    leadIn: "DU ER...",
    icon: "✍️",
    title: "KLASSENS NISSE-POET!",
    detail: `Brugte flest beskrivende ord om din nisse (${s.descWordsCount} ord)!`,
    tone: "purple"
  }));

  const topRelics = getStrictTopLeaders((s) => s.relicsCount, (s) => s.relicsCount >= 4);
  grantIfRare(spotlightEggsByName, "top_relics", topRelics, (s) => ({
    leadIn: "DU ER...",
    icon: "✨",
    title: "RELIKVIE-KONGEN!",
    detail: `Samlede flest magiske kalender-relikvier (${s.relicsCount} stk.)!`,
    tone: "ice"
  }));

  const topGiftStory = getStrictTopLeaders((s) => s.giftDescLen, (s) => s.giftDescLen >= 45);
  grantIfRare(spotlightEggsByName, "top_gift_story", topGiftStory, () => ({
    leadIn: "HOV — DU HAR FÅET EN DEL...",
    icon: "🎁",
    title: "MEST FORKÆLET AF NISSEN!",
    detail: `Skrev klassens længste liste over julegaver & drillerier i december!`,
    tone: "pink"
  }));

  // --- EKSTRA KATEGORIER SÅ FLERE I KLASSEN KAN VINDE NOGET UNIKT (STADIG MAKS 2!) ---
  const mostActive = getStrictTopLeaders((s) => s.totalEventsCount, (s) => s.totalEventsCount >= 5);
  grantIfRare(spotlightEggsByName, "most_active_total", mostActive, (s) => ({
    leadIn: "DU ER...",
    icon: "🔥",
    title: "KLASSENS MEST AKTIVE!",
    detail: `Hele ${s.totalEventsCount} registrerede aktiviteter i Nissehuset — du bor her vist nærmest!`,
    tone: "gold"
  }));

  const weekendWarrior = getStrictTopLeaders((s) => s.weekendCount, (s) => s.weekendCount >= 2);
  grantIfRare(spotlightEggsByName, "weekend_warrior", weekendWarrior, (s) => ({
    leadIn: "DU ER...",
    icon: "🛋️",
    title: "KLASSENS WEEKEND-NISSE!",
    detail: `Mest aktiv i weekenderne (${s.weekendCount} weekend-besøg) — julen holder aldrig fri!`,
    tone: "ice"
  }));

  const schoolGamer = getStrictTopLeaders((s) => s.schoolHoursGameCount, (s) => s.schoolHoursGameCount >= 2);
  grantIfRare(spotlightEggsByName, "school_gamer", schoolGamer, (s) => ({
    leadIn: "HOV — HVAD LAVEDE DU I SKOLEN?!",
    icon: "🏫",
    title: "FRIKVARTERS-GAMEREN!",
    detail: `Spillede flest runder i skoletiden (${s.schoolHoursGameCount} spil mellem kl. 08 og 15)! 😂`,
    tone: "pink"
  }));

  const crimeNovelist = getStrictTopLeaders((s) => s.totalNotesChars, (s) => s.totalNotesChars >= 60);
  grantIfRare(spotlightEggsByName, "crime_novelist", crimeNovelist, (s) => ({
    leadIn: "DU ER...",
    icon: "📚",
    title: "KLASSENS KRIMI-FORFATTER!",
    detail: `Skrev klassens længste detektiv-noter (${s.totalNotesChars} tegn) — klar til en bogudgivelse!`,
    tone: "purple"
  }));

  const snackExpert = getStrictTopLeaders((s) => s.likesLen, (s) => s.likesLen >= 25);
  grantIfRare(spotlightEggsByName, "snack_expert", snackExpert, () => ({
    leadIn: "DU ER...",
    icon: "🍫",
    title: "KLASSENS SNACK-EKSPERT!",
    detail: `Skrev klassens mest detaljerede liste over yndlingssnacks & favoritter til nissen!`,
    tone: "gold"
  }));

  const longestNick = getStrictTopLeaders((s) => s.nicknameLen, (s) => s.nicknameLen >= 8);
  grantIfRare(spotlightEggsByName, "longest_nickname", longestNick, (s) => ({
    leadIn: "DU ER...",
    icon: "🏷️",
    title: "KLASSENS LÆNGSTE KALDENAVN!",
    detail: `"${s.prof.nickname}" — hele ${s.nicknameLen} tegn langt!`,
    tone: "ice"
  }));

  const shortestWish = getStrictTopLeaders((s) => s.wishLen, (s) => s.wishLen >= 3 && s.wishLen <= 28, true);
  grantIfRare(spotlightEggsByName, "short_and_sweet_wish", shortestWish, () => ({
    leadIn: "DU ER...",
    icon: "🎯",
    title: "KORT & KONTANT!",
    detail: `Klassens mest kortfattede ønskeliste — du ved PRÆCIS hvad du vil have til jul!`,
    tone: "ice"
  }));

  const firstSubmitter = getStrictTopLeaders((s) => s.submitMs, (s) => s.submitMs !== null, true);
  grantIfRare(spotlightEggsByName, "first_submitter", firstSubmitter, () => ({
    leadIn: "DU ER...",
    icon: "🚀",
    title: "FØRST PÅ AFTRÆKKEREN!",
    detail: `Allerførst til at låse sit endelige gæt ind til Afslørings-Showet!`,
    tone: "gold"
  }));

  const lastSubmitter = getStrictTopLeaders(
    (s) => s.submitMs,
    (s) => s.submitMs !== null && !firstSubmitter.some((f) => f.name === s.name)
  );
  grantIfRare(spotlightEggsByName, "last_submitter", lastSubmitter, () => ({
    leadIn: "HOV — LIGE PÅ FALDREBET...",
    icon: "⏰",
    title: "I ALLERSIDSTE ØJEBLIK!",
    detail: `Sidste elev i klassen til at sende sit endelige svar ind — maksimal spænding!`,
    tone: "pink"
  }));

  const biggestCharmer = getStrictTopLeaders((s) => s.positiveWordsCount, (s) => s.positiveWordsCount >= 3);
  grantIfRare(spotlightEggsByName, "biggest_charmer", biggestCharmer, (s) => ({
    leadIn: "DU ER...",
    icon: "💛",
    title: "KLASSENS STØRSTE CHARMØR!",
    detail: `Brugte flest søde & rosende ord om sin hemmelige nisse (${s.positiveWordsCount} positive ord)!`,
    tone: "gold"
  }));

  const joakimVonAnd = getStrictTopLeaders(
    (s) => s.points,
    (s) => s.points >= 250 && s.shopCount === 0
  );
  grantIfRare(spotlightEggsByName, "joakim_von_and", joakimVonAnd, (s) => ({
    leadIn: "DU ER...",
    icon: "🏦",
    title: "KLASSENS JOAKIM VON AND!",
    detail: `${s.points.toLocaleString("da-DK")} Sne på bankbogen og 0 køb i shoppen — en ægte sparegris!`,
    tone: "gold"
  }));

  const bigSpender = getStrictTopLeaders(
    (s) => s.shopCount,
    (s) => s.shopCount >= 2 && s.points <= 100
  );
  grantIfRare(spotlightEggsByName, "big_spender", bigSpender, (s) => ({
    leadIn: "HOV — HVOR BLEV SNEEN AF?!",
    icon: "💸",
    title: "PENGENE BRÆNDER I LOMMEN!",
    detail: `Shoppede ${s.shopCount} gange og har kun ${s.points} Sne tilbage på kontoen! 😂`,
    tone: "pink"
  }));

  const smallestWardrobe = getStrictTopLeaders((s) => s.wardrobeCount, (s) => s.wardrobeCount >= 1, true);
  grantIfRare(spotlightEggsByName, "minimalist_style", smallestWardrobe, () => ({
    leadIn: "DU ER...",
    icon: "🧊",
    title: "KLASSENS MINIMALIST!",
    detail: `Færrest ting i garderoben — du holder det 100% klassisk og rent!`,
    tone: "ice"
  }));

  // Special character uniques
  grantIfRare(spotlightEggsByName, "emil_kabom", allStats.filter((s) => /^emil\b/i.test(s.name.trim())), () => ({
    leadIn: "DU ER...",
    icon: "💥",
    title: "OFFICIEL EMIL KABOM!",
    detail: `Eneste elev i portalens historie med permanent tvangs-efternavn!`,
    tone: "pink"
  }));

  grantIfRare(spotlightEggsByName, "god_mode", allStats.filter((s) => s.sm.avatarType === "god"), () => ({
    leadIn: "DU ER...",
    icon: "⚡",
    title: "I REN GUD-TILSTAND!",
    detail: `Gik gennem hele december som den eksklusive GUD-figur!`,
    tone: "gold"
  }));

  // ============================================================================
  // B. STRICT RARE ITEMS & BEHAVIORS (IF >2 STUDENTS HAVE IT -> DO NOT MENTION!)
  // ============================================================================
  grantIfRare(
    spotlightEggsByName,
    "early_bird",
    allStats.filter((s) => s.morningCount >= 1),
    (s) => ({
      leadIn: "DU ER...",
      icon: "🌅",
      title: "MORGENFRISK NISSE!",
      detail: `Allerede vågen og aktiv kl. ${s.morningSampleClock || "06:15"} om morgenen!`,
      tone: "ice"
    })
  );

  grantIfRare(
    spotlightEggsByName,
    "santa_chosen",
    allStats.filter((s) => s.hasSantaFig),
    (_, total) => ({
      leadIn: "DU ER...",
      icon: "🎅",
      title: "JULEMANDENS UDVALGTE!",
      detail: total === 1 ? `Den ENESTE i klassen der fik selveste Julemand-figuren!` : `En af kun 2 i klassen der fik selveste Julemand-figuren!`,
      tone: "gold"
    })
  );

  grantIfRare(
    spotlightEggsByName,
    "luxury_figure",
    allStats.filter((s) => s.hasLuxuryFig),
    (_, total) => ({
      leadIn: "DU ER...",
      icon: "💎",
      title: "5.000-SNE ELITEN!",
      detail: total === 1 ? `Den ENESTE der købte den eksklusive 5.000-Sne Nisse-figur!` : `En af kun 2 i klassen med den dyre 5.000-Sne Nisse-figur!`,
      tone: "gold"
    })
  );

  // Per-item rare checks (Evaluated PER UNIQUE ITEM — strictly skipped if >2 own that specific item!)
  for (const [itemId, itemMeta] of santaCatalogById.entries()) {
    const owners = allStats.filter((s) => s.owned.includes(itemId));
    grantIfRare(
      spotlightEggsByName,
      `item_${itemId}`,
      owners,
      (_, total) => ({
        leadIn: "HOV — DER VAR VIST NOGET I DIN LOMME...",
        icon: itemMeta.emoji || "🎅",
        title: itemMeta.name.toUpperCase(),
        detail:
          total === 1
            ? `Du er den ENESTE i hele klassen der ejer "${itemMeta.name}" fra Julemandens Bod!`
            : `Kun dig og 1 anden i klassen ejer "${itemMeta.name}" fra Julemandens Bod!`,
        tone: "pink"
      })
    );
  }

  for (const luciaId of ["lim_dec13_lucia_gold", "lim_dec13_lucia"]) {
    const itemMeta = findItemMetaById(luciaId);
    if (!itemMeta) continue;
    const owners = allStats.filter((s) => s.owned.includes(luciaId));
    grantIfRare(
      spotlightEggsByName,
      `item_${luciaId}`,
      owners,
      (_, total) => ({
        leadIn: "DU ER...",
        icon: "🕯️",
        title: "KLASSENS LUCIA-STJERNE!",
        detail:
          total === 1
            ? `Den ENESTE i hele klassen med "${itemMeta.name}" fra 13. december!`
            : `En af kun 2 i klassen med "${itemMeta.name}" fra 13. december!`,
        tone: "gold"
      })
    );
  }

  for (const funId of FUN_STYLE_ITEM_IDS) {
    const itemMeta = findItemMetaById(funId);
    if (!itemMeta) continue;
    const owners = allStats.filter((s) => s.owned.includes(funId));
    grantIfRare(
      spotlightEggsByName,
      `item_${funId}`,
      owners,
      (_, total) => ({
        leadIn: "HOV — DER VAR VIST NOGET SKØRT I SKABET...",
        icon: itemMeta.emoji || "🤪",
        title: itemMeta.name.toUpperCase(),
        detail:
          total === 1
            ? `Du er den ENESTE i hele klassen der ejer "${itemMeta.name}"!`
            : `Kun 2 i hele klassen har "${itemMeta.name}" i garderoben!`,
        tone: "pink"
      })
    );
  }

  // Rare Daily Limited Editions (any lim_dec* item owned by ONLY 1 or 2 students!)
  for (const list of Object.values(SNOWMAN_CATALOG)) {
    if (!Array.isArray(list)) continue;
    for (const itemMeta of list) {
      const id = itemMeta?.id || "";
      if (!id.startsWith("lim_dec") || id.startsWith("lim_dec13_lucia")) continue;
      const owners = allStats.filter((s) => s.owned.includes(id));
      grantIfRare(
        spotlightEggsByName,
        `item_${id}`,
        owners,
        (_, total) => ({
          leadIn: "HOV — EN SJÆLDEN LIMITED EDITION!",
          icon: itemMeta.emoji || "💎",
          title: itemMeta.name.toUpperCase(),
          detail:
            total === 1
              ? `Du er den ENESTE i klassen der nåede at fange "${itemMeta.name}"!`
              : `Kun 2 i hele klassen nåede at få fat i "${itemMeta.name}"!`,
          tone: "gold"
        })
      );
    }
  }

  // Rare Avatar Type (if only 1 or 2 students use e.g. Angel, Bauble, Nisse or Nissepige!)
  const RARE_AVATAR_LABELS = {
    bauble: { ico: "🎄", label: "JULEKUGLE-FIGUREN" },
    angel: { ico: "👼", label: "ENGLE-FIGUREN" },
    nisse: { ico: "🎅", label: "NISSE-FIGUREN" },
    nissepige: { ico: "🤶", label: "NISSEPIGE-FIGUREN" }
  };
  for (const [avType, meta] of Object.entries(RARE_AVATAR_LABELS)) {
    const users = allStats.filter((s) => s.sm.avatarType === avType);
    grantIfRare(
      spotlightEggsByName,
      `rare_avatar_${avType}`,
      users,
      (_, total) => ({
        leadIn: "DU SKILLER DIG UD!",
        icon: meta.ico,
        title: `SJÆLDEN ${meta.label}!`,
        detail:
          total === 1
            ? `Du er den ENESTE i hele klassen der brugte ${meta.label.toLowerCase()}!`
            : `Kun dig og 1 anden i klassen valgte ${meta.label.toLowerCase()}!`,
        tone: "purple"
      })
    );
  }

  grantIfRare(
    spotlightEggsByName,
    "no_excluded",
    allStats.filter((s) => s.excludedCount === 0 && (s.notesCount > 0 || s.st.finalSubmitted)),
    () => ({
      leadIn: "DU ER...",
      icon: "🕵️",
      title: "STOLER PÅ INGEN!",
      detail: `Du udelukkede 0 personer hele december — ALLE kunne være din nisse!`,
      tone: "purple"
    })
  );

  grantIfRare(
    spotlightEggsByName,
    "silent_ninja",
    allStats.filter((s) => s.chatCount === 0 && (s.xp > 0 || s.prof.onboardingCompleted)),
    () => ({
      leadIn: "DU ER...",
      icon: "🤫",
      title: "DEN TAVSE SKYGGE!",
      detail: `0 beskeder i Klasse-Chatten — ren undercover ninja-stil hele december!`,
      tone: "purple"
    })
  );

  // ============================================================================
  // C. POST-REVEAL SECRET EASTER EGGS (STRICTLY <= 2 PER CATEGORY!)
  // ============================================================================
  const firstCorrect = getStrictTopLeaders((s) => s.correctGuessMs, (s) => s.correctGuessMs !== null, true);
  grantIfRare(
    revealEggsByName,
    "first_correct_guess",
    firstCorrect,
    (s) => {
      const realNisse = recipientToSantaMap[s.name] || "";
      const realDisp = getDisplayName(realNisse);
      const d = new Date(s.correctGuessIso);
      const isDec1 = d.getMonth() === 11 && d.getDate() === 1;
      return {
        leadIn: "DU ER...",
        icon: "🔮",
        title: isDec1 ? "1. DECEMBER-PROFETEN!" : "DEN DER GÆTTEDE SIN NISSEVEN FØRST!",
        detail: `Du låste dit rigtige gæt på ${realDisp} FØRST i hele klassen (${formatDayMonthDK(s.correctGuessIso)})!`,
        tone: "gold"
      };
    },
    2
  );

  grantIfRare(
    revealEggsByName,
    "last_sec_clutch",
    allStats.filter((s) => {
      const real = recipientToSantaMap[s.name] || "";
      const fg = s.st.finalGuess || s.st.topGuess || "";
      return Boolean(real && s.st.finalSubmitted && s.st.previousTopGuess && s.st.previousTopGuess !== real && fg === real);
    }),
    (s) => {
      const realDisp = getDisplayName(recipientToSantaMap[s.name]);
      return {
        leadIn: "HOV — DER VAR VIST NOGET VILDT!",
        icon: "⚡",
        title: "CLUTCH I SIDSTE SEKUND!",
        detail: `Du skiftede gæt fra ${getDisplayName(s.st.previousTopGuess)} til ${realDisp} i sidste øjeblik — og RAMTE PLET!`,
        tone: "gold"
      };
    },
    2
  );

  grantIfRare(
    revealEggsByName,
    "painful_switch",
    allStats.filter((s) => {
      const real = recipientToSantaMap[s.name] || "";
      const fg = s.st.finalGuess || s.st.topGuess || "";
      return Boolean(real && s.st.finalSubmitted && s.st.previousTopGuess === real && fg !== real);
    }),
    (s) => {
      const realDisp = getDisplayName(recipientToSantaMap[s.name]);
      return {
        leadIn: "HOV — VENT LIGE LIDT...",
        icon: "💔",
        title: "ÅH NEJ — DU SKIFTEDE VÆK!",
        detail: `Du HAVDE faktisk gættet på ${realDisp} før, men skiftede mening til sidst!`,
        tone: "pink"
      };
    },
    2
  );

  grantIfRare(
    revealEggsByName,
    "excluded_real",
    allStats.filter((s) => {
      const real = recipientToSantaMap[s.name] || "";
      return Boolean(real && Array.isArray(s.st.excluded) && s.st.excluded.includes(real));
    }),
    (s) => {
      const realDisp = getDisplayName(recipientToSantaMap[s.name]);
      return {
        leadIn: "HOV — DER VAR VIST NOGET PINLIGT...",
        icon: "❄️",
        title: "DU UDELUKKEDE DIN RIGTIGE NISSE!",
        detail: `Du havde faktisk sat ${realDisp} som UDELUKKET på din detektiv-tavle! 😱`,
        tone: "purple"
      };
    },
    2
  );

  grantIfRare(
    revealEggsByName,
    "secret_note_real",
    allStats.filter((s) => {
      const real = recipientToSantaMap[s.name] || "";
      return Boolean(real && s.st.notes && String(s.st.notes[real] || "").trim().length > 0);
    }),
    (s) => {
      const real = recipientToSantaMap[s.name];
      const realDisp = getDisplayName(real);
      const noteTxt = String(s.st.notes[real] || "").trim();
      return {
        leadIn: `HOV — HUSKER DU HVAD DU SKREV OM ${realDisp.toUpperCase()}?`,
        icon: "📝",
        title: `"${noteTxt.slice(0, 110)}"`,
        detail: `Direkte fra din egen hemmelige detektiv-bog om din rigtige nisse! 😄`,
        tone: "ice"
      };
    },
    3
  );

  // Mutual Secret Santas (A had B AND B had A — always 2 people!)
  grantIfRare(
    revealEggsByName,
    "mutual_santa",
    allStats.filter((s) => {
      const real = recipientToSantaMap[s.name] || "";
      return Boolean(real && recipientToSantaMap[real] === s.name);
    }),
    (s) => {
      const partnerDisp = getDisplayName(recipientToSantaMap[s.name]);
      return {
        leadIn: "HOV — ET VILDT SAMMENTRÆF!",
        icon: "🔁",
        title: "HEMMELIGT NISSE-PAR!",
        detail: `Dig og ${partnerDisp} var hemmelige nissevenner for HINANDEN hele december! 🤯`,
        tone: "gold"
      };
    },
    3
  );

  // Mutual Guesses (A guessed B AND B guessed A — strictly <= 2!)
  grantIfRare(
    revealEggsByName,
    "mutual_guess",
    allStats.filter((s) => {
      const myGuess = s.st.finalGuess || s.st.topGuess || "";
      const other = myGuess ? statsByName.get(myGuess) : null;
      const otherGuess = other ? other.st.finalGuess || other.st.topGuess || "" : "";
      return Boolean(myGuess && otherGuess === s.name);
    }),
    (s) => {
      const otherDisp = getDisplayName(s.st.finalGuess || s.st.topGuess || "");
      return {
        leadIn: "HOV — DER VAR GENSIDIG MISTANKE!",
        icon: "👉👈",
        title: "I GÆTTEDE PÅ HINANDEN!",
        detail: `Både dig og ${otherDisp} pegede fingre ad hinanden i det endelige gæt! 😂`,
        tone: "pink"
      };
    },
    3
  );

  // Had Real Santa on Suspects Radar, but guessed someone else!
  grantIfRare(
    revealEggsByName,
    "had_on_radar",
    allStats.filter((s) => {
      const real = recipientToSantaMap[s.name] || "";
      const fg = s.st.finalGuess || s.st.topGuess || "";
      return Boolean(real && fg !== real && Array.isArray(s.st.suspects) && s.st.suspects.includes(real));
    }),
    (s) => {
      const realDisp = getDisplayName(recipientToSantaMap[s.name]);
      return {
        leadIn: "ÅH — SÅ TÆT PÅ!",
        icon: "📡",
        title: "DU HAVDE DEM PÅ RADAREN!",
        detail: `Du havde faktisk ${realDisp} liggende i dine Hovedmistænkte — men gik med en anden til sidst!`,
        tone: "ice"
      };
    },
    3
  );

  // Loyal Bullseye (guessed right and NEVER changed their guess!)
  grantIfRare(
    revealEggsByName,
    "loyal_bullseye",
    allStats.filter((s) => {
      const real = recipientToSantaMap[s.name] || "";
      const fg = s.st.finalGuess || s.st.topGuess || "";
      return Boolean(real && fg === real && s.guessChangesCount === 1);
    }),
    (s) => {
      const realDisp = getDisplayName(recipientToSantaMap[s.name]);
      return {
        leadIn: "DU ER...",
        icon: "🪨",
        title: "UROKKELIG DETEKTIV!",
        detail: `Du gættede på ${realDisp} fra starten, skiftede ALDRIG mening — og ramte 100% PLET!`,
        tone: "gold"
      };
    },
    3
  );

  // Last person in class to lock in a correct guess
  const lastCorrect = getStrictTopLeaders(
    (s) => s.correctGuessMs,
    (s) => s.correctGuessMs !== null && !firstCorrect.some((f) => f.name === s.name)
  );
  grantIfRare(
    revealEggsByName,
    "last_correct_guess",
    lastCorrect,
    (s) => ({
      leadIn: "DU ER...",
      icon: "🏁",
      title: "SIDSTE RIGTIGE GÆT!",
      detail: `Du fandt ud af det allersidst i klassen (${formatDayMonthDK(s.correctGuessIso)}) — men du NÅEDE det!`,
      tone: "ice"
    }),
    3
  );

  // Christmas Wish Mind Reader (guessed a keyword that matches real Santa's actual Christmas wish!)
  grantIfRare(
    revealEggsByName,
    "wish_mind_reader",
    allStats.filter((s) => {
      const real = recipientToSantaMap[s.name] || "";
      const realProf = real ? getPersonProfile(real) : null;
      const gWish = String(s.st.guessedChristmasWish || "").toLowerCase();
      const rWish = String(realProf?.christmasWish || "").toLowerCase();
      if (!gWish || !rWish) return false;
      const tokens = gWish.split(/[^a-zæøå0-9]+/i).filter((w) => w.length >= 4);
      return tokens.some((tok) => rWish.includes(tok));
    }),
    (s) => {
      const realDisp = getDisplayName(recipientToSantaMap[s.name]);
      return {
        leadIn: "DU ER...",
        icon: "🧠",
        title: "JULEØNSKE-TANKELÆSEREN!",
        detail: `Du ramte faktisk rigtigt på hvad ${realDisp} ønsker sig til jul! ✨`,
        tone: "gold"
      };
    },
    3
  );

  // Grand Finale Class Awards Wall!
  const classAwards = [];
  if (firstCorrect[0]) classAwards.push({ icon: "🔮", title: "Gættede Sin Nisse Først", winner: firstCorrect[0].displayName, sub: `Låst d. ${formatDayMonthDK(firstCorrect[0].correctGuessIso)}` });
  if (mostGuessed[0]) classAwards.push({ icon: "🎯", title: "Blev Gættet Mest På", winner: mostGuessed[0].displayName, sub: `${mostGuessed[0].timesGuessedByOthers} gættede på dem!` });
  if (leastGuessed[0]) classAwards.push({ icon: "👻", title: "Blev Gættet Mindst På", winner: leastGuessed[0].displayName, sub: `${leastGuessed[0].timesGuessedByOthers} gæt (100% stealth!)` });
  if (topXp[0]) classAwards.push({ icon: "⭐", title: "XP-Kongen / Dronningen", winner: topXp[0].displayName, sub: `${topXp[0].xp.toLocaleString("da-DK")} XP` });
  if (topSne[0]) classAwards.push({ icon: "💸", title: "Sne-Milliardæren", winner: topSne[0].displayName, sub: `${topSne[0].points.toLocaleString("da-DK")} Sne` });
  if (mostActive[0]) classAwards.push({ icon: "🔥", title: "Klassens Mest Aktive", winner: mostActive[0].displayName, sub: `${mostActive[0].totalEventsCount} aktiviteter i december` });
  if (topNight[0]) classAwards.push({ icon: "🦉", title: "Klassens Natugle", winner: topNight[0].displayName, sub: `Aktiv kl. ${topNight[0].nightSampleClock || "01:30"} (${topNight[0].nightCount}×)` });
  if (schoolGamer[0]) classAwards.push({ icon: "🏫", title: "Frikvarters-Gameren", winner: schoolGamer[0].displayName, sub: `${schoolGamer[0].schoolHoursGameCount} spil i skoletiden` });
  if (topGamer[0]) classAwards.push({ icon: "🎮", title: "Arkade-Legenden", winner: topGamer[0].displayName, sub: `${topGamer[0].gameCount} spil spillet` });
  if (topChatter[0]) classAwards.push({ icon: "💬", title: "Klassens Snakkeøre", winner: topChatter[0].displayName, sub: `${topChatter[0].chatCount} chatbeskeder` });
  if (topFashion[0]) classAwards.push({ icon: "🛍️", title: "Mode-Ikonet", winner: topFashion[0].displayName, sub: `${topFashion[0].wardrobeCount} ting i garderoben` });
  if (topShopper[0]) classAwards.push({ icon: "🛒", title: "Klassens Shopaholic", winner: topShopper[0].displayName, sub: `${topShopper[0].shopCount} køb i shoppen` });
  if (firstReg[0]) classAwards.push({ icon: "⚡", title: "Først i Nissehuset", winner: firstReg[0].displayName, sub: `Allerførst oprettet` });
  if (topNotes[0]) classAwards.push({ icon: "🕵️‍♂️", title: "Sherlock Holmes", winner: topNotes[0].displayName, sub: `${topNotes[0].notesCount} detektiv-noter` });
  if (crimeNovelist[0]) classAwards.push({ icon: "📚", title: "Krimi-Forfatteren", winner: crimeNovelist[0].displayName, sub: `${crimeNovelist[0].totalNotesChars} tegn i detektiv-bogen` });
  if (topGuessChanges[0]) classAwards.push({ icon: "🔄", title: "Mest Udeciderede", winner: topGuessChanges[0].displayName, sub: `Skiftede gæt ${topGuessChanges[0].guessChangesCount} gange` });
  if (topExcluded[0]) classAwards.push({ icon: "❄️", title: "Koldblodig Udelukker", winner: topExcluded[0].displayName, sub: `Udelukkede ${topExcluded[0].excludedCount} personer` });
  if (topQuiz[0]) classAwards.push({ icon: "🧠", title: "Quiz-Mesteren", winner: topQuiz[0].displayName, sub: `${topQuiz[0].quizStreak} dages quiz-stime` });
  if (longestWish[0]) classAwards.push({ icon: "📜", title: "Længste Ønskeliste", winner: longestWish[0].displayName, sub: `Julemanden hentede brillerne!` });
  if (biggestCharmer[0]) classAwards.push({ icon: "💛", title: "Største Charmør", winner: biggestCharmer[0].displayName, sub: `${biggestCharmer[0].positiveWordsCount} søde ord om nissen` });
  if (snackExpert[0]) classAwards.push({ icon: "🍫", title: "Snack-Eksperten", winner: snackExpert[0].displayName, sub: `Mest detaljerede favoritliste` });
  if (firstSubmitter[0]) classAwards.push({ icon: "🚀", title: "Først På Aftrækkeren", winner: firstSubmitter[0].displayName, sub: `Først klar med endeligt svar` });
  if (lastSubmitter[0]) classAwards.push({ icon: "⏰", title: "I Allersidste Øjeblik", winner: lastSubmitter[0].displayName, sub: `Sidst med sit endelige svar` });

  return { spotlightEggsByName, revealEggsByName, classAwards, categoryGrantCounts };
}

function splitDescriptorWords(raw) {
  const clean = String(raw || "").trim();
  if (!clean) return [];
  return clean
    .split(/[,;\n•|/]+|\s+og\s+|\s*&\s*/i)
    .map((w) => w.trim())
    .filter((w) => w.length > 0)
    .slice(0, 10);
}

function buildStudentOrder(students, recipientToSantaMap, mode) {
  const list = [...students];
  if (mode === "alpha") {
    return list.sort((a, b) => a.displayName.localeCompare(b.displayName, "da"));
  }
  if (mode === "random") {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // "chain" mode: Follow the Secret Santa chain so the revealed Nisse is NEXT on stage!
  const byName = new Map(list.map((s) => [s.name, s]));
  const visited = new Set();
  const ordered = [];

  // Prefer starting with someone who actually submitted a final guess
  const sortedSeeds = [...list].sort((a, b) => Number(Boolean(b.finalSubmitted)) - Number(Boolean(a.finalSubmitted)));
  for (const seed of sortedSeeds) {
    if (visited.has(seed.name)) continue;
    let cur = seed;
    while (cur && !visited.has(cur.name)) {
      visited.add(cur.name);
      ordered.push(cur);
      const nextName = recipientToSantaMap[cur.name];
      cur = nextName && byName.has(nextName) && !visited.has(nextName) ? byName.get(nextName) : null;
    }
  }
  return ordered;
}

// ============================================================================
// 📱 PERSONALIZED LIVE PHONE TAKEOVER SCREEN BUILDER (100% SPOILER-FREE BEFORE TIME!)
// ============================================================================
export function buildPhoneTakeoverView(liveState, viewerCtx) {
  const st = liveState || {};
  const phase = st.phase || "intro";
  const vName = viewerCtx?.viewerName || "";
  const isObs = Boolean(viewerCtx?.isObserver);
  const subName = st.subjectName || "";
  const subDisp = st.subjectDisplay || subName || "En klassekammerat";
  const guessName = st.guessedName || "";
  const guessDisp = st.guessedDisplay || guessName || "";
  // IMPORTANT: realNisseName is ONLY present in liveState on phase === "reveal" (or "egg_reveal")!
  // Before reveal, we NEVER use viewerTargetName to spoil the Secret Santa or outcome!
  const realName = phase === "reveal" || phase === "egg_reveal" ? st.realNisseName || "" : "";
  const realDisp = phase === "reveal" || phase === "egg_reveal" ? st.realNisseDisplay || realName || "" : "";

  const isSubject = Boolean(vName && subName && vName === subName);
  const isGuessedPerson = Boolean(vName && guessName && vName === guessName && !isSubject);
  const isRevealedSanta = Boolean(realName && vName && realName === vName);

  // INTRO
  if (phase === "intro") {
    return {
      themeCls: "pt-theme-intro",
      badge: "🎬 LIVE AFSLØRINGS-SHOW",
      emoji: "🍿🎄",
      headline: "Kig op på storskærmen!",
      subline: isObs
        ? "Klassens store Nissevenner Wrapped-show går i gang NU! Din telefon følger med live!"
        : "Nu falder maskerne én efter én! Din telefon følger showet live — intet afsløres før tid!",
      vibrate: [90, 40, 90],
      showCheer: true
    };
  }

  // GRAND FINALE
  if (phase === "finale") {
    return {
      themeCls: "pt-theme-finale",
      badge: "🏆 NISSEVENNER WRAPPED 2026",
      emoji: "🎉🎄🎅",
      headline: "Tak for en fantastisk jul!",
      subline: "Se klassens samlede Wrapped-awards og vinderne oppe på storskærmen!",
      vibrate: [120, 50, 120, 50, 180],
      confetti: "rainbow",
      showCheer: true
    };
  }

  // EASTER EGG SURPRISE INTERRUPTION — NEVER SPOIL WHAT IT IS BEFORE eggRevealed === true!
  if (phase === "egg_spotlight" || phase === "egg_reveal") {
    const seqBadge =
      st.eggTotal && st.eggTotal > 1 ? ` (${st.eggSeq || 1}/${st.eggTotal})` : "";
    if (!st.eggRevealed) {
      return {
        themeCls: "pt-theme-egg-tease",
        badge: `⚡ AFBRYDELSE I SHOWET${seqBadge}`,
        emoji: "🥚",
        headline: isSubject ? "HOV... VI FANDT NOGET OM DIG!" : `Hov... der var vist noget hos ${subDisp}!`,
        subline: isSubject
          ? "Kig op på storskærmen lige nu — hvad har du nu lavet i december?! 👀"
          : "Kig op på storskærmen lige nu! 👀",
        vibrate: [70, 50, 70],
        showCheer: false
      };
    }
    return {
      themeCls: "pt-theme-egg-reveal",
      badge: isSubject ? `🥚 DIT EASTER EGG${seqBadge}` : `🥚 EASTER EGG${seqBadge} • ${subDisp.toUpperCase()}`,
      emoji: st.eggIcon || "🥚",
      headline: `${st.eggLeadIn ? st.eggLeadIn + " " : ""}${st.eggTitle || "HEMMELIG TITEL!"}`,
      subline: st.eggDetail || "Se storskærmen!",
      vibrate: [110, 40, 140],
      confetti: "gold",
      showCheer: true
    };
  }

  // DRUMROLL — 100% SPOILER-FREE! Both guilty & innocent guessed persons see the EXACT SAME suspense screen!
  if (phase === "drumroll") {
    if (isSubject) {
      return {
        themeCls: "pt-theme-drumroll",
        badge: "🥁 TROMMEHVIRVEL FOR DIG!",
        emoji: "🥁🔥",
        headline: guessDisp ? `Var det virkelig ${guessDisp}?!` : "Hvem var din hemmelige nisse?!",
        subline: "Hold vejret — nu afsløres det på storskærmen!",
        vibrate: [70, 50, 70, 50, 140],
        pulse: true
      };
    }
    if (isGuessedPerson) {
      return {
        themeCls: "pt-theme-accused",
        badge: "🥁 ALLE KIGGER PÅ DIG!",
        emoji: "😶‍🌫️🥁",
        headline: `${subDisp} gættede på DIG!`,
        subline: "Hold vejret og bevar masken — om 3... 2... 1... afsløres sandheden på storskærmen!",
        vibrate: [90, 50, 90, 50, 140],
        pulse: true
      };
    }
    return {
      themeCls: "pt-theme-drumroll",
      badge: "🥁 TROMMEHVIRVEL!",
      emoji: "🥁✨",
      headline: `Hvem var ${subDisp}s nisse?!`,
      subline: guessDisp ? `${subDisp} gætter på ${guessDisp}... Er det rigtigt?!` : "Nu falder afgørelsen på storskærmen!",
      vibrate: [60, 50, 60],
      pulse: true
    };
  }

  // REVEAL VERDICT — ONLY NOW IS THE SECRET SANTA REVEALED ON PHONES!
  if (phase === "reveal") {
    if (isRevealedSanta) {
      return {
        themeCls: "pt-theme-correct",
        badge: "🎅 DET ER DIG!!",
        emoji: "🎉🎅👏",
        headline: "REJS DIG OP OG VINK!",
        subline: st.isCorrect
          ? `${subDisp} gennemskuede dig! Godt spillet hele december! 🎄`
          : `DU NARREDE ${subDisp.toUpperCase()}! Legendarisk forklædning! 🥷✨`,
        vibrate: [150, 50, 150, 50, 240],
        confetti: "gold",
        showCheer: true
      };
    }
    if (isSubject) {
      return {
        themeCls: st.isCorrect ? "pt-theme-correct" : "pt-theme-twist",
        badge: st.isCorrect ? "🏆 BULLSEYE!" : "😱 PLOT TWIST!",
        emoji: st.isCorrect ? "🏆🎉" : "😱🎁",
        headline: st.isCorrect ? `DU GÆTTEDE RIGTIGT!` : `DET VAR ${realDisp.toUpperCase()}!`,
        subline: st.isCorrect
          ? `Skarpt detektivarbejde — din nisse var ${realDisp}! 🕵️‍♂️`
          : `Du gættede på ${guessDisp || "ingen"}, men det var ${realDisp} hele tiden! 😄`,
        vibrate: st.isCorrect ? [140, 40, 180] : [180, 60, 100],
        confetti: st.isCorrect ? "gold" : "twist",
        showCheer: true
      };
    }
    if (isGuessedPerson) {
      return {
        themeCls: "pt-theme-audience",
        badge: "😅 FRIFUNDET!",
        emoji: "🙌✨",
        headline: "Pjuh — det var IKKE dig!",
        subline: `${subDisp}s rigtige nisse var ${realDisp}!`,
        vibrate: [80],
        confetti: "twist",
        showCheer: true
      };
    }
    return {
      themeCls: st.isCorrect ? "pt-theme-correct" : "pt-theme-twist",
      badge: st.isCorrect ? "🏆 RIGTIGT GÆTTET!" : "😱 PLOT TWIST!",
      emoji: st.isCorrect ? "👏🎉" : "😂🎅",
      headline: `${realDisp} var ${subDisp}s nisse!`,
      subline: st.isCorrect
        ? `${subDisp} ramte plet! Giv en kæmpe hånd!`
        : `${subDisp} troede det var ${guessDisp || "en anden"} — kæmpe overraskelse!`,
      confetti: st.isCorrect ? "gold" : "twist",
      showCheer: true
    };
  }

  // PRE-REVEAL PHASES (SPOTLIGHT / GIFTS / WORDS / WISH / GUESS) — ZERO SPOILERS!
  if (isSubject) {
    const phaseMap = {
      spotlight: { emoji: "🌟🎤", headline: "DET ER DIG PÅ STORSKÆRMEN!", subline: "Alle kigger på dig — nu afsløres din december-historie!" },
      gifts: { emoji: "🎁✨", headline: "Dine gaver vises nu!", subline: "Hele klassen læser hvad du fik af din hemmelige nisse!" },
      words: { emoji: "💬✨", headline: "Dine ord om nissen!", subline: "Mon din hemmelige nisse sidder og smiler lige nu? 👀" },
      wish: { emoji: "🎄👀", headline: "Dit juleønske-gæt!", subline: "Lige om lidt ser vi om du ramte plet på din nisses ønske!" },
      guess: { emoji: "🎯🔥", headline: guessDisp ? `Du gætter på ${guessDisp}!` : "Tid til dit gæt!", subline: "Er du sikker?! Om lidt kommer trommehvirvlen!" }
    };
    const info = phaseMap[phase] || phaseMap.spotlight;
    return {
      themeCls: "pt-theme-subject",
      badge: "🌟 DU ER I RAMPELYSET!",
      emoji: info.emoji,
      headline: info.headline,
      subline: info.subline,
      vibrate: phase === "spotlight" ? [120, 60, 120] : null,
      showCheer: false
    };
  }

  // On GUESS slide ONLY: Whoever was guessed (whether guilty OR innocent!) gets the exact same suspense alert!
  if (isGuessedPerson && phase === "guess") {
    return {
      themeCls: "pt-theme-accused",
      badge: "👀 HOVSA — DU BLEV GÆTTET PÅ!",
      emoji: "😶‍🌫️🎯",
      headline: `${subDisp} gætter på DIG!`,
      subline: "Alle kigger på dig nu... Hold masken indtil den store afsløring! 👀",
      vibrate: [100, 40, 100],
      showCheer: false
    };
  }

  // Everyone else (INCLUDING the real Secret Santa before reveal!) gets a neutral synchronized screen so NOTHING leaks early!
  const audienceSub = {
    spotlight: "Kig op på storskærmen — nu skal vi høre deres nisse-historie!",
    gifts: `Se hvad ${subDisp} fik af sin hemmelige nisse i december!`,
    words: `Hvem i klassen passer på de her ord? 👀`,
    wish: `Hvem mon ønsker sig det her til jul? 🎄`,
    guess: guessDisp ? `${subDisp} satser alt på ${guessDisp}! Hvad tror DU — rammer de plet?` : `Hvem tror DU var ${subDisp}s nisse?`
  };
  return {
    themeCls: "pt-theme-audience",
    badge: `🎬 LIVE PÅ SCENEN`,
    emoji: phase === "gifts" ? "🎁" : phase === "words" ? "✨" : phase === "wish" ? "🎄" : phase === "guess" ? "🎯" : "👀",
    headline: subDisp,
    subline: audienceSub[phase] || "Følg med på storskærmen!",
    showCheer: true
  };
}

// Extract any show tokens dropped specifically for this viewer on the current slide (100% spoiler-free!)
export function extractTokensForViewer(liveState, viewerName) {
  if (!liveState || !viewerName || !Array.isArray(liveState.tokens)) return [];
  return liveState.tokens.filter((t) => t && t.recipient === viewerName);
}

export function launchWrappedRevealShow({
  students,
  recipientToSantaMap,
  activityEvents = [],
  classChatMessages = [],
  getPersonProfile,
  getDisplayName,
  getBaubleInitials,
  orderMode = "chain",
  isTestMode = false,
  onStateBroadcast = null,
  subscribeLiveReactions = null,
  onClose
}) {
  const overlay = document.getElementById("revealShowOverlay");
  const stage = document.getElementById("revealShowStage");
  const barsEl = document.getElementById("revealProgressBars");
  const counterEl = document.getElementById("revealCounterPill");
  const jumpSelect = document.getElementById("revealJumpStudentSelect");
  const prevBtn = document.getElementById("revealPrevBtn");
  const nextBtn = document.getElementById("revealNextBtn");
  const hintEl = document.getElementById("revealHintText");
  const musicBtn = document.getElementById("revealMusicToggleBtn");
  const nextTrackBtn = document.getElementById("revealNextTrackBtn");
  const muteBtn = document.getElementById("revealSfxMuteBtn");
  const exitBtn = document.getElementById("revealExitShowBtn");
  const fxCanvas = document.getElementById("revealShowFxCanvas");
  const testPhoneDock = document.getElementById("revealTestPhoneDock");
  const testModePill = document.getElementById("revealTestModePill");

  if (!overlay || !stage) return;

  const ordered = buildStudentOrder(students, recipientToSantaMap || {}, orderMode);
  if (!ordered.length) return;

  const { spotlightEggsByName, revealEggsByName, classAwards } = computeClassWrappedEasterEggs({
    students: ordered,
    recipientToSantaMap: recipientToSantaMap || {},
    activityEvents,
    classChatMessages,
    getPersonProfile,
    getDisplayName
  });

  let studentIdx = -1;
  let slideIdx = 0;
  let isDrumrolling = false;
  let drumrollTimer = null;
  let wordTimers = [];
  let pendingEggRevealFn = null;
  let active = true;
  let lastEmittedState = null;
  let testSimRole = "subject"; // "subject" | "secret_santa" | "accused" | "audience"
  const simTokensByRole = { subject: [], secret_santa: [], accused: [], audience: [] };

  if (testModePill) testModePill.classList.toggle("hidden", !isTestMode);
  if (testPhoneDock) testPhoneDock.classList.toggle("hidden", !isTestMode);
  overlay.classList.toggle("has-test-phone", Boolean(isTestMode));

  // 🪙 Pure iconic 3D medallion coin plunging DOWN off the bottom of the big screen with SWUM + portal flash!
  let navDir = 1; // +1 forward, -1 backward

  const ALL_STAGE_ANIMS = [
    "anim-intro-boom",
    "anim-spotlight-zoom",
    "anim-egg-surprise",
    "anim-gifts-unbox",
    "anim-words-scatter",
    "anim-wish-float",
    "anim-guess-lockon",
    "anim-reveal-explode",
    "anim-finale-curtain"
  ];

  function triggerStageTransitionFx(animCls = "anim-spotlight-zoom") {
    stage.classList.remove("dir-fwd", "dir-back", ...ALL_STAGE_ANIMS);
    void stage.offsetWidth;
    stage.classList.add(navDir >= 0 ? "dir-fwd" : "dir-back", animCls);

    const wipe = document.getElementById("revealTransitionWipe");
    if (wipe) {
      wipe.classList.remove("is-wiping");
      void wipe.offsetWidth;
      wipe.classList.add("is-wiping");
    }
  }

  function spawnBigScreenTokenDrop({ icon = "🪙", title = "", tone = "gold" }) {
    const layer = document.getElementById("revealTokenDropLayer") || overlay;
    if (!layer) return;
    const node = document.createElement("div");
    node.className = `bigscreen-token-drop tone-${tone || "gold"}`;
    node.innerHTML = `
      <div class="bs-token-medallion">
        <span class="bs-token-sheen" aria-hidden="true"></span>
        <span class="bs-token-ico">${icon}</span>
      </div>
      ${title ? `<span class="bs-token-badge">${esc(title)}</span>` : ""}
    `;
    layer.appendChild(node);

    // At 430ms: Coin accelerates downward with a deep gravity SWUM!
    const swumTm = setTimeout(() => {
      if (!active) return;
      playSound("swum");
    }, 430);

    // At 780ms: Coin punches through the bottom edge of the projector -> glowing bottom portal flash + subtle stage recoil!
    const portalTm = setTimeout(() => {
      if (!active) return;
      const portal = document.createElement("div");
      portal.className = `bs-bottom-portal-flash tone-${tone || "gold"}`;
      layer.appendChild(portal);
      setTimeout(() => portal.remove(), 680);

      stage.classList.remove("bs-stage-drop-recoil");
      void stage.offsetWidth;
      stage.classList.add("bs-stage-drop-recoil");
    }, 780);

    const cleanTm = setTimeout(() => node.remove(), 1450);
    wordTimers.push(swumTm, portalTm, cleanTm);
  }

  function updateKineticBackdrop(word) {
    const el = document.getElementById("revealKineticMarquee");
    if (!el) return;
    const clean = String(word || "WRAPPED 2026").toUpperCase();
    const row = Array.from({ length: 6 }, () => `<span>${esc(clean)}</span>`).join('<span class="km-dot">✦</span>');
    el.innerHTML = `
      <div class="km-track km-track-a">${row}</div>
      <div class="km-track km-track-b">${row}</div>
    `;
  }

  function collectSimTokensFromState(st) {
    if (!isTestMode || !st || !Array.isArray(st.tokens) || !st.tokens.length) return;
    const subName = st.subjectName || ordered[0]?.name || "Elev";
    const fakeSanta = (subName && recipientToSantaMap[subName]) || "__FAKE_SANTA__";
    const fakeAccused = st.guessedName && st.guessedName !== fakeSanta ? st.guessedName : "__FAKE_ACCUSED__";
    const roleMatchers = {
      subject: subName,
      secret_santa: fakeSanta,
      accused: fakeAccused
    };
    for (const [roleKey, targetName] of Object.entries(roleMatchers)) {
      const matched = st.tokens.filter((t) => t && t.recipient === targetName);
      matched.forEach((tok) => {
        if (!simTokensByRole[roleKey].some((x) => x.id === tok.id)) {
          simTokensByRole[roleKey].push(tok);
        }
      });
    }
  }

  let lastSimKachingPulse = 0;

  function renderTestPhoneSimulator() {
    if (!isTestMode || !testPhoneDock || !lastEmittedState) return;
    const screenEl = document.getElementById("revealTestPhoneScreen");
    const phoneFrame = testPhoneDock.querySelector(".test-phone-frame");
    if (!screenEl) return;

    const st = lastEmittedState;
    const subName = st.subjectName || ordered[0]?.name || "Elev";
    const fakeSanta = (subName && recipientToSantaMap[subName]) || "__FAKE_SANTA__";
    const fakeAccused = st.guessedName && st.guessedName !== fakeSanta ? st.guessedName : "__FAKE_ACCUSED__";

    let simCtx;
    if (testSimRole === "subject") {
      simCtx = { viewerName: subName, viewerDisplay: st.subjectDisplay || subName, viewerTargetName: "__OTHER__", isObserver: false };
    } else if (testSimRole === "secret_santa") {
      simCtx = { viewerName: fakeSanta, viewerDisplay: getDisplayName(fakeSanta) || "Hemmelig Nisse", viewerTargetName: subName, isObserver: false };
    } else if (testSimRole === "accused") {
      simCtx = { viewerName: fakeAccused, viewerDisplay: "Mistænkt Elev", viewerTargetName: "__OTHER__", isObserver: false };
    } else {
      simCtx = { viewerName: "__AUDIENCE__", viewerDisplay: "Tilskuer", viewerTargetName: "__OTHER__", isObserver: false };
    }

    const view = buildPhoneTakeoverView(
      testSimRole === "accused" && !st.guessedName
        ? { ...st, guessedName: fakeAccused, guessedDisplay: "Mistænkt Elev" }
        : st,
      simCtx
    );

    const isPreReveal = !["intro", "finale", "reveal", "egg_reveal"].includes(st.phase);
    const spoilerSafeHint =
      isPreReveal && (testSimRole === "secret_santa" || testSimRole === "accused")
        ? `<div class="pt-mini-vib">🔒 0% spoiler før afsløringen</div>`
        : "";

    const freshTokens = extractTokensForViewer(st, simCtx.viewerName);
    const collected = simTokensByRole[testSimRole] || [];
    const trayHtml = collected.length
      ? `<div id="simMiniTokenTray" class="pt-mini-token-tray">${collected
          .slice(-5)
          .map((t) => `<span class="pt-mini-coin tone-${t.tone || "gold"}" title="${esc(t.title)}: ${esc(t.sub)}">${t.icon}</span>`)
          .join("")}<span class="pt-mini-tray-cnt">🪙 ${collected.length}</span></div>`
      : "";

    screenEl.className = `test-phone-screen ${view.themeCls} ${view.pulse ? "pt-pulse" : ""}`;
    screenEl.innerHTML = `
      <div class="pt-mini-badge">${esc(view.badge)}</div>
      <div class="pt-mini-emoji">${view.emoji}</div>
      <div class="pt-mini-head">${esc(view.headline)}</div>
      <div class="pt-mini-sub">${esc(view.subline)}</div>
      ${view.vibrate ? `<div class="pt-mini-vib">📳 Vibrerer!</div>` : ""}
      ${spoilerSafeHint}
      ${trayHtml}
    `;

    // Timed handoff: wait until the big-screen coin finishes crossing the bottom edge -> SWUM -> SHAKE -> KA-CHING!
    if (freshTokens[0] && st.pulseTs && st.pulseTs !== lastSimKachingPulse) {
      lastSimKachingPulse = st.pulseTs;
      const tok = freshTokens[0];
      const handoffMs = Math.max(820, Number(tok.dropDelayMs) || 980);
      const dropTm = setTimeout(() => {
        if (!active) return;
        const coinEl = document.createElement("div");
        coinEl.className = `pt-mini-plunge-coin tone-${tok.tone || "gold"}`;
        coinEl.innerHTML = `<span>${tok.icon}</span><strong>KA-CHING!</strong>`;
        screenEl.appendChild(coinEl);
        playSound("swum");

        // Impact hit 190ms after plunging into top bezel: SHAKE phone + KA-CHING!
        const hitTm = setTimeout(() => {
          if (!active) return;
          playSound("kaching");
          if (phoneFrame) {
            phoneFrame.classList.remove("pt-impact-shake");
            void phoneFrame.offsetWidth;
            phoneFrame.classList.add("pt-impact-shake");
          }
          const tray = document.getElementById("simMiniTokenTray");
          if (tray) {
            tray.classList.remove("pt-dock-catch-bounce");
            void tray.offsetWidth;
            tray.classList.add("pt-dock-catch-bounce");
          }
        }, 190);
        const rmTm = setTimeout(() => coinEl.remove(), 1750);
        wordTimers.push(hitTm, rmTm);
      }, handoffMs);
      wordTimers.push(dropTm);
    }

    testPhoneDock.querySelectorAll("[data-sim-role]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-sim-role") === testSimRole);
    });
  }

  function emitShowState(partial) {
    const payload = {
      active: true,
      isTest: Boolean(isTestMode),
      phase: "intro",
      subjectName: "",
      subjectDisplay: "",
      guessedName: "",
      guessedDisplay: "",
      realNisseName: "",
      realNisseDisplay: "",
      isCorrect: false,
      eggIcon: "",
      eggLeadIn: "",
      eggTitle: "",
      eggDetail: "",
      eggRevealed: false,
      eggSeq: 0,
      eggTotal: 0,
      tokens: [],
      pulseTs: Date.now(),
      ...partial
    };
    lastEmittedState = payload;
    collectSimTokensFromState(payload);
    renderTestPhoneSimulator();
    if (typeof onStateBroadcast === "function") {
      try {
        onStateBroadcast(payload);
      } catch (_) {}
    }
  }

  // ============================================================================
  // CANVAS PARTICLE, 3D FOIL CONFETTI, BOKEH ORBS & LIGHT SHOCKWAVE ENGINE!
  // ============================================================================
  const ctx = fxCanvas ? fxCanvas.getContext("2d") : null;
  let particles = [];
  let shockwaves = [];
  let snowDots = [];
  let bokehOrbs = [];
  let rafId = null;

  function resizeFxCanvas() {
    if (!fxCanvas) return;
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
  }

  function initAmbientSnow() {
    snowDots = Array.from({ length: 54 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.1 + Math.random() * 2.5,
      vy: 0.35 + Math.random() * 0.85,
      vx: (Math.random() - 0.5) * 0.42,
      a: 0.16 + Math.random() * 0.42
    }));
    const orbColors = ["rgba(253,224,71,", "rgba(244,114,182,", "rgba(56,189,248,", "rgba(167,139,250,"];
    bokehOrbs = Array.from({ length: 14 }, (_, idx) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 22 + Math.random() * 44,
      vx: (Math.random() - 0.5) * 0.32,
      vy: -0.15 - Math.random() * 0.35,
      color: orbColors[idx % orbColors.length],
      phase: Math.random() * Math.PI * 2
    }));
  }

  function fireCanvasShockwave(color = "rgba(254, 240, 138, 0.85)") {
    shockwaves.push({
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.48,
      r: 28,
      maxR: Math.max(window.innerWidth, window.innerHeight) * 0.62,
      color,
      life: 1
    });
  }

  function fireShowConfetti(palette = "gold", count = 135, originXNorm = null) {
    const colors =
      palette === "gold"
        ? ["#fde047", "#f59e0b", "#34d399", "#ffffff", "#fbbf24", "#6ee7b7"]
        : palette === "twist"
        ? ["#c084fc", "#f472b6", "#fb7185", "#fde047", "#38bdf8", "#ffffff"]
        : ["#fde047", "#fb7185", "#34d399", "#38bdf8", "#c084fc", "#ffffff"];

    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0;
      const startX =
        originXNorm !== null
          ? w * originXNorm
          : i < count * 0.35
          ? w * 0.5
          : fromLeft
          ? w * 0.1
          : w * 0.9;
      const startY =
        originXNorm !== null
          ? h * 0.88
          : i < count * 0.35
          ? h * 0.44
          : h * 0.82;
      const angle =
        originXNorm !== null
          ? -Math.PI * 0.5 + (Math.random() - 0.5) * 0.95
          : i < count * 0.35
          ? Math.random() * Math.PI * 2
          : fromLeft
          ? -Math.PI * 0.25 - Math.random() * 0.65
          : -Math.PI * 0.75 + Math.random() * 0.65;
      const speed = 5.5 + Math.random() * 12;
      particles.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (i < count * 0.35 ? 3 : 5),
        size: 6 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.26,
        tilt: Math.random() * Math.PI * 2,
        vtilt: 0.12 + Math.random() * 0.16,
        shape: i % 5 === 0 ? "circle" : i % 7 === 0 ? "ribbon" : "foil",
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.006 + Math.random() * 0.0055
      });
    }
  }

  // 🎉 LIVE AUDIENCE REACTIONS FLYING UP ON THE BIG PROJECTOR SCREEN!
  const REACTION_VISUALS = {
    clap: { emojis: ["👏", "🙌", "✨"], cls: "react-clap" },
    confetti: { emojis: ["🎊", "🎉", "✨"], cls: "react-confetti" },
    laugh: { emojis: ["😂", "🤣", "😆"], cls: "react-laugh" },
    cry: { emojis: ["😭", "💧", "🥹"], cls: "react-cry" },
    shock: { emojis: ["😱", "🤯", "👀"], cls: "react-shock" },
    fire: { emojis: ["🔥", "⚡", "💥"], cls: "react-fire" },
    heart: { emojis: ["❤️", "💖", "🎄"], cls: "react-heart" }
  };

  function spawnBigScreenReaction({ kind = "clap", emoji = "", sender = "" }) {
    if (!active) return;
    const layer = document.getElementById("revealLiveReactionsLayer");
    const cfg = REACTION_VISUALS[kind] || REACTION_VISUALS.clap;
    const mainEmoji = emoji || cfg.emojis[0];

    // Pick left or right edge lanes so reactions NEVER block the central card text!
    const onLeft = Math.random() < 0.5;
    const xPct = onLeft ? 4 + Math.random() * 18 : 78 + Math.random() * 17;

    if (kind === "confetti") {
      fireShowConfetti("rainbow", 44, xPct / 100);
      playSound("pop");
    }

    if (!layer) return;
    // Cap simultaneous DOM nodes for buttery 60fps even if 25 students spam at once!
    while (layer.children.length > 36) {
      layer.firstChild?.remove();
    }

    const wrap = document.createElement("div");
    wrap.className = `live-react-bubble ${cfg.cls}`;
    wrap.style.left = `${xPct}%`;
    wrap.style.setProperty("--drift-x", `${(Math.random() - 0.5) * 64}px`);
    wrap.innerHTML = `
      <span class="live-react-emoji">${mainEmoji}</span>
      ${sender ? `<span class="live-react-sender">${esc(String(sender).split(" ")[0])}</span>` : ""}
    `;
    layer.appendChild(wrap);
    setTimeout(() => wrap.remove(), 2700);

    // Spawn 2 smaller companion burst emojis (e.g. extra droplets for tears, sparks for fire/confetti)
    for (let i = 0; i < 2; i++) {
      const mini = document.createElement("div");
      mini.className = `live-react-mini ${cfg.cls}`;
      mini.style.left = `${Math.max(2, Math.min(96, xPct + (Math.random() - 0.5) * 10))}%`;
      mini.style.animationDelay = `${70 + i * 110}ms`;
      mini.style.setProperty("--drift-x", `${(Math.random() - 0.5) * 80}px`);
      mini.textContent = cfg.emojis[(i + 1) % cfg.emojis.length];
      layer.appendChild(mini);
      setTimeout(() => mini.remove(), 2400);
    }
  }

  function tickFx() {
    if (!active) return;
    if (ctx && fxCanvas) {
      const w = fxCanvas.width;
      const h = fxCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // Soft luminous bokeh orbs drifting gently
      for (const b of bokehOrbs) {
        b.x += b.vx;
        b.y += b.vy;
        b.phase += 0.018;
        if (b.y < -b.r * 2) {
          b.y = h + b.r * 2;
          b.x = Math.random() * w;
        }
        if (b.x < -b.r * 2) b.x = w + b.r * 2;
        if (b.x > w + b.r * 2) b.x = -b.r * 2;
        const alpha = 0.055 + Math.sin(b.phase) * 0.03;
        const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        grad.addColorStop(0, `${b.color}${alpha.toFixed(3)})`);
        grad.addColorStop(1, `${b.color}0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ambient drifting snow
      for (const s of snowDots) {
        s.y += s.vy;
        s.x += s.vx + Math.sin(s.y * 0.01) * 0.25;
        if (s.y > h + 8) {
          s.y = -8;
          s.x = Math.random() * w;
        }
        if (s.x < -8) s.x = w + 8;
        if (s.x > w + 8) s.x = -8;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 250, 235, ${s.a})`;
        ctx.fill();
      }

      // Expanding radial light shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += (sw.maxR - sw.r) * 0.095 + 10;
        sw.life -= 0.028;
        if (sw.life <= 0) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.life * 0.65);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = Math.max(1.5, sw.life * 8);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3D tumbling foil confetti pieces
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2;
        p.vx *= 0.988;
        p.rot += p.vrot;
        p.tilt += p.vtilt;
        p.life -= p.decay;
        if (p.life <= 0 || p.y > h + 30) {
          particles.splice(i, 1);
          continue;
        }
        const scaleY = Math.max(0.18, Math.abs(Math.cos(p.tilt)));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, scaleY);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "ribbon") {
          ctx.fillRect(-p.size * 0.75, -p.size * 0.22, p.size * 1.5, p.size * 0.44);
        } else {
          ctx.fillRect(-p.size / 2, -p.size * 0.36, p.size, p.size * 0.72);
        }
        ctx.restore();
      }
    }
    rafId = requestAnimationFrame(tickFx);
  }

  function clearScheduledTimers() {
    if (drumrollTimer) {
      clearTimeout(drumrollTimer);
      drumrollTimer = null;
    }
    wordTimers.forEach((t) => clearTimeout(t));
    wordTimers = [];
    pendingEggRevealFn = null;
    isDrumrolling = false;
    stopRevealDrumroll();
  }

  function updateAudioButtons() {
    if (musicBtn) {
      musicBtn.textContent = isChristmasMusicPlaying() ? "🎶 Musik: Til" : "🔇 Musik: Fra";
    }
    if (muteBtn) {
      muteBtn.textContent = isSoundMuted() ? "🔇 Lyd: Fra" : "🔊 Lyd: Til";
    }
  }

  function populateJumpSelect() {
    if (!jumpSelect) return;
    jumpSelect.innerHTML =
      `<option value="-1">🎬 Intro-Galla</option>` +
      ordered
        .map((st, idx) => `<option value="${idx}">${idx + 1}. ${esc(st.displayName)}</option>`)
        .join("") +
      `<option value="${ordered.length}">🏆 Finale • Klassens Wrapped</option>`;
  }

  function setOverlayTheme(themeCls) {
    const allThemes = [
      "theme-intro",
      "theme-spotlight",
      "theme-egg-tease",
      "theme-egg-reveal",
      "theme-gifts",
      "theme-words",
      "theme-wish",
      "theme-guess",
      "theme-correct",
      "theme-twist",
      "theme-finale",
      "is-drumrolling"
    ];
    allThemes.forEach((c) => overlay.classList.remove(c));
    overlay.classList.add(themeCls);
  }

  function getSlidesForStudent(st) {
    const list = ["spotlight"];
    const spotEggs = spotlightEggsByName.get(st.name) || [];
    spotEggs.forEach((_, idx) => list.push(`egg_spotlight:${idx}`));
    list.push("gifts", "words", "wish", "guess", "reveal");
    const revEggs = revealEggsByName.get(st.name) || [];
    revEggs.forEach((_, idx) => list.push(`egg_reveal:${idx}`));
    return list;
  }

  function renderSurpriseEasterEggSlide({
    egg,
    eggIdx = 0,
    totalEggsInGroup = 1,
    skipTease = false,
    teaseHeader,
    nextLabel,
    stepNum,
    totalSteps,
    studentFirstName,
    phaseName = "egg_spotlight",
    subjectName = "",
    subjectDisplay = "",
    realNisseName = "",
    realNisseDisplay = ""
  }) {
    let revealedNow = false;
    const seqLabel = totalEggsInGroup > 1 ? ` • ${eggIdx + 1} AF ${totalEggsInGroup}` : "";

    const showRevealedState = () => {
      if (revealedNow || !active) return;
      revealedNow = true;
      pendingEggRevealFn = null;
      setOverlayTheme("theme-egg-reveal");
      playShowSfx("easter_egg");
      fireShowConfetti("gold", 95);
      fireCanvasShockwave("rgba(254, 240, 138, 0.9)");
      if (nextBtn) nextBtn.textContent = nextLabel;
      if (hintEl) {
        hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • 🥚 Pris til <strong>${esc(studentFirstName)}</strong>!`;
      }
      updateKineticBackdrop(egg.title || "EASTER EGG");

      const awardToken = {
        id: `egg_${subjectName}_${egg.catId || `${phaseName}_${eggIdx}`}`,
        recipient: subjectName,
        icon: egg.icon || "🥚",
        title: egg.title || "Hemmelig Pris",
        sub: egg.detail || "",
        tone: egg.tone || "gold",
        kind: "award",
        dropDelayMs: 900
      };

      emitShowState({
        phase: phaseName,
        subjectName,
        subjectDisplay,
        realNisseName: phaseName === "egg_reveal" ? realNisseName : "",
        realNisseDisplay: phaseName === "egg_reveal" ? realNisseDisplay : "",
        eggRevealed: true,
        eggSeq: eggIdx + 1,
        eggTotal: totalEggsInGroup,
        eggIcon: egg.icon || "🥚",
        eggLeadIn: egg.leadIn || "DU ER...",
        eggTitle: egg.title || "",
        eggDetail: egg.detail || "",
        tokens: [awardToken]
      });

      stage.innerHTML = `
        <div class="wrapped-slide-card egg-surprise-revealed">
          <div class="wrapped-kicker">🥚 PRIS & EASTER EGG${seqLabel}!</div>
          <div class="egg-lead-in">${esc(egg.leadIn || "DU ER...")}</div>
          <div class="egg-hero-card tone-${egg.tone || "gold"}">
            <div class="egg-hero-icon">${egg.icon}</div>
            <div class="egg-hero-title">${esc(egg.title)}</div>
            <div class="egg-hero-detail">${esc(egg.detail)}</div>
          </div>
        </div>
      `;

      // Launch the pure glowing coin drop off the bottom of the big screen!
      const dropTm = setTimeout(() => {
        if (!active) return;
        spawnBigScreenTokenDrop({
          icon: egg.icon || "🪙",
          title: egg.title || "",
          tone: egg.tone || "gold"
        });
      }, 260);
      wordTimers.push(dropTm);
    };

    // If this is the 2nd+ award for the SAME student, skip "Hov... der var vist noget!" and pop straight in!
    if (skipTease) {
      showRevealedState();
      return;
    }

    setOverlayTheme("theme-egg-tease");
    updateKineticBackdrop("VENT LIGE");
    playShowSfx("suspense_hit");
    if (nextBtn) nextBtn.textContent = "Afslør nu →";
    if (hintEl) {
      hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • 🥚 Hemmeligt Easter Egg opdaget hos <strong>${esc(studentFirstName)}</strong>!`;
    }

    emitShowState({
      phase: phaseName,
      subjectName,
      subjectDisplay,
      realNisseName: phaseName === "egg_reveal" ? realNisseName : "",
      realNisseDisplay: phaseName === "egg_reveal" ? realNisseDisplay : "",
      eggRevealed: false,
      eggSeq: eggIdx + 1,
      eggTotal: totalEggsInGroup
    });

    pendingEggRevealFn = showRevealedState;

    stage.innerHTML = `
      <div class="wrapped-slide-card egg-tease-slide">
        <div class="wrapped-kicker">⚡ AFBRYDELSE I SHOWET${seqLabel}!</div>
        <div class="egg-mystery-orb" id="wrappedMysteryEggBtn" title="Klik for at åbne!">🥚</div>
        <h2 class="wrapped-slide-heading egg-tease-title">${esc(teaseHeader)}</h2>
        <p class="wrapped-lead-line">Vi har fundet noget helt særligt i <strong>${esc(studentFirstName)}s</strong> december-statistik...</p>
      </div>
    `;

    document.getElementById("wrappedMysteryEggBtn")?.addEventListener("click", showRevealedState);
    const autoRevealTimer = setTimeout(showRevealedState, 1250);
    wordTimers.push(autoRevealTimer);
  }

  function renderProgressSegments(totalSegs, currentSeg) {
    if (!barsEl) return;
    barsEl.innerHTML = Array.from({ length: totalSegs }, (_, i) => {
      const cls = i < currentSeg ? "done" : i === currentSeg ? "active" : "";
      return `<div class="reveal-progress-seg ${cls}"><span></span></div>`;
    }).join("");
  }

  // ============================================================================
  // RENDER CURRENT SLIDE
  // ============================================================================
  function renderCurrentSlide() {
    clearScheduledTimers();
    if (jumpSelect) jumpSelect.value = String(studentIdx);

    // 1) INTRO GALA SLIDE
    if (studentIdx < 0) {
      triggerStageTransitionFx("anim-intro-boom");
      setOverlayTheme("theme-intro");
      updateKineticBackdrop("WRAPPED 2026");
      renderProgressSegments(1, 0);
      if (counterEl) counterEl.textContent = "Introduktion";
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.textContent = "Start Showet →";
      if (hintEl) hintEl.innerHTML = `Tryk <strong>Mellemrum</strong> eller klik <strong>Start Showet</strong> for at skyde festen i gang!`;
      emitShowState({ phase: "intro" });

      const submittedCount = ordered.filter((s) => s.finalSubmitted).length;
      const pairedCount = ordered.filter((s) => Boolean(recipientToSantaMap[s.name])).length;

      stage.innerHTML = `
        <div class="wrapped-slide-card intro-gala-slide">
          <div class="wrapped-kicker">✨ KLASSENS NISSEVENNER • WRAPPED 2026 ✨</div>
          <h1 class="wrapped-hero-title">Det Store<br/>Afslørings-Show!</h1>
          <p class="wrapped-hero-sub">
            En hel december fuld af hemmelige gaver, mystiske spor, nissebreve og skøre gæt — nu falder maskerne én efter én!
          </p>

          <div class="wrapped-intro-stats">
            <div class="wrapped-stat-chip">
              <div class="stat-big">${ordered.length}</div>
              <div class="stat-lbl">Nissevenner</div>
            </div>
            <div class="wrapped-stat-chip">
              <div class="stat-big">${submittedCount}</div>
              <div class="stat-lbl">Endelige Svar</div>
            </div>
            <div class="wrapped-stat-chip">
              <div class="stat-big">${pairedCount}</div>
              <div class="stat-lbl">Hemmeligheder klar</div>
            </div>
          </div>

          <button type="button" id="wrappedBigStartBtn" class="wrapped-mega-cta">
            🎬 SKYD SHOWET I GANG!
          </button>
        </div>
      `;

      document.getElementById("wrappedBigStartBtn")?.addEventListener("click", () => {
        startRevealShowMusic();
        updateAudioButtons();
        playShowSfx("intro_gala");
        fireShowConfetti("rainbow", 110);
        goNext();
      });
      return;
    }

    // 2) GRAND FINALE: KLASSENS WRAPPED OPSUMMERING
    if (studentIdx >= ordered.length) {
      triggerStageTransitionFx("anim-finale-curtain");
      setOverlayTheme("theme-finale");
      updateKineticBackdrop("GRAND FINALE");
      renderProgressSegments(1, 0);
      if (counterEl) counterEl.textContent = "🏆 Grand Finale";
      if (prevBtn) prevBtn.disabled = false;
      if (nextBtn) nextBtn.textContent = "🎉 Afslut Show";
      if (hintEl) hintEl.innerHTML = `Glædelig jul til hele klassen! 🎄`;
      emitShowState({ phase: "finale" });

      const withTruth = ordered.filter((s) => Boolean(recipientToSantaMap[s.name]));
      const correctPeople = withTruth.filter((s) => {
        const real = recipientToSantaMap[s.name];
        const guess = s.finalGuess || s.topGuess || "";
        return guess && guess === real;
      });
      const fooledSantas = [];
      withTruth.forEach((s) => {
        const real = recipientToSantaMap[s.name];
        const guess = s.finalGuess || s.topGuess || "";
        if (real && guess !== real) {
          fooledSantas.push({ santa: real, victim: s.name });
        }
      });

      const pct = withTruth.length ? Math.round((correctPeople.length / withTruth.length) * 100) : 0;

      // Top words across the class
      const wordCounts = new Map();
      ordered.forEach((s) => {
        splitDescriptorWords(s.nisseWords).forEach((w) => {
          const key = w.toLowerCase();
          wordCounts.set(key, { label: w, count: (wordCounts.get(key)?.count || 0) + 1 });
        });
      });
      const topWords = Array.from(wordCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);

      playShowSfx("finale");
      fireShowConfetti("rainbow", 180);

      stage.innerHTML = `
        <div class="wrapped-slide-card finale-slide">
          <div class="wrapped-kicker">🏆 KLASSENS NISSEVENNER WRAPPED 2026</div>
          <h1 class="wrapped-finale-title">Tak for en fantastisk december! 🎄</h1>

          <div class="wrapped-finale-grid">
            <div class="wrapped-finale-box">
              <div class="finale-big-pct">${pct}%</div>
              <div style="font-size: 0.96rem; font-weight: 800; color: #fff;">
                ${correctPeople.length} ud af ${withTruth.length} gættede rigtigt!
              </div>
              <div style="font-size: 0.8rem; color: rgba(255,255,255,0.75); margin-top: 4px;">
                Klassens samlede detektiv-træfsikkerhed
              </div>
            </div>

            <div class="wrapped-finale-box">
              <div class="finale-box-title">🕵️‍♂️ Skarpeste Detektiver (${correctPeople.length})</div>
              <div class="finale-chips-wrap">
                ${
                  correctPeople.length
                    ? correctPeople
                        .map((p) => `<span class="finale-name-pill gold">⭐ ${esc(p.displayName)}</span>`)
                        .join("")
                    : `<span style="opacity:0.75; font-size:0.84rem;">Nisserne i år var simpelthen for snedige!</span>`
                }
              </div>
            </div>

            <div class="wrapped-finale-box">
              <div class="finale-box-title">🥷 Mest Hemmelige Nisser (${fooledSantas.length})</div>
              <div class="finale-chips-wrap">
                ${
                  fooledSantas.length
                    ? fooledSantas
                        .slice(0, 12)
                        .map((x) => `<span class="finale-name-pill purple">🎭 ${esc(getDisplayName(x.santa))}</span>`)
                        .join("")
                    : `<span style="opacity:0.75; font-size:0.84rem;">Ingen kunne gemme sig for denne klasse!</span>`
                }
              </div>
            </div>

            ${
              topWords.length
                ? `<div class="wrapped-finale-box">
                     <div class="finale-box-title">✨ Klassens Mest Brugte Nisse-Ord</div>
                     <div class="finale-chips-wrap">
                       ${topWords.map((w) => `<span class="finale-name-pill ice">${esc(w.label)}${w.count > 1 ? ` ×${w.count}` : ""}</span>`).join("")}
                     </div>
                   </div>`
                : ""
            }
          </div>

          ${
            classAwards.length
              ? `<div class="wrapped-awards-wall">
                   <div class="wrapped-awards-heading">🥚 KLASSENS HEMMELIGE AWARDS & EASTER EGGS</div>
                   <div class="wrapped-awards-grid">
                     ${classAwards
                       .map(
                         (aw, idx) => `
                         <div class="wrapped-award-tile" style="--pop-delay: ${120 + idx * 70}ms;">
                           <div class="award-ico">${aw.icon}</div>
                           <div class="award-body">
                             <div class="award-title">${esc(aw.title)}</div>
                             <div class="award-winner">${esc(aw.winner)}</div>
                             <div class="award-sub">${esc(aw.sub)}</div>
                           </div>
                         </div>
                       `
                       )
                       .join("")}
                   </div>
                 </div>`
              : ""
          }

          <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 18px;">
            <button type="button" id="wrappedReplayConfettiBtn" class="wrapped-mega-cta sm">🎉 Mere Konfetti!</button>
            <button type="button" id="wrappedFinishCloseBtn" class="wrapped-mega-cta sm outline">✓ Afslut Show</button>
          </div>
        </div>
      `;

      document.getElementById("wrappedReplayConfettiBtn")?.addEventListener("click", () => {
        playShowSfx("reveal_correct");
        fireShowConfetti("rainbow", 170);
      });
      document.getElementById("wrappedFinishCloseBtn")?.addEventListener("click", closeShow);
      return;
    }

    // 3) PER-STUDENT DYNAMIC WRAPPED STORY (6 base slides + automatic "Hov, der var vist noget / DU ER!" Easter Egg interruption slides!)
    const st = ordered[studentIdx];
    const slides = getSlidesForStudent(st);
    if (slideIdx >= slides.length) slideIdx = slides.length - 1;
    const slideType = slides[slideIdx];
    const totalSteps = slides.length;
    const stepNum = slideIdx + 1;

    const prof = getPersonProfile(st.name);
    const initials = getBaubleInitials(prof.displayName);
    const lvl = getXpLevelInfo(prof.snowman.xp);
    const realNisse = recipientToSantaMap[st.name] || "";
    const finalGuess = st.finalGuess || st.topGuess || "";
    const isCorrect = Boolean(realNisse && finalGuess && finalGuess === realNisse);

    renderProgressSegments(totalSteps, slideIdx);
    if (counterEl) counterEl.textContent = `Elev ${studentIdx + 1} af ${ordered.length} • ${prof.displayName}`;
    if (prevBtn) prevBtn.disabled = false;

    // SLIDE: SPOTLIGHT — NÆSTE PERSON PÅ SCENEN!
    if (slideType === "spotlight") {
      triggerStageTransitionFx("anim-spotlight-zoom");
      setOverlayTheme("theme-spotlight");
      updateKineticBackdrop(prof.firstName || prof.displayName);
      playShowSfx("spotlight");
      const hasSpotEgg = String(slides[slideIdx + 1] || "").startsWith("egg_spotlight:");
      if (nextBtn) nextBtn.textContent = hasSpotEgg ? "Næste →" : "Se gaverne →";
      if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • <strong>${esc(prof.displayName)}</strong> er i rampelyset!`;
      emitShowState({
        phase: "spotlight",
        subjectName: st.name,
        subjectDisplay: prof.displayName
      });

      stage.innerHTML = `
        <div class="wrapped-slide-card spotlight-slide">
          <div class="wrapped-kicker">✨ I RAMPELYSET • ELEV ${studentIdx + 1} AF ${ordered.length}</div>
          <div class="wrapped-avatar-halo">
            ${renderSnowmanSvg(prof.snowman, 204, { initials })}
          </div>
          <h1 class="wrapped-person-name">${esc(prof.displayName)}</h1>
          ${prof.nickname ? `<div class="wrapped-person-nick">"${esc(prof.nickname)}"</div>` : ""}
          <div class="wrapped-person-stats">
            <span>❄️ ${prof.snowman.points.toLocaleString("da-DK")} Sne</span>
            <span>•</span>
            <span>⭐ Level ${lvl.level} (${prof.snowman.xp.toLocaleString("da-DK")} XP)</span>
          </div>
          <p class="wrapped-lead-line">
            Lad os se hvad <strong>${esc(prof.firstName)}</strong> har oplevet i december...
          </p>
        </div>
      `;
      return;
    }

    // SURPRISE INTERRUPTION SLIDE 1 (POPPER OP ÉN EFTER ÉN — KUN "HOV..." FØRSTE GANG PR. ELEV!)
    if (slideType.startsWith("egg_spotlight:")) {
      triggerStageTransitionFx("anim-egg-surprise");
      const spotEggs = spotlightEggsByName.get(st.name) || [];
      const eggIdx = Number(slideType.split(":")[1]) || 0;
      const egg = spotEggs[eggIdx];
      if (!egg) return;
      const hasMoreSpotEggs = eggIdx < spotEggs.length - 1;
      renderSurpriseEasterEggSlide({
        egg,
        eggIdx,
        totalEggsInGroup: spotEggs.length,
        skipTease: eggIdx > 0,
        teaseHeader: "Hov... der var vist noget!",
        nextLabel: hasMoreSpotEggs ? "Næste Pris →" : "Se gaverne →",
        stepNum,
        totalSteps,
        studentFirstName: prof.firstName,
        phaseName: "egg_spotlight",
        subjectName: st.name,
        subjectDisplay: prof.displayName
      });
      return;
    }

    // SLIDE: 🎁 HVAD HAR DU FÅET AF DIN NISSE?
    if (slideType === "gifts") {
      triggerStageTransitionFx("anim-gifts-unbox");
      setOverlayTheme("theme-gifts");
      updateKineticBackdrop("GAVER & SPOR");
      playShowSfx("whoosh");
      if (nextBtn) nextBtn.textContent = "Ord om nissen →";
      if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • Gaver & drillerier fra den hemmelige nisse`;
      emitShowState({
        phase: "gifts",
        subjectName: st.name,
        subjectDisplay: prof.displayName
      });

      const giftsText = (st.receivedGifts || "").trim();
      stage.innerHTML = `
        <div class="wrapped-slide-card gifts-slide">
          <div class="wrapped-kicker">🎁 ${esc(prof.displayName.toUpperCase())} FORTÆLLER</div>
          <h2 class="wrapped-slide-heading">"Det her fik jeg af min nisse!"</h2>
          <div class="wrapped-quote-box gift-box">
            <div class="wrapped-big-emoji">🎁</div>
            <div class="wrapped-quote-text">
              ${
                giftsText
                  ? `"${esc(giftsText)}"`
                  : `<span style="opacity:0.75; font-style:italic;">${esc(prof.firstName)} har ikke skrevet sine gaver ind — fortæl det højt til klassen! 🎤</span>`
              }
            </div>
          </div>
        </div>
      `;
      return;
    }

    // SLIDE: ✨ ORD DER BESKRIVER NISSEN + DETEKTIV-NOTER
    if (slideType === "words") {
      triggerStageTransitionFx("anim-words-scatter");
      setOverlayTheme("theme-words");
      updateKineticBackdrop("ORD OM NISSEN");
      playShowSfx("whoosh");
      if (nextBtn) nextBtn.textContent = "Juleønske-gæt →";
      if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • Sådan beskriver ${esc(prof.firstName)} sin hemmelige nisse`;
      emitShowState({
        phase: "words",
        subjectName: st.name,
        subjectDisplay: prof.displayName
      });

      const words = splitDescriptorWords(st.nisseWords);
      const noteEntries = Object.entries(st.notes || {})
        .filter(([, txt]) => String(txt || "").trim().length > 0)
        .slice(0, 2);

      stage.innerHTML = `
        <div class="wrapped-slide-card words-slide">
          <div class="wrapped-kicker">✨ SÅDAN BESKRIVES DEN HEMMELIGE NISSE</div>
          <h2 class="wrapped-slide-heading">Min nisse med få ord...</h2>

          <div id="wrappedWordsCloud" class="wrapped-words-cloud">
            ${
              words.length
                ? words
                    .map(
                      (w, idx) =>
                        `<span class="wrapped-word-pill" style="--pop-delay: ${idx * 150}ms;">${esc(w)}</span>`
                    )
                    .join("")
                : `<div class="wrapped-quote-box"><div class="wrapped-quote-text" style="opacity:0.78; font-style:italic;">Hemmelighedsfuld, mystisk & svær at gennemskue! 🕵️‍♂️</div></div>`
            }
          </div>

          ${
            noteEntries.length
              ? `<div class="wrapped-notes-teaser">
                   <div class="wrapped-notes-kicker">🕵️‍♂️ Fra ${esc(prof.firstName)}s detektiv-noter:</div>
                   ${noteEntries
                     .map(
                       ([p, n]) =>
                         `<div class="wrapped-note-line">Om <strong>${esc(getDisplayName(p))}</strong>: <em>"${esc(String(n).slice(0, 120))}"</em></div>`
                     )
                     .join("")}
                 </div>`
              : ""
          }
        </div>
      `;

      // Staggered rhythmic pop sounds for each descriptor word!
      words.slice(0, 6).forEach((_, idx) => {
        const tm = setTimeout(() => playShowSfx("pop_card"), 120 + idx * 150);
        wordTimers.push(tm);
      });
      return;
    }

    // SLIDE: 🎄 HVAD TROR DU DIN NISSE ØNSKER SIG TIL JUL?
    if (slideType === "wish") {
      triggerStageTransitionFx("anim-wish-float");
      setOverlayTheme("theme-wish");
      updateKineticBackdrop("JULEØNSKET");
      playShowSfx("whoosh");
      if (nextBtn) nextBtn.textContent = "Se endeligt gæt →";
      if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • Rammer ${esc(prof.firstName)} plet på nissens juleønske?`;
      emitShowState({
        phase: "wish",
        subjectName: st.name,
        subjectDisplay: prof.displayName
      });

      const wishGuess = (st.guessedChristmasWish || "").trim();
      stage.innerHTML = `
        <div class="wrapped-slide-card wish-slide">
          <div class="wrapped-kicker">🎄 JULEØNSKE-GÆTTET</div>
          <h2 class="wrapped-slide-heading">"Jeg tror min nisse ønsker sig..."</h2>
          <div class="wrapped-quote-box wish-box">
            <div class="wrapped-big-emoji">🎄</div>
            <div class="wrapped-quote-text">
              ${
                wishGuess
                  ? `"${esc(wishGuess)}"`
                  : `<span style="opacity:0.75; font-style:italic;">Ingen juleønske-gæt udfyldt — gæt højt i klassen! 🎁</span>`
              }
            </div>
          </div>
          <p class="wrapped-lead-line" style="margin-top: 14px; font-size: 0.95rem;">
            Lige om lidt sammenligner vi med hvad nissen <strong>faktisk</strong> ønsker sig til jul! 👀
          </p>
        </div>
      `;
      return;
    }

    // SLIDE: 🎯 MIT ENDELIGE GÆT ER... (+ LIVE TROMMEHVIRVEL!)
    if (slideType === "guess") {
      triggerStageTransitionFx("anim-guess-lockon");
      setOverlayTheme("theme-guess");
      updateKineticBackdrop("ENDELIGT GÆT");
      playShowSfx("suspense_hit");
      if (nextBtn) nextBtn.textContent = "🥁 AFSLØR NISSEN!";
      if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • Tryk <strong>Mellemrum</strong> eller klik <strong>AFSLØR NISSEN</strong> for trommehvirvel!`;

      const guessedProf = finalGuess ? getPersonProfile(finalGuess) : null;
      const guessTokens =
        finalGuess && guessedProf
          ? [
              {
                id: `guessed_${st.name}_on_${finalGuess}`,
                recipient: finalGuess,
                icon: "🎯",
                title: "Blev gættet på!",
                sub: `${prof.displayName} gættede på at DU var deres nisse!`,
                tone: "orange",
                kind: "guessed",
                dropDelayMs: 940
              }
            ]
          : [];
      emitShowState({
        phase: "guess",
        subjectName: st.name,
        subjectDisplay: prof.displayName,
        guessedName: finalGuess,
        guessedDisplay: guessedProf ? guessedProf.displayName : "",
        tokens: guessTokens
      });
      if (finalGuess && guessedProf) {
        const gt = setTimeout(() => {
          if (!active) return;
          spawnBigScreenTokenDrop({
            icon: "🎯",
            title: "Gættet på!",
            tone: "orange"
          });
        }, 320);
        wordTimers.push(gt);
      }
      stage.innerHTML = `
        <div class="wrapped-slide-card guess-slide">
          <div class="wrapped-kicker">🎯 ØJEBLIKKET ALLE HAR VENTET PÅ</div>
          <h2 class="wrapped-slide-heading">${esc(prof.firstName)}s endelige gæt er...</h2>

          <div class="wrapped-guess-spotlight">
            ${
              guessedProf
                ? `<div class="wrapped-guess-avatar">${renderSnowmanSvg(guessedProf.snowman, 152, { initials: getBaubleInitials(guessedProf.displayName) })}</div>
                   <div class="wrapped-guess-name">${esc(guessedProf.displayName)}</div>
                   <div class="wrapped-guess-sub">${st.finalSubmitted ? "🔒 Bekræftet endeligt gæt" : "🕵️‍♂️ Hovedgæt fra detektiv-tavlen"}</div>`
                : `<div style="font-size: 3.4rem; margin-bottom: 6px;">🤷</div>
                   <div class="wrapped-guess-name">Intet gæt låst fast!</div>
                   <div class="wrapped-guess-sub">Sidste chance for at råbe et navn i klassen!</div>`
            }
          </div>

          <button type="button" id="wrappedDrumrollRevealBtn" class="wrapped-mega-cta drumroll-cta">
            🥁 AFSLØR DEN RIGTIGE NISSE!
          </button>
        </div>
      `;

      document.getElementById("wrappedDrumrollRevealBtn")?.addEventListener("click", triggerDrumrollThenReveal);
      return;
    }

    // SLIDE: 🎉 DEN STORE AFSLØRING! (RIGTIGT GÆTTET ELLER PLOT TWIST?!)
    if (slideType === "reveal") {
      triggerStageTransitionFx("anim-reveal-explode");
      const realProf = realNisse ? getPersonProfile(realNisse) : null;
      const nextPerson = ordered[studentIdx + 1];
      const hasPostEgg = String(slides[slideIdx + 1] || "").startsWith("egg_reveal:");
      const revealTokens = [];
      if (realProf) {
        revealTokens.push({
          id: `rev_sub_${st.name}`,
          recipient: st.name,
          icon: isCorrect ? "🏆" : "😱",
          title: isCorrect ? "Bullseye!" : "Plot Twist!",
          sub: isCorrect
            ? `Du gættede rigtigt på ${realProf.displayName}!`
            : `Din hemmelige nisse var ${realProf.displayName}!`,
          tone: isCorrect ? "gold" : "pink",
          kind: "reveal",
          dropDelayMs: 920
        });
        revealTokens.push({
          id: `rev_santa_${realNisse}_for_${st.name}`,
          recipient: realNisse,
          icon: isCorrect ? "🎅" : "🥷",
          title: isCorrect ? "Afsløret Nisse!" : "Mester-Forklædning!",
          sub: isCorrect
            ? `${prof.displayName} gennemskuede dig!`
            : `Du narrede ${prof.displayName} hele december!`,
          tone: isCorrect ? "gold" : "purple",
          kind: "reveal",
          dropDelayMs: 1360
        });
        if (finalGuess && finalGuess !== realNisse) {
          revealTokens.push({
            id: `rev_acc_${finalGuess}_from_${st.name}`,
            recipient: finalGuess,
            icon: "😅",
            title: "Frifundet!",
            sub: `${prof.displayName} gættede på dig — men det var ${realProf.displayName}!`,
            tone: "ice",
            kind: "reveal",
            dropDelayMs: 1080
          });
        }
      }
      emitShowState({
        phase: "reveal",
        subjectName: st.name,
        subjectDisplay: prof.displayName,
        guessedName: finalGuess,
        guessedDisplay: finalGuess ? getDisplayName(finalGuess) : "",
        realNisseName: realNisse,
        realNisseDisplay: realProf ? realProf.displayName : "",
        isCorrect,
        tokens: revealTokens
      });
      if (realProf) {
        updateKineticBackdrop(isCorrect ? "BULLSEYE!" : "PLOT TWIST!");
        const t1 = setTimeout(() => {
          if (!active) return;
          spawnBigScreenTokenDrop({
            icon: isCorrect ? "🏆" : "😱",
            title: isCorrect ? "Bullseye!" : "Plot Twist!",
            tone: isCorrect ? "gold" : "pink"
          });
        }, 280);
        const t2 = setTimeout(() => {
          if (!active) return;
          spawnBigScreenTokenDrop({
            icon: isCorrect ? "🎅" : "🥷",
            title: isCorrect ? "Afsløret Nisse!" : "Mester-Forklædning!",
            tone: isCorrect ? "gold" : "purple"
          });
        }, 720);
        wordTimers.push(t1, t2);
      } else {
        updateKineticBackdrop("AFSLØRING");
      }
      if (nextBtn) {
        nextBtn.textContent = hasPostEgg
          ? "Næste →"
          : nextPerson
          ? `Næste: ${nextPerson.displayName} →`
          : "🏆 Se Grand Finale →";
      }
      if (hintEl) {
        hintEl.innerHTML = hasPostEgg
          ? `Trin ${stepNum} af ${totalSteps} • Tryk <strong>Næste</strong>...`
          : nextPerson
          ? `Trin ${stepNum} af ${totalSteps} • Næste på scenen: <strong>${esc(nextPerson.displayName)}</strong>`
          : `Sidste elev afsløret! Tryk <strong>Næste</strong> for Klassens Wrapped Finale!`;
      }

      if (realProf) {
        if (isCorrect) {
          setOverlayTheme("theme-correct");
          playShowSfx("reveal_correct");
          fireShowConfetti("gold", 160);
          fireCanvasShockwave("rgba(110, 231, 183, 0.92)");
        } else {
          setOverlayTheme("theme-twist");
          playShowSfx("reveal_wrong");
          fireShowConfetti("twist", 105);
          fireCanvasShockwave("rgba(244, 114, 182, 0.92)");
        }
      } else {
        setOverlayTheme("theme-spotlight");
        playShowSfx("spotlight");
      }

      const wishGuess = (st.guessedChristmasWish || "").trim();
      const realWish = (realProf?.christmasWish || "").trim();

      stage.innerHTML = `
        <div class="wrapped-slide-card reveal-verdict-slide">
          ${
            realProf
              ? `<div class="wrapped-verdict-stamp ${isCorrect ? "correct" : "twist"}">
                   ${isCorrect ? "🏆 BULLSEYE! RIGTIGT GÆTTET!" : "😱 PLOT TWIST! IKKE HELT!"}
                 </div>`
              : `<div class="wrapped-kicker">⚠️ INGEN FORDELING INDLÆST FOR DENNE ELEV</div>`
          }

          <div class="wrapped-reveal-duo">
            <div class="reveal-duo-person side-recipient">
              <div class="duo-role-lbl">Nisseven</div>
              ${renderSnowmanSvg(prof.snowman, 126, { initials })}
              <div class="duo-name">${esc(prof.displayName)}</div>
            </div>

            <div class="reveal-duo-arrow">
              <span class="duo-heart">🎅</span>
              <span class="duo-sub">havde som nisse</span>
            </div>

            <div class="reveal-duo-person side-santa">
              <div class="duo-role-lbl gold">✨ DEN RIGTIGE NISSE!</div>
              ${
                realProf
                  ? `${renderSnowmanSvg(realProf.snowman, 174, { initials: getBaubleInitials(realProf.displayName) })}
                     <div class="duo-name big">${esc(realProf.displayName)}</div>`
                  : `<div style="font-size:3rem; padding:26px 0;">❓</div><div class="duo-name big">Ukendt</div>`
              }
            </div>
          </div>

          ${
            realProf && !isCorrect
              ? `<div class="wrapped-twist-caption">
                   ${
                     finalGuess
                       ? `${esc(prof.firstName)} gættede på <strong>${esc(getDisplayName(finalGuess))}</strong> — men det var <strong>${esc(realProf.displayName)}</strong> hele tiden! 😄`
                       : `Det var <strong>${esc(realProf.displayName)}</strong> der gemte sig som nisse hele december! 🎅`
                   }
                 </div>`
              : realProf && isCorrect
              ? `<div class="wrapped-twist-caption correct">
                   Skarpt detektivarbejde, ${esc(prof.firstName)}! Du gennemskuede <strong>${esc(realProf.displayName)}</strong> 100%! 🕵️‍♂️✨
                 </div>`
              : ""
          }

          ${
            realProf && (wishGuess || realWish)
              ? `<div class="wrapped-wish-compare">
                   <div class="wish-compare-col">
                     <div class="wc-lbl">🎄 ${esc(prof.firstName)} troede nissen ønskede sig:</div>
                     <div class="wc-val">${wishGuess ? `"${esc(wishGuess)}"` : "<em>Ikke gættet</em>"}</div>
                   </div>
                   <div class="wish-compare-col actual">
                     <div class="wc-lbl">✨ Hvad ${esc(realProf.firstName)} FAKTISK ønsker sig:</div>
                     <div class="wc-val">${realWish ? `"${esc(realWish)}"` : "<em>Ikke skrevet på profilen endnu</em>"}</div>
                   </div>
                 </div>`
              : ""
          }
        </div>
      `;
      return;
    }

    // SURPRISE INTERRUPTION SLIDE 2 (POPPER OP ÉN EFTER ÉN — INGEN GENTAGET "HOV..." FOR SAMME PERSON!)
    if (slideType.startsWith("egg_reveal:")) {
      triggerStageTransitionFx("anim-egg-surprise");
      const revEggs = revealEggsByName.get(st.name) || [];
      const eggIdx = Number(slideType.split(":")[1]) || 0;
      const egg = revEggs[eggIdx];
      if (!egg) return;
      const nextPerson = ordered[studentIdx + 1];
      const hasMoreRevEggs = eggIdx < revEggs.length - 1;
      const alreadyHadEggOnSamePerson = eggIdx > 0 || (spotlightEggsByName.get(st.name) || []).length > 0;
      renderSurpriseEasterEggSlide({
        egg,
        eggIdx,
        totalEggsInGroup: revEggs.length,
        skipTease: alreadyHadEggOnSamePerson,
        teaseHeader: "Hov... vent lige lidt — der var noget helt særligt!",
        nextLabel: hasMoreRevEggs
          ? "Næste Pris →"
          : nextPerson
          ? `Næste: ${nextPerson.displayName} →`
          : "🏆 Se Grand Finale →",
        stepNum,
        totalSteps,
        studentFirstName: prof.firstName,
        phaseName: "egg_reveal",
        subjectName: st.name,
        subjectDisplay: prof.displayName,
        realNisseName: realNisse,
        realNisseDisplay: realNisse ? getDisplayName(realNisse) : ""
      });
    }
  }

  function triggerDrumrollThenReveal() {
    const curStudent = ordered[studentIdx];
    const slides = getSlidesForStudent(curStudent);
    const revealIndex = slides.indexOf("reveal");
    const targetIdx = revealIndex >= 0 ? revealIndex : slideIdx + 1;

    if (isDrumrolling) {
      clearScheduledTimers();
      slideIdx = targetIdx;
      renderCurrentSlide();
      return;
    }
    isDrumrolling = true;
    overlay.classList.add("is-drumrolling");
    const fg = curStudent?.finalGuess || curStudent?.topGuess || "";
    emitShowState({
      phase: "drumroll",
      subjectName: curStudent?.name || "",
      subjectDisplay: curStudent ? getDisplayName(curStudent.name) : "",
      guessedName: fg,
      guessedDisplay: fg ? getDisplayName(fg) : ""
    });
    const btn = document.getElementById("wrappedDrumrollRevealBtn");
    if (btn) {
      btn.textContent = "🥁 TROMMEHVIRVEL... 🥁";
      btn.classList.add("rolling");
    }
    playRevealDrumroll(2200);
    drumrollTimer = setTimeout(() => {
      isDrumrolling = false;
      overlay.classList.remove("is-drumrolling");
      slideIdx = targetIdx;
      renderCurrentSlide();
    }, 2250);
  }

  function goNext() {
    if (!active) return;
    navDir = 1;
    if (typeof pendingEggRevealFn === "function") {
      pendingEggRevealFn();
      return;
    }
    if (studentIdx < 0) {
      studentIdx = 0;
      slideIdx = 0;
      renderCurrentSlide();
      return;
    }
    if (studentIdx >= ordered.length) {
      closeShow();
      return;
    }
    const slides = getSlidesForStudent(ordered[studentIdx]);
    if (slides[slideIdx] === "guess") {
      triggerDrumrollThenReveal();
      return;
    }
    if (slideIdx < slides.length - 1) {
      slideIdx++;
      renderCurrentSlide();
    } else {
      studentIdx++;
      slideIdx = 0;
      renderCurrentSlide();
    }
  }

  function goPrev() {
    if (!active) return;
    navDir = -1;
    clearScheduledTimers();
    if (studentIdx < 0) return;
    if (studentIdx >= ordered.length) {
      studentIdx = ordered.length - 1;
      slideIdx = getSlidesForStudent(ordered[studentIdx]).length - 1;
      renderCurrentSlide();
      return;
    }
    if (slideIdx > 0) {
      slideIdx--;
      renderCurrentSlide();
    } else if (studentIdx > 0) {
      studentIdx--;
      slideIdx = getSlidesForStudent(ordered[studentIdx]).length - 1;
      renderCurrentSlide();
    } else {
      studentIdx = -1;
      slideIdx = 0;
      renderCurrentSlide();
    }
  }

  function onKeyDown(e) {
    if (!active) return;
    if (e.target && (e.target.tagName === "SELECT" || e.target.tagName === "INPUT")) return;
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeShow();
    }
  }

  function onJumpChange() {
    const val = Number(jumpSelect.value);
    if (Number.isNaN(val)) return;
    studentIdx = val;
    slideIdx = 0;
    playSound("slide");
    renderCurrentSlide();
  }

  function onMusicToggle() {
    toggleChristmasMusic();
    updateAudioButtons();
  }

  function onNextTrack() {
    nextChristmasTrack();
    updateAudioButtons();
  }

  function onMuteToggle() {
    toggleSoundMute();
    updateAudioButtons();
  }

  function onTestRoleClick(e) {
    const reactBtn = e.target?.closest?.("[data-sim-react]");
    if (reactBtn) {
      const kind = reactBtn.getAttribute("data-sim-react") || "clap";
      playSound("pop");
      spawnBigScreenReaction({ kind, emoji: reactBtn.textContent.trim(), sender: "Test-Elev" });
      return;
    }
    const btn = e.target?.closest?.("[data-sim-role]");
    if (!btn) return;
    const role = btn.getAttribute("data-sim-role");
    if (!role) return;
    testSimRole = role;
    playSound("pop");
    renderTestPhoneSimulator();
  }

  let unsubLiveReactions = null;

  function closeShow() {
    if (!active) return;
    active = false;
    clearScheduledTimers();
    stopRevealShowAudio();
    if (rafId) cancelAnimationFrame(rafId);
    if (typeof unsubLiveReactions === "function") {
      try { unsubLiveReactions(); } catch (_) {}
      unsubLiveReactions = null;
    }

    if (typeof onStateBroadcast === "function") {
      try {
        onStateBroadcast({ active: false, isTest: Boolean(isTestMode), pulseTs: Date.now() });
      } catch (_) {}
    }

    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", resizeFxCanvas);
    prevBtn?.removeEventListener("click", goPrev);
    nextBtn?.removeEventListener("click", goNext);
    jumpSelect?.removeEventListener("change", onJumpChange);
    musicBtn?.removeEventListener("click", onMusicToggle);
    nextTrackBtn?.removeEventListener("click", onNextTrack);
    muteBtn?.removeEventListener("click", onMuteToggle);
    exitBtn?.removeEventListener("click", closeShow);
    testPhoneDock?.removeEventListener("click", onTestRoleClick);

    overlay.classList.remove("has-test-phone");
    if (testModePill) testModePill.classList.add("hidden");
    if (testPhoneDock) testPhoneDock.classList.add("hidden");
    overlay.classList.add("hidden");
    try {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch (_) {}
    if (onClose) onClose();
  }

  // Bind listeners & launch!
  populateJumpSelect();
  resizeFxCanvas();
  initAmbientSnow();
  updateAudioButtons();

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("resize", resizeFxCanvas);
  prevBtn?.addEventListener("click", goPrev);
  nextBtn?.addEventListener("click", goNext);
  jumpSelect?.addEventListener("change", onJumpChange);
  musicBtn?.addEventListener("click", onMusicToggle);
  nextTrackBtn?.addEventListener("click", onNextTrack);
  muteBtn?.addEventListener("click", onMuteToggle);
  exitBtn?.addEventListener("click", closeShow);
  testPhoneDock?.addEventListener("click", onTestRoleClick);

  overlay.classList.remove("hidden");
  if (typeof subscribeLiveReactions === "function") {
    try {
      unsubLiveReactions = subscribeLiveReactions((evt) => spawnBigScreenReaction(evt));
    } catch (_) {}
  }
  startRevealShowMusic();
  updateAudioButtons();
  playShowSfx("intro_gala");
  fireShowConfetti("rainbow", 95);
  fireCanvasShockwave("rgba(254, 240, 138, 0.85)");
  tickFx();
  renderCurrentSlide();

  // Gently request true browser fullscreen for projector / smartboard immersion (skip in test mode so it's easy to test)
  if (!isTestMode) {
    try {
      if (overlay.requestFullscreen) {
        overlay.requestFullscreen().catch(() => {});
      }
    } catch (_) {}
  }
}
