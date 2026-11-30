// ============================================================================
// 🎮 NISSE-ARKADEN: LIVE SAMTIDIG MULTIPLAYER + 3 ACTION-MINIGAMES
// ============================================================================
import { playSound } from "./sound.js";

const LOCAL_CHALLENGES_KEY = "nisse_local_challenges_v3";
const LOCAL_LEADERBOARD_KEY = "nisse_local_leaderboard_v3";
const LOCAL_LIVE_ROOMS_KEY = "nisse_local_live_rooms_v1";

export const GAME_META = {
  snowball: {
    id: "snowball",
    title: "🎯 Snebold-Frenzy DX",
    unit: "point",
    higherIsBetter: true,
    formatScore: (s) => `${s} point`
  },
  sleigh: {
    id: "sleigh",
    title: "🛷 Julekane Tag-Ræs",
    unit: "point",
    higherIsBetter: true,
    formatScore: (s) => `${s} point`
  },
  bomb: {
    id: "bomb",
    title: "💣 Den Tikkende Pakke",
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
  getDisplayName: (name) => name,
  getNickname: () => "",
  triggerConfetti: () => {},
  navigateToPage: () => {}
};

let activeCleanup = null;
let liveRoomsUnsubscribe = null;
let activeRoomUnsubscribe = null;
let currentLiveRoomId = null;

export function initArcadeSystem(contextCallbacks) {
  arcadeCtx = { ...arcadeCtx, ...contextCallbacks };

  // 1v1 challenge creation
  document.getElementById("startChallengeBtn").addEventListener("click", handleCreateChallengeClick);
  document.getElementById("refreshChallengesBtn").addEventListener("click", () => {
    playSound("pop");
    refreshArcadeData();
  });
  document.getElementById("closeMinigameModalBtn").addEventListener("click", closeMinigameModal);

  // Live Multiplayer Room creation
  document.getElementById("createLiveRoomBtn").addEventListener("click", () => {
    const gameId = document.getElementById("liveRoomGameSelect").value;
    createAndJoinLiveRoom(gameId);
  });

  // Solo play buttons
  document.querySelectorAll("[data-play-solo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("pop");
      const gameId = btn.getAttribute("data-play-solo");
      launchMinigame({ gameId, mode: "solo" });
    });
  });

  // Host Live Room buttons on game cards
  document.querySelectorAll("[data-host-live]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("pop");
      const gameId = btn.getAttribute("data-host-live");
      createAndJoinLiveRoom(gameId);
    });
  });

  // Arcade Bottom Sub-tabs (Leaderboard vs 1v1 Duels)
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

  // Delegate challenge accept & live room join clicks
  document.getElementById("incomingChallengesList").addEventListener("click", handleChallengeListClick);
  document.getElementById("recentChallengesList").addEventListener("click", handleChallengeListClick);
  document.getElementById("liveRoomsContainer").addEventListener("click", handleLiveRoomsContainerClick);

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
        challengerScore: 42,
        opponentScore: null,
        status: "pending",
        winner: null,
        createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString()
      },
      {
        id: "demo_ch_2",
        gameId: "bomb",
        challenger: "Mikkel",
        opponent: "Anders",
        challengerScore: 27,
        opponentScore: null,
        status: "pending",
        winner: null,
        createdAt: new Date(Date.now() - 1000 * 60 * 40).toISOString()
      }
    ];
    localStorage.setItem(LOCAL_CHALLENGES_KEY, JSON.stringify(sampleChallenges));
  }

  if (!localStorage.getItem(LOCAL_LEADERBOARD_KEY)) {
    const sampleBoard = {
      Freja: { name: "Freja", wins: 3, bestSnowball: 48, bestSleigh: 36, bestBomb: 30 },
      Sofie: { name: "Sofie", wins: 2, bestSnowball: 39, bestSleigh: 41, bestBomb: 24 },
      Mikkel: { name: "Mikkel", wins: 1, bestSnowball: 35, bestSleigh: 28, bestBomb: 27 },
      Anders: { name: "Anders", wins: 1, bestSnowball: 34, bestSleigh: 32, bestBomb: 21 }
    };
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(sampleBoard));
  }
}

export async function refreshArcadeData() {
  const user = arcadeCtx.getCurrentUser();
  if (!user) return;

  populateOpponentDropdown();
  subscribeToLiveRooms();

  const [challenges, leaderboard] = await Promise.all([
    fetchAllChallenges(),
    fetchLeaderboard()
  ]);

  renderChallengesHierarchy(challenges, user.name);
  renderLeaderboardAndPodium(leaderboard, user.name);
}

export function openChallengeForPerson(opponentName) {
  // Switch bottom tab to Duels and preselect opponent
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

  if (others.includes(currentVal)) {
    select.value = currentVal;
  }
}

// ============================================================================
// 🔴 LIVE SIMULTANEOUS MULTIPLAYER ROOMS (Real-time Firestore onSnapshot!)
// ============================================================================
function subscribeToLiveRooms() {
  if (liveRoomsUnsubscribe) return;

  if (arcadeCtx.isFirebase()) {
    try {
      const db = arcadeCtx.getDb();
      const { collection, onSnapshot } = arcadeCtx.getFirestoreApi();
      liveRoomsUnsubscribe = onSnapshot(collection(db, "nisse_live_rooms"), (snap) => {
        const now = Date.now();
        const rooms = [];
        snap.forEach((d) => {
          const data = d.data();
          // Show rooms created in the last 15 minutes that are waiting or playing
          const ageMs = now - (data.createdAtMs || 0);
          if (ageMs < 15 * 60 * 1000 && (data.status === "waiting" || data.status === "playing")) {
            rooms.push({ id: d.id, ...data });
          }
        });
        renderLiveRoomsList(rooms);
      });
    } catch (e) {
      console.warn("Live rooms listener fejl:", e);
    }
  } else {
    const raw = localStorage.getItem(LOCAL_LIVE_ROOMS_KEY);
    const rooms = raw ? JSON.parse(raw) : [];
    renderLiveRoomsList(rooms.filter((r) => r.status === "waiting" || r.status === "playing"));
  }
}

