import * as fbConfigModule from "./firebase-config.js?v=7";
import { initArcadeSystem, refreshArcadeData, openChallengeForPerson } from "./minigames.js?v=10";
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
  onMusicStateChange
} from "./sound.js?v=9";
import {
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
} from "./snowman.js?v=10";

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

  if (!name) { showLoginError("Vælg venligst dit navn."); return; }
  if (!/^\d{4}$/.test(pin)) { showLoginError("Din PIN-kode skal være 4 cifre."); return; }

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
  sessionStorage.removeItem(SESSION_USER_KEY);
  hideTargetName();
  document.getElementById("appNavbar").classList.add("hidden");
  document.getElementById("mobileBottomNav")?.classList.add("hidden");
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("onboardingModal").classList.add("hidden");
  document.getElementById("loginView").classList.remove("hidden");
}

// ============================================================================
// MAIN NAVIGATION & FIRST-TIME ONBOARDING CHECK
// ============================================================================
function enterAuthenticatedApp() {
  document.getElementById("loginView").classList.add("hidden");
  document.getElementById("appNavbar").classList.remove("hidden");
  document.getElementById("mobileBottomNav")?.classList.remove("hidden");
  document.getElementById("appShell").classList.remove("hidden");

  hideTargetName();
  renderHomeCalendarIntro();
  renderAdventCalendarGrid();
  renderSupermarketDeals();
  refreshHeaderAndHomeUI();
  renderHomeSnowmanWidget();
  renderSnowmanStudio();
  renderBaubleArenas();
  populateProfileForm();
  navigateToPage("home");
  refreshArcadeData();
  restoreSavedLocationIfAvailable();

  const myProf = getPersonProfile(currentUser.name);
  if (!myProf.onboardingCompleted) {
    openOnboardingWizard();
  }
}

