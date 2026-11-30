import { firebaseConfig as fileFirebaseConfig, ADMIN_CODE } from "./firebase-config.js";
import { initArcadeSystem, refreshArcadeData, openChallengeForPerson } from "./minigames.js";

// ============================================================================
// STATE & STORAGE KEYS
// ============================================================================
const LOCAL_ROSTER_KEY = "nisse_local_roster_v1";
const LOCAL_USERS_KEY = "nisse_local_users_v1";
const LOCAL_FB_CONFIG_KEY = "nisse_firebase_config_override_v1";
const SESSION_USER_KEY = "nisse_active_session_v1";

let db = null;
let firestoreApi = null;
let isFirebaseConnected = false;

let classRoster = [];
let currentUser = null; // { docId, name, targetName, statuses: {}, notes: {}, positions: {} }
let currentSlideIndex = 0; // 0: Possible, 1: Suspect, 2: Excluded, 3: Minigames
let searchQuery = "";
let revealTimer = null;
let isTargetRevealed = false;
let activeModalPerson = null;
let adminParsedRows = [];

const DEMO_ROWS = [
  { name: "Anders", pin: "4821", targetName: "Freja" },
  { name: "Emil", pin: "7392", targetName: "Sofie" },
  { name: "Freja", pin: "1945", targetName: "Mikkel" },
  { name: "Ida", pin: "6038", targetName: "Anders" },
  { name: "Mikkel", pin: "3517", targetName: "Ida" },
  { name: "Sofie", pin: "8264", targetName: "Emil" },
  { name: "Lucas", pin: "2941", targetName: "Clara" },
  { name: "Clara", pin: "5183", targetName: "Lucas" }
];

// ============================================================================
// SNOWFALL & CONFETTI PARTICLE ENGINE
// ============================================================================
const confettiParticles = [];

function initSnowAndParticles() {
  const canvas = document.getElementById("snowCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener("resize", () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const snowflakes = Array.from({ length: 65 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1.2 + Math.random() * 2.8,
    speedY: 0.4 + Math.random() * 1.1,
    speedX: -0.3 + Math.random() * 0.6,
    opacity: 0.25 + Math.random() * 0.55
  }));

  function frame() {
    ctx.clearRect(0, 0, width, height);

    // Draw gentle snow
    for (const f of snowflakes) {
      f.y += f.speedY;
      f.x += f.speedX;
      if (f.y > height + 8) {
        f.y = -6;
        f.x = Math.random() * width;
      }
      if (f.x > width + 8) f.x = -6;
      if (f.x < -8) f.x = width + 6;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
      ctx.fill();
    }

    // Draw burst confetti particles
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.18; // gravity
      p.alpha -= 0.014;
      p.rot += p.vRot;

      if (p.alpha <= 0) {
        confettiParticles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

export function triggerConfettiBurst(originX = window.innerWidth / 2, originY = window.innerHeight / 3) {
  const colors = ["#fbbf24", "#e11d38", "#10b981", "#fef08a", "#38bdf8", "#ffffff"];
  for (let i = 0; i < 55; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 7.5;
    confettiParticles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3.5,
      size: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
      rot: Math.random() * Math.PI,
      vRot: -0.15 + Math.random() * 0.3
    });
  }
}

// ============================================================================
// CRYPTO / HASH HELPER (Derives private document ID from Name + 4-digit PIN)
// ============================================================================
async function computeUserDocId(name, pin) {
  const normalized = `${name.trim().toLowerCase()}::${pin.trim()}`;
  if (window.crypto && window.crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(normalized);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
  }
  let h1 = 0xdeadbeef ^ normalized.length;
  let h2 = 0x41c6ce57 ^ normalized.length;
  for (let i = 0, ch; i < normalized.length; i++) {
    ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

// ============================================================================
// FIREBASE INITIALIZATION & LOCAL FALLBACK
// ============================================================================
function getEffectiveFirebaseConfig() {
  const overrideRaw = localStorage.getItem(LOCAL_FB_CONFIG_KEY);
  if (overrideRaw) {
    try {
      const parsed = JSON.parse(overrideRaw);
      if (parsed && parsed.apiKey && parsed.projectId) {
        return parsed;
      }
    } catch (e) {
      console.warn("Kunne ikke læse gemt Firebase-konfiguration:", e);
    }
  }
  if (
    fileFirebaseConfig &&
    fileFirebaseConfig.apiKey &&
    !fileFirebaseConfig.apiKey.includes("INDSÆT_") &&
    fileFirebaseConfig.projectId &&
    !fileFirebaseConfig.projectId.includes("INDSÆT_")
  ) {
    return fileFirebaseConfig;
  }
  return null;
}

async function initDatabase() {
  const banner = document.getElementById("connectionBanner");
  const bannerText = document.getElementById("connectionBannerText");
  const config = getEffectiveFirebaseConfig();

  if (config) {
    try {
      const [{ initializeApp, getApps, getApp }, firestoreModule] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
      ]);

      const app = getApps().length ? getApp() : initializeApp(config);
      db = firestoreModule.getFirestore(app);
      firestoreApi = firestoreModule;
      isFirebaseConnected = true;

      banner.classList.remove("hidden");
      banner.classList.add("connected");
      bannerText.innerHTML = `☁️ <strong>Forbundet til Firebase Sky-database</strong> (${escapeHtml(config.projectId)})`;
    } catch (err) {
      console.error("Fejl ved forbindelse til Firebase:", err);
      isFirebaseConnected = false;
      banner.classList.remove("hidden", "connected");
      bannerText.innerHTML = `⚠️ <strong>Kunne ikke forbinde til Firebase</strong> – kører i lokal tilstand. Tjek dine nøgler i Admin.`;
    }
  } else {
    isFirebaseConnected = false;
    banner.classList.remove("hidden", "connected");
    bannerText.innerHTML =
      `💡 <strong>Demo / Lokal tilstand:</strong> Prøv med <strong>Anders</strong> (PIN: <code>4821</code>) eller <strong>Freja</strong> (PIN: <code>1945</code>)! Forbind Firebase i <code>firebase-config.js</code> før du uploader til GitHub.`;
  }

  await ensureDemoDataIfEmpty();
  await loadClassRoster();
  await restoreSessionIfAvailable();
}

