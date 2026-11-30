import * as fbConfigModule from "./firebase-config.js?v=6";
import { initArcadeSystem, refreshArcadeData, openChallengeForPerson } from "./minigames.js?v=6";
import { playSound, isSoundMuted, toggleSoundMute } from "./sound.js?v=6";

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
const SESSION_USER_KEY = "nisse_active_session_v1";
const LOGIN_LOCKOUT_KEY = "nisse_login_lockout_v1";
const AUTO_SLIDE_ONCE_KEY_PREFIX = "nisse_autoslid_once_";

let db = null;
let firestoreApi = null;
let isFirebaseConnected = false;

let classRoster = [];
let classProfiles = {};
let currentUser = null;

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

let currentNewsIdx = 0;
let currentJokeIdx = 0;

// ============================================================================
// 🏠 NISSEHUSET INDHOLD: JULEMANDSNYT, JULEJOKES & SUPERMARKEDS-TILBUDSRADAR
// ============================================================================
const SANTA_NEWS_ITEMS = [
  {
    headline: "🚨 Pebernødde-alarm i klassen: Mystiske krummer fundet!",
    body: "Nordpolens Efterretningstjeneste rapporterer om stigende nisse-aktivitet i klasselokalet. Flere elever er set snige sig rundt ved jakkerne og skoletaskerne i frikvarteret. Husk at skrive alle mistænkelige alibier ind på julekuglerne!",
    tag: "🕵️‍♂️ Kilde: Nisse-Efterretningstjenesten"
  },
  {
    headline: "🛷 Rudolf nægter at flyve uden ekstra gulerødder og juleskum",
    body: "Fagforeningen for Flyvende Rensdyr kræver mindst 2 poser Juleskum per flyvetime i december. Julemanden udtaler, at budgettet er stramt, men at Netto og Rema 1000 heldigvis har juleguf til nisse-venlige priser i denne uge.",
    tag: "🦌 Kilde: Nordpolens Ritzau"
  },
  {
    headline: "🎮 Ny rekord-feber i Klassens Live Multiplayer-Arena!",
    body: "Flere drille-nisser har allerede testet kræfter med 'Snebold-Frenzy DX' og 'Den Tikkende Julepakke'. Rygterne siger, at hvis man udfordrer sin mistænkte i et Live Rum, afslører deres reaktionstid måske, om de har dårlig samvittighed!",
    tag: "🏆 Kilde: Nisse-Arkaden"
  },
  {
    headline: "🎁 Ekspert-tip fra Julemanden: Sådan snyder du din nisseven!",
    body: "Vil du undgå at blive opdaget som nisse? Skriv dit nissebrev med venstre hånd (eller med udklippede bogstaver), eller få en klassekammerat til at lægge gaven for dig, mens du selv står synligt i den anden ende af lokalet!",
    tag: "🎅 Kilde: Julemandens Taktikbog"
  },
  {
    headline: "🍪 Store Afsløringsdag nærmer sig: Er dit Hovedgæt sat?",
    body: "Husk at alle de detektiv-noter og spor, du skriver på julekuglerne under '🎄 Mistænkte', gemmes direkte i din hemmelige detektiv-bog, så vi kan kåre klassens skarpeste Nisse-Sherlock til den store afsløring!",
    tag: "🎉 Kilde: Nissechefen"
  }
];

const SANTA_JOKES = [
  { q: "Hvorfor er Julemanden så god til karate?", a: "Fordi han har det sorte bælte! 🥋🎅" },
  { q: "Hvad kalder man en snemand med sixpack?", a: "En abdominal snemand! ⛄💪" },
  { q: "Hvorfor går nisserne altid med nissehue på?", a: "Fordi de ikke kan hue at fryse om ørerne! 🧢❄️" },
  { q: "Hvad står der på Julemandens dørklokke på Nordpolen?", a: "INGEN HJEMME – prøv igen den 25. december! 🔔🏠" },
  { q: "Hvilket fag er rensdyrenes yndlingsfag i skolen?", a: "Geografi – fordi de elsker at lære om Nord-polen! 🌍🦌" },
  { q: "Hvad får man, hvis man krydser en snemand med en vampyr?", a: "Frostbid! 🧛‍♂️❄️" },
  { q: "Hvorfor kom juletræet ikke med til julefrokosten?", a: "Fordi det allerede var helt pyntet! 🎄✨" },
  { q: "Hvad synger snemændene til fødselsdag?", a: "'Freeze a jolly good fellow!' 🎶⛄" }
];

