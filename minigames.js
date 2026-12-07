// ============================================================================
// 🎮 NISSE-ARKADEN: FULLSCREEN 3D-SPIL & 2-SKÆRMS MULTIPLAYER NISSE-STRATEGO
// ============================================================================
import { playSound } from "./sound.js?v=19";
import { start3DSleighWorldGame, startChristmasSurfersGame } from "./games3d.js?v=30";
import { launchStrategoMatch, createStrategoRoom, joinStrategoRoom, closeStrategoRoom } from "./stratego.js?v=30";

const LOCAL_CHALLENGES_KEY = "nisse_local_challenges_v4";
const LOCAL_LEADERBOARD_KEY = "nisse_local_leaderboard_v4";

export const GAME_META = {
  sleigh3d: {
    id: "sleigh3d",
    title: "🛷 3D Slæde-Jagt",
    unit: "point",
    formatScore: (s) => `${s} point`
  },
  surfers3d: {
    id: "surfers3d",
    title: "🎅 Jule-Surfers 3D",
    unit: "point",
    formatScore: (s) => `${s} point`
  },
  stratego: {
    id: "stratego",
    title: "♟️ Nisse-Stratego",
    unit: "sejre",
    formatScore: (s) => `${s} sejre`
  }
};

let arcadeCtx = {
  getDb: () => null,
  getFirestoreApi: () => null,
  isFirebase: () => false,
  getCurrentUser: () => null,
  getClassRoster: () => [],
  getDisplayName: (name) => name,
  getNickname: () => "",
  triggerConfetti: () => {},
  navigateToPage: () => {}
};

let activeGameCtrl = null;
let strategoLobbyUnsub = null;
let activeLeaderboardSort = "sne";
let cachedLeaderboardEntries = [];

export function initArcadeSystem(contextCallbacks) {
  arcadeCtx = { ...arcadeCtx, ...contextCallbacks };

  document.getElementById("closeFullscreenGameBtn").addEventListener("click", closeFullscreenGame);
  document.getElementById("fsPauseBtn")?.addEventListener("click", handlePauseButtonClick);
  document.getElementById("fsResumeBtn")?.addEventListener("click", () => setFullscreenPaused(false));
  document.getElementById("fsQuitFromPauseBtn")?.addEventListener("click", closeFullscreenGame);

  // Keyboard shortcut: P or Escape pauses/resumes active 3D game!
  window.addEventListener("keydown", (e) => {
    const overlay = document.getElementById("fullscreenGameOverlay");
    if (!overlay || overlay.classList.contains("hidden") || !activeGameCtrl) return;
    if (e.code === "Escape" || e.code === "KeyP") {
      if (activeGameCtrl.isStratego) return; // Stratego uses inline / HUD button
      e.preventDefault();
      setFullscreenPaused(!activeGameCtrl.isPaused());
    }
  });

  document.getElementById("startChallengeBtn").addEventListener("click", handleCreateChallengeClick);
  document.getElementById("refreshChallengesBtn").addEventListener("click", () => {
    playSound("pop");
    refreshArcadeData();
  });

  // Launch 3D Games in Fullscreen
  document.querySelectorAll("[data-play-fullscreen]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("pop");
      const gameId = btn.getAttribute("data-play-fullscreen");
      if (gameId === "stratego_live") {
        handleHostLiveStratego();
      } else if (gameId === "stratego_ai") {
        launchFullscreenStratego(null, true);
      } else {
        launchFullscreen3DGame({ gameId, mode: "solo" });
      }
    });
  });

  // Arcade Bottom Sub-tabs
  document.querySelectorAll("[data-arcade-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("slide");
      const tab = btn.getAttribute("data-arcade-tab");
      document.querySelectorAll("[data-arcade-tab]").forEach((b) =>
        b.classList.toggle("active", b.getAttribute("data-arcade-tab") === tab)
      );
      document.getElementById("arcadePanelLeaderboard").classList.toggle("hidden", tab !== "leaderboard");
      document.getElementById("arcadePanelDuels").classList.toggle("hidden", tab !== "duels");
    });
  });

  // Leaderboard Sort Filter (Sne / XP / Spil / Garderobe)
  document.getElementById("leaderboardSortBar")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lb-sort]");
    if (!btn) return;
    playSound("pop");
    activeLeaderboardSort = btn.getAttribute("data-lb-sort") || "sne";
    document.querySelectorAll("#leaderboardSortBar [data-lb-sort]").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    const user = arcadeCtx.getCurrentUser();
    renderLeaderboardAndPodium(cachedLeaderboardEntries, user ? user.name : "");
  });

  document.getElementById("incomingChallengesList").addEventListener("click", handleChallengeListClick);
  document.getElementById("recentChallengesList").addEventListener("click", handleChallengeListClick);
  document.getElementById("liveStrategoRoomsList").addEventListener("click", handleStrategoLobbyClick);

  seedDemoDataIfEmpty();
}