async function ensureDemoDataIfEmpty() {
  if (isFirebaseConnected) return;
  const existingRoster = localStorage.getItem(LOCAL_ROSTER_KEY);
  if (!existingRoster) {
    await saveRosterAndUsersToStorage(DEMO_ROWS);
  }
}

// ============================================================================
// DATABASE READ / WRITE
// ============================================================================
async function loadClassRoster() {
  const select = document.getElementById("studentSelect");
  select.innerHTML = `<option value="">Indlæser klasseliste...</option>`;

  try {
    if (isFirebaseConnected) {
      const { doc, getDoc } = firestoreApi;
      const snap = await getDoc(doc(db, "nisse_meta", "roster"));
      if (snap.exists() && Array.isArray(snap.data().names)) {
        classRoster = [...snap.data().names].sort((a, b) => a.localeCompare(b, "da"));
      } else {
        classRoster = [];
      }
    } else {
      const raw = localStorage.getItem(LOCAL_ROSTER_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      classRoster = [...parsed].sort((a, b) => a.localeCompare(b, "da"));
    }
  } catch (err) {
    console.error("Kunne ikke hente klasseliste:", err);
    classRoster = [];
  }

  renderStudentDropdown();
}

function renderStudentDropdown() {
  const select = document.getElementById("studentSelect");
  if (!classRoster.length) {
    select.innerHTML = `<option value="">Ingen elever indlæst endnu (Åbn Admin nederst)</option>`;
    return;
  }

  select.innerHTML =
    `<option value="">-- Vælg dit navn (${classRoster.length} elever) --</option>` +
    classRoster
      .map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`)
      .join("");
}

async function fetchUserByNameAndPin(name, pin) {
  const docId = await computeUserDocId(name, pin);

  if (isFirebaseConnected) {
    const { doc, getDoc } = firestoreApi;
    const snap = await getDoc(doc(db, "nisse_users", docId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      docId,
      name: data.name,
      targetName: data.targetName,
      statuses: data.statuses || {},
      notes: data.notes || {},
      positions: data.positions || {}
    };
  } else {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const user = map[docId];
    if (!user) return null;
    return {
      docId,
      name: user.name,
      targetName: user.targetName,
      statuses: user.statuses || {},
      notes: user.notes || {},
      positions: user.positions || {}
    };
  }
}

async function saveCurrentUserProgress() {
  if (!currentUser) return;
  setSyncBadge("⏳ Gemmer...");

  try {
    const payload = {
      name: currentUser.name,
      targetName: currentUser.targetName,
      statuses: currentUser.statuses,
      notes: currentUser.notes,
      positions: currentUser.positions || {},
      updatedAt: new Date().toISOString()
    };

    if (isFirebaseConnected) {
      const { doc, setDoc } = firestoreApi;
      await setDoc(doc(db, "nisse_users", currentUser.docId), payload, { merge: true });
      setSyncBadge("☁️ Gemt i skyen");
    } else {
      const raw = localStorage.getItem(LOCAL_USERS_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[currentUser.docId] = payload;
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(map));
      setSyncBadge("💾 Gemt lokalt");
    }
  } catch (err) {
    console.error("Fejl ved gemning:", err);
    setSyncBadge("⚠️ Kunne ikke gemme");
  }
}

async function saveRosterAndUsersToStorage(rows) {
  const names = rows.map((r) => r.name.trim());

  if (isFirebaseConnected) {
    const { doc, getDoc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), {
      names,
      updatedAt: new Date().toISOString()
    });

    for (const row of rows) {
      const docId = await computeUserDocId(row.name, row.pin);
      const userRef = doc(db, "nisse_users", docId);
      let existingStatuses = {};
      let existingNotes = {};
      let existingPositions = {};
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          existingStatuses = snap.data().statuses || {};
          existingNotes = snap.data().notes || {};
          existingPositions = snap.data().positions || {};
        }
      } catch (_) {}

      await setDoc(userRef, {
        name: row.name.trim(),
        targetName: row.targetName.trim(),
        statuses: existingStatuses,
        notes: existingNotes,
        positions: existingPositions,
        updatedAt: new Date().toISOString()
      });
    }
  } else {
    localStorage.setItem(LOCAL_ROSTER_KEY, JSON.stringify(names));
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    const existingMap = raw ? JSON.parse(raw) : {};
    const nextMap = { ...existingMap };

    for (const row of rows) {
      const docId = await computeUserDocId(row.name, row.pin);
      const prev = existingMap[docId] || {};
      nextMap[docId] = {
        name: row.name.trim(),
        targetName: row.targetName.trim(),
        statuses: prev.statuses || {},
        notes: prev.notes || {},
        positions: prev.positions || {},
        updatedAt: new Date().toISOString()
      };
    }
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(nextMap));
  }
}

// ============================================================================
// LOGIN & SESSION
// ============================================================================
async function handleLogin(e) {
  e.preventDefault();
  const name = document.getElementById("studentSelect").value;
  const pin = document.getElementById("pinInput").value.trim();
  const alertBox = document.getElementById("loginAlert");
  const submitBtn = document.getElementById("loginSubmitBtn");

  alertBox.classList.add("hidden");

  if (!name) {
    showLoginError("Vælg venligst dit navn på listen.");
    return;
  }
  if (!/^\d{4}$/.test(pin)) {
    showLoginError("Din PIN-kode skal være på præcis 4 cifre.");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "🎄 Låser julekugler op...";

  try {
    const userRecord = await fetchUserByNameAndPin(name, pin);
    if (!userRecord) {
      showLoginError(`Forkert 4-cifret PIN-kode for ${name}. Tjek at du har valgt dit eget navn!`);
      return;
    }

    currentUser = userRecord;
    if (!currentUser.statuses[currentUser.name]) {
      currentUser.statuses[currentUser.name] = "excluded";
    }

    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify({ name, pin }));
    document.getElementById("pinInput").value = "";
    enterDashboard();
  } catch (err) {
    console.error(err);
    showLoginError("Der opstod en fejl ved login. Prøv igen.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "🎄 Åbn min Nisseprofil";
  }
}

function showLoginError(msg) {
  const alertBox = document.getElementById("loginAlert");
  alertBox.textContent = msg;
  alertBox.classList.remove("hidden");
}

async function restoreSessionIfAvailable() {
  const raw = sessionStorage.getItem(SESSION_USER_KEY);
  if (!raw) return;
  try {
    const { name, pin } = JSON.parse(raw);
    if (name && pin) {
      const userRecord = await fetchUserByNameAndPin(name, pin);
      if (userRecord) {
        currentUser = userRecord;
        if (!currentUser.statuses[currentUser.name]) {
          currentUser.statuses[currentUser.name] = "excluded";
        }
        enterDashboard();
      }
    }
  } catch (_) {
    sessionStorage.removeItem(SESSION_USER_KEY);
  }
}

function handleLogout() {
  currentUser = null;
  sessionStorage.removeItem(SESSION_USER_KEY);
  hideTargetName();
  document.getElementById("dashboardView").classList.add("hidden");
  document.getElementById("loginView").classList.remove("hidden");
}

// ============================================================================
// DASHBOARD, SLIDING CAROUSEL & SECRET REVEAL
// ============================================================================
function enterDashboard() {
  document.getElementById("loginView").classList.add("hidden");
  document.getElementById("dashboardView").classList.remove("hidden");

  document.getElementById("loggedInName").textContent = currentUser.name;
  document.getElementById("userAvatar").textContent = currentUser.name.charAt(0).toUpperCase();
  setSyncBadge(isFirebaseConnected ? "☁️ Gemt i skyen" : "💾 Gemt lokalt");

  hideTargetName();
  navigateToSlide(0);
  renderBaubleArenas();
  refreshArcadeData();
}

export function navigateToSlide(slideIndex) {
  currentSlideIndex = slideIndex;
  const track = document.getElementById("sliderTrack");
  track.style.transform = `translateX(-${slideIndex * 25}%)`;

  document.querySelectorAll(".nav-pill").forEach((pill) => {
    const idx = Number(pill.getAttribute("data-slide"));
    pill.classList.toggle("active", idx === slideIndex);
  });

  // Hide detective dropzones when on the Minigames slide (slide 3)
  const detControls = document.getElementById("detectiveControlsBox");
  if (slideIndex === 3) {
    detControls.classList.add("hidden");
    refreshArcadeData();
  } else {
    detControls.classList.remove("hidden");
  }
}

function toggleRevealTarget(e) {
  if (isTargetRevealed) {
    hideTargetName();
  } else {
    showTargetName(e);
  }
}

function showTargetName(e) {
  if (!currentUser) return;
  isTargetRevealed = true;
  const box = document.getElementById("targetRevealBox");
  const hiddenEl = document.getElementById("targetNameHidden");
  const visibleEl = document.getElementById("targetNameVisible");
  const subtextEl = document.getElementById("targetCountdownText");
  const btn = document.getElementById("toggleRevealBtn");

  box.classList.add("revealed");
  hiddenEl.classList.add("hidden");
  visibleEl.classList.remove("hidden");
  visibleEl.textContent = `🎁 ${currentUser.targetName}`;
  btn.textContent = "🙈 Skjul igen";

  const rect = box.getBoundingClientRect();
  triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);

  let secondsLeft = 10;
  subtextEl.textContent = `Skjules automatisk om ${secondsLeft} sekunder...`;

  if (revealTimer) clearInterval(revealTimer);
  revealTimer = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft <= 0) {
      hideTargetName();
    } else {
      subtextEl.textContent = `Skjules automatisk om ${secondsLeft} sekunder...`;
    }
  }, 1000);
}

function hideTargetName() {
  isTargetRevealed = false;
  if (revealTimer) {
    clearInterval(revealTimer);
    revealTimer = null;
  }
  const box = document.getElementById("targetRevealBox");
  const hiddenEl = document.getElementById("targetNameHidden");
  const visibleEl = document.getElementById("targetNameVisible");
  const subtextEl = document.getElementById("targetCountdownText");
  const btn = document.getElementById("toggleRevealBtn");

  box.classList.remove("revealed");
  hiddenEl.classList.remove("hidden");
  visibleEl.classList.add("hidden");
  visibleEl.textContent = "-";
  subtextEl.textContent = "Skjult så ingen i klassen ser det ved et uheld";
  btn.textContent = "👁️ Vis navn";
}

function setSyncBadge(text) {
  const badge = document.getElementById("syncStatusBadge");
  if (badge) badge.textContent = text;
}

// ============================================================================
// 3D JULEKUGLER MED NISSEHUER & DRAG-AND-DROP
// ============================================================================
function getClassmateStatus(name) {
  if (!currentUser) return "possible";
  return currentUser.statuses[name] || "possible";
}

function getClassmateNote(name) {
  if (!currentUser) return "";
  return currentUser.notes[name] || "";
}

function getBaubleInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getNissehueSvg() {
  return `
    <svg class="nissehue-svg" viewBox="0 0 100 70" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Red curved Santa hat body -->
      <path d="M14 50 C 18 18, 52 6, 86 30 C 70 28, 56 36, 52 50 Z" fill="#e11d38"/>
      <path d="M14 50 C 20 22, 50 10, 86 30 C 74 24, 45 25, 34 50 Z" fill="#f43f5e" opacity="0.65"/>
      <!-- White fluffy brim -->
      <rect x="8" y="45" width="52" height="13" rx="6.5" fill="#ffffff"/>
      <rect x="10" y="51" width="48" height="6" rx="3" fill="#e2e8f0"/>
      <!-- Fluffy white pom-pom at the tip -->
      <circle cx="87" cy="32" r="9.5" fill="#ffffff"/>
      <circle cx="85" cy="30" r="6" fill="#f8fafc"/>
    </svg>
  `;
}

function createBaubleHtml(name, index) {
  const status = getClassmateStatus(name);
  const note = getClassmateNote(name);
  const initials = getBaubleInitials(name);
  const colorIdx = index % 5;
  const pos = (currentUser.positions && currentUser.positions[name]) || { dx: 0, dy: 0 };
  const isSelf = currentUser && name === currentUser.name;

  const statusClass =
    status === "suspect" ? "is-suspect" : status === "excluded" ? "is-excluded" : "";

  return `
    <div
      class="julekugle-item bauble-color-${colorIdx} ${statusClass}"
      data-person="${escapeHtml(name)}"
      data-dx="${pos.dx || 0}"
      data-dy="${pos.dy || 0}"
      style="transform: translate(${pos.dx || 0}px, ${pos.dy || 0}px); animation-delay: ${(index % 10) * 0.03}s;"
    >
      <div class="bauble-string"></div>
      <div class="bauble-cap"></div>
      ${getNissehueSvg()}
      <div class="bauble-sphere">
        <div class="bauble-initials">${escapeHtml(initials)}</div>
        ${isSelf ? `<div style="font-size: 0.65rem; background: rgba(0,0,0,0.45); padding: 1px 6px; border-radius: 99px; margin-top: 2px;">Dig</div>` : ""}
      </div>
      ${note ? `<div class="bauble-note-indicator" title="${escapeHtml(note)}">📝</div>` : ""}
      <div class="bauble-name">${escapeHtml(name)}</div>
      <div class="bauble-quick-actions">
        ${
          status !== "possible"
            ? `<button type="button" class="mini-act-btn" data-quick-status="possible" data-person="${escapeHtml(name)}" title="Flyt til Mulige">🎄</button>`
            : ""
        }
        ${
          status !== "suspect"
            ? `<button type="button" class="mini-act-btn" data-quick-status="suspect" data-person="${escapeHtml(name)}" title="Markér som Mistænkt">⭐</button>`
            : ""
        }
        ${
          status !== "excluded"
            ? `<button type="button" class="mini-act-btn" data-quick-status="excluded" data-person="${escapeHtml(name)}" title="Udeluk (Flyt til Udelukkede)">❄️</button>`
            : ""
        }
      </div>
    </div>
  `;
}

function renderBaubleArenas() {
  if (!currentUser) return;

  const possibleNames = [];
  const suspectNames = [];
  const excludedNames = [];

  classRoster.forEach((name, idx) => {
    const st = getClassmateStatus(name);
    if (st === "excluded") excludedNames.push({ name, idx });
    else if (st === "suspect") {
      suspectNames.push({ name, idx });
      possibleNames.push({ name, idx }); // Suspects also appear on the main tree OR on Suspects page
    } else {
      possibleNames.push({ name, idx });
    }
  });

  // Update Pill Badges
  document.getElementById("navCountPossible").textContent = possibleNames.length;
  document.getElementById("navCountSuspect").textContent = suspectNames.length;
  document.getElementById("navCountExcluded").textContent = excludedNames.length;

  const q = searchQuery.trim().toLowerCase();
  const matchesFilter = (item) => {
    if (!q) return true;
    const note = getClassmateNote(item.name).toLowerCase();
    return item.name.toLowerCase().includes(q) || note.includes(q);
  };

  renderSingleArena(
    "arenaPossible",
    possibleNames.filter(matchesFilter),
    "Ingen mulige julekugler her endnu! Træk nogen tilbage fra Udelukkede hvis du er i tvivl."
  );
  renderSingleArena(
    "arenaSuspect",
    suspectNames.filter(matchesFilter),
    "Du har ikke markeret nogen hovedmistænkte endnu! Træk en julekugle op i ⭐ Mistænkt-feltet."
  );
  renderSingleArena(
    "arenaExcluded",
    excludedNames.filter(matchesFilter),
    "Ingen udelukkede endnu! Når du udelukker nogen, glider deres frosne julekugle herover."
  );
}

function renderSingleArena(elementId, items, emptyMessage) {
  const el = document.getElementById(elementId);
  if (!items.length) {
    el.innerHTML = `
      <div style="margin: auto; text-align: center; max-width: 340px; color: var(--text-muted-light); padding: 40px 16px;">
        <div style="font-size: 2.6rem; margin-bottom: 10px; opacity: 0.7;">🎄</div>
        <p style="font-size: 0.92rem;">${escapeHtml(emptyMessage)}</p>
      </div>
    `;
    return;
  }

  el.innerHTML = items.map((item) => createBaubleHtml(item.name, item.idx)).join("");
}

// ============================================================================
// POINTER DRAG & DROP FOR JULEKUGLER + ANIMATED PAGE SLIDE
// ============================================================================
function setupBaubleInteractions() {
  const arenas = [
    document.getElementById("arenaPossible"),
    document.getElementById("arenaSuspect"),
    document.getElementById("arenaExcluded")
  ];

  arenas.forEach((arena) => {
    arena.addEventListener("pointerdown", handleBaublePointerDown);
  });

  document.getElementById("resetPositionsBtn").addEventListener("click", () => {
    if (!currentUser) return;
    currentUser.positions = {};
    renderBaubleArenas();
    saveCurrentUserProgress();
  });
}

function handleBaublePointerDown(e) {
  // Check if user clicked one of the quick-action mini buttons first
  const quickBtn = e.target.closest("[data-quick-status]");
  if (quickBtn) {
    e.stopPropagation();
    const person = quickBtn.getAttribute("data-person");
    const targetStatus = quickBtn.getAttribute("data-quick-status");
    const baubleEl = quickBtn.closest(".julekugle-item");
    animateAndChangePersonStatus(person, targetStatus, baubleEl, true);
    return;
  }

  const bauble = e.target.closest(".julekugle-item");
  if (!bauble || !currentUser) return;

  e.preventDefault();
  const person = bauble.getAttribute("data-person");
  const startX = e.clientX;
  const startY = e.clientY;
  const initialDx = Number(bauble.getAttribute("data-dx") || 0);
  const initialDy = Number(bauble.getAttribute("data-dy") || 0);

  let hasMoved = false;
  let hoveredDropTarget = null;

  bauble.setPointerCapture(e.pointerId);
  bauble.classList.add("dragging");

  const dropTargets = Array.from(document.querySelectorAll("[data-drop-status]"));

  function onPointerMove(moveEvent) {
    const deltaX = moveEvent.clientX - startX;
    const deltaY = moveEvent.clientY - startY;

    if (Math.abs(deltaX) > 6 || Math.abs(deltaY) > 6) {
      hasMoved = true;
    }

    const nextDx = initialDx + deltaX;
    const nextDy = initialDy + deltaY;
    bauble.style.transform = `translate(${nextDx}px, ${nextDy}px) scale(1.1) rotate(${Math.max(-12, Math.min(12, deltaX * 0.08))}deg)`;

    // Check if pointer is over any dropzone or nav pill tab
    hoveredDropTarget = null;
    for (const target of dropTargets) {
      const rect = target.getBoundingClientRect();
      const inside =
        moveEvent.clientX >= rect.left &&
        moveEvent.clientX <= rect.right &&
        moveEvent.clientY >= rect.top &&
        moveEvent.clientY <= rect.bottom;

      if (inside) {
        hoveredDropTarget = target;
        target.classList.add("drag-active-target", "drop-hover");
      } else {
        target.classList.remove("drag-active-target", "drop-hover");
      }
    }
  }

  function onPointerUp(upEvent) {
    bauble.releasePointerCapture(upEvent.pointerId);
    bauble.classList.remove("dragging");
    bauble.removeEventListener("pointermove", onPointerMove);
    bauble.removeEventListener("pointerup", onPointerUp);
    bauble.removeEventListener("pointercancel", onPointerUp);

    dropTargets.forEach((t) => t.classList.remove("drag-active-target", "drop-hover"));

    if (!hasMoved) {
      // It was a tap/click! Open the detective note & action modal for this julekugle
      bauble.style.transform = `translate(${initialDx}px, ${initialDy}px)`;
      openBaubleModal(person);
      return;
    }

    // Did the user drop the julekugle onto a category dropzone / tab?
    if (hoveredDropTarget) {
      const newStatus = hoveredDropTarget.getAttribute("data-drop-status");
      if (newStatus) {
        // Reset custom offset when moving to a new category so it lands cleanly
        if (!currentUser.positions) currentUser.positions = {};
        currentUser.positions[person] = { dx: 0, dy: 0 };
        animateAndChangePersonStatus(person, newStatus, bauble, true);
        return;
      }
    }

    // Otherwise, save the free-form dragged position inside the arena!
    const finalDx = Math.round(initialDx + (upEvent.clientX - startX));
    const finalDy = Math.round(initialDy + (upEvent.clientY - startY));
    bauble.setAttribute("data-dx", finalDx);
    bauble.setAttribute("data-dy", finalDy);
    bauble.style.transform = `translate(${finalDx}px, ${finalDy}px)`;

    if (!currentUser.positions) currentUser.positions = {};
    currentUser.positions[person] = { dx: finalDx, dy: finalDy };
    saveCurrentUserProgress();
  }

  bauble.addEventListener("pointermove", onPointerMove);
  bauble.addEventListener("pointerup", onPointerUp);
  bauble.addEventListener("pointercancel", onPointerUp);
}

function animateAndChangePersonStatus(person, newStatus, baubleEl = null, slideToTargetPage = false) {
  if (!currentUser) return;

  const targetSlide = newStatus === "excluded" ? 2 : newStatus === "suspect" ? 1 : 0;
  const flyDirection = targetSlide >= currentSlideIndex ? "fly-right" : "fly-left";

  if (baubleEl) {
    const rect = baubleEl.getBoundingClientRect();
    triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
    baubleEl.classList.add(flyDirection);
  }

  currentUser.statuses[person] = newStatus;
  saveCurrentUserProgress();

  setTimeout(() => {
    renderBaubleArenas();
    if (slideToTargetPage && targetSlide !== currentSlideIndex) {
      navigateToSlide(targetSlide);
    }
  }, baubleEl ? 360 : 50);
}

// ============================================================================
// BAUBLE DETAIL MODAL (Detective Notes, Status Switch & Direct Challenge)
// ============================================================================
function openBaubleModal(person) {
  if (!currentUser) return;
  activeModalPerson = person;

  const modal = document.getElementById("baubleModal");
  document.getElementById("modalPersonName").textContent = `🎅 ${person}`;
  document.getElementById("modalNoteTextarea").value = getClassmateNote(person);

  const currentStatus = getClassmateStatus(person);
  document.querySelectorAll(".modal-status-btn").forEach((btn) => {
    const st = btn.getAttribute("data-set-status");
    if (st === currentStatus) {
      btn.style.background = "var(--crimson)";
      btn.style.borderColor = "var(--gold)";
    } else {
      btn.style.background = "";
      btn.style.borderColor = "";
    }
  });

  modal.classList.remove("hidden");
}

function closeBaubleModal() {
  document.getElementById("baubleModal").classList.add("hidden");
  activeModalPerson = null;
}

function handleSaveBaubleModal() {
  if (!currentUser || !activeModalPerson) return;
  const noteVal = document.getElementById("modalNoteTextarea").value.trim();
  currentUser.notes[activeModalPerson] = noteVal;
  saveCurrentUserProgress();
  renderBaubleArenas();
  closeBaubleModal();
}

// ============================================================================
// ADMIN PANEL & GOOGLE SHEETS IMPORTER
// ============================================================================
function toggleAdminPanel(forceOpen = null) {
  const adminView = document.getElementById("adminView");
  const isHidden = adminView.classList.contains("hidden");
  const shouldOpen = forceOpen !== null ? forceOpen : isHidden;

  if (shouldOpen) {
    adminView.classList.remove("hidden");
    adminView.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    adminView.classList.add("hidden");
  }
}

function handleAdminUnlock(e) {
  e.preventDefault();
  const code = document.getElementById("adminCodeInput").value.trim();
  const alertEl = document.getElementById("adminAuthAlert");

  if (code === ADMIN_CODE) {
    alertEl.classList.add("hidden");
    document.getElementById("adminLockBox").classList.add("hidden");
    document.getElementById("adminContentBox").classList.remove("hidden");

    const existingOverride = localStorage.getItem(LOCAL_FB_CONFIG_KEY);
    if (existingOverride) {
      document.getElementById("firebaseConfigTextarea").value = existingOverride;
    }

    const pasteInput = document.getElementById("sheetPasteInput");
    if (!pasteInput.value.trim()) {
      loadDemoRowsIntoAdmin();
    }
  } else {
    alertEl.textContent = "Forkert admin-kode! (Standardkoden i firebase-config.js er: nissechef2026)";
    alertEl.classList.remove("hidden");
  }
}

function parseGoogleSheetsText(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (!lines.length) return [];

  const rows = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let parts = line.includes("\t")
      ? line.split("\t")
      : line.includes(";")
      ? line.split(";")
      : line.split(",");

    parts = parts.map((p) => p.trim()).filter((p, idx, arr) => !(idx === arr.length - 1 && p === ""));

    if (i === 0) {
      const firstLower = (parts[0] || "").toLowerCase();
      const secondLower = (parts[1] || "").toLowerCase();
      if (
        (firstLower === "navn" || firstLower === "elev") &&
        (secondLower.includes("pin") || secondLower.includes("nisse") || secondLower.includes("modtager"))
      ) {
        continue;
      }
    }

    if (parts.length === 2) {
      rows.push({ name: parts[0], pin: "", targetName: parts[1] });
    } else if (parts.length >= 3) {
      if (/^\d{4}$/.test(parts[1])) {
        rows.push({ name: parts[0], pin: parts[1], targetName: parts[2] });
      } else if (/^\d{4}$/.test(parts[2])) {
        rows.push({ name: parts[0], targetName: parts[1], pin: parts[2] });
      } else {
        rows.push({ name: parts[0], pin: parts[1], targetName: parts[2] });
      }
    }
  }

  return rows;
}

function generateRandom4DigitPin(usedPins) {
  const blocked = new Set(["0000", "1111", "2222", "3333", "4444", "5555", "6666", "7777", "8888", "9999", "1234", "4321"]);
  for (let attempt = 0; attempt < 500; attempt++) {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    if (!blocked.has(pin) && !usedPins.has(pin)) {
      usedPins.add(pin);
      return pin;
    }
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

function handleSheetTextChanged() {
  const raw = document.getElementById("sheetPasteInput").value;
  adminParsedRows = parseGoogleSheetsText(raw);
  renderAdminPreviewAndValidate();
}

function handleGeneratePins() {
  if (!adminParsedRows.length) handleSheetTextChanged();
  if (!adminParsedRows.length) return;

  const usedPins = new Set(adminParsedRows.map((r) => r.pin).filter((p) => /^\d{4}$/.test(p)));
  const allAlreadyHaveValidPin = adminParsedRows.every((r) => /^\d{4}$/.test(r.pin));
  if (allAlreadyHaveValidPin) usedPins.clear();

  adminParsedRows = adminParsedRows.map((row) => ({
    ...row,
    pin: !allAlreadyHaveValidPin && /^\d{4}$/.test(row.pin) ? row.pin : generateRandom4DigitPin(usedPins)
  }));

  syncAdminRowsToTextarea();
  renderAdminPreviewAndValidate();
}

function syncAdminRowsToTextarea() {
  const tsv = adminParsedRows.map((r) => `${r.name}\t${r.pin}\t${r.targetName}`).join("\n");
  document.getElementById("sheetPasteInput").value = tsv;
}

async function handleCopyTsvBack() {
  if (!adminParsedRows.length) return;
  const header = "Navn\tPIN-kode\tEr nisseven for";
  const lines = adminParsedRows.map((r) => `${r.name}\t${r.pin}\t${r.targetName}`);
  const fullTsv = [header, ...lines].join("\n");

  try {
    await navigator.clipboard.writeText(fullTsv);
    showAdminAlert("📋 Tabellen (inkl. PIN-koder) er kopieret! Tryk Ctrl+V direkte i dit Google Sheet.", "success");
  } catch (_) {
    showAdminAlert("Kunne ikke kopiere automatisk – markér teksten i boksen ovenfor og tryk Ctrl+C.", "warning");
  }
}

function loadDemoRowsIntoAdmin() {
  adminParsedRows = DEMO_ROWS.map((r) => ({ ...r }));
  syncAdminRowsToTextarea();
  renderAdminPreviewAndValidate();
}

function validateAdminRows(rows) {
  const issues = [];
  if (!rows.length) return { valid: false, issues: ["Indsæt mindst 2 elever fra dit Google Sheet."] };

  const namesSet = new Set();
  const duplicateNames = new Set();
  const targetsCount = {};

  for (const r of rows) {
    const cleanName = r.name.trim();
    if (namesSet.has(cleanName.toLowerCase())) duplicateNames.add(cleanName);
    namesSet.add(cleanName.toLowerCase());

    const cleanTarget = r.targetName.trim().toLowerCase();
    if (cleanTarget) targetsCount[cleanTarget] = (targetsCount[cleanTarget] || 0) + 1;
  }

  if (duplicateNames.size > 0) {
    issues.push(`Dobbelt navn fundet: ${Array.from(duplicateNames).join(", ")}`);
  }

  for (const r of rows) {
    if (!r.name.trim()) issues.push("En række mangler elevens navn.");
    if (!/^\d{4}$/.test(r.pin)) {
      issues.push(`${r.name}: Mangler 4-cifret PIN-kode.`);
    }
    if (!r.targetName.trim()) {
      issues.push(`${r.name}: Mangler hvem personen er nisseven for.`);
    } else if (r.name.trim().toLowerCase() === r.targetName.trim().toLowerCase()) {
      issues.push(`⚠️ ${r.name} er sat til at være nisseven for sig selv!`);
    } else if (!namesSet.has(r.targetName.trim().toLowerCase())) {
      issues.push(`⚠️ "${r.targetName}" findes ikke i Navne-kolonnen.`);
    }
  }

  for (const [targetLower, count] of Object.entries(targetsCount)) {
    if (count > 1) {
      issues.push(`⚠️ "${targetLower}" står som "Nisse for" ${count} gange.`);
    }
  }

  return { valid: issues.length === 0, issues };
}

function renderAdminPreviewAndValidate() {
  const container = document.getElementById("previewContainer");
  const tbody = document.getElementById("previewTableBody");
  const countEl = document.getElementById("previewCount");
  const publishBtn = document.getElementById("publishRosterBtn");

  if (!adminParsedRows.length) {
    container.classList.add("hidden");
    showAdminAlert("", "hidden");
    return;
  }

  container.classList.remove("hidden");
  countEl.textContent = adminParsedRows.length;

  const namesSet = new Set(adminParsedRows.map((r) => r.name.trim().toLowerCase()));

  tbody.innerHTML = adminParsedRows
    .map((r) => {
      const pinOk = /^\d{4}$/.test(r.pin);
      const targetExists = namesSet.has(r.targetName.trim().toLowerCase());
      const isSelf = r.name.trim().toLowerCase() === r.targetName.trim().toLowerCase();

      let statusHtml = `<span style="color: #34d399; font-weight: 700;">✔ Klar</span>`;
      if (!pinOk) statusHtml = `<span style="color: var(--gold); font-weight: 700;">Mangler PIN</span>`;
      else if (isSelf) statusHtml = `<span style="color: #fb7185; font-weight: 700;">Nisse for sig selv!</span>`;
      else if (!targetExists) statusHtml = `<span style="color: #fb7185; font-weight: 700;">Ukendt navn</span>`;

      return `
        <tr>
          <td><strong>${escapeHtml(r.name)}</strong></td>
          <td><code>${pinOk ? escapeHtml(r.pin) : "----"}</code></td>
          <td>${escapeHtml(r.targetName)}</td>
          <td>${statusHtml}</td>
        </tr>
      `;
    })
    .join("");

  const validation = validateAdminRows(adminParsedRows);
  if (!validation.valid) {
    showAdminAlert(validation.issues.join(" • "), "warning");
    publishBtn.disabled = !adminParsedRows.every((r) => /^\d{4}$/.test(r.pin) && r.name && r.targetName);
  } else {
    showAdminAlert(`✔ Alt ser perfekt ud! Alle ${adminParsedRows.length} elever har en 4-cifret PIN-kode og en nisseven.`, "success");
    publishBtn.disabled = false;
  }
}

function showAdminAlert(message, type) {
  const alertEl = document.getElementById("adminValidationAlert");
  if (!message || type === "hidden") {
    alertEl.classList.add("hidden");
    return;
  }
  alertEl.className = `alert alert-${type}`;
  alertEl.textContent = message;
  alertEl.classList.remove("hidden");
}

async function handlePublishRoster() {
  if (!adminParsedRows.length) return;
  const btn = document.getElementById("publishRosterBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Gemmer og krypterer nissefordeling...";

  try {
    await saveRosterAndUsersToStorage(adminParsedRows);
    await loadClassRoster();
    triggerConfettiBurst();
    showAdminAlert(
      `🎉 Nissefordelingen med ${adminParsedRows.length} elever er nu gemt i ${
        isFirebaseConnected ? "Firebase Sky-databasen" : "den lokale database"
      }!`,
      "success"
    );
  } catch (err) {
    console.error("Fejl ved upload:", err);
    showAdminAlert("Der opstod en fejl ved upload til databasen: " + err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "🚀 Gem & Upload nissefordelingen til databasen";
  }
}

function parseRelaxedFirebaseConfig(rawInput) {
  const keys = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
  const result = {};
  for (const key of keys) {
    const regex = new RegExp(`${key}\\s*:\\s*["']([^"']+)["']`);
    const match = rawInput.match(regex);
    if (match && match[1]) result[key] = match[1].trim();
  }
  if (result.apiKey && result.projectId) return result;
  return null;
}

async function handleSaveFirebaseConfig() {
  const raw = document.getElementById("firebaseConfigTextarea").value.trim();
  const parsed = parseRelaxedFirebaseConfig(raw);
  if (!parsed) {
    showAdminAlert("Kunne ikke finde apiKey og projectId i teksten. Kopiér hele firebaseConfig-blokken.", "error");
    return;
  }
  localStorage.setItem(LOCAL_FB_CONFIG_KEY, JSON.stringify(parsed, null, 2));
  showAdminAlert("🔥 Firebase-konfiguration gemt! Forbinder til Firestore...", "success");
  await initDatabase();
}

async function handleClearFirebaseConfig() {
  localStorage.removeItem(LOCAL_FB_CONFIG_KEY);
  showAdminAlert("Skiftet til lokal demo-database.", "warning");
  await initDatabase();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ============================================================================
// BOOT & EVENT LISTENERS
// ============================================================================
function attachEventListeners() {
  document.getElementById("loginForm").addEventListener("submit", handleLogin);
  document.getElementById("logoutBtn").addEventListener("click", handleLogout);
  document.getElementById("toggleRevealBtn").addEventListener("click", toggleRevealTarget);

  // Sliding Navigation Pills
  document.querySelectorAll(".nav-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      const slideIdx = Number(pill.getAttribute("data-slide"));
      navigateToSlide(slideIdx);
    });
  });

  // Clicking a Dropzone Box also slides to that page
  document.querySelectorAll(".dropzone-box[data-goto-slide]").forEach((box) => {
    box.addEventListener("click", () => {
      const idx = Number(box.getAttribute("data-goto-slide"));
      navigateToSlide(idx);
    });
  });

  // Search Input
  document.getElementById("searchClassmateInput").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderBaubleArenas();
  });

  // Bauble Modal
  document.getElementById("closeBaubleModalBtn").addEventListener("click", closeBaubleModal);
  document.getElementById("saveBaubleModalBtn").addEventListener("click", handleSaveBaubleModal);

  document.querySelectorAll(".modal-status-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!activeModalPerson) return;
      const newStatus = btn.getAttribute("data-set-status");
      const person = activeModalPerson;
      // Save any note written so far
      currentUser.notes[person] = document.getElementById("modalNoteTextarea").value.trim();
      closeBaubleModal();
      animateAndChangePersonStatus(person, newStatus, null, true);
    });
  });

  document.getElementById("modalChallengePersonBtn").addEventListener("click", () => {
    if (!activeModalPerson) return;
    const person = activeModalPerson;
    currentUser.notes[person] = document.getElementById("modalNoteTextarea").value.trim();
    saveCurrentUserProgress();
    closeBaubleModal();
    navigateToSlide(3);
    openChallengeForPerson(person);
  });

  // Admin Panel
  document.getElementById("toggleAdminBtn").addEventListener("click", () => toggleAdminPanel());
  document.getElementById("openAdminFromBannerBtn").addEventListener("click", () => toggleAdminPanel(true));
  document.getElementById("closeAdminBtn").addEventListener("click", () => toggleAdminPanel(false));
  document.getElementById("adminAuthForm").addEventListener("submit", handleAdminUnlock);

  document.getElementById("sheetPasteInput").addEventListener("input", handleSheetTextChanged);
  document.getElementById("generatePinsBtn").addEventListener("click", handleGeneratePins);
  document.getElementById("copyTsvBackBtn").addEventListener("click", handleCopyTsvBack);
  document.getElementById("loadDemoSheetBtn").addEventListener("click", loadDemoRowsIntoAdmin);
  document.getElementById("publishRosterBtn").addEventListener("click", handlePublishRoster);

  document.getElementById("saveFirebaseConfigBtn").addEventListener("click", handleSaveFirebaseConfig);
  document.getElementById("clearFirebaseConfigBtn").addEventListener("click", handleClearFirebaseConfig);
}

initSnowAndParticles();
attachEventListeners();
setupBaubleInteractions();
initArcadeSystem({
  getDb: () => db,
  getFirestoreApi: () => firestoreApi,
  isFirebase: () => isFirebaseConnected,
  getCurrentUser: () => currentUser,
  getClassRoster: () => classRoster,
  triggerConfetti: () => triggerConfettiBurst()
});
initDatabase();
