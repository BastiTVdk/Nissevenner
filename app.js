import * as fbConfigModule from "./firebase-config.js";
import { initArcadeSystem, refreshArcadeData, openChallengeForPerson } from "./minigames.js";
import { playSound, isSoundMuted, toggleSoundMute } from "./sound.js";

const fileFirebaseConfig = fbConfigModule.firebaseConfig;
const ADMIN_CODE_HASH =
  fbConfigModule.ADMIN_CODE_HASH ||
  "175f772b5346f52a6fa5f0f48aa5421c82f12e839cbfba6d5bed9a1b512e71a8";

// ============================================================================
// STATE & STORAGE KEYS
// ============================================================================
const LOCAL_ROSTER_KEY = "nisse_local_roster_v1";
const LOCAL_PROFILES_KEY = "nisse_local_profiles_v1";
const LOCAL_USERS_KEY = "nisse_local_users_v1";
const SESSION_USER_KEY = "nisse_active_session_v1";
const LOGIN_LOCKOUT_KEY = "nisse_login_lockout_v1";

let db = null;
let firestoreApi = null;
let isFirebaseConnected = false;

let classRoster = [];
let classProfiles = {};
let currentUser = null; // { docId, name, pin, targetName, encryptedTargetName, statuses: {}, notes: {}, positions: {} }

let currentMainPage = "home";
let currentDetectiveSlide = 0;
let detectiveLayoutMode = "grid";
let searchQuery = "";

let revealTimer = null;
let isTargetRevealed = false;
let activeModalPerson = null;
let selectedProfileColorIdx = 0;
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

  const snowflakes = Array.from({ length: 60 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1.2 + Math.random() * 2.6,
    speedY: 0.35 + Math.random() * 1.0,
    speedX: -0.25 + Math.random() * 0.5,
    opacity: 0.22 + Math.random() * 0.5
  }));

  function frame() {
    ctx.clearRect(0, 0, width, height);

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

    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.18;
      p.alpha -= 0.015;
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
  for (let i = 0; i < 50; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 7;
    confettiParticles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3.2,
      size: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
      rot: Math.random() * Math.PI,
      vRot: -0.15 + Math.random() * 0.3
    });
  }
}