export function navigateToPage(pageId) {
  currentMainPage = pageId;
  closeBurgerDrawer();

  const pages = {
    home: document.getElementById("pageHome"),
    calendar: document.getElementById("pageCalendar"),
    snowman: document.getElementById("pageSnowman"),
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

  document.querySelectorAll(".mobile-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-page") === pageId);
  });

  const profileChip = document.getElementById("headerProfileChip");
  if (profileChip) profileChip.classList.toggle("active", pageId === "profile");

  if (pageId === "home") {
    refreshHeaderAndHomeUI();
    renderHomeSnowmanWidget();
    loadCalendarDays();
  } else if (pageId === "calendar") {
    renderHomeSnowmanWidget();
    loadCalendarDays();
  } else if (pageId === "snowman") {
    renderSnowmanStudio();
  } else if (pageId === "detective") {
    populateFinalGuessDropdown();
    renderBaubleArenas();
  } else if (pageId === "arcade") {
    refreshArcadeData();
  } else if (pageId === "profile") {
    populateProfileForm();
    renderMySavedNotesList();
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
  { cls: "lights-ruby", label: "❤️ Husets julelys skiftede til Klassisk Nisse-Rød!" }
];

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
      const rect = starBtn.getBoundingClientRect();
      triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      const quote = STAR_WISHES[Math.floor(Math.random() * STAR_WISHES.length)];
      setJulehusToast(quote);
    });
  }

  if (chimneyBtn) {
    chimneyBtn.addEventListener("click", () => {
      playSound("pop");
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
      playSound("suspect");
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

  if (snowmanBtn) {
    snowmanBtn.addEventListener("click", () => {
      playSound("freeze");
      const rect = snowmanBtn.getBoundingClientRect();
      triggerConfettiBurst(rect.left + rect.width / 2, rect.top);
      const quote = SNOWMAN_QUOTES[Math.floor(Math.random() * SNOWMAN_QUOTES.length)];
      setJulehusToast(quote);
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

  // Dramatic 3D door-swing + sparkle explosion!
  const rect = frame.getBoundingClientRect();
  triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
  playSound("reveal");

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
  const tier = getSnowballTierInfo(sm.points);
  const activeBalls = getActiveSnowballsCount(sm);
  const quizDoneToday = sm.lastQuizDate === getTodayDateKey();

  const homePrev = document.getElementById("homeSnowmanPreview");
  if (homePrev) homePrev.innerHTML = renderSnowmanSvg(sm, 122);

  const yardPrev = document.getElementById("julehusYardSnowmanWrap");
  if (yardPrev) yardPrev.innerHTML = renderSnowmanSvg(sm, 74);

  const ptsPill = document.getElementById("homeSnowmanPointsPill");
  if (ptsPill) ptsPill.textContent = `❄️ ${sm.points} pt`;

  const tierLbl = document.getElementById("homeSnowmanTierLabel");
  if (tierLbl) tierLbl.textContent = `${activeBalls} Kugler • ${tier.current.title}`;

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

  const stage = document.getElementById("studioSnowmanStage");
  if (stage) stage.innerHTML = renderSnowmanSvg(sm, 215);

  const ownerEl = document.getElementById("studioSnowmanOwnerName");
  if (ownerEl) ownerEl.textContent = prof.displayName;

  const ptsBadge = document.getElementById("studioPointsBadge");
  if (ptsBadge) ptsBadge.textContent = `❄️ ${sm.points} Sne-Point`;

  const tierTitle = document.getElementById("studioTierTitle");
  if (tierTitle) tierTitle.textContent = `${activeBalls} Kugler • ${tier.current.title}`;

  const tierBar = document.getElementById("studioTierBar");
  if (tierBar) tierBar.style.width = `${tier.progressPct}%`;

  const tierHint = document.getElementById("studioTierHint");
  if (tierHint) {
    tierHint.textContent = tier.next
      ? `Mangler ${tier.next.minPoints - sm.points} Sne-Point for at vokse til ${tier.next.balls} snemandskugler!`
      : "👑 Legendarisk! Du har låst op for alle 5 snemandskugler!";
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
    playSound("coin");
  } else {
    playSound("miss");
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
      playSound("pop");
      sm[cat] = itemId;
      await saveMySnowman(sm);
      return;
    }

    if (sm.points < itemObj.cost) {
      playSound("miss");
      showStudioRewardBanner(`🔒 ${itemObj.emoji} ${itemObj.name} koster ${itemObj.cost} ❄️ Sne-Point (du mangler ${itemObj.cost - sm.points} pt — eller vind den gratis i Dagens Quiz / Minigames!)`);
      return;
    }

    sm.points -= itemObj.cost;
    sm.unlockedItems = Array.from(new Set([...sm.unlockedItems, itemId]));
    sm[cat] = itemId;
    playSound("suspect");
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
function openOnboardingWizard() {
  if (!currentUser) return;
  const prof = getPersonProfile(currentUser.name);
  const isEmil = isEmilPerson(currentUser.name);

  wizardCurrentStep = 0;
  wizardColorIdx = prof.colorIdx;
  wizardSelectedLikeTags = new Set(prof.likeTags || []);

  document.getElementById("wizLockedFirstName").textContent = prof.firstName;
  document.getElementById("wizLastNameInput").value = isEmil ? "kabom!" : prof.lastName;
  document.getElementById("wizNicknameInput").value = prof.nickname;
  document.getElementById("wizEmilBanner").classList.toggle("hidden", !isEmil);
  document.getElementById("wizStandardNameBox").classList.toggle("hidden", isEmil);

  document.getElementById("wizLikesTextInput").value = prof.likesText;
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

  const sm = getMySnowman();
  document.getElementById("wizFinalBaublePreview").innerHTML = `
    <div class="snowman-detective-card" style="cursor: default; width: 170px;">
      <div class="snowman-ball-pill">⛄ ${getActiveSnowballsCount(sm)} Kugler</div>
      ${renderSnowmanSvg(sm, 108)}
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

    await savePublicPersonProfile(currentUser.name, {
      lastName,
      nickname,
      colorIdx: wizardColorIdx,
      likeTags: Array.from(wizardSelectedLikeTags),
      likesText: likesCombined,
      wishNote,
      christmasWish
    });

    playSound("win");
    triggerConfettiBurst();
    document.getElementById("onboardingModal").classList.add("hidden");

    refreshHeaderAndHomeUI();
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
// 📍 LIVE LOKATION: AFSTAND TIL NORDPOLEN, LIVE VEJR & NÆRMESTE SUPERMARKEDER
// ============================================================================
function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function weatherCodeToDanish(code) {
  if (code === 0) return { icon: "☀️", label: "Klart vejr" };
  if (code <= 3) return { icon: "⛅", label: "Let skyet" };
  if (code <= 48) return { icon: "🌫️", label: "Tåget vintervejr" };
  if (code <= 57) return { icon: "🌦️", label: "Finregn / støvregn" };
  if (code <= 67) return { icon: "🌧️", label: "Regnvejr" };
  if (code <= 77 || (code >= 85 && code <= 86)) return { icon: "❄️", label: "Snevejr! ⛄" };
  if (code <= 82) return { icon: "🌧️", label: "Regnbyger" };
  return { icon: "🌨️", label: "Vintervejr" };
}

function matchSupermarketChainInfo(rawName) {
  const n = String(rawName || "").toLowerCase();
  if (n.includes("netto")) {
    return { chain: "Netto", storeClass: "store-netto", dealHint: "🍪 Pebernødder fra 10 kr. & Chokolade-julemand 8 kr." };
  }
  if (n.includes("rema")) {
    return { chain: "Rema 1000", storeClass: "store-rema", dealHint: "🎅 Cloetta Juleskum 12 kr. & Jule-sodavand 9 kr." };
  }
  if (n.includes("lidl")) {
    return { chain: "Lidl", storeClass: "store-lidl", dealHint: "🥨 Brunkager i bøtte 12 kr. & Favorina julechokolade" };
  }
  if (n.includes("365")) {
    return { chain: "365discount", storeClass: "store-365", dealHint: "🍫 Kinder Bueno 11 kr. & 0,5L sodavand 10 kr." };
  }
  if (n.includes("føtex") || n.includes("fotex")) {
    return { chain: "Føtex", storeClass: "store-foetex", dealHint: "🍫 Marabou / Oreo plader 18 kr. & stort julebageri" };
  }
  if (n.includes("bilka")) {
    return { chain: "Bilka", storeClass: "store-foetex", dealHint: "🎁 Kæmpe slik- og julekage-udvalg fra 10 kr." };
  }
  if (n.includes("brugsen") || n.includes("kvickly")) {
    return { chain: rawName, storeClass: "store-netto", dealHint: "🍪 Coop juleslik, klejner og brunkager på bud" };
  }
  if (n.includes("meny") || n.includes("spar") || n.includes("købmand")) {
    return { chain: rawName, storeClass: "store-rema", dealHint: "🎄 Lokale julegodter, marcipan og nisseslik" };
  }
  return { chain: rawName || "Supermarked", storeClass: "store-365", dealHint: "🍬 Tjek ugens billigste juleguf og små gaver" };
}

function formatDistanceLabel(distKm) {
  if (distKm < 1) {
    return `${Math.max(20, Math.round(distKm * 1000))} m`;
  }
  return `${distKm.toFixed(1).replace(".", ",")} km`;
}

async function fetchJsonWithTimeout(url, timeoutMs = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNearbySupermarketsLive(lat, lon) {
  const query = `[out:json][timeout:10];(node["shop"="supermarket"](around:5000,${lat},${lon});way["shop"="supermarket"](around:5000,${lat},${lon}););out center 35;`;
  const encoded = encodeURIComponent(query);
  const endpoints = [
    `https://overpass-api.de/api/interpreter?data=${encoded}`,
    `https://overpass.kumi.systems/api/interpreter?data=${encoded}`
  ];

  for (const url of endpoints) {
    try {
      const data = await fetchJsonWithTimeout(url, 9500);
      if (data && Array.isArray(data.elements)) {
        return data.elements;
      }
    } catch (_) {
      // Try next mirror
    }
  }
  return null;
}

async function updateLiveLocationDashboard(lat, lon, manualCityLabel = null) {
  const statusEl = document.getElementById("locationStatusText");
  const npDistEl = document.getElementById("metricNorthPoleDist");
  const sleighTimeEl = document.getElementById("metricSleighTime");
  const weatherEl = document.getElementById("metricLiveWeather");
  const cityEl = document.getElementById("metricLiveCity");
  const nearestStoreEl = document.getElementById("metricNearestStore");
  const nearestDistEl = document.getElementById("metricNearestDist");
  const nearbyBlock = document.getElementById("liveNearbyStoresBlock");
  const nearbyList = document.getElementById("liveNearbyStoresList");

  if (!npDistEl) return;

  if (statusEl) statusEl.textContent = "📡 Henter live data for din placering...";

  // 1) Exact Distance to the North Pole (90° N, 0° E)
  const kmToNorthPole = Math.round(haversineDistanceKm(lat, lon, 90, 0));
  const sleighSpeedKmh = 2400; // Santa's supersonic sleigh!
  const totalMinutes = Math.max(1, Math.round((kmToNorthPole / sleighSpeedKmh) * 60));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  npDistEl.textContent = `${kmToNorthPole.toLocaleString("da-DK")} km`;
  if (sleighTimeEl) {
    sleighTimeEl.textContent =
      hours > 0
        ? `🛷 ${hours} t ${mins} min med Julemandens slæde!`
        : `🛷 ${mins} min med Julemandens slæde!`;
  }

  let resolvedCity = manualCityLabel || "";
  if (resolvedCity && cityEl) cityEl.textContent = `📍 ${resolvedCity}`;

  // Save coords locally for instant reload next time
  try {
    localStorage.setItem(LOCAL_GEO_KEY, JSON.stringify({ lat, lon, city: resolvedCity }));
  } catch (_) {}

  // 2) Parallel Live Fetches: Open-Meteo Weather, Nominatim City Name & Overpass Supermarkets
  const weatherPromise = fetchJsonWithTimeout(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current_weather=true`,
    7000
  ).catch(() => null);

  const cityPromise = resolvedCity
    ? Promise.resolve(resolvedCity)
    : fetchJsonWithTimeout(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&zoom=12&accept-language=da`,
        7000
      )
        .then((d) => {
          const a = d?.address || {};
          return a.city || a.town || a.village || a.suburb || a.municipality || "Din placering";
        })
        .catch(() => "Din placering");

  const storesPromise = fetchNearbySupermarketsLive(lat, lon);

  const [weatherData, cityName, rawElements] = await Promise.all([weatherPromise, cityPromise, storesPromise]);

  // Update Weather + City
  resolvedCity = cityName || resolvedCity || "Din placering";
  try {
    localStorage.setItem(LOCAL_GEO_KEY, JSON.stringify({ lat, lon, city: resolvedCity }));
  } catch (_) {}

  if (weatherData && weatherData.current_weather) {
    const temp = Math.round(weatherData.current_weather.temperature);
    const info = weatherCodeToDanish(weatherData.current_weather.weathercode);
    if (weatherEl) weatherEl.textContent = `${info.icon} ${temp} °C`;
    if (cityEl) cityEl.textContent = `${info.label} i ${resolvedCity}`;
  } else {
    if (weatherEl) weatherEl.textContent = "❄️ Vintervejr";
    if (cityEl) cityEl.textContent = `📍 ${resolvedCity}`;
  }

  // Update Live Nearby Supermarkets
  if (rawElements && rawElements.length) {
    const seenKeys = new Set();
    const stores = [];

    for (const el of rawElements) {
      const sLat = el.lat !== undefined ? el.lat : el.center?.lat;
      const sLon = el.lon !== undefined ? el.lon : el.center?.lon;
      if (sLat === undefined || sLon === undefined) continue;

      const rawName = (el.tags?.name || el.tags?.brand || "Supermarked").trim();
      const distKm = haversineDistanceKm(lat, lon, sLat, sLon);
      const dedupeKey = `${rawName.toLowerCase()}::${Math.round(distKm * 20)}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const street = el.tags?.["addr:street"]
        ? `${el.tags["addr:street"]}${el.tags["addr:housenumber"] ? " " + el.tags["addr:housenumber"] : ""}`
        : "";
      const chainInfo = matchSupermarketChainInfo(rawName);
      const walkMin = Math.max(1, Math.round((distKm * 1000) / 80));

      stores.push({
        name: rawName,
        lat: sLat,
        lon: sLon,
        distKm,
        walkMin,
        street,
        ...chainInfo
      });
    }

    stores.sort((a, b) => a.distKm - b.distKm);
    const topStores = stores.slice(0, 8);

    if (topStores.length) {
      const closest = topStores[0];
      if (nearestStoreEl) nearestStoreEl.textContent = closest.name;
      if (nearestDistEl) nearestDistEl.textContent = `🚶 ${formatDistanceLabel(closest.distKm)} (${closest.walkMin} min gang)`;

      if (nearbyBlock && nearbyList) {
        nearbyBlock.classList.remove("hidden");
        nearbyList.innerHTML = topStores
          .map((s) => {
            const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}&travelmode=walking`;
            const tilbudsUrl = `https://etilbudsavis.dk/soeg/${encodeURIComponent(s.chain)}`;
            return `
              <div class="hairline-row">
                <div style="flex: 1; min-width: 200px;">
                  <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 3px;">
                    <span class="store-tag ${s.storeClass}">${escapeHtml(s.name)}</span>
                    <strong style="color: var(--gold-light); font-size: 0.86rem;">
                      📍 ${formatDistanceLabel(s.distKm)}
                    </strong>
                    <span style="font-size: 0.78rem; color: var(--text-muted);">
                      • 🚶 ca. ${s.walkMin} min${s.street ? ` • ${escapeHtml(s.street)}` : ""}
                    </span>
                  </div>
                  <div style="font-size: 0.8rem; color: var(--text-muted);">${escapeHtml(s.dealHint)}</div>
                </div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                  <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" style="text-decoration: none;">
                    🗺️ Rute
                  </a>
                  <a href="${tilbudsUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-gold btn-sm" style="text-decoration: none;">
                    🏷️ Live tilbud
                  </a>
                </div>
              </div>
            `;
          })
          .join("");
      }

      if (statusEl) statusEl.textContent = `✅ Live opdateret for ${resolvedCity} (${topStores.length} supermarkeder fundet)`;
      return;
    }
  }

  // Graceful fallback if no supermarkets found within 5 km or Overpass busy
  if (nearestStoreEl) nearestStoreEl.textContent = "Se tilbudsaviser";
  if (nearestDistEl) nearestDistEl.textContent = `Ingen butikker fundet inden for 5 km af ${resolvedCity}`;
  if (nearbyBlock && nearbyList) {
    nearbyBlock.classList.remove("hidden");
    nearbyList.innerHTML = `
      <div class="hairline-row">
        <div>
          <strong>🏷️ Tjek live ugens juletilbud nær ${escapeHtml(resolvedCity)}</strong>
          <div style="font-size: 0.8rem; color: var(--text-muted);">Korttjenesten havde travlt – klik her for live tilbud i Netto, Rema 1000, Lidl & 365discount:</div>
        </div>
        <a href="https://etilbudsavis.dk/soeg/juleslik" target="_blank" rel="noopener noreferrer" class="btn btn-gold btn-sm" style="text-decoration: none;">
          🏷️ Åbn eTilbudsavis
        </a>
      </div>
    `;
  }
  if (statusEl) statusEl.textContent = `✅ Afstand til Nordpolen & live vejr opdateret for ${resolvedCity}`;
}

function handleDetectGpsLocation() {
  const statusEl = document.getElementById("locationStatusText");
  playSound("pop");

  if (!navigator.geolocation) {
    if (statusEl) statusEl.textContent = "❌ Din browser understøtter ikke GPS – skriv din by i søgefeltet!";
    return;
  }

  if (statusEl) statusEl.textContent = "📡 Finder din GPS-placering...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      playSound("suspect");
      updateLiveLocationDashboard(pos.coords.latitude, pos.coords.longitude, null);
    },
    (err) => {
      playSound("miss");
      if (statusEl) {
        statusEl.textContent =
          err.code === 1
            ? "🔒 Lokation afvist – indtast din by/postnummer i feltet her ved siden af!"
            : "⚠️ Kunne ikke hente GPS lige nu – skriv din by eller postnummer i feltet.";
      }
    },
    { enableHighAccuracy: false, timeout: 9000, maximumAge: 180000 }
  );
}

