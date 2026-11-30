// ============================================================================
// 🎮 NISSE-ARKADEN & MULTIPLAYER UDFORDRINGER
// ============================================================================

const LOCAL_CHALLENGES_KEY = "nisse_local_challenges_v2";
const LOCAL_LEADERBOARD_KEY = "nisse_local_leaderboard_v2";

const GAME_META = {
  snowball: {
    id: "snowball",
    title: "🎯 Snebold-Skydetelt",
    unit: "point",
    higherIsBetter: true,
    formatScore: (s) => `${s} point`
  },
  reflex: {
    id: "reflex",
    title: "⚡ Nisse-Refleks",
    unit: "ms",
    higherIsBetter: false, // Lower reaction time in ms is better!
    formatScore: (s) => `${s} ms`
  },
  catcher: {
    id: "catcher",
    title: "🎁 Gave-Griberen",
    unit: "point",
    higherIsBetter: true,
    formatScore: (s) => `${s} point`
  }
};

let arcadeCtx = {
  getDb: () => null,
  getFirestoreApi: () => null,
  isFirebase: () => false,
  getCurrentUser: () => null,
  getClassRoster: () => [],
  triggerConfetti: () => {}
};

let activeCleanup = null;

export function initArcadeSystem(contextCallbacks) {
  arcadeCtx = { ...arcadeCtx, ...contextCallbacks };

  // Attach UI listeners
  document.getElementById("startChallengeBtn").addEventListener("click", handleCreateChallengeClick);
  document.getElementById("refreshChallengesBtn").addEventListener("click", () => refreshArcadeData());
  document.getElementById("closeMinigameModalBtn").addEventListener("click", closeMinigameModal);

  document.querySelectorAll("[data-play-solo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const gameId = btn.getAttribute("data-play-solo");
      launchMinigame({
        gameId,
        mode: "solo"
      });
    });
  });

  document.getElementById("challengesList").addEventListener("click", handleChallengeListClick);

  seedDemoChallengesIfEmpty();
}

function seedDemoChallengesIfEmpty() {
  if (arcadeCtx.isFirebase()) return;
  if (!localStorage.getItem(LOCAL_CHALLENGES_KEY)) {
    const sampleChallenges = [
      {
        id: "demo_ch_1",
        gameId: "snowball",
        challenger: "Freja",
        opponent: "Anders",
        challengerScore: 22,
        opponentScore: null,
        status: "pending",
        winner: null,
        createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString()
      },
      {
        id: "demo_ch_2",
        gameId: "reflex",
        challenger: "Mikkel",
        opponent: "Anders",
        challengerScore: 268,
        opponentScore: null,
        status: "pending",
        winner: null,
        createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString()
      },
      {
        id: "demo_ch_3",
        gameId: "catcher",
        challenger: "Sofie",
        opponent: "Emil",
        challengerScore: 31,
        opponentScore: 27,
        status: "completed",
        winner: "Sofie",
        createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString()
      }
    ];
    localStorage.setItem(LOCAL_CHALLENGES_KEY, JSON.stringify(sampleChallenges));
  }

  if (!localStorage.getItem(LOCAL_LEADERBOARD_KEY)) {
    const sampleBoard = {
      Freja: { name: "Freja", wins: 3, bestSnowball: 26, bestReflex: 234, bestCatcher: 34 },
      Sofie: { name: "Sofie", wins: 2, bestSnowball: 21, bestReflex: 251, bestCatcher: 31 },
      Mikkel: { name: "Mikkel", wins: 1, bestSnowball: 19, bestReflex: 245, bestCatcher: 25 },
      Anders: { name: "Anders", wins: 1, bestSnowball: 20, bestReflex: 260, bestCatcher: 28 }
    };
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(sampleBoard));
  }
}

export async function refreshArcadeData() {
  const user = arcadeCtx.getCurrentUser();
  if (!user) return;

  populateOpponentDropdown();
  const [challenges, leaderboard] = await Promise.all([
    fetchAllChallenges(),
    fetchLeaderboard()
  ]);

  renderChallengesList(challenges, user.name);
  renderLeaderboard(leaderboard);
}

export function openChallengeForPerson(opponentName) {
  const select = document.getElementById("challengeOpponentSelect");
  if (select) {
    select.value = opponentName;
  }
}