// ============================================================================
// CRYPTOGRAPHY: SHA-256 HASHING & AES-256-GCM END-TO-END ENCRYPTION
// ============================================================================
async function sha256Hex(inputStr) {
  if (window.crypto && window.crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(inputStr);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Fallback if non-secure context
  let h1 = 0xdeadbeef ^ inputStr.length;
  let h2 = 0x41c6ce57 ^ inputStr.length;
  for (let i = 0, ch; i < inputStr.length; i++) {
    ch = inputStr.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

async function computeUserDocId(name, pin) {
  const normalized = `nisse_doc_v2::${name.trim().toLowerCase()}::${pin.trim()}`;
  const fullHash = await sha256Hex(normalized);
  return fullHash.slice(0, 32);
}

// Legacy docId check so existing uploaded users in Firebase continue working seamlessly
async function computeLegacyUserDocId(name, pin) {
  const normalized = `${name.trim().toLowerCase()}::${pin.trim()}`;
  const fullHash = await sha256Hex(normalized);
  return fullHash.slice(0, 32);
}

async function computeAdminCodeHash(rawCode) {
  const normalized = `nisse_admin_salt_2026_v1::${rawCode.trim().toLowerCase()}`;
  return await sha256Hex(normalized);
}

async function deriveAesKey(name, pin) {
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(`${name.trim().toLowerCase()}::${pin.trim()}`),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode("nissevenner_aes_salt_2026"),
      iterations: 50000,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function bytesToBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function encryptTargetName(plainTarget, studentName, pin) {
  if (!window.crypto || !window.crypto.subtle) {
    return plainTarget;
  }
  try {
    const key = await deriveAesKey(studentName, pin);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plainTarget.trim());
    const cipherBuf = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
    return `enc_v1:${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(cipherBuf))}`;
  } catch (e) {
    console.warn("AES-kryptering fallback:", e);
    return plainTarget;
  }
}

async function decryptTargetName(storedTarget, studentName, pin) {
  if (!storedTarget || !storedTarget.startsWith("enc_v1:")) {
    return storedTarget; // Backward compatible with already uploaded plaintext targetName
  }
  try {
    const parts = storedTarget.split(":");
    if (parts.length !== 3) return storedTarget;
    const iv = base64ToBytes(parts[1]);
    const cipherBytes = base64ToBytes(parts[2]);
    const key = await deriveAesKey(studentName, pin);
    const plainBuf = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBytes);
    return new TextDecoder().decode(plainBuf);
  } catch (e) {
    console.error("Kunne ikke dekryptere nisseven:", e);
    return null;
  }
}

// ============================================================================
// FIREBASE INITIALIZATION
// ============================================================================
function getEffectiveFirebaseConfig() {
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
    } catch (err) {
      console.error("Fejl ved forbindelse til Firebase:", err);
      isFirebaseConnected = false;
    }
  } else {
    isFirebaseConnected = false;
  }

  await ensureDemoDataIfEmpty();
  await loadClassRosterAndProfiles();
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
async function loadClassRosterAndProfiles() {
  const select = document.getElementById("studentSelect");
  if (select) select.innerHTML = `<option value="">Indlæser klasseliste...</option>`;

  try {
    if (isFirebaseConnected) {
      const { doc, getDoc } = firestoreApi;
      const snap = await getDoc(doc(db, "nisse_meta", "roster"));
      if (snap.exists()) {
        const data = snap.data();
        const names = Array.isArray(data.names) ? data.names : [];
        classRoster = [...names].sort((a, b) => a.localeCompare(b, "da"));
        classProfiles = data.profiles || {};
      } else {
        classRoster = [];
        classProfiles = {};
      }
    } else {
      const raw = localStorage.getItem(LOCAL_ROSTER_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      classRoster = [...parsed].sort((a, b) => a.localeCompare(b, "da"));
      const rawProf = localStorage.getItem(LOCAL_PROFILES_KEY);
      classProfiles = rawProf ? JSON.parse(rawProf) : {};
    }
  } catch (err) {
    console.error("Kunne ikke hente klasseliste:", err);
    classRoster = [];
  }

  renderStudentDropdown();
}

function getPersonProfile(originalName) {
  const defaultIdx = Math.abs(hashCode(originalName)) % 5;
  const prof = classProfiles[originalName] || {};
  return {
    displayName: prof.displayName || originalName,
    nickname: prof.nickname || "",
    colorIdx: prof.colorIdx !== undefined ? Number(prof.colorIdx) : defaultIdx,
    wishNote: prof.wishNote || ""
  };
}

function getDisplayName(originalName) {
  return getPersonProfile(originalName).displayName;
}

function getNickname(originalName) {
  return getPersonProfile(originalName).nickname;
}

function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return h;
}

function renderStudentDropdown() {
  const select = document.getElementById("studentSelect");
  if (!select) return;

  if (!classRoster.length) {
    select.innerHTML = `<option value="">Ingen elever indlæst endnu (Klik på Nissechef-linket herunder)</option>`;
    return;
  }

  select.innerHTML =
    `<option value="">-- Vælg dit navn (${classRoster.length} elever) --</option>` +
    classRoster
      .map((name) => {
        const prof = getPersonProfile(name);
        const label =
          prof.displayName !== name
            ? `${prof.displayName} (${name})`
            : prof.nickname
            ? `${name} ("${prof.nickname}")`
            : name;
        return `<option value="${escapeHtml(name)}">${escapeHtml(label)}</option>`;
      })
      .join("");
}

async function fetchUserByNameAndPin(name, pin) {
  // Check both v2 salted docId and legacy docId so already-uploaded data in Firebase works without re-import!
  const v2DocId = await computeUserDocId(name, pin);
  const legacyDocId = await computeLegacyUserDocId(name, pin);

  if (isFirebaseConnected) {
    const { doc, getDoc, setDoc } = firestoreApi;
    let snap = await getDoc(doc(db, "nisse_users", v2DocId));
    let activeDocId = v2DocId;

    if (!snap.exists()) {
      snap = await getDoc(doc(db, "nisse_users", legacyDocId));
      activeDocId = legacyDocId;
    }
    if (!snap.exists()) return null;

    const data = snap.data();
    const rawTarget = data.targetName || "";
    const decryptedTarget = await decryptTargetName(rawTarget, name, pin);
    if (!decryptedTarget) return null;

    // Automatically upgrade plaintext targetName in Firestore to AES-256-GCM ciphertext!
    let encryptedTarget = rawTarget;
    if (!rawTarget.startsWith("enc_v1:")) {
      encryptedTarget = await encryptTargetName(decryptedTarget, name, pin);
      try {
        await setDoc(doc(db, "nisse_users", activeDocId), { targetName: encryptedTarget }, { merge: true });
      } catch (_) {}
    }

    return {
      docId: activeDocId,
      name: data.name,
      targetName: decryptedTarget,
      encryptedTargetName: encryptedTarget,
      statuses: data.statuses || {},
      notes: data.notes || {},
      positions: data.positions || {}
    };
  } else {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const user = map[v2DocId] || map[legacyDocId];
    const activeDocId = map[v2DocId] ? v2DocId : legacyDocId;
    if (!user) return null;

    const decryptedTarget = await decryptTargetName(user.targetName, name, pin);
    if (!decryptedTarget) return null;

    return {
      docId: activeDocId,
      name: user.name,
      targetName: decryptedTarget,
      encryptedTargetName: user.targetName,
      statuses: user.statuses || {},
      notes: user.notes || {},
      positions: user.positions || {}
    };
  }
}

async function saveCurrentUserProgress() {
  if (!currentUser) return;

  try {
    const payload = {
      name: currentUser.name,
      targetName: currentUser.encryptedTargetName || currentUser.targetName,
      statuses: currentUser.statuses,
      notes: currentUser.notes,
      positions: currentUser.positions || {},
      updatedAt: new Date().toISOString()
    };

    if (isFirebaseConnected) {
      const { doc, setDoc } = firestoreApi;
      await setDoc(doc(db, "nisse_users", currentUser.docId), payload, { merge: true });
    } else {
      const raw = localStorage.getItem(LOCAL_USERS_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[currentUser.docId] = payload;
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(map));
    }
  } catch (err) {
    console.error("Fejl ved gemning:", err);
  }
}

async function savePublicPersonProfile(originalName, profileData) {
  classProfiles[originalName] = profileData;

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(
      doc(db, "nisse_meta", "roster"),
      {
        profiles: {
          [originalName]: profileData
        }
      },
      { merge: true }
    );
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }
}