async function handleManualCitySearch(e) {
  e.preventDefault();
  const input = document.getElementById("manualCityInput");
  const statusEl = document.getElementById("locationStatusText");
  const query = input ? input.value.trim() : "";
  if (!query) return;

  playSound("pop");
  if (statusEl) statusEl.textContent = `🔍 Søger efter "${query}"...`;

  try {
    const results = await fetchJsonWithTimeout(
      `https://nominatim.openstreetmap.org/search?format=json&countrycodes=dk&limit=1&accept-language=da&q=${encodeURIComponent(query)}`,
      8000
    );
    if (!results || !results.length) {
      playSound("miss");
      if (statusEl) statusEl.textContent = `❌ Fandt ikke "${query}" i Danmark – prøv et bynavn eller postnummer.`;
      return;
    }
    const hit = results[0];
    const cleanCity = (hit.display_name || query).split(",")[0].trim();
    playSound("suspect");
    await updateLiveLocationDashboard(Number(hit.lat), Number(hit.lon), cleanCity);
  } catch (_) {
    playSound("miss");
    if (statusEl) statusEl.textContent = "⚠️ Kunne ikke kontakte korttjenesten lige nu – prøv igen om et øjeblik.";
  }
}

function restoreSavedLocationIfAvailable() {
  try {
    const raw = localStorage.getItem(LOCAL_GEO_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved && typeof saved.lat === "number" && typeof saved.lon === "number") {
      updateLiveLocationDashboard(saved.lat, saved.lon, saved.city || null);
    }
  } catch (_) {}
}