function populateOpponentDropdown() {
  const user = arcadeCtx.getCurrentUser();
  const roster = arcadeCtx.getClassRoster();
  const select = document.getElementById("challengeOpponentSelect");
  if (!select || !user) return;

  const currentVal = select.value;
  const others = roster.filter((n) => n !== user.name);

  select.innerHTML =
    `<option value="">-- Vælg klassekammerat (${others.length}) --</option>` +
    others.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("");

  if (others.includes(currentVal)) {
    select.value = currentVal;
  }
}

// ============================================================================
// CHALLENGES DATA STORAGE (Firestore + Local Fallback)
// ============================================================================
async function fetchAllChallenges() {
  if (arcadeCtx.isFirebase()) {
    try {
      const db = arcadeCtx.getDb();
      const { collection, getDocs } = arcadeCtx.getFirestoreApi();
      const snap = await getDocs(collection(db, "nisse_challenges"));
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      return list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    } catch (e) {
      console.error("Fejl ved hentning af udfordringer:", e);
      return [];
    }
  } else {
    const raw = localStorage.getItem(LOCAL_CHALLENGES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }
}

async function saveNewChallengeRecord(challenge) {
  if (arcadeCtx.isFirebase()) {
    const db = arcadeCtx.getDb();
    const { doc, setDoc } = arcadeCtx.getFirestoreApi();
    await setDoc(doc(db, "nisse_challenges", challenge.id), challenge);
  } else {
    const list = await fetchAllChallenges();
    list.unshift(challenge);
    localStorage.setItem(LOCAL_CHALLENGES_KEY, JSON.stringify(list.slice(0, 60)));
  }
}

async function completeChallengeRecord(challenge, opponentScore) {
  const meta = GAME_META[challenge.gameId];
  let winner = "Uafgjort";
  if (meta.higherIsBetter) {
    if (opponentScore > challenge.challengerScore) winner = challenge.opponent;
    else if (challenge.challengerScore > opponentScore) winner = challenge.challenger;
  } else {
    if (opponentScore < challenge.challengerScore) winner = challenge.opponent;
    else if (challenge.challengerScore < opponentScore) winner = challenge.challenger;
  }

  const updated = {
    ...challenge,
    opponentScore,
    status: "completed",
    winner,
    completedAt: new Date().toISOString()
  };

  if (arcadeCtx.isFirebase()) {
    const db = arcadeCtx.getDb();
    const { doc, setDoc } = arcadeCtx.getFirestoreApi();
    await setDoc(doc(db, "nisse_challenges", challenge.id), updated, { merge: true });
  } else {
    const list = await fetchAllChallenges();
    const idx = list.findIndex((c) => c.id === challenge.id);
    if (idx !== -1) list[idx] = updated;
    localStorage.setItem(LOCAL_CHALLENGES_KEY, JSON.stringify(list));
  }

  if (winner !== "Uafgjort") {
    await recordLeaderboardScore(winner, challenge.gameId, null, true);
  }
  return updated;
}

async function fetchLeaderboard() {
  if (arcadeCtx.isFirebase()) {
    try {
      const db = arcadeCtx.getDb();
      const { collection, getDocs } = arcadeCtx.getFirestoreApi();
      const snap = await getDocs(collection(db, "nisse_leaderboard"));
      const list = [];
      snap.forEach((d) => list.push(d.data()));
      return list;
    } catch (e) {
      console.error("Kunne ikke hente leaderboard:", e);
      return [];
    }
  } else {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return Object.values(map);
  }
}

async function recordLeaderboardScore(playerName, gameId, score, addWin = false) {
  if (!playerName) return;

  if (arcadeCtx.isFirebase()) {
    try {
      const db = arcadeCtx.getDb();
      const { doc, getDoc, setDoc } = arcadeCtx.getFirestoreApi();
      const ref = doc(db, "nisse_leaderboard", playerName);
      const snap = await getDoc(ref);
      const existing = snap.exists()
        ? snap.data()
        : { name: playerName, wins: 0, bestSnowball: 0, bestReflex: null, bestCatcher: 0 };

      const next = applyScoreToEntry(existing, gameId, score, addWin);
      await setDoc(ref, next, { merge: true });
    } catch (e) {
      console.error("Fejl ved opdatering af leaderboard:", e);
    }
  } else {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const existing = map[playerName] || {
      name: playerName,
      wins: 0,
      bestSnowball: 0,
      bestReflex: null,
      bestCatcher: 0
    };
    map[playerName] = applyScoreToEntry(existing, gameId, score, addWin);
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(map));
  }
}

