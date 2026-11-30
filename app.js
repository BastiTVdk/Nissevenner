import * as fbConfigModule from "./firebase-config.js?v=7";
import { initArcadeSystem, refreshArcadeData, openChallengeForPerson } from "./minigames.js?v=14";
import {
  playSound,
  isSoundMuted,
  toggleSoundMute,
  MUSIC_STATIONS,
  getCurrentMusicStation,
  getChristmasMusicVolume,
  setChristmasMusicVolume,
  setChristmasMusicStation,
  toggleChristmasMusic,
  nextChristmasTrack,
  onMusicStateChange
} from "./sound.js?v=14";
import {
  AVATAR_TYPES,
  AVATAR_COLORS,
  isWilliamPerson,
  SNOWBALL_TIERS,
  SNOWMAN_CATEGORIES,
  SNOWMAN_CATALOG,
  normalizeSnowmanProfile,
  getMaxUnlockedSnowballs,
  getSnowballTierInfo,
  getActiveSnowballsCount,
  getAllCatalogItemsFlat,
  pickRandomLockedItem,
  getTodayDateKey,
  getTodaysQuizQuestions,
  renderSnowmanSvg
} from "./snowman.js?v=14";

const fileFirebaseConfig = fbConfigModule.firebaseConfig;
const ADMIN_CODE_HASH =
  fbConfigModule.ADMIN_CODE_HASH ||
  "175f772b5346f52a6fa5f0f48aa5421c82f12e839cbfba6d5bed9a1b512e71a8";
// Salted SHA-256 hash for dedicated 4-digit Admin Control Center login
const ADMIN_PIN_HASH = "14a76a32964a6a8cad3bb93e66b1025b9b8ea1982e488f7559ded238600792aa";
const SESSION_ADMIN_KEY = "nisse_admin_control_session_v1";
let isAdminControlMode = false;

// ============================================================================
// STATE & STORAGE KEYS
// ============================================================================
const LOCAL_ROSTER_KEY = "nisse_local_roster_v1";
const LOCAL_PROFILES_KEY = "nisse_local_profiles_v1";
const LOCAL_USERS_KEY = "nisse_local_users_v1";
const LOCAL_REVEAL_NOTES_KEY = "nisse_local_reveal_notes_v1";
const LOCAL_CALENDAR_KEY = "nisse_local_calendar_v1";
const SESSION_USER_KEY = "nisse_active_session_v1";
const LOGIN_LOCKOUT_KEY = "nisse_login_lockout_v1";
const AUTO_SLIDE_ONCE_KEY_PREFIX = "nisse_autoslid_once_";
const OPENED_DOORS_KEY_PREFIX = "nisse_opened_doors_";
const LOCAL_GEO_KEY = "nisse_saved_geo_v1";

let db = null;
let firestoreApi = null;
let isFirebaseConnected = false;

let classRoster = [];
let classProfiles = {};
let calendarDays = {}; // { "1": { title, body, forceOpen, updatedAt }, ... }
let currentUser = null;
let currentLoginTimestamp = 0;

let currentMainPage = "home";
let currentDetectiveSlide = 0;
let detectiveLayoutMode = "grid";
let searchQuery = "";
let activeDealCategory = "all";

let revealTimer = null;
let isTargetRevealed = false;
let activeModalPerson = null;
let selectedProfileColorIdx = 0;
let adminParsedRows = [];

// Onboarding Wizard state
let wizardCurrentStep = 0;
let wizardColorIdx = 0;
let wizardAvatarType = "snowman";
let wizardSelectedLikeTags = new Set();

const DEFAULT_CALENDAR_DAYS = {
  1: {
    title: "Prolog: Nisserne flytter ind i klassen!",
    body: "Velkommen til klassens helt egen julekalender! 🎄✨\n\nHver eneste dag frem mod jul åbner en ny låge her med dagens kapitel, sjove historier og måske små hemmelige hints fra Nissechefen.\n\nHusk at tjekke hvem du er nisseven for på forsiden, og hold øje med mistænkelige krummer ved din taske i frikvarteret!",
    forceOpen: true,
    updatedAt: new Date().toISOString()
  }
};

const SUPERMARKET_DEALS = [
  { title: "Karen Volf Pebernødder (Pose)", store: "Netto", storeClass: "store-netto", price: "10 kr.", priceNum: 10, cat: "kager", emoji: "🍪", tip: "Klassikeren! Perfekt at gemme i nissevennens jakkelomme eller penalhus." },
  { title: "Cloetta Juleskum (Original)", store: "Rema 1000", storeClass: "store-rema", price: "12 kr.", priceNum: 12, cat: "slik", emoji: "🎅", tip: "Bløde skumnisser – sikker vinder hos næsten alle i klassen!" },
  { title: "Kinder Bueno (2-pak)", store: "365discount", storeClass: "store-365", price: "11 kr.", priceNum: 11, cat: "slik", emoji: "🍫", tip: "Top-1 på klassens ønskelister. Læg den på bordet med et sjovt nissebrev!" },
  { title: "Sprøde Brunkager i bøtte", store: "Lidl", storeClass: "store-lidl", price: "12 kr.", priceNum: 12, cat: "kager", emoji: "🥨", tip: "Nok til både din nisseven og sidekammeraten!" },
  { title: "Frem Jule-Sodavand / Hindbærbrus", store: "Rema 1000", storeClass: "store-rema", price: "9 kr.", priceNum: 9, cat: "drikke", emoji: "🥤", tip: "Sæt en rød sløjfe eller en lille nissehue på flasken!" },
  { title: "Marabou Mælkechokolade / Oreo", store: "Føtex", storeClass: "store-foetex", price: "18 kr.", priceNum: 18, cat: "slik", emoji: "🍫", tip: "Luksus-forkælelse til fredags-modulet!" },
  { title: "Chokolade-Julemand i sølvpapir", store: "Netto", storeClass: "store-netto", price: "8 kr.", priceNum: 8, cat: "slik", emoji: "🎁", tip: "Billig, hyggelig og nem at gemme i tasken uden den bliver mast." },
  { title: "Pepsi Max / Coca-Cola Zero (0,5L)", store: "365discount", storeClass: "store-365", price: "10 kr.", priceNum: 10, cat: "drikke", emoji: "🥫", tip: "Iskold redning til de lange moduler over middag!" }
];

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
// NAME HELPERS & SPECIAL "EMIL KABOM!" RULE
// ============================================================================
function extractFirstName(originalName) {
  return String(originalName || "").trim().split(/\s+/)[0] || "";
}

function extractInitialLastName(originalName) {
  const parts = String(originalName || "").trim().split(/\s+/);
  return parts.length > 1 ? parts.slice(1).join(" ") : "";
}

function isEmilPerson(originalName) {
  return extractFirstName(originalName).toLowerCase() === "emil";
}

function buildLockedDisplayName(originalName, customLastName) {
  if (isEmilPerson(originalName)) return "Emil kabom!";
  const firstName = extractFirstName(originalName);
  const cleanLast = String(customLastName || "").trim();
  return cleanLast ? `${firstName} ${cleanLast}` : firstName;
}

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

  const snowflakes = Array.from({ length: 55 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1.1 + Math.random() * 2.4,
    speedY: 0.32 + Math.random() * 0.9,
    speedX: -0.22 + Math.random() * 0.44,
    opacity: 0.18 + Math.random() * 0.45
  }));

  function frame() {
    ctx.clearRect(0, 0, width, height);

    for (const f of snowflakes) {
      f.y += f.speedY;
      f.x += f.speedX;
      if (f.y > height + 8) { f.y = -6; f.x = Math.random() * width; }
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
      p.vy += 0.17;
      p.alpha -= 0.014;
      p.rot += p.vRot;

      if (p.alpha <= 0) { confettiParticles.splice(i, 1); continue; }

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
  const colors = ["#e8c26b", "#c8233c", "#10b981", "#fae4a8", "#38bdf8", "#ffffff"];
  for (let i = 0; i < 55; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 7.5;
    confettiParticles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3.4,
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
    const data = new TextEncoder().encode(inputStr);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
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
  return (await sha256Hex(`nisse_doc_v2::${name.trim().toLowerCase()}::${pin.trim()}`)).slice(0, 32);
}

async function computeLegacyUserDocId(name, pin) {
  return (await sha256Hex(`${name.trim().toLowerCase()}::${pin.trim()}`)).slice(0, 32);
}

async function computeAdminCodeHash(rawCode) {
  return await sha256Hex(`nisse_admin_salt_2026_v1::${rawCode.trim().toLowerCase()}`);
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
    { name: "PBKDF2", salt: encoder.encode("nissevenner_aes_salt_2026"), iterations: 50000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function bytesToBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function encryptTargetName(plainTarget, studentName, pin) {
  if (!window.crypto || !window.crypto.subtle) return plainTarget;
  try {
    const key = await deriveAesKey(studentName, pin);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const cipherBuf = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plainTarget.trim()));
    return `enc_v1:${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(cipherBuf))}`;
  } catch (_) {
    return plainTarget;
  }
}

async function decryptTargetName(storedTarget, studentName, pin) {
  if (!storedTarget || !storedTarget.startsWith("enc_v1:")) return storedTarget;
  try {
    const parts = storedTarget.split(":");
    if (parts.length !== 3) return storedTarget;
    const key = await deriveAesKey(studentName, pin);
    const plainBuf = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: base64ToBytes(parts[1]) },
      key,
      base64ToBytes(parts[2])
    );
    return new TextDecoder().decode(plainBuf);
  } catch (_) {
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
  await Promise.all([loadClassRosterAndProfiles(), loadCalendarDays()]);
  await restoreSessionIfAvailable();
}

async function ensureDemoDataIfEmpty() {
  if (isFirebaseConnected) return;
  if (!localStorage.getItem(LOCAL_ROSTER_KEY)) {
    await saveRosterAndUsersToStorage(DEMO_ROWS);
  }
}

// ============================================================================
// DATABASE READ / WRITE (Roster, Profiles, Calendar & Force-Logout Kick!)
// ============================================================================
async function loadClassRosterAndProfiles() {
  const select = document.getElementById("studentSelect");
  if (select && !classRoster.length) select.innerHTML = `<option value="">Indlæser klasseliste...</option>`;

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
      classRoster = (raw ? JSON.parse(raw) : []).sort((a, b) => a.localeCompare(b, "da"));
      const rawProf = localStorage.getItem(LOCAL_PROFILES_KEY);
      classProfiles = rawProf ? JSON.parse(rawProf) : {};
    }
  } catch (err) {
    console.error("Kunne ikke hente klasseliste:", err);
  }

  renderStudentDropdown();
  checkIfCurrentUserWasKicked();
}

function checkIfCurrentUserWasKicked() {
  if (!currentUser) return;
  const prof = classProfiles[currentUser.name];
  if (prof && prof.forceLogoutAt && prof.forceLogoutAt > currentLoginTimestamp) {
    handleLogout();
    showLoginError("🔄 Nissechefen har nulstillet din session – log venligst ind igen!");
  }
}

async function loadCalendarDays() {
  try {
    if (isFirebaseConnected) {
      const { doc, getDoc } = firestoreApi;
      const snap = await getDoc(doc(db, "nisse_calendar", "days"));
      if (snap.exists()) {
        calendarDays = { ...DEFAULT_CALENDAR_DAYS, ...(snap.data().entries || {}) };
      } else {
        calendarDays = { ...DEFAULT_CALENDAR_DAYS };
      }
    } else {
      const raw = localStorage.getItem(LOCAL_CALENDAR_KEY);
      calendarDays = raw ? { ...DEFAULT_CALENDAR_DAYS, ...JSON.parse(raw) } : { ...DEFAULT_CALENDAR_DAYS };
    }
  } catch (e) {
    console.warn("Kunne ikke hente julekalender:", e);
    calendarDays = { ...DEFAULT_CALENDAR_DAYS };
  }
  renderHomeCalendarIntro();
  renderAdventCalendarGrid();
}

async function saveCalendarDayEntry(dayNum, entryObj) {
  calendarDays[String(dayNum)] = entryObj;
  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(
      doc(db, "nisse_calendar", "days"),
      {
        entries: {
          [String(dayNum)]: entryObj
        },
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
  } else {
    localStorage.setItem(LOCAL_CALENDAR_KEY, JSON.stringify(calendarDays));
  }
  renderHomeCalendarIntro();
  renderAdventCalendarGrid();
  renderAdminCalendarPublishedList();
}

function getPersonProfile(originalName) {
  const defaultIdx = Math.abs(hashCode(originalName)) % 5;
  const prof = classProfiles[originalName] || {};
  const isEmil = isEmilPerson(originalName);
  const lastName = isEmil ? "kabom!" : prof.lastName !== undefined ? prof.lastName : extractInitialLastName(originalName);
  const displayName = buildLockedDisplayName(originalName, lastName);

  return {
    firstName: extractFirstName(originalName),
    lastName,
    displayName,
    nickname: prof.nickname || "",
    colorIdx: prof.colorIdx !== undefined ? Number(prof.colorIdx) : defaultIdx,
    likesText: prof.likesText || "",
    likeTags: Array.isArray(prof.likeTags) ? prof.likeTags : [],
    wishNote: prof.wishNote || "",
    christmasWish: prof.christmasWish || "",
    onboardingCompleted: Boolean(prof.onboardingCompleted),
    registeredAt: prof.registeredAt || null,
    forceLogoutAt: prof.forceLogoutAt || 0,
    updatedAt: prof.updatedAt || null,
    snowman: normalizeSnowmanProfile(prof.snowman)
  };
}

function getDisplayName(originalName) { return getPersonProfile(originalName).displayName; }
function getNickname(originalName) { return getPersonProfile(originalName).nickname; }
function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return h;
}

function renderStudentDropdown() {
  const select = document.getElementById("studentSelect");
  if (!select) return;
  if (!classRoster.length) {
    select.innerHTML = `<option value="">Ingen elever indlæst endnu (Klik på Nissechef-linket)</option>`;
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

    let encryptedTarget = rawTarget;
    if (!rawTarget.startsWith("enc_v1:")) {
      encryptedTarget = await encryptTargetName(decryptedTarget, name, pin);
      try { await setDoc(doc(db, "nisse_users", activeDocId), { targetName: encryptedTarget }, { merge: true }); } catch (_) {}
    }

    return {
      docId: activeDocId,
      name: data.name,
      targetName: decryptedTarget,
      encryptedTargetName: encryptedTarget,
      topGuess: data.topGuess || "",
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
      topGuess: user.topGuess || "",
      statuses: user.statuses || {},
      notes: user.notes || {},
      positions: user.positions || {}
    };
  }
}

async function saveCurrentUserProgress() {
  if (!currentUser) return;
  const syncBadge = document.getElementById("detectiveSyncBadge");
  if (syncBadge) syncBadge.textContent = "⏳ Gemmer...";

  try {
    const payload = {
      name: currentUser.name,
      targetName: currentUser.encryptedTargetName || currentUser.targetName,
      topGuess: currentUser.topGuess || "",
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

    await syncStudentRevealSummary();
    if (syncBadge) syncBadge.textContent = "☁️ Gemt";
  } catch (err) {
    console.error("Fejl ved gemning:", err);
  }
}

async function syncStudentRevealSummary() {
  if (!currentUser) return;
  const suspects = Object.entries(currentUser.statuses || {}).filter(([, st]) => st === "suspect").map(([p]) => p);
  const nonEmptyNotes = {};
  Object.entries(currentUser.notes || {}).forEach(([p, n]) => { if (n && n.trim()) nonEmptyNotes[p] = n.trim(); });

  const revealEntry = {
    studentName: currentUser.name,
    topGuess: currentUser.topGuess || "",
    suspects,
    notes: nonEmptyNotes,
    updatedAt: new Date().toISOString()
  };

  if (isFirebaseConnected) {
    try {
      const { doc, setDoc } = firestoreApi;
      await setDoc(doc(db, "nisse_reveal_notes", currentUser.name), revealEntry, { merge: true });
    } catch (_) {}
  } else {
    const raw = localStorage.getItem(LOCAL_REVEAL_NOTES_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[currentUser.name] = revealEntry;
    localStorage.setItem(LOCAL_REVEAL_NOTES_KEY, JSON.stringify(map));
  }
}

async function fetchAllRevealNotesForAdmin() {
  if (isFirebaseConnected) {
    try {
      const { collection, getDocs } = firestoreApi;
      const snap = await getDocs(collection(db, "nisse_reveal_notes"));
      const list = [];
      snap.forEach((d) => list.push(d.data()));
      return list;
    } catch (_) { return []; }
  } else {
    const raw = localStorage.getItem(LOCAL_REVEAL_NOTES_KEY);
    return raw ? Object.values(JSON.parse(raw)) : [];
  }
}

async function savePublicPersonProfile(originalName, profileData) {
  const existing = classProfiles[originalName] || {};
  const nowIso = new Date().toISOString();

  const mergedProfile = {
    ...existing,
    ...profileData,
    displayName: buildLockedDisplayName(originalName, profileData.lastName),
    onboardingCompleted: true,
    registeredAt: existing.registeredAt || profileData.registeredAt || nowIso,
    updatedAt: nowIso
  };

  classProfiles[originalName] = mergedProfile;

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [originalName]: mergedProfile } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }
}