async function saveRosterAndUsersToStorage(rows) {
  const names = rows.map((r) => r.name.trim());

  if (isFirebaseConnected) {
    const { doc, getDoc, setDoc } = firestoreApi;
    await setDoc(
      doc(db, "nisse_meta", "roster"),
      {
        names,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );

    for (const row of rows) {
      const docId = await computeLegacyUserDocId(row.name, row.pin);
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

      // Encrypt targetName with AES-256-GCM using the student's PIN before saving to Firebase!
      const encryptedTarget = await encryptTargetName(row.targetName.trim(), row.name, row.pin);

      await setDoc(userRef, {
        name: row.name.trim(),
        targetName: encryptedTarget,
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
      const docId = await computeLegacyUserDocId(row.name, row.pin);
      const prev = existingMap[docId] || {};
      const encryptedTarget = await encryptTargetName(row.targetName.trim(), row.name, row.pin);
      nextMap[docId] = {
        name: row.name.trim(),
        targetName: encryptedTarget,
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
// LOGIN & BRUTE-FORCE RATE LIMITING
// ============================================================================
function checkLoginLockout() {
  try {
    const raw = localStorage.getItem(LOGIN_LOCKOUT_KEY);
    if (!raw) return { locked: false, secondsLeft: 0 };
    const state = JSON.parse(raw);
    if (state.lockUntil && Date.now() < state.lockUntil) {
      return {
        locked: true,
        secondsLeft: Math.ceil((state.lockUntil - Date.now()) / 1000)
      };
    }
    return { locked: false, secondsLeft: 0 };
  } catch (_) {
    return { locked: false, secondsLeft: 0 };
  }
}

function recordFailedLoginAttempt() {
  try {
    const raw = localStorage.getItem(LOGIN_LOCKOUT_KEY);
    const state = raw ? JSON.parse(raw) : { count: 0, lockUntil: 0 };
    state.count = (state.count || 0) + 1;
    if (state.count >= 5) {
      state.lockUntil = Date.now() + 30 * 1000; // 30 seconds lockout after 5 wrong attempts
      state.count = 0;
    }
    localStorage.setItem(LOGIN_LOCKOUT_KEY, JSON.stringify(state));
  } catch (_) {}
}

function clearFailedLoginAttempts() {
  localStorage.removeItem(LOGIN_LOCKOUT_KEY);
}

async function handleLogin(e) {
  e.preventDefault();
  const lock = checkLoginLockout();
  if (lock.locked) {
    playSound("miss");
    showLoginError(`⏳ For mange forkerte PIN-forsøg. Vent venligst ${lock.secondsLeft} sekunder før du prøver igen.`);
    return;
  }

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
  submitBtn.textContent = "🎄 Dekrypterer din nisseprofil...";

  try {
    const userRecord = await fetchUserByNameAndPin(name, pin);
    if (!userRecord) {
      recordFailedLoginAttempt();
      playSound("miss");
      showLoginError(`Forkert 4-cifret PIN-kode for ${name}. Tjek at du har valgt dit eget navn!`);
      return;
    }

    clearFailedLoginAttempts();
    currentUser = userRecord;
    if (!currentUser.statuses[currentUser.name]) {
      currentUser.statuses[currentUser.name] = "excluded";
    }

    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify({ name, pin }));
    document.getElementById("pinInput").value = "";
    playSound("reveal");
    enterAuthenticatedApp();
  } catch (err) {
    console.error(err);
    showLoginError("Der opstod en fejl ved login. Prøv igen.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "🎄 Log ind i Nisseportalen";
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
        enterAuthenticatedApp();
      }
    }
  } catch (_) {
    sessionStorage.removeItem(SESSION_USER_KEY);
  }
}

function handleLogout() {
  playSound("pop");
  currentUser = null;
  sessionStorage.removeItem(SESSION_USER_KEY);
  hideTargetName();
  document.getElementById("appNavbar").classList.add("hidden");
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("loginView").classList.remove("hidden");
}

// ============================================================================
// MAIN NAVIGATION & HEADER SWITCHING
// ============================================================================
function enterAuthenticatedApp() {
  document.getElementById("loginView").classList.add("hidden");
  document.getElementById("appNavbar").classList.remove("hidden");
  document.getElementById("appShell").classList.remove("hidden");

  hideTargetName();
  refreshHeaderAndHomeUI();
  renderBaubleArenas();
  populateProfileForm();
  navigateToPage("home");
  refreshArcadeData();
}

export function navigateToPage(pageId) {
  currentMainPage = pageId;

  const pages = {
    home: document.getElementById("pageHome"),
    detective: document.getElementById("pageDetective"),
    arcade: document.getElementById("pageArcade"),
    profile: document.getElementById("pageProfile")
  };

  Object.entries(pages).forEach(([key, el]) => {
    if (el) el.classList.toggle("hidden", key !== pageId);
  });

  document.querySelectorAll(".header-nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-page") === pageId);
  });

  if (pageId === "home") {
    refreshHeaderAndHomeUI();
    refreshArcadeData();
  } else if (pageId === "detective") {
    renderBaubleArenas();
  } else if (pageId === "arcade") {
    refreshArcadeData();
  } else if (pageId === "profile") {
    populateProfileForm();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function refreshHeaderAndHomeUI() {
  if (!currentUser) return;
  const myProf = getPersonProfile(currentUser.name);

  document.getElementById("headerUserName").textContent = myProf.displayName;
  document.getElementById("headerAvatarDot").textContent = getBaubleInitials(myProf.displayName);

  const welcomeTitle = document.getElementById("homeWelcomeTitle");
  if (myProf.nickname) {
    welcomeTitle.textContent = `Glædelig jul, ${myProf.displayName} ("${myProf.nickname}")! 🎅`;
  } else {
    welcomeTitle.textContent = `Glædelig jul, ${myProf.displayName}! 🎅`;
  }

  const summaryEl = document.getElementById("homeProfileSummary");
  summaryEl.innerHTML = `
    <div style="margin-bottom: 4px;">
      <span style="color: var(--text-muted);">Visningsnavn:</span>
      <strong>${escapeHtml(myProf.displayName)}</strong>
    </div>
    <div style="margin-bottom: 4px;">
      <span style="color: var(--text-muted);">Kaldenavn:</span>
      <strong style="color: var(--gold-light);">${myProf.nickname ? `"${escapeHtml(myProf.nickname)}"` : "Ikke valgt endnu"}</strong>
    </div>
    <div>
      <span style="color: var(--text-muted);">Dit ønske/hint:</span>
      <em style="color: #e2e8f0;">${myProf.wishNote ? escapeHtml(myProf.wishNote) : "Intet ønske skrevet endnu"}</em>
    </div>
  `;
}

// ============================================================================
// SECRET TARGET REVEAL (On Home Page)
// ============================================================================
function toggleRevealTarget() {
  if (isTargetRevealed) {
    playSound("pop");
    hideTargetName();
  } else {
    showTargetName();
  }
}

function showTargetName() {
  if (!currentUser) return;
  isTargetRevealed = true;
  playSound("reveal");

  const box = document.getElementById("targetRevealBox");
  const hiddenEl = document.getElementById("targetNameHidden");
  const visibleWrap = document.getElementById("targetNameVisibleWrap");
  const visibleEl = document.getElementById("targetNameVisible");
  const nickEl = document.getElementById("targetNicknameVisible");
  const wishEl = document.getElementById("targetWishVisible");
  const subtextEl = document.getElementById("targetCountdownText");
  const btn = document.getElementById("toggleRevealBtn");

  const targetProf = getPersonProfile(currentUser.targetName);

  box.classList.add("revealed");
  hiddenEl.classList.add("hidden");
  visibleWrap.classList.remove("hidden");
  visibleEl.textContent = `🎁 ${targetProf.displayName}`;

  if (targetProf.nickname) {
    nickEl.textContent = `"${targetProf.nickname}"`;
    nickEl.classList.remove("hidden");
  } else {
    nickEl.textContent = "";
    nickEl.classList.add("hidden");
  }

  if (targetProf.wishNote) {
    wishEl.innerHTML = `<strong>💡 ${escapeHtml(targetProf.displayName)}s ønske/hint til dig:</strong><br/>"${escapeHtml(targetProf.wishNote)}"`;
    wishEl.classList.remove("hidden");
  } else {
    wishEl.classList.add("hidden");
  }

  btn.textContent = "🙈 Skjul navn igen";

  const rect = box.getBoundingClientRect();
  triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);

  let secondsLeft = 12;
  subtextEl.textContent = `Skjules automatisk om ${secondsLeft}s`;

  if (revealTimer) clearInterval(revealTimer);
  revealTimer = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft <= 0) {
      hideTargetName();
    } else {
      subtextEl.textContent = `Skjules automatisk om ${secondsLeft}s`;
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
  const visibleWrap = document.getElementById("targetNameVisibleWrap");
  const subtextEl = document.getElementById("targetCountdownText");
  const btn = document.getElementById("toggleRevealBtn");

  box.classList.remove("revealed");
  hiddenEl.classList.remove("hidden");
  visibleWrap.classList.add("hidden");
  subtextEl.textContent = "👀 Pas på nysgerrige blikke";
  btn.textContent = "👁️ Vis hvem jeg er nisse for";
}

// ============================================================================
// PAGE 2: 🎄 NISSE-DETEKTIVEN
// ============================================================================
export function navigateToDetectiveSlide(slideIdx) {
  currentDetectiveSlide = slideIdx;
  const track = document.getElementById("detectiveSliderTrack");
  if (track) {
    track.style.transform = `translateX(-${slideIdx * 33.3333}%)`;
  }

  const classes = ["active-possible", "active-suspect", "active-excluded"];
  document.querySelectorAll(".detective-subtab").forEach((tab) => {
    const idx = Number(tab.getAttribute("data-detective-slide"));
    tab.classList.remove("active-possible", "active-suspect", "active-excluded");
    if (idx === slideIdx) {
      tab.classList.add(classes[idx]);
    }
  });
}

function setDetectiveLayoutMode(mode) {
  detectiveLayoutMode = mode;
  playSound("pop");

  document.getElementById("viewModeGridBtn").classList.toggle("active", mode === "grid");
  document.getElementById("viewModeFreeBtn").classList.toggle("active", mode === "free");
  document.getElementById("resetPositionsBtn").classList.toggle("hidden", mode !== "free");

  ["arenaPossible", "arenaSuspect", "arenaExcluded"].forEach((id) => {
    const el = document.getElementById(id);
    el.classList.toggle("layout-grid", mode === "grid");
    el.classList.toggle("layout-free", mode === "free");
  });

  renderBaubleArenas();
}

function getClassmateStatus(name) {
  if (!currentUser) return "possible";
  return currentUser.statuses[name] || "possible";
}

function getClassmateNote(name) {
  if (!currentUser) return "";
  return currentUser.notes[name] || "";
}

function getBaubleInitials(name) {
  const parts = String(name || "").trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return String(name || "N").slice(0, 2).toUpperCase();
}

function getNissehueSvg() {
  return `
    <svg class="nissehue-svg" viewBox="0 0 100 70" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 50 C 18 18, 52 6, 86 30 C 70 28, 56 36, 52 50 Z" fill="#e11d38"/>
      <path d="M14 50 C 20 22, 50 10, 86 30 C 74 24, 45 25, 34 50 Z" fill="#f43f5e" opacity="0.65"/>
      <rect x="8" y="45" width="52" height="13" rx="6.5" fill="#ffffff"/>
      <rect x="10" y="51" width="48" height="6" rx="3" fill="#e2e8f0"/>
      <circle cx="87" cy="32" r="9.5" fill="#ffffff"/>
      <circle cx="85" cy="30" r="6" fill="#f8fafc"/>
    </svg>
  `;
}

function createBaubleHtml(originalName, index) {
  const status = getClassmateStatus(originalName);
  const note = getClassmateNote(originalName);
  const prof = getPersonProfile(originalName);
  const initials = getBaubleInitials(prof.displayName);
  const colorIdx = prof.colorIdx;
  const isSelf = currentUser && originalName === currentUser.name;

  const pos =
    detectiveLayoutMode === "free" && currentUser.positions && currentUser.positions[originalName]
      ? currentUser.positions[originalName]
      : { dx: 0, dy: 0 };

  const statusClass =
    status === "suspect" ? "is-suspect" : status === "excluded" ? "is-excluded" : "";

  return `
    <div
      class="julekugle-item bauble-color-${colorIdx} ${statusClass}"
      data-person="${escapeHtml(originalName)}"
      data-dx="${pos.dx || 0}"
      data-dy="${pos.dy || 0}"
      style="transform: translate(${pos.dx || 0}px, ${pos.dy || 0}px); animation-delay: ${(index % 12) * 0.025}s;"
    >
      <div class="bauble-visual-wrap">
        <div class="bauble-cap"></div>
        ${getNissehueSvg()}
        <div class="bauble-sphere">
          <div class="bauble-initials">${escapeHtml(initials)}</div>
          ${isSelf ? `<div style="font-size: 0.62rem; background: rgba(0,0,0,0.5); padding: 1px 6px; border-radius: 99px;">Dig</div>` : ""}
        </div>
      </div>

      <div class="bauble-person-name" title="${escapeHtml(prof.displayName)}">${escapeHtml(prof.displayName)}</div>
      ${prof.nickname ? `<div class="bauble-nickname-tag">"${escapeHtml(prof.nickname)}"</div>` : ""}
      ${note ? `<div class="bauble-note-snippet" title="${escapeHtml(note)}">📝 ${escapeHtml(note)}</div>` : ""}

      <div class="bauble-action-row">
        ${
          status !== "possible"
            ? `<button type="button" class="bauble-pill-btn" data-quick-status="possible" data-person="${escapeHtml(originalName)}" title="Flyt til Mulige">🎄 Mulig</button>`
            : ""
        }
        ${
          status !== "suspect"
            ? `<button type="button" class="bauble-pill-btn" data-quick-status="suspect" data-person="${escapeHtml(originalName)}" title="Markér som Mistænkt">⭐ Mistænk</button>`
            : ""
        }
        ${
          status !== "excluded"
            ? `<button type="button" class="bauble-pill-btn" data-quick-status="excluded" data-person="${escapeHtml(originalName)}" title="Udeluk">❄️ Udeluk</button>`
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
    if (st === "excluded") {
      excludedNames.push({ name, idx });
    } else if (st === "suspect") {
      suspectNames.push({ name, idx });
      possibleNames.push({ name, idx });
    } else {
      possibleNames.push({ name, idx });
    }
  });

  document.getElementById("navCountPossible").textContent = possibleNames.length;
  document.getElementById("navCountSuspect").textContent = suspectNames.length;
  document.getElementById("navCountExcluded").textContent = excludedNames.length;
  document.getElementById("headerPossibleBadge").textContent = possibleNames.length;

  document.getElementById("homeStatPossible").textContent = possibleNames.length;
  document.getElementById("homeStatSuspect").textContent = suspectNames.length;
  document.getElementById("homeStatExcluded").textContent = excludedNames.length;

  const q = searchQuery.trim().toLowerCase();
  const matchesFilter = (item) => {
    if (!q) return true;
    const note = getClassmateNote(item.name).toLowerCase();
    const prof = getPersonProfile(item.name);
    return (
      item.name.toLowerCase().includes(q) ||
      prof.displayName.toLowerCase().includes(q) ||
      prof.nickname.toLowerCase().includes(q) ||
      note.includes(q)
    );
  };

  renderSingleArena(
    "arenaPossible",
    possibleNames.filter(matchesFilter),
    "Ingen mulige julekugler her! Du kan flytte folk tilbage fra Udelukkede hvis du kommer i tvivl."
  );
  renderSingleArena(
    "arenaSuspect",
    suspectNames.filter(matchesFilter),
    "Ingen hovedmistænkte endnu! Klik på '⭐ Mistænk' på en julekugle eller træk kuglen op på denne fane."
  );
  renderSingleArena(
    "arenaExcluded",
    excludedNames.filter(matchesFilter),
    "Ingen udelukkede endnu! Når du klikker '❄️ Udeluk' eller trækker en julekugle herop, glider den herover."
  );
}

function renderSingleArena(elementId, items, emptyMessage) {
  const el = document.getElementById(elementId);
  if (!items.length) {
    el.innerHTML = `
      <div style="grid-column: 1 / -1; margin: auto; text-align: center; max-width: 380px; color: var(--text-muted); padding: 48px 16px;">
        <div style="font-size: 2.6rem; margin-bottom: 10px; opacity: 0.75;">🎄</div>
        <p style="font-size: 0.92rem;">${escapeHtml(emptyMessage)}</p>
      </div>
    `;
    return;
  }

  el.innerHTML = items.map((item) => createBaubleHtml(item.name, item.idx)).join("");
}

// ============================================================================
// DRAG-AND-DROP & CLICK INTERACTIONS FOR JULEKUGLER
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

  document.getElementById("viewModeGridBtn").addEventListener("click", () => setDetectiveLayoutMode("grid"));
  document.getElementById("viewModeFreeBtn").addEventListener("click", () => setDetectiveLayoutMode("free"));

  document.getElementById("resetPositionsBtn").addEventListener("click", () => {
    if (!currentUser) return;
    playSound("pop");
    currentUser.positions = {};
    renderBaubleArenas();
    saveCurrentUserProgress();
  });
}

function handleBaublePointerDown(e) {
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
      if (!hasMoved) playSound("pop");
      hasMoved = true;
    }

    const nextDx = initialDx + deltaX;
    const nextDy = initialDy + deltaY;
    bauble.style.transform = `translate(${nextDx}px, ${nextDy}px) scale(1.08) rotate(${Math.max(-10, Math.min(10, deltaX * 0.07))}deg)`;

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
        target.classList.add("drag-active-target");
      } else {
        target.classList.remove("drag-active-target");
      }
    }
  }

  function onPointerUp(upEvent) {
    bauble.releasePointerCapture(upEvent.pointerId);
    bauble.classList.remove("dragging");
    bauble.removeEventListener("pointermove", onPointerMove);
    bauble.removeEventListener("pointerup", onPointerUp);
    bauble.removeEventListener("pointercancel", onPointerUp);

    dropTargets.forEach((t) => t.classList.remove("drag-active-target"));

    if (!hasMoved) {
      playSound("pop");
      bauble.style.transform = `translate(${initialDx}px, ${initialDy}px)`;
      openBaubleModal(person);
      return;
    }

    if (hoveredDropTarget) {
      const newStatus = hoveredDropTarget.getAttribute("data-drop-status");
      if (newStatus) {
        if (!currentUser.positions) currentUser.positions = {};
        currentUser.positions[person] = { dx: 0, dy: 0 };
        animateAndChangePersonStatus(person, newStatus, bauble, true);
        return;
      }
    }

    if (detectiveLayoutMode === "free") {
      const finalDx = Math.round(initialDx + (upEvent.clientX - startX));
      const finalDy = Math.round(initialDy + (upEvent.clientY - startY));
      bauble.setAttribute("data-dx", finalDx);
      bauble.setAttribute("data-dy", finalDy);
      bauble.style.transform = `translate(${finalDx}px, ${finalDy}px)`;

      if (!currentUser.positions) currentUser.positions = {};
      currentUser.positions[person] = { dx: finalDx, dy: finalDy };
      saveCurrentUserProgress();
    } else {
      bauble.style.transform = `translate(0px, 0px)`;
    }
  }

  bauble.addEventListener("pointermove", onPointerMove);
  bauble.addEventListener("pointerup", onPointerUp);
  bauble.addEventListener("pointercancel", onPointerUp);
}

function animateAndChangePersonStatus(person, newStatus, baubleEl = null, slideToTargetPage = false) {
  if (!currentUser) return;

  if (newStatus === "excluded") playSound("freeze");
  else if (newStatus === "suspect") playSound("suspect");
  else playSound("pop");

  const targetSlide = newStatus === "excluded" ? 2 : newStatus === "suspect" ? 1 : 0;
  const flyDirection = targetSlide >= currentDetectiveSlide ? "fly-right" : "fly-left";

  if (baubleEl) {
    const rect = baubleEl.getBoundingClientRect();
    triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
    baubleEl.classList.add(flyDirection);
  }

  currentUser.statuses[person] = newStatus;
  saveCurrentUserProgress();

  setTimeout(() => {
    renderBaubleArenas();
    if (slideToTargetPage && targetSlide !== currentDetectiveSlide) {
      navigateToDetectiveSlide(targetSlide);
    }
  }, baubleEl ? 340 : 40);
}

// ============================================================================
// BAUBLE DETAIL MODAL
// ============================================================================
function openBaubleModal(person) {
  if (!currentUser) return;
  activeModalPerson = person;
  const prof = getPersonProfile(person);

  const modal = document.getElementById("baubleModal");
  document.getElementById("modalPersonName").textContent = `🎅 ${prof.displayName}`;
  document.getElementById("modalPersonNickname").textContent = prof.nickname ? `"${prof.nickname}"` : "";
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
  playSound("pop");
  const noteVal = document.getElementById("modalNoteTextarea").value.trim();
  currentUser.notes[activeModalPerson] = noteVal;
  saveCurrentUserProgress();
  renderBaubleArenas();
  closeBaubleModal();
}

// ============================================================================
// PAGE 4: 👤 MIN PROFIL
// ============================================================================
function populateProfileForm() {
  if (!currentUser) return;
  const prof = getPersonProfile(currentUser.name);

  document.getElementById("profileOriginalName").textContent = currentUser.name;
  document.getElementById("profileDisplayNameInput").value = prof.displayName;
  document.getElementById("profileNicknameInput").value = prof.nickname;
  document.getElementById("profileWishInput").value = prof.wishNote;

  selectedProfileColorIdx = prof.colorIdx;
  updateProfileSwatchesUI();
  renderProfileBaublePreview();
}

function updateProfileSwatchesUI() {
  document.querySelectorAll("#profileColorSwatches .color-swatch-btn").forEach((btn) => {
    const idx = Number(btn.getAttribute("data-color-idx"));
    btn.classList.toggle("active", idx === selectedProfileColorIdx);
  });
}

function renderProfileBaublePreview() {
  if (!currentUser) return;
  const disp = document.getElementById("profileDisplayNameInput").value.trim() || currentUser.name;
  const nick = document.getElementById("profileNicknameInput").value.trim();
  const initials = getBaubleInitials(disp);

  const previewEl = document.getElementById("profileBaublePreview");
  previewEl.innerHTML = `
    <div class="julekugle-item bauble-color-${selectedProfileColorIdx}" style="cursor: default; width: 145px;">
      <div class="bauble-visual-wrap">
        <div class="bauble-cap"></div>
        ${getNissehueSvg()}
        <div class="bauble-sphere">
          <div class="bauble-initials">${escapeHtml(initials)}</div>
        </div>
      </div>
      <div class="bauble-person-name">${escapeHtml(disp)}</div>
      ${nick ? `<div class="bauble-nickname-tag">"${escapeHtml(nick)}"</div>` : ""}
    </div>
  `;
}

async function handleSaveProfileForm(e) {
  e.preventDefault();
  if (!currentUser) return;

  const displayName = document.getElementById("profileDisplayNameInput").value.trim() || currentUser.name;
  const nickname = document.getElementById("profileNicknameInput").value.trim();
  const wishNote = document.getElementById("profileWishInput").value.trim();

  const profileData = {
    displayName,
    nickname,
    colorIdx: selectedProfileColorIdx,
    wishNote,
    updatedAt: new Date().toISOString()
  };

  await savePublicPersonProfile(currentUser.name, profileData);
  playSound("suspect");
  triggerConfettiBurst();

  refreshHeaderAndHomeUI();
  renderBaubleArenas();
  renderStudentDropdown();

  const alertEl = document.getElementById("profileSaveAlert");
  alertEl.textContent = "✨ Din nisseprofil, julekugle-farve og dit kaldenavn er gemt!";
  alertEl.classList.remove("hidden");
  setTimeout(() => alertEl.classList.add("hidden"), 4000);
}

// ============================================================================
// ADMIN PANEL (SHA-256 Hash Authenticated - Zero Plaintext Password!)
// ============================================================================
async function handleAdminUnlock(e) {
  e.preventDefault();
  const code = document.getElementById("adminCodeInput").value.trim();
  const alertEl = document.getElementById("adminAuthAlert");

  const inputHash = await computeAdminCodeHash(code);

  if (inputHash === ADMIN_CODE_HASH) {
    playSound("reveal");
    alertEl.classList.add("hidden");
    document.getElementById("adminLockBox").classList.add("hidden");
    document.getElementById("adminContentBox").classList.remove("hidden");

    const pasteInput = document.getElementById("sheetPasteInput");
    if (!pasteInput.value.trim()) {
      loadDemoRowsIntoAdmin();
    }
  } else {
    playSound("miss");
    alertEl.textContent = "Forkert admin-kode!";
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
  playSound("pop");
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
  playSound("pop");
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
    if (!/^\d{4}$/.test(r.pin)) issues.push(`${r.name}: Mangler 4-cifret PIN-kode.`);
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

      let statusHtml = `<span style="color: #34d399; font-weight: 700;">🔒 Krypteres med PIN</span>`;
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
    showAdminAlert(`✔ Alt ser perfekt ud! Alle ${adminParsedRows.length} nissevenner krypteres med AES-256 før upload.`, "success");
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
  btn.textContent = "🔐 Krypterer med AES-256 og gemmer i Firebase...";

  try {
    await saveRosterAndUsersToStorage(adminParsedRows);
    await loadClassRosterAndProfiles();
    playSound("win");
    triggerConfettiBurst();
    showAdminAlert(
      `🎉 Nissefordelingen med ${adminParsedRows.length} elever er nu AES-256-krypteret og gemt i ${
        isFirebaseConnected ? "Firebase Sky-databasen" : "den lokale database"
      }!`,
      "success"
    );
  } catch (err) {
    console.error("Fejl ved upload:", err);
    showAdminAlert("Der opstod en fejl ved upload til databasen: " + err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "🚀 Gem & Upload nissefordelingen til Firebase";
  }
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
function updateSoundButtonIcon() {
  const btn = document.getElementById("soundToggleBtn");
  if (btn) {
    btn.textContent = isSoundMuted() ? "🔇" : "🔊";
  }
}

function attachEventListeners() {
  updateSoundButtonIcon();

  document.getElementById("soundToggleBtn").addEventListener("click", () => {
    toggleSoundMute();
    updateSoundButtonIcon();
  });

  document.getElementById("loginForm").addEventListener("submit", handleLogin);
  document.getElementById("logoutBtn").addEventListener("click", handleLogout);
  document.getElementById("toggleRevealBtn").addEventListener("click", toggleRevealTarget);

  document.getElementById("loginOpenAdminBtn").addEventListener("click", () => {
    playSound("pop");
    document.getElementById("loginView").classList.add("hidden");
    document.getElementById("appNavbar").classList.remove("hidden");
    document.getElementById("appShell").classList.remove("hidden");
    navigateToPage("profile");
    const details = document.getElementById("profileAdminDetails");
    if (details) {
      details.open = true;
      details.scrollIntoView({ behavior: "smooth" });
    }
  });

  document.getElementById("brandHomeBtn").addEventListener("click", () => {
    playSound("slide");
    if (currentUser) navigateToPage("home");
  });

  document.getElementById("headerProfileChip").addEventListener("click", () => {
    playSound("slide");
    if (currentUser) navigateToPage("profile");
  });

  document.querySelectorAll(".header-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("slide");
      const page = btn.getAttribute("data-page");
      navigateToPage(page);
    });
  });

  document.querySelectorAll("[data-nav-to]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("slide");
      navigateToPage(btn.getAttribute("data-nav-to"));
    });
  });

  document.querySelectorAll("[data-jump-detective]").forEach((pill) => {
    pill.addEventListener("click", () => {
      playSound("slide");
      const slideIdx = Number(pill.getAttribute("data-jump-detective"));
      navigateToPage("detective");
      navigateToDetectiveSlide(slideIdx);
    });
  });

  document.querySelectorAll(".detective-subtab").forEach((tab) => {
    tab.addEventListener("click", () => {
      playSound("slide");
      const idx = Number(tab.getAttribute("data-detective-slide"));
      navigateToDetectiveSlide(idx);
    });
  });

  document.getElementById("searchClassmateInput").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderBaubleArenas();
  });

  document.getElementById("closeBaubleModalBtn").addEventListener("click", closeBaubleModal);
  document.getElementById("saveBaubleModalBtn").addEventListener("click", handleSaveBaubleModal);

  document.querySelectorAll(".modal-status-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!activeModalPerson) return;
      const newStatus = btn.getAttribute("data-set-status");
      const person = activeModalPerson;
      currentUser.notes[person] = document.getElementById("modalNoteTextarea").value.trim();
      closeBaubleModal();
      animateAndChangePersonStatus(person, newStatus, null, true);
    });
  });

  document.getElementById("modalChallengePersonBtn").addEventListener("click", () => {
    if (!activeModalPerson) return;
    playSound("slide");
    const person = activeModalPerson;
    currentUser.notes[person] = document.getElementById("modalNoteTextarea").value.trim();
    saveCurrentUserProgress();
    closeBaubleModal();
    navigateToPage("arcade");
    openChallengeForPerson(person);
  });

  document.getElementById("profileForm").addEventListener("submit", handleSaveProfileForm);
  document.getElementById("profileDisplayNameInput").addEventListener("input", renderProfileBaublePreview);
  document.getElementById("profileNicknameInput").addEventListener("input", renderProfileBaublePreview);

  document.querySelectorAll("#profileColorSwatches .color-swatch-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("pop");
      selectedProfileColorIdx = Number(btn.getAttribute("data-color-idx"));
      updateProfileSwatchesUI();
      renderProfileBaublePreview();
    });
  });

  document.getElementById("adminAuthForm").addEventListener("submit", handleAdminUnlock);
  document.getElementById("sheetPasteInput").addEventListener("input", handleSheetTextChanged);
  document.getElementById("generatePinsBtn").addEventListener("click", handleGeneratePins);
  document.getElementById("copyTsvBackBtn").addEventListener("click", handleCopyTsvBack);
  document.getElementById("loadDemoSheetBtn").addEventListener("click", loadDemoRowsIntoAdmin);
  document.getElementById("publishRosterBtn").addEventListener("click", handlePublishRoster);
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
  getDisplayName: (name) => getDisplayName(name),
  getNickname: (name) => getNickname(name),
  triggerConfetti: () => triggerConfettiBurst(),
  navigateToPage: (p) => navigateToPage(p)
});
initDatabase();