function applyScoreToEntry(entry, gameId, score, addWin) {
  const next = { ...entry };
  if (addWin) {
    next.wins = (next.wins || 0) + 1;
  }
  if (score !== null && score !== undefined) {
    if (gameId === "snowball") {
      next.bestSnowball = Math.max(next.bestSnowball || 0, score);
    } else if (gameId === "catcher") {
      next.bestCatcher = Math.max(next.bestCatcher || 0, score);
    } else if (gameId === "reflex") {
      if (!next.bestReflex || score < next.bestReflex) {
        next.bestReflex = score;
      }
    }
  }
  return next;
}

// ============================================================================
// RENDER CHALLENGES & LEADERBOARD
// ============================================================================
function renderChallengesList(challenges, myName) {
  const container = document.getElementById("challengesList");
  const badge = document.getElementById("navChallengeBadge");

  const incomingPending = challenges.filter(
    (c) => c.status === "pending" && c.opponent === myName
  );

  if (incomingPending.length > 0) {
    badge.textContent = incomingPending.length;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }

  const relevant = challenges.filter(
    (c) => c.challenger === myName || c.opponent === myName || c.status === "completed"
  );

  if (!relevant.length) {
    container.innerHTML = `
      <div style="text-align: center; padding: 18px; color: var(--text-muted-light); font-size: 0.88rem;">
        Ingen udfordringer endnu – vælg en klassekammerat ovenfor og start den første duel!
      </div>
    `;
    return;
  }

  container.innerHTML = relevant
    .slice(0, 12)
    .map((c) => {
      const meta = GAME_META[c.gameId] || GAME_META.snowball;
      const isIncoming = c.status === "pending" && c.opponent === myName;
      const isOutgoing = c.status === "pending" && c.challenger === myName;

      if (isIncoming) {
        return `
          <div class="challenge-item incoming-hot">
            <div>
              <div style="font-size: 0.75rem; font-weight: 800; color: var(--gold-light); text-transform: uppercase;">
                🔥 NY UDFORDRING TIL DIG! • ${escapeHtml(meta.title)}
              </div>
              <div style="font-size: 0.94rem; font-weight: 700; margin-top: 2px;">
                <strong>${escapeHtml(c.challenger)}</strong> fik <strong>${meta.formatScore(c.challengerScore)}</strong> – kan du slå den?
              </div>
            </div>
            <button
              type="button"
              class="btn btn-gold btn-sm"
              data-accept-challenge="${escapeHtml(c.id)}"
            >
              ⚔️ Accepter & Spil!
            </button>
          </div>
        `;
      }

      if (isOutgoing) {
        return `
          <div class="challenge-item">
            <div>
              <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted-light);">
                ⏳ Venter på ${escapeHtml(c.opponent)} • ${escapeHtml(meta.title)}
              </div>
              <div style="font-size: 0.9rem; margin-top: 2px;">
                Du udfordrede <strong>${escapeHtml(c.opponent)}</strong> med <strong>${meta.formatScore(c.challengerScore)}</strong>
              </div>
            </div>
            <span style="font-size: 0.78rem; color: var(--gold-light); font-weight: 700;">Afventer svar</span>
          </div>
        `;
      }

      // Completed duel
      const wonByMe = c.winner === myName;
      return `
        <div class="challenge-item">
          <div>
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted-light);">
              🏁 Afsluttet Duel • ${escapeHtml(meta.title)}
            </div>
            <div style="font-size: 0.9rem; margin-top: 2px;">
              <strong>${escapeHtml(c.challenger)}</strong> (${meta.formatScore(c.challengerScore)}) vs.
              <strong>${escapeHtml(c.opponent)}</strong> (${meta.formatScore(c.opponentScore)})
            </div>
          </div>
          <span style="font-size: 0.82rem; font-weight: 800; color: ${wonByMe ? "#34d399" : "var(--gold-light)"};">
            🏆 Vinder: ${escapeHtml(c.winner)}
          </span>
        </div>
      `;
    })
    .join("");
}

