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
} from "./sound.js?v=32";
import { renderSnowmanSvg, getXpLevelInfo } from "./snowman.js?v=32";

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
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

    // 3) PER-STUDENT 6-SLIDE WRAPPED STORY
    const st = ordered[studentIdx];
    const prof = getPersonProfile(st.name);
    const initials = getBaubleInitials(prof.displayName);
    const lvl = getXpLevelInfo(prof.snowman.xp);
    const realNisse = recipientToSantaMap[st.name] || "";
    const finalGuess = st.finalGuess || st.topGuess || "";
    const isCorrect = Boolean(realNisse && finalGuess && finalGuess === realNisse);

    renderProgressSegments(6, slideIdx);
    if (counterEl) counterEl.textContent = `Elev ${studentIdx + 1} af ${ordered.length} • ${prof.displayName}`;
    if (prevBtn) prevBtn.disabled = false;

    // SLIDE 0: SPOTLIGHT — NÆSTE PERSON PÅ SCENEN!
    if (slideIdx === 0) {
      setOverlayTheme("theme-spotlight");
      playShowSfx("spotlight");
      if (nextBtn) nextBtn.textContent = "Se gaverne →";
      if (hintEl) hintEl.innerHTML = `Trin 1 af 6 • <strong>${esc(prof.displayName)}</strong> er i rampelyset!`;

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
            <span>⭐ Level ${lvl.level}</span>
          </div>
          <p class="wrapped-lead-line">
            Lad os se hvad <strong>${esc(prof.firstName)}</strong> har fået af sin hemmelige nisse i december...
          </p>
        </div>
      `;
      return;
    }

    // SLIDE 1: 🎁 HVAD HAR DU FÅET AF DIN NISSE?
    if (slideIdx === 1) {
      setOverlayTheme("theme-gifts");
      playShowSfx("whoosh");
      if (nextBtn) nextBtn.textContent = "Ord om nissen →";
      if (hintEl) hintEl.innerHTML = `Trin 2 af 6 • Gaver & drillerier fra den hemmelige nisse`;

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

    // SLIDE 2: ✨ ORD DER BESKRIVER NISSEN + DETEKTIV-NOTER
    if (slideIdx === 2) {
      setOverlayTheme("theme-words");
      playShowSfx("whoosh");
      if (nextBtn) nextBtn.textContent = "Juleønske-gæt →";
      if (hintEl) hintEl.innerHTML = `Trin 3 af 6 • Sådan beskriver ${esc(prof.firstName)} sin hemmelige nisse`;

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

    // SLIDE 3: 🎄 HVAD TROR DU DIN NISSE ØNSKER SIG TIL JUL?
    if (slideIdx === 3) {
      setOverlayTheme("theme-wish");
      playShowSfx("whoosh");
      if (nextBtn) nextBtn.textContent = "Se endeligt gæt →";
      if (hintEl) hintEl.innerHTML = `Trin 4 af 6 • Rammer ${esc(prof.firstName)} plet på nissens juleønske?`;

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

    // SLIDE 4: 🎯 MIT ENDELIGE GÆT ER... (+ LIVE TROMMEHVIRVEL!)
    if (slideIdx === 4) {
      setOverlayTheme("theme-guess");
      playShowSfx("suspense_hit");
      if (nextBtn) nextBtn.textContent = "🥁 AFSLØR NISSEN!";
      if (hintEl) hintEl.innerHTML = `Trin 5 af 6 • Tryk <strong>Mellemrum</strong> eller klik <strong>AFSLØR NISSEN</strong> for trommehvirvel!`;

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

    // SLIDE 5: 🎉 DEN STORE AFSLØRING! (RIGTIGT GÆTTET ELLER PLOT TWIST?!)
    if (slideIdx === 5) {
      const realProf = realNisse ? getPersonProfile(realNisse) : null;
      const nextPerson = ordered[studentIdx + 1];
      if (nextBtn) {
        nextBtn.textContent = nextPerson ? `Næste: ${nextPerson.displayName} →` : "🏆 Se Grand Finale →";
      }
      if (hintEl) {
        hintEl.innerHTML = nextPerson
          ? `Trin 6 af 6 • Næste på scenen: <strong>${esc(nextPerson.displayName)}</strong>`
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
              ${renderSnowmanSvg(prof.snowman, 128, { initials })}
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
                  ? `${renderSnowmanSvg(realProf.snowman, 178, { initials: getBaubleInitials(realProf.displayName) })}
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
    }
  }

  function triggerDrumrollThenReveal() {
    if (isDrumrolling) {
      // Clicking again skips straight to the reveal!
      clearScheduledTimers();
      slideIdx = 5;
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
      slideIdx = 5;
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
    if (slideIdx === 4) {
      triggerDrumrollThenReveal();
      return;
    }
    if (slideIdx < 5) {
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
      slideIdx = 5;
      renderCurrentSlide();
      return;
    }
    if (slideIdx > 0) {
      slideIdx--;
      renderCurrentSlide();
    } else if (studentIdx > 0) {
      studentIdx--;
      slideIdx = 5;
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