function renderLiveRoomsList(rooms) {
  const container = document.getElementById("liveRoomsContainer");
  if (!container) return;

  if (!rooms.length) {
    container.innerHTML = `
      <div style="background: rgba(0,0,0,0.28); border: 1px dashed rgba(255,255,255,0.18); border-radius: 14px; padding: 14px 18px; font-size: 0.86rem; color: var(--text-muted); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
        <span>✨ Ingen åbne Live-Rum lige nu – klik på <strong>"🔴 Opret Live Multiplayer-Rum"</strong> for at samle klassen!</span>
      </div>
    `;
    return;
  }

  container.innerHTML = rooms
    .map((room) => {
      const meta = GAME_META[room.gameId] || GAME_META.snowball;
      const hostDisp = arcadeCtx.getDisplayName(room.host);
      const playersList = Object.keys(room.players || {}).map((p) => arcadeCtx.getDisplayName(p));
      const isWaiting = room.status === "waiting";

      return `
        <div class="live-room-card">
          <div>
            <div style="font-size: 0.74rem; font-weight: 900; color: ${isWaiting ? "var(--gold-light)" : "#34d399"}; text-transform: uppercase;">
              ${isWaiting ? "🟢 ÅBENT LIVE-RUM (VENTER PÅ SPILLERE)" : "🔥 SPIL I GANG LIGE NU"} • ${escapeHtml(meta.title)}
            </div>
            <div style="font-size: 1rem; font-weight: 800; margin-top: 2px;">
              Vært: <strong>${escapeHtml(hostDisp)}</strong> • Spillere klar (${playersList.length}): ${escapeHtml(playersList.join(", "))}
            </div>
          </div>
          ${
            isWaiting
              ? `<button type="button" class="btn btn-gold btn-sm" data-join-live-room="${escapeHtml(room.id)}">
                   ⚡ Deltag i Live-Rum!
                 </button>`
              : `<span style="font-size: 0.8rem; font-weight: 800; color: var(--emerald-light);">Spiller nu...</span>`
          }
        </div>
      `;
    })
    .join("");
}

async function handleLiveRoomsContainerClick(e) {
  const btn = e.target.closest("[data-join-live-room]");
  if (!btn) return;
  playSound("pop");
  const roomId = btn.getAttribute("data-join-live-room");
  await joinExistingLiveRoom(roomId);
}

async function createAndJoinLiveRoom(gameId) {
  const user = arcadeCtx.getCurrentUser();
  if (!user) return;
  playSound("reveal");

  const roomId = "live_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
  const newRoom = {
    id: roomId,
    gameId,
    host: user.name,
    status: "waiting", // "waiting" | "playing" | "finished"
    createdAtMs: Date.now(),
    players: {
      [user.name]: {
        name: user.name,
        score: 0,
        finished: false
      }
    }
  };

  if (arcadeCtx.isFirebase()) {
    const db = arcadeCtx.getDb();
    const { doc, setDoc } = arcadeCtx.getFirestoreApi();
    await setDoc(doc(db, "nisse_live_rooms", roomId), newRoom);
  } else {
    // In local demo mode, add 2 simulated classmates so the user can test live multiplayer immediately!
    newRoom.players["Freja"] = { name: "Freja", score: 0, finished: false, isBot: true };
    newRoom.players["Mikkel"] = { name: "Mikkel", score: 0, finished: false, isBot: true };
    localStorage.setItem(LOCAL_LIVE_ROOMS_KEY, JSON.stringify([newRoom]));
  }

  openLiveRoomLobbyModal(roomId);
}

async function joinExistingLiveRoom(roomId) {
  const user = arcadeCtx.getCurrentUser();
  if (!user) return;

  if (arcadeCtx.isFirebase()) {
    const db = arcadeCtx.getDb();
    const { doc, setDoc } = arcadeCtx.getFirestoreApi();
    await setDoc(
      doc(db, "nisse_live_rooms", roomId),
      {
        players: {
          [user.name]: {
            name: user.name,
            score: 0,
            finished: false
          }
        }
      },
      { merge: true }
    );
  }

  openLiveRoomLobbyModal(roomId);
}

function openLiveRoomLobbyModal(roomId) {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  if (activeRoomUnsubscribe) {
    activeRoomUnsubscribe();
    activeRoomUnsubscribe = null;
  }

  currentLiveRoomId = roomId;
  const user = arcadeCtx.getCurrentUser();
  const modal = document.getElementById("minigameModal");
  const badgeEl = document.getElementById("activeGameModeBadge");
  const titleEl = document.getElementById("activeGameTitle");
  const stageEl = document.getElementById("activeGameStage");
  const tickerEl = document.getElementById("liveInGameScoreboard");

  modal.classList.remove("hidden");
  tickerEl.classList.add("hidden");
  badgeEl.textContent = "🔴 LIVE MULTIPLAYER LOBBY";
  titleEl.textContent = "Venter på spillere...";

  let hasStartedLocalGame = false;

  const handleRoomSnapshot = (roomData) => {
    if (!roomData) return;
    const meta = GAME_META[roomData.gameId] || GAME_META.snowball;
    titleEl.textContent = meta.title;

    // Update live in-game scoreboard ticker whenever scores change!
    renderInGameLiveTicker(roomData);

    if (roomData.status === "waiting" && !hasStartedLocalGame) {
      const players = Object.values(roomData.players || {});
      const isHost = roomData.host === user.name;

      stageEl.innerHTML = `
        <div style="text-align: center; padding: 18px 10px;">
          <div style="font-size: 2.8rem; margin-bottom: 8px;">🔴🎅</div>
          <h4 style="font-size: 1.3rem; font-weight: 900; margin-bottom: 6px;">
            Live Multiplayer-Rum er åbent!
          </h4>
          <p style="font-size: 0.88rem; color: var(--text-muted); margin-bottom: 18px;">
            Bed dine klassekammerater gå ind under <strong>🎮 Minigames</strong> og klikke på <strong>"⚡ Deltag i Live-Rum!"</strong>
          </p>

          <div style="background: rgba(0,0,0,0.35); border: 1px solid rgba(251,191,36,0.35); border-radius: 16px; padding: 16px; margin-bottom: 20px;">
            <div style="font-size: 0.76rem; font-weight: 800; color: var(--gold-light); text-transform: uppercase; margin-bottom: 10px;">
              Spillere i rummet lige nu (${players.length}):
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 10px; justify-content: center;">
              ${players
                .map((p) => {
                  const disp = arcadeCtx.getDisplayName(p.name);
                  return `<span style="background: rgba(16,185,129,0.22); border: 1px solid var(--emerald); padding: 6px 14px; border-radius: 999px; font-weight: 800; font-size: 0.9rem;">
                    🎄 ${escapeHtml(disp)} ${p.name === roomData.host ? "👑" : ""}
                  </span>`;
                })
                .join("")}
            </div>
          </div>

          ${
            isHost
              ? `<button type="button" id="hostStartLiveMatchBtn" class="btn btn-gold" style="width: 100%; font-size: 1.05rem; padding: 15px;">
                   🚀 START SPILLET FOR ALLE NU! (${players.length} spillere)
                 </button>`
              : `<div style="padding: 12px; color: var(--gold-light); font-weight: 800;">
                   ⏳ Venter på at værten (${escapeHtml(arcadeCtx.getDisplayName(roomData.host))}) trykker Start...
                 </div>`
          }
        </div>
      `;

      const startBtn = document.getElementById("hostStartLiveMatchBtn");
      if (startBtn) {
        startBtn.addEventListener("click", () => triggerLiveRoomStart(roomId, roomData));
      }
    } else if (roomData.status === "playing" && !hasStartedLocalGame) {
      hasStartedLocalGame = true;
      runCountdownThenStartLiveGame(roomId, roomData);
    }
  };

  if (arcadeCtx.isFirebase()) {
    const db = arcadeCtx.getDb();
    const { doc, onSnapshot } = arcadeCtx.getFirestoreApi();
    activeRoomUnsubscribe = onSnapshot(doc(db, "nisse_live_rooms", roomId), (snap) => {
      if (snap.exists()) handleRoomSnapshot(snap.data());
    });
  } else {
    const raw = localStorage.getItem(LOCAL_LIVE_ROOMS_KEY);
    const rooms = raw ? JSON.parse(raw) : [];
    const found = rooms.find((r) => r.id === roomId);
    if (found) handleRoomSnapshot(found);
  }
}