function renderLeaderboard(entries) {
  const tbody = document.getElementById("leaderboardBody");
  if (!entries.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted-light);">Ingen rekorder endnu!</td></tr>`;
    return;
  }

  const sorted = [...entries].sort((a, b) => {
    const winDiff = (b.wins || 0) - (a.wins || 0);
    if (winDiff !== 0) return winDiff;
    return (b.bestSnowball || 0) - (a.bestSnowball || 0);
  });

  tbody.innerHTML = sorted
    .slice(0, 10)
    .map((row, idx) => {
      const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`;
      const badges = [];
      if (row.bestSnowball) badges.push(`🎯 ${row.bestSnowball}p`);
      if (row.bestReflex) badges.push(`⚡ ${row.bestReflex}ms`);
      if (row.bestCatcher) badges.push(`🎁 ${row.bestCatcher}p`);

      return `
        <tr>
          <td><strong>${medal}</strong></td>
          <td><strong>${escapeHtml(row.name)}</strong></td>
          <td><span style="color: var(--gold-light); font-weight: 800;">${row.wins || 0} sejre</span></td>
          <td style="font-size: 0.8rem; color: var(--text-muted-light);">${badges.join(" • ") || "-"}</td>
        </tr>
      `;
    })
    .join("");
}

// ============================================================================
// CREATE OR ACCEPT A CHALLENGE
// ============================================================================
function handleCreateChallengeClick() {
  const user = arcadeCtx.getCurrentUser();
  if (!user) return;

  const opponent = document.getElementById("challengeOpponentSelect").value;
  const gameId = document.getElementById("challengeGameSelect").value;

  if (!opponent) {
    alert("Vælg først hvilken klassekammerat du vil udfordre!");
    return;
  }

  launchMinigame({
    gameId,
    mode: "create_challenge",
    opponent
  });
}

async function handleChallengeListClick(e) {
  const btn = e.target.closest("[data-accept-challenge]");
  if (!btn) return;

  const challengeId = btn.getAttribute("data-accept-challenge");
  const all = await fetchAllChallenges();
  const challenge = all.find((c) => c.id === challengeId);
  if (!challenge) return;

  launchMinigame({
    gameId: challenge.gameId,
    mode: "respond_challenge",
    challenge
  });
}

// ============================================================================
// MINIGAME MODAL LAUNCHER & FINISH HANDLER
// ============================================================================
function launchMinigame(config) {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  const meta = GAME_META[config.gameId] || GAME_META.snowball;
  const modal = document.getElementById("minigameModal");
  const badgeEl = document.getElementById("activeGameModeBadge");
  const titleEl = document.getElementById("activeGameTitle");
  const stageEl = document.getElementById("activeGameStage");

  titleEl.textContent = meta.title;
  if (config.mode === "create_challenge") {
    badgeEl.textContent = `⚔️ UDFORDRING MOD ${config.opponent.toUpperCase()}`;
  } else if (config.mode === "respond_challenge") {
    badgeEl.textContent = `🔥 DUEL MOD ${config.challenge.challenger.toUpperCase()} (SLÅ ${meta.formatScore(config.challenge.challengerScore)})`;
  } else {
    badgeEl.textContent = "🎮 SOLO & HIGHSCORE TRÆNING";
  }

  modal.classList.remove("hidden");

  const onGameFinished = async (finalScore) => {
    const user = arcadeCtx.getCurrentUser();
    if (!user) return;

    await recordLeaderboardScore(user.name, config.gameId, finalScore, false);

    let resultHtml = "";
    if (config.mode === "create_challenge") {
      const newChallenge = {
        id: "ch_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
        gameId: config.gameId,
        challenger: user.name,
        opponent: config.opponent,
        challengerScore: finalScore,
        opponentScore: null,
        status: "pending",
        winner: null,
        createdAt: new Date().toISOString()
      };
      await saveNewChallengeRecord(newChallenge);
      arcadeCtx.triggerConfetti();

      resultHtml = `
        <div style="text-align: center; padding: 22px 12px;">
          <div style="font-size: 3rem; margin-bottom: 8px;">📨🔥</div>
          <h4 style="font-size: 1.35rem; font-weight: 900; margin-bottom: 6px;">
            Du fik ${meta.formatScore(finalScore)}!
          </h4>
          <p style="color: var(--text-muted-light); margin-bottom: 18px;">
            Udfordringen er nu sendt til <strong>${escapeHtml(config.opponent)}</strong>! Når ${escapeHtml(config.opponent)} logger ind, ligger duellen klar.
          </p>
          <button type="button" class="btn btn-gold" id="finishModalCloseBtn">Fedt! Tilbage til Arkaden</button>
        </div>
      `;
    } else if (config.mode === "respond_challenge") {
      const updated = await completeChallengeRecord(config.challenge, finalScore);
      const didWin = updated.winner === user.name;
      if (didWin) arcadeCtx.triggerConfetti();

      resultHtml = `
        <div style="text-align: center; padding: 22px 12px;">
          <div style="font-size: 3.2rem; margin-bottom: 8px;">${didWin ? "🏆🎉" : "⛄"}</div>
          <h4 style="font-size: 1.4rem; font-weight: 900; margin-bottom: 6px;">
            ${didWin ? "DU VANDT DUELLEN!" : `Vinder: ${escapeHtml(updated.winner)}`}
          </h4>
          <p style="color: var(--text-muted-light); margin-bottom: 18px;">
            Din score: <strong>${meta.formatScore(finalScore)}</strong> •
            ${escapeHtml(config.challenge.challenger)}s score: <strong>${meta.formatScore(config.challenge.challengerScore)}</strong>
          </p>
          <button type="button" class="btn btn-gold" id="finishModalCloseBtn">Se Ranglisten</button>
        </div>
      `;
    } else {
      arcadeCtx.triggerConfetti();
      resultHtml = `
        <div style="text-align: center; padding: 22px 12px;">
          <div style="font-size: 3rem; margin-bottom: 8px;">🎄⭐</div>
          <h4 style="font-size: 1.35rem; font-weight: 900; margin-bottom: 6px;">
            Resultat: ${meta.formatScore(finalScore)}!
          </h4>
          <p style="color: var(--text-muted-light); margin-bottom: 18px;">
            Din score er gemt på Klassens Nisse-Rangliste!
          </p>
          <div style="display: flex; gap: 10px; justify-content: center;">
            <button type="button" class="btn btn-primary" id="playAgainModalBtn" style="width: auto;">🔄 Spil igen</button>
            <button type="button" class="btn btn-outline" id="finishModalCloseBtn">Luk</button>
          </div>
        </div>
      `;
    }

    stageEl.innerHTML = resultHtml;
    const closeBtn = document.getElementById("finishModalCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeMinigameModal);
    const againBtn = document.getElementById("playAgainModalBtn");
    if (againBtn) againBtn.addEventListener("click", () => launchMinigame(config));

    await refreshArcadeData();
  };

  if (config.gameId === "snowball") {
    activeCleanup = startSnowballGame(stageEl, onGameFinished);
  } else if (config.gameId === "reflex") {
    activeCleanup = startReflexGame(stageEl, onGameFinished);
  } else {
    activeCleanup = startCatcherGame(stageEl, onGameFinished);
  }
}

function closeMinigameModal() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  document.getElementById("minigameModal").classList.add("hidden");
  refreshArcadeData();
}

// ============================================================================
// MINIGAME 1: 🎯 SNEBOLD-SKYDNING (Whack-a-Nisse)
// ============================================================================
function startSnowballGame(stageEl, onFinish) {
  let score = 0;
  let timeLeft = 20;
  let activeHole = -1;
  let activeType = "elf"; // "elf" (+1), "gold" (+3), "reindeer" (-2)
  let popTimeout = null;
  let gameTimer = null;
  let finished = false;

  const statLeft = document.getElementById("gameStatLeft");
  const statRight = document.getElementById("gameStatRight");
  statLeft.textContent = `Point: 0`;
  statRight.textContent = `Tid: 20s`;

  stageEl.innerHTML = `
    <p style="font-size: 0.85rem; color: var(--text-muted-light); text-align: center;">
      Klik/tryk på nisserne! 🎅 = +1p | 🌟 = +3p | 🦌 Rudolf = -2p
    </p>
    <div class="snowball-grid" id="snowballGrid">
      ${Array.from({ length: 9 })
        .map(
          (_, idx) => `
        <div class="snow-hole" data-hole="${idx}">
          <div class="pop-target" id="holeTarget_${idx}">🎅</div>
        </div>
      `
        )
        .join("")}
    </div>
  `;

  const grid = document.getElementById("snowballGrid");
  const holes = Array.from(grid.querySelectorAll(".snow-hole"));

  function popNext() {
    if (finished) return;
    holes.forEach((h) => h.classList.remove("up"));

    const nextIdx = Math.floor(Math.random() * holes.length);
    activeHole = nextIdx;

    const roll = Math.random();
    if (roll < 0.18) {
      activeType = "gold";
      document.getElementById(`holeTarget_${nextIdx}`).textContent = "🌟";
    } else if (roll < 0.33) {
      activeType = "reindeer";
      document.getElementById(`holeTarget_${nextIdx}`).textContent = "🦌";
    } else {
      activeType = "elf";
      document.getElementById(`holeTarget_${nextIdx}`).textContent = "🎅";
    }

    holes[nextIdx].classList.add("up");

    const stayTime = Math.max(460, 820 - score * 10);
    popTimeout = setTimeout(popNext, stayTime);
  }

  grid.addEventListener("pointerdown", (e) => {
    const hole = e.target.closest(".snow-hole");
    if (!hole || finished) return;
    const idx = Number(hole.getAttribute("data-hole"));
    if (idx !== activeHole || !hole.classList.contains("up")) return;

    hole.classList.remove("up");
    hole.classList.add("bonked");
    setTimeout(() => hole.classList.remove("bonked"), 240);

    if (activeType === "gold") score += 3;
    else if (activeType === "reindeer") score = Math.max(0, score - 2);
    else score += 1;

    activeHole = -1;
    statLeft.textContent = `Point: ${score}`;
  });

  popNext();
  gameTimer = setInterval(() => {
    timeLeft -= 1;
    statRight.textContent = `Tid: ${timeLeft}s`;
    if (timeLeft <= 0) {
      cleanup();
      onFinish(score);
    }
  }, 1000);

  function cleanup() {
    finished = true;
    if (popTimeout) clearTimeout(popTimeout);
    if (gameTimer) clearInterval(gameTimer);
  }
  return cleanup;
}

// ============================================================================
// MINIGAME 2: ⚡ NISSE-REFLEKS (3 Runder Reaktionstid i ms)
// ============================================================================
function startReflexGame(stageEl, onFinish) {
  const TOTAL_ROUNDS = 3;
  let round = 0;
  let times = [];
  let state = "idle"; // "idle" | "wait" | "go"
  let goTimestamp = 0;
  let waitTimer = null;

  const statLeft = document.getElementById("gameStatLeft");
  const statRight = document.getElementById("gameStatRight");
  statLeft.textContent = `Runde: 1 / ${TOTAL_ROUNDS}`;
  statRight.textContent = `Snit: - ms`;

  stageEl.innerHTML = `
    <div id="reflexPad" class="reflex-pad state-idle">
      <div style="font-size: 2.5rem; margin-bottom: 8px;">🚦</div>
      <div id="reflexMainText">Klik her for at starte Runde 1</div>
      <div id="reflexSubText" style="font-size: 0.88rem; font-weight: 500; opacity: 0.85; margin-top: 6px;">
        Vent på at boksen bliver GRØN!
      </div>
    </div>
  `;

  const pad = document.getElementById("reflexPad");
  const mainText = document.getElementById("reflexMainText");
  const subText = document.getElementById("reflexSubText");

  function beginWait() {
    state = "wait";
    pad.className = "reflex-pad state-wait";
    mainText.textContent = "🛑 VENT PÅ GRØNT LYS...";
    subText.textContent = "Klik ikke for tidligt!";

    const delay = 1300 + Math.random() * 2300;
    waitTimer = setTimeout(() => {
      state = "go";
      goTimestamp = performance.now();
      pad.className = "reflex-pad state-go";
      mainText.textContent = "🟢 KLIK NU!";
      subText.textContent = "Hurtigt!";
    }, delay);
  }

  pad.addEventListener("pointerdown", () => {
    if (state === "idle") {
      beginWait();
    } else if (state === "wait") {
      if (waitTimer) clearTimeout(waitTimer);
      state = "idle";
      pad.className = "reflex-pad state-idle";
      mainText.textContent = "⚠️ For tidligt! (+100 ms straf eller prøv runden igen)";
      subText.textContent = "Klik for at prøve runden igen";
    } else if (state === "go") {
      const elapsed = Math.max(80, Math.round(performance.now() - goTimestamp));
      times.push(elapsed);
      round += 1;

      const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
      statLeft.textContent = `Runde: ${Math.min(round + 1, TOTAL_ROUNDS)} / ${TOTAL_ROUNDS}`;
      statRight.textContent = `Snit: ${avg} ms`;

      if (round >= TOTAL_ROUNDS) {
        cleanup();
        onFinish(avg);
      } else {
        state = "idle";
        pad.className = "reflex-pad state-idle";
        mainText.textContent = `⚡ ${elapsed} ms!`;
        subText.textContent = `Klik for at starte Runde ${round + 1} af ${TOTAL_ROUNDS}`;
      }
    }
  });

  function cleanup() {
    if (waitTimer) clearTimeout(waitTimer);
  }
  return cleanup;
}

// ============================================================================
// MINIGAME 3: 🎁 GAVE-GRIBEREN (Canvas Arcade Game)
// ============================================================================
function startCatcherGame(stageEl, onFinish) {
  let score = 0;
  let timeLeft = 22;
  let animId = null;
  let timerId = null;
  let finished = false;

  const statLeft = document.getElementById("gameStatLeft");
  const statRight = document.getElementById("gameStatRight");
  statLeft.textContent = `Point: 0`;
  statRight.textContent = `Tid: ${timeLeft}s`;

  stageEl.innerHTML = `
    <p style="font-size: 0.84rem; color: var(--text-muted-light); text-align: center;">
      Bevæg musen eller fingeren for at styre kanen 🛷! Grib 🎁 (+2p) & ⭐ (+4p), undgå 🧊 (-3p)!
    </p>
    <canvas id="catcherCanvas" width="520" height="320"></canvas>
  `;

  const canvas = document.getElementById("catcherCanvas");
  const ctx = canvas.getContext("2d");

  let playerX = canvas.width / 2;
  const items = [];
  let spawnCounter = 0;

  function handleMove(clientX) {
    const rect = canvas.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * canvas.width;
    playerX = Math.max(36, Math.min(canvas.width - 36, relX));
  }

  canvas.addEventListener("pointermove", (e) => handleMove(e.clientX));
  canvas.addEventListener("pointerdown", (e) => handleMove(e.clientX));

  function spawnItem() {
    const r = Math.random();
    let type = "gift";
    let emoji = "🎁";
    let pts = 2;
    let speed = 2.6 + Math.random() * 1.8;

    if (r < 0.22) {
      type = "star";
      emoji = "🌟";
      pts = 4;
      speed += 0.8;
    } else if (r < 0.46) {
      type = "ice";
      emoji = "🧊";
      pts = -3;
      speed += 0.5;
    }

    items.push({
      x: 28 + Math.random() * (canvas.width - 56),
      y: -20,
      speed,
      type,
      emoji,
      pts
    });
  }

  function loop() {
    if (finished) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    spawnCounter++;
    if (spawnCounter % 24 === 0) {
      spawnItem();
    }

    // Draw sleigh
    ctx.font = "38px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🛷", playerX, canvas.height - 28);

    // Update & draw falling items
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.y += it.speed;

      ctx.font = "28px sans-serif";
      ctx.fillText(it.emoji, it.x, it.y);

      // Collision check with sleigh
      if (it.y > canvas.height - 52 && it.y < canvas.height - 10 && Math.abs(it.x - playerX) < 38) {
        score = Math.max(0, score + it.pts);
        statLeft.textContent = `Point: ${score}`;
        items.splice(i, 1);
        continue;
      }

      if (it.y > canvas.height + 25) {
        items.splice(i, 1);
      }
    }

    animId = requestAnimationFrame(loop);
  }

  animId = requestAnimationFrame(loop);
  timerId = setInterval(() => {
    timeLeft -= 1;
    statRight.textContent = `Tid: ${timeLeft}s`;
    if (timeLeft <= 0) {
      cleanup();
      onFinish(score);
    }
  }, 1000);

  function cleanup() {
    finished = true;
    if (animId) cancelAnimationFrame(animId);
    if (timerId) clearInterval(timerId);
  }
  return cleanup;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
