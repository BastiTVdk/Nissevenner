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
} from "./sound.js?v=34";
import { renderSnowmanSvg, getXpLevelInfo, getSantaMarketCatalogItems } from "./snowman.js?v=34";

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

function computeClassWrappedEasterEggs({
  students,
  recipientToSantaMap,
  activityEvents = [],
  classChatMessages = [],
  getPersonProfile,
  getDisplayName
}) {
  const santaCatalogById = new Map(getSantaMarketCatalogItems().map((it) => [it.id, it]));
  const statsByName = new Map();

  students.forEach((st) => {
    const prof = getPersonProfile(st.name);
    const sm = prof.snowman;
    const owned = Array.isArray(sm.unlockedItems) ? sm.unlockedItems : [];
    const relicsCount = owned.filter((id) => String(id).startsWith("relic_day")).length;
    const ownedSantaTreasures = owned.map((id) => santaCatalogById.get(id)).filter(Boolean);
    const regMs = prof.registeredAt ? Date.parse(prof.registeredAt) : NaN;

    const entry = {
      name: st.name,
      displayName: st.displayName,
      prof,
      xp: Number(sm.xp) || 0,
      points: Number(sm.points) || 0,
      wardrobeCount: owned.length,
      relicsCount,
      ownedSantaTreasures,
      quizStreak: Number(sm.quizStreak) || 0,
      notesCount: Object.keys(st.notes || {}).filter((k) => String(st.notes[k] || "").trim()).length,
      regMs: Number.isFinite(regMs) ? regMs : null,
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

    // Check profile lastLoginAt / lastSeenAt for late-night activity too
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

    // Check earliest correct guess timestamp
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

  // Tally Live Server Activity Log events per student
  (activityEvents || []).forEach((ev) => {
    const rec = statsByName.get(ev.actor);
    if (!rec) return;
    if (ev.cat === "game") rec.gameCount += 1;
    if (ev.cat === "shop") rec.shopCount += 1;
    const d = ev.ts ? new Date(ev.ts) : ev.iso ? new Date(ev.iso) : null;
    if (d && !Number.isNaN(d.getTime())) {
      const h = d.getHours();
      if (h >= 23 || h < 5) {
        rec.nightCount += 1;
        // Prefer deepest night hour (00:00..04:59) as funny sample clock
        if (!rec.nightSampleClock || (h >= 0 && h < 5)) {
          rec.nightSampleClock = formatClockHHMM(d);
        }
      } else if (h >= 5 && h < 7) {
        rec.morningCount += 1;
        if (!rec.morningSampleClock) rec.morningSampleClock = formatClockHHMM(d);
      }
    }
  });

  // Tally Klasse-Chat messages per student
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
  const pickMax = (fn, minVal = 1) => {
    let best = null;
    let bestVal = minVal - 0.0001;
    for (const s of allStats) {
      const v = fn(s);
      if (v > bestVal) {
        bestVal = v;
        best = s;
      }
    }
    return best;
  };
  const pickMinValid = (fn) => {
    let best = null;
    let bestVal = Infinity;
    for (const s of allStats) {
      const v = fn(s);
      if (v !== null && v !== undefined && Number.isFinite(v) && v < bestVal) {
        bestVal = v;
        best = s;
      }
    }
    return best;
  };

  const leaders = {
    topXp: pickMax((s) => s.xp, 50),
    topSne: pickMax((s) => s.points, 50),
    topNightOwl: pickMax((s) => s.nightCount, 1),
    topGamer: pickMax((s) => s.gameCount, 2),
    topChatter: pickMax((s) => s.chatCount, 3),
    topFashion: pickMax((s) => s.wardrobeCount, 18),
    topNotes: pickMax((s) => s.notesCount, 2),
    topQuizzer: pickMax((s) => s.quizStreak, 2),
    firstRegistered: pickMinValid((s) => s.regMs),
    lastRegistered: pickMax((s) => (s.regMs !== null ? s.regMs : -1), 1),
    earliestCorrect: pickMinValid((s) => s.correctGuessMs)
  };
  if (leaders.firstRegistered && leaders.lastRegistered && leaders.firstRegistered.name === leaders.lastRegistered.name) {
    leaders.lastRegistered = null;
  }

  // Build personalized spotlight & reveal Easter Eggs per student!
  const spotlightEggsByName = new Map();
  const revealEggsByName = new Map();

  students.forEach((st) => {
    const s = statsByName.get(st.name);
    const prof = s.prof;
    const sm = prof.snowman;
    const spot = [];

    // 1) Class #1 Crown Easter Eggs (high priority!)
    if (leaders.topXp?.name === st.name) {
      spot.push({ leadIn: "DU ER...", icon: "⭐", title: "KLASSENS XP-KONGE!", detail: `Flest XP i hele klassen (${s.xp.toLocaleString("da-DK")} XP)!`, tone: "gold" });
    }
    if (leaders.topSne?.name === st.name) {
      spot.push({ leadIn: "DU ER...", icon: "💸", title: "KLASSENS SNE-MILLIARDÆR!", detail: `Rigest i klassen med ${s.points.toLocaleString("da-DK")} Sne på kontoen!`, tone: "gold" });
    }
    if (leaders.topNightOwl?.name === st.name) {
      spot.push({
        leadIn: "DU ER...",
        icon: "🦉",
        title: "KLASSENS NATUGLE!",
        detail: `Spottet aktiv kl. ${s.nightSampleClock || "01:30"} om natten (${s.nightCount}×) — sover du overhovedet i december?!`,
        tone: "purple"
      });
    } else if (s.nightCount >= 1) {
      spot.push({
        leadIn: "DU ER...",
        icon: "🌙",
        title: "EN ÆGTE NATTE-NISSE!",
        detail: `Loggede ind / spillede midt om natten kl. ${s.nightSampleClock || "00:30"}!`,
        tone: "purple"
      });
    }
    if (leaders.topGamer?.name === st.name) {
      spot.push({ leadIn: "DU ER...", icon: "🎮", title: "ARKADE-LEGENDEN!", detail: `Flest spillede runder i Nisse-Arkaden (${s.gameCount} spil)!`, tone: "ice" });
    }
    if (leaders.topChatter?.name === st.name) {
      spot.push({ leadIn: "DU ER...", icon: "💬", title: "KLASSENS SNAKKEØRE!", detail: `Sendte hele ${s.chatCount} beskeder i Klasse-Chatten!`, tone: "ice" });
    }
    if (leaders.topFashion?.name === st.name) {
      spot.push({ leadIn: "DU ER...", icon: "🛍️", title: "KLASSENS MODE-IKON!", detail: `Største garderobe i klassen (${s.wardrobeCount} ting)!`, tone: "pink" });
    }
    if (leaders.firstRegistered?.name === st.name) {
      spot.push({ leadIn: "DU ER...", icon: "⚡", title: "FØRST I NISSEHUSET!", detail: `Den allerførste i hele klassen der oprettede sin profil!`, tone: "gold" });
    }
    if (leaders.lastRegistered?.name === st.name) {
      spot.push({ leadIn: "DU ER...", icon: "🐢", title: "BEDRE SENT END ALDRIG!", detail: `Sidste elev i klassen til at oprette sin profil — stilfuld entré!`, tone: "ice" });
    }
    if (leaders.topNotes?.name === st.name) {
      spot.push({ leadIn: "DU ER...", icon: "🕵️‍♂️", title: "KLASSENS SHERLOCK HOLMES!", detail: `Flest detektiv-noter i klassen (${s.notesCount} noter)!`, tone: "gold" });
    }

    // 2) Hilarious Character & Item Easter Eggs!
    if (/^emil\b/i.test(st.name.trim())) {
      spot.push({ leadIn: "DU ER...", icon: "💥", title: "OFFICIEL EMIL KABOM!", detail: `Eneste elev i portalens historie med permanent tvangs-efternavn!`, tone: "pink" });
    }
    if (sm.avatarType === "god") {
      spot.push({ leadIn: "DU ER...", icon: "⚡", title: "I REN GUD-TILSTAND!", detail: `Gik gennem hele december som den eksklusive GUD-figur!`, tone: "gold" });
    }
    if (Array.isArray(sm.unlockedFigures) && sm.unlockedFigures.includes("santa")) {
      spot.push({ leadIn: "DU ER...", icon: "🎅", title: "JULEMANDENS UDVALGTE!", detail: `Fik tildelt selveste Julemand-figuren af Nissechefen!`, tone: "gold" });
    }
    if (s.ownedSantaTreasures.length > 0) {
      const fav = s.ownedSantaTreasures[0];
      spot.push({ leadIn: "HOV — DER VAR VIST NOGET I DIN LOMME...", icon: fav.emoji || "🎅", title: fav.name.toUpperCase(), detail: `Skattejæger i Julemandens Bod — du ejer faktisk "${fav.name}"!`, tone: "pink" });
    }
    if (s.morningCount >= 1 && s.nightCount === 0) {
      spot.push({ leadIn: "DU ER...", icon: "🌅", title: "MORGENFRISK NISSE!", detail: `Allerede vågen og aktiv kl. ${s.morningSampleClock}!`, tone: "ice" });
    }
    if (s.chatCount === 0 && (s.xp > 0 || prof.onboardingCompleted)) {
      spot.push({ leadIn: "DU ER...", icon: "🤫", title: "DEN TAVSE SKYGGE!", detail: `0 beskeder i Klasse-Chatten — ren undercover ninja-stil!`, tone: "purple" });
    }
    if (s.relicsCount >= 5) {
      spot.push({ leadIn: "DU ER...", icon: "✨", title: "RELIKVIE-SAMLEREN!", detail: `Samlede hele ${s.relicsCount} magiske julekalender-relikvier!`, tone: "ice" });
    }
    if (s.quizStreak >= 3) {
      spot.push({ leadIn: "DU ER...", icon: "🧠", title: "JULE-QUIZ GENIET!", detail: `${s.quizStreak} dages stime i Dagens Jule-Quiz!`, tone: "gold" });
    }

    spotlightEggsByName.set(st.name, spot.slice(0, 3));

    // 3) Post-Reveal Secret Easter Eggs (shown ONLY on dedicated bonus slide AFTER unmasking!)
    const rev = [];
    const realNisse = recipientToSantaMap[st.name] || "";
    const finalGuess = st.finalGuess || st.topGuess || "";
    if (realNisse) {
      const realDisp = getDisplayName(realNisse);
      // Early / 1. December Prophet!
      if (finalGuess === realNisse && s.correctGuessIso) {
        const d = new Date(s.correctGuessIso);
        const dayNum = d.getDate();
        const isDec = d.getMonth() === 11;
        if (isDec && dayNum <= 5) {
          rev.push({
            leadIn: "DU ER...",
            icon: "🔮",
            title: dayNum === 1 ? "1. DECEMBER-PROFETEN!" : `SYNSK FRA ${dayNum}. DECEMBER!`,
            detail: `Allerede d. ${formatDayMonthDK(s.correctGuessIso)} havde du luret at det var ${realDisp}!`,
            tone: "gold"
          });
        } else if (leaders.earliestCorrect?.name === st.name) {
          rev.push({
            leadIn: "DU ER...",
            icon: "🔮",
            title: "KLASSENS HURTIGSTE GÆTTER!",
            detail: `Du låste dit rigtige gæt på ${realDisp} hurtigere end nogen anden (${formatDayMonthDK(s.correctGuessIso)})!`,
            tone: "gold"
          });
        }
      }

      // Last-second clutch OR painful last-second switch!
      if (st.previousTopGuess && st.finalSubmitted) {
        if (st.previousTopGuess !== realNisse && finalGuess === realNisse) {
          rev.push({
            leadIn: "HOV — DER VAR VIST NOGET VILDT!",
            icon: "⚡",
            title: "CLUTCH I SIDSTE SEKUND!",
            detail: `Du skiftede gæt fra ${getDisplayName(st.previousTopGuess)} til ${realDisp} i sidste øjeblik — og RAMTE PLET!`,
            tone: "gold"
          });
        } else if (st.previousTopGuess === realNisse && finalGuess !== realNisse) {
          rev.push({
            leadIn: "HOV — VENT LIGE LIDT...",
            icon: "💔",
            title: "ÅH NEJ — DU SKIFTEDE VÆK!",
            detail: `Du HAVDE faktisk gættet på ${realDisp} før, men skiftede mening til sidst!`,
            tone: "pink"
          });
        }
      }

      // Excluded their REAL Secret Santa!
      if (Array.isArray(st.excluded) && st.excluded.includes(realNisse)) {
        rev.push({
          leadIn: "HOV — DER VAR VIST NOGET PINLIGT...",
          icon: "❄️",
          title: "DU UDELUKKEDE DIN RIGTIGE NISSE!",
          detail: `Du havde faktisk sat ${realDisp} som UDELUKKET på din detektiv-tavle! 😱`,
          tone: "purple"
        });
      }

      // Hilarious secret detective note written ABOUT their real Secret Santa!
      const noteAboutReal = st.notes && st.notes[realNisse] ? String(st.notes[realNisse]).trim() : "";
      if (noteAboutReal) {
        rev.push({
          leadIn: `HOV — HUSKER DU HVAD DU SKREV OM ${realDisp.toUpperCase()}?`,
          icon: "📝",
          title: `"${noteAboutReal.slice(0, 110)}"`,
          detail: `Direkte fra din egen hemmelige detektiv-bog om din rigtige nisse! 😄`,
          tone: "ice"
        });
      }
    }

    revealEggsByName.set(st.name, rev.slice(0, 2));
  });

  // Grand Finale Class Awards Wall!
  const classAwards = [];
  if (leaders.topXp) classAwards.push({ icon: "⭐", title: "XP-Kongen / Dronningen", winner: leaders.topXp.displayName, sub: `${leaders.topXp.xp.toLocaleString("da-DK")} XP` });
  if (leaders.topSne) classAwards.push({ icon: "💸", title: "Sne-Milliardæren", winner: leaders.topSne.displayName, sub: `${leaders.topSne.points.toLocaleString("da-DK")} Sne` });
  if (leaders.topNightOwl) classAwards.push({ icon: "🦉", title: "Klassens Natugle", winner: leaders.topNightOwl.displayName, sub: `Aktiv kl. ${leaders.topNightOwl.nightSampleClock || "01:30"} (${leaders.topNightOwl.nightCount}×)` });
  if (leaders.topGamer) classAwards.push({ icon: "🎮", title: "Arkade-Legenden", winner: leaders.topGamer.displayName, sub: `${leaders.topGamer.gameCount} spil spillet` });
  if (leaders.topChatter) classAwards.push({ icon: "💬", title: "Klassens Snakkeøre", winner: leaders.topChatter.displayName, sub: `${leaders.topChatter.chatCount} chatbeskeder` });
  if (leaders.topFashion) classAwards.push({ icon: "🛍️", title: "Mode-Ikonet", winner: leaders.topFashion.displayName, sub: `${leaders.topFashion.wardrobeCount} ting i garderoben` });
  if (leaders.earliestCorrect) classAwards.push({ icon: "🔮", title: "Synsk fra Starten", winner: leaders.earliestCorrect.displayName, sub: `Gættede rigtigt d. ${formatDayMonthDK(leaders.earliestCorrect.correctGuessIso)}` });
  if (leaders.firstRegistered) classAwards.push({ icon: "⚡", title: "Først i Nissehuset", winner: leaders.firstRegistered.displayName, sub: `Først til at oprette profil` });
  if (leaders.topNotes) classAwards.push({ icon: "🕵️‍♂️", title: "Sherlock Holmes", winner: leaders.topNotes.displayName, sub: `${leaders.topNotes.notesCount} detektiv-noter` });
  if (leaders.topQuizzer) classAwards.push({ icon: "🧠", title: "Quiz-Mesteren", winner: leaders.topQuizzer.displayName, sub: `${leaders.topQuizzer.quizStreak} dages quiz-stime` });

  return { spotlightEggsByName, revealEggsByName, classAwards };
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

export function launchWrappedRevealShow({
  students,
  recipientToSantaMap,
  activityEvents = [],
  classChatMessages = [],
  getPersonProfile,
  getDisplayName,
  getBaubleInitials,
  orderMode = "chain",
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

  // Slide state:
  // studentIdx = -1 => Intro Gala
  // studentIdx = 0..ordered.length-1 => slideIdx = 0..5
  // studentIdx = ordered.length => Grand Finale Wrapped Summary!
  let studentIdx = -1;
  let slideIdx = 0;
  let isDrumrolling = false;
  let drumrollTimer = null;
  let wordTimers = [];
  let active = true;

  // ============================================================================
  // CANVAS PARTICLE & CONFETTI CANNON ENGINE
  // ============================================================================
  const ctx = fxCanvas ? fxCanvas.getContext("2d") : null;
  let particles = [];
  let snowDots = [];
  let rafId = null;

  function resizeFxCanvas() {
    if (!fxCanvas) return;
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
  }

  function initAmbientSnow() {
    snowDots = Array.from({ length: 58 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.2 + Math.random() * 2.8,
      vy: 0.35 + Math.random() * 0.9,
      vx: (Math.random() - 0.5) * 0.45,
      a: 0.16 + Math.random() * 0.42
    }));
  }

  function fireShowConfetti(palette = "gold", count = 135) {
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
      const startX = i < count * 0.35 ? w * 0.5 : fromLeft ? w * 0.12 : w * 0.88;
      const startY = i < count * 0.35 ? h * 0.42 : h * 0.78;
      const angle =
        i < count * 0.35
          ? Math.random() * Math.PI * 2
          : fromLeft
          ? -Math.PI * 0.25 - Math.random() * 0.65
          : -Math.PI * 0.75 + Math.random() * 0.65;
      const speed = 5 + Math.random() * 11;
      particles.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (i < count * 0.35 ? 3 : 5),
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.24,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.0065 + Math.random() * 0.006
      });
    }
  }

  function tickFx() {
    if (!active) return;
    if (ctx && fxCanvas) {
      const w = fxCanvas.width;
      const h = fxCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // Ambient drifting snow/bokeh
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

      // Confetti burst pieces
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.vx *= 0.99;
        p.rot += p.vrot;
        p.life -= p.decay;
        if (p.life <= 0 || p.y > h + 30) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.65);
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
    if ((spotlightEggsByName.get(st.name) || []).length > 0) {
      list.push("egg_spotlight");
    }
    list.push("gifts", "words", "wish", "guess", "reveal");
    if ((revealEggsByName.get(st.name) || []).length > 0) {
      list.push("egg_reveal");
    }
    return list;
  }

  function renderSurpriseEasterEggSlide({ eggs, teaseHeader, nextLabel, stepNum, totalSteps, studentFirstName }) {
    const mainEgg = eggs[0];
    const extraEggs = eggs.slice(1);
    let revealedNow = false;

    setOverlayTheme("theme-egg-tease");
    playShowSfx("suspense_hit");
    if (nextBtn) nextBtn.textContent = "Afslør nu →";
    if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • 🥚 Hemmeligt Easter Egg opdaget hos <strong>${esc(studentFirstName)}</strong>!`;

    const showRevealedState = () => {
      if (revealedNow || !active) return;
      revealedNow = true;
      setOverlayTheme("theme-egg-reveal");
      playShowSfx("easter_egg");
      fireShowConfetti("gold", 95);
      if (nextBtn) nextBtn.textContent = nextLabel;

      stage.innerHTML = `
        <div class="wrapped-slide-card egg-surprise-revealed">
          <div class="wrapped-kicker">🥚 HEMMELIGT EASTER EGG OPDAGET!</div>
          <div class="egg-lead-in">${esc(mainEgg.leadIn || "DU ER...")}</div>
          <div class="egg-hero-card tone-${mainEgg.tone || "gold"}">
            <div class="egg-hero-icon">${mainEgg.icon}</div>
            <div class="egg-hero-title">${esc(mainEgg.title)}</div>
            <div class="egg-hero-detail">${esc(mainEgg.detail)}</div>
          </div>
          ${
            extraEggs.length
              ? `<div class="wrapped-easter-eggs-row" style="margin-top: 16px;">
                   ${extraEggs
                     .map(
                       (eg, idx) => `
                       <div class="wrapped-egg-pill tone-${eg.tone || "gold"}" style="--pop-delay: ${260 + idx * 140}ms;">
                         <span class="egg-ico">${eg.icon}</span>
                         <div class="egg-copy">
                           <strong>${esc(eg.leadIn || "OGSÅ")} ${esc(eg.title)}</strong>
                           <span>${esc(eg.detail)}</span>
                         </div>
                       </div>
                     `
                     )
                     .join("")}
                 </div>`
              : ""
          }
        </div>
      `;
    };

    stage.innerHTML = `
      <div class="wrapped-slide-card egg-tease-slide">
        <div class="wrapped-kicker">⚡ AFBRYDELSE I SHOWET!</div>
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
      setOverlayTheme("theme-intro");
      renderProgressSegments(1, 0);
      if (counterEl) counterEl.textContent = "Introduktion";
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.textContent = "Start Showet →";
      if (hintEl) hintEl.innerHTML = `Tryk <strong>Mellemrum</strong> eller klik <strong>Start Showet</strong> for at skyde festen i gang!`;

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
      setOverlayTheme("theme-finale");
      renderProgressSegments(1, 0);
      if (counterEl) counterEl.textContent = "🏆 Grand Finale";
      if (prevBtn) prevBtn.disabled = false;
      if (nextBtn) nextBtn.textContent = "🎉 Afslut Show";
      if (hintEl) hintEl.innerHTML = `Glædelig jul til hele klassen! 🎄`;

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
      setOverlayTheme("theme-spotlight");
      playShowSfx("spotlight");
      const hasSpotEgg = slides[slideIdx + 1] === "egg_spotlight";
      if (nextBtn) nextBtn.textContent = hasSpotEgg ? "Næste →" : "Se gaverne →";
      if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • <strong>${esc(prof.displayName)}</strong> er i rampelyset!`;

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

    // SURPRISE INTERRUPTION SLIDE 1: 👀 "HOV... DER VAR VIST NOGET!" -> "DU ER..."
    if (slideType === "egg_spotlight") {
      const spotEggs = spotlightEggsByName.get(st.name) || [];
      renderSurpriseEasterEggSlide({
        eggs: spotEggs,
        teaseHeader: "Hov... der var vist noget!",
        nextLabel: "Se gaverne →",
        stepNum,
        totalSteps,
        studentFirstName: prof.firstName
      });
      return;
    }

    // SLIDE: 🎁 HVAD HAR DU FÅET AF DIN NISSE?
    if (slideType === "gifts") {
      setOverlayTheme("theme-gifts");
      playShowSfx("whoosh");
      if (nextBtn) nextBtn.textContent = "Ord om nissen →";
      if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • Gaver & drillerier fra den hemmelige nisse`;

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
      setOverlayTheme("theme-words");
      playShowSfx("whoosh");
      if (nextBtn) nextBtn.textContent = "Juleønske-gæt →";
      if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • Sådan beskriver ${esc(prof.firstName)} sin hemmelige nisse`;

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
      setOverlayTheme("theme-wish");
      playShowSfx("whoosh");
      if (nextBtn) nextBtn.textContent = "Se endeligt gæt →";
      if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • Rammer ${esc(prof.firstName)} plet på nissens juleønske?`;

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
      setOverlayTheme("theme-guess");
      playShowSfx("suspense_hit");
      if (nextBtn) nextBtn.textContent = "🥁 AFSLØR NISSEN!";
      if (hintEl) hintEl.innerHTML = `Trin ${stepNum} af ${totalSteps} • Tryk <strong>Mellemrum</strong> eller klik <strong>AFSLØR NISSEN</strong> for trommehvirvel!`;

      const guessedProf = finalGuess ? getPersonProfile(finalGuess) : null;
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
      const realProf = realNisse ? getPersonProfile(realNisse) : null;
      const nextPerson = ordered[studentIdx + 1];
      const hasPostEgg = slides[slideIdx + 1] === "egg_reveal";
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
        } else {
          setOverlayTheme("theme-twist");
          playShowSfx("reveal_wrong");
          fireShowConfetti("twist", 105);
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

    // SURPRISE INTERRUPTION SLIDE 2: 🤫 "HOV... VENT LIGE LIDT!" (POST-REVEAL EASTER EGG!)
    if (slideType === "egg_reveal") {
      const revEggs = revealEggsByName.get(st.name) || [];
      const nextPerson = ordered[studentIdx + 1];
      renderSurpriseEasterEggSlide({
        eggs: revEggs,
        teaseHeader: "Hov... vent lige lidt — der var én ting mere!",
        nextLabel: nextPerson ? `Næste: ${nextPerson.displayName} →` : "🏆 Se Grand Finale →",
        stepNum,
        totalSteps,
        studentFirstName: prof.firstName
      });
    }
  }

  function triggerDrumrollThenReveal() {
    const slides = getSlidesForStudent(ordered[studentIdx]);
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

  function closeShow() {
    if (!active) return;
    active = false;
    clearScheduledTimers();
    stopRevealShowAudio();
    if (rafId) cancelAnimationFrame(rafId);

    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", resizeFxCanvas);
    prevBtn?.removeEventListener("click", goPrev);
    nextBtn?.removeEventListener("click", goNext);
    jumpSelect?.removeEventListener("change", onJumpChange);
    musicBtn?.removeEventListener("click", onMusicToggle);
    nextTrackBtn?.removeEventListener("click", onNextTrack);
    muteBtn?.removeEventListener("click", onMuteToggle);
    exitBtn?.removeEventListener("click", closeShow);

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

  overlay.classList.remove("hidden");
  startRevealShowMusic();
  updateAudioButtons();
  playShowSfx("intro_gala");
  fireShowConfetti("rainbow", 95);
  tickFx();
  renderCurrentSlide();

  // Gently request true browser fullscreen for projector / smartboard immersion
  try {
    if (overlay.requestFullscreen) {
      overlay.requestFullscreen().catch(() => {});
    }
  } catch (_) {}
}