async function triggerLiveRoomStart(roomId, roomData) {
  playSound("reveal");
  if (arcadeCtx.isFirebase()) {
    const db = arcadeCtx.getDb();
    const { doc, setDoc } = arcadeCtx.getFirestoreApi();
    await setDoc(
      doc(db, "nisse_live_rooms", roomId),
      { status: "playing", startedAtMs: Date.now() },
      { merge: true }
    );
  } else {
    roomData.status = "playing";
    localStorage.setItem(LOCAL_LIVE_ROOMS_KEY, JSON.stringify([roomData]));
    runCountdownThenStartLiveGame(roomId, roomData);
  }
}

function renderInGameLiveTicker(roomData) {
  const tickerEl = document.getElementById("liveInGameScoreboard");
  if (!tickerEl || !roomData || !roomData.players) return;

  const sortedPlayers = Object.values(roomData.players).sort((a, b) => (b.score || 0) - (a.score || 0));
  tickerEl.innerHTML = sortedPlayers
    .map((p, idx) => {
      const disp = arcadeCtx.getDisplayName(p.name);
      const crown = idx === 0 ? "👑" : `${idx + 1}.`;
      return `
        <div class="live-player-pill">
          <span>${crown} ${escapeHtml(disp)}:</span>
          <strong style="color: var(--gold-light);">${p.score || 0}p</strong>
          ${p.finished ? "🏁" : ""}
        </div>
      `;
    })
    .join("");
}

function runCountdownThenStartLiveGame(roomId, roomData) {
  const stageEl = document.getElementById("activeGameStage");
  const tickerEl = document.getElementById("liveInGameScoreboard");
  tickerEl.classList.remove("hidden");
  renderInGameLiveTicker(roomData);

  let count = 3;
  playSound("pop");
  stageEl.innerHTML = `
    <div style="height: 240px; display: flex; flex-direction: column; align-items: center; justify-content: center;">
      <div style="font-size: 0.9rem; font-weight: 800; color: var(--gold-light); text-transform: uppercase;">GØR DIG KLAR!</div>
      <div id="liveCountdownBig" style="font-size: 5rem; font-weight: 900; color: #fff;">3</div>
    </div>
  `;

  const countInterval = setInterval(() => {
    count -= 1;
    const bigEl = document.getElementById("liveCountdownBig");
    if (count > 0) {
      playSound("pop");
      if (bigEl) bigEl.textContent = String(count);
    } else {
      clearInterval(countInterval);
      playSound("win");
      startLiveGameplayInstance(roomId, roomData);
    }
  }, 850);
}

