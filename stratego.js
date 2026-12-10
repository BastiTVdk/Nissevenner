// ============================================================================
// ♟️ NISSE-STRATEGO (2-Spiller Multiplayer Strategispil på 2 Skærme via Firebase!)
// ============================================================================
import { playSound } from "./sound.js?v=32";

const LAKES = new Set(["2,1", "3,4"]); // 180-degree symmetric frozen lakes on 6x6 board

export const STRATEGO_PIECES = {
  F: { code: "F", name: "Juletræet", emoji: "🚩", rank: 0, movable: false, desc: "Dit flag! Hvis modstanderen tager det, taber du." },
  B: { code: "B", name: "Bombe", emoji: "💣", rank: 99, movable: false, desc: "Sprænger både angriberen og sig selv – kun ⛏️ Minerydder (4) overlever." },
  10: { code: "10", name: "Julemanden", emoji: "🎅", rank: 10, movable: true, desc: "Stærkeste brik! Men 🕵️‍♂️ Spion (1) slår ham altid (både i angreb og forsvar)." },
  8: { code: "8", name: "Rudolf", emoji: "🦌", rank: 8, movable: true, desc: "Stærk general (8)." },
  6: { code: "6", name: "Snemand", emoji: "⛄", rank: 6, movable: true, desc: "Solid kriger (6)." },
  4: { code: "4", name: "Minerydder", emoji: "⛏️", rank: 4, movable: true, desc: "Eneste brik der kan desarmere 💣 Bomber!" },
  2: { code: "2", name: "Spejder", emoji: "🏃", rank: 2, movable: true, desc: "Rykker så langt ligeud han vil (som et tårn i skak!)." },
  1: { code: "1", name: "Spion", emoji: "🕵️‍♂️", rank: 1, movable: true, desc: "Slår altid 🎅 Julemanden (10) — både når Spionen angriber og når 10'eren angriber!" }
};

const ARMY_TEMPLATE = ["F", "B", "B", "10", "8", "6", "6", "4", "4", "2", "2", "1"];

function createShuffledArmyForSide(side) {
  const shuffled = [...ARMY_TEMPLATE].sort(() => Math.random() - 0.5);
  // Put flag on back row nicely by default
  const flagIdx = shuffled.indexOf("F");
  if (flagIdx > 5) {
    [shuffled[flagIdx], shuffled[2]] = [shuffled[2], shuffled[flagIdx]];
  }

  const pieces = {};
  const rows = side === 1 ? [5, 4] : [0, 1];
  let idx = 0;
  for (const r of rows) {
    for (let c = 0; c < 6; c++) {
      pieces[`${r},${c}`] = {
        side,
        code: shuffled[idx++],
        revealed: false
      };
    }
  }
  return pieces;
}

function getValidMoves(board, fromKey, side) {
  const piece = board[fromKey];
  if (!piece || piece.side !== side) return [];
  const meta = STRATEGO_PIECES[piece.code];
  if (!meta || !meta.movable) return [];

  const [r, c] = fromKey.split(",").map(Number);
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ];
  const moves = [];
  const maxSteps = piece.code === "2" ? 5 : 1; // Scout moves like a chess rook!

  for (const [dr, dc] of dirs) {
    for (let step = 1; step <= maxSteps; step++) {
      const nr = r + dr * step;
      const nc = c + dc * step;
      if (nr < 0 || nr >= 6 || nc < 0 || nc >= 6) break;
      const nk = `${nr},${nc}`;
      if (LAKES.has(nk)) break;

      const target = board[nk];
      if (!target) {
        moves.push({ key: nk, type: "move" });
      } else if (target.side !== side) {
        moves.push({ key: nk, type: "attack" });
        break; // Can't jump past enemy piece
      } else {
        break; // Blocked by own piece
      }
    }
  }
  return moves;
}