// ADMIN ACTION: Kick / Reset a student's test registration & force logout!
async function resetStudentRegistrationAndKick(originalName) {
  const resetProfile = {
    lastName: isEmilPerson(originalName) ? "kabom!" : extractInitialLastName(originalName),
    displayName: buildLockedDisplayName(originalName, extractInitialLastName(originalName)),
    nickname: "",
    likesText: "",
    likeTags: [],
    wishNote: "",
    christmasWish: "",
    onboardingCompleted: false,
    registeredAt: null,
    forceLogoutAt: Date.now(),
    updatedAt: new Date().toISOString()
  };

  classProfiles[originalName] = resetProfile;
  localStorage.removeItem(AUTO_SLIDE_ONCE_KEY_PREFIX + originalName);

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [originalName]: resetProfile } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }
}

async function resetAllTestRegistrations() {
  const nextProfiles = {};
  const nowMs = Date.now();
  const nowIso = new Date().toISOString();

  for (const name of classRoster) {
    nextProfiles[name] = {
      lastName: isEmilPerson(name) ? "kabom!" : extractInitialLastName(name),
      displayName: buildLockedDisplayName(name, extractInitialLastName(name)),
      nickname: "",
      likesText: "",
      likeTags: [],
      wishNote: "",
      christmasWish: "",
      onboardingCompleted: false,
      registeredAt: null,
      forceLogoutAt: nowMs,
      updatedAt: nowIso
    };
    localStorage.removeItem(AUTO_SLIDE_ONCE_KEY_PREFIX + name);
  }

  classProfiles = nextProfiles;
  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: nextProfiles }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }
}

async function saveRosterAndUsersToStorage(rows) {
  const names = rows.map((r) => r.name.trim());

  if (isFirebaseConnected) {
    const { doc, getDoc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { names, updatedAt: new Date().toISOString() }, { merge: true });

    for (const row of rows) {
      const docId = await computeLegacyUserDocId(row.name, row.pin);
      const userRef = doc(db, "nisse_users", docId);
      let prev = {};
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) prev = snap.data();
      } catch (_) {}

      const encryptedTarget = await encryptTargetName(row.targetName.trim(), row.name, row.pin);
      await setDoc(userRef, {
        name: row.name.trim(),
        targetName: encryptedTarget,
        topGuess: prev.topGuess || "",
        statuses: prev.statuses || {},
        notes: prev.notes || {},
        positions: prev.positions || {},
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
        topGuess: prev.topGuess || "",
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
      return { locked: true, secondsLeft: Math.ceil((state.lockUntil - Date.now()) / 1000) };
    }
    return { locked: false, secondsLeft: 0 };
  } catch (_) { return { locked: false, secondsLeft: 0 }; }
}

function recordFailedLoginAttempt() {
  try {
    const raw = localStorage.getItem(LOGIN_LOCKOUT_KEY);
    const state = raw ? JSON.parse(raw) : { count: 0, lockUntil: 0 };
    state.count = (state.count || 0) + 1;
    if (state.count >= 5) { state.lockUntil = Date.now() + 30 * 1000; state.count = 0; }
    localStorage.setItem(LOGIN_LOCKOUT_KEY, JSON.stringify(state));
  } catch (_) {}
}

async function isValidAdminCode(rawCode) {
  const h = await computeAdminCodeHash(rawCode);
  return h === ADMIN_PIN_HASH || h === ADMIN_CODE_HASH;
}

async function handleLogin(e) {
  e.preventDefault();
  const lock = checkLoginLockout();
  if (lock.locked) {
    playSound("miss");
    showLoginError(`⏳ For mange forkerte forsøg. Vent ${lock.secondsLeft} sekunder.`);
    return;
  }

  const name = document.getElementById("studentSelect").value;
  const pin = document.getElementById("pinInput").value.trim();
  const alertBox = document.getElementById("loginAlert");
  const submitBtn = document.getElementById("loginSubmitBtn");
  alertBox.classList.add("hidden");

  if (!/^\d{4}$/.test(pin)) { showLoginError("Din PIN-kode skal være 4 cifre."); return; }

  // Dedicated Nissechef Admin Login: Just type the 4-digit Admin Code without picking any student!
  if (await isValidAdminCode(pin)) {
    localStorage.removeItem(LOGIN_LOCKOUT_KEY);
    document.getElementById("pinInput").value = "";
    sessionStorage.setItem(SESSION_ADMIN_KEY, "true");
    playSound("unlock");
    triggerConfettiBurst();
    await enterAdminControlCenter(true);
    return;
  }

  if (!name) { showLoginError("Vælg venligst dit navn (eller indtast Nissechefens 4-cifrede admin-kode)."); return; }

  submitBtn.disabled = true;
  submitBtn.textContent = "🎄 Låser Nissehuset op...";

  try {
    await loadClassRosterAndProfiles();
    const userRecord = await fetchUserByNameAndPin(name, pin);
    if (!userRecord) {
      recordFailedLoginAttempt();
      playSound("miss");
      showLoginError(`Forkert 4-cifret PIN-kode for ${name}.`);
      return;
    }

    localStorage.removeItem(LOGIN_LOCKOUT_KEY);
    currentUser = userRecord;
    currentLoginTimestamp = Date.now();
    if (!currentUser.statuses[currentUser.name]) currentUser.statuses[currentUser.name] = "excluded";

    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify({ name, pin, loggedInAt: currentLoginTimestamp }));
    document.getElementById("pinInput").value = "";
    playSound("reveal");
    enterAuthenticatedApp();
  } catch (err) {
    showLoginError("Der opstod en fejl ved login. Prøv igen.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "🎄 Træd ind i Nissehuset";
  }
}

function showLoginError(msg) {
  const alertBox = document.getElementById("loginAlert");
  alertBox.textContent = msg;
  alertBox.classList.remove("hidden");
}

async function restoreSessionIfAvailable() {
  if (sessionStorage.getItem(SESSION_ADMIN_KEY) === "true") {
    await enterAdminControlCenter(true);
    return;
  }

  const raw = sessionStorage.getItem(SESSION_USER_KEY);
  if (!raw) return;
  try {
    const { name, pin, loggedInAt } = JSON.parse(raw);
    if (!name || !pin) return;

    // Check if Admin kicked/reset this user since their session started!
    const prof = classProfiles[name];
    if (prof && prof.forceLogoutAt && prof.forceLogoutAt > (loggedInAt || 0)) {
      sessionStorage.removeItem(SESSION_USER_KEY);
      return;
    }

    const userRecord = await fetchUserByNameAndPin(name, pin);
    if (userRecord) {
      currentUser = userRecord;
      currentLoginTimestamp = loggedInAt || Date.now();
      if (!currentUser.statuses[currentUser.name]) currentUser.statuses[currentUser.name] = "excluded";
      enterAuthenticatedApp();
    }
  } catch (_) {
    sessionStorage.removeItem(SESSION_USER_KEY);
  }
}

function handleLogout() {
  playSound("pop");
  closeBurgerDrawer();
  currentUser = null;
  isAdminControlMode = false;
  sessionStorage.removeItem(SESSION_USER_KEY);
  sessionStorage.removeItem(SESSION_ADMIN_KEY);
  hideTargetName();
  document.getElementById("appNavbar").classList.add("hidden");
  document.getElementById("mobileBottomNav")?.classList.add("hidden");
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("onboardingModal").classList.add("hidden");
  document.getElementById("loginView").classList.remove("hidden");
}