function startLiveGameplayInstance(roomId, roomData) {
  const user = arcadeCtx.getCurrentUser();
  const stageEl = document.getElementById("activeGameStage");

  // Push live score updates during gameplay (throttled)
  let lastPushedScore = 0;
  let botInterval = null;

  if (!arcadeCtx.isFirebase()) {
    // Simulate live classmate scores in local demo mode
    botInterval = setInterval(() => {
      Object.values(roomData.players).forEach((p) => {
        if (p.isBot && !p.finished && Math.random() < 0.65) {
          p.score += Math.floor(1 + Math.random() * 4);
        }
      });
      renderInGameLiveTicker(roomData);
    }, 1400);
  }

  const onLiveScoreChange = async (newScore) => {
    if (!user || newScore === lastPushedScore) return;
    lastPushedScore = newScore;

    if (arcadeCtx.isFirebase()) {
      try {
        const db = arcadeCtx.getDb();
        const { doc, setDoc } = arcadeCtx.getFirestoreApi();
        await setDoc(
          doc(db, "nisse_live_rooms", roomId),
          {
            players: {
              [user.name]: { name: user.name, score: newScore, finished: false }
            }
          },
          { merge: true }
        );
      } catch (_) {}
    } else {
      roomData.players[user.name].score = newScore;
      renderInGameLiveTicker(roomData);
    }
  };

  const onLiveGameFinished = async (finalScore) => {
    if (botInterval) clearInterval(botInterval);
    await recordLeaderboardScore(user.name, roomData.gameId, finalScore, false);

    if (arcadeCtx.isFirebase()) {
      try {
        const db = arcadeCtx.getDb();
        const { doc, setDoc } = arcadeCtx.getFirestoreApi();
        await setDoc(
          doc(db, "nisse_live_rooms", roomId),
          {
            status: "finished",
            players: {
              [user.name]: { name: user.name, score: finalScore, finished: true }
            }
          },
          { merge: true }
        );
      } catch (_) {}
    } else {
      roomData.players[user.name].score = finalScore;
      roomData.players[user.name].finished = true;
      Object.values(roomData.players).forEach((p) => (p.finished = true));
      renderInGameLiveTicker(roomData);
    }

    playSound("win");
    arcadeCtx.triggerConfetti();

    stageEl.innerHTML = `
      <div style="text-align: center; padding: 22px 12px;">
        <div style="font-size: 3.2rem; margin-bottom: 8px;">🏆🔴</div>
        <h4 style="font-size: 1.4rem; font-weight: 900; margin-bottom: 6px;">
          Live Kamp Afsluttet! Du fik ${finalScore} point!
        </h4>
        <p style="color: var(--text-muted); margin-bottom: 16px;">
          Se live-stillingen mellem alle spillere i bjælken lige ovenover!
        </p>
        <button type="button" class="btn btn-gold" id="finishModalCloseBtn">Tilbage til Arkaden</button>
      </div>
    `;
    const closeBtn = document.getElementById("finishModalCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeMinigameModal);
    await refreshArcadeData();
  };

  if (roomData.gameId === "snowball") {
    activeCleanup = startSnowballFrenzyGame(stageEl, onLiveGameFinished, onLiveScoreChange);
  } else if (roomData.gameId === "sleigh") {
    activeCleanup = startSleighRunnerGame(stageEl, onLiveGameFinished, onLiveScoreChange);
  } else {
    activeCleanup = startTickingBombGame(stageEl, onLiveGameFinished, onLiveScoreChange);
  }
}

// ============================================================================
// FIRESTORE & LOCAL CHALLENGE / LEADERBOARD STORAGE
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
    } catch (e) {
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
        : { name: playerName, wins: 0, bestSnowball: 0, bestSleigh: 0, bestBomb: 0 };

      const next = applyScoreToEntry(existing, gameId, score, addWin);
      await setDoc(ref, next, { merge: true });
    } catch (e) {}
  } else {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const existing = map[playerName] || {
      name: playerName,
      wins: 0,
      bestSnowball: 0,
      bestSleigh: 0,
      bestBomb: 0
    };
    map[playerName] = applyScoreToEntry(existing, gameId, score, addWin);
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(map));
  }
}

function applyScoreToEntry(entry, gameId, score, addWin) {
  const next = { ...entry };
  if (addWin) next.wins = (next.wins || 0) + 1;
  if (score !== null && score !== undefined) {
    if (gameId === "snowball") next.bestSnowball = Math.max(next.bestSnowball || 0, score);
    else if (gameId === "sleigh") next.bestSleigh = Math.max(next.bestSleigh || 0, score);
    else if (gameId === "bomb") next.bestBomb = Math.max(next.bestBomb || 0, score);
  }
  return next;
}

// ============================================================================
// RENDER CHALLENGES & LEADERBOARD
// ============================================================================
function renderChallengesHierarchy(challenges, myName) {
  const incomingEl = document.getElementById("incomingChallengesList");
  const recentEl = document.getElementById("recentChallengesList");
  const headerAlert = document.getElementById("headerChallengeAlert");
  const tabCountEl = document.getElementById("arcadeDuelsTabCount");

  const incomingPending = challenges.filter(
    (c) => c.status === "pending" && c.opponent === myName
  );

  if (tabCountEl) tabCountEl.textContent = incomingPending.length;

  if (incomingPending.length > 0) {
    headerAlert.textContent = incomingPending.length;
    headerAlert.classList.remove("hidden");
  } else {
    headerAlert.classList.add("hidden");
  }

  if (!incomingPending.length) {
    incomingEl.innerHTML = `
      <div style="padding: 14px; border-radius: 12px; background: rgba(5,14,10,0.45); border: 1px dashed rgba(255,255,255,0.14); color: var(--text-muted); font-size: 0.85rem;">
        ✨ Ingen ventende 1v1 udfordringer lige nu.
      </div>
    `;
  } else {
    incomingEl.innerHTML = incomingPending
      .map((c) => {
        const meta = GAME_META[c.gameId] || GAME_META.snowball;
        const challengerDisp = arcadeCtx.getDisplayName(c.challenger);
        return `
          <div class="challenge-item incoming-hot">
            <div>
              <div style="font-size: 0.72rem; font-weight: 900; color: var(--gold-light); text-transform: uppercase;">
                🔥 ${escapeHtml(meta.title)}
              </div>
              <div style="font-size: 0.92rem; font-weight: 700; margin-top: 2px;">
                <strong>${escapeHtml(challengerDisp)}</strong> fik <strong>${meta.formatScore(c.challengerScore)}</strong>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-gold btn-sm"
              data-accept-challenge="${escapeHtml(c.id)}"
            >
              ⚔️ Spil Duel!
            </button>
          </div>
        `;
      })
      .join("");
  }

  const othersAndHistory = challenges.filter(
    (c) => !(c.status === "pending" && c.opponent === myName)
  );

  if (!othersAndHistory.length) {
    recentEl.innerHTML = `
      <div style="padding: 14px; color: var(--text-muted); font-size: 0.85rem;">
        Ingen afsluttede dueller endnu.
      </div>
    `;
    return;
  }

  recentEl.innerHTML = othersAndHistory
    .slice(0, 8)
    .map((c) => {
      const meta = GAME_META[c.gameId] || GAME_META.snowball;
      const chDisp = arcadeCtx.getDisplayName(c.challenger);
      const opDisp = arcadeCtx.getDisplayName(c.opponent);

      if (c.status === "pending") {
        return `
          <div class="challenge-item">
            <div>
              <div style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted);">
                ⏳ Afventer ${escapeHtml(opDisp)} • ${escapeHtml(meta.title)}
              </div>
              <div style="font-size: 0.86rem; margin-top: 2px;">
                <strong>${escapeHtml(chDisp)}</strong> fik <strong>${meta.formatScore(c.challengerScore)}</strong>
              </div>
            </div>
            <span style="font-size: 0.75rem; color: var(--gold-light); font-weight: 700;">Venter</span>
          </div>
        `;
      }

      const winnerDisp = c.winner === "Uafgjort" ? "Uafgjort" : arcadeCtx.getDisplayName(c.winner);
      const wonByMe = c.winner === myName;

      return `
        <div class="challenge-item">
          <div>
            <div style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted);">
              🏁 ${escapeHtml(meta.title)}
            </div>
            <div style="font-size: 0.86rem; margin-top: 2px;">
              <strong>${escapeHtml(chDisp)}</strong> (${c.challengerScore}p) vs.
              <strong>${escapeHtml(opDisp)}</strong> (${c.opponentScore}p)
            </div>
          </div>
          <span style="font-size: 0.8rem; font-weight: 800; color: ${wonByMe ? "var(--emerald-light)" : "var(--gold-light)"};">
            🏆 ${escapeHtml(winnerDisp)}
          </span>
        </div>
      `;
    })
    .join("");
}