// ============================================================================
// SUPERMARKET DEALS
// ============================================================================
function renderSupermarketDeals() {
  const container = document.getElementById("dealsGridContainer");
  if (!container) return;

  const filtered = SUPERMARKET_DEALS.filter((d) => {
    if (activeDealCategory === "all") return true;
    if (activeDealCategory === "budget") return d.priceNum <= 15;
    return d.cat === activeDealCategory;
  });

  container.innerHTML = filtered
    .map(
      (d) => `
      <div class="deal-item-card">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
            <span class="store-tag ${d.storeClass}">${escapeHtml(d.store)}</span>
            <span class="deal-price-tag">${escapeHtml(d.price)}</span>
          </div>
          <div style="font-size: 0.96rem; font-weight: 800; margin-bottom: 5px; color: #fff;">
            ${d.emoji} ${escapeHtml(d.title)}
          </div>
          <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.45;">
            ${escapeHtml(d.tip)}
          </p>
        </div>
      </div>
    `
    )
    .join("");
}

function handleRandomGiftIdea() {
  playSound("suspect");
  const pick = SUPERMARKET_DEALS[Math.floor(Math.random() * SUPERMARKET_DEALS.length)];
  const toast = document.getElementById("randomGiftIdeaToast");
  toast.innerHTML = `🎁 <strong>Hurtig Gave-idé:</strong> ${escapeHtml(pick.store)} har <strong>${pick.emoji} ${escapeHtml(pick.title)} (${escapeHtml(pick.price)})</strong> – ${escapeHtml(pick.tip)}`;
  toast.classList.remove("hidden");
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
      <div class="snowman-ball-pill">⛄ ${activeBalls} Kugler${isSelf ? " • Dig" : ""}</div>
      <div style="margin: 2px 0 4px;">
        ${renderSnowmanSvg(prof.snowman, 94)}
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
// ADMIN PANEL (Oprettelser + Smid Af, Julekalender-Redaktør, Afsløring & Sheets)
// ============================================================================
async function handleAdminUnlock(e) {
  e.preventDefault();
  const code = document.getElementById("adminCodeInput").value.trim();
  const alertEl = document.getElementById("adminAuthAlert");

  if ((await computeAdminCodeHash(code)) === ADMIN_CODE_HASH) {
    playSound("reveal");
    alertEl.classList.add("hidden");
    document.getElementById("adminLockBox").classList.add("hidden");
    document.getElementById("adminContentBox").classList.remove("hidden");

    initAdminCalendarDaySelector();
    renderAdminCalendarPublishedList();
    if (!document.getElementById("sheetPasteInput").value.trim()) loadDemoRowsIntoAdmin();
    await renderAdminRegistrationsDashboard();
  } else {
    playSound("miss");
    alertEl.textContent = "Forkert admin-kode!";
    alertEl.classList.remove("hidden");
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

      const statusHtml = prof.onboardingCompleted
        ? `<span style="color: var(--emerald-light); font-size: 0.8rem; font-weight: 800;">✅ Oprettet ${escapeHtml(formatDanishTimestamp(prof.registeredAt))}</span>`
        : `<span style="color: var(--text-dim); font-size: 0.8rem;">⏳ Ikke oprettet endnu</span>`;

      return `
        <div class="hairline-row">
          <div>
            <strong>🎅 ${escapeHtml(prof.displayName)}</strong>
            ${prof.displayName !== originalName ? `<span style="font-size:0.78rem; color:var(--text-muted);"> (${escapeHtml(originalName)})</span>` : ""}
            ${prof.nickname ? `<span style="font-size:0.78rem; color:var(--gold);"> • "${escapeHtml(prof.nickname)}"</span>` : ""}
            <div style="margin-top:2px;">${statusHtml}</div>
          </div>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            data-kick-reset="${escapeHtml(originalName)}"
            style="border-color: rgba(244,63,94,0.45); color: #fda4af;"
            title="Smid brugeren af og nulstil deres oprettelses-status"
          >
            🔄 Smid af / Nulstil
          </button>
        </div>
      `;
    })
    .join("");

  if (countBadge) countBadge.textContent = `${registeredCount} / ${classRoster.length} oprettet`;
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

  onMusicStateChange(({ playing, station, statusText }) => {
    if (headerBtn) headerBtn.classList.toggle("playing", playing);
    if (headerIcon) headerIcon.textContent = playing ? "🎶" : "🎵";
    if (headerText) headerText.textContent = playing ? "Spiller" : "Julemusik";
    if (drawerPlayBtn) {
      drawerPlayBtn.textContent = playing ? "⏸ Pause Julemusik" : "▶ Afspil Julemusik";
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

  document.getElementById("drawerMyNotesBtn").addEventListener("click", () => {
    playSound("slide"); navigateToPage("profile");
    setTimeout(() => document.getElementById("myNotesSummarySection")?.scrollIntoView({ behavior: "smooth" }), 100);
  });
  document.getElementById("drawerDealsBtn").addEventListener("click", () => {
    playSound("slide"); navigateToPage("home");
    setTimeout(() => document.getElementById("supermarketDealsSection")?.scrollIntoView({ behavior: "smooth" }), 100);
  });
  document.getElementById("drawerSoundToggleBtn").addEventListener("click", () => { toggleSoundMute(); updateSoundButtonLabel(); });
  document.getElementById("drawerAdminBtn").addEventListener("click", () => {
    playSound("slide"); navigateToPage("profile");
    setTimeout(() => {
      const details = document.getElementById("profileAdminDetails");
      if (details) { details.open = true; details.scrollIntoView({ behavior: "smooth" }); }
    }, 100);
  });

  document.getElementById("loginOpenAdminBtn").addEventListener("click", () => {
    playSound("pop");
    document.getElementById("loginView").classList.add("hidden");
    document.getElementById("appNavbar").classList.remove("hidden");
    document.getElementById("appShell").classList.remove("hidden");
    navigateToPage("profile");
    const details = document.getElementById("profileAdminDetails");
    if (details) { details.open = true; details.scrollIntoView({ behavior: "smooth" }); }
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

  // Live Location, North Pole Distance & Nearby Supermarkets
  document.getElementById("detectLocationBtn").addEventListener("click", handleDetectGpsLocation);
  document.getElementById("manualCityForm").addEventListener("submit", handleManualCitySearch);

  // Interactive Julehus Advent Calendar Clicks & Storybook Reader Modal
  document.getElementById("julehusScene").addEventListener("click", handleAdventCalendarClick);
  setupJulehusInteractiveProps();
  document.getElementById("closeCalendarReaderBtn").addEventListener("click", closeCalendarReaderModal);
  document.getElementById("readerDoneBtn").addEventListener("click", closeCalendarReaderModal);

  // Supermarket Deals
  document.getElementById("randomGiftIdeaBtn").addEventListener("click", handleRandomGiftIdea);
  document.querySelectorAll("[data-deal-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("pop");
      activeDealCategory = btn.getAttribute("data-deal-cat");
      document.querySelectorAll("[data-deal-cat]").forEach((b) => b.classList.toggle("active", b.getAttribute("data-deal-cat") === activeDealCategory));
      renderSupermarketDeals();
    });
  });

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
  document.getElementById("profileForm").addEventListener("submit", handleSaveProfileForm);
  document.getElementById("profileLastNameInput").addEventListener("input", renderProfileBaublePreview);
  document.getElementById("profileNicknameInput").addEventListener("input", renderProfileBaublePreview);
  document.getElementById("reopenOnboardingWizardBtn").addEventListener("click", () => { playSound("pop"); openOnboardingWizard(); });
  document.querySelectorAll("#profileColorSwatches .color-swatch-btn").forEach((btn) => {
    btn.addEventListener("click", () => { playSound("pop"); selectedProfileColorIdx = Number(btn.getAttribute("data-color-idx")); updateProfileSwatchesUI(); renderProfileBaublePreview(); });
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

  // Admin Tabs & Actions (Registrations + Kick, Calendar Editor, Reveal, Sheets)
  document.getElementById("adminAuthForm").addEventListener("submit", handleAdminUnlock);
  const switchAdminTab = (id) => {
    playSound("slide");
    const list = [
      { btn: "adminTabRegistrationsBtn", panel: "adminRegistrationsPanel", id: "reg" },
      { btn: "adminTabCalendarBtn", panel: "adminCalendarPanel", id: "cal" },
      { btn: "adminTabRevealBtn", panel: "adminRevealPanel", id: "reveal" },
      { btn: "adminTabSheetsBtn", panel: "adminSheetsPanel", id: "sheets" }
    ];
    list.forEach((t) => {
      document.getElementById(t.btn).classList.toggle("active", t.id === id);
      document.getElementById(t.panel).classList.toggle("hidden", t.id !== id);
    });
    if (id === "reg") renderAdminRegistrationsDashboard();
    if (id === "cal") { loadSelectedDayIntoAdminCalendarEditor(); renderAdminCalendarPublishedList(); }
    if (id === "reveal") renderAdminRevealShowDashboard();
  };

  document.getElementById("adminTabRegistrationsBtn").addEventListener("click", () => switchAdminTab("reg"));
  document.getElementById("adminTabCalendarBtn").addEventListener("click", () => switchAdminTab("cal"));
  document.getElementById("adminTabRevealBtn").addEventListener("click", () => switchAdminTab("reveal"));
  document.getElementById("adminTabSheetsBtn").addEventListener("click", () => switchAdminTab("sheets"));

  document.getElementById("refreshRegistrationsBtn").addEventListener("click", () => { playSound("pop"); renderAdminRegistrationsDashboard(); });
  document.getElementById("refreshRevealNotesBtn").addEventListener("click", () => { playSound("pop"); renderAdminRevealShowDashboard(); });

  // Kick/Reset single student
  document.getElementById("adminRegistrationsContainer").addEventListener("click", async (e) => {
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