export function resolveCombat(attacker, defender) {
  const aCode = String(attacker.code ?? "").trim();
  const dCode = String(defender.code ?? "").trim();

  if (dCode === "F") {
    return { outcome: "flag_captured", msg: `${STRATEGO_PIECES[aCode].emoji} fangede 🚩 Juletræet!` };
  }
  if (dCode === "B") {
    if (aCode === "4") {
      return { outcome: "attacker_wins", msg: `⛏️ Minerydder (4) desarmerede 💣 Bomben!` };
    }
    return { outcome: "both_die", msg: `💥 ${STRATEGO_PIECES[aCode].emoji} (${aCode}) ramte en 💣 Bombe — begge sprang i luften!` };
  }
  if (aCode === "1" && dCode === "10") {
    return { outcome: "attacker_wins", msg: `🕵️‍♂️ Spion (1) snigmyrdede 🎅 Julemanden (10)!` };
  }
  if (aCode === "10" && dCode === "1") {
    return { outcome: "defender_wins", msg: `🕵️‍♂️ Spion (1) snigmyrdede 🎅 Julemanden (10) i forsvar!` };
  }

  const aRank = STRATEGO_PIECES[aCode].rank;
  const dRank = STRATEGO_PIECES[dCode].rank;

  if (aRank > dRank) {
    return {
      outcome: "attacker_wins",
      msg: `${STRATEGO_PIECES[aCode].emoji} (${aCode}) slog ${STRATEGO_PIECES[dCode].emoji} (${dCode})!`
    };
  }
  if (aRank < dRank) {
    return {
      outcome: "defender_wins",
      msg: `${STRATEGO_PIECES[dCode].emoji} (${dCode}) forsvarede sig og slog ${STRATEGO_PIECES[aCode].emoji} (${aCode})!`
    };
  }
  return {
    outcome: "both_die",
    msg: `⚔️ Uafgjort! Begge ${STRATEGO_PIECES[aCode].emoji} (${aCode}) røg ud!`
  };
}

function hasAnyMovablePieces(board, side) {
  return Object.keys(board).some((k) => getValidMoves(board, k, side).length > 0);
}