function seedDemoDataIfEmpty() {
  if (arcadeCtx.isFirebase()) return;
  if (!localStorage.getItem(LOCAL_LEADERBOARD_KEY)) {
    const sampleBoard = {
      Freja: { name: "Freja", wins: 3, bestSleigh3d: 85, bestSurfers3d: 142 },
      Sofie: { name: "Sofie", wins: 2, bestSleigh3d: 70, bestSurfers3d: 118 },
      Mikkel: { name: "Mikkel", wins: 1, bestSleigh3d: 65, bestSurfers3d: 96 },
      Anders: { name: "Anders", wins: 1, bestSleigh3d: 55, bestSurfers3d: 88 }
    };
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(sampleBoard));
  }
}

export async function refreshArcadeData() {
  const user = arcadeCtx.getCurrentUser();
  if (!user) return;

  populateOpponentDropdown();
  subscribeToStrategoRooms();

  const [challenges, leaderboard] = await Promise.all([
    fetchAllChallenges(),
    fetchLeaderboard()
  ]);

  renderChallengesHierarchy(challenges, user.name);
  renderLeaderboardAndPodium(leaderboard, user.name);
}

export function openChallengeForPerson(opponentName) {
  document.querySelectorAll("[data-arcade-tab]").forEach((b) =>
    b.classList.toggle("active", b.getAttribute("data-arcade-tab") === "duels")
  );
  document.getElementById("arcadePanelLeaderboard").classList.add("hidden");
  document.getElementById("arcadePanelDuels").classList.remove("hidden");

  const select = document.getElementById("challengeOpponentSelect");
  if (select) {
    select.value = opponentName;
    select.scrollIntoView({ behavior: "smooth", block: "center" });
    select.focus();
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
    others
      .map((n) => {
        const disp = arcadeCtx.getDisplayName(n);
        const nick = arcadeCtx.getNickname(n);
        const label = nick ? `${disp} ("${nick}")` : disp;
        return `<option value="${escapeHtml(n)}">${escapeHtml(label)}</option>`;
      })
      .join("");

  if (others.includes(currentVal)) select.value = currentVal;
}

// ============================================================================
// ♟️ LIVE 2-SCREEN STRATEGO LOBBY (Firebase onSnapshot)
// ============================================================================
function subscribeToStrategoRooms() {
  if (strategoLobbyUnsub) return;

  if (arcadeCtx.isFirebase()) {
    try {
      const db = arcadeCtx.getDb();
      const { collection, onSnapshot } = arcadeCtx.getFirestoreApi();
      strategoLobbyUnsub = onSnapshot(collection(db, "nisse_stratego_games"), (snap) => {
        const now = Date.now();
        const user = arcadeCtx.getCurrentUser();
        const rooms = [];
        snap.forEach((d) => {
          const data = d.data();
          const age = now - (data.createdAtMs || 0);
          if (age < 25 * 60 * 1000 && (data.status === "waiting" || data.status === "setup" || data.status === "playing")) {
            // Show open waiting tables OR tables I am already playing in!
            if (data.status === "waiting" || (user && (data.p1 === user.name || data.p2 === user.name))) {
              rooms.push({ id: d.id, ...data });
            }
          }
        });
        renderLiveStrategoRooms(rooms);
      });
    } catch (e) {
      console.warn("Stratego lobby fejl:", e);
    }
  } else {
    renderLiveStrategoRooms([]);
  }
}

function renderLiveStrategoRooms(rooms) {
  const container = document.getElementById("liveStrategoRoomsList");
  if (!container) return;
  const user = arcadeCtx.getCurrentUser();

  if (!rooms.length) {
    container.innerHTML = `
      <div style="font-size:0.84rem; color:var(--text-muted); padding:10px 0;">
        Ingen åbne Stratego-kampe lige nu – klik på <strong>"♟️ Opret 2-Skærms Kamp"</strong> for at udfordre en i klassen i realtid!
      </div>
    `;
    return;
  }

  container.innerHTML = rooms
    .map((r) => {
      const p1Disp = arcadeCtx.getDisplayName(r.p1);
      const isMine = user && (r.p1 === user.name || r.p2 === user.name);
      const isWaiting = r.status === "waiting";
      const isPaused = Boolean(r.pausedBy);

      return `
        <div class="live-room-strip">
          <div style="min-width: 0; flex: 1;">
            <span style="font-size:0.72rem; font-weight:900; color:var(--gold-light); text-transform:uppercase;">
              ${isPaused ? "⏸️ SAT PÅ PAUSE" : isWaiting ? "🟢 ÅBENT BORD (VENTER PÅ MODSTANDER)" : "⚔️ IGANGVÆRENDE KAMP"}
            </span>
            <div style="font-size:0.94rem; font-weight:800; word-break:break-word;">
              ♟️ <strong>${escapeHtml(p1Disp)}</strong> ${r.p2 ? `vs. <strong>${escapeHtml(arcadeCtx.getDisplayName(r.p2))}</strong>` : "venter på en modstander!"}
            </div>
          </div>
          <div class="live-room-actions">
            ${
              isMine
                ? `<button type="button" class="btn btn-gold btn-sm" data-rejoin-stratego="${escapeHtml(r.id)}">
                     ▶ Åbn
                   </button>
                   <button type="button" class="btn btn-outline btn-sm" style="border-color:rgba(244,63,94,0.55); color:#fecdd3;" data-close-stratego="${escapeHtml(r.id)}">
                     🗑️ Luk rum
                   </button>`
                : `<button type="button" class="btn btn-gold btn-sm" data-join-stratego="${escapeHtml(r.id)}">
                     ⚔️ Deltag på din skærm!
                   </button>`
            }
          </div>
        </div>
      `;
    })
    .join("");
}

async function handleStrategoLobbyClick(e) {
  const closeBtn = e.target.closest("[data-close-stratego]");
  if (closeBtn) {
    const gameId = closeBtn.getAttribute("data-close-stratego");
    if (!confirm("Vil du lukke dette Stratego-rum permanent?")) return;
    playSound("pop");
    await closeStrategoRoom(arcadeCtx, gameId);
    return;
  }
  const joinBtn = e.target.closest("[data-join-stratego]");
  if (joinBtn) {
    playSound("reveal");
    const gameId = joinBtn.getAttribute("data-join-stratego");
    await joinStrategoRoom(arcadeCtx, gameId);
    launchFullscreenStratego(gameId, false);
    return;
  }
  const rejoinBtn = e.target.closest("[data-rejoin-stratego]");
  if (rejoinBtn) {
    playSound("pop");
    const gameId = rejoinBtn.getAttribute("data-rejoin-stratego");
    launchFullscreenStratego(gameId, false);
  }
}

async function handleHostLiveStratego() {
  if (!arcadeCtx.isFirebase()) {
    alert("Live 2-skærms Nisse-Stratego kræver Firebase! Starter en øvekamp mod 🤖 Nisse-AI i stedet.");
    launchFullscreenStratego(null, true);
    return;
  }
  playSound("reveal");
  const res = await createStrategoRoom(arcadeCtx);
  if (!res || !res.gameId) return;
  if (res.alreadyExists) {
    alert("Du har allerede et aktivt Nisse-Stratego rum (man kan maks. have 1 rum ad gangen)! Åbner dit eksisterende rum — du kan lukke det derinde med '🗑️ Luk rum'.");
  }
  launchFullscreenStratego(res.gameId, false);
}

// ============================================================================
// FULLSCREEN GAME SHELL (100vw x 100dvh + PAUSE & LEAVE!)
// ============================================================================
function setFullscreenPaused(nextPaused) {
  if (!activeGameCtrl) return;
  if (activeGameCtrl.isStratego) {
    if (typeof activeGameCtrl.setPaused === "function") activeGameCtrl.setPaused(nextPaused);
    return;
  }
  if (typeof activeGameCtrl.setPaused === "function") {
    activeGameCtrl.setPaused(nextPaused);
  }
  const pauseOverlay = document.getElementById("fsPauseOverlay");
  const pauseBtn = document.getElementById("fsPauseBtn");
  if (pauseOverlay) pauseOverlay.classList.toggle("hidden", !nextPaused);
  if (pauseBtn) pauseBtn.textContent = nextPaused ? "▶ Fortsæt" : "⏸ Pause";
  playSound("pop");
}

function handlePauseButtonClick() {
  if (!activeGameCtrl) return;
  if (activeGameCtrl.isStratego && typeof activeGameCtrl.togglePause === "function") {
    activeGameCtrl.togglePause();
    return;
  }
  const currentlyPaused = typeof activeGameCtrl.isPaused === "function" ? activeGameCtrl.isPaused() : false;
  setFullscreenPaused(!currentlyPaused);
}

function openFullscreenShell(titleText, showPauseBtn = true) {
  if (activeGameCtrl && typeof activeGameCtrl.cleanup === "function") {
    activeGameCtrl.cleanup();
    activeGameCtrl = null;
  }
  const overlay = document.getElementById("fullscreenGameOverlay");
  overlay.classList.remove("hidden");
  document.getElementById("fsPauseOverlay")?.classList.add("hidden");
  document.body.style.overflow = "hidden";

  const pauseBtn = document.getElementById("fsPauseBtn");
  if (pauseBtn) {
    pauseBtn.classList.toggle("hidden", !showPauseBtn);
    pauseBtn.textContent = "⏸ Pause";
  }

  const hudLeft = document.getElementById("fsHudLeft");
  const hudCenter = document.getElementById("fsHudCenter");
  const hudRight = document.getElementById("fsHudRight");
  const hudReward = document.getElementById("fsHudLiveReward");
  const myAv = typeof arcadeCtx.getMyAvatarProfile === "function" ? arcadeCtx.getMyAvatarProfile() : null;
  const baseSne = myAv ? Number(myAv.points) || 0 : 0;
  const baseXp = myAv ? Number(myAv.xp) || 0 : 0;

  hudLeft.textContent = titleText;
  hudCenter.textContent = "";
  hudRight.textContent = "";
  if (hudReward) {
    hudReward.textContent = `❄️ Tjent: +0 Sne • +0 XP`;
    hudReward.title = `Du starter med ${baseSne} Sne og ${baseXp} XP`;
  }

  let lastShownSne = 0;

  return {
    stageEl: document.getElementById("fullscreenGameStage"),
    hud: {
      setLeft: (t) => (hudLeft.textContent = t),
      setCenter: (t) => (hudCenter.textContent = t),
      setRight: (t) => (hudRight.textContent = t),
      setReward: (addSne, addXp) => {
        if (!hudReward) return;
        const cleanSne = Math.max(0, Math.floor(Number(addSne) || 0));
        const cleanXp = Math.max(0, Math.floor(Number(addXp) || 0));
        hudReward.textContent = `❄️ Tjent: +${cleanSne} Sne • +${cleanXp} XP`;
        hudReward.title = `Ny total efter runden: ${baseSne + cleanSne} Sne • ${baseXp + cleanXp} XP`;
        if (cleanSne > lastShownSne) {
          lastShownSne = cleanSne;
          hudReward.style.transform = "scale(1.08)";
          hudReward.style.borderColor = "rgba(250, 228, 168, 0.85)";
          hudReward.style.color = "#fef08a";
          clearTimeout(hudReward._popTimer);
          hudReward._popTimer = setTimeout(() => {
            hudReward.style.transform = "";
            hudReward.style.borderColor = "";
            hudReward.style.color = "";
          }, 220);
        }
      }
    }
  };
}

function closeFullscreenGame() {
  playSound("pop");
  if (activeGameCtrl && typeof activeGameCtrl.cleanup === "function") {
    activeGameCtrl.cleanup();
    activeGameCtrl = null;
  }
  document.getElementById("fsPauseOverlay")?.classList.add("hidden");
  document.getElementById("fullscreenGameOverlay").classList.add("hidden");
  document.getElementById("fullscreenGameStage").innerHTML = "";
  document.body.style.overflow = "";
  refreshArcadeData();
}

async function launchFullscreenStratego(gameId, vsAI) {
  const { stageEl, hud } = openFullscreenShell("♟️ Nisse-Stratego", true);
  const ctrl = await launchStrategoMatch({
    stageEl,
    hud,
    gameId,
    vsAI,
    ctx: arcadeCtx,
    onRequestExit: () => closeFullscreenGame(),
    onWinRecorded: async (winnerName) => {
      await recordLeaderboardScore(winnerName, "stratego", null, true);
      const user = arcadeCtx.getCurrentUser();
      if (user && winnerName === user.name && typeof arcadeCtx.onGameReward === "function") {
        await arcadeCtx.onGameReward("stratego", 0, true);
      }
    }
  });
  activeGameCtrl = { ...ctrl, isStratego: true };
}

async function launchFullscreen3DGame(config) {
  const meta = GAME_META[config.gameId] || GAME_META.sleigh3d;
  const { stageEl, hud } = openFullscreenShell(meta.title, true);

  const onGameFinished = async (finalScore) => {
    document.getElementById("fsPauseOverlay")?.classList.add("hidden");
    document.getElementById("fsPauseBtn")?.classList.add("hidden");
    activeGameCtrl = null;
    const user = arcadeCtx.getCurrentUser();
    if (!user) return;

    await recordLeaderboardScore(user.name, config.gameId, finalScore, false);

    let rewardSummary = null;
    if (typeof arcadeCtx.onGameReward === "function") {
      rewardSummary = await arcadeCtx.onGameReward(config.gameId, finalScore, false);
    }

    let subtitle = "Din nye rekord er gemt på Klassens Nisse-Rangliste!";
    let headline = `🎉 Flot spillet! Du fik ${meta.formatScore(finalScore)}!`;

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
      headline = `📨 Udfordring sendt: ${meta.formatScore(finalScore)}!`;
      subtitle = `Ligger nu klar til ${arcadeCtx.getDisplayName(config.opponent)}!`;
      playSound("win");
      arcadeCtx.triggerConfetti();
    } else if (config.mode === "respond_challenge") {
      const updated = await completeChallengeRecord(config.challenge, finalScore);
      const didWin = updated.winner === user.name;
      if (didWin) {
        playSound("win");
        arcadeCtx.triggerConfetti();
        headline = `🏆 DU VANDT DUELLEN (${finalScore} vs. ${config.challenge.challengerScore})!`;
      } else {
        playSound("miss");
        headline = `⛄ Vinder: ${arcadeCtx.getDisplayName(updated.winner)} (${finalScore} vs. ${config.challenge.challengerScore})`;
      }
      subtitle = "Resultatet er opdateret på Klassens Nisse-Rangliste.";
    } else {
      playSound("win");
      arcadeCtx.triggerConfetti();
    }

    const rewardBannerHtml = rewardSummary
      ? `
        <div style="margin: 14px auto 20px; padding: 14px 16px; border-radius: 16px; background: rgba(56,189,248,0.12); border: 1px solid rgba(56,189,248,0.34); color: #e0f2fe; font-size: 0.9rem;">
          <div style="font-weight: 800; margin-bottom: 3px;">
            ${
              rewardSummary.pointsEarned > 0 || rewardSummary.xpEarned > 0
                ? `Belønning: +${rewardSummary.pointsEarned} Sne • +${rewardSummary.xpEarned || 0} XP`
                : `0 Sne — få en højere score for at optjene Sne og XP!`
            }
          </div>
          ${rewardSummary.unlockedItem ? `<div style="color: #fde68a; font-weight: 800;">🎁 BONUS TØJ-DROP: Du vandt ${rewardSummary.unlockedItem.emoji} ${escapeHtml(rewardSummary.unlockedItem.name)}!</div>` : ""}
          ${rewardSummary.leveledUpBalls ? `<div style="color: #6ee7b7; font-weight: 800;">✨ NYT LEVEL: Din snemand voksede til ${rewardSummary.leveledUpBalls} kugler!</div>` : ""}
        </div>
      `
      : "";

    stageEl.innerHTML = `
      <div style="height:100%; display:flex; align-items:center; justify-content:center; padding:24px;">
        <div style="max-width:480px; text-align:center;">
          <div style="font-size:3.2rem; margin-bottom:10px;">⛄🏆</div>
          <h2 style="font-size:1.55rem; font-weight:900; margin-bottom:8px; color:#fff;">${escapeHtml(headline)}</h2>
          <p style="color:var(--text-muted); margin-bottom:14px; font-size:0.92rem;">${escapeHtml(subtitle)}</p>
          ${rewardBannerHtml}
          <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
            <button type="button" id="fsPlayAgainBtn" class="btn btn-gold">🔄 Spil igen</button>
            <button type="button" id="fsExitDoneBtn" class="btn btn-outline">← Tilbage til Minigames</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("fsPlayAgainBtn").addEventListener("click", () => launchFullscreen3DGame(config));
    document.getElementById("fsExitDoneBtn").addEventListener("click", closeFullscreenGame);
    await refreshArcadeData();
  };

  const myAvatarProfile = typeof arcadeCtx.getMyAvatarProfile === "function" ? arcadeCtx.getMyAvatarProfile() : null;
  if (config.gameId === "sleigh3d") {
    const ctrl = await start3DSleighWorldGame(stageEl, hud, onGameFinished, myAvatarProfile);
    activeGameCtrl = { ...ctrl, isStratego: false };
  } else {
    const ctrl = await startChristmasSurfersGame(stageEl, hud, onGameFinished, myAvatarProfile);
    activeGameCtrl = { ...ctrl, isStratego: false };
  }
}

// ============================================================================
// 1v1 CHALLENGES & LEADERBOARD DATA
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
    } catch (_) {
      return [];
    }
  } else {
    const raw = localStorage.getItem(LOCAL_CHALLENGES_KEY);
    return raw ? JSON.parse(raw) : [];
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
    localStorage.setItem(LOCAL_CHALLENGES_KEY, JSON.stringify(list.slice(0, 50)));
  }
}

async function completeChallengeRecord(challenge, opponentScore) {
  let winner = "Uafgjort";
  if (opponentScore > challenge.challengerScore) winner = challenge.opponent;
  else if (challenge.challengerScore > opponentScore) winner = challenge.challenger;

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
    } catch (_) {
      return [];
    }
  } else {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    return raw ? Object.values(JSON.parse(raw)) : [];
  }
}

async function recordLeaderboardScore(playerName, gameId, score, addWin = false) {
  if (!playerName) return;

  const apply = (existing) => {
    const next = { ...existing };
    if (addWin) next.wins = (next.wins || 0) + 1;
    if (score !== null && score !== undefined) {
      if (gameId === "sleigh3d") next.bestSleigh3d = Math.max(next.bestSleigh3d || 0, score);
      if (gameId === "surfers3d") next.bestSurfers3d = Math.max(next.bestSurfers3d || 0, score);
    }
    return next;
  };

  if (arcadeCtx.isFirebase()) {
    try {
      const db = arcadeCtx.getDb();
      const { doc, getDoc, setDoc } = arcadeCtx.getFirestoreApi();
      const ref = doc(db, "nisse_leaderboard", playerName);
      const snap = await getDoc(ref);
      const existing = snap.exists() ? snap.data() : { name: playerName, wins: 0, bestSleigh3d: 0, bestSurfers3d: 0 };
      await setDoc(ref, apply(existing), { merge: true });
    } catch (_) {}
  } else {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const existing = map[playerName] || { name: playerName, wins: 0, bestSleigh3d: 0, bestSurfers3d: 0 };
    map[playerName] = apply(existing);
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(map));
  }
}

function handleCreateChallengeClick() {
  const user = arcadeCtx.getCurrentUser();
  if (!user) return;
  const opponent = document.getElementById("challengeOpponentSelect").value;
  const gameId = document.getElementById("challengeGameSelect").value;
  if (!opponent) {
    playSound("miss");
    alert("Vælg først en klassekammerat du vil udfordre!");
    return;
  }
  playSound("pop");
  launchFullscreen3DGame({ gameId, mode: "create_challenge", opponent });
}

async function handleChallengeListClick(e) {
  const btn = e.target.closest("[data-accept-challenge]");
  if (!btn) return;
  playSound("pop");
  const id = btn.getAttribute("data-accept-challenge");
  const all = await fetchAllChallenges();
  const ch = all.find((c) => c.id === id);
  if (!ch) return;
  launchFullscreen3DGame({ gameId: ch.gameId, mode: "respond_challenge", challenge: ch });
}

function renderChallengesHierarchy(challenges, myName) {
  const incomingEl = document.getElementById("incomingChallengesList");
  const recentEl = document.getElementById("recentChallengesList");
  const headerAlert = document.getElementById("headerChallengeAlert");
  const tabCountEl = document.getElementById("arcadeDuelsTabCount");

  const incoming = challenges.filter((c) => c.status === "pending" && c.opponent === myName);
  if (tabCountEl) tabCountEl.textContent = incoming.length;

  if (incoming.length > 0) {
    headerAlert.textContent = incoming.length;
    headerAlert.classList.remove("hidden");
  } else {
    headerAlert.classList.add("hidden");
  }

  incomingEl.innerHTML = incoming.length
    ? incoming
        .map((c) => {
          const meta = GAME_META[c.gameId] || GAME_META.sleigh3d;
          return `
            <div class="hairline-row">
              <div>
                <div style="font-size:0.74rem; font-weight:800; color:var(--gold-light);">${escapeHtml(meta.title)}</div>
                <div style="font-size:0.9rem;"><strong>${escapeHtml(arcadeCtx.getDisplayName(c.challenger))}</strong> fik <strong>${c.challengerScore}p</strong></div>
              </div>
              <button type="button" class="btn btn-gold btn-sm" data-accept-challenge="${escapeHtml(c.id)}">⚔️ Spil!</button>
            </div>
          `;
        })
        .join("")
    : `<div style="font-size:0.84rem; color:var(--text-muted); padding:8px 0;">Ingen ventende 1v1 udfordringer.</div>`;

  const others = challenges.filter((c) => !(c.status === "pending" && c.opponent === myName));
  recentEl.innerHTML = others.length
    ? others
        .slice(0, 8)
        .map((c) => {
          const meta = GAME_META[c.gameId] || GAME_META.sleigh3d;
          const chDisp = arcadeCtx.getDisplayName(c.challenger);
          const opDisp = arcadeCtx.getDisplayName(c.opponent);
          if (c.status === "pending") {
            return `<div class="hairline-row"><span style="font-size:0.85rem;">⏳ <strong>${escapeHtml(chDisp)}</strong> (${c.challengerScore}p) venter på ${escapeHtml(opDisp)}</span><span style="font-size:0.75rem; color:var(--gold-light);">${escapeHtml(meta.title)}</span></div>`;
          }
          const winDisp = c.winner === "Uafgjort" ? "Uafgjort" : arcadeCtx.getDisplayName(c.winner);
          return `<div class="hairline-row"><span style="font-size:0.85rem;"><strong>${escapeHtml(chDisp)}</strong> (${c.challengerScore}p) vs. <strong>${escapeHtml(opDisp)}</strong> (${c.opponentScore}p)</span><span style="font-size:0.8rem; font-weight:800; color:var(--emerald-light);">🏆 ${escapeHtml(winDisp)}</span></div>`;
        })
        .join("")
    : `<div style="font-size:0.84rem; color:var(--text-muted); padding:8px 0;">Ingen afsluttede dueller endnu.</div>`;
}

function renderLeaderboardAndPodium(entries, myName) {
  cachedLeaderboardEntries = Array.isArray(entries) ? entries : [];
  const tbody = document.getElementById("leaderboardBody");
  const podiumEl = document.getElementById("leaderboardPodium");
  const totalsEl = document.getElementById("leaderboardClassTotals");
  if (!tbody || !podiumEl) return;

  const entryByName = new Map(cachedLeaderboardEntries.map((e) => [e.name, e]));
  const myEntry = entryByName.get(myName);
  const prSleigh = document.getElementById("prBadgeSleigh3d");
  const prSurfers = document.getElementById("prBadgeSurfers3d");
  if (prSleigh) prSleigh.textContent = myEntry && myEntry.bestSleigh3d ? `PR: ${myEntry.bestSleigh3d}p` : "PR: -";
  if (prSurfers) prSurfers.textContent = myEntry && myEntry.bestSurfers3d ? `PR: ${myEntry.bestSurfers3d}p` : "PR: -";

  // Merge FULL class roster + any leaderboard records so EVERYONE's Sne, XP, Level & Items appear!
  const roster = typeof arcadeCtx.getClassRoster === "function" ? arcadeCtx.getClassRoster() : [];
  const allNames = Array.from(new Set([...roster, ...cachedLeaderboardEntries.map((e) => e.name)])).filter(Boolean);

  if (!allNames.length) {
    if (totalsEl) totalsEl.innerHTML = "";
    podiumEl.innerHTML = "";
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Ingen elever eller rekorder endnu!</td></tr>`;
    return;
  }

  let totalClassSne = 0;
  let totalClassXp = 0;
  let totalClassItems = 0;

  const merged = allNames.map((name) => {
    const lb = entryByName.get(name) || {};
    const prof = typeof arcadeCtx.getPersonProfile === "function" ? arcadeCtx.getPersonProfile(name) : null;
    const sm = prof?.snowman || { points: 0, xp: 0, unlockedItems: [] };
    const sne = Number(sm.points) || 0;
    const xp = Number(sm.xp) || 0;
    const lvlInfo =
      typeof arcadeCtx.getXpLevelInfo === "function"
        ? arcadeCtx.getXpLevelInfo(xp)
        : { level: Math.floor(xp / 100) + 1, xp };
    const itemsCount = Array.isArray(sm.unlockedItems) ? sm.unlockedItems.length : 0;

    totalClassSne += sne;
    totalClassXp += xp;
    totalClassItems += itemsCount;

    return {
      name,
      disp: arcadeCtx.getDisplayName(name),
      nick: arcadeCtx.getNickname(name),
      sm,
      sne,
      xp,
      level: lvlInfo.level,
      itemsCount,
      wins: Number(lb.wins) || 0,
      bestSleigh3d: Number(lb.bestSleigh3d) || 0,
      bestSurfers3d: Number(lb.bestSurfers3d) || 0
    };
  });

  if (totalsEl) {
    totalsEl.innerHTML = `
      <div class="leaderboard-total-chip">
        <span class="lb-tot-lbl">Klassens Total Sne</span>
        <strong class="lb-tot-val" style="color: var(--ice-light);">❄️ ${totalClassSne.toLocaleString("da-DK")} Sne</strong>
      </div>
      <div class="leaderboard-total-chip">
        <span class="lb-tot-lbl">Klassens Total XP</span>
        <strong class="lb-tot-val" style="color: var(--gold-light);">⭐ ${totalClassXp.toLocaleString("da-DK")} XP</strong>
      </div>
      <div class="leaderboard-total-chip">
        <span class="lb-tot-lbl">Samlede ting i klassen</span>
        <strong class="lb-tot-val" style="color: var(--emerald-light);">👕 ${totalClassItems.toLocaleString("da-DK")} ting</strong>
      </div>
    `;
  }

  const sorted = [...merged].sort((a, b) => {
    if (activeLeaderboardSort === "xp") {
      if (b.xp !== a.xp) return b.xp - a.xp;
      return b.sne - a.sne;
    }
    if (activeLeaderboardSort === "items") {
      if (b.itemsCount !== a.itemsCount) return b.itemsCount - a.itemsCount;
      return b.sne - a.sne;
    }
    if (activeLeaderboardSort === "games") {
      if (b.wins !== a.wins) return b.wins - a.wins;
      const gDiff = (b.bestSleigh3d + b.bestSurfers3d) - (a.bestSleigh3d + a.bestSurfers3d);
      if (gDiff !== 0) return gDiff;
      return b.sne - a.sne;
    }
    // Default: Mest Sne
    if (b.sne !== a.sne) return b.sne - a.sne;
    return b.xp - a.xp;
  });

  const getInitials = (str) => {
    const parts = String(str || "N").trim().split(/\s+/);
    return parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : String(str || "N").slice(0, 2).toUpperCase();
  };

  const renderMiniSvg = (row, size) =>
    typeof arcadeCtx.renderAvatarSvg === "function" ? arcadeCtx.renderAvatarSvg(row.sm, size, getInitials(row.disp)) : "";

  const formatPodiumMetric = (row) => {
    if (activeLeaderboardSort === "xp") return `Lvl ${row.level} • ${row.xp.toLocaleString("da-DK")} XP`;
    if (activeLeaderboardSort === "items") return `${row.itemsCount} ting • ${row.sne} Sne`;
    if (activeLeaderboardSort === "games") return `${row.wins} sejre • ${Math.max(row.bestSleigh3d, row.bestSurfers3d)}p PR`;
    return `❄️ ${row.sne.toLocaleString("da-DK")} Sne`;
  };

  const medals = ["🥇", "🥈", "🥉"];
  podiumEl.innerHTML = sorted
    .slice(0, 3)
    .map((p, i) => `
      <div class="podium-minimal ${i === 0 ? "podium-first" : ""}">
        <div style="font-size:1.35rem; margin-bottom:2px;">${medals[i]}</div>
        <div style="display:flex; justify-content:center; margin-bottom:2px;">${renderMiniSvg(p, 46)}</div>
        <div style="font-weight:900; font-size:0.88rem; line-height:1.2;">${escapeHtml(p.disp)}</div>
        ${p.nick ? `<div style="font-size:0.68rem; color:var(--gold-light); font-weight:700;">"${escapeHtml(p.nick)}"</div>` : ""}
        <div style="font-size:0.78rem; font-weight:800; color:var(--emerald-light); margin-top:3px;">${formatPodiumMetric(p)}</div>
      </div>
    `)
    .join("");

  tbody.innerHTML = sorted
    .map((row, idx) => {
      const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`;
      const isMe = row.name === myName;
      const badges = [];
      if (row.wins) badges.push(`🏆 ${row.wins}`);
      if (row.bestSleigh3d) badges.push(`🛷 ${row.bestSleigh3d}p`);
      if (row.bestSurfers3d) badges.push(`🎅 ${row.bestSurfers3d}p`);

      return `
        <tr style="${isMe ? "background: rgba(56, 189, 248, 0.1);" : ""}">
          <td><strong>${medal}</strong></td>
          <td>
            <div style="display:flex; align-items:center; gap:8px;">
              <div style="flex-shrink:0;">${renderMiniSvg(row, 30)}</div>
              <div>
                <strong>${escapeHtml(row.disp)}${isMe ? " (Dig)" : ""}</strong>
                ${row.nick ? `<span style="display:block; font-size:0.7rem; color:var(--gold-light);">"${escapeHtml(row.nick)}"</span>` : ""}
              </div>
            </div>
          </td>
          <td><span style="color:var(--ice-light); font-weight:800; white-space:nowrap;">${row.sne.toLocaleString("da-DK")} Sne</span></td>
          <td><span style="color:var(--gold-light); font-weight:800; white-space:nowrap;">Lvl ${row.level}</span> <span style="font-size:0.74rem; color:var(--text-muted);">(${row.xp} XP)</span></td>
          <td style="font-size:0.76rem; color:var(--text-muted);">${badges.join(" • ") || `${row.itemsCount} ting`}</td>
        </tr>
      `;
    })
    .join("");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