function renderLeaderboardAndPodium(entries, myName) {
  const tbody = document.getElementById("leaderboardBody");
  const podiumEl = document.getElementById("leaderboardPodium");

  const myEntry = entries.find((e) => e.name === myName);
  const prSnow = document.getElementById("prBadgeSnowball");
  const prSleigh = document.getElementById("prBadgeSleigh");
  const prBomb = document.getElementById("prBadgeBomb");

  if (prSnow) prSnow.textContent = myEntry && myEntry.bestSnowball ? `Din PR: ${myEntry.bestSnowball}p` : "Din PR: -";
  if (prSleigh) prSleigh.textContent = myEntry && myEntry.bestSleigh ? `Din PR: ${myEntry.bestSleigh}p` : "Din PR: -";
  if (prBomb) prBomb.textContent = myEntry && myEntry.bestBomb ? `Din PR: ${myEntry.bestBomb}p` : "Din PR: -";

  if (!entries.length) {
    podiumEl.innerHTML = "";
    tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">Ingen rekorder endnu!</td></tr>`;
    return;
  }

  const sorted = [...entries].sort((a, b) => {
    const winDiff = (b.wins || 0) - (a.wins || 0);
    if (winDiff !== 0) return winDiff;
    return (b.bestSnowball || 0) - (a.bestSnowball || 0);
  });

  const top3 = sorted.slice(0, 3);
  const medals = ["🥇", "🥈", "🥉"];
  podiumEl.innerHTML = top3
    .map((p, i) => {
      const disp = arcadeCtx.getDisplayName(p.name);
      const nick = arcadeCtx.getNickname(p.name);
      return `
        <div class="podium-box ${i === 0 ? "podium-1" : ""}">
          <div style="font-size: 1.6rem;">${medals[i]}</div>
          <div style="font-weight: 900; font-size: 0.94rem; margin-top: 2px;">
            ${escapeHtml(disp)}
          </div>
          ${nick ? `<div style="font-size: 0.72rem; color: var(--gold-light); font-weight: 700;">"${escapeHtml(nick)}"</div>` : ""}
          <div style="font-size: 0.8rem; font-weight: 800; color: var(--emerald-light); margin-top: 4px;">
            ${p.wins || 0} sejre
          </div>
        </div>
      `;
    })
    .join("");

  tbody.innerHTML = sorted
    .slice(0, 14)
    .map((row, idx) => {
      const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`;
      const disp = arcadeCtx.getDisplayName(row.name);
      const nick = arcadeCtx.getNickname(row.name);
      const badges = [];
      if (row.bestSnowball) badges.push(`🎯 ${row.bestSnowball}p`);
      if (row.bestSleigh) badges.push(`🛷 ${row.bestSleigh}p`);
      if (row.bestBomb) badges.push(`💣 ${row.bestBomb}p`);

      return `
        <tr>
          <td><strong>${medal}</strong></td>
          <td>
            <strong>${escapeHtml(disp)}</strong>
            ${nick ? `<span style="display: block; font-size: 0.72rem; color: var(--gold-light);">"${escapeHtml(nick)}"</span>` : ""}
          </td>
          <td><span style="color: var(--gold-light); font-weight: 800;">${row.wins || 0}</span></td>
          <td style="font-size: 0.8rem; color: var(--text-muted);">${badges.join(" • ") || "-"}</td>
        </tr>
      `;
    })
    .join("");
}

// ============================================================================
// SOLO & 1v1 CHALLENGE LAUNCHER
// ============================================================================
function handleCreateChallengeClick() {
  const user = arcadeCtx.getCurrentUser();
  if (!user) return;

  const opponent = document.getElementById("challengeOpponentSelect").value;
  const gameId = document.getElementById("challengeGameSelect").value;

  if (!opponent) {
    playSound("miss");
    alert("Vælg først hvilken klassekammerat du vil udfordre!");
    return;
  }

  playSound("pop");
  launchMinigame({ gameId, mode: "create_challenge", opponent });
}

async function handleChallengeListClick(e) {
  const btn = e.target.closest("[data-accept-challenge]");
  if (!btn) return;

  playSound("pop");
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
  const tickerEl = document.getElementById("liveInGameScoreboard");

  tickerEl.classList.add("hidden");
  titleEl.textContent = meta.title;

  if (config.mode === "create_challenge") {
    const oppDisp = arcadeCtx.getDisplayName(config.opponent);
    badgeEl.textContent = `⚔️ UDFORDRING MOD ${oppDisp.toUpperCase()}`;
  } else if (config.mode === "respond_challenge") {
    const chDisp = arcadeCtx.getDisplayName(config.challenge.challenger);
    badgeEl.textContent = `🔥 DUEL MOD ${chDisp.toUpperCase()} (SLÅ ${meta.formatScore(config.challenge.challengerScore)})`;
  } else {
    badgeEl.textContent = "🎮 SOLO & HIGHSCORE";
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
      playSound("win");
      arcadeCtx.triggerConfetti();

      const oppDisp = arcadeCtx.getDisplayName(config.opponent);
      resultHtml = `
        <div style="text-align: center; padding: 22px 12px;">
          <div style="font-size: 3rem; margin-bottom: 8px;">📨🔥</div>
          <h4 style="font-size: 1.35rem; font-weight: 900; margin-bottom: 6px;">
            Du fik ${meta.formatScore(finalScore)}!
          </h4>
          <p style="color: var(--text-muted); margin-bottom: 18px;">
            Udfordringen er sendt til <strong>${escapeHtml(oppDisp)}</strong>!
          </p>
          <button type="button" class="btn btn-gold" id="finishModalCloseBtn">Tilbage til Arkaden</button>
        </div>
      `;
    } else if (config.mode === "respond_challenge") {
      const updated = await completeChallengeRecord(config.challenge, finalScore);
      const didWin = updated.winner === user.name;
      if (didWin) {
        playSound("win");
        arcadeCtx.triggerConfetti();
      } else {
        playSound("miss");
      }

      const chDisp = arcadeCtx.getDisplayName(config.challenge.challenger);
      const winDisp = updated.winner === "Uafgjort" ? "Uafgjort" : arcadeCtx.getDisplayName(updated.winner);

      resultHtml = `
        <div style="text-align: center; padding: 22px 12px;">
          <div style="font-size: 3.2rem; margin-bottom: 8px;">${didWin ? "🏆🎉" : "⛄"}</div>
          <h4 style="font-size: 1.4rem; font-weight: 900; margin-bottom: 6px;">
            ${didWin ? "DU VANDT DUELLEN!" : `Vinder: ${escapeHtml(winDisp)}`}
          </h4>
          <p style="color: var(--text-muted); margin-bottom: 18px;">
            Din score: <strong>${meta.formatScore(finalScore)}</strong> •
            ${escapeHtml(chDisp)}s score: <strong>${meta.formatScore(config.challenge.challengerScore)}</strong>
          </p>
          <button type="button" class="btn btn-gold" id="finishModalCloseBtn">Se Ranglisten</button>
        </div>
      `;
    } else {
      playSound("win");
      arcadeCtx.triggerConfetti();
      resultHtml = `
        <div style="text-align: center; padding: 22px 12px;">
          <div style="font-size: 3rem; margin-bottom: 8px;">🎄⭐</div>
          <h4 style="font-size: 1.35rem; font-weight: 900; margin-bottom: 6px;">
            Resultat: ${meta.formatScore(finalScore)}!
          </h4>
          <p style="color: var(--text-muted); margin-bottom: 18px;">
            Din score er gemt på Klassens Nisse-Rangliste!
          </p>
          <div style="display: flex; gap: 10px; justify-content: center;">
            <button type="button" class="btn btn-primary" id="playAgainModalBtn">🔄 Spil igen</button>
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
    activeCleanup = startSnowballFrenzyGame(stageEl, onGameFinished);
  } else if (config.gameId === "sleigh") {
    activeCleanup = startSleighRunnerGame(stageEl, onGameFinished);
  } else {
    activeCleanup = startTickingBombGame(stageEl, onGameFinished);
  }
}

function closeMinigameModal() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  if (activeRoomUnsubscribe) {
    activeRoomUnsubscribe();
    activeRoomUnsubscribe = null;
  }
  currentLiveRoomId = null;
  document.getElementById("minigameModal").classList.add("hidden");
  document.getElementById("gameStatCenter").textContent = "";
  refreshArcadeData();
}