// ============================================================================
// LAUNCH FULLSCREEN STRATEGO (Live 2-Screen Firebase OR Practice vs AI)
// ============================================================================
export async function launchStrategoMatch({
  stageEl,
  hud,
  gameId,
  vsAI = false,
  ctx,
  onWinRecorded,
  onRequestExit
}) {
  const user = ctx.getCurrentUser();
  if (!user) return { cleanup: () => {}, setPaused: () => {}, isPaused: () => false, togglePause: () => {} };

  let unsubscribe = null;
  let localState = null;
  let latestState = null;
  let selectedKey = null;
  let finished = false;
  let mySide = 1; // 1 = Red (bottom rows 4-5), 2 = Blue (top rows 0-1, rotated 180 on P2 screen!)

  if (vsAI) {
    const p1Pieces = createShuffledArmyForSide(1);
    const p2Pieces = createShuffledArmyForSide(2);
    localState = {
      id: "ai_stratego_" + Date.now(),
      p1: user.name,
      p2: "🤖 Nisse-AI",
      p1Ready: false,
      p2Ready: true,
      status: "setup", // "setup" | "playing" | "finished" | "closed"
      pausedBy: null,
      turn: 1,
      winner: null,
      lastLog: "Placér dine brikker (klik 2 brikker for at bytte) og tryk 'Klar til Kamp!'",
      lastMove: null,
      board: { ...p1Pieces, ...p2Pieces }
    };
  }

  async function pushStateUpdate(nextState) {
    latestState = nextState;
    if (vsAI) {
      localState = nextState;
      renderBoard(localState);
      if (localState.status === "playing" && !localState.pausedBy && localState.turn === 2 && !finished) {
        setTimeout(() => runAiTurn(), 700);
      }
      return;
    }

    if (ctx.isFirebase()) {
      const db = ctx.getDb();
      const { doc, setDoc } = ctx.getFirestoreApi();
      await setDoc(doc(db, "nisse_stratego_games", gameId), nextState);
    }
  }

  async function togglePauseState(forcePause = null) {
    const st = vsAI ? localState : latestState;
    if (!st || st.status === "finished" || st.status === "closed" || st.status === "waiting") return;
    const currentlyPaused = Boolean(st.pausedBy);
    const nextPaused = forcePause === null ? !currentlyPaused : Boolean(forcePause);
    if (nextPaused === currentlyPaused) return;
    playSound("pop");
    const nextState = {
      ...st,
      pausedBy: nextPaused ? user.name : null,
      lastLog: nextPaused
        ? `⏸️ ${ctx.getDisplayName(user.name)} satte spillet på pause.`
        : `▶️ ${ctx.getDisplayName(user.name)} genoptog kampen!`,
      updatedAtMs: Date.now()
    };
    await pushStateUpdate(nextState);
  }

  async function handleCloseRoomNow() {
    if (vsAI) {
      if (onRequestExit) onRequestExit();
      return;
    }
    if (!confirm("Vil du lukke dette Stratego-rum permanent?")) return;
    playSound("pop");
    await closeStrategoRoom(ctx, gameId);
    if (onRequestExit) onRequestExit();
  }

  function runAiTurn() {
    if (!localState || localState.status !== "playing" || localState.pausedBy || localState.turn !== 2 || finished) return;
    const aiKeys = Object.keys(localState.board).filter((k) => localState.board[k].side === 2);
    const allChoices = [];
    for (const k of aiKeys) {
      const moves = getValidMoves(localState.board, k, 2);
      for (const m of moves) {
        // Prefer attacking or moving forward (increasing row)
        const fromR = Number(k.split(",")[0]);
        const toR = Number(m.key.split(",")[0]);
        const weight = (m.type === "attack" ? 6 : 1) + (toR > fromR ? 3 : 0) + Math.random() * 2;
        allChoices.push({ from: k, to: m.key, weight });
      }
    }

    if (!allChoices.length) {
      localState.status = "finished";
      localState.winner = localState.p1;
      localState.lastLog = "🏆 Nisse-AI har ingen træk tilbage – DU VANDT!";
      renderBoard(localState);
      finishMatch(localState);
      return;
    }

    allChoices.sort((a, b) => b.weight - a.weight);
    const pick = allChoices[0];
    executeMove(localState, pick.from, pick.to, 2);
  }

  async function executeMove(state, fromKey, toKey, actingSide) {
    const nextBoard = { ...state.board };
    const attacker = { ...nextBoard[fromKey] };
    const defender = nextBoard[toKey] ? { ...nextBoard[toKey] } : null;

    let logMsg = "";
    let winner = null;
    let status = state.status;
    const actorName = actingSide === 1 ? ctx.getDisplayName(state.p1) : ctx.getDisplayName(state.p2);

    if (!defender) {
      delete nextBoard[fromKey];
      nextBoard[toKey] = attacker;
      playSound("pop");
      logMsg = `${actorName} rykkede en brik.`;
    } else {
      playSound("battle");
      const res = resolveCombat(attacker, defender);
      logMsg = `⚔️ ${actorName}: ${res.msg}`;

      if (res.outcome === "flag_captured") {
        delete nextBoard[fromKey];
        attacker.revealed = true;
        nextBoard[toKey] = attacker;
        status = "finished";
        winner = actingSide === 1 ? state.p1 : state.p2;
      } else if (res.outcome === "attacker_wins") {
        delete nextBoard[fromKey];
        attacker.revealed = true;
        nextBoard[toKey] = attacker;
      } else if (res.outcome === "defender_wins") {
        delete nextBoard[fromKey];
        defender.revealed = true;
        nextBoard[toKey] = defender;
      } else {
        delete nextBoard[fromKey];
        delete nextBoard[toKey];
      }
    }

    const nextTurn = actingSide === 1 ? 2 : 1;
    if (status === "playing" && !hasAnyMovablePieces(nextBoard, nextTurn)) {
      status = "finished";
      winner = actingSide === 1 ? state.p1 : state.p2;
      logMsg += " (Modstanderen har ingen flytbare brikker tilbage!)";
    }

    const nextState = {
      ...state,
      board: nextBoard,
      turn: nextTurn,
      status,
      winner,
      lastLog: logMsg,
      lastMove: { from: fromKey, to: toKey },
      updatedAtMs: Date.now()
    };

    selectedKey = null;
    await pushStateUpdate(nextState);
    if (status === "finished") {
      finishMatch(nextState);
    }
  }

  function finishMatch(state) {
    if (finished) return;
    finished = true;
    const didWin = state.winner === user.name;
    if (didWin) {
      playSound("win");
      ctx.triggerConfetti();
      if (onWinRecorded) onWinRecorded(user.name);
    } else {
      playSound("miss");
    }
  }

  function renderBoard(state) {
    if (!state) return;
    latestState = state;
    mySide = state.p2 === user.name ? 2 : 1;
    const opponentName = mySide === 1 ? state.p2 : state.p1;
    const opponentDisp = opponentName ? ctx.getDisplayName(opponentName) : "Venter på modstander...";
    const isPaused = Boolean(state.pausedBy);

    hud.setLeft(`♟️ Nisse-Stratego`);
    if (state.status === "closed") {
      hud.setCenter("🔒 Rummet er lukket");
      hud.setRight("Afsluttet");
    } else if (state.status === "waiting") {
      hud.setCenter("⏳ Venter på modstander...");
      hud.setRight("Live 2-Skærms Kamp");
    } else if (isPaused) {
      hud.setCenter(`⏸️ PAUSE (${ctx.getDisplayName(state.pausedBy)})`);
      hud.setRight(`Mod: ${opponentDisp}`);
    } else if (state.status === "setup") {
      hud.setCenter("🛠️ OPSTILLINGSFASE");
      hud.setRight(`Mod: ${opponentDisp}`);
    } else if (state.status === "playing") {
      const isMyTurn = state.turn === mySide;
      hud.setCenter(isMyTurn ? "🟢 DIN TUR!" : `⏳ ${opponentDisp}s tur...`);
      hud.setRight(mySide === 1 ? "Du er RØD 🔴" : "Du er BLÅ 🔵");
    } else {
      const winDisp = state.winner ? ctx.getDisplayName(state.winner) : "-";
      hud.setCenter(`🏆 VINDER: ${winDisp}!`);
      hud.setRight("Kamp slut");
    }

    // Closed room screen
    if (state.status === "closed") {
      const closedByDisp = state.closedBy ? ctx.getDisplayName(state.closedBy) : "værten";
      stageEl.innerHTML = `
        <div style="height:100%; display:flex; align-items:center; justify-content:center; padding:24px;">
          <div style="max-width:440px; text-align:center;">
            <div style="font-size:3rem; margin-bottom:10px;">🔒♟️</div>
            <h2 style="font-size:1.45rem; font-weight:900; margin-bottom:8px;">Stratego-rummet blev lukket</h2>
            <p style="color:var(--text-muted); margin-bottom:20px;">
              Rummet blev lukket af <strong>${escapeHtml(closedByDisp)}</strong>.
            </p>
            <button type="button" id="stratBackAfterCloseBtn" class="btn btn-gold">← Tilbage til Minigames</button>
          </div>
        </div>
      `;
      document.getElementById("stratBackAfterCloseBtn")?.addEventListener("click", () => {
        if (onRequestExit) onRequestExit();
      });
      return;
    }

    // Waiting for Player 2 screen
    if (state.status === "waiting") {
      stageEl.innerHTML = `
        <div style="height:100%; display:flex; align-items:center; justify-content:center; padding:24px;">
          <div style="max-width:480px; text-align:center;">
            <div style="font-size:3.2rem; margin-bottom:10px;">♟️🔴</div>
            <h2 style="font-size:1.5rem; font-weight:900; margin-bottom:8px;">Nisse-Stratego Rum er Åbent!</h2>
            <p style="color:var(--text-muted); margin-bottom:16px; font-size:0.9rem;">
              Bed en klassekammerat på en anden skærm åbne <strong>🎮 Minigames</strong> og klikke på <strong>"⚔️ Deltag på din skærm!"</strong>
            </p>
            <div style="color:var(--gold-light); font-weight:800; font-size:0.92rem; margin-bottom:22px;">
              ⏳ Venter i realtid på modstander...
            </div>
            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
              <button type="button" id="stratWaitLeaveBtn" class="btn btn-outline btn-sm">🚪 Forlad (behold rum åbent)</button>
              <button type="button" id="stratWaitCloseBtn" class="btn btn-outline btn-sm" style="border-color:rgba(244,63,94,0.55); color:#fecdd3;">🗑️ Luk rum</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById("stratWaitLeaveBtn")?.addEventListener("click", () => {
        if (onRequestExit) onRequestExit();
      });
      document.getElementById("stratWaitCloseBtn")?.addEventListener("click", handleCloseRoomNow);
      return;
    }

    const validTargetsMap = new Map();
    if (state.status === "playing" && !isPaused && state.turn === mySide && selectedKey) {
      getValidMoves(state.board, selectedKey, mySide).forEach((m) => validTargetsMap.set(m.key, m.type));
    }

    // Rotate board 180 deg for Player 2 so YOUR army is ALWAYS at the bottom!
    const rowOrder = mySide === 1 ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];
    const colOrder = mySide === 1 ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];

    const cellsHtml = [];
    for (const r of rowOrder) {
      for (const c of colOrder) {
        const key = `${r},${c}`;
        const isLake = LAKES.has(key);
        const piece = state.board[key];
        const isSelected = selectedKey === key;
        const moveType = validTargetsMap.get(key);
        const isLastMove = state.lastMove && (state.lastMove.from === key || state.lastMove.to === key);

        let cellClasses = "strat-cell";
        if (isLake) cellClasses += " strat-lake";
        if (isSelected) cellClasses += " strat-selected";
        if (moveType === "move") cellClasses += " strat-valid-move";
        if (moveType === "attack") cellClasses += " strat-valid-attack";
        if (isLastMove) cellClasses += " strat-last-move";

        let inner = "";
        if (isLake) {
          inner = `<span style="font-size:1.3rem; opacity:0.65;">❄️</span>`;
        } else if (piece) {
          const isMine = piece.side === mySide;
          const showFace = isMine || piece.revealed || state.status === "finished";
          const meta = STRATEGO_PIECES[piece.code];
          const sideClass = piece.side === 1 ? "strat-piece-red" : "strat-piece-blue";

          if (showFace) {
            inner = `
              <div class="strat-piece ${sideClass}">
                <span class="strat-emoji">${meta.emoji}</span>
                <span class="strat-rank">${piece.code}</span>
              </div>
            `;
          } else {
            inner = `
              <div class="strat-piece ${sideClass} strat-hidden-piece">
                <span class="strat-emoji">❓</span>
              </div>
            `;
          }
        }

        cellsHtml.push(`<div class="${cellClasses}" data-cell="${key}">${inner}</div>`);
      }
    }

    const myReady = mySide === 1 ? state.p1Ready : state.p2Ready;

    stageEl.innerHTML = `
      <div class="stratego-fullscreen-layout">
        <!-- Main Board Area -->
        <div class="stratego-board-column">
          <div class="stratego-status-strip">
            ${escapeHtml(state.lastLog || "Kæmp om modstanderens 🚩 Juletræ!")}
          </div>

          ${
            isPaused && state.status !== "finished"
              ? `<div class="stratego-pause-banner">
                   <span>⏸️ Kampen er på pause (${escapeHtml(ctx.getDisplayName(state.pausedBy))})</span>
                   <button type="button" id="stratResumeInlineBtn" class="btn btn-gold btn-sm">▶ Genoptag</button>
                 </div>`
              : ""
          }

          <div id="strategoGrid" class="stratego-grid ${isPaused ? "is-paused" : ""}">
            ${cellsHtml.join("")}
          </div>

          ${
            state.status === "setup"
              ? `<div style="display:flex; gap:10px; justify-content:center; margin-top:12px; flex-wrap:wrap;">
                   <button type="button" id="stratShuffleBtn" class="btn btn-outline btn-sm" ${myReady || isPaused ? "disabled" : ""}>
                     🎲 Bland brikker
                   </button>
                   <button type="button" id="stratReadyBtn" class="btn btn-gold btn-sm" ${myReady || isPaused ? "disabled" : ""}>
                     ${myReady ? "⏳ Venter på modstander..." : "✅ Klar til Kamp!"}
                   </button>
                 </div>`
              : ""
          }

          ${
            state.status === "finished"
              ? `<div style="text-align:center; margin-top:14px;">
                   <div style="font-size:1.25rem; font-weight:900; color:var(--gold-light); margin-bottom:10px;">
                     🏆 ${escapeHtml(ctx.getDisplayName(state.winner))} VANDT KAMPEN!
                   </div>
                   <button type="button" id="stratDoneExitBtn" class="btn btn-gold btn-sm">← Tilbage til Minigames</button>
                 </div>`
              : `<div class="stratego-match-controls">
                   <button type="button" id="stratPauseToggleBtn" class="btn btn-outline btn-sm">
                     ${isPaused ? "▶ Genoptag" : "⏸ Pause"}
                   </button>
                   <button type="button" id="stratLeaveMatchBtn" class="btn btn-outline btn-sm">
                     🚪 ${vsAI ? "Forlad" : "Forlad (behold rum)"}
                   </button>
                   ${
                     !vsAI
                       ? `<button type="button" id="stratCloseRoomBtn" class="btn btn-outline btn-sm" style="border-color:rgba(244,63,94,0.55); color:#fecdd3;">
                            🗑️ Luk rum
                          </button>`
                       : ""
                   }
                 </div>`
          }
        </div>

        <!-- Clean Hairline Side Rules Legend -->
        <aside class="stratego-legend">
          <div style="font-size:0.75rem; font-weight:900; letter-spacing:0.06em; color:var(--gold-light); text-transform:uppercase; margin-bottom:10px;">
            📜 Regler & Brikrang
          </div>
          <div class="strat-legend-row"><span>🎅 10 • Julemand</span><span>Stærkest!</span></div>
          <div class="strat-legend-row"><span>🦌 8 • Rudolf</span><span>General</span></div>
          <div class="strat-legend-row"><span>⛄ 6 • Snemand</span><span>Kriger</span></div>
          <div class="strat-legend-row"><span>⛏️ 4 • Minerydder</span><span>Slår 💣 Bomber!</span></div>
          <div class="strat-legend-row"><span>🏃 2 • Spejder</span><span>Langt ligeud</span></div>
          <div class="strat-legend-row"><span>🕵️‍♂️ 1 • Spion</span><span>Slår altid 🎅 (10)!</span></div>
          <div class="strat-legend-row"><span>💣 B • Bombe</span><span>Begge sprænger</span></div>
          <div class="strat-legend-row"><span>🚩 F • Juletræ</span><span>Fang = Sejr!</span></div>
          <div style="margin-top:14px; font-size:0.78rem; color:var(--text-muted); line-height:1.45;">
            <strong>Tip:</strong> I opstillingsfasen kan du klikke på 2 af dine egne brikker for at bytte deres plads, så du gemmer dit 🚩 Juletræ bag 💣 Bomber!
          </div>
        </aside>
      </div>
    `;

    // Bind Setup Buttons
    const shuffleBtn = document.getElementById("stratShuffleBtn");
    if (shuffleBtn) {
      shuffleBtn.addEventListener("click", async () => {
        playSound("pop");
        const freshMine = createShuffledArmyForSide(mySide);
        const nextBoard = {};
        Object.entries(state.board).forEach(([k, v]) => {
          if (v.side !== mySide) nextBoard[k] = v;
        });
        Object.assign(nextBoard, freshMine);
        selectedKey = null;
        await pushStateUpdate({ ...state, board: nextBoard });
      });
    }

    const readyBtn = document.getElementById("stratReadyBtn");
    if (readyBtn) {
      readyBtn.addEventListener("click", async () => {
        playSound("reveal");
        const p1Ready = mySide === 1 ? true : state.p1Ready;
        const p2Ready = mySide === 2 ? true : state.p2Ready;
        const bothReady = p1Ready && p2Ready;
        selectedKey = null;
        await pushStateUpdate({
          ...state,
          p1Ready,
          p2Ready,
          status: bothReady ? "playing" : "setup",
          lastLog: bothReady ? "⚔️ KAMPEN ER I GANG! Rød (Spiller 1) starter!" : "⏳ En spiller er klar – venter på modstanderen..."
        });
      });
    }

    // Bind Pause / Leave / Close Room Controls
    document.getElementById("stratResumeInlineBtn")?.addEventListener("click", () => togglePauseState(false));
    document.getElementById("stratPauseToggleBtn")?.addEventListener("click", () => togglePauseState(null));
    document.getElementById("stratLeaveMatchBtn")?.addEventListener("click", () => {
      if (onRequestExit) onRequestExit();
    });
    document.getElementById("stratCloseRoomBtn")?.addEventListener("click", handleCloseRoomNow);
    document.getElementById("stratDoneExitBtn")?.addEventListener("click", () => {
      if (onRequestExit) onRequestExit();
    });

    // Bind Cell Clicks
    document.getElementById("strategoGrid").addEventListener("click", async (e) => {
      const cell = e.target.closest(".strat-cell");
      if (!cell || state.status === "finished" || state.status === "closed" || isPaused) return;
      const key = cell.getAttribute("data-cell");
      if (LAKES.has(key)) return;

      // Setup phase: swap two of your own pieces!
      if (state.status === "setup" && !myReady) {
        const p = state.board[key];
        if (!p || p.side !== mySide) return;
        if (!selectedKey) {
          playSound("pop");
          selectedKey = key;
          renderBoard(state);
        } else if (selectedKey === key) {
          selectedKey = null;
          renderBoard(state);
        } else {
          playSound("slide");
          const nextBoard = { ...state.board };
          const temp = nextBoard[selectedKey];
          nextBoard[selectedKey] = nextBoard[key];
          nextBoard[key] = temp;
          selectedKey = null;
          await pushStateUpdate({ ...state, board: nextBoard });
        }
        return;
      }

      // Playing phase
      if (state.status === "playing") {
        if (state.turn !== mySide) return;

        if (selectedKey && validTargetsMap.has(key)) {
          await executeMove(state, selectedKey, key, mySide);
          return;
        }

        const p = state.board[key];
        if (p && p.side === mySide && STRATEGO_PIECES[p.code].movable) {
          playSound("pop");
          selectedKey = selectedKey === key ? null : key;
          renderBoard(state);
        } else {
          selectedKey = null;
          renderBoard(state);
        }
      }
    });
  }

  // Subscribe to Firebase real-time match or render local AI match
  if (vsAI) {
    renderBoard(localState);
  } else if (ctx.isFirebase()) {
    const db = ctx.getDb();
    const { doc, onSnapshot } = ctx.getFirestoreApi();
    unsubscribe = onSnapshot(doc(db, "nisse_stratego_games", gameId), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        renderBoard(data);
        if (data.status === "finished" && !finished) {
          finishMatch(data);
        }
      }
    });
  }

  return {
    cleanup: () => {
      finished = true;
      if (unsubscribe) unsubscribe();
    },
    setPaused: (p) => togglePauseState(Boolean(p)),
    isPaused: () => Boolean((vsAI ? localState : latestState)?.pausedBy),
    togglePause: () => togglePauseState(null),
    closeRoom: () => handleCloseRoomNow()
  };
}

// Helper to close/delete a Stratego room cleanly
export async function closeStrategoRoom(ctx, gameId) {
  const user = ctx.getCurrentUser();
  if (!user || !gameId || !ctx.isFirebase()) return;
  const db = ctx.getDb();
  const { doc, setDoc } = ctx.getFirestoreApi();
  await setDoc(
    doc(db, "nisse_stratego_games", gameId),
    {
      status: "closed",
      closedBy: user.name,
      pausedBy: null,
      updatedAtMs: Date.now()
    },
    { merge: true }
  );
}

// Helper to create a new Firebase Stratego room (ENFORCES MAX 1 ACTIVE ROOM PER PLAYER!)
export async function createStrategoRoom(ctx) {
  const user = ctx.getCurrentUser();
  if (!user) return null;

  if (ctx.isFirebase()) {
    const db = ctx.getDb();
    const { collection, getDocs } = ctx.getFirestoreApi();
    try {
      const snap = await getDocs(collection(db, "nisse_stratego_games"));
      const now = Date.now();
      let existingId = null;
      snap.forEach((d) => {
        const data = d.data();
        const age = now - (data.createdAtMs || 0);
        const isActive = data.status === "waiting" || data.status === "setup" || data.status === "playing";
        if (isActive && age < 25 * 60 * 1000 && data.p1 === user.name) {
          existingId = d.id;
        }
      });
      if (existingId) {
        return { gameId: existingId, alreadyExists: true };
      }
    } catch (e) {
      console.warn("Kunne ikke tjekke eksisterende Stratego-rum:", e);
    }
  }

  const gameId = "strat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
  const p1Pieces = createShuffledArmyForSide(1);
  const p2Pieces = createShuffledArmyForSide(2);

  const newGame = {
    id: gameId,
    p1: user.name,
    p2: null,
    p1Ready: false,
    p2Ready: false,
    status: "waiting",
    pausedBy: null,
    turn: 1,
    winner: null,
    createdAtMs: Date.now(),
    lastLog: "Placér dine brikker (klik 2 brikker for at bytte) og tryk 'Klar til Kamp!'",
    lastMove: null,
    board: { ...p1Pieces, ...p2Pieces }
  };

  if (ctx.isFirebase()) {
    const db = ctx.getDb();
    const { doc, setDoc } = ctx.getFirestoreApi();
    await setDoc(doc(db, "nisse_stratego_games", gameId), newGame);
  }
  return { gameId, alreadyExists: false };
}

export async function joinStrategoRoom(ctx, gameId) {
  const user = ctx.getCurrentUser();
  if (!user || !ctx.isFirebase()) return;
  const db = ctx.getDb();
  const { doc, setDoc } = ctx.getFirestoreApi();
  await setDoc(
    doc(db, "nisse_stratego_games", gameId),
    {
      p2: user.name,
      status: "setup"
    },
    { merge: true }
  );
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