async function enterAdminControlCenter(unlocked = false) {
  isAdminControlMode = true;
  closeBurgerDrawer();
  document.getElementById("loginView").classList.add("hidden");
  document.getElementById("appNavbar").classList.add("hidden");
  document.getElementById("mobileBottomNav")?.classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");

  ["pageHome", "pageCalendar", "pageDetective", "pageArcade", "pageProfile"].forEach((id) => {
    document.getElementById(id)?.classList.add("hidden");
  });
  document.getElementById("pageAdminCenter")?.classList.remove("hidden");

  const lockBox = document.getElementById("adminLockBox");
  const contentBox = document.getElementById("adminContentBox");
  if (unlocked) {
    lockBox?.classList.add("hidden");
    contentBox?.classList.remove("hidden");
    await refreshFullAdminControlCenter();
  } else {
    lockBox?.classList.remove("hidden");
    contentBox?.classList.add("hidden");
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function exitAdminControlCenter() {
  playSound("pop");
  isAdminControlMode = false;
  sessionStorage.removeItem(SESSION_ADMIN_KEY);
  document.getElementById("pageAdminCenter")?.classList.add("hidden");
  if (currentUser) {
    document.getElementById("appNavbar").classList.remove("hidden");
    document.getElementById("mobileBottomNav")?.classList.remove("hidden");
    navigateToPage("home");
  } else {
    handleLogout();
  }
}

// ============================================================================
// MAIN NAVIGATION & FIRST-TIME ONBOARDING CHECK
// ============================================================================
function enterAuthenticatedApp() {
  isAdminControlMode = false;
  document.getElementById("loginView").classList.add("hidden");
  document.getElementById("appNavbar").classList.remove("hidden");
  document.getElementById("mobileBottomNav")?.classList.remove("hidden");
  document.getElementById("appShell").classList.remove("hidden");
  document.getElementById("pageAdminCenter")?.classList.add("hidden");

  hideTargetName();
  renderHomeCalendarIntro();
  renderAdventCalendarGrid();
  refreshHeaderAndHomeUI();
  renderHomeSnowmanWidget();
  renderSnowmanStudio();
  renderBaubleArenas();
  populateProfileForm();
  navigateToPage("home");
  refreshArcadeData();

  const myProf = getPersonProfile(currentUser.name);
  if (!myProf.onboardingCompleted) {
    openOnboardingWizard();
  }
}

export function switchProfileTab(tabId = "avatar") {
  const map = {
    avatar: { btn: "profileTabBtnAvatar", panel: "profilePanelAvatar" },
    quiz: { btn: "profileTabBtnQuiz", panel: "profilePanelQuiz" },
    info: { btn: "profileTabBtnInfo", panel: "profilePanelInfo" },
    notes: { btn: "profileTabBtnNotes", panel: "profilePanelNotes" }
  };
  Object.entries(map).forEach(([key, cfg]) => {
    document.getElementById(cfg.btn)?.classList.toggle("active", key === tabId);
    document.getElementById(cfg.panel)?.classList.toggle("hidden", key !== tabId);
  });
  if (tabId === "avatar") renderSnowmanStudio();
  if (tabId === "quiz") renderDailyQuiz();
  if (tabId === "info") populateProfileForm();
  if (tabId === "notes") renderMySavedNotesList();
}

export function navigateToPage(pageId) {
  const targetPage = pageId === "snowman" ? "profile" : pageId;
  currentMainPage = targetPage;
  closeBurgerDrawer();

  const pages = {
    home: document.getElementById("pageHome"),
    calendar: document.getElementById("pageCalendar"),
    detective: document.getElementById("pageDetective"),
    arcade: document.getElementById("pageArcade"),
    profile: document.getElementById("pageProfile"),
    admin: document.getElementById("pageAdminCenter")
  };

  Object.entries(pages).forEach(([key, el]) => {
    if (el) el.classList.toggle("hidden", key !== targetPage);
  });

  document.querySelectorAll(".header-nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-page") === targetPage);
  });

  document.querySelectorAll(".mobile-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-page") === targetPage);
  });

  const profileChip = document.getElementById("headerProfileChip");
  if (profileChip) profileChip.classList.toggle("active", targetPage === "profile");

  if (targetPage === "home") {
    refreshHeaderAndHomeUI();
    renderHomeSnowmanWidget();
    loadCalendarDays();
  } else if (targetPage === "calendar") {
    renderHomeSnowmanWidget();
    loadCalendarDays();
  } else if (targetPage === "detective") {
    populateFinalGuessDropdown();
    renderBaubleArenas();
  } else if (targetPage === "arcade") {
    refreshArcadeData();
  } else if (targetPage === "profile") {
    switchProfileTab("info");
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openBurgerDrawer() { playSound("pop"); document.getElementById("burgerDrawerWrap").classList.remove("hidden"); }
function closeBurgerDrawer() { document.getElementById("burgerDrawerWrap").classList.add("hidden"); }

function refreshHeaderAndHomeUI() {
  if (!currentUser) return;
  const myProf = getPersonProfile(currentUser.name);
  document.getElementById("headerUserName").textContent = myProf.displayName;
  document.getElementById("headerAvatarDot").textContent = getBaubleInitials(myProf.displayName);
  document.getElementById("drawerUserTitle").textContent = myProf.displayName;
  document.getElementById("drawerUserSub").textContent = myProf.nickname ? `"${myProf.nickname}"` : "Aktiv Nisseprofil";

  const welcomeTitle = document.getElementById("homeWelcomeTitle");
  welcomeTitle.textContent = myProf.nickname
    ? `Glædelig jul, ${myProf.displayName} ("${myProf.nickname}")! 🎅`
    : `Glædelig jul, ${myProf.displayName}! 🎅`;

  const cdChip = document.getElementById("homeCountdownChip");
  if (cdChip) {
    const now = new Date();
    const xmas = new Date(now.getFullYear(), 11, 24);
    if (now > xmas) xmas.setFullYear(xmas.getFullYear() + 1);
    const diffDays = Math.ceil((xmas - now) / (1000 * 60 * 60 * 24));
    cdChip.textContent = diffDays === 0 ? "🎅 Glædelig Juleaften i dag!" : `🎄 ${diffDays} dage til Juleaften`;
  }
}

// ============================================================================
// 📅 JULEKALENDER (24 MAGISKE 3D-LÅGER + FORSIDE INTRO + ADMIN REDAKTØR)
// ============================================================================
function getOpenedDoorsSet() {
  if (!currentUser) return new Set();
  try {
    const raw = localStorage.getItem(OPENED_DOORS_KEY_PREFIX + currentUser.name);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch (_) { return new Set(); }
}

function markDoorAsOpened(dayNum) {
  if (!currentUser) return;
  const s = getOpenedDoorsSet();
  s.add(Number(dayNum));
  localStorage.setItem(OPENED_DOORS_KEY_PREFIX + currentUser.name, JSON.stringify(Array.from(s)));
}

function isCalendarDoorUnlockable(dayNum) {
  const entry = calendarDays[String(dayNum)];
  if (entry && entry.forceOpen) return true;
  const now = new Date();
  if (now.getMonth() === 11 && now.getDate() >= dayNum) return true;
  return false;
}

function renderHomeCalendarIntro() {
  const previewEl = document.getElementById("homeLatestCalendarPreview");
  if (!previewEl) return;

  // Find latest unlockable door that has text
  let latestDay = null;
  for (let d = 24; d >= 1; d--) {
    if (isCalendarDoorUnlockable(d) && calendarDays[String(d)]) {
      latestDay = d;
      break;
    }
  }

  if (latestDay) {
    const entry = calendarDays[String(latestDay)];
    const snippet = entry.body.length > 155 ? entry.body.slice(0, 155) + "..." : entry.body;
    previewEl.innerHTML = `
      <div style="font-weight: 800; color: var(--text-main); margin-bottom: 4px;">
        ✨ Låge ${latestDay}: ${escapeHtml(entry.title)}
      </div>
      <div style="margin-bottom: 10px;">"${escapeHtml(snippet)}"</div>
      <button type="button" class="btn btn-outline btn-sm" id="homeOpenLatestDoorBtn">
        📖 Læs hele dagens låge →
      </button>
    `;
    const btn = document.getElementById("homeOpenLatestDoorBtn");
    if (btn) {
      btn.addEventListener("click", () => {
        navigateToPage("calendar");
        setTimeout(() => openCalendarDoorModal(latestDay), 220);
      });
    }
  } else {
    previewEl.innerHTML = `Lågerne gør sig klar til 1. december – klik ind på Julekalenderen for at se alle 24 låger!`;
  }
}

function buildSingleCalendarDoorHtml(day, openedSet, specialDays) {
  const unlockable = isCalendarDoorUnlockable(day);
  const isOpened = openedSet.has(day) && unlockable;
  const entry = calendarDays[String(day)];
  const isSpecial = specialDays.has(day);
  const isReadyUnopened = unlockable && !isOpened;
  const isFrontDoor = day === 24;

  return `
    <div
      class="cal-door-frame ${unlockable ? "" : "locked"} ${isSpecial ? "special-day" : ""} ${isFrontDoor ? "door-24" : ""} ${isOpened ? "is-open" : ""} ${isReadyUnopened ? "ready-pulse" : ""}"
      data-cal-day="${day}"
    >
      <div class="cal-door-inside">
        <div style="font-size: ${isFrontDoor ? "2rem" : "1.55rem"}; margin-bottom: 4px;">${isFrontDoor ? "🌟🎄" : "✨📖"}</div>
        <div style="font-size: 0.75rem; font-weight: 800; color: var(--gold-light); line-height: 1.25;">
          ${entry ? escapeHtml(entry.title.slice(0, 32)) : `Låge ${day}`}
        </div>
        <div style="font-size: 0.66rem; color: var(--text-muted); margin-top: 4px;">Klik for at læse</div>
      </div>

      <div class="cal-door-front">
        <div class="cal-door-number">${isFrontDoor ? "🎁 24" : day}</div>
        <div class="cal-door-sub">
          ${unlockable ? (isOpened ? "Åbnet ✨" : isFrontDoor ? "✨ Juleaften!" : "✨ Åbn låge!") : `🔒 ${day}. dec`}
        </div>
      </div>
    </div>
  `;
}

function renderAdventCalendarGrid() {
  const atticEl = document.getElementById("houseFloorAttic");
  const floor2El = document.getElementById("houseFloor2");
  const floor1El = document.getElementById("houseFloor1");
  const groundEl = document.getElementById("houseFloorGround");
  const todayBadge = document.getElementById("calendarTodayBadge");
  if (!atticEl || !floor2El || !floor1El || !groundEl) return;

  const now = new Date();
  if (todayBadge) {
    todayBadge.textContent = `📅 I dag: ${now.toLocaleDateString("da-DK", { day: "numeric", month: "long" })}`;
  }

  const openedSet = getOpenedDoorsSet();
  const specialDays = new Set([1, 6, 12, 18, 24]);

  const rangeHtml = (start, end) => {
    const out = [];
    for (let day = start; day <= end; day++) {
      out.push(buildSingleCalendarDoorHtml(day, openedSet, specialDays));
    }
    return out.join("");
  };

  atticEl.innerHTML = rangeHtml(1, 4);
  floor2El.innerHTML = rangeHtml(5, 11);
  floor1El.innerHTML = rangeHtml(12, 18);
  groundEl.innerHTML = rangeHtml(19, 24);
}

let julehusLightThemeIdx = 0;
const JULEHUS_LIGHT_THEMES = [
  { cls: "lights-gold", label: "✨ Husets julelys skiftede til Varm Guld-Jul!" },
  { cls: "lights-ice", label: "❄️ Husets julelys skiftede til Frostklar Nordlys-Blå!" },
  { cls: "lights-ruby", label: "❤️ Husets julelys skiftede til Klassisk Nisse-Rød!" },
  { cls: "lights-rainbow", label: "🌈 Husets julelys skiftede til Festlig Regnbue-Jul!" }
];

let julehusWeatherIdx = 0;
const JULEHUS_WEATHERS = [
  { cls: "weather-aurora", pill: "🌌 Nordlys-Nat • Skift vejr ↻", orb: "🌙", toast: "🌌 Nordlys danser over Julekalender-huset med stjerneskud!" },
  { cls: "weather-blizzard", pill: "❄️ Snestorm • Skift vejr ↻", orb: "🌨️", toast: "❄️ Hold på nissehuen! Der blæser en frisk snestorm forbi huset!" },
  { cls: "weather-sunset", pill: "🌅 Solnedgang • Skift vejr ↻", orb: "🌇", toast: "🌅 Gylden vinter-solnedgang lyser sneen op på taget!" },
  { cls: "weather-day", pill: "☀️ Frostklar Dag • Skift vejr ↻", orb: "☀️", toast: "☀️ Frostklar og solrig decemberdag over Julehuset!" }
];
let triggerWeatherShootingStar = null;

function initJulehusWeatherEngine() {
  const canvas = document.getElementById("julehusWeatherCanvas");
  const sceneEl = document.getElementById("julehusScene");
  if (!canvas || !sceneEl) return;

  const ctx = canvas.getContext("2d");
  const flakes = Array.from({ length: 78 }, () => ({
    x: Math.random() * 900,
    y: Math.random() * 680,
    r: 1.2 + Math.random() * 2.6,
    vy: 0.45 + Math.random() * 1.1,
    vx: -0.3 + Math.random() * 0.6,
    alpha: 0.25 + Math.random() * 0.65
  }));
  const shootingStars = [];

  triggerWeatherShootingStar = () => {
    const w = canvas.width || 800;
    shootingStars.push({
      x: w * (0.2 + Math.random() * 0.6),
      y: 16 + Math.random() * 60,
      vx: -7 - Math.random() * 4,
      vy: 2.5 + Math.random() * 2,
      life: 1.0
    });
  };

  function resizeWeatherCanvas() {
    const rect = sceneEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      canvas.width = Math.round(rect.width);
      canvas.height = Math.round(rect.height);
    }
  }
  resizeWeatherCanvas();
  window.addEventListener("resize", resizeWeatherCanvas);

  function tick() {
    if (currentMainPage === "calendar") {
      if (canvas.width === 0) resizeWeatherCanvas();
      const w = canvas.width;
      const h = canvas.height;
      if (w > 0 && h > 0) {
        ctx.clearRect(0, 0, w, h);

        const mode = JULEHUS_WEATHERS[julehusWeatherIdx].cls;
        const windX = mode === "weather-blizzard" ? -3.4 : mode === "weather-sunset" ? 0.55 : -0.25;
        const speedMult = mode === "weather-blizzard" ? 2.6 : mode === "weather-day" ? 0.75 : 1.0;

        if (mode === "weather-aurora" && Math.random() < 0.008) {
          triggerWeatherShootingStar();
        }

        for (const f of flakes) {
          f.x += f.vx + windX;
          f.y += f.vy * speedMult;
          if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
          if (f.x < -8) f.x = w + 6;
          if (f.x > w + 8) f.x = -6;

          ctx.beginPath();
          ctx.arc(f.x, f.y, mode === "weather-blizzard" ? f.r * 1.15 : f.r, 0, Math.PI * 2);
          if (mode === "weather-sunset") {
            ctx.fillStyle = `rgba(254, 240, 199, ${f.alpha * 0.85})`;
          } else if (mode === "weather-day") {
            ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha * 0.9})`;
          } else {
            ctx.fillStyle = `rgba(226, 242, 255, ${f.alpha})`;
          }
          ctx.fill();
        }

        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const s = shootingStars[i];
          s.x += s.vx;
          s.y += s.vy;
          s.life -= 0.028;
          if (s.life <= 0) { shootingStars.splice(i, 1); continue; }
          const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 8, s.y - s.vy * 8);
          grad.addColorStop(0, `rgba(255, 255, 255, ${s.life})`);
          grad.addColorStop(1, "rgba(254, 240, 138, 0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x - s.vx * 8, s.y - s.vy * 8);
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  setInterval(() => {
    if (currentMainPage === "calendar") {
      applyJulehusWeather((julehusWeatherIdx + 1) % JULEHUS_WEATHERS.length, false);
    }
  }, 28000);
}

function applyJulehusWeather(idx, withSound = false) {
  const sceneEl = document.getElementById("julehusScene");
  const weatherBtn = document.getElementById("houseWeatherBtn");
  const moonBtn = document.getElementById("houseMoonBtn");
  if (!sceneEl) return;

  julehusWeatherIdx = idx % JULEHUS_WEATHERS.length;
  JULEHUS_WEATHERS.forEach((w) => sceneEl.classList.remove(w.cls));
  const active = JULEHUS_WEATHERS[julehusWeatherIdx];
  sceneEl.classList.add(active.cls);
  if (weatherBtn) weatherBtn.textContent = active.pill;
  if (moonBtn) moonBtn.textContent = active.orb;
  if (withSound) {
    playSound("weather");
    setJulehusToast(active.toast);
  }
}

const STAR_WISHES = [
  "🌟 Ønskestjernen blinker: Din nisseven har allerede noget sjovt i ærmet!",
  "✨ Stjernestøv! Måske gemmer dagens bedste spor sig på en post-it i klassen?",
  "🌠 Du ønskede dig ekstra julemagi – held og lykke i næste Nisse-Stratego kamp!",
  "⭐ Stjernen hvisker: Husk at tjekke din nissevens ønsker på forsiden!"
];

const CHIMNEY_QUOTES = [
  "🎅 Ho-ho-ho! Nissen sad fast i skorstenen med en hel pose pebernødder!",
  "💨 Puf! Der fløj kanel-røg og en lille nissehue op af skorstenen!",
  "🍪 Nissen i skorstenen råber: 'Hvem spiste mine brunkager i går?!'"
];

const SNOWMAN_QUOTES = [
  "⛄ Brrr! Snemanden ryster sne af næsen og kaster en venlig snebold tilbage!",
  "❄️ Snemanden siger: 'Jeg fryser ikke – men din hemmelige nisse sveder lidt nu!'",
  "🥕 Pas på gulerodsnæsen! Snemanden griner og sender frost-konfetti i luften!"
];

const DOORBELL_QUOTES = [
  "🔔 Ding-dong! Ingen åbner endnu – nisserne pakker gaver ind bag låge 24!",
  "🔔 Kling-klang! En drillenisse kigger hurtigt ud gennem brevsprækken og fniser!",
  "🔔 Ding-dong! Det dufter af risengrød og varme æbleskiver inde fra stuen!"
];

function setJulehusToast(msg) {
  const toast = document.getElementById("julehusFunToast");
  if (!toast) return;
  toast.textContent = msg;
  toast.style.transform = "scale(1.03)";
  setTimeout(() => {
    toast.style.transform = "";
  }, 180);
}

function setupJulehusInteractiveProps() {
  const moonBtn = document.getElementById("houseMoonBtn");
  const sleighEl = document.getElementById("houseFlyingSleigh");
  const starBtn = document.getElementById("houseStarBtn");
  const chimneyBtn = document.getElementById("houseChimneyBtn");
  const chimneyElf = document.getElementById("chimneyElfIcon");
  const treeBtn = document.getElementById("houseTreeBtn");
  const bellBtn = document.getElementById("houseBellBtn");
  const snowmanBtn = document.getElementById("houseSnowmanBtn");
  const sceneEl = document.getElementById("julehusScene");

  if (moonBtn && sleighEl) {
    moonBtn.addEventListener("click", () => {
      playSound("sleigh");
      sleighEl.classList.remove("soaring");
      void sleighEl.offsetWidth;
      sleighEl.classList.add("soaring");
      setJulehusToast("🦌🛷 Julemandens slæde suser forbi fuldmånen over klassens Julehus!");
      setTimeout(() => sleighEl.classList.remove("soaring"), 3900);
    });
  }

  if (starBtn) {
    starBtn.addEventListener("click", () => {
      playSound("suspect");
      if (triggerWeatherShootingStar) triggerWeatherShootingStar();
      const rect = starBtn.getBoundingClientRect();
      triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      const quote = STAR_WISHES[Math.floor(Math.random() * STAR_WISHES.length)];
      setJulehusToast(quote);
    });
  }

  const weatherBtn = document.getElementById("houseWeatherBtn");
  if (weatherBtn) {
    weatherBtn.addEventListener("click", () => {
      applyJulehusWeather((julehusWeatherIdx + 1) % JULEHUS_WEATHERS.length, true);
    });
  }

  if (chimneyBtn) {
    chimneyBtn.addEventListener("click", () => {
      playSound("bubble");
      if (chimneyElf) {
        chimneyElf.style.transform = "translateY(-14px) scale(1.38) rotate(-10deg)";
        setTimeout(() => {
          chimneyElf.style.transform = "";
        }, 650);
      }
      const rect = chimneyBtn.getBoundingClientRect();
      triggerConfettiBurst(rect.left + rect.width / 2, rect.top + 8);
      const quote = CHIMNEY_QUOTES[Math.floor(Math.random() * CHIMNEY_QUOTES.length)];
      setJulehusToast(quote);
    });
  }

  if (treeBtn && sceneEl) {
    treeBtn.addEventListener("click", () => {
      playSound("lights");
      julehusLightThemeIdx = (julehusLightThemeIdx + 1) % JULEHUS_LIGHT_THEMES.length;
      JULEHUS_LIGHT_THEMES.forEach((t) => sceneEl.classList.remove(t.cls));
      const active = JULEHUS_LIGHT_THEMES[julehusLightThemeIdx];
      sceneEl.classList.add(active.cls);
      setJulehusToast(active.label);
    });
  }

  if (bellBtn) {
    bellBtn.addEventListener("click", () => {
      playSound("bell");
      const door24 = document.querySelector(".cal-door-frame.door-24");
      if (door24) {
        door24.style.transform = "scale(1.06)";
        setTimeout(() => {
          door24.style.transform = "";
        }, 280);
      }
      const quote = DOORBELL_QUOTES[Math.floor(Math.random() * DOORBELL_QUOTES.length)];
      setJulehusToast(quote);
    });
  }

const FIREPLACE_QUOTES = [
  "🔥 Knitre-knit! Du smed et ekstra stykke julebrænde på pejsen – nu spreder varmen sig i hele huset!",
  "🪵 Dejlig pejsevarme! Nisserne varmer fødderne og rister skumfiduser inde i stuen!",
  "✨ Gyldne gløder flyver op gennem skorstenen – ægte dansk december-hygge!"
];

const MAILBOX_TIPS = [
  "📬 Nisse-Tip: Læg et sjovt lille rim på din nissevens plads, når ingen ser det!",
  "💌 Nisse-Tip: En enkelt pebernød pakket ind i 5 lag gavepapir er altid et hit!",
  "📬 Post fra Nordpolen: Husk at tjekke din nissevens ønskeliste på forsiden!",
  "🎅 Hemmeligt Nisse-Tip: Skriv et kort fra 'En du kender godt...' med et falsk spor for at drille!",
  "📬 Nisse-Post: Tjek Dagens Jule-Quiz inde under din Profil for et gratis stykke tøj i dag!"
];

  if (snowmanBtn) {
    snowmanBtn.addEventListener("click", () => {
      playSound("freeze");
      const rect = snowmanBtn.getBoundingClientRect();
      triggerConfettiBurst(rect.left + rect.width / 2, rect.top);
      const quote = SNOWMAN_QUOTES[Math.floor(Math.random() * SNOWMAN_QUOTES.length)];
      setJulehusToast(quote);
    });
  }

  const fireplaceBtn = document.getElementById("houseFireplaceBtn");
  if (fireplaceBtn) {
    fireplaceBtn.addEventListener("click", () => {
      playSound("weather");
      const rect = fireplaceBtn.getBoundingClientRect();
      triggerConfettiBurst(rect.left + rect.width / 2, rect.top);
      const quote = FIREPLACE_QUOTES[Math.floor(Math.random() * FIREPLACE_QUOTES.length)];
      setJulehusToast(quote);
    });
  }

  const mailboxBtn = document.getElementById("houseMailboxBtn");
  if (mailboxBtn) {
    mailboxBtn.addEventListener("click", () => {
      playSound("door");
      const rect = mailboxBtn.getBoundingClientRect();
      triggerConfettiBurst(rect.left + rect.width / 2, rect.top);
      const tip = MAILBOX_TIPS[Math.floor(Math.random() * MAILBOX_TIPS.length)];
      setJulehusToast(tip);
    });
  }
}

function handleAdventCalendarClick(e) {
  const frame = e.target.closest(".cal-door-frame");
  if (!frame) return;
  const day = Number(frame.getAttribute("data-cal-day"));

  if (!isCalendarDoorUnlockable(day)) {
    playSound("miss");
    frame.style.transform = "translateX(5px)";
    setTimeout(() => (frame.style.transform = "translateX(-5px)"), 70);
    setTimeout(() => (frame.style.transform = ""), 150);
    return;
  }

  // Dramatic 3D door-swing + real wooden door open sound + sparkle explosion!
  const rect = frame.getBoundingClientRect();
  triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
  playSound("door");

  const alreadyOpen = frame.classList.contains("is-open");
  frame.classList.add("is-open");
  frame.classList.remove("ready-pulse");
  markDoorAsOpened(day);

  if (!alreadyOpen && currentUser) {
    awardSnowPointsAndDrop({ pointsEarned: 25, guaranteeDrop: false, dropChance: 0.25 }).then((res) => {
      if (res) {
        setJulehusToast(
          res.unlockedItem
            ? `🎁 Låge ${day} åbnet! +25 ❄️ Sne-Point & GRATIS tøj-drop: ${res.unlockedItem.emoji} ${res.unlockedItem.name}!`
            : `✨ Låge ${day} åbnet! Du fik +25 ❄️ Sne-Point til din snemand!`
        );
      }
    });
  }

  setTimeout(() => {
    openCalendarDoorModal(day);
  }, alreadyOpen ? 80 : 480);
}

// ============================================================================
// ⛄ SNEMANDS-STUDIE, KUGLE-LEVELS, TØJSKAB & DAGENS JULE-QUIZ
// ============================================================================
let activeWardrobeCategory = "hat";
let activeQuizState = {
  dateKey: "",
  step: 0,
  correctCount: 0,
  answeredCurrent: false
};

function getMySnowman() {
  if (!currentUser) return normalizeSnowmanProfile(null);
  return getPersonProfile(currentUser.name).snowman;
}

async function saveMySnowman(nextSnowman) {
  if (!currentUser) return;
  const normalized = normalizeSnowmanProfile(nextSnowman);
  const existing = classProfiles[currentUser.name] || {};
  const merged = {
    ...existing,
    snowman: normalized,
    updatedAt: new Date().toISOString()
  };
  classProfiles[currentUser.name] = merged;

  if (isFirebaseConnected) {
    try {
      const { doc, setDoc } = firestoreApi;
      await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [currentUser.name]: merged } }, { merge: true });
    } catch (e) {
      console.warn("Kunne ikke gemme snemand i Firebase:", e);
    }
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }

  renderHomeSnowmanWidget();
  renderSnowmanStudio();
  renderBaubleArenas();
}

async function awardSnowPointsAndDrop({ pointsEarned = 0, guaranteeDrop = false, dropChance = 0.3 }) {
  if (!currentUser) return null;
  const sm = { ...getMySnowman() };
  const prevMaxBalls = getMaxUnlockedSnowballs(sm.points);
  sm.points = Math.max(0, (Number(sm.points) || 0) + Math.max(0, Math.round(pointsEarned)));
  const nextMaxBalls = getMaxUnlockedSnowballs(sm.points);

  let leveledUpBalls = null;
  if (nextMaxBalls > prevMaxBalls) {
    leveledUpBalls = nextMaxBalls;
    sm.selectedBalls = nextMaxBalls;
  }

  let unlockedItem = null;
  if (guaranteeDrop || Math.random() < dropChance) {
    const pick = pickRandomLockedItem(sm);
    if (pick) {
      sm.unlockedItems = Array.from(new Set([...sm.unlockedItems, pick.id]));
      unlockedItem = pick;
    } else if (guaranteeDrop) {
      // Already owns everything -> bonus Snow Points!
      sm.points += 50;
    }
  }

  await saveMySnowman(sm);
  return { pointsEarned: Math.round(pointsEarned), unlockedItem, leveledUpBalls, totalPoints: sm.points };
}

function showStudioRewardBanner(message) {
  const el = document.getElementById("studioRewardToast");
  if (!el) return;
  el.textContent = message;
  el.classList.remove("hidden");
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => el.classList.add("hidden"), 6500);
}

function renderHomeSnowmanWidget() {
  if (!currentUser) return;
  const sm = getMySnowman();
  const prof = getPersonProfile(currentUser.name);
  const myInitials = getBaubleInitials(prof.displayName);
  const tier = getSnowballTierInfo(sm.points);
  const activeBalls = getActiveSnowballsCount(sm);
  const quizDoneToday = sm.lastQuizDate === getTodayDateKey();

  const homePrev = document.getElementById("homeSnowmanPreview");
  if (homePrev) homePrev.innerHTML = renderSnowmanSvg(sm, 86, { initials: myInitials });

  const yardPrev = document.getElementById("julehusYardSnowmanWrap");
  if (yardPrev) yardPrev.innerHTML = renderSnowmanSvg(sm, 76, { initials: myInitials });

  const ptsPill = document.getElementById("homeSnowmanPointsPill");
  if (ptsPill) ptsPill.textContent = `❄️ ${sm.points} pt`;

  const tierLbl = document.getElementById("homeSnowmanTierLabel");
  if (tierLbl) {
    tierLbl.textContent =
      sm.avatarType === "god"
        ? "⚡👑 GUD"
        : sm.avatarType === "angel"
        ? "👼 Jule-Engel"
        : sm.avatarType === "bauble"
        ? "🎄 Julekugle"
        : `${activeBalls} Kugler`;
  }

  const bar = document.getElementById("homeSnowmanProgressBar");
  if (bar) bar.style.width = `${tier.progressPct}%`;

  const hint = document.getElementById("homeSnowmanNextHint");
  if (hint) {
    hint.textContent = tier.next
      ? `${tier.next.minPoints - sm.points} pt til ${tier.next.balls} kugler! ${quizDoneToday ? "" : "• 🧠 Dagens Quiz klar!"}`
      : `👑 Maks-level opnået! ${quizDoneToday ? "" : "• 🧠 Tag Dagens Quiz for tøj!"}`;
  }

  const quizDot = document.getElementById("headerQuizDot");
  if (quizDot) quizDot.classList.toggle("hidden", quizDoneToday);
}

function renderSnowmanStudio() {
  if (!currentUser) return;
  const sm = getMySnowman();
  const prof = getPersonProfile(currentUser.name);
  const tier = getSnowballTierInfo(sm.points);
  const maxUnlocked = getMaxUnlockedSnowballs(sm.points);
  const activeBalls = getActiveSnowballsCount(sm);
  const myInitials = getBaubleInitials(prof.displayName);
  const avatarMeta = AVATAR_TYPES.find((a) => a.id === sm.avatarType) || AVATAR_TYPES[0];

  const stage = document.getElementById("studioSnowmanStage");
  if (stage) stage.innerHTML = renderSnowmanSvg(sm, 205, { initials: myInitials });

  const ownerEl = document.getElementById("studioSnowmanOwnerName");
  if (ownerEl) ownerEl.textContent = prof.displayName;

  const ptsBadge = document.getElementById("studioPointsBadge");
  if (ptsBadge) ptsBadge.textContent = `❄️ ${sm.points} Sne-Point`;

  const tierTitle = document.getElementById("studioTierTitle");
  if (tierTitle) {
    tierTitle.textContent =
      sm.avatarType === "god"
        ? "⚡👑 GUD • Eksklusiv Himmel-Status!"
        : sm.avatarType === "angel"
        ? `👼 Jule-Engel • ${sm.points} Sne-Point`
        : sm.avatarType === "bauble"
        ? `🎄 Julekugle • ${sm.points} Sne-Point`
        : `${activeBalls} Kugler • ${tier.current.title}`;
  }

  const tierBar = document.getElementById("studioTierBar");
  if (tierBar) tierBar.style.width = `${tier.progressPct}%`;

  const tierHint = document.getElementById("studioTierHint");
  if (tierHint) {
    tierHint.textContent = tier.next
      ? `Mangler ${tier.next.minPoints - sm.points} Sne-Point for at låse op for ${tier.next.balls} snemandskugler!`
      : "👑 Legendarisk! Du har låst op for alle 5 snemandskugler!";
  }

  // Show Snowball selector only when Snowman figure is active
  const ballsWrap = document.getElementById("studioBallsSectionWrap");
  if (ballsWrap) ballsWrap.classList.toggle("hidden", sm.avatarType !== "snowman");

  // Avatar Type Selector (Snemand / Julekugle / Engel — og KUN William ser ⚡👑 GUD!)
  const typeBar = document.getElementById("studioAvatarTypeBar");
  if (typeBar) {
    const canBeGod = isWilliamPerson(currentUser.name);
    const allowedTypes = AVATAR_TYPES.filter((t) => !t.onlyForWilliam || canBeGod);
    typeBar.innerHTML = allowedTypes
      .map(
        (t) => `
          <button
            type="button"
            class="avatar-type-card ${sm.avatarType === t.id ? "active" : ""} ${t.id === "god" ? "god-card" : ""}"
            data-select-avatar-type="${t.id}"
          >
            <span style="font-size: 1.6rem;">${t.emoji}</span>
            <strong style="font-size: 0.84rem;">${escapeHtml(t.name)}</strong>
            <span style="font-size: 0.68rem; color: var(--text-muted);">${escapeHtml(t.desc)}</span>
          </button>
        `
      )
      .join("");
  }

  // Avatar Color Swatches (6 colors for Snowman tint / Bauble glass / Angel robe!)
  const colorBar = document.getElementById("studioAvatarColorBar");
  if (colorBar) {
    colorBar.innerHTML = AVATAR_COLORS.map(
      (c) => `
        <button
          type="button"
          class="color-swatch-btn ${sm.colorIdx === c.id ? "active" : ""}"
          data-select-avatar-color="${c.id}"
          style="background: ${c.swatch};"
          title="${escapeHtml(c.name)}"
        ></button>
      `
    ).join("");
  }

  // Clickable Snowball Count Tier Selector (2, 3, 4, 5 Kugler)
  const ballsBar = document.getElementById("studioBallTiersBar");
  if (ballsBar) {
    ballsBar.innerHTML = SNOWBALL_TIERS.map((t) => {
      const unlocked = t.balls <= maxUnlocked;
      const isActive = t.balls === activeBalls;
      return `
        <button
          type="button"
          class="ball-tier-btn ${isActive ? "active" : ""} ${unlocked ? "" : "locked"}"
          data-select-balls="${t.balls}"
          ${unlocked ? "" : `title="Kræver ${t.minPoints} Sne-Point"`}
        >
          ${unlocked ? `⛄ ${t.balls} Kugler` : `🔒 ${t.balls} (${t.minPoints} pt)`}
        </button>
      `;
    }).join("");
  }

  // Wardrobe Category Tabs
  const catTabs = document.getElementById("wardrobeCatTabs");
  if (catTabs) {
    catTabs.innerHTML = SNOWMAN_CATEGORIES.map(
      (cat) => `
        <button type="button" class="wardrobe-cat-btn ${cat.id === activeWardrobeCategory ? "active" : ""}" data-wardrobe-cat="${cat.id}">
          ${cat.label}
        </button>
      `
    ).join("");
  }

  // Unlocked items count
  const allItems = getAllCatalogItemsFlat();
  const ownedSet = new Set(sm.unlockedItems);
  const countEl = document.getElementById("wardrobeUnlockedCount");
  if (countEl) countEl.textContent = `${ownedSet.size} / ${allItems.length} låst op`;

  // Wardrobe Items Grid for current category
  const grid = document.getElementById("wardrobeItemsGrid");
  if (grid) {
    const catItems = SNOWMAN_CATALOG[activeWardrobeCategory] || [];
    grid.innerHTML = catItems
      .map((item) => {
        const owned = ownedSet.has(item.id);
        const equipped = sm[activeWardrobeCategory] === item.id;
        const canAfford = sm.points >= item.cost;
        return `
          <button
            type="button"
            class="wardrobe-item-card ${equipped ? "equipped" : ""} ${owned ? "" : "locked-item"}"
            data-wardrobe-item="${item.id}"
            data-wardrobe-cat="${activeWardrobeCategory}"
          >
            <div style="font-size: 1.9rem; line-height: 1;">${item.emoji}</div>
            <div style="font-size: 0.8rem; font-weight: 800; line-height: 1.25;">${escapeHtml(item.name)}</div>
            <div style="font-size: 0.72rem; font-weight: 800; color: ${equipped ? "var(--emerald-light)" : owned ? "var(--ice-light)" : canAfford ? "var(--gold-light)" : "var(--text-dim)"};">
              ${equipped ? "✅ På nu" : owned ? "👗 Tag på" : `🔒 ${item.cost} ❄️ pt`}
            </div>
          </button>
        `;
      })
      .join("");
  }

  renderDailyQuiz();
}

function renderDailyQuiz() {
  const container = document.getElementById("dailyQuizContainer");
  const badge = document.getElementById("dailyQuizBadge");
  if (!container || !currentUser) return;

  const sm = getMySnowman();
  const todayKey = getTodayDateKey();

  if (sm.lastQuizDate === todayKey) {
    if (badge) badge.textContent = `✅ Klaret i dag • 🔥 ${sm.quizStreak || 1} dages streak`;
    container.innerHTML = `
      <div style="padding: 14px 4px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px;">
        <div>
          <div style="font-size: 1rem; font-weight: 800; color: var(--emerald-light); margin-bottom: 4px;">
            🎉 Du har allerede klaret Dagens Jule-Quiz!
          </div>
          <p style="font-size: 0.86rem; color: var(--text-muted);">
            Kom tilbage i morgen for 3 splinternye spørgsmål og endnu et gratis tøj-drop til din snemand — eller tjen flere Sne-Point i 3D-Spillene nu!
          </p>
        </div>
        <button type="button" class="btn btn-gold btn-sm" data-quiz-go-arcade="1">🎮 Spil 3D-Spil for flere point →</button>
      </div>
    `;
    const goBtn = container.querySelector("[data-quiz-go-arcade]");
    if (goBtn) goBtn.addEventListener("click", () => { playSound("slide"); navigateToPage("arcade"); });
    return;
  }

  if (activeQuizState.dateKey !== todayKey) {
    activeQuizState = { dateKey: todayKey, step: 0, correctCount: 0, answeredCurrent: false };
  }

  const questions = getTodaysQuizQuestions();
  const qObj = questions[activeQuizState.step];
  if (badge) badge.textContent = `Spørgsmål ${activeQuizState.step + 1} af ${questions.length} • 🎁 Gratis Tøj-Drop`;

  container.innerHTML = `
    <div style="font-size: 1.02rem; font-weight: 800; color: #fff; line-height: 1.45;">
      ${activeQuizState.step + 1}. ${escapeHtml(qObj.q)}
    </div>
    <div class="quiz-options-grid">
      ${qObj.options
        .map(
          (opt, idx) => `
          <button type="button" class="quiz-option-btn" data-quiz-opt="${idx}">
            ${escapeHtml(opt)}
          </button>
        `
        )
        .join("")}
    </div>
  `;
}

async function handleDailyQuizAnswerClick(optIdx) {
  if (!currentUser || activeQuizState.answeredCurrent) return;
  const questions = getTodaysQuizQuestions();
  const qObj = questions[activeQuizState.step];
  if (!qObj) return;

  activeQuizState.answeredCurrent = true;
  const isCorrect = optIdx === qObj.correct;

  const buttons = document.querySelectorAll("#dailyQuizContainer .quiz-option-btn");
  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === qObj.correct) b.classList.add("correct");
    else if (i === optIdx && !isCorrect) b.classList.add("wrong");
  });

  if (isCorrect) {
    activeQuizState.correctCount += 1;
    playSound("quiz_ok");
  } else {
    playSound("quiz_wrong");
  }

  setTimeout(async () => {
    if (activeQuizState.step + 1 < questions.length) {
      activeQuizState.step += 1;
      activeQuizState.answeredCurrent = false;
      renderDailyQuiz();
    } else {
      // Quiz finished! Award Snow Points + Guaranteed Daily Clothing Drop!
      const correct = activeQuizState.correctCount;
      const earned = Math.max(25, correct * 30 + (correct === questions.length ? 30 : 0));

      const sm = { ...getMySnowman() };
      sm.lastQuizDate = getTodayDateKey();
      sm.quizStreak = (sm.quizStreak || 0) + 1;
      await saveMySnowman(sm);

      const res = await awardSnowPointsAndDrop({ pointsEarned: earned, guaranteeDrop: true });
      playSound("win");
      triggerConfettiBurst();

      const dropText = res?.unlockedItem
        ? ` + GRATIS TØJ-DROP: ${res.unlockedItem.emoji} ${res.unlockedItem.name}!`
        : " + 50 ekstra bonus-point (du ejer allerede alt tøj!)";
      const levelText = res?.leveledUpBalls ? ` ⛄ NYT LEVEL: ${res.leveledUpBalls} KUGLER!` : "";
      showStudioRewardBanner(`🧠 Dagens Quiz klaret (${correct}/${questions.length} rigtige)! +${earned} ❄️ Sne-Point${dropText}${levelText}`);
    }
  }, 850);
}

function setupSnowmanStudioInteractions() {
  document.getElementById("studioAvatarTypeBar")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-select-avatar-type]");
    if (!btn || !currentUser) return;
    const nextType = btn.getAttribute("data-select-avatar-type");
    if (nextType === "god" && !isWilliamPerson(currentUser.name)) {
      playSound("quiz_wrong");
      return;
    }
    const sm = { ...getMySnowman(), avatarType: nextType };
    playSound(nextType === "god" ? "unlock" : "equip");
    if (nextType === "god") {
      triggerConfettiBurst();
      showStudioRewardBanner("⚡👑 VELKOMMEN, GUD WILLIAM! Hele klassen kan nu se din himmelske figur!");
    }
    await saveMySnowman(sm);
  });

  document.getElementById("studioAvatarColorBar")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-select-avatar-color]");
    if (!btn || !currentUser) return;
    const colorIdx = Number(btn.getAttribute("data-select-avatar-color"));
    playSound("equip");
    selectedProfileColorIdx = colorIdx;
    const sm = { ...getMySnowman(), colorIdx };
    await saveMySnowman(sm);
    updateProfileSwatchesUI();
    renderProfileBaublePreview();
  });

  document.getElementById("studioBallTiersBar")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-select-balls]");
    if (!btn || !currentUser) return;
    const targetBalls = Number(btn.getAttribute("data-select-balls"));
    const sm = { ...getMySnowman() };
    const maxUnlocked = getMaxUnlockedSnowballs(sm.points);
    if (targetBalls > maxUnlocked) {
      playSound("miss");
      const tier = SNOWBALL_TIERS.find((t) => t.balls === targetBalls);
      showStudioRewardBanner(`🔒 Du mangler ${tier.minPoints - sm.points} ❄️ Sne-Point for at låse op for ${targetBalls} kugler! Spil 3D-spil eller tag Dagens Quiz!`);
      return;
    }
    playSound("pop");
    sm.selectedBalls = targetBalls;
    await saveMySnowman(sm);
  });

  document.getElementById("wardrobeCatTabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wardrobe-cat]");
    if (!btn) return;
    playSound("slide");
    activeWardrobeCategory = btn.getAttribute("data-wardrobe-cat");
    renderSnowmanStudio();
  });

  document.getElementById("wardrobeItemsGrid")?.addEventListener("click", async (e) => {
    const card = e.target.closest("[data-wardrobe-item]");
    if (!card || !currentUser) return;
    const itemId = card.getAttribute("data-wardrobe-item");
    const cat = card.getAttribute("data-wardrobe-cat");
    const itemObj = (SNOWMAN_CATALOG[cat] || []).find((i) => i.id === itemId);
    if (!itemObj) return;

    const sm = { ...getMySnowman() };
    const ownedSet = new Set(sm.unlockedItems);

    if (ownedSet.has(itemId)) {
      playSound("equip");
      sm[cat] = itemId;
      await saveMySnowman(sm);
      return;
    }

    if (sm.points < itemObj.cost) {
      playSound("quiz_wrong");
      showStudioRewardBanner(`🔒 ${itemObj.emoji} ${itemObj.name} koster ${itemObj.cost} ❄️ Sne-Point (du mangler ${itemObj.cost - sm.points} pt — eller vind den gratis i Dagens Quiz / Minigames!)`);
      return;
    }

    sm.points -= itemObj.cost;
    sm.unlockedItems = Array.from(new Set([...sm.unlockedItems, itemId]));
    sm[cat] = itemId;
    playSound("unlock");
    triggerConfettiBurst();
    await saveMySnowman(sm);
    showStudioRewardBanner(`✨ Låst op & taget på: ${itemObj.emoji} ${itemObj.name}!`);
  });

  document.getElementById("dailyQuizContainer")?.addEventListener("click", (e) => {
    const optBtn = e.target.closest("[data-quiz-opt]");
    if (!optBtn) return;
    handleDailyQuizAnswerClick(Number(optBtn.getAttribute("data-quiz-opt")));
  });
}

function openCalendarDoorModal(day) {
  const entry = calendarDays[String(day)] || {
    title: `Låge ${day} • Glædelig ${day}. december!`,
    body: "Nissechefen er i fuld gang med at skrive dagens afsnit til julekalenderen – kig forbi igen lige om lidt! 🎅✨"
  };

  document.getElementById("readerDayKicker").textContent = `✨ Låge ${day} • ${day}. December`;
  document.getElementById("readerTitle").textContent = entry.title;
  document.getElementById("readerBodyText").textContent = entry.body;
  document.getElementById("calendarReaderModal").classList.remove("hidden");
}

function closeCalendarReaderModal() {
  playSound("pop");
  document.getElementById("calendarReaderModal").classList.add("hidden");
}

// Admin Calendar Editor Helpers
function initAdminCalendarDaySelector() {
  const select = document.getElementById("adminCalDaySelect");
  if (!select) return;
  select.innerHTML = Array.from({ length: 24 }, (_, i) => {
    const d = i + 1;
    return `<option value="${d}">Låge ${d} (${d}. december)</option>`;
  }).join("");
  loadSelectedDayIntoAdminCalendarEditor();
}

function loadSelectedDayIntoAdminCalendarEditor() {
  const day = document.getElementById("adminCalDaySelect").value || "1";
  const existing = calendarDays[String(day)];
  document.getElementById("adminCalTitleInput").value = existing ? existing.title : "";
  document.getElementById("adminCalBodyInput").value = existing ? existing.body : "";
  document.getElementById("adminCalForceOpenCheckbox").checked = Boolean(existing && existing.forceOpen);
}

function renderAdminCalendarPublishedList() {
  const container = document.getElementById("adminCalendarPublishedList");
  if (!container) return;

  const publishedDays = Object.keys(calendarDays)
    .map(Number)
    .sort((a, b) => a - b);

  if (!publishedDays.length) {
    container.innerHTML = `<div style="font-size:0.84rem; color:var(--text-muted);">Ingen låger udgivet endnu.</div>`;
    return;
  }

  container.innerHTML = publishedDays
    .map((d) => {
      const e = calendarDays[String(d)];
      return `
        <div class="hairline-row">
          <div>
            <strong>Låge ${d}: ${escapeHtml(e.title)}</strong>
            <span style="font-size:0.75rem; color:${e.forceOpen ? "var(--emerald-light)" : "var(--text-muted)"}; margin-left:8px;">
              ${e.forceOpen ? "🔓 Åben nu" : `📅 Åbner ${d}. dec`}
            </span>
          </div>
          <button type="button" class="btn btn-outline btn-sm" data-edit-cal-day="${d}">✏️ Redigér</button>
        </div>
      `;
    })
    .join("");
}

async function handleAdminCalendarSubmit(e) {
  e.preventDefault();
  const day = document.getElementById("adminCalDaySelect").value;
  const title = document.getElementById("adminCalTitleInput").value.trim();
  const body = document.getElementById("adminCalBodyInput").value.trim();
  const forceOpen = document.getElementById("adminCalForceOpenCheckbox").checked;

  await saveCalendarDayEntry(day, {
    title,
    body,
    forceOpen,
    updatedAt: new Date().toISOString()
  });

  playSound("win");
  triggerConfettiBurst();
  const alertEl = document.getElementById("adminCalendarAlert");
  alertEl.textContent = `✨ Låge ${day} ("${title}") er nu udgivet til hele klassens Julekalender!`;
  alertEl.classList.remove("hidden");
  setTimeout(() => alertEl.classList.add("hidden"), 4500);
}

// ============================================================================
// 🪄 STEP-BY-STEP FIRST-TIME ONBOARDING WIZARD (1 PAGE AT A TIME)
// ============================================================================
function renderWizardAvatarTypeBar() {
  const bar = document.getElementById("wizAvatarTypeBar");
  if (!bar || !currentUser) return;
  const canBeGod = isWilliamPerson(currentUser.name);
  const allowed = AVATAR_TYPES.filter((t) => !t.onlyForWilliam || canBeGod);
  bar.innerHTML = allowed
    .map(
      (t) => `
        <button
          type="button"
          class="avatar-type-card ${wizardAvatarType === t.id ? "active" : ""} ${t.id === "god" ? "god-card" : ""}"
          data-wiz-avatar-type="${t.id}"
          style="padding: 9px 8px;"
        >
          <span style="font-size: 1.4rem;">${t.emoji}</span>
          <strong style="font-size: 0.78rem;">${escapeHtml(t.name)}</strong>
        </button>
      `
    )
    .join("");
}

function openOnboardingWizard() {
  if (!currentUser) return;
  const prof = getPersonProfile(currentUser.name);
  const isEmil = isEmilPerson(currentUser.name);

  wizardCurrentStep = 0;
  wizardColorIdx = prof.snowman.colorIdx ?? prof.colorIdx;
  wizardAvatarType = prof.snowman.avatarType || "snowman";
  wizardSelectedLikeTags = new Set(prof.likeTags || []);

  document.getElementById("wizLockedFirstName").textContent = prof.firstName;
  document.getElementById("wizLastNameInput").value = isEmil ? "kabom!" : prof.lastName;
  document.getElementById("wizNicknameInput").value = prof.nickname;
  document.getElementById("wizEmilBanner").classList.toggle("hidden", !isEmil);
  document.getElementById("wizStandardNameBox").classList.toggle("hidden", isEmil);

  document.getElementById("wizLikesTextInput").value = prof.likesText;
  renderWizardAvatarTypeBar();
  updateWizardLikeChipsUI();
  updateWizardColorSwatchesUI();

  document.getElementById("wizNisseWishInput").value = prof.wishNote;
  document.getElementById("wizChristmasWishInput").value = prof.christmasWish;

  setWizardStep(0);
  document.getElementById("onboardingModal").classList.remove("hidden");
}

function setWizardStep(stepIdx) {
  wizardCurrentStep = stepIdx;
  const stepTitles = [
    "🎄 TRIN 1 AF 4 • DIT NAVN & JULEKUGLE",
    "🍫 TRIN 2 AF 4 • TING DU GODT KAN LIDE",
    "🎁 TRIN 3 AF 4 • DINE ØNSKER TIL NISSEN & JUL",
    "✨ TRIN 4 AF 4 • KLAR TIL NISSEHUSET!"
  ];
  document.getElementById("wizardStepLabel").textContent = stepTitles[stepIdx];

  for (let i = 0; i < 4; i++) {
    const page = document.getElementById(`wizPage${i}`);
    const dot = document.getElementById(`wizDot${i}`);
    if (page) page.classList.toggle("hidden", i !== stepIdx);
    if (dot) {
      dot.classList.toggle("active", i === stepIdx);
      dot.classList.toggle("done", i < stepIdx);
    }
  }
  if (stepIdx === 3) renderWizardStep4Summary();
}

function updateWizardColorSwatchesUI() {
  document.querySelectorAll("#wizColorSwatches .color-swatch-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.getAttribute("data-wiz-color")) === wizardColorIdx);
  });
}

function updateWizardLikeChipsUI() {
  document.querySelectorAll("#wizLikeChips .like-chip-btn").forEach((btn) => {
    btn.classList.toggle("selected", wizardSelectedLikeTags.has(btn.getAttribute("data-like-tag")));
  });
}

function getCombinedWizardLikesString() {
  const tagsArr = Array.from(wizardSelectedLikeTags);
  const extraText = document.getElementById("wizLikesTextInput").value.trim();
  if (tagsArr.length && extraText) return `${tagsArr.join(", ")} • ${extraText}`;
  if (tagsArr.length) return tagsArr.join(", ");
  return extraText;
}

function renderWizardStep4Summary() {
  if (!currentUser) return;
  const lastName = document.getElementById("wizLastNameInput").value.trim();
  const disp = buildLockedDisplayName(currentUser.name, lastName);
  const nick = document.getElementById("wizNicknameInput").value.trim();
  const initials = getBaubleInitials(disp);
  const likesCombined = getCombinedWizardLikesString();
  const nisseWish = document.getElementById("wizNisseWishInput").value.trim();
  const christmasWish = document.getElementById("wizChristmasWishInput").value.trim();

  const smPreview = { ...getMySnowman(), avatarType: wizardAvatarType, colorIdx: wizardColorIdx };
  const pillLabel =
    wizardAvatarType === "god"
      ? "⚡👑 GUD"
      : wizardAvatarType === "angel"
      ? "👼 Jule-Engel"
      : wizardAvatarType === "bauble"
      ? "🎄 Julekugle"
      : `⛄ ${getActiveSnowballsCount(smPreview)} Kugler`;

  document.getElementById("wizFinalBaublePreview").innerHTML = `
    <div class="snowman-detective-card" style="cursor: default; width: 174px;">
      <div class="snowman-ball-pill">${pillLabel}</div>
      ${renderSnowmanSvg(smPreview, 112, { initials })}
      <div class="bauble-person-name">${escapeHtml(disp)}</div>
      ${nick ? `<div class="bauble-nickname-tag">"${escapeHtml(nick)}"</div>` : ""}
    </div>
  `;

  document.getElementById("wizSummaryBox").innerHTML = `
    <div style="margin-bottom: 6px;"><strong>🎅 Dit Navn:</strong> ${escapeHtml(disp)} ${nick ? `("${escapeHtml(nick)}")` : ""}</div>
    <div style="margin-bottom: 6px;"><strong>🍫 Kan godt lide:</strong> ${escapeHtml(likesCombined || "Ikke angivet")}</div>
    <div style="margin-bottom: 6px;"><strong>🎁 Ønsker fra Nisseven:</strong> ${escapeHtml(nisseWish || "Ikke angivet")}</div>
    <div><strong>🎄 Ønsker til Jul & andet:</strong> ${escapeHtml(christmasWish || "Ikke angivet")}</div>
  `;
}

async function handleFinishOnboardingWizard() {
  if (!currentUser) return;
  const btn = document.getElementById("wizFinishBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Gemmer din profil...";

  try {
    const isEmil = isEmilPerson(currentUser.name);
    const lastName = isEmil ? "kabom!" : document.getElementById("wizLastNameInput").value.trim();
    const nickname = document.getElementById("wizNicknameInput").value.trim();
    const likesCombined = getCombinedWizardLikesString();
    const wishNote = document.getElementById("wizNisseWishInput").value.trim();
    const christmasWish = document.getElementById("wizChristmasWishInput").value.trim();
    const safeAvatarType =
      wizardAvatarType === "god" && !isWilliamPerson(currentUser.name) ? "snowman" : wizardAvatarType;
    const nextSnowman = { ...getMySnowman(), avatarType: safeAvatarType, colorIdx: wizardColorIdx };

    await savePublicPersonProfile(currentUser.name, {
      lastName,
      nickname,
      colorIdx: wizardColorIdx,
      snowman: nextSnowman,
      likeTags: Array.from(wizardSelectedLikeTags),
      likesText: likesCombined,
      wishNote,
      christmasWish
    });

    playSound("win");
    triggerConfettiBurst();
    document.getElementById("onboardingModal").classList.add("hidden");

    refreshHeaderAndHomeUI();
    renderHomeSnowmanWidget();
    renderSnowmanStudio();
    renderBaubleArenas();
    populateProfileForm();
    renderStudentDropdown();
  } catch (e) {
    console.error("Fejl ved gemning af onboarding:", e);
  } finally {
    btn.disabled = false;
    btn.textContent = "🎄 Fuldfør & Træd ind!";
  }
}

// ============================================================================
// SECRET TARGET REVEAL
// ============================================================================
function toggleRevealTarget() {
  if (isTargetRevealed) { playSound("pop"); hideTargetName(); }
  else { showTargetName(); }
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
    nickEl.classList.add("hidden");
  }

  const hintLines = [];
  if (targetProf.likesText) hintLines.push(`<div><strong>🍫 Kan godt lide:</strong> ${escapeHtml(targetProf.likesText)}</div>`);
  if (targetProf.wishNote) hintLines.push(`<div><strong>🎁 Ønsker af sin nisse:</strong> "${escapeHtml(targetProf.wishNote)}"</div>`);
  if (targetProf.christmasWish) hintLines.push(`<div><strong>🎄 Ønsker til jul & andet:</strong> "${escapeHtml(targetProf.christmasWish)}"</div>`);

  wishEl.innerHTML = hintLines.length
    ? hintLines.join("<div style='height:4px;'></div>")
    : `<em>${escapeHtml(targetProf.displayName)} har ikke skrevet sine ønsker endnu.</em>`;
  wishEl.classList.remove("hidden");

  btn.textContent = "🙈 Skjul igen";
  const rect = box.getBoundingClientRect();
  triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);

  let secondsLeft = 14;
  subtextEl.textContent = `Skjules om ${secondsLeft}s`;
  if (revealTimer) clearInterval(revealTimer);
  revealTimer = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft <= 0) hideTargetName();
    else subtextEl.textContent = `Skjules om ${secondsLeft}s`;
  }, 1000);
}

function hideTargetName() {
  isTargetRevealed = false;
  if (revealTimer) { clearInterval(revealTimer); revealTimer = null; }
  document.getElementById("targetRevealBox").classList.remove("revealed");
  document.getElementById("targetNameHidden").classList.remove("hidden");
  document.getElementById("targetNameVisibleWrap").classList.add("hidden");
  document.getElementById("targetCountdownText").textContent = "👀 Pas på sidemanden";
  document.getElementById("toggleRevealBtn").textContent = "👁️ Vis min nisseven";
}

// ============================================================================
// PAGE: 🎄 MISTÆNKTE & JULEKUGLER (1ST-TIME-ONLY AUTO-SLIDE!)
// ============================================================================
function populateFinalGuessDropdown() {
  const select = document.getElementById("finalGuessSelect");
  if (!select || !currentUser) return;
  const others = classRoster.filter((n) => n !== currentUser.name);
  select.innerHTML =
    `<option value="">🤔 Stadig i tvivl...</option>` +
    others
      .map((n) => {
        const prof = getPersonProfile(n);
        const label = prof.nickname ? `🎯 ${prof.displayName} ("${prof.nickname}")` : `🎯 ${prof.displayName}`;
        return `<option value="${escapeHtml(n)}">${escapeHtml(label)}</option>`;
      })
      .join("");
  select.value = currentUser.topGuess || "";
}

export function navigateToDetectiveSlide(slideIdx) {
  currentDetectiveSlide = slideIdx;
  const track = document.getElementById("detectiveSliderTrack");
  if (track) track.style.transform = `translateX(-${slideIdx * 33.3333}%)`;

  const classes = ["active-possible", "active-suspect", "active-excluded"];
  document.querySelectorAll(".detective-subtab").forEach((tab) => {
    const idx = Number(tab.getAttribute("data-detective-slide"));
    tab.classList.remove("active-possible", "active-suspect", "active-excluded");
    if (idx === slideIdx) tab.classList.add(classes[idx]);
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

function getClassmateStatus(name) { return currentUser ? currentUser.statuses[name] || "possible" : "possible"; }
function getClassmateNote(name) { return currentUser ? currentUser.notes[name] || "" : ""; }
function getBaubleInitials(name) {
  const parts = String(name || "").trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return String(name || "N").slice(0, 2).toUpperCase();
}

function getNissehueSvg() {
  return `
    <svg class="nissehue-svg" viewBox="0 0 100 70" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 50 C 18 18, 52 6, 86 30 C 70 28, 56 36, 52 50 Z" fill="#c8233c"/>
      <path d="M14 50 C 20 22, 50 10, 86 30 C 74 24, 45 25, 34 50 Z" fill="#f43f5e" opacity="0.55"/>
      <rect x="8" y="45" width="52" height="13" rx="6.5" fill="#ffffff"/>
      <rect x="10" y="51" width="48" height="6" rx="3" fill="#e2e8f0"/>
      <circle cx="87" cy="32" r="9.5" fill="#ffffff"/>
    </svg>
  `;
}

function createBaubleHtml(originalName, index) {
  const status = getClassmateStatus(originalName);
  const note = getClassmateNote(originalName);
  const prof = getPersonProfile(originalName);
  const isSelf = currentUser && originalName === currentUser.name;
  const isTopGuess = currentUser && currentUser.topGuess === originalName;
  const activeBalls = getActiveSnowballsCount(prof.snowman);

  const pos =
    detectiveLayoutMode === "free" && currentUser.positions && currentUser.positions[originalName]
      ? currentUser.positions[originalName]
      : { dx: 0, dy: 0 };

  const statusClass = status === "suspect" ? "is-suspect" : status === "excluded" ? "is-excluded" : "";

  return `
    <div
      class="snowman-detective-card ${statusClass} ${isTopGuess ? "is-top-guess" : ""}"
      data-person="${escapeHtml(originalName)}"
      data-dx="${pos.dx || 0}"
      data-dy="${pos.dy || 0}"
      style="transform: translate(${pos.dx || 0}px, ${pos.dy || 0}px); animation-delay: ${(index % 12) * 0.02}s;"
    >
      ${isTopGuess ? `<div style="font-size: 0.65rem; font-weight: 800; background: var(--gold); color: #2b1802; padding: 2px 8px; border-radius: 999px; margin-bottom: 4px;">🎯 HOVEDGÆT</div>` : ""}
      <div class="snowman-ball-pill">
        ${
          prof.snowman.avatarType === "god"
            ? "⚡👑 GUD"
            : prof.snowman.avatarType === "angel"
            ? "👼 Engel"
            : prof.snowman.avatarType === "bauble"
            ? "🎄 Julekugle"
            : `⛄ ${activeBalls} Kugler`
        }${isSelf ? " • Dig" : ""}
      </div>
      <div style="margin: 2px 0 4px;">
        ${renderSnowmanSvg(prof.snowman, 94, { initials: getBaubleInitials(prof.displayName) })}
      </div>

      <div class="bauble-person-name" title="${escapeHtml(prof.displayName)}">${escapeHtml(prof.displayName)}</div>
      ${prof.nickname ? `<div class="bauble-nickname-tag">"${escapeHtml(prof.nickname)}"</div>` : ""}
      ${note ? `<div class="bauble-note-snippet" title="${escapeHtml(note)}">📝 ${escapeHtml(note)}</div>` : ""}

      <div class="bauble-action-row">
        ${status !== "possible" ? `<button type="button" class="bauble-pill-btn" data-quick-status="possible" data-person="${escapeHtml(originalName)}">⛄ Mulig</button>` : ""}
        ${status !== "suspect" ? `<button type="button" class="bauble-pill-btn" data-quick-status="suspect" data-person="${escapeHtml(originalName)}">⭐ Mistænk</button>` : ""}
        ${status !== "excluded" ? `<button type="button" class="bauble-pill-btn" data-quick-status="excluded" data-person="${escapeHtml(originalName)}">❄️ Udeluk</button>` : ""}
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
    else if (st === "suspect") { suspectNames.push({ name, idx }); possibleNames.push({ name, idx }); }
    else possibleNames.push({ name, idx });
  });

  document.getElementById("navCountPossible").textContent = possibleNames.length;
  document.getElementById("navCountSuspect").textContent = suspectNames.length;
  document.getElementById("navCountExcluded").textContent = excludedNames.length;
  document.getElementById("headerPossibleBadge").textContent = possibleNames.length;
  document.getElementById("homeStatPossible").textContent = possibleNames.length;

  const q = searchQuery.trim().toLowerCase();
  const matchesFilter = (item) => {
    if (!q) return true;
    const prof = getPersonProfile(item.name);
    return (
      item.name.toLowerCase().includes(q) ||
      prof.displayName.toLowerCase().includes(q) ||
      prof.nickname.toLowerCase().includes(q) ||
      getClassmateNote(item.name).toLowerCase().includes(q)
    );
  };

  renderSingleArena("arenaPossible", possibleNames.filter(matchesFilter), "Ingen mulige julekugler her.");
  renderSingleArena("arenaSuspect", suspectNames.filter(matchesFilter), "Ingen hovedmistænkte endnu.");
  renderSingleArena("arenaExcluded", excludedNames.filter(matchesFilter), "Ingen udelukkede endnu.");
}

function renderSingleArena(elementId, items, emptyMessage) {
  const el = document.getElementById(elementId);
  if (!items.length) {
    el.innerHTML = `<div style="grid-column: 1 / -1; margin: auto; text-align: center; color: var(--text-muted); padding: 48px 16px;">${escapeHtml(emptyMessage)}</div>`;
    return;
  }
  el.innerHTML = items.map((item) => createBaubleHtml(item.name, item.idx)).join("");
}

function setupBaubleInteractions() {
  ["arenaPossible", "arenaSuspect", "arenaExcluded"].forEach((id) => {
    document.getElementById(id).addEventListener("pointerdown", handleBaublePointerDown);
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

  document.getElementById("finalGuessSelect").addEventListener("change", (e) => {
    if (!currentUser) return;
    currentUser.topGuess = e.target.value;
    if (currentUser.topGuess) { playSound("suspect"); triggerConfettiBurst(); }
    else playSound("pop");
    renderBaubleArenas();
    saveCurrentUserProgress();
  });
}

function handleBaublePointerDown(e) {
  const quickBtn = e.target.closest("[data-quick-status]");
  if (quickBtn) {
    e.stopPropagation();
    animateAndChangePersonStatus(
      quickBtn.getAttribute("data-person"),
      quickBtn.getAttribute("data-quick-status"),
      quickBtn.closest(".snowman-detective-card, .julekugle-item")
    );
    return;
  }

  const bauble = e.target.closest(".snowman-detective-card, .julekugle-item");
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
    const dx = moveEvent.clientX - startX;
    const dy = moveEvent.clientY - startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      if (!hasMoved) playSound("pop");
      hasMoved = true;
    }
    bauble.style.transform = `translate(${initialDx + dx}px, ${initialDy + dy}px) scale(1.08)`;
    hoveredDropTarget = null;
    for (const target of dropTargets) {
      const rect = target.getBoundingClientRect();
      const inside = moveEvent.clientX >= rect.left && moveEvent.clientX <= rect.right && moveEvent.clientY >= rect.top && moveEvent.clientY <= rect.bottom;
      target.classList.toggle("drag-active-target", inside);
      if (inside) hoveredDropTarget = target;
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
        animateAndChangePersonStatus(person, newStatus, bauble);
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

function animateAndChangePersonStatus(person, newStatus, baubleEl = null) {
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

  const autoSlideKey = AUTO_SLIDE_ONCE_KEY_PREFIX + currentUser.name;
  const hasAutoSlidBefore = localStorage.getItem(autoSlideKey) === "true";

  setTimeout(() => {
    renderBaubleArenas();
    if (!hasAutoSlidBefore && targetSlide !== currentDetectiveSlide) {
      localStorage.setItem(autoSlideKey, "true");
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

  document.getElementById("modalPersonName").textContent = `🎅 ${prof.displayName}`;
  document.getElementById("modalPersonNickname").textContent = prof.nickname ? `"${prof.nickname}"` : "";
  document.getElementById("modalNoteTextarea").value = getClassmateNote(person);

  const currentStatus = getClassmateStatus(person);
  document.querySelectorAll(".modal-status-btn").forEach((btn) => {
    const active = btn.getAttribute("data-set-status") === currentStatus;
    btn.style.background = active ? "var(--crimson)" : "";
    btn.style.borderColor = active ? "var(--gold)" : "";
  });

  const finalGuessBtn = document.getElementById("modalSetFinalGuessBtn");
  finalGuessBtn.textContent =
    currentUser.topGuess === person
      ? "🎯 Valgt som dit Hovedgæt! (Klik for at fjerne)"
      : "🎯 Vælg som mit officielle Hovedgæt til afsløringen";

  document.getElementById("baubleModal").classList.remove("hidden");
}

function closeBaubleModal() {
  document.getElementById("baubleModal").classList.add("hidden");
  activeModalPerson = null;
}

function handleSaveBaubleModal() {
  if (!currentUser || !activeModalPerson) return;
  playSound("pop");
  currentUser.notes[activeModalPerson] = document.getElementById("modalNoteTextarea").value.trim();
  saveCurrentUserProgress();
  renderBaubleArenas();
  renderMySavedNotesList();
  closeBaubleModal();
}

// ============================================================================
// PROFILE PAGE
// ============================================================================
function formatDanishTimestamp(isoStr) {
  if (!isoStr) return "";
  try {
    return new Date(isoStr).toLocaleString("da-DK", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch (_) { return isoStr; }
}

function populateProfileForm() {
  if (!currentUser) return;
  const prof = getPersonProfile(currentUser.name);
  const isEmil = isEmilPerson(currentUser.name);

  document.getElementById("profileOriginalName").textContent = currentUser.name;
  document.getElementById("profileLockedFirstName").textContent = prof.firstName;
  document.getElementById("profileLastNameInput").value = isEmil ? "kabom!" : prof.lastName;
  document.getElementById("profileNicknameInput").value = prof.nickname;
  document.getElementById("profileLikesInput").value = prof.likesText;
  document.getElementById("profileWishInput").value = prof.wishNote;
  document.getElementById("profileChristmasWishInput").value = prof.christmasWish;

  document.getElementById("profileEmilNotice").classList.toggle("hidden", !isEmil);
  document.getElementById("profileStandardNameRow").classList.toggle("hidden", isEmil);

  const regEl = document.getElementById("profileRegisteredAtText");
  regEl.textContent = prof.registeredAt ? `✅ Oprettet: ${formatDanishTimestamp(prof.registeredAt)}` : "";

  selectedProfileColorIdx = prof.colorIdx;
  updateProfileSwatchesUI();
  renderProfileBaublePreview();
}

function updateProfileSwatchesUI() {
  document.querySelectorAll("#profileColorSwatches .color-swatch-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.getAttribute("data-color-idx")) === selectedProfileColorIdx);
  });
}

function renderProfileBaublePreview() {
  if (!currentUser) return;
  const lastName = document.getElementById("profileLastNameInput").value.trim();
  const disp = buildLockedDisplayName(currentUser.name, lastName);
  const nick = document.getElementById("profileNicknameInput").value.trim();

  const sm = getMySnowman();
  document.getElementById("profileBaublePreview").innerHTML = `
    <div class="snowman-detective-card" style="cursor: default; width: 175px;">
      <div class="snowman-ball-pill">⛄ ${getActiveSnowballsCount(sm)} Kugler • ❄️ ${sm.points} pt</div>
      ${renderSnowmanSvg(sm, 118)}
      <div class="bauble-person-name">${escapeHtml(disp)}</div>
      ${nick ? `<div class="bauble-nickname-tag">"${escapeHtml(nick)}"</div>` : ""}
    </div>
  `;
}

async function handleSaveProfileForm(e) {
  e.preventDefault();
  if (!currentUser) return;
  const isEmil = isEmilPerson(currentUser.name);

  await savePublicPersonProfile(currentUser.name, {
    lastName: isEmil ? "kabom!" : document.getElementById("profileLastNameInput").value.trim(),
    nickname: document.getElementById("profileNicknameInput").value.trim(),
    colorIdx: selectedProfileColorIdx,
    likesText: document.getElementById("profileLikesInput").value.trim(),
    wishNote: document.getElementById("profileWishInput").value.trim(),
    christmasWish: document.getElementById("profileChristmasWishInput").value.trim()
  });

  playSound("suspect");
  triggerConfettiBurst();
  refreshHeaderAndHomeUI();
  renderBaubleArenas();
  populateProfileForm();
  renderStudentDropdown();

  const alertEl = document.getElementById("profileSaveAlert");
  alertEl.textContent = "✨ Din nisseprofil er gemt!";
  alertEl.classList.remove("hidden");
  setTimeout(() => alertEl.classList.add("hidden"), 4000);
}

function renderMySavedNotesList() {
  const container = document.getElementById("mySavedNotesList");
  if (!container || !currentUser) return;

  const entries = Object.entries(currentUser.notes || {}).filter(([, n]) => n && n.trim());
  const guessHtml = currentUser.topGuess
    ? `<div class="hairline-row"><span style="color:var(--gold-light); font-weight:800;">🎯 Dit Hovedgæt til afsløringen:</span><strong>${escapeHtml(getDisplayName(currentUser.topGuess))}</strong></div>`
    : "";

  if (!entries.length) {
    container.innerHTML = guessHtml + `<div style="padding: 12px 0; color: var(--text-muted); font-size: 0.86rem;">Ingen detektiv-noter skrevet endnu.</div>`;
    return;
  }

  container.innerHTML =
    guessHtml +
    entries
      .map(([p, n]) => `<div class="hairline-row"><div><strong style="color:var(--gold-light);">${escapeHtml(getDisplayName(p))}</strong><div style="font-size:0.9rem;">"${escapeHtml(n)}"</div></div></div>`)
      .join("");
}

// ============================================================================
// 🔐 DEDIKERET NISSECHEF KONTROLCENTER (4-cifret Admin-Kode -> Fuldt Overblik!)
// ============================================================================
async function refreshFullAdminControlCenter() {
  await Promise.all([loadClassRosterAndProfiles(), loadCalendarDays()]);
  initAdminCalendarDaySelector();
  renderAdminCalendarPublishedList();
  if (!document.getElementById("sheetPasteInput").value.trim()) loadDemoRowsIntoAdmin();
  await Promise.all([
    renderAdminRegistrationsDashboard(),
    renderAdminRevealShowDashboard(),
    renderAdminGamesOverview()
  ]);

  // Update Top KPI Bento Cards
  const allNotes = await fetchAllRevealNotesForAdmin();
  const registered = classRoster.filter((n) => getPersonProfile(n).onboardingCompleted).length;
  const publishedCal = Object.keys(calendarDays).length;

  const kRoster = document.getElementById("adminKpiRoster");
  const kReg = document.getElementById("adminKpiRegistered");
  const kNotes = document.getElementById("adminKpiNotes");
  const kCal = document.getElementById("adminKpiCalendar");
  if (kRoster) kRoster.textContent = String(classRoster.length);
  if (kReg) kReg.textContent = `${registered} / ${classRoster.length}`;
  if (kNotes) kNotes.textContent = String(allNotes.length);
  if (kCal) kCal.textContent = `${publishedCal} / 24`;
}

async function handleAdminUnlock(e) {
  e.preventDefault();
  const code = document.getElementById("adminCodeInput").value.trim();
  const alertEl = document.getElementById("adminAuthAlert");

  if (await isValidAdminCode(code)) {
    playSound("unlock");
    alertEl.classList.add("hidden");
    sessionStorage.setItem(SESSION_ADMIN_KEY, "true");
    document.getElementById("adminLockBox").classList.add("hidden");
    document.getElementById("adminContentBox").classList.remove("hidden");
    await refreshFullAdminControlCenter();
  } else {
    playSound("miss");
    alertEl.textContent = "Forkert admin-kode!";
    alertEl.classList.remove("hidden");
  }
}

async function adminAwardBonusPointsToStudent(originalName, bonusPts = 50) {
  const existing = classProfiles[originalName] || {};
  const sm = normalizeSnowmanProfile(existing.snowman);
  sm.points += bonusPts;
  const merged = { ...existing, snowman: sm, updatedAt: new Date().toISOString() };
  classProfiles[originalName] = merged;

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [originalName]: merged } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }
}

async function renderAdminRegistrationsDashboard() {
  const container = document.getElementById("adminRegistrationsContainer");
  const countBadge = document.getElementById("adminRegCountBadge");
  if (!container) return;

  await loadClassRosterAndProfiles();

  let registeredCount = 0;
  container.innerHTML = classRoster
    .map((originalName) => {
      const prof = getPersonProfile(originalName);
      if (prof.onboardingCompleted) registeredCount++;

      const sm = prof.snowman;
      const figLabel =
        sm.avatarType === "god"
          ? "⚡👑 GUD"
          : sm.avatarType === "angel"
          ? "👼 Engel"
          : sm.avatarType === "bauble"
          ? "🎄 Julekugle"
          : `⛄ ${getActiveSnowballsCount(sm)} Kugler`;

      const statusHtml = prof.onboardingCompleted
        ? `<span style="color: var(--emerald-light); font-size: 0.78rem; font-weight: 800;">✅ Oprettet ${escapeHtml(formatDanishTimestamp(prof.registeredAt))}</span>`
        : `<span style="color: var(--text-dim); font-size: 0.78rem;">⏳ Ikke oprettet endnu</span>`;

      return `
        <div class="hairline-row">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="flex-shrink: 0;">${renderSnowmanSvg(sm, 44, { initials: getBaubleInitials(prof.displayName) })}</div>
            <div>
              <strong>${escapeHtml(prof.displayName)}</strong>
              ${prof.displayName !== originalName ? `<span style="font-size:0.76rem; color:var(--text-muted);"> (${escapeHtml(originalName)})</span>` : ""}
              ${prof.nickname ? `<span style="font-size:0.76rem; color:var(--gold);"> • "${escapeHtml(prof.nickname)}"</span>` : ""}
              <div style="font-size:0.75rem; color: var(--ice-light); margin-top: 1px;">${figLabel} • ❄️ ${sm.points} pt</div>
              <div style="margin-top:2px;">${statusHtml}</div>
            </div>
          </div>
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            <button
              type="button"
              class="btn btn-outline btn-sm"
              data-admin-gift-pts="${escapeHtml(originalName)}"
              style="border-color: rgba(56,189,248,0.45); color: #bae6fd;"
              title="Giv +50 Sne-Point i bonus"
            >
              🎁 +50 pt
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              data-kick-reset="${escapeHtml(originalName)}"
              style="border-color: rgba(244,63,94,0.45); color: #fda4af;"
              title="Smid brugeren af og nulstil deres oprettelses-status"
            >
              🔄 Smid af
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  if (countBadge) countBadge.textContent = `${registeredCount} / ${classRoster.length} oprettet`;
  const kReg = document.getElementById("adminKpiRegistered");
  if (kReg) kReg.textContent = `${registeredCount} / ${classRoster.length}`;
}

async function renderAdminGamesOverview() {
  const container = document.getElementById("adminGamesOverviewContainer");
  if (!container) return;

  const sorted = [...classRoster]
    .map((name) => ({ name, prof: getPersonProfile(name) }))
    .sort((a, b) => (b.prof.snowman.points || 0) - (a.prof.snowman.points || 0));

  if (!sorted.length) {
    container.innerHTML = `<div style="color:var(--text-muted); font-size:0.86rem;">Ingen elever indlæst endnu.</div>`;
    return;
  }

  container.innerHTML = sorted
    .map((row, idx) => {
      const sm = row.prof.snowman;
      const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
      return `
        <div class="hairline-row">
          <div style="display: flex; align-items: center; gap: 12px;">
            <strong style="min-width: 28px; color: var(--gold-light);">${medal}</strong>
            ${renderSnowmanSvg(sm, 40, { initials: getBaubleInitials(row.prof.displayName) })}
            <div>
              <strong>${escapeHtml(row.prof.displayName)}</strong>
              <div style="font-size: 0.76rem; color: var(--text-muted);">
                ${sm.unlockedItems.length} stykker tøj • Quiz-streak: 🔥 ${sm.quizStreak || 0} dage
              </div>
            </div>
          </div>
          <span class="points-pill-badge">❄️ ${sm.points} pt</span>
        </div>
      `;
    })
    .join("");
}

async function renderAdminRevealShowDashboard() {
  const container = document.getElementById("adminRevealNotesContainer");
  if (!container) return;
  const all = await fetchAllRevealNotesForAdmin();

  if (!all.length) {
    container.innerHTML = `<div style="padding: 14px 0; color: var(--text-muted); font-size: 0.86rem;">Ingen elever har gemt noter eller gæt endnu.</div>`;
    return;
  }

  container.innerHTML = all
    .sort((a, b) => (a.studentName || "").localeCompare(b.studentName || "", "da"))
    .map((entry) => {
      const notesEntries = Object.entries(entry.notes || {});
      return `
        <div class="hairline-row" style="flex-direction: column; align-items: stretch;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <strong style="font-size:1rem;">🎅 ${escapeHtml(getDisplayName(entry.studentName))}</strong>
            <span style="color:var(--gold-light); font-weight:800; font-size:0.84rem;">
              🎯 Gætter på: ${entry.topGuess ? escapeHtml(getDisplayName(entry.topGuess)) : "Ingen endnu"}
            </span>
          </div>
          ${
            notesEntries.length
              ? `<div style="font-size:0.84rem; color:var(--text-muted); margin-top:6px;">
                   ${notesEntries.map(([p, n]) => `<div>• Om <strong>${escapeHtml(getDisplayName(p))}</strong>: <em>"${escapeHtml(n)}"</em></div>`).join("")}
                 </div>`
              : ""
          }
        </div>
      `;
    })
    .join("");
}

function parseGoogleSheetsText(rawText) {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows = [];
  for (let i = 0; i < lines.length; i++) {
    let parts = (lines[i].includes("\t") ? lines[i].split("\t") : lines[i].includes(";") ? lines[i].split(";") : lines[i].split(",")).map((p) => p.trim());
    if (i === 0 && ["navn", "elev"].includes((parts[0] || "").toLowerCase())) continue;
    if (parts.length === 2) rows.push({ name: parts[0], pin: "", targetName: parts[1] });
    else if (parts.length >= 3) {
      if (/^\d{4}$/.test(parts[1])) rows.push({ name: parts[0], pin: parts[1], targetName: parts[2] });
      else if (/^\d{4}$/.test(parts[2])) rows.push({ name: parts[0], targetName: parts[1], pin: parts[2] });
      else rows.push({ name: parts[0], pin: parts[1], targetName: parts[2] });
    }
  }
  return rows;
}

function generateRandom4DigitPin(usedPins) {
  const blocked = new Set(["0000", "1111", "2222", "3333", "4444", "5555", "6666", "7777", "8888", "9999", "1234", "4321"]);
  for (let i = 0; i < 500; i++) {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    if (!blocked.has(pin) && !usedPins.has(pin)) { usedPins.add(pin); return pin; }
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

function handleSheetTextChanged() {
  adminParsedRows = parseGoogleSheetsText(document.getElementById("sheetPasteInput").value);
  renderAdminPreviewAndValidate();
}

function handleGeneratePins() {
  playSound("pop");
  if (!adminParsedRows.length) handleSheetTextChanged();
  if (!adminParsedRows.length) return;
  const usedPins = new Set(adminParsedRows.map((r) => r.pin).filter((p) => /^\d{4}$/.test(p)));
  const allHave = adminParsedRows.every((r) => /^\d{4}$/.test(r.pin));
  if (allHave) usedPins.clear();
  adminParsedRows = adminParsedRows.map((row) => ({ ...row, pin: !allHave && /^\d{4}$/.test(row.pin) ? row.pin : generateRandom4DigitPin(usedPins) }));
  document.getElementById("sheetPasteInput").value = adminParsedRows.map((r) => `${r.name}\t${r.pin}\t${r.targetName}`).join("\n");
  renderAdminPreviewAndValidate();
}

async function handleCopyTsvBack() {
  if (!adminParsedRows.length) return;
  const fullTsv = ["Navn\tPIN-kode\tEr nisseven for", ...adminParsedRows.map((r) => `${r.name}\t${r.pin}\t${r.targetName}`)].join("\n");
  try { await navigator.clipboard.writeText(fullTsv); showAdminAlert("📋 Kopieret til Google Sheets!", "success"); } catch (_) {}
}

function loadDemoRowsIntoAdmin() {
  adminParsedRows = DEMO_ROWS.map((r) => ({ ...r }));
  document.getElementById("sheetPasteInput").value = adminParsedRows.map((r) => `${r.name}\t${r.pin}\t${r.targetName}`).join("\n");
  renderAdminPreviewAndValidate();
}

function renderAdminPreviewAndValidate() {
  const container = document.getElementById("previewContainer");
  const tbody = document.getElementById("previewTableBody");
  const countEl = document.getElementById("previewCount");
  const publishBtn = document.getElementById("publishRosterBtn");

  if (!adminParsedRows.length) { container.classList.add("hidden"); showAdminAlert("", "hidden"); return; }
  container.classList.remove("hidden");
  countEl.textContent = adminParsedRows.length;

  const namesSet = new Set(adminParsedRows.map((r) => r.name.trim().toLowerCase()));
  tbody.innerHTML = adminParsedRows
    .map((r) => {
      const pinOk = /^\d{4}$/.test(r.pin);
      const isSelf = r.name.trim().toLowerCase() === r.targetName.trim().toLowerCase();
      const targetOk = namesSet.has(r.targetName.trim().toLowerCase());
      const st = !pinOk ? "Mangler PIN" : isSelf ? "Nisse for sig selv!" : !targetOk ? "Ukendt navn" : "🔒 Klar";
      return `<tr><td><strong>${escapeHtml(r.name)}</strong></td><td><code>${pinOk ? escapeHtml(r.pin) : "----"}</code></td><td>${escapeHtml(r.targetName)}</td><td>${st}</td></tr>`;
    })
    .join("");

  publishBtn.disabled = !adminParsedRows.every((r) => /^\d{4}$/.test(r.pin) && r.name && r.targetName);
}

function showAdminAlert(message, type) {
  const el = document.getElementById("adminValidationAlert");
  if (!message || type === "hidden") { el.classList.add("hidden"); return; }
  el.className = `alert alert-${type}`;
  el.textContent = message;
  el.classList.remove("hidden");
}

async function handlePublishRoster() {
  if (!adminParsedRows.length) return;
  const btn = document.getElementById("publishRosterBtn");
  btn.disabled = true;
  btn.textContent = "🔐 Krypterer og gemmer...";
  try {
    await saveRosterAndUsersToStorage(adminParsedRows);
    await loadClassRosterAndProfiles();
    playSound("win");
    triggerConfettiBurst();
    showAdminAlert(`🎉 ${adminParsedRows.length} elever gemt i databasen!`, "success");
  } catch (err) {
    showAdminAlert("Fejl ved upload: " + err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "🚀 Gem & Upload nissefordelingen til Firebase";
  }
}

function escapeHtml(str) {
  return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

// ============================================================================
// BOOT & EVENT LISTENERS
// ============================================================================
function updateSoundButtonLabel() {
  const lbl = document.getElementById("drawerSoundLabel");
  if (lbl) lbl.textContent = isSoundMuted() ? "🔇 Lydeffekter: Fra" : "🔊 Lydeffekter: Til";
}

function setupChristmasMusicControls() {
  const headerBtn = document.getElementById("headerMusicBtn");
  const headerIcon = document.getElementById("headerMusicIcon");
  const headerText = document.getElementById("headerMusicText");
  const drawerPlayBtn = document.getElementById("drawerMusicPlayBtn");
  const stationSelect = document.getElementById("drawerMusicStationSelect");
  const volSlider = document.getElementById("drawerMusicVolumeSlider");
  const statusEl = document.getElementById("drawerMusicStatusText");

  if (stationSelect) {
    stationSelect.innerHTML = MUSIC_STATIONS.map(
      (st) => `<option value="${escapeHtml(st.id)}">${escapeHtml(st.name)}</option>`
    ).join("");
    stationSelect.value = getCurrentMusicStation().id;
    stationSelect.addEventListener("change", () => {
      playSound("pop");
      setChristmasMusicStation(stationSelect.value);
    });
  }

  if (volSlider) {
    volSlider.value = String(Math.round(getChristmasMusicVolume() * 100));
    volSlider.addEventListener("input", () => {
      setChristmasMusicVolume(Number(volSlider.value) / 100);
    });
  }

  if (headerBtn) {
    headerBtn.addEventListener("click", () => {
      toggleChristmasMusic();
    });
  }

  if (drawerPlayBtn) {
    drawerPlayBtn.addEventListener("click", () => {
      toggleChristmasMusic();
    });
  }

  document.getElementById("drawerMusicNextBtn")?.addEventListener("click", () => {
    playSound("pop");
    nextChristmasTrack();
  });

  onMusicStateChange(({ playing, station, statusText }) => {
    if (headerBtn) headerBtn.classList.toggle("playing", playing);
    if (headerIcon) headerIcon.textContent = playing ? "🎶" : "🎵";
    if (headerText) headerText.textContent = playing ? "Spiller" : "Julemusik";
    if (drawerPlayBtn) {
      drawerPlayBtn.textContent = playing ? "⏸ Pause" : "▶ Afspil";
    }
    if (stationSelect && station) {
      stationSelect.value = station.id;
    }
    if (statusEl) {
      statusEl.textContent = statusText;
    }
  });
}

function attachEventListeners() {
  updateSoundButtonLabel();
  setupChristmasMusicControls();

  document.getElementById("loginForm").addEventListener("submit", handleLogin);
  document.getElementById("logoutBtn").addEventListener("click", handleLogout);
  document.getElementById("toggleRevealBtn").addEventListener("click", toggleRevealTarget);

  // Burger Drawer
  document.getElementById("openBurgerBtn").addEventListener("click", openBurgerDrawer);
  document.getElementById("closeBurgerBtn").addEventListener("click", closeBurgerDrawer);
  document.getElementById("burgerBackdrop").addEventListener("click", closeBurgerDrawer);
  document.querySelectorAll("[data-drawer-nav]").forEach((btn) => {
    btn.addEventListener("click", () => { playSound("slide"); navigateToPage(btn.getAttribute("data-drawer-nav")); });
  });

  document.getElementById("drawerGoSnowmanBtn")?.addEventListener("click", () => {
    playSound("slide"); navigateToPage("profile"); switchProfileTab("avatar");
  });
  document.getElementById("drawerGoQuizBtn")?.addEventListener("click", () => {
    playSound("slide"); navigateToPage("profile"); switchProfileTab("quiz");
  });
  document.getElementById("drawerGoWishesBtn")?.addEventListener("click", () => {
    playSound("slide"); navigateToPage("profile"); switchProfileTab("info");
  });
  document.getElementById("drawerMyNotesBtn").addEventListener("click", () => {
    playSound("slide"); navigateToPage("profile"); switchProfileTab("notes");
  });
  document.getElementById("drawerSoundToggleBtn").addEventListener("click", () => { toggleSoundMute(); updateSoundButtonLabel(); });
  document.getElementById("drawerAdminBtn").addEventListener("click", () => {
    playSound("slide"); enterAdminControlCenter(sessionStorage.getItem(SESSION_ADMIN_KEY) === "true");
  });

  document.getElementById("loginOpenAdminBtn").addEventListener("click", () => {
    playSound("pop");
    enterAdminControlCenter(sessionStorage.getItem(SESSION_ADMIN_KEY) === "true");
  });

  // Profile 4-Tab Bar
  document.querySelectorAll("[data-profile-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("slide");
      switchProfileTab(btn.getAttribute("data-profile-tab"));
    });
  });

  // Top Header & Mobile Bottom Navigation
  document.getElementById("brandHomeBtn").addEventListener("click", () => { playSound("slide"); if (currentUser) navigateToPage("home"); });
  document.getElementById("headerProfileChip").addEventListener("click", () => { playSound("slide"); if (currentUser) navigateToPage("profile"); });
  document.querySelectorAll(".header-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => { playSound("slide"); navigateToPage(btn.getAttribute("data-page")); });
  });
  document.querySelectorAll(".mobile-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => { playSound("slide"); navigateToPage(btn.getAttribute("data-page")); });
  });
  document.querySelectorAll("[data-nav-to]").forEach((btn) => {
    btn.addEventListener("click", () => { playSound("slide"); navigateToPage(btn.getAttribute("data-nav-to")); });
  });

  // Interactive Julekalender Clicks & Storybook Reader Modal
  document.getElementById("julehusScene").addEventListener("click", handleAdventCalendarClick);
  setupJulehusInteractiveProps();
  document.getElementById("closeCalendarReaderBtn").addEventListener("click", closeCalendarReaderModal);
  document.getElementById("readerDoneBtn").addEventListener("click", closeCalendarReaderModal);

  // Detective Tabs & Search
  document.querySelectorAll(".detective-subtab").forEach((tab) => {
    tab.addEventListener("click", () => { playSound("slide"); navigateToDetectiveSlide(Number(tab.getAttribute("data-detective-slide"))); });
  });
  document.getElementById("searchClassmateInput").addEventListener("input", (e) => { searchQuery = e.target.value; renderBaubleArenas(); });

  // Bauble Modal
  document.getElementById("closeBaubleModalBtn").addEventListener("click", closeBaubleModal);
  document.getElementById("saveBaubleModalBtn").addEventListener("click", handleSaveBaubleModal);
  document.getElementById("modalSetFinalGuessBtn").addEventListener("click", () => {
    if (!currentUser || !activeModalPerson) return;
    currentUser.topGuess = currentUser.topGuess === activeModalPerson ? "" : activeModalPerson;
    if (currentUser.topGuess) { playSound("suspect"); triggerConfettiBurst(); } else playSound("pop");
    populateFinalGuessDropdown(); saveCurrentUserProgress(); renderBaubleArenas(); openBaubleModal(activeModalPerson);
  });
  document.querySelectorAll(".modal-status-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!activeModalPerson) return;
      const person = activeModalPerson;
      currentUser.notes[person] = document.getElementById("modalNoteTextarea").value.trim();
      closeBaubleModal();
      animateAndChangePersonStatus(person, btn.getAttribute("data-set-status"), null);
    });
  });
  document.getElementById("modalChallengePersonBtn").addEventListener("click", () => {
    if (!activeModalPerson) return;
    const person = activeModalPerson;
    currentUser.notes[person] = document.getElementById("modalNoteTextarea").value.trim();
    saveCurrentUserProgress(); closeBaubleModal(); navigateToPage("arcade"); openChallengeForPerson(person);
  });

  // Profile Form & Wizard
  document.getElementById("profileQuickEditAvatarBtn")?.addEventListener("click", () => {
    playSound("slide");
    switchProfileTab("avatar");
  });
  document.getElementById("wizAvatarTypeBar")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wiz-avatar-type]");
    if (!btn || !currentUser) return;
    const picked = btn.getAttribute("data-wiz-avatar-type");
    if (picked === "god" && !isWilliamPerson(currentUser.name)) return;
    wizardAvatarType = picked;
    playSound(picked === "god" ? "unlock" : "equip");
    renderWizardAvatarTypeBar();
  });
  document.getElementById("profileForm").addEventListener("submit", handleSaveProfileForm);
  document.getElementById("profileLastNameInput").addEventListener("input", renderProfileBaublePreview);
  document.getElementById("profileNicknameInput").addEventListener("input", renderProfileBaublePreview);
  document.getElementById("reopenOnboardingWizardBtn").addEventListener("click", () => { playSound("pop"); openOnboardingWizard(); });
  document.querySelectorAll("#profileColorSwatches .color-swatch-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      playSound("equip");
      selectedProfileColorIdx = Number(btn.getAttribute("data-color-idx"));
      updateProfileSwatchesUI();
      if (currentUser) {
        const sm = { ...getMySnowman(), colorIdx: selectedProfileColorIdx };
        await saveMySnowman(sm);
      }
      renderProfileBaublePreview();
    });
  });

  document.getElementById("wizNextFrom0Btn").addEventListener("click", () => { playSound("slide"); setWizardStep(1); });
  document.getElementById("wizBackFrom1Btn").addEventListener("click", () => { playSound("slide"); setWizardStep(0); });
  document.getElementById("wizNextFrom1Btn").addEventListener("click", () => { playSound("slide"); setWizardStep(2); });
  document.getElementById("wizBackFrom2Btn").addEventListener("click", () => { playSound("slide"); setWizardStep(1); });
  document.getElementById("wizNextFrom2Btn").addEventListener("click", () => { playSound("slide"); setWizardStep(3); });
  document.getElementById("wizBackFrom3Btn").addEventListener("click", () => { playSound("slide"); setWizardStep(2); });
  document.getElementById("wizFinishBtn").addEventListener("click", handleFinishOnboardingWizard);
  document.querySelectorAll("#wizColorSwatches .color-swatch-btn").forEach((btn) => {
    btn.addEventListener("click", () => { playSound("pop"); wizardColorIdx = Number(btn.getAttribute("data-wiz-color")); updateWizardColorSwatchesUI(); });
  });
  document.querySelectorAll("#wizLikeChips .like-chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("pop");
      const tag = btn.getAttribute("data-like-tag");
      if (wizardSelectedLikeTags.has(tag)) wizardSelectedLikeTags.delete(tag); else wizardSelectedLikeTags.add(tag);
      updateWizardLikeChipsUI();
    });
  });

  // Admin Control Center Tabs & Actions
  document.getElementById("adminAuthForm").addEventListener("submit", handleAdminUnlock);
  document.getElementById("adminExitCenterBtn")?.addEventListener("click", exitAdminControlCenter);
  document.getElementById("adminRefreshAllBtn")?.addEventListener("click", () => { playSound("pop"); refreshFullAdminControlCenter(); });

  const switchAdminTab = (id) => {
    playSound("slide");
    const list = [
      { btn: "adminTabRegistrationsBtn", panel: "adminRegistrationsPanel", id: "reg" },
      { btn: "adminTabCalendarBtn", panel: "adminCalendarPanel", id: "cal" },
      { btn: "adminTabRevealBtn", panel: "adminRevealPanel", id: "reveal" },
      { btn: "adminTabSheetsBtn", panel: "adminSheetsPanel", id: "sheets" },
      { btn: "adminTabGamesBtn", panel: "adminGamesPanel", id: "games" }
    ];
    list.forEach((t) => {
      document.getElementById(t.btn)?.classList.toggle("active", t.id === id);
      document.getElementById(t.panel)?.classList.toggle("hidden", t.id !== id);
    });
    if (id === "reg") renderAdminRegistrationsDashboard();
    if (id === "cal") { loadSelectedDayIntoAdminCalendarEditor(); renderAdminCalendarPublishedList(); }
    if (id === "reveal") renderAdminRevealShowDashboard();
    if (id === "games") renderAdminGamesOverview();
  };

  document.getElementById("adminTabRegistrationsBtn").addEventListener("click", () => switchAdminTab("reg"));
  document.getElementById("adminTabCalendarBtn").addEventListener("click", () => switchAdminTab("cal"));
  document.getElementById("adminTabRevealBtn").addEventListener("click", () => switchAdminTab("reveal"));
  document.getElementById("adminTabSheetsBtn").addEventListener("click", () => switchAdminTab("sheets"));
  document.getElementById("adminTabGamesBtn")?.addEventListener("click", () => switchAdminTab("games"));

  document.getElementById("refreshRegistrationsBtn").addEventListener("click", () => { playSound("pop"); renderAdminRegistrationsDashboard(); });
  document.getElementById("refreshRevealNotesBtn").addEventListener("click", () => { playSound("pop"); renderAdminRevealShowDashboard(); });
  document.getElementById("refreshAdminGamesBtn")?.addEventListener("click", () => { playSound("pop"); renderAdminGamesOverview(); });

  // Kick/Reset single student OR gift +50 Snow Points!
  document.getElementById("adminRegistrationsContainer").addEventListener("click", async (e) => {
    const giftBtn = e.target.closest("[data-admin-gift-pts]");
    if (giftBtn) {
      const person = giftBtn.getAttribute("data-admin-gift-pts");
      playSound("unlock");
      await adminAwardBonusPointsToStudent(person, 50);
      await renderAdminRegistrationsDashboard();
      await renderAdminGamesOverview();
      return;
    }

    const btn = e.target.closest("[data-kick-reset]");
    if (!btn) return;
    const person = btn.getAttribute("data-kick-reset");
    if (!confirm(`Vil du smide ${person} af og nulstille personens oprettelses-status, så de skal gennemføre førstegangs-oprettelsen igen?`)) return;
    playSound("freeze");
    await resetStudentRegistrationAndKick(person);
    await renderAdminRegistrationsDashboard();
    renderStudentDropdown();
  });

  // Reset ALL test registrations
  document.getElementById("resetAllTestUsersBtn").addEventListener("click", async () => {
    if (!confirm("Vil du nulstille ALLE elevers oprettelses-status og smide alle test-sessioner af?")) return;
    playSound("freeze");
    await resetAllTestRegistrations();
    await renderAdminRegistrationsDashboard();
    renderStudentDropdown();
  });

  // Admin Calendar Editor events
  document.getElementById("adminCalDaySelect").addEventListener("change", loadSelectedDayIntoAdminCalendarEditor);
  document.getElementById("adminCalendarForm").addEventListener("submit", handleAdminCalendarSubmit);
  document.getElementById("adminCalendarPublishedList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-edit-cal-day]");
    if (!btn) return;
    playSound("pop");
    document.getElementById("adminCalDaySelect").value = btn.getAttribute("data-edit-cal-day");
    loadSelectedDayIntoAdminCalendarEditor();
    document.getElementById("adminCalTitleInput").focus();
  });

  // Admin Sheets events
  document.getElementById("sheetPasteInput").addEventListener("input", handleSheetTextChanged);
  document.getElementById("generatePinsBtn").addEventListener("click", handleGeneratePins);
  document.getElementById("copyTsvBackBtn").addEventListener("click", handleCopyTsvBack);
  document.getElementById("loadDemoSheetBtn").addEventListener("click", loadDemoRowsIntoAdmin);
  document.getElementById("publishRosterBtn").addEventListener("click", handlePublishRoster);
}

initSnowAndParticles();
attachEventListeners();
initJulehusWeatherEngine();
setupSnowmanStudioInteractions();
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
  navigateToPage: (p) => navigateToPage(p),
  onGameReward: async (gameId, score, isStrategoWin = false) => {
    const earned = isStrategoWin
      ? 95
      : gameId === "sleigh3d"
      ? Math.max(20, Math.min(140, Math.round(score * 3.2)))
      : Math.max(20, Math.min(140, Math.round(score * 2.5)));
    const goodScore = isStrategoWin || score >= 18;
    return await awardSnowPointsAndDrop({
      pointsEarned: earned,
      guaranteeDrop: isStrategoWin,
      dropChance: goodScore ? 0.65 : 0.3
    });
  }
});
initDatabase();