const SUPERMARKET_DEALS = [
  {
    title: "Karen Volf Pebernødder (Pose)",
    store: "Netto",
    storeClass: "store-netto",
    price: "10 kr.",
    priceNum: 10,
    cat: "kager",
    emoji: "🍪",
    tip: "Klassikeren! Perfekt at gemme i nissevennens jakkelomme eller penalhus."
  },
  {
    title: "Cloetta Juleskum (Original)",
    store: "Rema 1000",
    storeClass: "store-rema",
    price: "12 kr.",
    priceNum: 12,
    cat: "slik",
    emoji: "🎅",
    tip: "Bløde skumnisser – sikker vinder hos næsten alle i klassen!"
  },
  {
    title: "Kinder Bueno (2-pak)",
    store: "365discount",
    storeClass: "store-365",
    price: "11 kr.",
    priceNum: 11,
    cat: "slik",
    emoji: "🍫",
    tip: "Top-1 på klassens ønskelister. Læg den på bordet med et sjovt nissebrev!"
  },
  {
    title: "Sprøde Brunkager i bøtte",
    store: "Lidl",
    storeClass: "store-lidl",
    price: "12 kr.",
    priceNum: 12,
    cat: "kager",
    emoji: "🥨",
    tip: "Nok til både din nisseven og sidekammeraten!"
  },
  {
    title: "Frem Jule-Sodavand / Hindbærbrus",
    store: "Rema 1000",
    storeClass: "store-rema",
    price: "9 kr.",
    priceNum: 9,
    cat: "drikke",
    emoji: "🥤",
    tip: "Sæt en rød sløjfe eller en lille nissehue på flasken!"
  },
  {
    title: "Marabou Mælkechokolade / Oreo",
    store: "Føtex",
    storeClass: "store-foetex",
    price: "18 kr.",
    priceNum: 18,
    cat: "slik",
    emoji: "🍫",
    tip: "Luksus-forkælelse til fredags-modulet!"
  },
  {
    title: "Chokolade-Julemand i sølvpapir",
    store: "Netto",
    storeClass: "store-netto",
    price: "8 kr.",
    priceNum: 8,
    cat: "slik",
    emoji: "🎁",
    tip: "Billig, hyggelig og nem at gemme i tasken uden den bliver mast."
  },
  {
    title: "Pepsi Max / Coca-Cola Zero (0,5L)",
    store: "365discount",
    storeClass: "store-365",
    price: "10 kr.",
    priceNum: 10,
    cat: "drikke",
    emoji: "🥫",
    tip: "Iskold redning til de lange moduler over middag!"
  }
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
  if (isEmilPerson(originalName)) {
    return "Emil kabom!";
  }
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
    const encoded = new TextEncoder().encode(plainTarget.trim());
    const cipherBuf = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
    return `enc_v1:${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(cipherBuf))}`;
  } catch (e) {
    return plainTarget;
  }
}

async function decryptTargetName(storedTarget, studentName, pin) {
  if (!storedTarget || !storedTarget.startsWith("enc_v1:")) return storedTarget;
  try {
    const parts = storedTarget.split(":");
    if (parts.length !== 3) return storedTarget;
    const iv = base64ToBytes(parts[1]);
    const cipherBytes = base64ToBytes(parts[2]);
    const key = await deriveAesKey(studentName, pin);
    const plainBuf = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBytes);
    return new TextDecoder().decode(plainBuf);
  } catch (e) {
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
    updatedAt: prof.updatedAt || null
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
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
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
      try {
        await setDoc(doc(db, "nisse_users", activeDocId), { targetName: encryptedTarget }, { merge: true });
      } catch (_) {}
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
  if (syncBadge) syncBadge.textContent = "⏳ Gemmer til afsløring...";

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

    if (syncBadge) syncBadge.textContent = "☁️ Noter gemt til afsløring";
  } catch (err) {
    console.error("Fejl ved gemning:", err);
  }
}