// ============================================================================
// 🎯 SPIL 1: SNEBOLD-FRENZY DX (Combo-Multiplier, Boss-Nisse & Frys-Tiden!)
// ============================================================================
function startSnowballFrenzyGame(stageEl, onFinish, onLiveScore = null) {
  let score = 0;
  let combo = 1;
  let streak = 0;
  let timeLeft = 22;
  let activeHole = -1;
  let activeType = "elf"; // "elf" | "gold" | "clock" | "boss" | "reindeer"
  let bossHp = 0;
  let popTimeout = null;
  let gameTimer = null;
  let finished = false;

  const statLeft = document.getElementById("gameStatLeft");
  const statCenter = document.getElementById("gameStatCenter");
  const statRight = document.getElementById("gameStatRight");

  const updateHud = () => {
    statLeft.textContent = `Point: ${score}`;
    statCenter.textContent = combo > 1 ? `🔥 ${combo}x COMBO!` : "";
    statRight.textContent = `Tid: ${timeLeft}s`;
    if (onLiveScore) onLiveScore(score);
  };
  updateHud();

  stageEl.innerHTML = `
    <p style="font-size: 0.82rem; color: var(--text-muted); text-align: center; margin-bottom: 6px;">
      🎅 +1p | 🌟 +3p | ⏱️ +3 sek | 👑 Boss-Nisse (Klik 3x = +10p!) | 🦌 Rudolf (-4p & mister combo!)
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
    const targetEl = document.getElementById(`holeTarget_${nextIdx}`);
    if (roll < 0.12) {
      activeType = "boss";
      bossHp = 3;
      targetEl.textContent = "👑";
    } else if (roll < 0.24) {
      activeType = "clock";
      targetEl.textContent = "⏱️";
    } else if (roll < 0.42) {
      activeType = "gold";
      targetEl.textContent = "🌟";
    } else if (roll < 0.57) {
      activeType = "reindeer";
      targetEl.textContent = "🦌";
    } else {
      activeType = "elf";
      targetEl.textContent = "🎅";
    }

    holes[nextIdx].classList.add("up");
    const stayTime = activeType === "boss" ? 1350 : Math.max(460, 840 - score * 4);
    popTimeout = setTimeout(popNext, stayTime);
  }

  grid.addEventListener("pointerdown", (e) => {
    const hole = e.target.closest(".snow-hole");
    if (!hole || finished) return;
    const idx = Number(hole.getAttribute("data-hole"));
    if (idx !== activeHole || !hole.classList.contains("up")) return;

    hole.classList.add("bonked");
    setTimeout(() => hole.classList.remove("bonked"), 200);

    if (activeType === "boss") {
      bossHp -= 1;
      playSound("hit");
      if (bossHp > 0) {
        score += 2;
        updateHud();
        return; // Boss stays up until 3 hits!
      }
      score += 10 * combo;
      streak += 2;
      playSound("suspect");
    } else if (activeType === "clock") {
      timeLeft += 3;
      score += 2 * combo;
      streak += 1;
      playSound("suspect");
    } else if (activeType === "gold") {
      score += 3 * combo;
      streak += 1;
      playSound("suspect");
    } else if (activeType === "reindeer") {
      score = Math.max(0, score - 4);
      streak = 0;
      combo = 1;
      playSound("miss");
    } else {
      score += 1 * combo;
      streak += 1;
      playSound("hit");
    }

    combo = Math.min(4, 1 + Math.floor(streak / 4));
    hole.classList.remove("up");
    activeHole = -1;
    updateHud();
  });

  popNext();
  gameTimer = setInterval(() => {
    timeLeft -= 1;
    updateHud();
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
// 🛷 SPIL 2: JULEKANE TAG-RÆS (Arcade Rooftop Runner & Chimney Gift Dropper!)
// ============================================================================
function startSleighRunnerGame(stageEl, onFinish, onLiveScore = null) {
  let score = 0;
  let lives = 3;
  let timeLeft = 25;
  let animId = null;
  let timerId = null;
  let finished = false;

  const statLeft = document.getElementById("gameStatLeft");
  const statCenter = document.getElementById("gameStatCenter");
  const statRight = document.getElementById("gameStatRight");

  const updateHud = () => {
    statLeft.textContent = `Point: ${score}`;
    statCenter.textContent = "❤️".repeat(Math.max(0, lives));
    statRight.textContent = `Tid: ${timeLeft}s`;
    if (onLiveScore) onLiveScore(score);
  };
  updateHud();

  stageEl.innerHTML = `
    <p style="font-size: 0.83rem; color: var(--text-muted); text-align: center; margin-bottom: 6px;">
      <strong>Klik / Tryk / Mellemrum</strong> for at flyve opad og kaste en gave (🎁) ned i skorstenene (+5p)! Saml 🌟 (+3p), undgå 🧊!
    </p>
    <canvas id="catcherCanvas" width="560" height="310" style="cursor: pointer;"></canvas>
  `;

  const canvas = document.getElementById("catcherCanvas");
  const ctx = canvas.getContext("2d");

  let sleighY = 120;
  let sleighVy = 0;
  const gravity = 0.34;
  const boost = -6.2;

  const stars = [];
  const chimneys = [];
  const icicles = [];
  const droppedGifts = [];
  let frameCount = 0;

  function flapAndDropGift(e) {
    if (e && e.type === "keydown" && e.code !== "Space" && e.code !== "ArrowUp") return;
    if (e && e.preventDefault) e.preventDefault();
    if (finished) return;

    sleighVy = boost;
    playSound("pop");
    // Also drop a gift downward from the sleigh!
    if (droppedGifts.length < 3) {
      droppedGifts.push({ x: 95, y: sleighY + 16, vy: 4.5 });
    }
  }

  canvas.addEventListener("pointerdown", flapAndDropGift);
  window.addEventListener("keydown", flapAndDropGift);

  function loop() {
    if (finished) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    frameCount++;

    // Spawn Chimneys along bottom rooftops
    if (frameCount % 85 === 0) {
      chimneys.push({
        x: canvas.width + 30,
        w: 48,
        h: 55 + Math.random() * 45,
        hasGift: false
      });
    }

    // Spawn Hanging Icicles at top
    if (frameCount % 110 === 45) {
      icicles.push({
        x: canvas.width + 20,
        y: 32 + Math.random() * 50
      });
    }

    // Spawn Golden Stars in mid-air
    if (frameCount % 55 === 0) {
      stars.push({
        x: canvas.width + 20,
        y: 50 + Math.random() * 170
      });
    }

    // Update Sleigh physics
    sleighVy += gravity;
    sleighY += sleighVy;
    if (sleighY < 26) {
      sleighY = 26;
      sleighVy = 0;
    }
    if (sleighY > canvas.height - 46) {
      sleighY = canvas.height - 46;
      sleighVy = -3;
    }

    // Draw snowy ground line
    ctx.fillStyle = "rgba(226, 232, 240, 0.25)";
    ctx.fillRect(0, canvas.height - 14, canvas.width, 14);

    // Draw & update Chimneys
    for (let i = chimneys.length - 1; i >= 0; i--) {
      const ch = chimneys[i];
      ch.x -= 3.2;

      const topY = canvas.height - 14 - ch.h;
      ctx.fillStyle = ch.hasGift ? "#10b981" : "#b91c1c";
      ctx.fillRect(ch.x, topY, ch.w, ch.h);
      // Snow rim on chimney
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ch.x - 4, topY, ch.w + 8, 8);

      // Check collision between sleigh and chimney
      if (ch.x < 115 && ch.x + ch.w > 70 && sleighY + 14 > topY) {
        lives -= 1;
        playSound("miss");
        chimneys.splice(i, 1);
        updateHud();
        if (lives <= 0) {
          cleanup();
          onFinish(score);
          return;
        }
        continue;
      }

      if (ch.x < -60) chimneys.splice(i, 1);
    }

    // Draw & update Dropped Gifts falling into chimneys!
    ctx.font = "22px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = droppedGifts.length - 1; i >= 0; i--) {
      const g = droppedGifts[i];
      g.y += g.vy;
      ctx.fillText("🎁", g.x, g.y);

      let landed = false;
      for (const ch of chimneys) {
        const topY = canvas.height - 14 - ch.h;
        if (!ch.hasGift && g.x >= ch.x - 10 && g.x <= ch.x + ch.w + 10 && g.y >= topY - 8 && g.y <= topY + 25) {
          ch.hasGift = true;
          score += 5;
          playSound("suspect");
          updateHud();
          landed = true;
          break;
        }
      }

      if (landed || g.y > canvas.height) {
        droppedGifts.splice(i, 1);
      }
    }

    // Draw & update Stars
    ctx.font = "26px sans-serif";
    for (let i = stars.length - 1; i >= 0; i--) {
      const st = stars[i];
      st.x -= 3.5;
      ctx.fillText("🌟", st.x, st.y);

      if (Math.hypot(st.x - 95, st.y - sleighY) < 32) {
        score += 3;
        playSound("hit");
        updateHud();
        stars.splice(i, 1);
        continue;
      }
      if (st.x < -30) stars.splice(i, 1);
    }

    // Draw & update Icicle obstacles
    ctx.font = "28px sans-serif";
    for (let i = icicles.length - 1; i >= 0; i--) {
      const ic = icicles[i];
      ic.x -= 3.8;
      ctx.fillText("🧊", ic.x, ic.y);

      if (Math.hypot(ic.x - 95, ic.y - sleighY) < 28) {
        lives -= 1;
        playSound("miss");
        updateHud();
        icicles.splice(i, 1);
        if (lives <= 0) {
          cleanup();
          onFinish(score);
          return;
        }
        continue;
      }
      if (ic.x < -30) icicles.splice(i, 1);
    }

    // Draw Sleigh
    ctx.font = "38px sans-serif";
    ctx.fillText("🛷", 95, sleighY);

    animId = requestAnimationFrame(loop);
  }

  animId = requestAnimationFrame(loop);
  timerId = setInterval(() => {
    timeLeft -= 1;
    updateHud();
    if (timeLeft <= 0) {
      cleanup();
      onFinish(score);
    }
  }, 1000);

  function cleanup() {
    finished = true;
    window.removeEventListener("keydown", flapAndDropGift);
    if (animId) cancelAnimationFrame(animId);
    if (timerId) clearInterval(timerId);
  }
  return cleanup;
}

// ============================================================================
// 💣 SPIL 3: DEN TIKKENDE JULEPAKKE (Lyn-Gåder, Farve-Fælder & Hovedregning!)
// ============================================================================
function startTickingBombGame(stageEl, onFinish, onLiveScore = null) {
  let score = 0;
  let streak = 0;
  let timeLeft = 24;
  let timerId = null;
  let finished = false;

  const statLeft = document.getElementById("gameStatLeft");
  const statCenter = document.getElementById("gameStatCenter");
  const statRight = document.getElementById("gameStatRight");

  const updateHud = () => {
    statLeft.textContent = `Point: ${score}`;
    statCenter.textContent = streak >= 2 ? `⚡ ${streak} i træk!` : "";
    statRight.textContent = `Tid: ${timeLeft}s`;
    if (onLiveScore) onLiveScore(score);
  };
  updateHud();

  function generatePuzzle() {
    const roll = Math.random();

    // Puzzle Type 1: Color Stroop Trap ("Klik på knappen med FARVEN ...")
    if (roll < 0.35) {
      const colors = [
        { name: "RØD", bg: "#e11d38" },
        { name: "GRØN", bg: "#10b981" },
        { name: "BLÅ", bg: "#2563eb" },
        { name: "GUL", bg: "#d97706" }
      ];
      const targetColor = colors[Math.floor(Math.random() * colors.length)];
      const shuffledLabels = [...colors].sort(() => Math.random() - 0.5);

      return {
        prompt: `🎨 Klik på knappen med <u>BAGGRUNDSFARVEN ${targetColor.name}</u>!`,
        sub: "(Pas på hvad der står som tekst på knappen!)",
        options: colors.map((c, idx) => ({
          label: shuffledLabels[idx].name,
          style: `background: ${c.bg}; color: #fff; font-weight: 900; font-size: 1.05rem;`,
          correct: c.name === targetColor.name
        }))
      };
    }

    // Puzzle Type 2: Count the Nisser
    if (roll < 0.68) {
      const elfCount = 3 + Math.floor(Math.random() * 5); // 3..7
      const decoys = ["🦌", "⛄", "🎄"];
      const icons = Array.from({ length: elfCount }, () => "🎅");
      for (let i = 0; i < 5; i++) {
        icons.push(decoys[Math.floor(Math.random() * decoys.length)]);
      }
      icons.sort(() => Math.random() - 0.5);

      const answers = new Set([elfCount]);
      while (answers.size < 4) {
        answers.add(Math.max(1, elfCount - 2 + Math.floor(Math.random() * 5)));
      }
      const sortedAns = Array.from(answers).sort((a, b) => a - b);

      return {
        prompt: `👀 Hvor mange 🎅 NISSER er der her?`,
        sub: `<div style="font-size: 1.85rem; letter-spacing: 0.15em; margin: 8px 0;">${icons.join("")}</div>`,
        options: sortedAns.map((num) => ({
          label: `${num} nisser`,
          style: "",
          correct: num === elfCount
        }))
      };
    }

    // Puzzle Type 3: Fast Christmas Math
    const a = 6 + Math.floor(Math.random() * 14);
    const b = 4 + Math.floor(Math.random() * 12);
    const isPlus = Math.random() > 0.35;
    const correctAns = isPlus ? a + b : a - b;
    const answers = new Set([correctAns]);
    while (answers.size < 4) {
      answers.add(correctAns - 4 + Math.floor(Math.random() * 9));
    }

    return {
      prompt: `🍪 Hurtig hovedregning: <strong>${a} ${isPlus ? "+" : "-"} ${b} = ?</strong>`,
      sub: "Desarmer julepakken!",
      options: Array.from(answers)
        .sort((x, y) => x - y)
        .map((val) => ({
          label: String(val),
          style: "font-size: 1.15rem; font-weight: 900;",
          correct: val === correctAns
        }))
    };
  }

  function renderNextPuzzle() {
    if (finished) return;
    const p = generatePuzzle();

    stageEl.innerHTML = `
      <div style="background: rgba(0,0,0,0.35); border: 1.5px solid rgba(251,191,36,0.4); border-radius: 18px; padding: 20px; text-align: center;">
        <div style="font-size: 2.3rem; margin-bottom: 4px; animation: pulseBadge 0.7s infinite;">💣🎁</div>
        <div style="font-size: 1.15rem; font-weight: 800; margin-bottom: 6px;">${p.prompt}</div>
        <div style="font-size: 0.86rem; color: var(--text-muted); margin-bottom: 16px;">${p.sub}</div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;" id="bombOptionsGrid">
          ${p.options
            .map(
              (opt, i) => `
            <button
              type="button"
              class="btn btn-outline"
              style="padding: 14px; ${opt.style}"
              data-correct="${opt.correct ? "1" : "0"}"
            >
              ${opt.label}
            </button>
          `
            )
            .join("")}
        </div>
      </div>
    `;

    document.getElementById("bombOptionsGrid").addEventListener("pointerdown", (e) => {
      const btn = e.target.closest("button[data-correct]");
      if (!btn || finished) return;
      const isCorrect = btn.getAttribute("data-correct") === "1";

      if (isCorrect) {
        streak += 1;
        const pts = 3 + Math.min(4, streak);
        score += pts;
        playSound("hit");
      } else {
        streak = 0;
        timeLeft = Math.max(1, timeLeft - 2);
        playSound("miss");
      }
      updateHud();
      renderNextPuzzle();
    });
  }

  renderNextPuzzle();

  timerId = setInterval(() => {
    timeLeft -= 1;
    updateHud();
    if (timeLeft <= 0) {
      cleanup();
      onFinish(score);
    }
  }, 1000);

  function cleanup() {
    finished = true;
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