async function syncStudentRevealSummary() {
  if (!currentUser) return;

  const suspects = Object.entries(currentUser.statuses || {})
    .filter(([, st]) => st === "suspect")
    .map(([person]) => person);

  const nonEmptyNotes = {};
  Object.entries(currentUser.notes || {}).forEach(([person, note]) => {
    if (note && note.trim()) nonEmptyNotes[person] = note.trim();
  });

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
    } catch (e) {
      console.warn("Kunne ikke synkronisere afslørings-noter:", e);
    }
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
    } catch (e) {
      console.error("Fejl ved hentning af afsløringsnoter:", e);
      return [];
    }
  } else {
    const raw = localStorage.getItem(LOCAL_REVEAL_NOTES_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return Object.values(map);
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
    await setDoc(
      doc(db, "nisse_meta", "roster"),
      {
        profiles: {
          [originalName]: mergedProfile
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
      let existingTopGuess = "";
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          existingStatuses = snap.data().statuses || {};
          existingNotes = snap.data().notes || {};
          existingPositions = snap.data().positions || {};
          existingTopGuess = snap.data().topGuess || "";
        }
      } catch (_) {}

      const encryptedTarget = await encryptTargetName(row.targetName.trim(), row.name, row.pin);

      await setDoc(userRef, {
        name: row.name.trim(),
        targetName: encryptedTarget,
        topGuess: existingTopGuess,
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
      state.lockUntil = Date.now() + 30 * 1000;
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
  submitBtn.textContent = "🎄 Låser Nissehuset op...";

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
  closeBurgerDrawer();
  currentUser = null;
  sessionStorage.removeItem(SESSION_USER_KEY);
  hideTargetName();
  document.getElementById("appNavbar").classList.add("hidden");
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("onboardingModal").classList.add("hidden");
  document.getElementById("loginView").classList.remove("hidden");
}

// ============================================================================
// MAIN NAVIGATION & FIRST-TIME ONBOARDING WIZARD CHECK
// ============================================================================
function enterAuthenticatedApp() {
  document.getElementById("loginView").classList.add("hidden");
  document.getElementById("appNavbar").classList.remove("hidden");
  document.getElementById("appShell").classList.remove("hidden");

  hideTargetName();
  renderSantaNews();
  renderSantaJoke();
  renderSupermarketDeals();
  refreshHeaderAndHomeUI();
  renderBaubleArenas();
  populateProfileForm();
  navigateToPage("home");
  refreshArcadeData();

  // Check if this is the student's FIRST TIME logging in!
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

  const profileChip = document.getElementById("headerProfileChip");
  if (profileChip) profileChip.classList.toggle("active", pageId === "profile");

  if (pageId === "home") {
    refreshHeaderAndHomeUI();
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

function openBurgerDrawer() {
  playSound("pop");
  document.getElementById("burgerDrawerWrap").classList.remove("hidden");
}

function closeBurgerDrawer() {
  document.getElementById("burgerDrawerWrap").classList.add("hidden");
}

function refreshHeaderAndHomeUI() {
  if (!currentUser) return;
  const myProf = getPersonProfile(currentUser.name);

  document.getElementById("headerUserName").textContent = myProf.displayName;
  document.getElementById("headerAvatarDot").textContent = getBaubleInitials(myProf.displayName);

  document.getElementById("drawerUserTitle").textContent = myProf.displayName;
  document.getElementById("drawerUserSub").textContent = myProf.nickname
    ? `"${myProf.nickname}"`
    : "Aktiv Nisseprofil";

  const welcomeTitle = document.getElementById("homeWelcomeTitle");
  if (myProf.nickname) {
    welcomeTitle.textContent = `Glædelig jul, ${myProf.displayName} ("${myProf.nickname}")! 🎅`;
  } else {
    welcomeTitle.textContent = `Glædelig jul, ${myProf.displayName}! 🎅`;
  }
}

// ============================================================================
// 🪄 STEP-BY-STEP FIRST-TIME ONBOARDING WIZARD (1 QUESTION / PAGE AT A TIME)
// ============================================================================
function openOnboardingWizard() {
  if (!currentUser) return;
  const prof = getPersonProfile(currentUser.name);
  const isEmil = isEmilPerson(currentUser.name);

  wizardCurrentStep = 0;
  wizardColorIdx = prof.colorIdx;
  wizardSelectedLikeTags = new Set(prof.likeTags || []);

  // Populate Step 1 fields
  document.getElementById("wizLockedFirstName").textContent = prof.firstName;
  document.getElementById("wizLastNameInput").value = isEmil ? "kabom!" : prof.lastName;
  document.getElementById("wizNicknameInput").value = prof.nickname;

  // Emil Kabom special rule UI
  document.getElementById("wizEmilBanner").classList.toggle("hidden", !isEmil);
  document.getElementById("wizStandardNameBox").classList.toggle("hidden", isEmil);

  // Populate Step 2 fields
  document.getElementById("wizLikesTextInput").value = prof.likesText;
  updateWizardLikeChipsUI();
  updateWizardColorSwatchesUI();

  // Populate Step 3 fields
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

  if (stepIdx === 3) {
    renderWizardStep4Summary();
  }
}

function updateWizardColorSwatchesUI() {
  document.querySelectorAll("#wizColorSwatches .color-swatch-btn").forEach((btn) => {
    const idx = Number(btn.getAttribute("data-wiz-color"));
    btn.classList.toggle("active", idx === wizardColorIdx);
  });
}

function updateWizardLikeChipsUI() {
  document.querySelectorAll("#wizLikeChips .like-chip-btn").forEach((btn) => {
    const tag = btn.getAttribute("data-like-tag");
    btn.classList.toggle("selected", wizardSelectedLikeTags.has(tag));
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

  document.getElementById("wizFinalBaublePreview").innerHTML = `
    <div class="julekugle-item bauble-color-${wizardColorIdx}" style="cursor: default; width: 155px;">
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

  document.getElementById("wizSummaryBox").innerHTML = `
    <div style="margin-bottom: 6px;"><strong>🎅 Dit Navn på træet:</strong> ${escapeHtml(disp)} ${nick ? `("${escapeHtml(nick)}")` : ""}</div>
    <div style="margin-bottom: 6px;"><strong>🍫 Kan godt lide:</strong> ${escapeHtml(likesCombined || "Ikke angivet")}</div>
    <div style="margin-bottom: 6px;"><strong>🎁 Ønsker fra Nisseven:</strong> ${escapeHtml(nisseWish || "Ikke angivet")}</div>
    <div><strong>🎄 Ønsker til Jul & andet:</strong> ${escapeHtml(christmasWish || "Ikke angivet")}</div>
  `;
}

async function handleFinishOnboardingWizard() {
  if (!currentUser) return;
  const btn = document.getElementById("wizFinishBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Gemmer din Nisseprofil...";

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
    btn.textContent = "🎄 Fuldfør & Træd ind i Nissehuset!";
  }
}

// ============================================================================
// 🏠 NISSEHUSET: JULEMANDSNYT, JULEJOKE & SUPERMARKEDS-TILBUDSRADAR
// ============================================================================
function renderSantaNews() {
  const item = SANTA_NEWS_ITEMS[currentNewsIdx % SANTA_NEWS_ITEMS.length];
  document.getElementById("santaNewsHeadline").textContent = item.headline;
  document.getElementById("santaNewsBody").textContent = item.body;
  document.getElementById("santaNewsTag").textContent = item.tag;
}

function renderSantaJoke() {
  const item = SANTA_JOKES[currentJokeIdx % SANTA_JOKES.length];
  document.getElementById("santaJokeQuestion").textContent = item.q;
  const punchEl = document.getElementById("santaJokePunchline");
  punchEl.textContent = item.a;
  punchEl.classList.add("hidden");
  document.getElementById("revealJokeBtn").textContent = "🥁 Vis svar!";
}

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
          <div style="font-size: 1.02rem; font-weight: 900; margin-bottom: 6px; color: #fff;">
            ${d.emoji} ${escapeHtml(d.title)}
          </div>
          <p style="font-size: 0.82rem; color: var(--text-muted); line-height: 1.45;">
            💡 ${escapeHtml(d.tip)}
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
  toast.innerHTML = `🎁 <strong>Dagens Nisse-Gaveidé:</strong> smut forbi <strong>${escapeHtml(pick.store)}</strong> efter <strong>${pick.emoji} ${escapeHtml(pick.title)} (${escapeHtml(pick.price)})</strong> – ${escapeHtml(pick.tip)}`;
  toast.classList.remove("hidden");
}

// ============================================================================
// SECRET TARGET REVEAL (Shows Target's Name, Likes, Nisse-Wish & Christmas Wish!)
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

  const hintLines = [];
  if (targetProf.likesText) {
    hintLines.push(`<div><strong>🍫 Kan godt lide:</strong> ${escapeHtml(targetProf.likesText)}</div>`);
  }
  if (targetProf.wishNote) {
    hintLines.push(`<div><strong>🎁 Ønsker af sin nisse:</strong> "${escapeHtml(targetProf.wishNote)}"</div>`);
  }
  if (targetProf.christmasWish) {
    hintLines.push(`<div><strong>🎄 Ønsker sig til jul & andet:</strong> "${escapeHtml(targetProf.christmasWish)}"</div>`);
  }

  if (hintLines.length) {
    wishEl.innerHTML = hintLines.join("<div style='height:4px;'></div>");
    wishEl.classList.remove("hidden");
  } else {
    wishEl.innerHTML = `<em>${escapeHtml(targetProf.displayName)} har ikke skrevet sine ønsker ind endnu.</em>`;
    wishEl.classList.remove("hidden");
  }

  btn.textContent = "🙈 Skjul navn igen";

  const rect = box.getBoundingClientRect();
  triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);

  let secondsLeft = 14;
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
  subtextEl.textContent = "👀 Pas på sidemanden!";
  btn.textContent = "👁️ Vis hvem jeg er nisse for";
}

// ============================================================================
// PAGE 2: 🎄 MISTÆNKTE & MULIGE (ONLY AUTO-SLIDE THE VERY FIRST TIME!)
// ============================================================================
function populateFinalGuessDropdown() {
  const select = document.getElementById("finalGuessSelect");
  if (!select || !currentUser) return;

  const others = classRoster.filter((n) => n !== currentUser.name);
  select.innerHTML =
    `<option value="">🤔 Jeg er stadig i tvivl (Intet hovedgæt valgt)</option>` +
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
  const isTopGuess = currentUser && currentUser.topGuess === originalName;

  const pos =
    detectiveLayoutMode === "free" && currentUser.positions && currentUser.positions[originalName]
      ? currentUser.positions[originalName]
      : { dx: 0, dy: 0 };

  const statusClass =
    status === "suspect" ? "is-suspect" : status === "excluded" ? "is-excluded" : "";

  return `
    <div
      class="julekugle-item bauble-color-${colorIdx} ${statusClass} ${isTopGuess ? "is-top-guess" : ""}"
      data-person="${escapeHtml(originalName)}"
      data-dx="${pos.dx || 0}"
      data-dy="${pos.dy || 0}"
      style="transform: translate(${pos.dx || 0}px, ${pos.dy || 0}px); animation-delay: ${(index % 12) * 0.025}s;"
    >
      ${
        isTopGuess
          ? `<div style="font-size: 0.66rem; font-weight: 900; background: var(--gold); color: #451a03; padding: 2px 8px; border-radius: 999px; margin-bottom: 4px;">🎯 MIT HOVEDGÆT</div>`
          : ""
      }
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

  document.getElementById("finalGuessSelect").addEventListener("change", (e) => {
    if (!currentUser) return;
    currentUser.topGuess = e.target.value;
    if (currentUser.topGuess) {
      playSound("suspect");
      triggerConfettiBurst();
    } else {
      playSound("pop");
    }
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
    animateAndChangePersonStatus(person, targetStatus, baubleEl);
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

// ONLY AUTO-SLIDE THE VERY FIRST TIME a user excludes/suspects someone!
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

  // Check if this user has already experienced the auto-slide once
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

  const finalGuessBtn = document.getElementById("modalSetFinalGuessBtn");
  if (currentUser.topGuess === person) {
    finalGuessBtn.textContent = "🎯 Valgt som dit officielle Hovedgæt! (Klik for at fjerne)";
    finalGuessBtn.style.background = "rgba(251,191,36,0.22)";
  } else {
    finalGuessBtn.textContent = "🎯 Vælg som mit officielle Hovedgæt til afsløringen!";
    finalGuessBtn.style.background = "";
  }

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
  renderMySavedNotesList();
  closeBaubleModal();
}

// ============================================================================
// PAGE 4: 👤 MIN PROFIL (LOCKED FORNAVN + EDITABLE EFTERNAVN / EMIL KABOM!)
// ============================================================================
function formatDanishTimestamp(isoStr) {
  if (!isoStr) return "";
  try {
    const d = new Date(isoStr);
    return d.toLocaleString("da-DK", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch (_) {
    return isoStr;
  }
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

  // Toggle Emil Kabom rule banner on Profile
  document.getElementById("profileEmilNotice").classList.toggle("hidden", !isEmil);
  document.getElementById("profileStandardNameRow").classList.toggle("hidden", isEmil);

  const regTextEl = document.getElementById("profileRegisteredAtText");
  if (prof.registeredAt) {
    regTextEl.textContent = `✅ Oprettet: ${formatDanishTimestamp(prof.registeredAt)}`;
  } else {
    regTextEl.textContent = "";
  }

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
  const lastName = document.getElementById("profileLastNameInput").value.trim();
  const disp = buildLockedDisplayName(currentUser.name, lastName);
  const nick = document.getElementById("profileNicknameInput").value.trim();
  const initials = getBaubleInitials(disp);

  const previewEl = document.getElementById("profileBaublePreview");
  previewEl.innerHTML = `
    <div class="julekugle-item bauble-color-${selectedProfileColorIdx}" style="cursor: default; width: 150px;">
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

  const isEmil = isEmilPerson(currentUser.name);
  const lastName = isEmil ? "kabom!" : document.getElementById("profileLastNameInput").value.trim();
  const nickname = document.getElementById("profileNicknameInput").value.trim();
  const likesText = document.getElementById("profileLikesInput").value.trim();
  const wishNote = document.getElementById("profileWishInput").value.trim();
  const christmasWish = document.getElementById("profileChristmasWishInput").value.trim();

  await savePublicPersonProfile(currentUser.name, {
    lastName,
    nickname,
    colorIdx: selectedProfileColorIdx,
    likesText,
    wishNote,
    christmasWish
  });

  playSound("suspect");
  triggerConfettiBurst();

  refreshHeaderAndHomeUI();
  renderBaubleArenas();
  populateProfileForm();
  renderStudentDropdown();

  const alertEl = document.getElementById("profileSaveAlert");
  alertEl.textContent = "✨ Din nisseprofil, julekugle-farve og dine ønsker er gemt!";
  alertEl.classList.remove("hidden");
  setTimeout(() => alertEl.classList.add("hidden"), 4000);
}

function renderMySavedNotesList() {
  const container = document.getElementById("mySavedNotesList");
  if (!container || !currentUser) return;

  const entries = Object.entries(currentUser.notes || {}).filter(([, note]) => note && note.trim());

  const guessHtml = currentUser.topGuess
    ? `<div class="challenge-item incoming-hot" style="margin-bottom: 10px;">
         <div>
           <div style="font-size: 0.72rem; font-weight: 900; color: var(--gold-light); text-transform: uppercase;">🎯 Dit officielle Hovedgæt til afsløringen</div>
           <div style="font-size: 1.05rem; font-weight: 900; margin-top: 2px;">${escapeHtml(getDisplayName(currentUser.topGuess))}</div>
         </div>
       </div>`
    : "";

  if (!entries.length) {
    container.innerHTML =
      guessHtml +
      `<div style="padding: 16px; border-radius: 12px; background: rgba(5,14,10,0.45); border: 1px dashed rgba(255,255,255,0.14); color: var(--text-muted); font-size: 0.86rem;">
         Du har ikke skrevet nogen detektiv-noter endnu. Klik på en julekugle under <strong>🎄 Mistænkte</strong> for at skrive spor!
       </div>`;
    return;
  }

  container.innerHTML =
    guessHtml +
    entries
      .map(([person, note]) => {
        const disp = getDisplayName(person);
        const st = getClassmateStatus(person);
        const badge = st === "suspect" ? "⭐ Mistænkt" : st === "excluded" ? "❄️ Udelukket" : "🎄 Mulig";
        return `
          <div class="challenge-item">
            <div>
              <div style="font-size: 0.75rem; font-weight: 800; color: var(--gold-light);">
                ${escapeHtml(disp)} • ${badge}
              </div>
              <div style="font-size: 0.92rem; margin-top: 2px;">
                "📝 ${escapeHtml(note)}"
              </div>
            </div>
          </div>
        `;
      })
      .join("");
}

// ============================================================================
// ADMIN PANEL: ✅ OPRETTELSES-STATUS, 🎉 AFSLØRINGS-SHOW & 📋 GOOGLE SHEETS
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
  const rowsHtml = classRoster
    .map((originalName) => {
      const prof = getPersonProfile(originalName);
      if (prof.onboardingCompleted) registeredCount++;

      const statusBadge = prof.onboardingCompleted
        ? `<span style="background: rgba(16,185,129,0.22); border: 1px solid var(--emerald); color: var(--emerald-light); padding: 4px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 800;">
             ✅ Oprettet: ${escapeHtml(formatDanishTimestamp(prof.registeredAt))}
           </span>`
        : `<span style="background: rgba(251,191,36,0.16); border: 1px solid rgba(251,191,36,0.4); color: var(--gold-light); padding: 4px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 700;">
             ⏳ Mangler at logge ind første gang
           </span>`;

      const detailsLines = [];
      if (prof.likesText) detailsLines.push(`🍫 <strong>Kan lide:</strong> ${escapeHtml(prof.likesText)}`);
      if (prof.wishNote) detailsLines.push(`🎁 <strong>Nisse-ønske:</strong> "${escapeHtml(prof.wishNote)}"`);
      if (prof.christmasWish) detailsLines.push(`🎄 <strong>Juleønske:</strong> "${escapeHtml(prof.christmasWish)}"`);

      return `
        <div class="challenge-item" style="flex-direction: column; align-items: stretch; gap: 6px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
            <div>
              <strong style="font-size: 1rem; color: #fff;">🎅 ${escapeHtml(prof.displayName)}</strong>
              ${prof.displayName !== originalName ? `<span style="font-size: 0.8rem; color: var(--text-muted);"> (${escapeHtml(originalName)})</span>` : ""}
              ${prof.nickname ? `<span style="font-size: 0.8rem; color: var(--gold-light); font-weight: 700;"> • "${escapeHtml(prof.nickname)}"</span>` : ""}
            </div>
            ${statusBadge}
          </div>
          ${
            detailsLines.length
              ? `<div style="font-size: 0.82rem; color: var(--text-muted); background: rgba(255,255,255,0.03); padding: 8px 10px; border-radius: 8px; margin-top: 2px;">
                   ${detailsLines.join(" &nbsp;|&nbsp; ")}
                 </div>`
              : ""
          }
        </div>
      `;
    })
    .join("");

  if (countBadge) {
    countBadge.textContent = `${registeredCount} / ${classRoster.length} oprettet`;
  }
  container.innerHTML = rowsHtml || `<div style="padding: 14px; color: var(--text-muted);">Ingen elever på klasselisten endnu.</div>`;
}

async function renderAdminRevealShowDashboard() {
  const container = document.getElementById("adminRevealNotesContainer");
  if (!container) return;

  container.innerHTML = `<div style="padding: 14px; color: var(--text-muted);">Henter klassens gemte noter og gæt...</div>`;
  const allRevealEntries = await fetchAllRevealNotesForAdmin();

  if (!allRevealEntries.length) {
    container.innerHTML = `
      <div style="padding: 18px; border-radius: 14px; background: rgba(0,0,0,0.3); border: 1px dashed rgba(255,255,255,0.16); color: var(--text-muted); font-size: 0.88rem;">
        Ingen elever har gemt noter eller hovedgæt endnu. Så snart eleverne skriver noter på julekuglerne eller vælger deres hovedgæt, dukker de op her!
      </div>
    `;
    return;
  }

  container.innerHTML = allRevealEntries
    .sort((a, b) => (a.studentName || "").localeCompare(b.studentName || "", "da"))
    .map((entry) => {
      const studentDisp = getDisplayName(entry.studentName);
      const guessDisp = entry.topGuess ? getDisplayName(entry.topGuess) : "Intet hovedgæt valgt endnu";
      const suspectsList = (entry.suspects || []).map((s) => getDisplayName(s));
      const notesEntries = Object.entries(entry.notes || {});

      return `
        <div class="challenge-item" style="flex-direction: column; align-items: stretch; gap: 8px; background: rgba(4,12,9,0.75); border-color: rgba(251,191,36,0.35);">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
            <strong style="font-size: 1.05rem; color: #fff;">🎅 ${escapeHtml(studentDisp)}</strong>
            <span style="background: rgba(251,191,36,0.2); border: 1px solid var(--gold); color: var(--gold-light); padding: 3px 10px; border-radius: 999px; font-size: 0.8rem; font-weight: 800;">
              🎯 Gætter på: ${escapeHtml(guessDisp)}
            </span>
          </div>
          ${
            suspectsList.length
              ? `<div style="font-size: 0.82rem; color: var(--text-muted);">
                   ⭐ Mistænkte på træet: <strong style="color: #fff;">${escapeHtml(suspectsList.join(", "))}</strong>
                 </div>`
              : ""
          }
          ${
            notesEntries.length
              ? `<div style="background: rgba(255,255,255,0.04); border-radius: 10px; padding: 10px 12px; margin-top: 4px;">
                   <div style="font-size: 0.74rem; font-weight: 800; color: var(--gold-light); text-transform: uppercase; margin-bottom: 6px;">
                     📝 ${escapeHtml(studentDisp)}s Detektiv-Noter (${notesEntries.length}):
                   </div>
                   ${notesEntries
                     .map(
                       ([person, note]) => `
                       <div style="font-size: 0.85rem; margin-bottom: 4px;">
                         • Om <strong>${escapeHtml(getDisplayName(person))}</strong>: <em>"${escapeHtml(note)}"</em>
                       </div>
                     `
                     )
                     .join("")}
                 </div>`
              : `<div style="font-size: 0.8rem; color: var(--text-dim);">Ingen tekst-noter skrevet endnu.</div>`
          }
        </div>
      `;
    })
    .join("");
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
function updateSoundButtonLabel() {
  const lbl = document.getElementById("drawerSoundLabel");
  if (lbl) {
    lbl.textContent = isSoundMuted() ? "🔇 Lydeffekter: Fra" : "🔊 Lydeffekter: Til";
  }
}

function attachEventListeners() {
  updateSoundButtonLabel();

  document.getElementById("loginForm").addEventListener("submit", handleLogin);
  document.getElementById("logoutBtn").addEventListener("click", handleLogout);
  document.getElementById("toggleRevealBtn").addEventListener("click", toggleRevealTarget);

  // Burger Drawer Controls
  document.getElementById("openBurgerBtn").addEventListener("click", openBurgerDrawer);
  document.getElementById("closeBurgerBtn").addEventListener("click", closeBurgerDrawer);
  document.getElementById("burgerBackdrop").addEventListener("click", closeBurgerDrawer);

  document.querySelectorAll("[data-drawer-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("slide");
      navigateToPage(btn.getAttribute("data-drawer-nav"));
    });
  });

  document.getElementById("drawerMyNotesBtn").addEventListener("click", () => {
    playSound("slide");
    navigateToPage("profile");
    setTimeout(() => {
      const sec = document.getElementById("myNotesSummarySection");
      if (sec) sec.scrollIntoView({ behavior: "smooth" });
    }, 100);
  });

  document.getElementById("drawerDealsBtn").addEventListener("click", () => {
    playSound("slide");
    navigateToPage("home");
    setTimeout(() => {
      const sec = document.getElementById("supermarketDealsSection");
      if (sec) sec.scrollIntoView({ behavior: "smooth" });
    }, 100);
  });

  document.getElementById("drawerSoundToggleBtn").addEventListener("click", () => {
    toggleSoundMute();
    updateSoundButtonLabel();
  });

  document.getElementById("drawerAdminBtn").addEventListener("click", () => {
    playSound("slide");
    navigateToPage("profile");
    setTimeout(() => {
      const details = document.getElementById("profileAdminDetails");
      if (details) {
        details.open = true;
        details.scrollIntoView({ behavior: "smooth" });
      }
    }, 100);
  });

  // First-time Nissechef setup shortcut on Login View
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

  // Top Header Navigation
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

  // Nissehuset News, Joke & Supermarket Deals
  document.getElementById("nextSantaNewsBtn").addEventListener("click", () => {
    playSound("pop");
    currentNewsIdx = (currentNewsIdx + 1) % SANTA_NEWS_ITEMS.length;
    renderSantaNews();
  });

  document.getElementById("revealJokeBtn").addEventListener("click", () => {
    const punchEl = document.getElementById("santaJokePunchline");
    if (punchEl.classList.contains("hidden")) {
      playSound("suspect");
      punchEl.classList.remove("hidden");
      document.getElementById("revealJokeBtn").textContent = "😄 Skjul svar";
    } else {
      playSound("pop");
      punchEl.classList.add("hidden");
      document.getElementById("revealJokeBtn").textContent = "🥁 Vis svar!";
    }
  });

  document.getElementById("nextJokeBtn").addEventListener("click", () => {
    playSound("pop");
    currentJokeIdx = (currentJokeIdx + 1) % SANTA_JOKES.length;
    renderSantaJoke();
  });

  document.getElementById("randomGiftIdeaBtn").addEventListener("click", handleRandomGiftIdea);

  document.querySelectorAll("[data-deal-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("pop");
      activeDealCategory = btn.getAttribute("data-deal-cat");
      document.querySelectorAll("[data-deal-cat]").forEach((b) =>
        b.classList.toggle("active", b.getAttribute("data-deal-cat") === activeDealCategory)
      );
      renderSupermarketDeals();
    });
  });

  // Detective Category Sub-Tabs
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

  // Bauble Modal
  document.getElementById("closeBaubleModalBtn").addEventListener("click", closeBaubleModal);
  document.getElementById("saveBaubleModalBtn").addEventListener("click", handleSaveBaubleModal);

  document.getElementById("modalSetFinalGuessBtn").addEventListener("click", () => {
    if (!currentUser || !activeModalPerson) return;
    if (currentUser.topGuess === activeModalPerson) {
      currentUser.topGuess = "";
      playSound("pop");
    } else {
      currentUser.topGuess = activeModalPerson;
      playSound("suspect");
      triggerConfettiBurst();
    }
    populateFinalGuessDropdown();
    saveCurrentUserProgress();
    renderBaubleArenas();
    openBaubleModal(activeModalPerson);
  });

  document.querySelectorAll(".modal-status-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!activeModalPerson) return;
      const newStatus = btn.getAttribute("data-set-status");
      const person = activeModalPerson;
      currentUser.notes[person] = document.getElementById("modalNoteTextarea").value.trim();
      closeBaubleModal();
      animateAndChangePersonStatus(person, newStatus, null);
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

  // Profile Form & Reopen Onboarding Wizard button
  document.getElementById("profileForm").addEventListener("submit", handleSaveProfileForm);
  document.getElementById("profileLastNameInput").addEventListener("input", renderProfileBaublePreview);
  document.getElementById("profileNicknameInput").addEventListener("input", renderProfileBaublePreview);
  document.getElementById("reopenOnboardingWizardBtn").addEventListener("click", () => {
    playSound("pop");
    openOnboardingWizard();
  });

  document.querySelectorAll("#profileColorSwatches .color-swatch-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("pop");
      selectedProfileColorIdx = Number(btn.getAttribute("data-color-idx"));
      updateProfileSwatchesUI();
      renderProfileBaublePreview();
    });
  });

  // Onboarding Wizard Step-by-Step Navigation
  document.getElementById("wizNextFrom0Btn").addEventListener("click", () => {
    playSound("slide");
    setWizardStep(1);
  });
  document.getElementById("wizBackFrom1Btn").addEventListener("click", () => {
    playSound("slide");
    setWizardStep(0);
  });
  document.getElementById("wizNextFrom1Btn").addEventListener("click", () => {
    playSound("slide");
    setWizardStep(2);
  });
  document.getElementById("wizBackFrom2Btn").addEventListener("click", () => {
    playSound("slide");
    setWizardStep(1);
  });
  document.getElementById("wizNextFrom2Btn").addEventListener("click", () => {
    playSound("slide");
    setWizardStep(3);
  });
  document.getElementById("wizBackFrom3Btn").addEventListener("click", () => {
    playSound("slide");
    setWizardStep(2);
  });
  document.getElementById("wizFinishBtn").addEventListener("click", handleFinishOnboardingWizard);

  document.querySelectorAll("#wizColorSwatches .color-swatch-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("pop");
      wizardColorIdx = Number(btn.getAttribute("data-wiz-color"));
      updateWizardColorSwatchesUI();
    });
  });

  document.querySelectorAll("#wizLikeChips .like-chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("pop");
      const tag = btn.getAttribute("data-like-tag");
      if (wizardSelectedLikeTags.has(tag)) {
        wizardSelectedLikeTags.delete(tag);
      } else {
        wizardSelectedLikeTags.add(tag);
      }
      updateWizardLikeChipsUI();
    });
  });

  // Admin Panel Tabs: 1. Oprettelses-Status | 2. Afslørings-Show | 3. Google Sheets
  document.getElementById("adminAuthForm").addEventListener("submit", handleAdminUnlock);

  const switchAdminTab = (activeTabId) => {
    playSound("slide");
    const tabs = [
      { btn: "adminTabRegistrationsBtn", panel: "adminRegistrationsPanel", id: "reg" },
      { btn: "adminTabRevealBtn", panel: "adminRevealPanel", id: "reveal" },
      { btn: "adminTabSheetsBtn", panel: "adminSheetsPanel", id: "sheets" }
    ];
    tabs.forEach((t) => {
      document.getElementById(t.btn).classList.toggle("active", t.id === activeTabId);
      document.getElementById(t.panel).classList.toggle("hidden", t.id !== activeTabId);
    });
    if (activeTabId === "reg") renderAdminRegistrationsDashboard();
    if (activeTabId === "reveal") renderAdminRevealShowDashboard();
  };

  document.getElementById("adminTabRegistrationsBtn").addEventListener("click", () => switchAdminTab("reg"));
  document.getElementById("adminTabRevealBtn").addEventListener("click", () => switchAdminTab("reveal"));
  document.getElementById("adminTabSheetsBtn").addEventListener("click", () => switchAdminTab("sheets"));

  document.getElementById("refreshRegistrationsBtn").addEventListener("click", () => {
    playSound("pop");
    renderAdminRegistrationsDashboard();
  });
  document.getElementById("refreshRevealNotesBtn").addEventListener("click", () => {
    playSound("pop");
    renderAdminRevealShowDashboard();
  });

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
