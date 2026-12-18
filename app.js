import * as fbConfigModule from "./firebase-config.js?v=7";
import { initArcadeSystem, refreshArcadeData, openChallengeForPerson } from "./minigames.js?v=44";
import { launchWrappedRevealShow, buildPhoneTakeoverView, extractTokensForViewer } from "./revealShow.js?v=44";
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
} from "./sound.js?v=44";
import {
  AVATAR_SWITCH_COST,
  AVATAR_TYPES,
  AVATAR_COLORS,
  isWilliamPerson,
  SNOWBALL_TIERS,
  SNOWMAN_CATEGORIES,
  getCategoriesForAvatarType,
  SNOWMAN_CATALOG,
  getSantaMarketCatalogItems,
  getCalendarRelicForDay,
  getRelicBuffInfo,
  applyShopConfigOverrides,
  normalizeSnowmanProfile,
  getXpLevelInfo,
  getMaxUnlockedSnowballs,
  getSnowballTierInfo,
  getActiveSnowballsCount,
  getAllCatalogItemsFlat,
  pickRandomLockedItem,
  getTodayDateKey,
  getEffectiveDate,
  getEffectiveMonthDay,
  setSimulatedDateOverride,
  getSimulatedDateOverride,
  getTodaysQuizQuestions,
  renderSnowmanSvg
} from "./snowman.js?v=44";

const fileFirebaseConfig = fbConfigModule.firebaseConfig;
const ADMIN_CODE_HASH =
  fbConfigModule.ADMIN_CODE_HASH ||
  "175f772b5346f52a6fa5f0f48aa5421c82f12e839cbfba6d5bed9a1b512e71a8";
// Salted SHA-256 hash for dedicated 4-digit Admin Control Center login
const ADMIN_PIN_HASH = "14a76a32964a6a8cad3bb93e66b1025b9b8ea1982e488f7559ded238600792aa";
const SESSION_ADMIN_KEY = "nisse_admin_control_session_v1";
let isAdminControlMode = false;
let isSantaTestMode = false;

// ============================================================================
// STATE & STORAGE KEYS
// ============================================================================
const LOCAL_ROSTER_KEY = "nisse_local_roster_v1";
const LOCAL_PROFILES_KEY = "nisse_local_profiles_v1";
const LOCAL_USERS_KEY = "nisse_local_users_v1";
const LOCAL_REVEAL_NOTES_KEY = "nisse_local_reveal_notes_v1";
const LOCAL_CALENDAR_KEY = "nisse_local_calendar_v1";
const LOCAL_TRADES_KEY = "nisse_local_trades_v1";
const LOCAL_VINTED_KEY = "nisse_local_vinted_v1";
const LOCAL_SHOP_STOCK_KEY = "nisse_local_shop_stock_v1";
const LOCAL_SHOP_CONFIG_KEY = "nisse_local_shop_config_v1";
const LOCAL_MESSAGES_KEY = "nisse_local_messages_v1";
const LOCAL_CLASS_CHAT_KEY = "nisse_local_class_chat_v1";
const LOCAL_ACTIVITY_LOG_KEY = "nisse_local_activity_log_v1";
const APP_VERSION_NUMBER = 44;
const WHATS_NEW_SEEN_KEY = "nisse_seen_changelog_v44";
const UPDATE_BANNER_DISMISSED_KEY = "nisse_dismissed_banner_v44";
const SHOW_TOKENS_STORAGE_PREFIX = "nisse_show_tokens_v1_";
const LOCAL_LIVE_REACTIONS_KEY = "nisse_local_live_reactions_v1";
const DAILY_LIMITED_SEEN_PREFIX = "nisse_seen_daily_lim_";
const CHAT_READ_PREFIX = "nisse_chat_read_";
const SANTA_CLASS_SENDER = "__SANTA__";

function buildDefaultSantaMarketConfig() {
  const itemsMap = {};
  getSantaMarketCatalogItems().forEach((it) => {
    itemsMap[it.id] = {
      active: true,
      cost: Number(it.cost) || 200,
      maxStock: Number(it.defaultStock) || 4
    };
  });
  return {
    isOpen: true,
    items: itemsMap,
    sellOffers: []
  };
}

function normalizeSantaMarketConfig(raw) {
  const def = buildDefaultSantaMarketConfig();
  if (!raw || typeof raw !== "object") return def;
  const mergedItems = { ...def.items };
  if (raw.items && typeof raw.items === "object") {
    for (const [id, entry] of Object.entries(raw.items)) {
      if (!mergedItems[id]) continue;
      mergedItems[id] = {
        active: entry.active !== false,
        cost: Math.max(0, Math.floor(Number(entry.cost ?? mergedItems[id].cost) || 0)),
        maxStock: Math.max(0, Math.floor(Number(entry.maxStock ?? mergedItems[id].maxStock) || 0))
      };
    }
  }
  return {
    isOpen: raw.isOpen !== false,
    items: mergedItems,
    sellOffers: Array.isArray(raw.sellOffers) ? raw.sellOffers : []
  };
}

function normalizeRevealSettings(raw) {
  if (!raw || typeof raw !== "object") {
    return { finalGuessOpen: false, pairingsEnc: "", pairingsCount: 0 };
  }
  return {
    finalGuessOpen: Boolean(raw.finalGuessOpen),
    pairingsEnc: typeof raw.pairingsEnc === "string" ? raw.pairingsEnc : "",
    pairingsCount: Math.max(0, Number(raw.pairingsCount) || 0)
  };
}

let shopConfigData = {
  itemOverrides: {},
  figureOverrides: {},
  customItems: [],
  santaMarket: buildDefaultSantaMarketConfig(),
  revealSettings: { finalGuessOpen: false, pairingsEnc: "", pairingsCount: 0 },
  liveShowState: null
};
let lastPhoneTakeoverPulseTs = 0;
let shopConfigUnsub = null;
let myRevealNoteEntry = null;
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
  await Promise.all([loadClassRosterAndProfiles(), loadCalendarDays(), loadShopConfig()]);
  await restoreSessionIfAvailable();
}

function applyLoadedShopConfigDoc(d) {
  shopConfigData = {
    itemOverrides: d.itemOverrides || {},
    figureOverrides: d.figureOverrides || {},
    customItems: Array.isArray(d.customItems) ? d.customItems : [],
    santaMarket: normalizeSantaMarketConfig(d.santaMarket),
    revealSettings: normalizeRevealSettings(d.revealSettings),
    liveShowState: d.liveShowState && typeof d.liveShowState === "object" ? d.liveShowState : null
  };
  applyShopConfigOverrides(shopConfigData);
  updateAdminTakeoverStatusUI();
}

async function loadShopConfig() {
  try {
    if (isFirebaseConnected) {
      const { doc, getDoc } = firestoreApi;
      const snap = await getDoc(doc(db, "nisse_meta", "shop_config"));
      if (snap.exists()) {
        applyLoadedShopConfigDoc(snap.data() || {});
      } else {
        applyLoadedShopConfigDoc({});
      }
    } else {
      const raw = localStorage.getItem(LOCAL_SHOP_CONFIG_KEY);
      applyLoadedShopConfigDoc(raw ? JSON.parse(raw) : {});
    }
  } catch (e) {
    console.warn("Kunne ikke hente shop_config:", e);
    applyShopConfigOverrides(shopConfigData);
  }
}

function subscribeToShopConfig() {
  if (!isFirebaseConnected || shopConfigUnsub) return;
  try {
    const { doc, onSnapshot } = firestoreApi;
    shopConfigUnsub = onSnapshot(doc(db, "nisse_meta", "shop_config"), (snap) => {
      if (snap.exists()) {
        applyLoadedShopConfigDoc(snap.data() || {});
        refreshFinalGuessStudentUI();
        applyStudentPhoneTakeover(shopConfigData.liveShowState);
        if (currentMainPage === "shop") {
          renderShopSantaMarketSection();
          renderShopCarousel();
          renderShopLimitedSection();
          renderExclusiveFiguresShowcase();
          renderShopCatalog();
        }
        if (isAdminControlMode) {
          renderAdminSantaHub();
          renderAdminRevealShowDashboard();
        }
      }
    });
  } catch (e) {
    console.warn("Kunne ikke abonnere på shop_config:", e);
  }
}

async function saveShopConfig(nextCfg) {
  shopConfigData = {
    itemOverrides: nextCfg.itemOverrides || {},
    figureOverrides: nextCfg.figureOverrides || {},
    customItems: Array.isArray(nextCfg.customItems) ? nextCfg.customItems : [],
    santaMarket: normalizeSantaMarketConfig(nextCfg.santaMarket || shopConfigData.santaMarket),
    revealSettings: normalizeRevealSettings(nextCfg.revealSettings || shopConfigData.revealSettings),
    liveShowState: nextCfg.liveShowState !== undefined ? nextCfg.liveShowState : shopConfigData.liveShowState
  };
  applyShopConfigOverrides(shopConfigData);

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "shop_config"), {
      ...shopConfigData,
      updatedAt: new Date().toISOString()
    });
  } else {
    localStorage.setItem(LOCAL_SHOP_CONFIG_KEY, JSON.stringify(shopConfigData));
  }

  refreshFinalGuessStudentUI();
  renderShopSantaMarketSection();
  renderShopCarousel();
  renderShopLimitedSection();
  renderExclusiveFiguresShowcase();
  renderShopCatalog();
  renderSnowmanStudio();
}

function updateAdminTakeoverStatusUI() {
  const el = document.getElementById("adminTakeoverLiveStatus");
  if (!el) return;
  const st = shopConfigData.liveShowState;
  if (st && st.active && !st.isTest) {
    el.innerHTML = `<span style="color: #fb7185; font-weight: 800;">🔴 LIVE NU!</span> Elevernes telefoner er overtaget (${escapeHtml(st.phase || "show")}${st.subjectDisplay ? ` • ${escapeHtml(st.subjectDisplay)}` : ""})`;
  } else {
    el.innerHTML = `📱 Telefon-overtagelse: <span style="color: var(--emerald-light);">Klar</span> (overtager elevernes skærme når det rigtige show starter)`;
  }
}

async function publishLiveShowState(stateObj) {
  const clean = stateObj && typeof stateObj === "object" ? stateObj : { active: false, pulseTs: Date.now() };
  shopConfigData.liveShowState = clean;
  updateAdminTakeoverStatusUI();
  try {
    if (isFirebaseConnected) {
      const { doc, setDoc } = firestoreApi;
      await setDoc(
        doc(db, "nisse_meta", "shop_config"),
        { liveShowState: clean, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    } else {
      localStorage.setItem(LOCAL_SHOP_CONFIG_KEY, JSON.stringify(shopConfigData));
    }
  } catch (e) {
    console.warn("Kunne ikke udsende liveShowState:", e);
  }
}

// Unified Haptic Feedback: Android navigator.vibrate + iOS Safari 17.4+/18+ Taptic Switch Engine!
function triggerPhoneHaptic(pattern = [35], fromUserTap = false) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch (_) {}
  if (fromUserTap) {
    try {
      const lbl = document.getElementById("iosHapticProxyLabel");
      if (lbl) lbl.click();
    } catch (_) {}
  }
}

let lastReactionNetSentMs = 0;

function spawnPhoneReactionBurst(kind = "clap", emoji = "👏") {
  const layer = document.getElementById("phoneTakeoverFloatLayer");
  const extrasMap = {
    clap: ["👏", "🙌", "✨"],
    confetti: ["🎊", "🎉", "✨"],
    laugh: ["😂", "🤣", "😆"],
    cry: ["😭", "💧", "🥹"],
    shock: ["😱", "🤯", "👀"],
    fire: ["🔥", "⚡", "💥"],
    heart: ["❤️", "💖", "🎄"]
  };
  const pool = extrasMap[kind] || [emoji || "👏", "✨", "🎉"];
  if (layer) {
    for (let i = 0; i < 6; i++) {
      const sp = document.createElement("span");
      sp.className = "pt-float-emoji";
      sp.textContent = i === 0 ? emoji || pool[0] : pool[i % pool.length];
      sp.style.left = `${12 + Math.random() * 76}%`;
      sp.style.animationDelay = `${i * 52}ms`;
      layer.appendChild(sp);
      setTimeout(() => sp.remove(), 1700);
    }
  }
  if (kind === "confetti") {
    triggerConfettiBurst(window.innerWidth / 2, window.innerHeight * 0.65);
  }
  playSound("pop");
  triggerPhoneHaptic(kind === "confetti" || kind === "fire" ? [45, 25, 65] : [35], true);

  // Send live up to the Big Projector Screen via Firestore (zero new rules needed — reuses nisse_meta!)
  const now = Date.now();
  if (now - lastReactionNetSentMs < 220) return;
  lastReactionNetSentMs = now;

  const senderKey = (currentUser?.name || "elev").replace(/[.~*/[\]]/g, "_");
  const senderDisplay = currentUser?.name ? getDisplayName(currentUser.name) : "Elev";
  const evt = {
    id: `${now}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    emoji: emoji || pool[0],
    sender: senderDisplay,
    ts: now
  };

  if (isFirebaseConnected) {
    try {
      const { doc, setDoc } = firestoreApi;
      setDoc(
        doc(db, "nisse_meta", "live_reactions"),
        { feed: { [senderKey]: evt }, updatedAt: new Date(now).toISOString() },
        { merge: true }
      ).catch(() => {});
    } catch (_) {}
  } else {
    try {
      localStorage.setItem(LOCAL_LIVE_REACTIONS_KEY, JSON.stringify(evt));
    } catch (_) {}
  }
}

function subscribeToLiveShowReactions(onReaction) {
  const seenIds = new Set();
  const startedAt = Date.now() - 1500;

  if (isFirebaseConnected) {
    try {
      const { doc, onSnapshot } = firestoreApi;
      const unsub = onSnapshot(doc(db, "nisse_meta", "live_reactions"), (snap) => {
        if (!snap.exists()) return;
        const feed = snap.data()?.feed || {};
        Object.values(feed).forEach((evt) => {
          if (!evt || !evt.id || seenIds.has(evt.id)) return;
          if ((Number(evt.ts) || 0) < startedAt) {
            seenIds.add(evt.id);
            return;
          }
          seenIds.add(evt.id);
          onReaction(evt);
        });
      });
      return unsub;
    } catch (_) {
      return () => {};
    }
  }

  const onStorage = (ev) => {
    if (ev.key !== LOCAL_LIVE_REACTIONS_KEY || !ev.newValue) return;
    try {
      const evt = JSON.parse(ev.newValue);
      if (evt && evt.id && !seenIds.has(evt.id)) {
        seenIds.add(evt.id);
        onReaction(evt);
      }
    } catch (_) {}
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

function getMyShowTokensStorageKey() {
  return currentUser?.name ? `${SHOW_TOKENS_STORAGE_PREFIX}${currentUser.name}` : "";
}

function getMyShowTokens() {
  const k = getMyShowTokensStorageKey();
  if (!k) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(k) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function addMyShowTokens(incoming) {
  const k = getMyShowTokensStorageKey();
  if (!k || !Array.isArray(incoming) || !incoming.length) return [];
  const existing = getMyShowTokens();
  const added = [];
  incoming.forEach((tok) => {
    if (!tok || !tok.id) return;
    if (!existing.some((x) => x.id === tok.id)) {
      const clean = {
        id: String(tok.id),
        icon: String(tok.icon || "🪙"),
        title: String(tok.title || "Pris"),
        sub: String(tok.sub || ""),
        tone: String(tok.tone || "gold"),
        kind: String(tok.kind || "award"),
        caughtAt: Date.now()
      };
      existing.push(clean);
      added.push(clean);
    }
  });
  if (added.length) {
    try {
      localStorage.setItem(k, JSON.stringify(existing.slice(-24)));
    } catch (_) {}
  }
  return added;
}

function spawnPhoneIncomingTokenDrop(tok) {
  const layer = document.getElementById("phoneTokenDropLayer");
  const overlay = document.getElementById("phoneTakeoverOverlay");
  const topPortal = document.getElementById("phoneTopPortalFlash");
  if (!layer || !tok) return;

  // 1) Top-bezel glowing portal flash + SWUM! as the coin drops straight down from the big screen into the phone!
  if (topPortal) {
    topPortal.className = `pt-top-portal-flash tone-${tok.tone || "gold"} is-flashing`;
    setTimeout(() => topPortal.classList.remove("is-flashing"), 720);
  }
  playSound("swum");

  const el = document.createElement("div");
  el.className = `pt-incoming-token tone-${tok.tone || "gold"}`;
  el.innerHTML = `
    <div class="pt-coin-shockwave" aria-hidden="true"></div>
    <div class="pt-incoming-medallion">
      <span class="bs-token-sheen" aria-hidden="true"></span>
      <span class="pt-incoming-ico">${tok.icon || "🪙"}</span>
    </div>
    <div class="pt-kaching-tag">✨ KA-CHING!</div>
    <div class="pt-incoming-title">${escapeHtml(tok.title || "Pris")}</div>
  `;
  layer.appendChild(el);

  // 2) At +205ms (EXACT IMPACT MOMENT!): SHAKE THE ENTIRE PHONE SCREEN + KA-CHING! + HEAVY HAPTIC BUZZ!
  setTimeout(() => {
    playSound("kaching");
    if (overlay) {
      overlay.classList.remove("pt-impact-shake");
      void overlay.offsetWidth;
      overlay.classList.add("pt-impact-shake");
      setTimeout(() => overlay.classList.remove("pt-impact-shake"), 540);
    }
    triggerPhoneHaptic([95, 28, 60, 25, 175], false);
  }, 205);

  // 3) At +1520ms: Coin snaps into the trophy dock -> reveal & bounce dock!
  setTimeout(() => {
    renderPhoneTokenDock();
    const dock = document.getElementById("phoneTokenDock");
    if (dock) {
      dock.classList.remove("pt-dock-catch-bounce");
      void dock.offsetWidth;
      dock.classList.add("pt-dock-catch-bounce");
    }
  }, 1520);

  setTimeout(() => el.remove(), 2250);
}

let selectedPhoneTokenId = "";

function renderPhoneTokenDock() {
  const dock = document.getElementById("phoneTokenDock");
  const detailBar = document.getElementById("phoneTokenDetailBar");
  if (!dock) return;
  const tokens = getMyShowTokens();
  if (!tokens.length) {
    dock.classList.add("hidden");
    detailBar?.classList.add("hidden");
    return;
  }
  dock.classList.remove("hidden");
  dock.innerHTML = `
    <div class="pt-dock-header">🪙 Dine Show-Tokens (${tokens.length}) • Tryk på en for at se</div>
    <div class="pt-dock-coins">
      ${tokens
        .map(
          (t) => `
          <button type="button" class="pt-dock-coin tone-${escapeHtml(t.tone || "gold")} ${selectedPhoneTokenId === t.id ? "selected" : ""}" data-show-token-id="${escapeHtml(t.id)}" title="${escapeHtml(t.title)}">
            <span class="pt-coin-ico">${t.icon}</span>
            <span class="pt-coin-lbl">${escapeHtml(t.title)}</span>
          </button>
        `
        )
        .join("")}
    </div>
  `;

  if (detailBar) {
    const activeTok = tokens.find((t) => t.id === selectedPhoneTokenId) || null;
    if (activeTok) {
      detailBar.classList.remove("hidden");
      detailBar.innerHTML = `<strong>${activeTok.icon} ${escapeHtml(activeTok.title)}</strong> — ${escapeHtml(activeTok.sub || "Fanget live i Afslørings-Showet!")}`;
    } else {
      detailBar.classList.add("hidden");
    }
  }
}

function renderHomeShowTokensStrip() {
  const el = document.getElementById("homeShowTokensStrip");
  if (!el) return;
  const tokens = getMyShowTokens();
  if (!tokens.length || !currentUser) {
    el.classList.add("hidden");
    return;
  }
  el.classList.remove("hidden");
  el.innerHTML = `
    <div class="home-tokens-head">
      <div>
        <span class="kicker-label" style="color: #fde047; margin-bottom: 2px;">🪙 Fanget Live I Afslørings-Showet</span>
        <h3 style="font-size: 1.08rem; color: #fff; margin: 0;">Dine Show-Tokens & Priser (${tokens.length})</h3>
      </div>
    </div>
    <div class="home-tokens-grid">
      ${tokens
        .map(
          (t) => `
          <div class="home-token-card tone-${escapeHtml(t.tone || "gold")}">
            <div class="home-token-coin">${t.icon}</div>
            <div class="home-token-copy">
              <strong>${escapeHtml(t.title)}</strong>
              <span>${escapeHtml(t.sub || "")}</span>
            </div>
          </div>
        `
        )
        .join("")}
    </div>
  `;
}

function applyStudentPhoneTakeover(liveState) {
  const overlay = document.getElementById("phoneTakeoverOverlay");
  const card = document.getElementById("phoneTakeoverCard");
  if (!overlay || !card) return;

  const shouldTakeOver = Boolean(
    liveState &&
      liveState.active === true &&
      !liveState.isTest &&
      currentUser &&
      !isAdminControlMode &&
      !isSantaTestMode
  );

  if (!shouldTakeOver) {
    overlay.classList.add("hidden");
    renderHomeShowTokensStrip();
    return;
  }

  // Catch any new tokens dropped specifically for this student — synced to the EXACT moment the coin exits the big screen!
  const incomingForMe = extractTokensForViewer(liveState, currentUser.name);
  const newlyAdded = addMyShowTokens(incomingForMe);
  if (newlyAdded.length) {
    selectedPhoneTokenId = newlyAdded[newlyAdded.length - 1].id;
    const netLagMs = Math.min(360, Math.max(0, Date.now() - (Number(liveState.pulseTs) || Date.now())));
    newlyAdded.forEach((tok, idx) => {
      const rawTok = incomingForMe.find((r) => r.id === tok.id);
      const targetDelay = Number(rawTok?.dropDelayMs) || 880;
      const waitMs = Math.max(120, targetDelay - netLagMs) + idx * 420;
      setTimeout(() => spawnPhoneIncomingTokenDrop(tok), waitMs);
    });
    renderHomeShowTokensStrip();
  } else {
    renderPhoneTokenDock();
  }

  const view = buildPhoneTakeoverView(liveState, {
    viewerName: currentUser.name,
    viewerDisplay: getDisplayName(currentUser.name),
    viewerTargetName: currentUser.targetName || "",
    isObserver: isCurrentUserObserver()
  });

  card.className = `phone-takeover-card ${view.themeCls} ${view.pulse ? "pt-pulse" : ""}`;
  const badgeEl = document.getElementById("phoneTakeoverBadge");
  const emojiEl = document.getElementById("phoneTakeoverEmoji");
  const headEl = document.getElementById("phoneTakeoverHeadline");
  const subEl = document.getElementById("phoneTakeoverSubline");
  const cheerWrap = document.getElementById("phoneTakeoverCheerWrap");

  if (badgeEl) badgeEl.textContent = view.badge || "🎬 LIVE";
  if (emojiEl) emojiEl.textContent = view.emoji || "🎄";
  if (headEl) headEl.textContent = view.headline || "Kig op på storskærmen!";
  if (subEl) subEl.textContent = view.subline || "";
  if (cheerWrap) cheerWrap.classList.remove("hidden");

  overlay.classList.remove("hidden");

  const ts = Number(liveState.pulseTs) || 0;
  if (ts && ts !== lastPhoneTakeoverPulseTs) {
    lastPhoneTakeoverPulseTs = ts;
    const phaseAnimMap = {
      intro: "pt-anim-zoom",
      spotlight: "pt-anim-zoom",
      gifts: "pt-anim-unbox",
      words: "pt-anim-tilt",
      wish: "pt-anim-float",
      guess: "pt-anim-lockon",
      drumroll: "pt-anim-lockon",
      reveal: "pt-anim-explode",
      egg_spotlight: "pt-anim-bounce",
      egg_reveal: "pt-anim-bounce",
      finale: "pt-anim-explode"
    };
    const chosenAnim = phaseAnimMap[liveState.phase] || "pt-phase-enter";
    card.classList.remove("pt-phase-enter", "pt-anim-zoom", "pt-anim-unbox", "pt-anim-tilt", "pt-anim-float", "pt-anim-lockon", "pt-anim-explode", "pt-anim-bounce");
    void card.offsetWidth;
    card.classList.add(chosenAnim);
    if (view.vibrate) triggerPhoneHaptic(view.vibrate, false);
    if (view.confetti) {
      triggerConfettiBurst(window.innerWidth / 2, window.innerHeight * 0.35);
      playSound("win");
    } else if (liveState.phase === "drumroll") {
      playSound("suspect");
    } else if (!newlyAdded.length) {
      playSound("pop");
    }
  }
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
  const customFirst = typeof prof.customFirstName === "string" && prof.customFirstName.trim() ? prof.customFirstName.trim() : "";
  const hasAdminOverride = Boolean(prof.adminOverrideName || customFirst);
  const firstName = customFirst || extractFirstName(originalName);
  const lastName = hasAdminOverride
    ? prof.lastName !== undefined
      ? prof.lastName
      : ""
    : isEmil
    ? "kabom!"
    : prof.lastName !== undefined
    ? prof.lastName
    : extractInitialLastName(originalName);
  const displayName = hasAdminOverride
    ? lastName
      ? `${firstName} ${lastName}`.trim()
      : firstName
    : buildLockedDisplayName(originalName, lastName);

  return {
    firstName,
    lastName,
    customFirstName: customFirst,
    adminOverrideName: Boolean(prof.adminOverrideName),
    displayName,
    nickname: prof.nickname || "",
    colorIdx: prof.colorIdx !== undefined ? Number(prof.colorIdx) : defaultIdx,
    likesText: prof.likesText || "",
    likeTags: Array.isArray(prof.likeTags) ? prof.likeTags : [],
    wishNote: prof.wishNote || "",
    christmasWish: prof.christmasWish || "",
    onboardingCompleted: Boolean(prof.onboardingCompleted),
    isObserver: Boolean(prof.isObserver),
    registeredAt: prof.registeredAt || null,
    lastLoginAt: prof.lastLoginAt || null,
    lastSeenAt: prof.lastSeenAt || prof.lastLoginAt || prof.registeredAt || null,
    forceLogoutAt: prof.forceLogoutAt || 0,
    updatedAt: prof.updatedAt || null,
    snowman: normalizeSnowmanProfile(prof.snowman)
  };
}

function isPersonObserver(originalName) {
  if (!originalName) return false;
  return Boolean(classProfiles[originalName]?.isObserver);
}

function isCurrentUserObserver() {
  if (!currentUser) return false;
  return isPersonObserver(currentUser.name) || currentUser.targetName === "__OBSERVER__";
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
  const excluded = Object.entries(currentUser.statuses || {}).filter(([, st]) => st === "excluded").map(([p]) => p);
  const nonEmptyNotes = {};
  Object.entries(currentUser.notes || {}).forEach(([p, n]) => { if (n && n.trim()) nonEmptyNotes[p] = n.trim(); });

  const nowIso = new Date().toISOString();
  const prevHistory = (myRevealNoteEntry && typeof myRevealNoteEntry.guessHistory === "object" && myRevealNoteEntry.guessHistory) || {};
  const nextHistory = { ...prevHistory };
  if (currentUser.topGuess && !nextHistory[currentUser.topGuess]) {
    nextHistory[currentUser.topGuess] = nowIso;
  }

  const revealEntry = {
    studentName: currentUser.name,
    topGuess: currentUser.topGuess || "",
    guessHistory: nextHistory,
    suspects,
    excluded,
    notes: nonEmptyNotes,
    updatedAt: nowIso
  };
  myRevealNoteEntry = { ...(myRevealNoteEntry || {}), ...revealEntry };

  if (isFirebaseConnected) {
    try {
      const { doc, setDoc } = firestoreApi;
      await setDoc(doc(db, "nisse_reveal_notes", currentUser.name), revealEntry, { merge: true });
    } catch (_) {}
  } else {
    const raw = localStorage.getItem(LOCAL_REVEAL_NOTES_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[currentUser.name] = { ...(map[currentUser.name] || {}), ...revealEntry };
    localStorage.setItem(LOCAL_REVEAL_NOTES_KEY, JSON.stringify(map));
  }
}

async function loadMyRevealNoteEntry() {
  if (!currentUser) {
    myRevealNoteEntry = null;
    return null;
  }
  try {
    if (isFirebaseConnected) {
      const { doc, getDoc } = firestoreApi;
      const snap = await getDoc(doc(db, "nisse_reveal_notes", currentUser.name));
      myRevealNoteEntry = snap.exists() ? snap.data() : null;
    } else {
      const raw = localStorage.getItem(LOCAL_REVEAL_NOTES_KEY);
      const map = raw ? JSON.parse(raw) : {};
      myRevealNoteEntry = map[currentUser.name] || null;
    }
  } catch (_) {
    myRevealNoteEntry = null;
  }
  refreshFinalGuessStudentUI();
  return myRevealNoteEntry;
}

async function deriveAdminPairingsKey() {
  const mat = new TextEncoder().encode(`nisse_reveal_wrapped_${ADMIN_PIN_HASH}`);
  const hash = await crypto.subtle.digest("SHA-256", mat);
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function encryptAdminPairingsMap(recipientToSantaMap) {
  const key = await deriveAdminPairingsKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(recipientToSantaMap));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
  const packed = new Uint8Array(iv.length + ct.byteLength);
  packed.set(iv, 0);
  packed.set(new Uint8Array(ct), iv.length);
  return "enc1:" + btoa(String.fromCharCode(...packed));
}

async function decryptAdminPairingsMap(encStr) {
  if (!encStr || typeof encStr !== "string" || !encStr.startsWith("enc1:")) return {};
  try {
    const key = await deriveAdminPairingsKey();
    const bin = atob(encStr.slice(5));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const iv = bytes.slice(0, 12);
    const ct = bytes.slice(12);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
    const parsed = JSON.parse(new TextDecoder().decode(pt));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_) {
    return {};
  }
}

async function saveAdminPairingsFromRows(rows) {
  // rows: [{ name: santaName, targetName: recipientName }, ...]
  const map = {};
  (rows || []).forEach((r) => {
    const santa = String(r.name || "").trim();
    const rec = String(r.targetName || "").trim();
    if (santa && rec && rec !== "__OBSERVER__") {
      map[rec] = santa;
    }
  });
  const count = Object.keys(map).length;
  const pairingsEnc = count > 0 ? await encryptAdminPairingsMap(map) : "";
  await saveShopConfig({
    ...shopConfigData,
    revealSettings: {
      ...normalizeRevealSettings(shopConfigData.revealSettings),
      pairingsEnc,
      pairingsCount: count
    }
  });
  return { map, count };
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

let presenceHeartbeatTimer = null;
let lastPresenceWriteMs = 0;

// ============================================================================
// LIVE SERVER- & AKTIVITETSLOG (GEMMES ATOMISK I nisse_meta/activity_log!)
// ============================================================================
let adminActivityLog = [];
let adminLogUnsub = null;
let adminLogFilterCat = "all";
let adminLogSearchQuery = "";

async function logServerActivity(category, actor, message) {
  if (isSantaTestMode) return;
  const nowMs = Date.now();
  const entry = {
    id: `ev_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    ts: nowMs,
    iso: new Date(nowMs).toISOString(),
    cat: String(category || "system"),
    actor: String(actor || "System"),
    msg: String(message || "")
  };

  try {
    if (isFirebaseConnected && firestoreApi?.arrayUnion) {
      const { doc, setDoc, arrayUnion } = firestoreApi;
      await setDoc(
        doc(db, "nisse_meta", "activity_log"),
        { events: arrayUnion(entry), updatedAt: entry.iso },
        { merge: true }
      );
    } else {
      const raw = localStorage.getItem(LOCAL_ACTIVITY_LOG_KEY);
      const list = raw ? JSON.parse(raw) : [];
      list.push(entry);
      const trimmed = list.slice(-250);
      localStorage.setItem(LOCAL_ACTIVITY_LOG_KEY, JSON.stringify(trimmed));
      adminActivityLog = trimmed;
      if (isAdminControlMode) renderAdminActivityLog();
    }
  } catch (_) {}
}

function unsubscribeAdminActivityLog() {
  if (adminLogUnsub) {
    try { adminLogUnsub(); } catch (_) {}
    adminLogUnsub = null;
  }
}

function subscribeToAdminActivityLog() {
  if (isFirebaseConnected) {
    if (adminLogUnsub) return;
    try {
      const { doc, onSnapshot, setDoc } = firestoreApi;
      adminLogUnsub = onSnapshot(doc(db, "nisse_meta", "activity_log"), (snap) => {
        const events = snap.exists() && Array.isArray(snap.data()?.events) ? snap.data().events : [];
        adminActivityLog = [...events].sort((a, b) => (b.ts || 0) - (a.ts || 0));
        renderAdminActivityLog();

        // Keep Firestore document lean & fast (auto-trim when > 320 events)
        if (events.length > 320) {
          const keep = [...events].sort((a, b) => (a.ts || 0) - (b.ts || 0)).slice(-220);
          setDoc(doc(db, "nisse_meta", "activity_log"), { events: keep, updatedAt: new Date().toISOString() }).catch(() => {});
        }
      });
    } catch (e) {
      console.warn("Kunne ikke abonnere på aktivitetslog:", e);
    }
  } else {
    try {
      const raw = localStorage.getItem(LOCAL_ACTIVITY_LOG_KEY);
      const events = raw ? JSON.parse(raw) : [];
      adminActivityLog = [...events].sort((a, b) => (b.ts || 0) - (a.ts || 0));
    } catch (_) {
      adminActivityLog = [];
    }
    renderAdminActivityLog();
  }
}

async function clearAdminActivityLog() {
  adminActivityLog = [];
  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "activity_log"), { events: [], updatedAt: new Date().toISOString() });
  } else {
    localStorage.setItem(LOCAL_ACTIVITY_LOG_KEY, JSON.stringify([]));
  }
  renderAdminActivityLog();
}

function renderAdminActivityLog() {
  const listEl = document.getElementById("adminLogList");
  const badgeEl = document.getElementById("adminLogCountBadge");
  if (!listEl) return;

  const q = adminLogSearchQuery.trim().toLowerCase();
  const filtered = adminActivityLog.filter((ev) => {
    if (adminLogFilterCat !== "all" && ev.cat !== adminLogFilterCat) return false;
    if (!q) return true;
    return (
      String(ev.actor || "").toLowerCase().includes(q) ||
      String(ev.msg || "").toLowerCase().includes(q) ||
      String(ev.cat || "").toLowerCase().includes(q)
    );
  });

  if (badgeEl) {
    badgeEl.textContent =
      filtered.length === adminActivityLog.length
        ? `${adminActivityLog.length} hændelser`
        : `${filtered.length} af ${adminActivityLog.length} hændelser`;
  }

  if (!filtered.length) {
    listEl.innerHTML = `
      <div style="text-align: center; padding: 28px 14px; color: var(--text-muted); font-size: 0.86rem;">
        ${adminActivityLog.length ? "Ingen log-hændelser matcher din søgning." : "Ingen hændelser logget endnu — så snart elever spiller, køber, åbner låger eller logger ind, tikker det ind her live!"}
      </div>
    `;
    return;
  }

  const catStyles = {
    game: { label: "SPIL", color: "#34d399", bg: "rgba(16,185,129,0.16)", border: "rgba(52,211,153,0.45)" },
    shop: { label: "SHOP", color: "#fde68a", bg: "rgba(245,158,11,0.16)", border: "rgba(250,204,21,0.45)" },
    calendar: { label: "KALENDER", color: "#fb7185", bg: "rgba(244,63,94,0.16)", border: "rgba(251,113,133,0.45)" },
    auth: { label: "LOGIN", color: "#bae6fd", bg: "rgba(56,189,248,0.16)", border: "rgba(56,189,248,0.45)" },
    chat: { label: "CHAT", color: "#d8b4fe", bg: "rgba(168,85,247,0.16)", border: "rgba(192,132,252,0.45)" },
    admin: { label: "ADMIN", color: "#f9a8d4", bg: "rgba(236,72,153,0.16)", border: "rgba(244,114,182,0.45)" }
  };

  listEl.innerHTML = filtered
    .slice(0, 200)
    .map((ev) => {
      const st = catStyles[ev.cat] || catStyles.auth;
      const timeStr = ev.iso ? formatDanishTimestamp(ev.iso) : "";
      return `
        <div class="hairline-row" style="gap: 10px; align-items: flex-start; padding: 10px 4px;">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 155px;">
            <span style="font-size: 0.72rem; color: var(--text-dim); font-variant-numeric: tabular-nums; min-width: 92px;">${escapeHtml(timeStr)}</span>
            <span style="font-size: 0.65rem; font-weight: 900; letter-spacing: 0.05em; padding: 2px 7px; border-radius: 999px; background: ${st.bg}; border: 1px solid ${st.border}; color: ${st.color};">${st.label}</span>
          </div>
          <div style="flex: 1; font-size: 0.85rem; color: var(--text-main); line-height: 1.45;">
            ${escapeHtml(ev.msg)}
          </div>
        </div>
      `;
    })
    .join("");
}

async function recordUserPresence(isLogin = false) {
  if (!currentUser || isSantaTestMode || isAdminControlMode) return;
  const nowMs = Date.now();
  if (!isLogin && nowMs - lastPresenceWriteMs < 45000) return;
  lastPresenceWriteMs = nowMs;

  const nowIso = new Date(nowMs).toISOString();
  const originalName = currentUser.name;
  const existing = classProfiles[originalName] || {};
  const merged = {
    ...existing,
    lastSeenAt: nowIso,
    ...(isLogin ? { lastLoginAt: nowIso } : {})
  };
  classProfiles[originalName] = merged;

  try {
    if (isFirebaseConnected) {
      const { doc, setDoc } = firestoreApi;
      const patch = isLogin ? { lastSeenAt: nowIso, lastLoginAt: nowIso } : { lastSeenAt: nowIso };
      await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [originalName]: patch } }, { merge: true });
    } else {
      localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
    }
  } catch (_) {}
  if (isLogin) {
    logServerActivity("auth", originalName, `${getDisplayName(originalName)} loggede ind i Nissehuset`);
  }
}

function startPresenceHeartbeat() {
  stopPresenceHeartbeat();
  if (!currentUser || isSantaTestMode) return;
  recordUserPresence(true);
  presenceHeartbeatTimer = setInterval(() => {
    if (currentUser && !isSantaTestMode && !document.hidden) {
      recordUserPresence(false);
    }
  }, 120000);
}

function stopPresenceHeartbeat() {
  if (presenceHeartbeatTimer) {
    clearInterval(presenceHeartbeatTimer);
    presenceHeartbeatTimer = null;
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
    lastSeenAt: nowIso,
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
    isObserver: Boolean(classProfiles[originalName]?.isObserver),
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

  // Also store encrypted recipient -> realNisse pairing map for the Afslørings-Show!
  try {
    await saveAdminPairingsFromRows(rows);
  } catch (_) {}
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
  stopPresenceHeartbeat();
  unsubscribeChats();
  currentUser = null;
  isAdminControlMode = false;
  sessionStorage.removeItem(SESSION_USER_KEY);
  sessionStorage.removeItem(SESSION_ADMIN_KEY);
  hideTargetName();
  document.getElementById("appNavbar").classList.add("hidden");
  document.getElementById("mobileBottomNav")?.classList.add("hidden");
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("onboardingModal").classList.add("hidden");
  document.getElementById("whatsNewModal")?.classList.add("hidden");
  document.getElementById("dailyLimitedModal")?.classList.add("hidden");
  document.getElementById("liveNotifyToast")?.classList.add("hidden");
  document.getElementById("loginView").classList.remove("hidden");
}

async function enterAdminControlCenter(unlocked = false) {
  isAdminControlMode = true;
  isSantaTestMode = false;
  setSimulatedDateOverride(null);
  document.getElementById("santaTestBanner")?.classList.add("hidden");
  document.getElementById("phoneTakeoverOverlay")?.classList.add("hidden");
  closeBurgerDrawer();
  document.getElementById("loginView").classList.add("hidden");
  document.getElementById("appNavbar").classList.add("hidden");
  document.getElementById("mobileBottomNav")?.classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");

  ["pageHome", "pageCalendar", "pageDetective", "pageArcade", "pageCustomize", "pageShop", "pageTrade", "pageChat", "pageProfile"].forEach((id) => {
    document.getElementById(id)?.classList.add("hidden");
  });
  document.getElementById("pageAdminCenter")?.classList.remove("hidden");
  try {
    if (history.state?.nissePage !== "admin") {
      history.pushState({ nissePage: "admin" }, "", "#admin");
    }
  } catch (_) {}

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
  unsubscribeAdminActivityLog();
  unsubscribeAdminSecrets();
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
  try {
    history.replaceState({ nissePage: "home" }, "", "#home");
  } catch (_) {}
  navigateToPage("home", { skipHistory: true });
  refreshArcadeData();
  subscribeToShopStock();
  subscribeToShopConfig();
  subscribeToChats();
  renderHomeShowTokensStrip();
  applyStudentPhoneTakeover(shopConfigData.liveShowState);
  updateNotificationButtonUI();
  startPresenceHeartbeat();
  syncOpenedDoorRelics();
  refreshUpdateVersionBanner();
  loadMyRevealNoteEntry();

  const myProf = getPersonProfile(currentUser.name);
  if (!myProf.onboardingCompleted) {
    openOnboardingWizard();
  } else {
    setTimeout(() => triggerWelcomePopupsSequence(), 420);
  }
}

export function switchProfileTab(tabId = "info") {
  const safeTab = tabId === "avatar" ? "info" : tabId;
  const map = {
    info: { btn: "profileTabBtnInfo", panel: "profilePanelInfo" },
    quiz: { btn: "profileTabBtnQuiz", panel: "profilePanelQuiz" },
    notes: { btn: "profileTabBtnNotes", panel: "profilePanelNotes" }
  };
  Object.entries(map).forEach(([key, cfg]) => {
    document.getElementById(cfg.btn)?.classList.toggle("active", key === safeTab);
    document.getElementById(cfg.panel)?.classList.toggle("hidden", key !== safeTab);
  });
  if (safeTab === "quiz") renderDailyQuiz();
  if (safeTab === "info") populateProfileForm();
  if (safeTab === "notes") renderMySavedNotesList();
}

function startSantaTestMode() {
  playSound("unlock");
  isAdminControlMode = false;
  isSantaTestMode = true;

  // Sandboxed test profile for Julemanden (always owns & wears Julemanden-figuren!)
  const sampleTarget = classRoster[0] || "Freja";
  if (!classProfiles["Julemanden"]) {
    const startSm = normalizeSnowmanProfile({
      points: 600,
      avatarType: "santa",
      unlockedFigures: ["snowman", "bauble", "angel", "nisse", "nissepige", "santa"]
    });
    classProfiles["Julemanden"] = {
      firstName: "Julemanden",
      lastName: "(Test)",
      displayName: "Julemanden (Test)",
      nickname: "Test-Tilstand",
      colorIdx: 0,
      onboardingCompleted: true,
      snowman: startSm
    };
  } else {
    const existingSm = normalizeSnowmanProfile(classProfiles["Julemanden"].snowman);
    if (!existingSm.unlockedFigures.includes("santa")) {
      existingSm.unlockedFigures.push("santa");
    }
    classProfiles["Julemanden"].snowman = existingSm;
  }
  currentUser = {
    docId: "santa_sandbox_test",
    name: "Julemanden",
    targetName: sampleTarget,
    topGuess: "",
    statuses: {},
    notes: {},
    positions: {}
  };
  currentLoginTimestamp = Date.now();

  document.getElementById("santaTestBanner")?.classList.remove("hidden");
  updateSantaTestDec2Button();
  enterAuthenticatedApp();
  navigateToPage("customize");
}

function updateSantaTestDec2Button() {
  const btn = document.getElementById("santaTestToggleDec2Btn");
  if (!btn) return;
  const active = getSimulatedDateOverride() === "2026-12-02";
  btn.textContent = active ? "Simulér 2. dec: TIL" : "Simulér 2. dec: Fra";
  btn.style.borderColor = active ? "var(--gold)" : "";
  btn.style.color = active ? "var(--gold-light)" : "";
}

export function switchTradeSubTab(subId = "swap") {
  activeTradeSubTab = subId === "vinted" ? "vinted" : "swap";
  document.getElementById("tradeSubBtnSwap")?.classList.toggle("active", activeTradeSubTab === "swap");
  document.getElementById("tradeSubBtnVinted")?.classList.toggle("active", activeTradeSubTab === "vinted");
  document.getElementById("tradePanelSwap")?.classList.toggle("hidden", activeTradeSubTab !== "swap");
  document.getElementById("tradePanelVinted")?.classList.toggle("hidden", activeTradeSubTab !== "vinted");
  if (activeTradeSubTab === "swap") {
    subscribeToClassTrades();
    renderTradeCenter();
  } else {
    subscribeToVintedListings();
    renderVintedCenter();
  }
}

export function switchShopTab(tabId = "store") {
  if (tabId === "trade") {
    navigateToPage("trade");
    return;
  }
  navigateToPage("shop");
}

function pushOverlayHistoryGuard(overlayName) {
  try {
    if (history.state?.nisseOverlay === overlayName) return;
    history.pushState({ nissePage: currentMainPage, nisseOverlay: overlayName }, "", `#${currentMainPage}`);
  } catch (_) {}
}

function closeTopmostOpenOverlay() {
  // 1) Fuldskærms 3D-spil / Stratego
  const fsOverlay = document.getElementById("fullscreenGameOverlay");
  if (fsOverlay && !fsOverlay.classList.contains("hidden")) {
    document.getElementById("closeFullscreenGameBtn")?.click();
    return true;
  }
  // 2) Åbne modal-bokse (øverst først)
  const modalClosers = [
    ["finalGuessModal", closeFinalGuessModal],
    ["adminRenameModal", closeAdminRenameModal],
    ["giftTargetModal", closeGiftTargetModal],
    ["dailyLimitedModal", closeDailyLimitedModal],
    ["whatsNewModal", closeWhatsNewAndContinue],
    ["shopPreviewModal", closeShopPreviewModal],
    ["baubleModal", closeBaubleModal],
    ["resumeArchiveModal", closeResumeArchiveModal],
    ["calendarReaderModal", closeCalendarReaderModal]
  ];
  for (const [id, closeFn] of modalClosers) {
    const el = document.getElementById(id);
    if (el && !el.classList.contains("hidden")) {
      closeFn();
      return true;
    }
  }
  // 3) Onboarding-modal (kun hvis brugeren allerede har oprettet sig og genåbnede den manuelt)
  const onb = document.getElementById("onboardingModal");
  if (onb && !onb.classList.contains("hidden") && currentUser && getPersonProfile(currentUser.name).onboardingCompleted) {
    playSound("pop");
    onb.classList.add("hidden");
    return true;
  }
  // 4) Burger-menu
  const burger = document.getElementById("burgerDrawerWrap");
  if (burger && !burger.classList.contains("hidden")) {
    closeBurgerDrawer();
    return true;
  }
  return false;
}

export function navigateToPage(pageId, options = {}) {
  const targetPage = pageId === "snowman" ? "customize" : pageId;
  const prevPage = currentMainPage;
  currentMainPage = targetPage;
  closeBurgerDrawer();

  if (!options.skipHistory && currentUser && !isAdminControlMode && targetPage !== prevPage) {
    try {
      history.pushState({ nissePage: targetPage }, "", `#${targetPage}`);
    } catch (_) {}
  }

  const pages = {
    home: document.getElementById("pageHome"),
    calendar: document.getElementById("pageCalendar"),
    detective: document.getElementById("pageDetective"),
    arcade: document.getElementById("pageArcade"),
    customize: document.getElementById("pageCustomize"),
    shop: document.getElementById("pageShop"),
    trade: document.getElementById("pageTrade"),
    chat: document.getElementById("pageChat"),
    profile: document.getElementById("pageProfile"),
    admin: document.getElementById("pageAdminCenter")
  };

  Object.entries(pages).forEach(([key, el]) => {
    if (el) el.classList.toggle("hidden", key !== targetPage);
  });

  const navHighlight = targetPage === "shop" || targetPage === "trade" ? "customize" : targetPage;
  document.querySelectorAll(".header-nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-page") === navHighlight);
  });

  document.querySelectorAll(".mobile-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-page") === navHighlight);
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
  } else if (targetPage === "customize") {
    subscribeToClassTrades();
    renderSnowmanStudio();
  } else if (targetPage === "shop") {
    if (currentUser && !shopFigureInitialized) {
      activeShopFigure = getMySnowman().avatarType || "snowman";
      shopFigureInitialized = true;
    }
    loadShopConfig().then(() => {
      subscribeToShopStock();
      subscribeToShopConfig();
      subscribeToClassTrades();
      renderShopSantaMarketSection();
      renderShopCarousel();
      renderShopLimitedSection();
      renderExclusiveFiguresShowcase();
      renderShopCatalog();
    });
  } else if (targetPage === "trade") {
    subscribeToClassTrades();
    subscribeToVintedListings();
    renderSnowmanStudio();
    renderTradeCenter();
    renderVintedCenter();
  } else if (targetPage === "chat") {
    subscribeToChats();
    markCurrentChatChannelRead();
    updateNotificationButtonUI();
    renderChatMessages();
  } else if (targetPage === "profile") {
    renderSnowmanStudio();
    switchProfileTab("info");
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openBurgerDrawer() {
  playSound("pop");
  document.getElementById("burgerDrawerWrap").classList.remove("hidden");
  pushOverlayHistoryGuard("burgerDrawer");
}
function closeBurgerDrawer() { document.getElementById("burgerDrawerWrap").classList.add("hidden"); }

function refreshHeaderAndHomeUI() {
  if (!currentUser) return;
  const myProf = getPersonProfile(currentUser.name);
  const obs = isCurrentUserObserver();
  document.getElementById("headerUserName").textContent = myProf.displayName;
  document.getElementById("headerAvatarDot").textContent = getBaubleInitials(myProf.displayName);
  document.getElementById("drawerUserTitle").textContent = myProf.displayName;
  document.getElementById("drawerUserSub").textContent = obs
    ? "👀 Observatør"
    : myProf.nickname
    ? `"${myProf.nickname}"`
    : "Aktiv Nisseprofil";

  document.getElementById("homeMissionNormalCard")?.classList.toggle("hidden", obs);
  document.getElementById("homeMissionObserverCard")?.classList.toggle("hidden", !obs);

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
  const now = getEffectiveDate();
  if (now.getMonth() === 11 && now.getDate() >= dayNum) return true;
  return false;
}

function getUnlockedResumeEntries() {
  const out = [];
  for (let d = 1; d <= 24; d++) {
    const e = calendarDays[String(d)];
    if (isCalendarDoorUnlockable(d) && e && e.summary && e.summary.trim()) {
      out.push({ day: d, title: e.title || `Låge ${d}`, summary: e.summary.trim() });
    }
  }
  return out;
}

function openResumeArchiveModal() {
  const modal = document.getElementById("resumeArchiveModal");
  const listEl = document.getElementById("resumeArchiveList");
  if (!modal || !listEl) return;
  playSound("pop");

  const entries = getUnlockedResumeEntries();
  if (!entries.length) {
    listEl.innerHTML = `<div style="text-align:center; padding: 24px 10px; color: var(--text-muted); font-size: 0.86rem;">Ingen gemte resuméer endnu!</div>`;
  } else {
    listEl.innerHTML = entries
      .map(
        (item) => `
        <div style="background: rgba(255,255,255,0.045); border: 1px solid rgba(250,228,168,0.25); border-radius: 14px; padding: 12px 14px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px;">
            <div>
              <span style="font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: var(--gold-light);">
                Låge ${item.day} • ${item.day}. December
              </span>
              <div style="font-size: 0.94rem; font-weight: 800; color: #fff;">${escapeHtml(item.title)}</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-archive-open-day="${item.day}" style="font-size: 0.72rem; padding: 4px 10px;">
              Læs låge ${item.day} →
            </button>
          </div>
          <div style="font-size: 0.86rem; color: var(--text-main); line-height: 1.55; white-space: pre-line;">${escapeHtml(item.summary)}</div>
        </div>
      `
      )
      .join("");
  }

  document.getElementById("calendarReaderModal")?.classList.add("hidden");
  modal.classList.remove("hidden");
  pushOverlayHistoryGuard("resumeArchiveModal");
}

function closeResumeArchiveModal() {
  playSound("pop");
  document.getElementById("resumeArchiveModal")?.classList.add("hidden");
}

function renderHomeCalendarIntro() {
  const previewEl = document.getElementById("homeLatestCalendarPreview");
  if (!previewEl) return;

  // Find latest unlockable door that has text
  let latestDay = null;
  let latestSummaryDay = null;
  for (let d = 24; d >= 1; d--) {
    const e = calendarDays[String(d)];
    if (isCalendarDoorUnlockable(d) && e) {
      if (latestDay === null) latestDay = d;
      if (latestSummaryDay === null && e.summary && e.summary.trim()) latestSummaryDay = d;
    }
  }

  if (latestDay) {
    const entry = calendarDays[String(latestDay)];
    const hasSummary = Boolean(entry.summary && entry.summary.trim());
    const previewSource = hasSummary ? entry.summary.trim() : entry.body || "";
    const snippet = previewSource.length > 155 ? previewSource.slice(0, 155) + "..." : previewSource;
    previewEl.innerHTML = `
      <div style="font-weight: 800; color: var(--text-main); margin-bottom: 4px;">
        ✨ Låge ${latestDay}: ${escapeHtml(entry.title)}
      </div>
      <div style="margin-bottom: 10px;">${hasSummary ? `<strong style="color:var(--gold-light);">Resumé:</strong> ` : ""}"${escapeHtml(snippet)}"</div>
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

  // Opdatér Resumé-banneret øverst på Julekalender-siden + tæller til Resumé-Arkivet!
  const sumBanner = document.getElementById("calendarDailySummaryBanner");
  const sumKicker = document.getElementById("calendarDailySummaryKicker");
  const sumText = document.getElementById("calendarDailySummaryText");
  const sumReadBtn = document.getElementById("calendarDailySummaryReadBtn");
  const archiveCountBadge = document.getElementById("resumeArchiveCountBadge");
  const unlockedResumes = getUnlockedResumeEntries();
  if (archiveCountBadge) archiveCountBadge.textContent = String(unlockedResumes.length);

  if (sumBanner) {
    if (latestSummaryDay !== null) {
      const sEntry = calendarDays[String(latestSummaryDay)];
      if (sumKicker) sumKicker.textContent = `📜 Sidst i julekalenderen (Låge ${latestSummaryDay} • ${sEntry.title})`;
      if (sumText) sumText.textContent = sEntry.summary.trim();
      if (sumReadBtn) {
        sumReadBtn.onclick = () => {
          playSound("pop");
          openCalendarDoorModal(latestSummaryDay);
        };
      }
      sumBanner.classList.remove("hidden");
    } else {
      sumBanner.classList.add("hidden");
    }
  }
}

function buildSingleCalendarDoorHtml(day, openedSet, specialDays) {
  const unlockable = isCalendarDoorUnlockable(day);
  const isOpened = openedSet.has(day) && unlockable;
  const entry = calendarDays[String(day)];
  const isSpecial = specialDays.has(day);
  const isReadyUnopened = unlockable && !isOpened;
  const isFrontDoor = day === 24;
  const relic = getCalendarRelicForDay(day);

  return `
    <div
      class="cal-door-frame ${unlockable ? "" : "locked"} ${isSpecial ? "special-day" : ""} ${isFrontDoor ? "door-24" : ""} ${isOpened ? "is-open" : ""} ${isReadyUnopened ? "ready-pulse" : ""}"
      data-cal-day="${day}"
    >
      <div class="cal-door-inside">
        <div style="font-size: ${isFrontDoor ? "1.85rem" : "1.35rem"}; margin-bottom: 3px;">${isFrontDoor ? "🌟🎄" : (relic?.emoji || "✨📖")}</div>
        <div style="font-size: 0.72rem; font-weight: 800; color: var(--gold-light); line-height: 1.2;">
          ${entry ? escapeHtml(entry.title.slice(0, 30)) : `Låge ${day}`}
        </div>
        <div style="font-size: 0.62rem; color: var(--text-muted); margin-top: 3px;">Klik for at læse</div>
      </div>

      <div class="cal-door-front">
        <span class="win-snow-cap" aria-hidden="true"></span>
        ${isFrontDoor ? `<span class="front-door-wreath" aria-hidden="true">🎄</span>` : `<span class="win-mullions" aria-hidden="true"></span>`}
        <span class="win-knob" aria-hidden="true"></span>
        <div class="cal-door-number">${isFrontDoor ? "24" : day}</div>
        <div class="cal-door-sub">
          ${unlockable ? (isOpened ? "Åbnet ✨" : isFrontDoor ? "✨ Juleaften!" : "✨ Åbn!") : `🔒 ${day}. dec`}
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
  const progressPill = document.getElementById("calendarProgressPill");
  if (!atticEl || !floor2El || !floor1El || !groundEl) return;

  const now = getEffectiveDate();
  if (todayBadge) {
    todayBadge.textContent = `I dag: ${now.toLocaleDateString("da-DK", { day: "numeric", month: "long" })}`;
  }

  const openedSet = getOpenedDoorsSet();
  if (progressPill) {
    let openedValidCount = 0;
    for (let d = 1; d <= 24; d++) {
      if (openedSet.has(d) && isCalendarDoorUnlockable(d)) openedValidCount++;
    }
    progressPill.textContent = `🎁 ${openedValidCount} / 24 låger åbnet`;
  }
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

let julehusWeatherIdx = 0;
const JULEHUS_WEATHERS = [
  { cls: "weather-aurora", pill: "🌌 Stjerneklar Nordlys-Nat • Skift vejr" },
  { cls: "weather-blizzard", pill: "❄️ Tæt Snevejr • Skift vejr" },
  { cls: "weather-sunset", pill: "🌅 Vinter-Skumring • Skift vejr" },
  { cls: "weather-day", pill: "☀️ Frostklar Vintermorgen • Skift vejr" }
];

function initJulehusWeatherEngine() {
  const canvas = document.getElementById("julehusWeatherCanvas");
  const sceneEl = document.getElementById("julehusScene");
  if (!canvas || !sceneEl) return;

  const ctx = canvas.getContext("2d");

  // 3-depth parallax snowfall + twinkling stars + drifting soft winter clouds
  const stars = Array.from({ length: 62 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.38,
    r: 0.7 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
    speed: 0.015 + Math.random() * 0.025
  }));

  const clouds = Array.from({ length: 5 }, (_, i) => ({
    x: i * 240 + Math.random() * 120,
    y: 28 + Math.random() * 74,
    w: 110 + Math.random() * 90,
    h: 24 + Math.random() * 16,
    speed: 0.14 + Math.random() * 0.18
  }));

  const flakes = Array.from({ length: 120 }, () => {
    const depth = Math.random(); // 0 = far, 1 = near foreground
    return {
      x: Math.random() * 1000,
      y: Math.random() * 720,
      depth,
      r: 0.9 + depth * 2.4,
      vy: 0.35 + depth * 1.25,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.3 + depth * 0.65,
      alpha: 0.22 + depth * 0.65
    };
  });

  const shootingStars = [];

  function resizeWeatherCanvas() {
    const rect = sceneEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      canvas.width = Math.round(rect.width);
      canvas.height = Math.round(rect.height);
    }
  }
  resizeWeatherCanvas();
  window.addEventListener("resize", resizeWeatherCanvas);

  let frameT = 0;
  function tick() {
    if (currentMainPage === "calendar") {
      if (canvas.width === 0) resizeWeatherCanvas();
      const w = canvas.width;
      const h = canvas.height;
      if (w > 0 && h > 0) {
        frameT += 0.016;
        ctx.clearRect(0, 0, w, h);

        const mode = JULEHUS_WEATHERS[julehusWeatherIdx].cls;

        // 1) Celestial Sky Elements (Twinkling Stars, Luminous Moon OR Volumetric Winter Sun)
        if (mode === "weather-aurora" || mode === "weather-blizzard" || mode === "weather-sunset") {
          const starAlphaMult = mode === "weather-aurora" ? 1 : mode === "weather-sunset" ? 0.55 : 0.3;
          for (const st of stars) {
            st.phase += st.speed;
            const tw = (0.4 + 0.6 * Math.sin(st.phase)) * starAlphaMult;
            ctx.beginPath();
            ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(248, 250, 252, ${tw})`;
            ctx.fill();
          }
        }

        // Luminous Crescent Moon in Night/Blizzard modes
        if (mode === "weather-aurora" || mode === "weather-blizzard") {
          const mx = w * 0.14;
          const my = 62;
          const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 68);
          halo.addColorStop(0, "rgba(254, 249, 195, 0.36)");
          halo.addColorStop(0.5, "rgba(186, 230, 253, 0.12)");
          halo.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(mx, my, 68, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#fef9c3";
          ctx.beginPath();
          ctx.arc(mx, my, 18, 0, Math.PI * 2);
          ctx.fill();
          // Crescent shadow cutout matching sky tone
          ctx.fillStyle = mode === "weather-aurora" ? "#071127" : "#15253d";
          ctx.beginPath();
          ctx.arc(mx + 7, my - 4, 15, 0, Math.PI * 2);
          ctx.fill();
        } else if (mode === "weather-sunset") {
          // Warm low horizon winter sun glow
          const sx = w * 0.5;
          const sy = 128;
          const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 170);
          sg.addColorStop(0, "rgba(254, 215, 170, 0.72)");
          sg.addColorStop(0.4, "rgba(251, 146, 60, 0.28)");
          sg.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 170, 0, Math.PI * 2);
          ctx.fill();
        } else if (mode === "weather-day") {
          // Crisp Nordic Morning Sun with gentle rotating light beams
          const sx = w * 0.16;
          const sy = 56;
          const sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, 115);
          sg.addColorStop(0, "rgba(255, 251, 235, 0.92)");
          sg.addColorStop(0.35, "rgba(254, 240, 138, 0.36)");
          sg.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 115, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2) Soft Drifting Winter Clouds
        const cloudColor =
          mode === "weather-day"
            ? "rgba(255, 255, 255, 0.34)"
            : mode === "weather-sunset"
            ? "rgba(253, 186, 116, 0.16)"
            : mode === "weather-blizzard"
            ? "rgba(203, 213, 225, 0.18)"
            : "rgba(148, 163, 184, 0.08)";
        for (const c of clouds) {
          c.x += c.speed * (mode === "weather-blizzard" ? 3.2 : 1);
          if (c.x - c.w > w + 40) c.x = -c.w - 30;
          ctx.fillStyle = cloudColor;
          ctx.beginPath();
          ctx.ellipse(c.x, c.y, c.w * 0.5, c.h * 0.5, 0, 0, Math.PI * 2);
          ctx.ellipse(c.x - c.w * 0.25, c.y + 5, c.w * 0.32, c.h * 0.38, 0, 0, Math.PI * 2);
          ctx.ellipse(c.x + c.w * 0.26, c.y + 4, c.w * 0.34, c.h * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3) Occasional Quiet Shooting Star on Clear Aurora Nights
        if (mode === "weather-aurora" && Math.random() < 0.005) {
          shootingStars.push({
            x: w * (0.3 + Math.random() * 0.6),
            y: 16 + Math.random() * 55,
            vx: -7.5 - Math.random() * 3.5,
            vy: 2.2 + Math.random() * 1.8,
            life: 1.0
          });
        }

        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const s = shootingStars[i];
          s.x += s.vx;
          s.y += s.vy;
          s.life -= 0.024;
          if (s.life <= 0) { shootingStars.splice(i, 1); continue; }
          const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 9, s.y - s.vy * 9);
          grad.addColorStop(0, `rgba(255, 255, 255, ${s.life})`);
          grad.addColorStop(1, "rgba(254, 240, 138, 0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x - s.vx * 9, s.y - s.vy * 9);
          ctx.stroke();
        }

        // 4) 3-Depth Natural Parallax Snowfall
        const windBase = mode === "weather-blizzard" ? -3.8 : mode === "weather-sunset" ? 0.35 : -0.22;
        const speedMult = mode === "weather-blizzard" ? 2.4 : mode === "weather-day" ? 0.65 : 0.9;
        const activeCount = mode === "weather-blizzard" ? flakes.length : Math.floor(flakes.length * 0.62);

        for (let i = 0; i < activeCount; i++) {
          const f = flakes[i];
          const sway = Math.sin(frameT * 1.4 + f.swayPhase) * f.swayAmp;
          f.x += windBase * (0.5 + f.depth) + sway;
          f.y += f.vy * speedMult;
          if (f.y > h + 8) { f.y = -8; f.x = Math.random() * w; }
          if (f.x < -10) f.x = w + 8;
          if (f.x > w + 10) f.x = -8;

          ctx.beginPath();
          ctx.arc(f.x, f.y, mode === "weather-blizzard" ? f.r * 1.12 : f.r, 0, Math.PI * 2);
          ctx.fillStyle =
            mode === "weather-sunset"
              ? `rgba(254, 240, 199, ${f.alpha * 0.85})`
              : `rgba(241, 245, 249, ${f.alpha})`;
          ctx.fill();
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
  }, 32000);
}

function applyJulehusWeather(idx, withSound = false) {
  const sceneEl = document.getElementById("julehusScene");
  const weatherBtn = document.getElementById("houseWeatherBtn");
  if (!sceneEl) return;

  julehusWeatherIdx = idx % JULEHUS_WEATHERS.length;
  JULEHUS_WEATHERS.forEach((w) => sceneEl.classList.remove(w.cls));
  const active = JULEHUS_WEATHERS[julehusWeatherIdx];
  sceneEl.classList.add(active.cls);
  if (weatherBtn) weatherBtn.textContent = active.pill;
  if (withSound) playSound("weather");
}

let julehusLightIdx = 0;
const JULEHUS_LIGHTS = [
  { cls: "lights-gold", pill: "✨ Lys: Varm Guld" },
  { cls: "lights-ice", pill: "❄️ Lys: Isblå" },
  { cls: "lights-ruby", pill: "❤️ Lys: Julerød" },
  { cls: "lights-rainbow", pill: "🌈 Lys: Festfarver" }
];

function applyJulehusLights(idx, withSound = false) {
  const sceneEl = document.getElementById("julehusScene");
  const btn = document.getElementById("houseLightsBtn");
  if (!sceneEl) return;
  julehusLightIdx = idx % JULEHUS_LIGHTS.length;
  JULEHUS_LIGHTS.forEach((l) => sceneEl.classList.remove(l.cls));
  const active = JULEHUS_LIGHTS[julehusLightIdx];
  sceneEl.classList.add(active.cls);
  if (btn) btn.textContent = active.pill;
  if (withSound) playSound("chime");
}

function setupJulehusInteractiveProps() {
  const weatherBtn = document.getElementById("houseWeatherBtn");
  if (weatherBtn) {
    weatherBtn.addEventListener("click", () => {
      applyJulehusWeather((julehusWeatherIdx + 1) % JULEHUS_WEATHERS.length, true);
    });
  }
  const lightsBtn = document.getElementById("houseLightsBtn");
  if (lightsBtn) {
    lightsBtn.addEventListener("click", () => {
      applyJulehusLights((julehusLightIdx + 1) % JULEHUS_LIGHTS.length, true);
    });
  }
  const mailboxBtn = document.getElementById("julehusMailboxBtn");
  if (mailboxBtn) {
    mailboxBtn.addEventListener("click", () => {
      playSound("pop");
      navigateToPage("chat");
      switchChatTab("santa_chat");
    });
  }
}

async function unlockCalendarRelicForDay(dayNum, silent = false) {
  if (!currentUser) return null;
  const relic = getCalendarRelicForDay(dayNum);
  if (!relic) return null;
  const sm = { ...getMySnowman() };
  if (sm.unlockedItems.includes(relic.id)) return relic;
  sm.unlockedItems = Array.from(new Set([...sm.unlockedItems, relic.id]));
  if (!sm.relic || sm.relic === "relic_none") {
    sm.relic = relic.id;
  }
  await saveMySnowman(sm);
  if (!silent) {
    logServerActivity("calendar", currentUser.name, `${getDisplayName(currentUser.name)} fik relikviet "${relic.name}" fra Låge ${dayNum}`);
  }
  return relic;
}

async function syncOpenedDoorRelics() {
  if (!currentUser) return;
  const opened = Array.from(getOpenedDoorsSet()).filter((d) => isCalendarDoorUnlockable(d));
  if (!opened.length) return;
  const sm = { ...getMySnowman() };
  const owned = new Set(sm.unlockedItems);
  let changed = false;
  for (const d of opened) {
    const relic = getCalendarRelicForDay(d);
    if (relic && !owned.has(relic.id)) {
      owned.add(relic.id);
      changed = true;
    }
  }
  if (changed) {
    sm.unlockedItems = Array.from(owned);
    await saveMySnowman(sm);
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

  if (currentUser) {
    unlockCalendarRelicForDay(day, alreadyOpen);
  }

  if (!alreadyOpen && currentUser) {
    awardSnowPointsAndDrop({ pointsEarned: 25, xpEarned: 20, guaranteeDrop: false, dropChance: 0.25 }).then((res) => {
      const dropTxt = res?.unlockedItem ? ` + tøj-drop: ${res.unlockedItem.name}` : "";
      logServerActivity("calendar", currentUser.name, `${getDisplayName(currentUser.name)} åbnede Låge ${day} i Julekalenderen (+25 Sne, +20 XP${dropTxt})`);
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

  if (!isSantaTestMode) {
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
  }

  renderHomeSnowmanWidget();
  renderSnowmanStudio();
  renderShopLimitedSection();
  renderShopCatalog();
  renderExclusiveFiguresShowcase();
  renderShopCarousel();
  renderTradeCenter();
  renderVintedCenter();
  renderBaubleArenas();
}

async function awardSnowPointsAndDrop({ pointsEarned = 0, xpEarned = null, guaranteeDrop = false, dropChance = 0.3 }) {
  if (!currentUser) return null;
  const sm = { ...getMySnowman() };
  const prevProgress = Math.max(Number(sm.xp) || 0, Number(sm.points) || 0);
  const prevMaxBalls = getMaxUnlockedSnowballs(prevProgress);

  const ptsAdd = Math.max(0, Math.round(pointsEarned));
  const xpAdd = xpEarned !== null ? Math.max(0, Math.round(xpEarned)) : Math.max(0, Math.round(ptsAdd * 2));

  sm.points = Math.max(0, (Number(sm.points) || 0) + ptsAdd);
  sm.xp = Math.max(0, (Number(sm.xp) || 0) + xpAdd);

  const nextProgress = Math.max(sm.xp, sm.points);
  const nextMaxBalls = getMaxUnlockedSnowballs(nextProgress);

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
      sm.points += 25;
    }
  }

  await saveMySnowman(sm);
  return { pointsEarned: ptsAdd, xpEarned: xpAdd, unlockedItem, leveledUpBalls, totalPoints: sm.points, totalXp: sm.xp };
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
  const lvl = getXpLevelInfo(sm.xp);
  const progressVal = Math.max(sm.xp, sm.points);
  const tier = getSnowballTierInfo(progressVal);
  const activeBalls = getActiveSnowballsCount(sm);
  const quizDoneToday = sm.lastQuizDate === getTodayDateKey();

  // Always-visible Top Header Sne & XP Pill!
  const hdrSne = document.getElementById("headerSneText");
  const hdrXp = document.getElementById("headerXpText");
  const hdrPill = document.getElementById("headerSneXpPill");
  if (hdrSne) hdrSne.textContent = `${sm.points} Sne`;
  if (hdrXp) hdrXp.textContent = `${lvl.xp} XP`;
  if (hdrPill) hdrPill.title = `${sm.points} Sne • Level ${lvl.level} (${lvl.xp} XP • ${lvl.neededForNext} XP til Level ${lvl.level + 1})`;

  const homePrev = document.getElementById("homeSnowmanPreview");
  if (homePrev) homePrev.innerHTML = renderSnowmanSvg(sm, 86, { initials: myInitials });

  const ptsPill = document.getElementById("homeSnowmanPointsPill");
  if (ptsPill) ptsPill.textContent = `${sm.points} Sne • Lvl ${lvl.level} (${lvl.xp} XP)`;

  const tierLbl = document.getElementById("homeSnowmanTierLabel");
  if (tierLbl) {
    tierLbl.textContent =
      sm.avatarType === "god"
        ? "GUD"
        : sm.avatarType === "angel"
        ? "Jule-Engel"
        : sm.avatarType === "bauble"
        ? "Julekugle"
        : sm.avatarType === "nisse"
        ? "Nissen"
        : sm.avatarType === "nissepige"
        ? "Nissepigen"
        : `${activeBalls} Kugler`;
  }

  const bar = document.getElementById("homeSnowmanProgressBar");
  if (bar) bar.style.width = `${lvl.progressPct}%`;

  const hint = document.getElementById("homeSnowmanNextHint");
  if (hint) {
    hint.textContent = `Lvl ${lvl.level} • ${lvl.neededForNext} XP til Lvl ${lvl.level + 1}${quizDoneToday ? "" : " • Dagens Quiz klar!"}`;
  }

  const quizDot = document.getElementById("headerQuizDot");
  if (quizDot) quizDot.classList.toggle("hidden", quizDoneToday);
}

function renderSnowmanStudio() {
  if (!currentUser) return;
  const sm = getMySnowman();
  const prof = getPersonProfile(currentUser.name);
  const lvl = getXpLevelInfo(sm.xp);
  const progressVal = Math.max(sm.xp, sm.points);
  const tier = getSnowballTierInfo(progressVal);
  const maxUnlocked = getMaxUnlockedSnowballs(progressVal);
  const activeBalls = getActiveSnowballsCount(sm);
  const myInitials = getBaubleInitials(prof.displayName);
  const avatarMeta = AVATAR_TYPES.find((a) => a.id === sm.avatarType) || AVATAR_TYPES[0];

  const stage = document.getElementById("studioSnowmanStage");
  if (stage) stage.innerHTML = renderSnowmanSvg(sm, 205, { initials: myInitials });

  const ownerEl = document.getElementById("studioSnowmanOwnerName");
  if (ownerEl) ownerEl.textContent = prof.displayName;

  const ptsBadge = document.getElementById("studioPointsBadge");
  if (ptsBadge) ptsBadge.textContent = `${sm.points} Sne • Lvl ${lvl.level} (${lvl.xp} XP)`;
  const shopPtsBadge = document.getElementById("shopPointsBadge");
  if (shopPtsBadge) shopPtsBadge.textContent = `${sm.points} Sne • ${lvl.xp} XP`;
  const tradePtsBadge = document.getElementById("tradePointsBadge");
  if (tradePtsBadge) tradePtsBadge.textContent = `${sm.points} Sne • ${lvl.xp} XP`;
  const profPtsBadge = document.getElementById("profilePointsBadge");
  if (profPtsBadge) profPtsBadge.textContent = `${sm.points} Sne • Lvl ${lvl.level} (${lvl.xp} XP)`;

  const tierTitle = document.getElementById("studioTierTitle");
  if (tierTitle) {
    tierTitle.textContent =
      sm.avatarType === "god"
        ? `GUD • Level ${lvl.level} (${lvl.xp} XP)`
        : sm.avatarType === "angel"
        ? `Jule-Engel • Level ${lvl.level} (${lvl.xp} XP)`
        : sm.avatarType === "bauble"
        ? `Julekugle • Level ${lvl.level} (${lvl.xp} XP)`
        : sm.avatarType === "nisse"
        ? `Nissen • Level ${lvl.level} (${lvl.xp} XP)`
        : sm.avatarType === "nissepige"
        ? `Nissepigen • Level ${lvl.level} (${lvl.xp} XP)`
        : `${activeBalls} Kugler • Level ${lvl.level} (${lvl.xp} XP)`;
  }

  const tierBar = document.getElementById("studioTierBar");
  if (tierBar) tierBar.style.width = `${lvl.progressPct}%`;

  const tierHint = document.getElementById("studioTierHint");
  if (tierHint) {
    tierHint.textContent = tier.next
      ? `Level ${lvl.level} (${lvl.neededForNext} XP til Lvl ${lvl.level + 1}) • ${Math.max(0, tier.next.minPoints - progressVal)} XP til ${tier.next.balls} kugler`
      : `Level ${lvl.level} (${lvl.neededForNext} XP til Lvl ${lvl.level + 1}) • Alle 5 snemandskugler låst op!`;
  }

  // Show Snowball selector only when Snowman figure is active
  const ballsWrap = document.getElementById("studioBallsSectionWrap");
  if (ballsWrap) ballsWrap.classList.toggle("hidden", sm.avatarType !== "snowman");

  // Avatar Type Selector (Includes unlocked Nissen/Nissepigen + Julemanden-figuren hvis tildelt!)
  const typeBar = document.getElementById("studioAvatarTypeBar");
  if (typeBar) {
    const canBeGod = isWilliamPerson(currentUser.name) || isSantaTestMode;
    const unlockedFigs = new Set(sm.unlockedFigures || ["snowman", "bauble", "angel"]);
    const canBeSanta = unlockedFigs.has("santa") || isSantaTestMode;
    const allowedTypes = AVATAR_TYPES.filter((t) => {
      if (t.onlyForWilliam && !canBeGod) return false;
      if (t.adminOnlyGrant && !canBeSanta) return false;
      return true;
    });
    typeBar.innerHTML = allowedTypes
      .map((t) => {
        const isCurrent = sm.avatarType === t.id;
        const isPurchased = t.purchaseCost === 0 || unlockedFigs.has(t.id);
        return `
          <button
            type="button"
            class="avatar-type-card ${isCurrent ? "active" : ""} ${t.id === "god" ? "god-card" : ""} ${t.id === "santa" ? "santa-card" : ""}"
            data-select-avatar-type="${t.id}"
          >
            <strong style="font-size: 0.84rem;">${t.id === "santa" ? "🎅 " : ""}${escapeHtml(t.name)}</strong>
            <span style="font-size: 0.69rem; font-weight: 700; color: ${isCurrent ? "var(--emerald-light)" : isPurchased ? "var(--gold-light)" : "var(--ice-light)"};">
              ${
                isCurrent
                  ? "Valgt"
                  : !isPurchased
                  ? `Køb (${t.purchaseCost.toLocaleString("da-DK")} Sne)`
                  : isSantaTestMode || t.id === "santa"
                  ? "Skift (Gratis)"
                  : `Skift (${AVATAR_SWITCH_COST} Sne)`
              }
            </span>
          </button>
        `;
      })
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

  // Figure-Specific Wardrobe Category Tabs (Snemand / Julekugle / Engel / GUD!)
  const figureCats = getCategoriesForAvatarType(sm.avatarType);
  if (!figureCats.some((c) => c.id === activeWardrobeCategory)) {
    activeWardrobeCategory = figureCats[0].id;
  }

  const headingEl = document.getElementById("wardrobeHeadingTitle");
  if (headingEl) {
    headingEl.textContent =
      sm.avatarType === "bauble"
        ? "Julekugle-Tilbehør & Mønstre"
        : sm.avatarType === "angel"
        ? "Jule-Englens Vinger, Glorie & Ting"
        : sm.avatarType === "god"
        ? "GUD's Himmel-Kraft"
        : "Snemands-Tøjskab";
  }

  const catTabs = document.getElementById("wardrobeCatTabs");
  if (catTabs) {
    catTabs.innerHTML = figureCats
      .map(
        (cat) => `
        <button type="button" class="wardrobe-cat-btn ${cat.id === activeWardrobeCategory ? "active" : ""}" data-wardrobe-cat="${cat.id}">
          ${cat.label}
        </button>
      `
      )
      .join("");
  }

  // Unlocked items count for this figure
  const figItems = getAllCatalogItemsFlat(sm.avatarType);
  const ownedSet = new Set(sm.unlockedItems);
  const ownedForFig = figItems.filter((i) => ownedSet.has(i.id)).length;
  const countEl = document.getElementById("wardrobeUnlockedCount");
  if (countEl) countEl.textContent = `${ownedForFig} / ${figItems.length} låst op`;

  // Wardrobe Items Grid for current category (OWNED ITEMS ONLY — Shoppen har resten!)
  const grid = document.getElementById("wardrobeItemsGrid");
  if (grid) {
    const catItems = (SNOWMAN_CATALOG[activeWardrobeCategory] || []).filter((item) => ownedSet.has(item.id));
    if (!catItems.length) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 18px 10px; color: var(--text-muted); font-size: 0.84rem;">
          ${
            activeWardrobeCategory === "relic"
              ? "Åbn låger i <strong>📅 Klassens Julekalender</strong> for at samle svævende relikvier med evner til 3D-spillene!"
              : "Du ejer ingen ting i denne kategori endnu — besøg <strong>🛍️ Julebutikken</strong> eller <strong>🤝 Byt & Nisse-Vinted</strong>!"
          }
        </div>
      `;
    } else {
      grid.innerHTML = catItems
        .map((item) => {
          const equipped = sm[activeWardrobeCategory] === item.id;
          return `
            <button
              type="button"
              class="wardrobe-item-card ${equipped ? "equipped" : ""}"
              data-wardrobe-item="${item.id}"
              data-wardrobe-cat="${activeWardrobeCategory}"
              title="${escapeHtml(item.desc || item.name)}"
            >
              <div style="font-size: 1.85rem; line-height: 1;">${item.emoji}</div>
              ${item.itemType ? `<div style="font-size: 0.62rem; font-weight: 800; color: var(--gold-light); text-transform: uppercase;">${escapeHtml(item.itemType)}</div>` : ""}
              <div style="font-size: 0.8rem; font-weight: 800; line-height: 1.25;">${escapeHtml(item.name)}</div>
              ${item.buffLabel ? `<div style="font-size: 0.67rem; font-weight: 700; color: var(--emerald-light); line-height: 1.25;">⚡ ${escapeHtml(item.buffLabel)}</div>` : ""}
              <div style="font-size: 0.72rem; font-weight: 800; color: ${equipped ? "var(--emerald-light)" : "var(--ice-light)"};">
                ${equipped ? "✅ På nu" : "✨ Tag på"}
              </div>
            </button>
          `;
        })
        .join("");
    }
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
      // Quiz finished! Award balanced Snow + Guaranteed Daily Clothing Drop!
      const correct = activeQuizState.correctCount;
      const earned = correct === 0 ? 5 : correct * 8 + (correct === questions.length ? 6 : 0);

      const sm = { ...getMySnowman() };
      sm.lastQuizDate = getTodayDateKey();
      sm.quizStreak = (sm.quizStreak || 0) + 1;
      await saveMySnowman(sm);

      const res = await awardSnowPointsAndDrop({ pointsEarned: earned, xpEarned: 40, guaranteeDrop: true });
      playSound("win");
      triggerConfettiBurst();

      const dropText = res?.unlockedItem
        ? ` + GRATIS TØJ-DROP: ${res.unlockedItem.name}!`
        : " + 25 ekstra Sne (du ejer allerede alt standardtøj!)";
      logServerActivity(
        "calendar",
        currentUser.name,
        `${getDisplayName(currentUser.name)} klarede Dagens Quiz (${correct}/${questions.length} rigtige) og fik +${earned} Sne og +40 XP${res?.unlockedItem ? ` + drop: ${res.unlockedItem.name}` : ""}`
      );
      const levelText = res?.leveledUpBalls ? ` • NYT LEVEL: ${res.leveledUpBalls} KUGLER!` : "";
      const quizMsg = `Dagens Quiz klaret (${correct}/${questions.length} rigtige): +${earned} Sne • +40 XP${dropText}${levelText}`;
      const qToast = document.getElementById("quizRewardToast");
      if (qToast) {
        qToast.textContent = quizMsg;
        qToast.classList.remove("hidden");
        clearTimeout(qToast._t);
        qToast._t = setTimeout(() => qToast.classList.add("hidden"), 7000);
      }
      showStudioRewardBanner(quizMsg);
    }
  }, 850);
}

function setupSnowmanStudioInteractions() {
  document.getElementById("studioAvatarTypeBar")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-select-avatar-type]");
    if (!btn || !currentUser) return;
    const nextType = btn.getAttribute("data-select-avatar-type");
    if (nextType === "god" && !isWilliamPerson(currentUser.name) && !isSantaTestMode) {
      playSound("quiz_wrong");
      return;
    }

    const currentSm = getMySnowman();
    if (currentSm.avatarType === nextType) return;

    const typeMeta = AVATAR_TYPES.find((t) => t.id === nextType);
    const unlockedFigs = new Set(currentSm.unlockedFigures || ["snowman", "bauble", "angel"]);

    if (typeMeta && typeMeta.adminOnlyGrant && !unlockedFigs.has(nextType) && !isSantaTestMode) {
      playSound("quiz_wrong");
      return;
    }

    // If this is a purchasable figure (Nissen / Nissepigen = 5.000 Sne) not yet owned, open Try-On & Buy Modal!
    if (typeMeta && typeMeta.purchaseCost > 0 && !unlockedFigs.has(nextType)) {
      playSound("pop");
      openShopPreviewModal({ kind: "figure", figureId: nextType });
      return;
    }

    const switchCost = isSantaTestMode || nextType === "santa" ? 0 : AVATAR_SWITCH_COST;
    if (currentSm.points < switchCost) {
      playSound("quiz_wrong");
      showStudioRewardBanner(
        `Det koster ${AVATAR_SWITCH_COST} Sne at skifte figur (du har ${currentSm.points} Sne — spil et minigame eller tag Dagens Quiz).`
      );
      return;
    }

    const sm = {
      ...currentSm,
      points: currentSm.points - switchCost,
      avatarType: nextType
    };
    const nextCats = getCategoriesForAvatarType(nextType);
    if (nextCats.length) activeWardrobeCategory = nextCats[0].id;

    playSound("unlock");
    triggerConfettiBurst();
    await saveMySnowman(sm);
    logServerActivity(
      "shop",
      currentUser.name,
      `${getDisplayName(currentUser.name)} skiftede figur til ${typeMeta?.name || nextType}${switchCost ? ` (-${switchCost} Sne)` : ""}`
    );

    showStudioRewardBanner(
      nextType === "god"
        ? `VELKOMMEN, GUD! (${switchCost ? `-${switchCost} Sne` : "Gratis i test"})`
        : `Du skiftede til ${typeMeta?.name || nextType}${switchCost ? ` (-${switchCost} Sne)` : " (Gratis i test)"}!`
    );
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
    const progressVal = Math.max(sm.xp, sm.points);
    const maxUnlocked = getMaxUnlockedSnowballs(progressVal);
    if (targetBalls > maxUnlocked) {
      playSound("miss");
      const tier = SNOWBALL_TIERS.find((t) => t.balls === targetBalls);
      showStudioRewardBanner(`Du mangler ${tier.minPoints - progressVal} XP for at låse op for ${targetBalls} kugler! Spil 3D-spil eller tag Dagens Quiz!`);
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
    logServerActivity(
      "shop",
      currentUser.name,
      `${getDisplayName(currentUser.name)} købte "${itemObj.name}" for ${itemObj.cost} Sne`
    );
    showStudioRewardBanner(`✨ Låst op & taget på: ${itemObj.emoji} ${itemObj.name}!`);
  });

  document.getElementById("dailyQuizContainer")?.addEventListener("click", (e) => {
    const optBtn = e.target.closest("[data-quiz-opt]");
    if (!optBtn) return;
    handleDailyQuizAnswerClick(Number(optBtn.getAttribute("data-quiz-opt")));
  });
}

// ============================================================================
// JULEBUTIK (WEBSHOP, KARRUSEL, LIMITED STOCK, TRY-ON) + BYT & NISSE-VINTED
// ============================================================================
let activeShopFigure = "snowman";
let activeShopCategory = "all";
let shopFigureInitialized = false;
let shopCarouselIdx = 0;
let shopCarouselTimer = null;
let activeShopPreviewTarget = null; // { kind: "item", itemId, catId } | { kind: "figure", figureId }

let shopStockMap = {}; // { [itemId]: soldCount }
let shopStockUnsub = null;

let activeTradeSubTab = "swap"; // "swap" | "vinted"
let classTrades = [];
let tradesUnsub = null;
let selectedTradePartner = "";
const tradeOfferSelected = new Set();
const tradeWantSelected = new Set();

let vintedListings = [];
let vintedUnsub = null;

function findItemCatalogEntry(itemId) {
  for (const [catId, list] of Object.entries(SNOWMAN_CATALOG)) {
    const found = list.find((it) => it.id === itemId);
    if (found) {
      let figureType = "snowman";
      if (catId.startsWith("bauble_")) figureType = "bauble";
      else if (catId.startsWith("angel_")) figureType = "angel";
      else if (catId.startsWith("god_")) figureType = "god";
      else if (catId === "limited_aura" || catId === "relic") figureType = "all";
      return { ...found, catId, figureType };
    }
  }
  return null;
}

function getStarterItemIdForCategory(catId) {
  const list = SNOWMAN_CATALOG[catId] || [];
  const st = list.find((i) => i.starter) || list[0];
  return st ? st.id : null;
}

function showShopToast(message, isError = false) {
  const el = document.getElementById("shopToastAlert");
  if (!el) return;
  el.className = `alert ${isError ? "alert-error" : "alert-success"}`;
  el.textContent = message;
  el.classList.remove("hidden");
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => el.classList.add("hidden"), 6000);
}

function showTradeToast(message, isError = false) {
  const el = document.getElementById("tradeToastAlert");
  if (!el) return;
  el.className = `alert ${isError ? "alert-error" : "alert-success"}`;
  el.textContent = message;
  el.classList.remove("hidden");
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => el.classList.add("hidden"), 6000);
}

// ---------- LIMITED EDITION STOCK & DATE AVAILABILITY ----------
function subscribeToShopStock() {
  if (isFirebaseConnected) {
    if (shopStockUnsub) return;
    try {
      const { collection, onSnapshot } = firestoreApi;
      shopStockUnsub = onSnapshot(collection(db, "nisse_shop_stock"), (snap) => {
        const next = {};
        snap.forEach((d) => {
          next[d.id] = Number(d.data()?.soldCount) || 0;
        });
        shopStockMap = next;
        if (currentMainPage === "shop") {
          renderShopCarousel();
          renderShopLimitedSection();
          renderShopCatalog();
        }
      });
    } catch (e) {
      console.warn("Kunne ikke hente shop stock:", e);
    }
  } else {
    try {
      const raw = localStorage.getItem(LOCAL_SHOP_STOCK_KEY);
      shopStockMap = raw ? JSON.parse(raw) : {};
    } catch (_) {
      shopStockMap = {};
    }
  }
}

async function incrementShopStockSold(itemId) {
  const nextCount = (Number(shopStockMap[itemId]) || 0) + 1;
  shopStockMap[itemId] = nextCount;
  if (isSantaTestMode) return;
  if (isFirebaseConnected) {
    try {
      const { doc, setDoc } = firestoreApi;
      await setDoc(doc(db, "nisse_shop_stock", itemId), { soldCount: nextCount, updatedAt: new Date().toISOString() }, { merge: true });
    } catch (_) {}
  } else {
    localStorage.setItem(LOCAL_SHOP_STOCK_KEY, JSON.stringify(shopStockMap));
  }
}

function getEffectiveSantaMarketItemState(item) {
  const smCfg = shopConfigData.santaMarket || buildDefaultSantaMarketConfig();
  const ov = (smCfg.items && smCfg.items[item.id]) || {};
  return {
    active: ov.active !== false,
    cost: ov.cost !== undefined ? Math.max(0, Math.floor(Number(ov.cost) || 0)) : (Number(item.cost) || 200),
    maxStock: ov.maxStock !== undefined ? Math.max(0, Math.floor(Number(ov.maxStock) || 0)) : (Number(item.defaultStock) || 4)
  };
}

function getStockInfo(item) {
  if (!item) return { hasLimit: false, remaining: 999, isSoldOut: false, soldCount: 0 };
  if (item.santaMarket) {
    const st = getEffectiveSantaMarketItemState(item);
    if (!st.maxStock) return { hasLimit: false, remaining: 999, isSoldOut: false, soldCount: 0 };
    const soldCount = Number(shopStockMap[item.id]) || 0;
    const remaining = Math.max(0, st.maxStock - soldCount);
    return { hasLimit: true, maxStock: st.maxStock, soldCount, remaining, isSoldOut: remaining <= 0 };
  }
  if (!item.maxStock) return { hasLimit: false, remaining: 999, isSoldOut: false, soldCount: 0 };
  const soldCount = Number(shopStockMap[item.id]) || 0;
  const remaining = Math.max(0, item.maxStock - soldCount);
  return { hasLimit: true, maxStock: item.maxStock, soldCount, remaining, isSoldOut: remaining <= 0 };
}

function getLimitedDateStatus(item) {
  if (!item || !item.limitedDate) return { available: true, status: "open", label: "" };
  const todayMD = getEffectiveMonthDay(); // "MM-DD"
  if (todayMD === item.limitedDate) return { available: true, status: "today", label: "Ude i dag!" };
  if (todayMD < item.limitedDate) {
    const dayNum = Number(item.limitedDate.split("-")[1]);
    return { available: false, status: "upcoming", label: `Kommer ${dayNum}. dec` };
  }
  return { available: false, status: "ended", label: "Udløbet Limited" };
}

function isItemLimited(item) {
  return Boolean(item && (item.maxStock || item.limitedDate));
}

function isItemVisibleInShopToday(item) {
  if (!item || item.starter || item.hidden || item.calendarOnly || item.santaMarket) return false;
  if (item.limitedDate) {
    return getEffectiveMonthDay() === item.limitedDate;
  }
  return true;
}

function getCategoryFigureLabel(catId) {
  if (catId === "limited_aura" || catId === "relic" || catId === "santa_special") return "Alle figurer";
  if (catId.startsWith("bauble_")) return "Julekugle";
  if (catId.startsWith("angel_")) return "Jule-Engel";
  if (catId.startsWith("god_")) return "GUD";
  if (catId === "outfit") return "Snemand";
  return "Snemand / Nisse";
}

function getPreviewAvatarForCategory(catId, currentAvatarType) {
  if (catId === "limited_aura" || catId === "relic" || catId === "santa_special") return currentAvatarType;
  if (catId.startsWith("bauble_")) return "bauble";
  if (catId.startsWith("angel_")) return "angel";
  if (catId.startsWith("god_")) return "god";
  if (catId === "outfit") return "snowman";
  return currentAvatarType === "nisse" || currentAvatarType === "nissepige" || currentAvatarType === "santa" ? currentAvatarType : "snowman";
}

// ---------- HERO REKLAME-KARRUSEL IN WEBSHOP (ALDRIG SPOILERS FOR I MORGEN!) ----------
function renderShopCarousel() {
  const track = document.getElementById("shopCarouselTrack");
  const dotsEl = document.getElementById("shopCarouselDots");
  if (!track || !currentUser) return;

  const mySm = getMySnowman();
  const prof = getPersonProfile(currentUser.name);
  const initials = getBaubleInitials(prof.displayName);
  const todayMD = getEffectiveMonthDay();

  const slides = [];

  // 1) Dagens dato-specifikke Limited Edition (vises KUN på selve dagen — f.eks. 1. dec i dag, 2. dec i morgen!)
  const todaysDateLimited = [];
  for (const [catId, list] of Object.entries(SNOWMAN_CATALOG)) {
    for (const item of list) {
      if (!item.starter && !item.hidden && item.limitedDate && item.limitedDate === todayMD) {
        todaysDateLimited.push({ ...item, catId });
      }
    }
  }
  todaysDateLimited.forEach((it) => {
    const st = getStockInfo(it);
    const prevFig = getPreviewAvatarForCategory(it.catId, mySm.avatarType);
    slides.push({
      cls: "slide-dec2",
      kicker: `${it.limitedTag || "DAGENS LIMITED EDITION"} • KUN I DAG`,
      title: it.name,
      desc: st.isSoldOut
        ? `Dagens eksklusive Limited Edition er desværre UDSOLGT i klassen!`
        : `${it.desc || "Sjælden Limited Edition til dagens Julebutik!"} • ${it.cost} Sne${st.hasLimit ? ` • Kun ${st.remaining} af ${it.maxStock} tilbage` : ""}`,
      btnLabel: st.isSoldOut ? "Udsolgt" : "Prøv på din figur",
      actionAttr: `data-carousel-preview-item="${it.id}" data-carousel-preview-cat="${it.catId}"`,
      previewHtml: renderSnowmanSvg({ ...mySm, avatarType: prevFig, [it.catId]: it.id }, 138, { initials })
    });
  });

  // 2) Tinka-Nissehue (200 Sne • Kun 2 stk.!)
  const tinkaItem = findItemCatalogEntry("tinka_hat");
  if (tinkaItem && isItemVisibleInShopToday(tinkaItem)) {
    const tStock = getStockInfo(tinkaItem);
    slides.push({
      cls: "slide-limited",
      kicker: `LIMITED EDITION • KUN ${tinkaItem.maxStock || 2} STK.`,
      title: tinkaItem.name,
      desc: tStock.isSoldOut
        ? "Alle Tinka-Nissehuer er allerede revet væk — tjek Nisse-Vinted genbrug!"
        : `${tinkaItem.desc || "Den legendariske Tinka-nissehue!"} • ${tinkaItem.cost} Sne • Kun ${tStock.remaining} tilbage!`,
      btnLabel: tStock.isSoldOut ? "Udsolgt" : `Prøv (${tinkaItem.cost} Sne)`,
      actionAttr: `data-carousel-preview-item="tinka_hat" data-carousel-preview-cat="hat"`,
      previewHtml: renderSnowmanSvg({ ...mySm, avatarType: mySm.avatarType === "nisse" || mySm.avatarType === "nissepige" ? mySm.avatarType : "snowman", hat: "tinka_hat" }, 138, { initials })
    });
  }

  // 3) Eksklusive Figurer: Nissen & Nissepigen (5.000 Sne)
  const nisseFig = AVATAR_TYPES.find((f) => f.id === "nisse");
  const nisseCostLabel = (nisseFig ? nisseFig.purchaseCost : 5000).toLocaleString("da-DK");
  slides.push({
    cls: "slide-elf",
    kicker: `EKSKLUSIVE FIGURER • ${nisseCostLabel} SNE`,
    title: "Bliv Nissen eller Nissepigen!",
    desc: "Spar Sne op i minigames, quiz og Nisse-Vinted og lås op for de to sjældne Nisse-figurer — fuldt spillbare i 3D-spillene!",
    btnLabel: "Prøv Nissen",
    actionAttr: `data-carousel-preview-figure="nisse"`,
    previewHtml: `<div style="display:flex; gap:6px; justify-content:center;">${renderSnowmanSvg({ ...mySm, avatarType: "nisse" }, 96)}${renderSnowmanSvg({ ...mySm, avatarType: "nissepige" }, 96)}</div>`
  });

  // 4) Always-available rare highlight if carousel has < 3 slides
  if (slides.length < 3) {
    const goldStorm = findItemCatalogEntry("lim_gold_storm");
    if (goldStorm && isItemVisibleInShopToday(goldStorm)) {
      const gStock = getStockInfo(goldStorm);
      slides.push({
        cls: "slide-dec2",
        kicker: `SJÆLDEN LIMITED • ${goldStorm.cost} SNE`,
        title: goldStorm.name,
        desc: gStock.isSoldOut ? "Denne sjældne aura er udsolgt!" : `${goldStorm.desc} • Kun ${gStock.remaining} tilbage i klassen.`,
        btnLabel: "Prøv på din figur",
        actionAttr: `data-carousel-preview-item="lim_gold_storm" data-carousel-preview-cat="limited_aura"`,
        previewHtml: renderSnowmanSvg({ ...mySm, limited_aura: "lim_gold_storm" }, 138, { initials })
      });
    }
  }

  shopCarouselIdx = ((shopCarouselIdx % slides.length) + slides.length) % slides.length;
  track.innerHTML = slides
    .map(
      (s) => `
      <div class="carousel-slide ${s.cls}">
        <div>
          <span class="carousel-kicker">${escapeHtml(s.kicker)}</span>
          <h2 style="font-size: clamp(1.2rem, 2.4vw, 1.65rem); color: #fff; margin-bottom: 8px; line-height: 1.2;">${escapeHtml(s.title)}</h2>
          <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 14px; line-height: 1.55;">${escapeHtml(s.desc)}</p>
          <button type="button" class="btn btn-gold btn-sm" ${s.actionAttr}>${escapeHtml(s.btnLabel)}</button>
        </div>
        <div style="display:flex; justify-content:center; align-items:center;">
          ${s.previewHtml}
        </div>
      </div>
    `
    )
    .join("");
  track.style.transform = `translateX(-${shopCarouselIdx * 100}%)`;

  if (dotsEl) {
    dotsEl.innerHTML = slides
      .map((_, i) => `<button type="button" class="carousel-dot ${i === shopCarouselIdx ? "active" : ""}" data-carousel-dot="${i}" aria-label="Slide ${i + 1}"></button>`)
      .join("");
  }
}

function goToShopCarouselSlide(idx) {
  shopCarouselIdx = idx;
  renderShopCarousel();
}

// ---------- SAMLET LIMITED EDITION SEKTION (KUN AKTIVE LIMITED I DAG — INGEN SPOILERS!) ----------
function renderShopLimitedSection() {
  const section = document.getElementById("shopLimitedSection");
  const grid = document.getElementById("shopLimitedGrid");
  if (!grid || !currentUser) return;

  const sm = getMySnowman();
  const prof = getPersonProfile(currentUser.name);
  const initials = getBaubleInitials(prof.displayName);
  const canBeGod = isWilliamPerson(currentUser.name) || isSantaTestMode;
  const ownedSet = new Set(sm.unlockedItems);

  const limitedItems = [];
  for (const [catId, list] of Object.entries(SNOWMAN_CATALOG)) {
    if (catId.startsWith("god_") && !canBeGod) continue;
    for (const item of list) {
      if (isItemLimited(item) && isItemVisibleInShopToday(item)) {
        limitedItems.push({ ...item, catId });
      }
    }
  }

  // Put today's date-limited items & Tinka-Nissehue right at the front!
  limitedItems.sort((a, b) => {
    const scoreA = (a.limitedDate ? 100 : 0) + (a.id === "tinka_hat" ? 90 : 0);
    const scoreB = (b.limitedDate ? 100 : 0) + (b.id === "tinka_hat" ? 90 : 0);
    return scoreB - scoreA;
  });

  if (section) section.classList.toggle("hidden", limitedItems.length === 0);

  grid.innerHTML = limitedItems
    .map((item) => {
      const owned = ownedSet.has(item.id);
      const stock = getStockInfo(item);
      const isSoldOut = !owned && stock.isSoldOut;
      const previewFig = getPreviewAvatarForCategory(item.catId, sm.avatarType);
      const previewSm = { ...sm, avatarType: previewFig, [item.catId]: item.id };
      const thumbSvg = renderSnowmanSvg(previewSm, 78, { initials });
      const figLabel = getCategoryFigureLabel(item.catId);

      let badgeHtml = "";
      if (owned) badgeHtml = `<span class="webshop-badge badge-owned">Ejes</span>`;
      else if (isSoldOut) badgeHtml = `<span class="webshop-badge badge-soldout">Udsolgt</span>`;
      else badgeHtml = `<span class="webshop-badge badge-limited">${escapeHtml(item.limitedTag || "LIMITED")}</span>`;

      const subLine = owned
        ? `${figLabel} • I din garderobe`
        : isSoldOut
        ? `${figLabel} • Udsolgt`
        : stock.hasLimit
        ? `${figLabel} • Kun ${stock.remaining} af ${stock.maxStock} tilbage`
        : figLabel;

      return `
        <button
          type="button"
          class="webshop-card is-limited ${owned ? "is-owned" : ""} ${isSoldOut ? "is-sold-out" : ""}"
          data-shop-preview-item="${item.id}"
          data-shop-preview-cat="${item.catId}"
        >
          ${badgeHtml}
          <div class="webshop-thumb">${thumbSvg}</div>
          <div>
            <div style="font-size: 0.82rem; font-weight: 800; line-height: 1.25; margin-bottom: 2px;">${escapeHtml(item.name)}</div>
            <div style="font-size: 0.69rem; color: var(--text-muted); margin-bottom: 7px;">${escapeHtml(subLine)}</div>
            <span class="webshop-price-pill">
              ${owned ? "Ejes • Tag på" : isSoldOut ? "Udsolgt" : `${item.cost} Sne • Prøv`}
            </span>
          </div>
        </button>
      `;
    })
    .join("");
}

function renderExclusiveFiguresShowcase() {
  const grid = document.getElementById("shopExclusiveFiguresGrid");
  if (!grid || !currentUser) return;
  const sm = getMySnowman();
  const unlockedFigs = new Set(sm.unlockedFigures || ["snowman", "bauble", "angel"]);

  const exclusive = AVATAR_TYPES.filter((t) => t.purchaseCost > 0);
  grid.innerHTML = exclusive
    .map((fig) => {
      const owned = unlockedFigs.has(fig.id);
      return `
        <button type="button" class="shop-figure-card" data-preview-figure="${fig.id}">
          <div style="flex-shrink: 0;">${renderSnowmanSvg({ ...sm, avatarType: fig.id }, 88)}</div>
          <div style="min-width: 0; flex: 1;">
            <span class="kicker-label" style="color: var(--gold-light); margin-bottom: 2px;">${owned ? "Ejes" : "Eksklusiv Figur"}</span>
            <div style="font-size: 1.05rem; font-weight: 800; color: #fff; margin-bottom: 3px;">${escapeHtml(fig.name)}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 8px;">${escapeHtml(fig.desc)}</div>
            <span class="webshop-price-pill" style="${owned ? "border-color: var(--emerald); color: var(--emerald-light); background: rgba(16,185,129,0.14);" : ""}">
              ${owned ? "Ejes • Klik for at bruge" : `${fig.purchaseCost.toLocaleString("da-DK")} Sne • Prøv & Køb`}
            </span>
          </div>
        </button>
      `;
    })
    .join("");
}

function renderShopCatalog() {
  if (!currentUser) return;
  const sm = getMySnowman();
  const prof = getPersonProfile(currentUser.name);
  const initials = getBaubleInitials(prof.displayName);
  const canBeGod = isWilliamPerson(currentUser.name) || isSantaTestMode;
  const unlockedFigs = new Set(sm.unlockedFigures || ["snowman", "bauble", "angel"]);
  const canBeSanta = unlockedFigs.has("santa") || isSantaTestMode;
  const allowedFigures = AVATAR_TYPES.filter((t) => (!t.onlyForWilliam || canBeGod) && (!t.adminOnlyGrant || canBeSanta));
  if (!allowedFigures.some((t) => t.id === activeShopFigure)) {
    activeShopFigure = allowedFigures[0].id;
  }

  const figBar = document.getElementById("shopFigureFilterBar");
  if (figBar) {
    figBar.innerHTML = allowedFigures
      .map(
        (t) => `
        <button type="button" class="wardrobe-cat-btn ${t.id === activeShopFigure ? "active" : ""}" data-shop-fig="${t.id}">
          ${escapeHtml(t.name)}
        </button>
      `
      )
      .join("");
  }

  // Exclude limited_aura, calendar-only relics & Santa Market items from standard shop catalog!
  const figCats = getCategoriesForAvatarType(activeShopFigure).filter((c) => c.id !== "limited_aura" && c.id !== "relic" && c.id !== "santa_special");
  if (activeShopCategory !== "all" && !figCats.some((c) => c.id === activeShopCategory)) {
    activeShopCategory = "all";
  }

  const catBar = document.getElementById("shopCategoryFilterBar");
  if (catBar) {
    catBar.innerHTML = [
      `<button type="button" class="wardrobe-cat-btn ${activeShopCategory === "all" ? "active" : ""}" data-shop-cat="all">Alle</button>`,
      ...figCats.map(
        (c) => `
        <button type="button" class="wardrobe-cat-btn ${activeShopCategory === c.id ? "active" : ""}" data-shop-cat="${c.id}">
          ${escapeHtml(c.label)}
        </button>
      `
      )
    ].join("");
  }

  const grid = document.getElementById("shopItemsGrid");
  if (!grid) return;

  const ownedSet = new Set(sm.unlockedItems);
  const catsToShow = activeShopCategory === "all" ? figCats : figCats.filter((c) => c.id === activeShopCategory);
  const items = [];
  catsToShow.forEach((cat) => {
    (SNOWMAN_CATALOG[cat.id] || []).forEach((item) => {
      // ONLY standard non-limited, visible items here (Limited items live cleanly together in #shopLimitedGrid!)
      if (!isItemLimited(item) && isItemVisibleInShopToday(item)) {
        items.push({ ...item, catId: cat.id, catLabel: cat.label });
      }
    });
  });

  if (!items.length) {
    grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:18px; color:var(--text-muted);">Ingen varer i denne kategori lige nu.</div>`;
    return;
  }

  grid.innerHTML = items
    .map((item) => {
      const owned = ownedSet.has(item.id);
      const previewSm = { ...sm, avatarType: activeShopFigure, [item.catId]: item.id };
      const thumbSvg = renderSnowmanSvg(previewSm, 78, { initials });

      return `
        <button
          type="button"
          class="webshop-card ${owned ? "is-owned" : ""}"
          data-shop-preview-item="${item.id}"
          data-shop-preview-cat="${item.catId}"
        >
          ${owned ? `<span class="webshop-badge badge-owned">Ejes</span>` : ""}
          <div class="webshop-thumb">${thumbSvg}</div>
          <div>
            <div style="font-size: 0.82rem; font-weight: 800; line-height: 1.25; margin-bottom: 2px;">${escapeHtml(item.name)}</div>
            <div style="font-size: 0.69rem; color: var(--text-muted); margin-bottom: 7px;">${escapeHtml(owned ? "I din garderobe" : item.catLabel)}</div>
            <span class="webshop-price-pill">
              ${owned ? "Ejes • Tag på" : `${item.cost} Sne • Prøv`}
            </span>
          </div>
        </button>
      `;
    })
    .join("");
}

// ---------- TRY-ON FITTING ROOM & CONFIRMATION MODAL ("Vil du købe ...?") ----------
function openShopPreviewModal(target) {
  if (!currentUser) return;
  activeShopPreviewTarget = target;
  const sm = getMySnowman();
  const prof = getPersonProfile(currentUser.name);
  const initials = getBaubleInitials(prof.displayName);

  const badgeEl = document.getElementById("shopPreviewBadge");
  const titleEl = document.getElementById("shopPreviewTitle");
  const stageEl = document.getElementById("shopPreviewAvatarStage");
  const descEl = document.getElementById("shopPreviewDesc");
  const stockEl = document.getElementById("shopPreviewStockLine");
  const qEl = document.getElementById("shopConfirmQuestion");
  const buyBtn = document.getElementById("shopConfirmBuyBtn");

  if (target.kind === "figure") {
    const fig = AVATAR_TYPES.find((t) => t.id === target.figureId);
    if (!fig) return;
    const unlockedFigs = new Set(sm.unlockedFigures || ["snowman", "bauble", "angel"]);
    const owned = fig.purchaseCost === 0 || unlockedFigs.has(fig.id);
    const previewSm = { ...sm, avatarType: fig.id };

    badgeEl.textContent = "Prøverum • Eksklusiv Figur";
    titleEl.textContent = fig.name;
    stageEl.innerHTML = renderSnowmanSvg(previewSm, 185, { initials });
    descEl.textContent = fig.desc;
    stockEl.textContent = owned ? "Du ejer allerede denne figur!" : `Pris: ${fig.purchaseCost.toLocaleString("da-DK")} Sne • Du har ${sm.points.toLocaleString("da-DK")} Sne`;

    if (owned) {
      qEl.textContent = `Vil du skifte til ${fig.name} nu?`;
      buyBtn.disabled = false;
      buyBtn.textContent = "Skift til figuren";
    } else {
      qEl.textContent = `Vil du købe ${fig.name} for ${fig.purchaseCost.toLocaleString("da-DK")} Sne?`;
      buyBtn.disabled = sm.points < fig.purchaseCost;
      buyBtn.textContent = sm.points < fig.purchaseCost ? `Mangler ${(fig.purchaseCost - sm.points).toLocaleString("da-DK")} Sne` : "Ja, køb nu";
    }
  } else {
    const item = (SNOWMAN_CATALOG[target.catId] || []).find((i) => i.id === target.itemId);
    if (!item) return;
    const owned = sm.unlockedItems.includes(item.id);
    const stock = getStockInfo(item);
    const dateInfo = getLimitedDateStatus(item);
    const santaSt = item.santaMarket ? getEffectiveSantaMarketItemState(item) : null;
    const santaOpen = !item.santaMarket || (shopConfigData.santaMarket?.isOpen !== false && santaSt?.active !== false);
    const effectiveCost = item.santaMarket ? santaSt.cost : item.cost;
    const previewFig = getPreviewAvatarForCategory(target.catId, sm.avatarType);
    const previewSm = { ...sm, avatarType: previewFig, [target.catId]: item.id };

    badgeEl.textContent = item.santaMarket
      ? `🎅 Julemandens Bod • ${item.itemType || "Skat"}`
      : item.limitedTag
      ? `Prøverum • ${item.limitedTag}`
      : "Prøverum • Se den på din figur";
    titleEl.textContent = item.name;
    stageEl.innerHTML = renderSnowmanSvg(previewSm, 185, { initials });
    descEl.textContent = item.desc || `Sådan ser ${item.name} ud på din figur.`;

    if (owned) {
      stockEl.textContent = "Du ejer allerede denne vare i din garderobe.";
      qEl.textContent = `Vil du tage ${item.name} på nu?`;
      buyBtn.disabled = false;
      buyBtn.textContent = "Tag på i Garderoben";
    } else if (!santaOpen) {
      stockEl.textContent = "Julemanden har ikke denne vare på hylden lige nu.";
      qEl.textContent = `${item.name} er midlertidigt pakket væk af Julemanden.`;
      buyBtn.disabled = true;
      buyBtn.textContent = "Ikke på hylden";
    } else if (stock.isSoldOut) {
      stockEl.textContent = `UDSOLGT (0 af ${stock.maxStock} tilbage i klassen)`;
      qEl.textContent = `${item.name} er desværre udsolgt! Hold øje med Nisse-Vinted genbrug.`;
      buyBtn.disabled = true;
      buyBtn.textContent = "Udsolgt";
    } else if (!dateInfo.available) {
      stockEl.textContent = `${dateInfo.label} • Pris: ${effectiveCost} Sne ${stock.hasLimit ? `• Kun ${stock.maxStock} stk.` : ""}`;
      qEl.textContent = dateInfo.status === "upcoming"
        ? `Denne Limited Edition åbner ${dateInfo.label}!`
        : "Denne Limited Edition er desværre udløbet.";
      buyBtn.disabled = true;
      buyBtn.textContent = dateInfo.label;
    } else {
      stockEl.textContent = `Pris: ${effectiveCost} Sne • Du har ${sm.points} Sne${stock.hasLimit ? ` • Kun ${stock.remaining} af ${stock.maxStock} tilbage` : ""}`;
      qEl.textContent = item.santaMarket
        ? `Vil du købe ${item.name} af 🎅 Julemanden for ${effectiveCost} Sne?`
        : `Vil du købe ${item.name} for ${effectiveCost} Sne?`;
      buyBtn.disabled = sm.points < effectiveCost;
      buyBtn.textContent = sm.points < effectiveCost ? `Mangler ${effectiveCost - sm.points} Sne` : "Ja, køb nu";
    }
  }

  document.getElementById("shopPreviewModal").classList.remove("hidden");
  pushOverlayHistoryGuard("shopPreviewModal");
}

function closeShopPreviewModal() {
  document.getElementById("shopPreviewModal")?.classList.add("hidden");
  activeShopPreviewTarget = null;
}

async function handleConfirmShopPreviewPurchase() {
  if (!currentUser || !activeShopPreviewTarget) return;
  const target = activeShopPreviewTarget;
  const sm = { ...getMySnowman() };

  if (target.kind === "figure") {
    const fig = AVATAR_TYPES.find((t) => t.id === target.figureId);
    if (!fig) return;
    const unlockedFigs = new Set(sm.unlockedFigures || ["snowman", "bauble", "angel"]);
    if (unlockedFigs.has(fig.id) || fig.purchaseCost === 0) {
      sm.avatarType = fig.id;
      playSound("equip");
      await saveMySnowman(sm);
      closeShopPreviewModal();
      showShopToast(`Du bruger nu figuren ${fig.name}!`);
      return;
    }
    if (sm.points < fig.purchaseCost) {
      playSound("quiz_wrong");
      return;
    }
    sm.points -= fig.purchaseCost;
    sm.unlockedFigures = Array.from(new Set([...unlockedFigs, fig.id]));
    sm.avatarType = fig.id;
    playSound("win");
    triggerConfettiBurst();
    await saveMySnowman(sm);
    closeShopPreviewModal();
    logServerActivity("shop", currentUser.name, `${getDisplayName(currentUser.name)} købte figuren ${fig.name} for ${fig.purchaseCost} Sne`);
    showShopToast(`Tillykke! Du har købt og låst op for ${fig.name}!`);
    return;
  }

  const item = (SNOWMAN_CATALOG[target.catId] || []).find((i) => i.id === target.itemId);
  if (!item) return;

  if (sm.unlockedItems.includes(item.id)) {
    sm[target.catId] = item.id;
    playSound("equip");
    await saveMySnowman(sm);
    closeShopPreviewModal();
    showShopToast(`${item.name} er nu taget på!`);
    return;
  }

  const stock = getStockInfo(item);
  const dateInfo = getLimitedDateStatus(item);
  const santaSt = item.santaMarket ? getEffectiveSantaMarketItemState(item) : null;
  const santaOpen = !item.santaMarket || (shopConfigData.santaMarket?.isOpen !== false && santaSt?.active !== false);
  const effectiveCost = item.santaMarket ? santaSt.cost : item.cost;
  if (!santaOpen || stock.isSoldOut || !dateInfo.available || sm.points < effectiveCost) {
    playSound("quiz_wrong");
    return;
  }

  sm.points -= effectiveCost;
  sm.unlockedItems = Array.from(new Set([...sm.unlockedItems, item.id]));
  sm[target.catId] = item.id;
  if (stock.hasLimit) {
    await incrementShopStockSold(item.id);
  }
  playSound("unlock");
  triggerConfettiBurst();
  await saveMySnowman(sm);
  closeShopPreviewModal();
  if (item.santaMarket) {
    logServerActivity("shop", currentUser.name, `${getDisplayName(currentUser.name)} købte "${item.name}" i 🎅 Julemandens Bod for ${effectiveCost} Sne`);
    showShopToast(`🎅 Købt hos Julemanden & gemt i din Garderobe: ${item.name}!`);
    renderShopSantaMarketSection();
  } else {
    logServerActivity("shop", currentUser.name, `${getDisplayName(currentUser.name)} købte "${item.name}" i Julebutikken for ${effectiveCost} Sne`);
    showShopToast(`Købt & gemt i din Garderobe: ${item.name}!`);
  }
}

// ============================================================================
// 🎅 JULEMANDENS BOD I JULEBUTIKKEN (10 SKATTE + SÆLG TING TIL JULEMANDEN!)
// ============================================================================
function renderShopSantaMarketSection() {
  const section = document.getElementById("shopSantaMarketSection");
  const grid = document.getElementById("shopSantaMarketGrid");
  const sellSelect = document.getElementById("playerSellToSantaItemSelect");
  const myOffersEl = document.getElementById("playerMySantaOffersList");
  if (!section || !grid || !currentUser) return;

  const sm = getMySnowman();
  const prof = getPersonProfile(currentUser.name);
  const initials = getBaubleInitials(prof.displayName);
  const ownedSet = new Set(sm.unlockedItems);
  const marketCfg = shopConfigData.santaMarket || buildDefaultSantaMarketConfig();
  const allSantaItems = getSantaMarketCatalogItems();

  if (marketCfg.isOpen === false) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 18px 12px; color: var(--text-muted); font-size: 0.85rem;">
        🎅 Julemandens Bod holder en lille kaffepause lige nu — kig forbi senere eller skriv til Julemanden!
      </div>
    `;
  } else {
    const activeItems = allSantaItems.filter((it) => getEffectiveSantaMarketItemState(it).active);
    if (!activeItems.length) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 18px 12px; color: var(--text-muted); font-size: 0.85rem;">
          Julemanden er ved at pakke nye skatte ud på hylden — kom tilbage om lidt!
        </div>
      `;
    } else {
      grid.innerHTML = activeItems
        .map((item) => {
          const st = getEffectiveSantaMarketItemState(item);
          const stock = getStockInfo(item);
          const owned = ownedSet.has(item.id);
          const previewSm = { ...sm, santa_special: item.id };
          const thumbSvg = renderSnowmanSvg(previewSm, 78, { initials });
          const badgeHtml = owned
            ? `<span class="webshop-badge badge-owned">Ejes</span>`
            : stock.isSoldOut
            ? `<span class="webshop-badge badge-soldout">Udsolgt</span>`
            : stock.hasLimit
            ? `<span class="webshop-badge badge-limited">${stock.remaining}/${stock.maxStock} stk.</span>`
            : `<span class="webshop-badge badge-limited">🎅 Skat</span>`;

          return `
            <button
              type="button"
              class="webshop-card santa-market-card ${owned ? "is-owned" : ""} ${stock.isSoldOut && !owned ? "is-soldout" : ""}"
              data-shop-preview-item="${item.id}"
              data-shop-preview-cat="santa_special"
            >
              ${badgeHtml}
              <div class="webshop-thumb">${thumbSvg}</div>
              <div>
                <div style="font-size: 0.82rem; font-weight: 800; line-height: 1.25; margin-bottom: 2px;">${escapeHtml(item.name)}</div>
                <div style="font-size: 0.68rem; color: var(--gold-light); margin-bottom: 6px;">${escapeHtml(item.itemType || "Julemandens Skat")}</div>
                <span class="webshop-price-pill">
                  ${owned ? "Ejes • Tag på" : stock.isSoldOut ? "Udsolgt" : `${st.cost} Sne • Prøv`}
                </span>
              </div>
            </button>
          `;
        })
        .join("");
    }
  }

  // Populate "Sælg en ting til Julemanden" dropdown with eligible owned items
  if (sellSelect) {
    const sellable = [];
    const seenIds = new Set();
    for (const [catId, items] of Object.entries(SNOWMAN_CATALOG)) {
      if (catId === "relic") continue;
      for (const it of items) {
        if (!it || it.starter || it.calendarOnly || seenIds.has(it.id)) continue;
        if (ownedSet.has(it.id)) {
          seenIds.add(it.id);
          sellable.push({ ...it, catId });
        }
      }
    }
    const prevVal = sellSelect.value;
    sellSelect.innerHTML =
      `<option value="">-- Vælg en ting du ejer (${sellable.length} mulige) --</option>` +
      sellable
        .map((it) => `<option value="${escapeHtml(it.catId)}::${escapeHtml(it.id)}">${escapeHtml(it.emoji || "🎁")} ${escapeHtml(it.name)} (værdi ~${it.cost || 100} Sne)</option>`)
        .join("");
    if (prevVal && sellable.some((it) => `${it.catId}::${it.id}` === prevVal)) {
      sellSelect.value = prevVal;
    }
  }

  // Show my active sell offers to Julemanden
  if (myOffersEl) {
    const myOffers = (marketCfg.sellOffers || []).filter((o) => o.sellerName === currentUser.name && o.status === "open");
    if (!myOffers.length) {
      myOffersEl.innerHTML = "";
    } else {
      myOffersEl.innerHTML = myOffers
        .map(
          (o) => `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 10px; background: rgba(250,228,168,0.08); border: 1px solid rgba(250,228,168,0.22); margin-top: 6px; font-size: 0.78rem;">
            <span>⏳ Tilbudt til Julemanden: <strong>${escapeHtml(o.itemName)}</strong> for <strong>${o.askPrice} Sne</strong></span>
            <button type="button" class="btn btn-outline btn-sm" style="padding: 3px 9px; font-size: 0.72rem;" data-cancel-santa-offer="${escapeHtml(o.id)}">Træk tilbage</button>
          </div>
        `
        )
        .join("");
    }
  }
}

async function handlePlayerSellToSantaSubmit(e) {
  e.preventDefault();
  if (!currentUser) return;
  const sel = document.getElementById("playerSellToSantaItemSelect");
  const priceInp = document.getElementById("playerSellToSantaPriceInput");
  const val = sel?.value || "";
  if (!val || !val.includes("::")) {
    showShopToast("Vælg først en af dine ting at tilbyde Julemanden!");
    return;
  }
  const [catId, itemId] = val.split("::");
  const askPrice = Math.max(5, Math.min(20000, Math.floor(Number(priceInp?.value) || 0)));
  const sm = getMySnowman();
  if (!sm.unlockedItems.includes(itemId)) {
    showShopToast("Du ejer ikke længere den ting!");
    return;
  }
  const itemObj = (SNOWMAN_CATALOG[catId] || []).find((i) => i.id === itemId);
  if (!itemObj) return;

  const marketCfg = normalizeSantaMarketConfig(shopConfigData.santaMarket);
  const dup = marketCfg.sellOffers.some((o) => o.sellerName === currentUser.name && o.itemId === itemId && o.status === "open");
  if (dup) {
    showShopToast("Du har allerede sendt et åbent tilbud på denne ting til Julemanden!");
    return;
  }

  const offer = {
    id: `so_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sellerName: currentUser.name,
    catId,
    itemId,
    itemName: itemObj.name,
    askPrice,
    status: "open",
    createdAt: new Date().toISOString()
  };

  marketCfg.sellOffers = [offer, ...marketCfg.sellOffers].slice(0, 60);
  await saveShopConfig({ ...shopConfigData, santaMarket: marketCfg });
  playSound("pop");
  logServerActivity("shop", currentUser.name, `${getDisplayName(currentUser.name)} tilbød "${itemObj.name}" til 🎅 Julemanden for ${askPrice} Sne`);
  showShopToast(`🎅 Dit salgstilbud på "${itemObj.name}" (${askPrice} Sne) er sendt til Julemanden!`);
}

async function handlePlayerCancelSantaOffer(offerId) {
  if (!currentUser) return;
  const marketCfg = normalizeSantaMarketConfig(shopConfigData.santaMarket);
  marketCfg.sellOffers = marketCfg.sellOffers.filter((o) => !(o.id === offerId && o.sellerName === currentUser.name));
  await saveShopConfig({ ...shopConfigData, santaMarket: marketCfg });
  playSound("pop");
  showShopToast("Salgstilbud trukket tilbage.");
}

// ---------- PARTNER-FIRST 1-TIL-1 BYTTEHANDEL ----------
function subscribeToClassTrades() {
  if (isFirebaseConnected) {
    if (tradesUnsub) return;
    try {
      const { collection, onSnapshot } = firestoreApi;
      tradesUnsub = onSnapshot(collection(db, "nisse_trades"), (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        classTrades = list
          .filter((t) => t.status === "open")
          .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
        updateOpenTradesCountBadge();
        if (currentMainPage === "trade") renderActiveTradesList();
      });
    } catch (e) {
      console.warn("Kunne ikke abonnere på nisse_trades:", e);
    }
  } else {
    loadLocalTrades();
  }
}

function loadLocalTrades() {
  try {
    const raw = localStorage.getItem(LOCAL_TRADES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    classTrades = list
      .filter((t) => t.status === "open")
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  } catch (_) {
    classTrades = [];
  }
  updateOpenTradesCountBadge();
}

function saveLocalTradesAll(list) {
  localStorage.setItem(LOCAL_TRADES_KEY, JSON.stringify(list));
  loadLocalTrades();
}

function updateOpenTradesCountBadge() {
  const totalOpen = classTrades.length + vintedListings.length;
  const b1 = document.getElementById("openTradesCountBadge");
  const b2 = document.getElementById("openTradesCountBadgeShop");
  const bDirect = document.getElementById("directTradesCountBadge");
  const bVint = document.getElementById("vintedCountBadge");
  if (b1) b1.textContent = String(totalOpen);
  if (b2) b2.textContent = String(totalOpen);
  if (bDirect) bDirect.textContent = String(classTrades.length);
  if (bVint) bVint.textContent = String(vintedListings.length);
}

function populateTradeTargetDropdown() {
  const select = document.getElementById("tradeTargetSelect");
  if (!select || !currentUser) return;
  const others = classRoster.filter((n) => n !== currentUser.name);
  select.innerHTML =
    `<option value="">-- Vælg først hvem du vil bytte med --</option>` +
    others
      .map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(getDisplayName(n))}</option>`)
      .join("");
  if (others.includes(selectedTradePartner)) select.value = selectedTradePartner;
  else selectedTradePartner = "";
}

function updateTradeSelectionSummary() {
  const el = document.getElementById("tradeSelectionSummary");
  if (!el) return;
  const offerArr = Array.from(tradeOfferSelected).map(findItemCatalogEntry).filter(Boolean);
  const wantArr = Array.from(tradeWantSelected).map(findItemCatalogEntry).filter(Boolean);
  const wantPts = Math.max(0, Math.floor(Number(document.getElementById("tradeWantPointsInput")?.value) || 0));
  const partnerDisp = selectedTradePartner ? getDisplayName(selectedTradePartner) : "din partner";

  if (!offerArr.length) {
    el.textContent = `Vælg mindst 1 af dine egne ting til venstre, og vælg hvad du vil have fra ${partnerDisp}.`;
    return;
  }
  const offerText = offerArr.map((i) => i.name).join(", ");
  const wantParts = [];
  if (wantArr.length) wantParts.push(wantArr.map((i) => i.name).join(", "));
  if (wantPts > 0) wantParts.push(`${wantPts} Sne`);
  el.innerHTML = `<strong>Du giver til ${escapeHtml(partnerDisp)}:</strong> ${escapeHtml(offerText)}<br><strong>Du får i bytte:</strong> ${
    wantParts.length ? escapeHtml(wantParts.join(" + ")) : "<em>(Vælg mindst 1 ting eller Sne)</em>"
  }`;
}

function renderTradeCenter() {
  if (!currentUser) return;
  const sm = getMySnowman();
  populateTradeTargetDropdown();

  const workspace = document.getElementById("tradePartnerWorkspace");
  if (workspace) workspace.classList.toggle("hidden", !selectedTradePartner);

  if (selectedTradePartner) {
    const partnerDisp = getDisplayName(selectedTradePartner);
    const partnerSm = getPersonProfile(selectedTradePartner).snowman;
    const heading = document.getElementById("tradePartnerItemsHeading");
    if (heading) heading.textContent = `${partnerDisp}s ting du kan bede om (${partnerSm.points} Sne)`;

    // 1) Picker of YOUR own tradeable items
    const offerGrid = document.getElementById("tradeOfferPickerGrid");
    if (offerGrid) {
      const ownedTradeable = sm.unlockedItems.map(findItemCatalogEntry).filter((it) => it && !it.starter);
      Array.from(tradeOfferSelected).forEach((id) => {
        if (!ownedTradeable.some((it) => it.id === id)) tradeOfferSelected.delete(id);
      });
      if (!ownedTradeable.length) {
        offerGrid.innerHTML = `<div style="grid-column:1/-1; font-size:0.8rem; color:var(--text-muted); padding:8px;">Du ejer ingen optjente eller købte ting at bytte endnu.</div>`;
      } else {
        offerGrid.innerHTML = ownedTradeable
          .map((it) => {
            const isSel = tradeOfferSelected.has(it.id);
            return `
              <button type="button" class="trade-pick-btn ${isSel ? "selected" : ""}" data-trade-offer-id="${it.id}">
                <span style="font-size: 0.74rem; font-weight: 800; line-height: 1.25;">${escapeHtml(it.name)}</span>
                <span style="font-size: 0.65rem; color: ${isSel ? "var(--ice-light)" : "var(--text-dim)"};">${isSel ? "Valgt" : "Vælg"}</span>
              </button>
            `;
          })
          .join("");
      }
    }

    // 2) Picker of PARTNER'S actual owned tradeable items!
    const wantGrid = document.getElementById("tradeWantPickerGrid");
    if (wantGrid) {
      const partnerTradeable = partnerSm.unlockedItems.map(findItemCatalogEntry).filter((it) => it && !it.starter);
      Array.from(tradeWantSelected).forEach((id) => {
        if (!partnerTradeable.some((it) => it.id === id)) tradeWantSelected.delete(id);
      });
      if (!partnerTradeable.length) {
        wantGrid.innerHTML = `<div style="grid-column:1/-1; font-size:0.8rem; color:var(--text-muted); padding:8px;">${escapeHtml(partnerDisp)} ejer ingen ekstra ting endnu — du kan stadig bytte for Sne nedenfor!</div>`;
      } else {
        wantGrid.innerHTML = partnerTradeable
          .map((it) => {
            const isSel = tradeWantSelected.has(it.id);
            return `
              <button type="button" class="trade-pick-btn ${isSel ? "selected-want" : ""}" data-trade-want-id="${it.id}">
                <span style="font-size: 0.74rem; font-weight: 800; line-height: 1.25;">${escapeHtml(it.name)}</span>
                <span style="font-size: 0.65rem; color: ${isSel ? "var(--gold-light)" : "var(--text-dim)"};">${isSel ? "Ønsket" : "Tilføj"}</span>
              </button>
            `;
          })
          .join("");
      }
    }
    updateTradeSelectionSummary();
  }

  renderActiveTradesList();
}

function renderActiveTradesList() {
  const container = document.getElementById("activeTradesList");
  if (!container || !currentUser) return;

  const visibleTrades = classTrades.filter(
    (t) => !t.targetBuyer || t.targetBuyer === currentUser.name || t.seller === currentUser.name
  );

  if (!visibleTrades.length) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 20px 10px; color: var(--text-muted); font-size: 0.85rem;">
        Ingen aktive bytte-tilbud lige nu — vælg en klassekammerat ovenfor for at starte en byttehandel.
      </div>
    `;
    return;
  }

  container.innerHTML = visibleTrades
    .map((t) => {
      const isMine = t.seller === currentUser.name;
      const isTargetedToMe = t.targetBuyer && t.targetBuyer === currentUser.name;
      const sellerDisp = getDisplayName(t.seller);
      const targetLabel = t.targetBuyer ? `Til ${getDisplayName(t.targetBuyer)}` : "Åben handel";

      const offerChips = (t.offerItemIds || [])
        .map(findItemCatalogEntry)
        .filter(Boolean)
        .map((it) => `<span class="trade-item-chip">${escapeHtml(it.name)}</span>`)
        .join("");

      const wantChipsArr = [];
      if (Number(t.wantPoints) > 0) {
        wantChipsArr.push(`<span class="trade-item-chip pts-chip">${Number(t.wantPoints)} Sne</span>`);
      }
      (t.wantItemIds || [])
        .map(findItemCatalogEntry)
        .filter(Boolean)
        .forEach((it) => {
          wantChipsArr.push(`<span class="trade-item-chip">${escapeHtml(it.name)}</span>`);
        });

      return `
        <div class="trade-card ${isMine ? "is-mine" : ""} ${isTargetedToMe ? "is-for-me" : ""}">
          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap;">
              <strong style="font-size: 0.92rem; color: #fff;">${escapeHtml(sellerDisp)}</strong>
              <span style="font-size: 0.7rem; font-weight: 800; color: var(--gold-light); background: rgba(245,207,123,0.12); border: 1px solid rgba(245,207,123,0.28); padding: 2px 9px; border-radius: 999px;">
                ${escapeHtml(targetLabel)}
              </span>
            </div>
            <div style="margin-bottom: 10px;">
              <div class="trade-card-side-label">Tilbyder</div>
              <div class="trade-items-chips">${offerChips || "<em>Ingen</em>"}</div>
            </div>
            <div>
              <div class="trade-card-side-label">Ønsker i bytte</div>
              <div class="trade-items-chips">${wantChipsArr.join("") || "<em>Gratis</em>"}</div>
            </div>
          </div>

          <div style="padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.07);">
            ${
              isMine
                ? `<button type="button" class="btn btn-outline btn-sm" style="width: 100%; border-color: rgba(244,63,94,0.5); color: #fecdd3;" data-cancel-trade="${escapeHtml(t.id)}">
                     Annullér tilbud
                   </button>`
                : `<button type="button" class="btn btn-gold btn-sm" style="width: 100%;" data-accept-trade="${escapeHtml(t.id)}">
                     Gennemfør Bytte
                   </button>`
            }
          </div>
        </div>
      `;
    })
    .join("");
}

async function handleCreateTradeOffer() {
  if (!currentUser) return;
  if (!selectedTradePartner) {
    playSound("quiz_wrong");
    showTradeToast("Vælg først hvem i klassen du vil bytte med!", true);
    return;
  }
  const sm = getMySnowman();
  const offerItemIds = Array.from(tradeOfferSelected).filter((id) => {
    const meta = findItemCatalogEntry(id);
    return meta && !meta.starter && sm.unlockedItems.includes(id);
  });
  const wantPoints = Math.max(0, Math.min(10000, Math.floor(Number(document.getElementById("tradeWantPointsInput")?.value) || 0)));
  const wantItemIds = Array.from(tradeWantSelected).filter((id) => {
    const meta = findItemCatalogEntry(id);
    return meta && !meta.starter;
  });

  if (!offerItemIds.length) {
    playSound("quiz_wrong");
    showTradeToast("Vælg mindst 1 af dine egne ting, som du vil give i bytte.", true);
    return;
  }
  if (wantPoints <= 0 && !wantItemIds.length) {
    playSound("quiz_wrong");
    showTradeToast("Vælg enten en af modpartens ting eller et beløb i Sne.", true);
    return;
  }

  const tradeDoc = {
    id: "tr_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    seller: currentUser.name,
    targetBuyer: selectedTradePartner,
    offerItemIds,
    wantPoints,
    wantItemIds,
    status: "open",
    buyer: null,
    createdAt: new Date().toISOString(),
    completedAt: null
  };

  if (isFirebaseConnected && !isSantaTestMode) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_trades", tradeDoc.id), tradeDoc);
  } else {
    const raw = localStorage.getItem(LOCAL_TRADES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(tradeDoc);
    saveLocalTradesAll(list);
  }

  tradeOfferSelected.clear();
  tradeWantSelected.clear();
  const ptsInput = document.getElementById("tradeWantPointsInput");
  if (ptsInput) ptsInput.value = "0";
  playSound("unlock");
  logServerActivity("shop", currentUser.name, `${getDisplayName(currentUser.name)} sendte et bytte-tilbud til ${getDisplayName(selectedTradePartner)}`);
  showTradeToast(`Bytte-tilbud sendt til ${getDisplayName(selectedTradePartner)}!`);
  renderTradeCenter();
}

async function handleCancelTradeOffer(tradeId) {
  if (!currentUser) return;
  playSound("pop");
  if (isFirebaseConnected && !isSantaTestMode) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_trades", tradeId), { status: "cancelled" }, { merge: true });
  } else {
    const raw = localStorage.getItem(LOCAL_TRADES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    saveLocalTradesAll(list.map((t) => (t.id === tradeId ? { ...t, status: "cancelled" } : t)));
    renderActiveTradesList();
  }
  showTradeToast("Dit bytte-tilbud blev annulleret.");
}

function removeTradedItemsFromSnowman(smObj, removedIds) {
  const removeSet = new Set(removedIds);
  const next = {
    ...smObj,
    unlockedItems: (smObj.unlockedItems || []).filter((id) => !removeSet.has(id))
  };
  for (const catId of Object.keys(SNOWMAN_CATALOG)) {
    if (removeSet.has(next[catId])) {
      next[catId] = getStarterItemIdForCategory(catId);
    }
  }
  return normalizeSnowmanProfile(next);
}

async function handleAcceptTradeOffer(tradeId) {
  if (!currentUser) return;
  const trade = classTrades.find((t) => t.id === tradeId);
  if (!trade || trade.status !== "open") {
    showTradeToast("Dette bytte-tilbud er ikke længere aktivt.", true);
    return;
  }
  if (trade.seller === currentUser.name) return;
  if (trade.targetBuyer && trade.targetBuyer !== currentUser.name) {
    showTradeToast("Dette tilbud er kun til en anden klassekammerat.", true);
    return;
  }

  if (isFirebaseConnected && !isSantaTestMode) await loadClassRosterAndProfiles();

  const sellerName = trade.seller;
  const buyerName = currentUser.name;
  const sellerSm = getPersonProfile(sellerName).snowman;
  const buyerSm = getPersonProfile(buyerName).snowman;

  const offerIds = trade.offerItemIds || [];
  const wantIds = trade.wantItemIds || [];
  const wantPts = Math.max(0, Number(trade.wantPoints) || 0);

  if (!offerIds.every((id) => sellerSm.unlockedItems.includes(id))) {
    playSound("quiz_wrong");
    showTradeToast("Sælgeren ejer ikke længere alle tingene i tilbuddet.", true);
    if (isFirebaseConnected && !isSantaTestMode) {
      const { doc, setDoc } = firestoreApi;
      await setDoc(doc(db, "nisse_trades", tradeId), { status: "cancelled" }, { merge: true });
    }
    return;
  }
  if (buyerSm.points < wantPts) {
    playSound("quiz_wrong");
    showTradeToast(`Du mangler ${wantPts - buyerSm.points} Sne for at gennemføre handlen.`, true);
    return;
  }
  const missingWant = wantIds.filter((id) => !buyerSm.unlockedItems.includes(id));
  if (missingWant.length) {
    const names = missingWant.map((id) => findItemCatalogEntry(id)?.name || id).join(", ");
    playSound("quiz_wrong");
    showTradeToast(`Du mangler følgende ting for at bytte: ${names}`, true);
    return;
  }
  if (!confirm(`Vil du gennemføre byttehandlen med ${getDisplayName(sellerName)}?`)) return;

  let nextSellerSm = removeTradedItemsFromSnowman(sellerSm, offerIds);
  nextSellerSm.unlockedItems = Array.from(new Set([...nextSellerSm.unlockedItems, ...wantIds]));
  nextSellerSm.points = Math.max(0, (Number(nextSellerSm.points) || 0) + wantPts);
  nextSellerSm = normalizeSnowmanProfile(nextSellerSm);

  let nextBuyerSm = removeTradedItemsFromSnowman(buyerSm, wantIds);
  nextBuyerSm.unlockedItems = Array.from(new Set([...nextBuyerSm.unlockedItems, ...offerIds]));
  nextBuyerSm.points = Math.max(0, (Number(nextBuyerSm.points) || 0) - wantPts);
  nextBuyerSm = normalizeSnowmanProfile(nextBuyerSm);

  const nowIso = new Date().toISOString();
  classProfiles[sellerName] = { ...(classProfiles[sellerName] || {}), snowman: nextSellerSm, updatedAt: nowIso };
  classProfiles[buyerName] = { ...(classProfiles[buyerName] || {}), snowman: nextBuyerSm, updatedAt: nowIso };

  if (isFirebaseConnected && !isSantaTestMode) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [sellerName]: classProfiles[sellerName], [buyerName]: classProfiles[buyerName] } }, { merge: true });
    await setDoc(doc(db, "nisse_trades", tradeId), { status: "completed", buyer: buyerName, completedAt: nowIso }, { merge: true });
  } else {
    if (!isSantaTestMode) localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
    const raw = localStorage.getItem(LOCAL_TRADES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    saveLocalTradesAll(list.map((t) => (t.id === tradeId ? { ...t, status: "completed", buyer: buyerName, completedAt: nowIso } : t)));
  }

  playSound("win");
  triggerConfettiBurst();
  renderHomeSnowmanWidget();
  renderSnowmanStudio();
  renderTradeCenter();
  renderBaubleArenas();
  logServerActivity("shop", buyerName, `${getDisplayName(buyerName)} gennemførte en byttehandel med ${getDisplayName(sellerName)}${wantPts > 0 ? ` (${wantPts} Sne)` : ""}`);
  showTradeToast(`Byttehandel gennemført med ${getDisplayName(sellerName)}! Dine nye ting ligger i Garderoben.`);
}

// ---------- NISSE-VINTED (GENBRUG — SÆLG BRUGTE TING VIDERE!) ----------
function subscribeToVintedListings() {
  if (isFirebaseConnected) {
    if (vintedUnsub) return;
    try {
      const { collection, onSnapshot } = firestoreApi;
      vintedUnsub = onSnapshot(collection(db, "nisse_vinted"), (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        vintedListings = list
          .filter((l) => l.status === "open")
          .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
        updateOpenTradesCountBadge();
        if (currentMainPage === "trade" && activeTradeSubTab === "vinted") renderVintedCenter();
      });
    } catch (e) {
      console.warn("Kunne ikke abonnere på nisse_vinted:", e);
    }
  } else {
    loadLocalVinted();
  }
}

function loadLocalVinted() {
  try {
    const raw = localStorage.getItem(LOCAL_VINTED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    vintedListings = list
      .filter((l) => l.status === "open")
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  } catch (_) {
    vintedListings = [];
  }
  updateOpenTradesCountBadge();
}

function saveLocalVintedAll(list) {
  localStorage.setItem(LOCAL_VINTED_KEY, JSON.stringify(list));
  loadLocalVinted();
}

function renderVintedCenter() {
  if (!currentUser) return;
  const sm = getMySnowman();

  // Populate sell dropdown with user's owned non-starter items
  const sel = document.getElementById("vintedSellItemSelect");
  if (sel) {
    const prev = sel.value;
    const ownedTradeable = sm.unlockedItems.map(findItemCatalogEntry).filter((it) => it && !it.starter);
    sel.innerHTML =
      `<option value="">-- Vælg en af dine ting (${ownedTradeable.length}) --</option>` +
      ownedTradeable
        .map((it) => `<option value="${escapeHtml(it.id)}">${escapeHtml(it.name)} (Nypris: ${it.cost} Sne)</option>`)
        .join("");
    if (ownedTradeable.some((it) => it.id === prev)) sel.value = prev;
  }

  const grid = document.getElementById("vintedListingsGrid");
  if (!grid) return;

  if (!vintedListings.length) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 22px 10px; color: var(--text-muted); font-size: 0.85rem;">
        Ingen brugte ting til salg på Nisse-Vinted endnu — vær den første til at sælge en ting videre ovenfor!
      </div>
    `;
    return;
  }

  grid.innerHTML = vintedListings
    .map((l) => {
      const item = findItemCatalogEntry(l.itemId);
      if (!item) return "";
      const isMine = l.seller === currentUser.name;
      const sellerDisp = getDisplayName(l.seller);
      const alreadyOwn = sm.unlockedItems.includes(l.itemId);
      const previewFig = item.figureType === "all" ? sm.avatarType : item.figureType;
      const previewSvg = renderSnowmanSvg({ ...sm, avatarType: previewFig, [item.catId]: item.id }, 74);

      return `
        <div class="trade-card ${isMine ? "is-mine" : ""}">
          <div style="display: flex; gap: 12px; align-items: center;">
            <div class="webshop-thumb" style="width: 78px; height: 84px; flex-shrink: 0;">${previewSvg}</div>
            <div style="min-width: 0; flex: 1;">
              <span class="kicker-label" style="color: var(--emerald-light); margin-bottom: 2px;">Genbrug • Nisse-Vinted</span>
              <div style="font-size: 0.94rem; font-weight: 800; color: #fff;">${escapeHtml(item.name)}</div>
              <div style="font-size: 0.76rem; color: var(--text-muted); margin-bottom: 6px;">Sælges af <strong>${escapeHtml(sellerDisp)}</strong></div>
              <span class="webshop-price-pill">${Number(l.price)} Sne</span>
            </div>
          </div>

          <div style="padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.07);">
            ${
              isMine
                ? `<button type="button" class="btn btn-outline btn-sm" style="width: 100%; border-color: rgba(244,63,94,0.5); color: #fecdd3;" data-vinted-cancel="${escapeHtml(l.id)}">
                     Fjern fra Nisse-Vinted
                   </button>`
                : alreadyOwn
                ? `<button type="button" class="btn btn-outline btn-sm" style="width: 100%;" disabled>Du ejer den allerede</button>`
                : `<button type="button" class="btn btn-gold btn-sm" style="width: 100%;" data-vinted-buy="${escapeHtml(l.id)}">
                     Køb brugt for ${Number(l.price)} Sne
                   </button>`
            }
          </div>
        </div>
      `;
    })
    .join("");
}

async function handlePostVintedListing() {
  if (!currentUser) return;
  const sm = getMySnowman();
  const itemId = document.getElementById("vintedSellItemSelect")?.value || "";
  const price = Math.max(5, Math.min(10000, Math.floor(Number(document.getElementById("vintedSellPriceInput")?.value) || 0)));
  const item = findItemCatalogEntry(itemId);

  if (!item || item.starter || !sm.unlockedItems.includes(itemId)) {
    playSound("quiz_wrong");
    showTradeToast("Vælg en af dine egne ting du vil sælge på Nisse-Vinted.", true);
    return;
  }

  const listing = {
    id: "vnt_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    seller: currentUser.name,
    itemId,
    price,
    status: "open",
    buyer: null,
    createdAt: new Date().toISOString()
  };

  if (isFirebaseConnected && !isSantaTestMode) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_vinted", listing.id), listing);
  } else {
    const raw = localStorage.getItem(LOCAL_VINTED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(listing);
    saveLocalVintedAll(list);
  }

  playSound("unlock");
  logServerActivity("shop", currentUser.name, `${getDisplayName(currentUser.name)} satte "${item.name}" til salg på Nisse-Vinted for ${price} Sne`);
  showTradeToast(`${item.name} er nu sat til salg på Nisse-Vinted for ${price} Sne!`);
  renderVintedCenter();
}

async function handleCancelVintedListing(listingId) {
  playSound("pop");
  if (isFirebaseConnected && !isSantaTestMode) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_vinted", listingId), { status: "cancelled" }, { merge: true });
  } else {
    const raw = localStorage.getItem(LOCAL_VINTED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    saveLocalVintedAll(list.map((l) => (l.id === listingId ? { ...l, status: "cancelled" } : l)));
    renderVintedCenter();
  }
  showTradeToast("Opslag fjernet fra Nisse-Vinted.");
}

async function handleBuyVintedListing(listingId) {
  if (!currentUser) return;
  const listing = vintedListings.find((l) => l.id === listingId);
  if (!listing || listing.status !== "open" || listing.seller === currentUser.name) return;

  const item = findItemCatalogEntry(listing.itemId);
  if (!item) return;

  if (isFirebaseConnected && !isSantaTestMode) await loadClassRosterAndProfiles();

  const sellerName = listing.seller;
  const buyerName = currentUser.name;
  const sellerSm = getPersonProfile(sellerName).snowman;
  const buyerSm = getPersonProfile(buyerName).snowman;
  const price = Math.max(5, Number(listing.price) || 0);

  if (!sellerSm.unlockedItems.includes(listing.itemId)) {
    playSound("quiz_wrong");
    showTradeToast("Sælgeren ejer ikke længere denne vare.", true);
    if (isFirebaseConnected && !isSantaTestMode) {
      const { doc, setDoc } = firestoreApi;
      await setDoc(doc(db, "nisse_vinted", listingId), { status: "cancelled" }, { merge: true });
    }
    return;
  }
  if (buyerSm.unlockedItems.includes(listing.itemId)) {
    showTradeToast("Du ejer allerede denne vare!", true);
    return;
  }
  if (buyerSm.points < price) {
    playSound("quiz_wrong");
    showTradeToast(`Du mangler ${price - buyerSm.points} Sne for at købe ${item.name}.`, true);
    return;
  }

  if (!confirm(`Vil du købe ${item.name} brugt af ${getDisplayName(sellerName)} for ${price} Sne?`)) return;

  let nextSellerSm = removeTradedItemsFromSnowman(sellerSm, [listing.itemId]);
  nextSellerSm.points = Math.max(0, (Number(nextSellerSm.points) || 0) + price);
  nextSellerSm = normalizeSnowmanProfile(nextSellerSm);

  let nextBuyerSm = { ...buyerSm };
  nextBuyerSm.points = Math.max(0, (Number(nextBuyerSm.points) || 0) - price);
  nextBuyerSm.unlockedItems = Array.from(new Set([...nextBuyerSm.unlockedItems, listing.itemId]));
  nextBuyerSm = normalizeSnowmanProfile(nextBuyerSm);

  const nowIso = new Date().toISOString();
  classProfiles[sellerName] = { ...(classProfiles[sellerName] || {}), snowman: nextSellerSm, updatedAt: nowIso };
  classProfiles[buyerName] = { ...(classProfiles[buyerName] || {}), snowman: nextBuyerSm, updatedAt: nowIso };

  if (isFirebaseConnected && !isSantaTestMode) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [sellerName]: classProfiles[sellerName], [buyerName]: classProfiles[buyerName] } }, { merge: true });
    await setDoc(doc(db, "nisse_vinted", listingId), { status: "sold", buyer: buyerName, soldAt: nowIso }, { merge: true });
  } else {
    if (!isSantaTestMode) localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
    const raw = localStorage.getItem(LOCAL_VINTED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    saveLocalVintedAll(list.map((l) => (l.id === listingId ? { ...l, status: "sold", buyer: buyerName, soldAt: nowIso } : l)));
  }

  playSound("win");
  triggerConfettiBurst();
  renderHomeSnowmanWidget();
  renderSnowmanStudio();
  renderVintedCenter();
  renderBaubleArenas();
  logServerActivity("shop", buyerName, `${getDisplayName(buyerName)} købte "${item.name}" af ${getDisplayName(sellerName)} på Nisse-Vinted for ${price} Sne`);
  showTradeToast(`Købt brugt på Nisse-Vinted: ${item.name}! Den ligger nu i din Garderobe.`);
}

function setupShopAndTradeInteractions() {
  // Carousel navigation & auto-advance
  document.getElementById("shopCarouselPrev")?.addEventListener("click", () => {
    playSound("slide");
    goToShopCarouselSlide(shopCarouselIdx - 1);
  });
  document.getElementById("shopCarouselNext")?.addEventListener("click", () => {
    playSound("slide");
    goToShopCarouselSlide(shopCarouselIdx + 1);
  });
  document.getElementById("shopCarouselDots")?.addEventListener("click", (e) => {
    const dot = e.target.closest("[data-carousel-dot]");
    if (!dot) return;
    playSound("pop");
    goToShopCarouselSlide(Number(dot.getAttribute("data-carousel-dot")));
  });
  document.getElementById("shopCarouselTrack")?.addEventListener("click", (e) => {
    const itemBtn = e.target.closest("[data-carousel-preview-item]");
    if (itemBtn) {
      playSound("pop");
      openShopPreviewModal({
        kind: "item",
        itemId: itemBtn.getAttribute("data-carousel-preview-item"),
        catId: itemBtn.getAttribute("data-carousel-preview-cat")
      });
      return;
    }
    const figBtn = e.target.closest("[data-carousel-preview-figure]");
    if (figBtn) {
      playSound("pop");
      openShopPreviewModal({ kind: "figure", figureId: figBtn.getAttribute("data-carousel-preview-figure") });
    }
  });
  if (!shopCarouselTimer) {
    shopCarouselTimer = setInterval(() => {
      if (currentMainPage === "shop") goToShopCarouselSlide(shopCarouselIdx + 1);
    }, 6500);
  }

  // Exclusive Figures Showcase
  document.getElementById("shopExclusiveFiguresGrid")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-preview-figure]");
    if (!btn) return;
    playSound("pop");
    openShopPreviewModal({ kind: "figure", figureId: btn.getAttribute("data-preview-figure") });
  });

  // Webshop Filter & Product Preview
  document.getElementById("shopFigureFilterBar")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-shop-fig]");
    if (!btn) return;
    playSound("slide");
    activeShopFigure = btn.getAttribute("data-shop-fig");
    activeShopCategory = "all";
    renderShopCatalog();
  });

  document.getElementById("shopCategoryFilterBar")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-shop-cat]");
    if (!btn) return;
    playSound("pop");
    activeShopCategory = btn.getAttribute("data-shop-cat");
    renderShopCatalog();
  });

  const onPreviewGridClick = (e) => {
    const card = e.target.closest("[data-shop-preview-item]");
    if (!card || !currentUser) return;
    playSound("pop");
    openShopPreviewModal({
      kind: "item",
      itemId: card.getAttribute("data-shop-preview-item"),
      catId: card.getAttribute("data-shop-preview-cat")
    });
  };
  document.getElementById("shopLimitedGrid")?.addEventListener("click", onPreviewGridClick);
  document.getElementById("shopSantaMarketGrid")?.addEventListener("click", onPreviewGridClick);
  document.getElementById("shopSantaChatJumpBtn")?.addEventListener("click", () => {
    playSound("pop");
    navigateToPage("chat");
    switchChatTab("santa_chat");
  });
  document.getElementById("playerSellToSantaForm")?.addEventListener("submit", handlePlayerSellToSantaSubmit);
  document.getElementById("playerMySantaOffersList")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cancel-santa-offer]");
    if (!btn) return;
    handlePlayerCancelSantaOffer(btn.getAttribute("data-cancel-santa-offer"));
  });
  document.getElementById("shopItemsGrid")?.addEventListener("click", onPreviewGridClick);

  // Try-On & Confirm Purchase Modal
  document.getElementById("closeShopPreviewModalBtn")?.addEventListener("click", closeShopPreviewModal);
  document.getElementById("shopCancelBuyBtn")?.addEventListener("click", closeShopPreviewModal);
  document.getElementById("shopConfirmBuyBtn")?.addEventListener("click", handleConfirmShopPreviewPurchase);

  // Trade & Nisse-Vinted Sub-Tabs
  document.querySelectorAll("[data-trade-sub]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("slide");
      switchTradeSubTab(btn.getAttribute("data-trade-sub"));
    });
  });

  document.getElementById("tradeTargetSelect")?.addEventListener("change", (e) => {
    selectedTradePartner = e.target.value;
    tradeWantSelected.clear();
    playSound("pop");
    renderTradeCenter();
  });

  document.getElementById("tradeOfferPickerGrid")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-trade-offer-id]");
    if (!btn) return;
    playSound("pop");
    const id = btn.getAttribute("data-trade-offer-id");
    if (tradeOfferSelected.has(id)) tradeOfferSelected.delete(id);
    else tradeOfferSelected.add(id);
    renderTradeCenter();
  });

  document.getElementById("tradeWantPickerGrid")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-trade-want-id]");
    if (!btn) return;
    playSound("pop");
    const id = btn.getAttribute("data-trade-want-id");
    if (tradeWantSelected.has(id)) tradeWantSelected.delete(id);
    else tradeWantSelected.add(id);
    renderTradeCenter();
  });

  document.getElementById("tradeWantPointsInput")?.addEventListener("input", updateTradeSelectionSummary);
  document.getElementById("createTradeOfferBtn")?.addEventListener("click", handleCreateTradeOffer);
  document.getElementById("refreshTradesBtn")?.addEventListener("click", async () => {
    playSound("pop");
    if (isFirebaseConnected) await loadClassRosterAndProfiles();
    else loadLocalTrades();
    renderTradeCenter();
  });

  document.getElementById("activeTradesList")?.addEventListener("click", async (e) => {
    const cancelBtn = e.target.closest("[data-cancel-trade]");
    if (cancelBtn) {
      await handleCancelTradeOffer(cancelBtn.getAttribute("data-cancel-trade"));
      return;
    }
    const acceptBtn = e.target.closest("[data-accept-trade]");
    if (acceptBtn) {
      await handleAcceptTradeOffer(acceptBtn.getAttribute("data-accept-trade"));
    }
  });

  // Nisse-Vinted Listeners
  document.getElementById("vintedPostBtn")?.addEventListener("click", handlePostVintedListing);
  document.getElementById("refreshVintedBtn")?.addEventListener("click", async () => {
    playSound("pop");
    if (isFirebaseConnected) await loadClassRosterAndProfiles();
    else loadLocalVinted();
    renderVintedCenter();
  });
  document.getElementById("vintedListingsGrid")?.addEventListener("click", async (e) => {
    const cancelBtn = e.target.closest("[data-vinted-cancel]");
    if (cancelBtn) {
      await handleCancelVintedListing(cancelBtn.getAttribute("data-vinted-cancel"));
      return;
    }
    const buyBtn = e.target.closest("[data-vinted-buy]");
    if (buyBtn) {
      await handleBuyVintedListing(buyBtn.getAttribute("data-vinted-buy"));
    }
  });
}

function openCalendarDoorModal(day) {
  const entry = calendarDays[String(day)] || {
    title: `Låge ${day} • Glædelig ${day}. december!`,
    summary: "",
    body: "Nissechefen er i fuld gang med at skrive dagens afsnit til julekalenderen – kig forbi igen lige om lidt! 🎅✨"
  };

  document.getElementById("readerDayKicker").textContent = `✨ Låge ${day} • ${day}. December`;
  document.getElementById("readerTitle").textContent = entry.title;

  const sumBox = document.getElementById("readerSummaryBox");
  const sumText = document.getElementById("readerSummaryText");
  const cleanSummary = (entry.summary || "").trim();
  if (sumBox && sumText) {
    if (cleanSummary) {
      sumText.textContent = cleanSummary;
      sumBox.classList.remove("hidden");
    } else {
      sumText.textContent = "";
      sumBox.classList.add("hidden");
    }
  }

  document.getElementById("readerBodyText").textContent = entry.body;

  // Vis dagens Svævende Julekalender-Relikvie (og giv mulighed for straks at tage det på!)
  const relicBox = document.getElementById("readerRelicRewardBox");
  const relic = getCalendarRelicForDay(day);
  if (relicBox) {
    if (relic && currentUser && isCalendarDoorUnlockable(day)) {
      const sm = getMySnowman();
      const prof = getPersonProfile(currentUser.name);
      const initials = getBaubleInitials(prof.displayName);
      const alreadyEq = sm.relic === relic.id;
      document.getElementById("readerRelicPreview").innerHTML = renderSnowmanSvg({ ...sm, relic: relic.id }, 88, { initials });
      document.getElementById("readerRelicKicker").textContent = `✨ Låge ${day} Svævende Relikvie • ${relic.itemType || "Relikvie"}`;
      document.getElementById("readerRelicName").textContent = `${relic.emoji} ${relic.name}`;
      document.getElementById("readerRelicDesc").textContent = relic.desc || "";
      document.getElementById("readerRelicBuff").textContent = relic.buffLabel ? `🎮 I 3D-spillene: ${relic.buffLabel}` : "";
      const eqBtn = document.getElementById("readerEquipRelicBtn");
      if (eqBtn) {
        eqBtn.textContent = alreadyEq ? "✅ Udstyret på din figur!" : "✨ Tag relikvie på nu";
        eqBtn.disabled = alreadyEq;
        eqBtn.onclick = async () => {
          playSound("unlock");
          const curSm = { ...getMySnowman() };
          curSm.unlockedItems = Array.from(new Set([...curSm.unlockedItems, relic.id]));
          curSm.relic = relic.id;
          await saveMySnowman(curSm);
          eqBtn.textContent = "✅ Udstyret på din figur!";
          eqBtn.disabled = true;
          triggerConfettiBurst();
        };
      }
      relicBox.classList.remove("hidden");
    } else {
      relicBox.classList.add("hidden");
    }
  }

  document.getElementById("calendarReaderModal").classList.remove("hidden");
  pushOverlayHistoryGuard("calendarReaderModal");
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
  const now = getEffectiveDate();
  if (now.getMonth() === 11 && now.getDate() >= 1 && now.getDate() <= 24) {
    select.value = String(now.getDate());
  }
  loadSelectedDayIntoAdminCalendarEditor();
}

function loadSelectedDayIntoAdminCalendarEditor() {
  const day = document.getElementById("adminCalDaySelect").value || "1";
  const existing = calendarDays[String(day)];
  document.getElementById("adminCalTitleInput").value = existing ? existing.title : "";
  const sumEl = document.getElementById("adminCalSummaryInput");
  if (sumEl) sumEl.value = existing && existing.summary ? existing.summary : "";
  document.getElementById("adminCalBodyInput").value = existing ? existing.body : "";
  document.getElementById("adminCalForceOpenCheckbox").checked = Boolean(existing && existing.forceOpen);
}

function generateAutoSummaryFromLiveLog() {
  const sumEl = document.getElementById("adminCalSummaryInput");
  if (!sumEl) return;
  playSound("pop");

  const todayStr = getTodayDateKey();
  const todaysEvents = adminActivityLog.filter((ev) => (ev.iso || "").slice(0, 10) === todayStr);
  const gameEvents = todaysEvents.filter((ev) => ev.cat === "game");
  const shopEvents = todaysEvents.filter((ev) => ev.cat === "shop");
  const quizEvents = todaysEvents.filter((ev) => ev.cat === "calendar" && String(ev.msg || "").includes("Quiz"));

  // Find dagens førende i Sne
  const topSneStudent = [...classRoster]
    .map((n) => ({ name: getDisplayName(n), sne: getPersonProfile(n).snowman.points || 0 }))
    .sort((a, b) => b.sne - a.sne)[0];

  const lines = [];
  if (gameEvents.length) lines.push(`• Der er blevet spillet ${gameEvents.length} runder minigames i dag!`);
  if (shopEvents.length) lines.push(`• ${shopEvents.length} handler i Julebutikken / Nisse-Vinted — bl.a. ${shopEvents[0].msg}.`);
  if (quizEvents.length) lines.push(`• ${quizEvents.length} elever har klaret Dagens Jule-Quiz.`);
  if (topSneStudent && topSneStudent.sne > 0) {
    lines.push(`• Lige nu fører ${topSneStudent.name} Sne-ranglisten med ${topSneStudent.sne.toLocaleString("da-DK")} Sne!`);
  }

  if (!lines.length) {
    sumEl.value = "I dag har nisserne været på spil i klassen — husk at åbne lågen, tage Dagens Quiz og tjekke Julebutikken!";
  } else {
    sumEl.value = lines.join("\n");
  }
  sumEl.focus();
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
      const sumTrim = (e.summary || "").trim();
      return `
        <div class="hairline-row" style="align-items: flex-start;">
          <div style="flex: 1; min-width: 180px;">
            <strong>Låge ${d}: ${escapeHtml(e.title)}</strong>
            ${sumTrim ? `<span style="font-size:0.7rem; color:var(--gold-light); margin-left:6px;">📜 Resumé</span>` : ""}
            <span style="font-size:0.75rem; color:${e.forceOpen ? "var(--emerald-light)" : "var(--text-muted)"}; margin-left:8px;">
              ${e.forceOpen ? "🔓 Åben nu" : `📅 Åbner ${d}. dec`}
            </span>
            ${
              sumTrim
                ? `<div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px; border-left:2px solid rgba(250,228,168,0.4); padding-left:8px; white-space:pre-line;">${escapeHtml(sumTrim)}</div>`
                : ""
            }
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
  const summary = (document.getElementById("adminCalSummaryInput")?.value || "").trim();
  const body = document.getElementById("adminCalBodyInput").value.trim();
  const forceOpen = document.getElementById("adminCalForceOpenCheckbox").checked;

  await saveCalendarDayEntry(day, {
    title,
    summary,
    body,
    forceOpen,
    updatedAt: new Date().toISOString()
  });

  logServerActivity("admin", "Julemanden", `Julemanden udgav Julekalender Låge ${day}: "${title}"${summary ? " (med Dagens Resumé)" : ""}`);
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
  const allowed = AVATAR_TYPES.filter((t) => (!t.onlyForWilliam || canBeGod) && !t.purchaseCost && !t.adminOnlyGrant);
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
  const wizCard = document.querySelector("#onboardingModal .onboarding-modal-card");
  if (wizCard) wizCard.scrollTop = 0;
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
    logServerActivity("auth", currentUser.name, `${getDisplayName(currentUser.name)} oprettede sin Nisseprofil (figur: ${safeAvatarType})`);
    document.getElementById("onboardingModal").classList.add("hidden");

    refreshHeaderAndHomeUI();
    renderHomeSnowmanWidget();
    renderSnowmanStudio();
    renderBaubleArenas();
    populateProfileForm();
    renderStudentDropdown();
    setTimeout(() => triggerWelcomePopupsSequence(), 500);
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
  if (!currentUser || isCurrentUserObserver()) return;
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
  const others = classRoster.filter((n) => n !== currentUser.name && !isPersonObserver(n));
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
  const prof = getPersonProfile(originalName);
  const isObs = Boolean(prof.isObserver);
  const status = isObs ? "excluded" : getClassmateStatus(originalName);
  const note = getClassmateNote(originalName);
  const isSelf = currentUser && originalName === currentUser.name;
  const isTopGuess = !isObs && currentUser && currentUser.topGuess === originalName;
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
      ${isObs ? `<div style="font-size: 0.64rem; font-weight: 800; background: rgba(56,189,248,0.22); border: 1px solid rgba(56,189,248,0.55); color: #bae6fd; padding: 2px 8px; border-radius: 999px; margin-bottom: 4px;">👀 OBSERVATØR</div>` : ""}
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
        ${!isObs && status !== "possible" ? `<button type="button" class="bauble-pill-btn" data-quick-status="possible" data-person="${escapeHtml(originalName)}">⛄ Mulig</button>` : ""}
        ${!isObs && status !== "suspect" ? `<button type="button" class="bauble-pill-btn" data-quick-status="suspect" data-person="${escapeHtml(originalName)}">⭐ Mistænk</button>` : ""}
        ${!isObs && status !== "excluded" ? `<button type="button" class="bauble-pill-btn" data-quick-status="excluded" data-person="${escapeHtml(originalName)}">❄️ Udeluk</button>` : ""}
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
    if (isPersonObserver(name)) {
      excludedNames.push({ name, idx });
      return;
    }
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

let lastMouseBaubleHandledAt = 0;

function setupBaubleInteractions() {
  ["arenaPossible", "arenaSuspect", "arenaExcluded"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("pointerdown", handleBaublePointerDown);
    el.addEventListener("click", handleBaubleArenaClick);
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

function handleBaubleArenaClick(e) {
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

  // On touch / grid mode, normal click opens the modal without interfering with vertical scroll!
  if (Date.now() - lastMouseBaubleHandledAt < 350) return;
  const bauble = e.target.closest(".snowman-detective-card, .julekugle-item");
  if (!bauble || !currentUser) return;
  const person = bauble.getAttribute("data-person");
  if (person) {
    playSound("pop");
    openBaubleModal(person);
  }
}

function handleBaublePointerDown(e) {
  if (e.target.closest("[data-quick-status]")) return;

  // CRITICAL MOBILE SCROLL FIX: In Grid mode on touch devices, DO NOT capture pointer or drag cards!
  // Let the browser handle native smooth vertical scrolling, and let normal click open the modal.
  if (detectiveLayoutMode === "grid" && e.pointerType !== "mouse") {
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
    lastMouseBaubleHandledAt = Date.now();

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
  pushOverlayHistoryGuard("baubleModal");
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
  const prof = getPersonProfile(currentUser.name);
  const lastName = document.getElementById("profileLastNameInput").value.trim();
  const disp = prof.adminOverrideName || prof.customFirstName
    ? (lastName ? `${prof.firstName} ${lastName}`.trim() : prof.firstName)
    : buildLockedDisplayName(currentUser.name, lastName);
  const nick = document.getElementById("profileNicknameInput").value.trim();

  const sm = getMySnowman();
  const lvl = getXpLevelInfo(sm.xp);
  document.getElementById("profileBaublePreview").innerHTML = `
    <div class="snowman-detective-card" style="cursor: default; width: 184px;">
      <div class="snowman-ball-pill">Lvl ${lvl.level} • ${sm.points} Sne • ${lvl.xp} XP</div>
      ${renderSnowmanSvg(sm, 118, { initials: getBaubleInitials(disp) })}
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
  logServerActivity("auth", currentUser.name, `${getDisplayName(currentUser.name)} opdaterede sin profil & ønskeliste`);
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
  const santaAvatarEl = document.getElementById("adminHeaderSantaAvatar");
  if (santaAvatarEl) {
    santaAvatarEl.innerHTML = renderSnowmanSvg(
      { avatarType: "santa", colorIdx: 0, hat: "nissehue_red", hand: "lantern", santa_special: "santa_sleigh" },
      62
    );
  }
  await Promise.all([loadClassRosterAndProfiles(), loadCalendarDays(), loadShopConfig()]);
  subscribeToShopStock();
  subscribeToShopConfig();
  subscribeToAdminActivityLog();
  subscribeToAdminSecrets();
  initAdminCalendarDaySelector();
  renderAdminCalendarPublishedList();
  populateAdminNewItemStyleOptions();
  renderAdminShopManager();
  renderAdminSantaHub();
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

async function adminSetStudentPoints(originalName, nextPoints) {
  const existing = classProfiles[originalName] || {};
  const sm = normalizeSnowmanProfile(existing.snowman);
  sm.points = Math.max(0, Math.min(999999, Math.floor(Number(nextPoints) || 0)));
  const merged = { ...existing, snowman: sm, updatedAt: new Date().toISOString() };
  classProfiles[originalName] = merged;

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [originalName]: merged } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }
  logServerActivity("admin", "Julemanden", `Julemanden ændrede ${getDisplayName(originalName)}s Sne til ${sm.points} Sne`);
}

async function adminAwardBonusPointsToStudent(originalName, bonusPts = 50) {
  const sm = getPersonProfile(originalName).snowman;
  await adminSetStudentPoints(originalName, (Number(sm.points) || 0) + bonusPts);
}

function showAdminObserverToast(msg, isErr = false) {
  const el = document.getElementById("adminObserverToast");
  if (!el) return;
  el.className = `alert ${isErr ? "alert-error" : "alert-success"}`;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 5000);
}

async function adminToggleStudentObserver(originalName) {
  const existing = classProfiles[originalName] || {};
  const nextObs = !Boolean(existing.isObserver);
  const merged = {
    ...existing,
    isObserver: nextObs,
    updatedAt: new Date().toISOString()
  };
  classProfiles[originalName] = merged;

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [originalName]: merged } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }
  return nextObs;
}

async function adminCreateObserverAccount(rawName, rawPin) {
  const name = String(rawName || "").trim();
  const pin = String(rawPin || "").trim();
  if (!name) {
    showAdminObserverToast("Skriv et navn til observatøren.", true);
    return false;
  }
  if (!/^\d{4}$/.test(pin)) {
    showAdminObserverToast("PIN-koden skal være præcis 4 cifre (f.eks. 4821).", true);
    return false;
  }

  const nextRoster = Array.from(new Set([...classRoster, name])).sort((a, b) => a.localeCompare(b, "da"));
  classRoster = nextRoster;

  const existing = classProfiles[name] || {};
  const nowIso = new Date().toISOString();
  const nextProfile = {
    ...existing,
    isObserver: true,
    updatedAt: nowIso
  };
  classProfiles[name] = nextProfile;

  const docId = await computeUserDocId(name, pin);
  const encryptedTarget = await encryptTargetName("__OBSERVER__", name, pin);
  const userPayload = {
    name,
    targetName: encryptedTarget,
    topGuess: "",
    statuses: { [name]: "excluded" },
    notes: {},
    positions: {},
    updatedAt: nowIso
  };

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(
      doc(db, "nisse_meta", "roster"),
      { names: nextRoster, profiles: { [name]: nextProfile }, updatedAt: nowIso },
      { merge: true }
    );
    await setDoc(doc(db, "nisse_users", docId), userPayload, { merge: true });
  } else {
    localStorage.setItem(LOCAL_ROSTER_KEY, JSON.stringify(nextRoster));
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
    const rawUsers = localStorage.getItem(LOCAL_USERS_KEY);
    const map = rawUsers ? JSON.parse(rawUsers) : {};
    map[docId] = userPayload;
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(map));
  }

  renderStudentDropdown();
  await renderAdminRegistrationsDashboard();
  showAdminObserverToast(`👀 ${name} er nu oprettet som Observatør med PIN-kode ${pin}!`);
  return true;
}

function formatLastSeenBadge(isoStr) {
  if (!isoStr) {
    return { isOnline: false, html: `<span style="color: var(--text-dim); font-size: 0.74rem;">Ikke logget ind endnu</span>` };
  }
  const ts = new Date(isoStr).getTime();
  if (!Number.isFinite(ts)) {
    return { isOnline: false, html: `<span style="color: var(--text-dim); font-size: 0.74rem;">Ikke logget ind endnu</span>` };
  }
  const diffMs = Math.max(0, Date.now() - ts);
  const diffMin = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHrs / 24);

  if (diffMin < 3) {
    return {
      isOnline: true,
      html: `<span style="color: var(--emerald-light); font-size: 0.75rem; font-weight: 800;">● Online nu</span>`
    };
  }

  let rel = "";
  if (diffMin < 60) rel = `for ${diffMin} min siden`;
  else if (diffHrs < 24) rel = `for ${diffHrs} ${diffHrs === 1 ? "time" : "timer"} siden`;
  else rel = `for ${diffDays} ${diffDays === 1 ? "dag" : "dage"} siden`;

  const exact = formatDanishTimestamp(isoStr);
  return {
    isOnline: false,
    html: `<span style="color: var(--gold-light); font-size: 0.74rem; font-weight: 700;">Sidst logget ind: ${escapeHtml(exact)} (${escapeHtml(rel)})</span>`
  };
}

async function renderAdminRegistrationsDashboard() {
  const container = document.getElementById("adminRegistrationsContainer");
  const countBadge = document.getElementById("adminRegCountBadge");
  if (!container) return;

  await loadClassRosterAndProfiles();

  let registeredCount = 0;
  let onlineNowCount = 0;
  let observerCount = 0;
  container.innerHTML = classRoster
    .map((originalName) => {
      const prof = getPersonProfile(originalName);
      if (prof.onboardingCompleted) registeredCount++;
      if (prof.isObserver) observerCount++;
      const seenInfo = formatLastSeenBadge(prof.lastSeenAt);
      if (seenInfo.isOnline) onlineNowCount++;

      const sm = prof.snowman;
      const hasSantaFig = Array.isArray(sm.unlockedFigures) && sm.unlockedFigures.includes("santa");
      const figLabel =
        sm.avatarType === "god"
          ? "⚡ GUD"
          : sm.avatarType === "santa"
          ? "🎅 Julemanden"
          : sm.avatarType === "angel"
          ? "Jule-Engel"
          : sm.avatarType === "bauble"
          ? "Julekugle"
          : sm.avatarType === "nisse"
          ? "Nissen"
          : sm.avatarType === "nissepige"
          ? "Nissepigen"
          : `${getActiveSnowballsCount(sm)} Kugler`;

      const statusHtml = prof.onboardingCompleted
        ? `<span style="color: var(--emerald-light); font-size: 0.74rem; font-weight: 700;">Oprettet ${escapeHtml(formatDanishTimestamp(prof.registeredAt))}</span>`
        : `<span style="color: var(--text-dim); font-size: 0.74rem;">Ikke oprettet endnu</span>`;

      const obsTag = prof.isObserver
        ? `<span style="display:inline-block; margin-left:6px; padding:1px 7px; border-radius:999px; font-size:0.66rem; font-weight:800; background:rgba(56,189,248,0.2); border:1px solid rgba(56,189,248,0.5); color:#bae6fd; vertical-align:middle;">👀 OBSERVATØR</span>`
        : "";
      const santaTag = hasSantaFig
        ? `<span style="display:inline-block; margin-left:6px; padding:1px 7px; border-radius:999px; font-size:0.66rem; font-weight:800; background:rgba(220,38,38,0.26); border:1px solid rgba(250,228,168,0.55); color:var(--gold-light); vertical-align:middle;">🎅 JULEMAND</span>`
        : "";

      return `
        <div class="hairline-row" style="gap: 12px;">
          <div style="display: flex; align-items: center; gap: 12px; min-width: 190px;">
            <div style="flex-shrink: 0;">${renderSnowmanSvg(sm, 44, { initials: getBaubleInitials(prof.displayName) })}</div>
            <div>
              <strong>${escapeHtml(prof.displayName)}</strong>${obsTag}${santaTag}
              ${prof.displayName !== originalName ? `<span style="font-size:0.76rem; color:var(--text-muted);"> (${escapeHtml(originalName)})</span>` : ""}
              ${prof.nickname ? `<span style="font-size:0.76rem; color:var(--gold);"> • "${escapeHtml(prof.nickname)}"</span>` : ""}
              <div style="font-size:0.75rem; color: var(--ice-light); margin-top: 1px;">${figLabel} • ${sm.points} Sne</div>
              <div style="margin-top:2px;">${seenInfo.html}</div>
              <div style="margin-top:1px;">${statusHtml}</div>
            </div>
          </div>
          <div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center;">
            <button
              type="button"
              class="btn btn-outline btn-sm"
              data-admin-rename-student="${escapeHtml(originalName)}"
              title="Ændr elevens fornavn, efternavn eller kaldenavn"
            >✏️ Ret navn</button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              data-admin-toggle-santa-fig="${escapeHtml(originalName)}"
              style="${hasSantaFig ? "background:rgba(220,38,38,0.25); border-color:var(--gold-light); color:var(--gold-light);" : "border-color:rgba(244,63,94,0.45); color:#fecdd3;"}"
              title="Giv eller fjern Julemandens eksklusive 🎅 Julemand-figur"
            >${hasSantaFig ? "🎅 Har Julemand ✓" : "🎅 Giv Julemand"}</button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              data-admin-toggle-observer="${escapeHtml(originalName)}"
              style="${prof.isObserver ? "background:rgba(56,189,248,0.2); border-color:#38bdf8; color:#e0f2fe;" : ""}"
              title="Skift mellem normal Nisseven-deltager og Observatør"
            >${prof.isObserver ? "👀 Observatør ✓" : "👀 Observatør"}</button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              data-admin-delta-pts="${escapeHtml(originalName)}"
              data-delta="-10"
              title="Træk 10 Sne fra"
            >-10</button>
            <input
              type="number"
              min="0"
              max="999999"
              class="text-input"
              data-admin-pts-input="${escapeHtml(originalName)}"
              value="${sm.points}"
              style="width: 86px; padding: 6px 8px; font-size: 0.82rem; text-align: center;"
              aria-label="Sne for ${escapeHtml(originalName)}"
            />
            <button
              type="button"
              class="btn btn-gold btn-sm"
              data-admin-save-pts="${escapeHtml(originalName)}"
              title="Gem præcis mængde Sne"
            >Gem Sne</button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              data-admin-delta-pts="${escapeHtml(originalName)}"
              data-delta="50"
              style="border-color: rgba(56,189,248,0.45); color: #bae6fd;"
              title="Giv +50 Sne i bonus"
            >+50</button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              data-kick-reset="${escapeHtml(originalName)}"
              style="border-color: rgba(244,63,94,0.45); color: #fda4af;"
              title="Smid brugeren af og nulstil oprettelse"
            >Smid af</button>
          </div>
        </div>
      `;
    })
    .join("");

  if (countBadge) {
    countBadge.textContent = `${registeredCount} / ${classRoster.length} oprettet${observerCount > 0 ? ` • ${observerCount} observatør${observerCount === 1 ? "" : "er"}` : ""}${onlineNowCount > 0 ? ` • ${onlineNowCount} online nu` : ""}`;
  }
  const kReg = document.getElementById("adminKpiRegistered");
  if (kReg) kReg.textContent = `${registeredCount} / ${classRoster.length}`;
}

async function adminToggleSantaFigure(originalName) {
  const existing = classProfiles[originalName] || {};
  const sm = normalizeSnowmanProfile(existing.snowman);
  const hasSanta = sm.unlockedFigures.includes("santa");

  if (hasSanta) {
    sm.unlockedFigures = sm.unlockedFigures.filter((f) => f !== "santa");
    if (sm.avatarType === "santa") sm.avatarType = "snowman";
  } else {
    sm.unlockedFigures = Array.from(new Set([...sm.unlockedFigures, "santa"]));
    sm.avatarType = "santa";
  }

  classProfiles[originalName] = {
    ...existing,
    snowman: sm,
    updatedAt: new Date().toISOString()
  };

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [originalName]: classProfiles[originalName] } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }

  if (!hasSanta) {
    await sendDirectMessageFromSanta(
      originalName,
      "🎅 Ho ho ho! Julemanden har givet dig sin egen eksklusive 🎅 Julemanden-figur! Du har den allerede på — tjek din Garderobe!"
    );
  }
  logServerActivity(
    "admin",
    "Julemanden",
    !hasSanta
      ? `🎅 Julemanden tildelte den eksklusive Julemand-figur til ${getDisplayName(originalName)}`
      : `Julemanden fjernede Julemand-figuren fra ${getDisplayName(originalName)}`
  );
  return !hasSanta;
}

function openAdminRenameModal(originalName) {
  const prof = getPersonProfile(originalName);
  document.getElementById("adminRenameOriginalKey").value = originalName;
  document.getElementById("adminRenameModalTitle").textContent = `Ret navn for ${prof.displayName}`;
  document.getElementById("adminRenameFirstInput").value = prof.firstName;
  document.getElementById("adminRenameLastInput").value = prof.lastName || "";
  document.getElementById("adminRenameNickInput").value = prof.nickname || "";
  document.getElementById("adminRenameModal")?.classList.remove("hidden");
  pushOverlayHistoryGuard("adminRenameModal");
}

function closeAdminRenameModal() {
  document.getElementById("adminRenameModal")?.classList.add("hidden");
}

async function handleAdminRenameSubmit(e) {
  e.preventDefault();
  const originalName = document.getElementById("adminRenameOriginalKey")?.value || "";
  const firstName = (document.getElementById("adminRenameFirstInput")?.value || "").trim();
  const lastName = (document.getElementById("adminRenameLastInput")?.value || "").trim();
  const nickname = (document.getElementById("adminRenameNickInput")?.value || "").trim();
  if (!originalName || !firstName) return;

  const existing = classProfiles[originalName] || {};
  const nextDisplay = lastName ? `${firstName} ${lastName}`.trim() : firstName;
  classProfiles[originalName] = {
    ...existing,
    customFirstName: firstName,
    firstName,
    lastName,
    nickname,
    adminOverrideName: true,
    displayName: nextDisplay,
    updatedAt: new Date().toISOString()
  };

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [originalName]: classProfiles[originalName] } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }

  logServerActivity("admin", "Julemanden", `✏️ Julemanden ændrede navn på ${originalName} til "${nextDisplay}"`);
  playSound("unlock");
  closeAdminRenameModal();
  renderStudentDropdown();
  await renderAdminRegistrationsDashboard();
  renderAdminSantaHub();
  showAdminObserverToast(`✏️ Navn opdateret til "${nextDisplay}"!`);
}

async function handleAdminRenameReset() {
  const originalName = document.getElementById("adminRenameOriginalKey")?.value || "";
  if (!originalName) return;
  const existing = { ...(classProfiles[originalName] || {}) };
  const baseFirst = extractFirstName(originalName);
  const baseLast = isEmilPerson(originalName) ? "kabom!" : extractInitialLastName(originalName);
  const baseDisp = buildLockedDisplayName(originalName, baseLast);

  existing.customFirstName = "";
  existing.adminOverrideName = false;
  existing.firstName = baseFirst;
  existing.lastName = baseLast;
  existing.displayName = baseDisp;
  existing.updatedAt = new Date().toISOString();
  classProfiles[originalName] = existing;

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [originalName]: classProfiles[originalName] } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }

  logServerActivity("admin", "Julemanden", `↩️ Julemanden nulstillede navnet på ${originalName}`);
  playSound("pop");
  closeAdminRenameModal();
  renderStudentDropdown();
  await renderAdminRegistrationsDashboard();
  renderAdminSantaHub();
  showAdminObserverToast(`↩️ Navnet er nulstillet til "${baseDisp}".`);
}

// ============================================================================
// JULEMANDENS SHOP-MANAGER (ÆNDR PRISER, LAGER, TILFØJ & FJERN VARER!)
// ============================================================================
let adminShopSearchQuery = "";

function showAdminShopToast(msg, isErr = false) {
  const el = document.getElementById("adminShopToast");
  if (!el) return;
  el.className = `alert ${isErr ? "alert-error" : "alert-success"}`;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 4500);
}

function populateAdminNewItemStyleOptions() {
  const catSel = document.getElementById("adminNewItemCat");
  const styleSel = document.getElementById("adminNewItemStyle");
  if (!catSel || !styleSel) return;
  const catId = catSel.value || "hat";
  const templates = (SNOWMAN_CATALOG[catId] || []).filter((it) => !it.starter && !it.custom);
  styleSel.innerHTML = templates.length
    ? templates.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)} (Stil)</option>`).join("")
    : `<option value="">Standard stil</option>`;
}

async function adminResetItemSoldCount(itemId) {
  shopStockMap[itemId] = 0;
  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_shop_stock", itemId), { soldCount: 0, updatedAt: new Date().toISOString() }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_SHOP_STOCK_KEY, JSON.stringify(shopStockMap));
  }
}

function renderAdminShopManager() {
  const figsEl = document.getElementById("adminShopFiguresList");
  const listEl = document.getElementById("adminShopItemsList");
  if (!listEl) return;

  // 1) Exclusive Figures Price Controls
  if (figsEl) {
    const paidFigs = AVATAR_TYPES.filter((f) => f.id === "nisse" || f.id === "nissepige");
    figsEl.innerHTML = paidFigs
      .map(
        (fig) => `
        <div class="hairline-row" style="gap: 10px;">
          <div>
            <strong>${escapeHtml(fig.name)}</strong>
            <div style="font-size: 0.74rem; color: var(--text-muted);">${escapeHtml(fig.desc)}</div>
          </div>
          <div style="display: flex; gap: 6px; align-items: center;">
            <input type="number" min="0" max="999999" class="text-input" data-admin-fig-price-input="${fig.id}" value="${fig.purchaseCost}" style="width: 96px; padding: 6px 8px; font-size: 0.82rem; text-align: center;" />
            <button type="button" class="btn btn-gold btn-sm" data-admin-save-fig-price="${fig.id}">Gem pris</button>
          </div>
        </div>
      `
      )
      .join("");
  }

  // 2) All Shop Items (Built-in + Julemanden's Custom Items)
  const q = adminShopSearchQuery.trim().toLowerCase();
  const rows = [];
  for (const [catId, items] of Object.entries(SNOWMAN_CATALOG)) {
    if (catId === "relic" || catId === "santa_special") continue;
    for (const item of items) {
      if (item.starter || item.calendarOnly) continue;
      if (q && !item.name.toLowerCase().includes(q) && !catId.toLowerCase().includes(q)) continue;
      rows.push({ ...item, catId });
    }
  }

  listEl.innerHTML = rows
    .map((item) => {
      const stock = getStockInfo(item);
      const figLbl = getCategoryFigureLabel(item.catId);
      const tags = [];
      if (item.hidden) tags.push("SKJULT/FJERNET");
      if (item.custom) tags.push("EGEN VARE");
      if (item.limitedDate) tags.push(`DATO ${item.limitedDate}`);
      if (stock.hasLimit) tags.push(`SOLGT ${stock.soldCount}/${stock.maxStock}`);

      return `
        <div class="hairline-row" style="gap: 10px; opacity: ${item.hidden ? "0.52" : "1"};">
          <div style="min-width: 170px; flex: 1;">
            <strong>${escapeHtml(item.name)}</strong>
            <div style="font-size: 0.72rem; color: var(--text-muted);">
              ${escapeHtml(figLbl)}${tags.length ? ` • ${escapeHtml(tags.join(" • "))}` : ""}
            </div>
          </div>
          <div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center;">
            <label style="font-size: 0.7rem; color: var(--text-dim);">Pris</label>
            <input type="number" min="0" max="99999" class="text-input" data-admin-item-cost="${escapeHtml(item.id)}" value="${item.cost}" style="width: 78px; padding: 5px 7px; font-size: 0.8rem; text-align: center;" />
            <label style="font-size: 0.7rem; color: var(--text-dim);">Maks</label>
            <input type="number" min="0" max="999" class="text-input" data-admin-item-stock="${escapeHtml(item.id)}" value="${item.maxStock || 0}" style="width: 60px; padding: 5px 7px; font-size: 0.8rem; text-align: center;" title="0 = ubegrænset" />
            <button type="button" class="btn btn-gold btn-sm" data-admin-save-item="${escapeHtml(item.id)}" data-admin-item-custom="${item.custom ? "1" : "0"}">Gem</button>
            ${
              stock.hasLimit && stock.soldCount > 0
                ? `<button type="button" class="btn btn-outline btn-sm" data-admin-reset-stock="${escapeHtml(item.id)}" title="Nulstil solgt-tæller til 0">Fyld lager</button>`
                : ""
            }
            ${
              item.custom
                ? `<button type="button" class="btn btn-outline btn-sm" style="border-color:rgba(244,63,94,0.55); color:#fda4af;" data-admin-delete-custom="${escapeHtml(item.id)}">Slet</button>`
                : `<button type="button" class="btn btn-outline btn-sm" style="border-color:rgba(244,63,94,0.45); color:#fda4af;" data-admin-toggle-hide="${escapeHtml(item.id)}">${item.hidden ? "Gendan" : "Fjern"}</button>`
            }
          </div>
        </div>
      `;
    })
    .join("");
}

async function handleAdminAddShopItem(e) {
  e.preventDefault();
  const name = document.getElementById("adminNewItemName").value.trim();
  const catId = document.getElementById("adminNewItemCat").value;
  const visualStyle = document.getElementById("adminNewItemStyle").value;
  const cost = Math.max(0, Math.floor(Number(document.getElementById("adminNewItemCost").value) || 0));
  const maxStock = Math.max(0, Math.floor(Number(document.getElementById("adminNewItemStock").value) || 0));
  const limitedDate = document.getElementById("adminNewItemDate").value.trim();
  const desc = document.getElementById("adminNewItemDesc").value.trim();

  if (!name) return;
  if (limitedDate && !/^\d{2}-\d{2}$/.test(limitedDate)) {
    showAdminShopToast("Limited-dato skal skrives som MM-DD (f.eks. 12-03) eller være tom!", true);
    return;
  }

  const newItem = {
    id: "custom_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5),
    catId,
    name,
    cost,
    maxStock,
    limitedDate,
    limitedTag: maxStock > 0 ? `KUN ${maxStock} STK.` : limitedDate ? "LIMITED" : "",
    visualStyle,
    desc,
    hidden: false
  };

  const nextCustom = [...(shopConfigData.customItems || []), newItem];
  await saveShopConfig({ ...shopConfigData, customItems: nextCustom });
  playSound("unlock");
  document.getElementById("adminAddShopItemForm").reset();
  document.getElementById("adminNewItemCost").value = "250";
  document.getElementById("adminNewItemStock").value = "0";
  populateAdminNewItemStyleOptions();
  renderAdminShopManager();
  showAdminShopToast(`"${name}" er tilføjet til Julebutikken (${cost} Sne)!`);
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

function showAdminRevealToast(msg, isErr = false) {
  const el = document.getElementById("adminRevealToast");
  if (!el) return;
  el.className = `alert ${isErr ? "alert-error" : "alert-success"}`;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 5000);
}

// ============================================================================
// 🎯 FULLSCREEN STEP-BY-STEP WRAPPED ENDELIGT GÆT WIZARD (1 TING AD GANGEN!)
// ============================================================================
let fgWizStep = 0; // 0..4 = 5 steps, 5 = celebration done screen
let fgWizDir = 1;
let fgSelectedCandidate = "";
let fgCandidateSearchQuery = "";

function refreshFinalGuessStudentUI() {
  const homeBanner = document.getElementById("homeFinalGuessBanner");
  const homeStatus = document.getElementById("homeFinalGuessStatusText");
  const homeBtn = document.getElementById("homeOpenFinalGuessBtn");
  const detBtn = document.getElementById("detectiveOpenFinalGuessBtn");

  const isOpen = Boolean(shopConfigData.revealSettings?.finalGuessOpen);
  const canUse = Boolean(currentUser && !isCurrentUserObserver() && !isAdminControlMode && isOpen);

  if (homeBanner) homeBanner.classList.toggle("hidden", !canUse);
  if (detBtn) detBtn.classList.toggle("hidden", !canUse);

  if (!canUse) return;

  const submitted = Boolean(myRevealNoteEntry?.finalSubmitted);
  const lockedGuess = myRevealNoteEntry?.finalGuess || currentUser?.topGuess || "";
  if (homeStatus) {
    homeStatus.innerHTML = submitted
      ? `✅ <strong>Dine svar er gemt til Afslørings-Showet!</strong> Du har låst dit endelige gæt på <strong>${escapeHtml(getDisplayName(lockedGuess))}</strong> — du kan stadig rette dine svar, så længe Julemanden holder skemaet åbent.`
      : `Julemanden har åbnet skemaet! Bekræft dit endelige gæt, skriv hvad du har fået af din nisse, beskriv din nisse med ord og gæt hvad din nisse ønsker sig til jul.`;
  }
  if (homeBtn) {
    homeBtn.textContent = submitted ? "✏️ Ret mit Endelige Gæt" : "🎯 Udfyld Endeligt Gæt →";
  }
  if (detBtn) {
    detBtn.textContent = submitted ? "✅ Ret Endeligt Gæt" : "🎯 Bekræft Endeligt Gæt & Svar";
  }
}

function syncFgWordChipsVisual() {
  const inp = document.getElementById("fgNisseWordsInput");
  if (!inp) return;
  const curWords = inp.value
    .split(/[,;\n]+/)
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);
  document.querySelectorAll("#fgWordChips .fg-word-chip").forEach((chip) => {
    const w = (chip.getAttribute("data-fg-word") || "").toLowerCase();
    chip.classList.toggle("active", curWords.includes(w));
  });
}

function syncFgGiftChipsVisual() {
  const inp = document.getElementById("fgReceivedGiftsInput");
  if (!inp) return;
  const low = inp.value.toLowerCase();
  document.querySelectorAll("#fgGiftChips .fg-word-chip").forEach((chip) => {
    const g = (chip.getAttribute("data-fg-gift") || "").toLowerCase();
    chip.classList.toggle("active", Boolean(g && low.includes(g)));
  });
}

function renderFgCandidatesGrid() {
  const grid = document.getElementById("fgCandidatesGrid");
  const heroPill = document.getElementById("fgSelectedHeroPill");
  const sel = document.getElementById("fgTargetSelect");
  if (!grid || !currentUser) return;

  const q = fgCandidateSearchQuery.trim().toLowerCase();
  const candidates = classRoster
    .filter((n) => n !== currentUser.name && !isPersonObserver(n))
    .sort((a, b) => {
      // Float current topGuess & suspects to the top so they're instant to find!
      const score = (name) => {
        if (name === fgSelectedCandidate) return 3;
        if (name === currentUser.topGuess) return 2;
        if (currentUser.statuses?.[name] === "suspect") return 1;
        return 0;
      };
      const diff = score(b) - score(a);
      return diff !== 0 ? diff : getDisplayName(a).localeCompare(getDisplayName(b), "da");
    });

  if (sel) {
    sel.innerHTML =
      `<option value="">-- Vælg --</option>` +
      candidates.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(getDisplayName(n))}</option>`).join("");
    if (fgSelectedCandidate && candidates.includes(fgSelectedCandidate)) {
      sel.value = fgSelectedCandidate;
    }
  }

  if (heroPill) {
    if (fgSelectedCandidate) {
      heroPill.innerHTML = `🎯 Valgt som dit Endelige Gæt: <strong>${escapeHtml(getDisplayName(fgSelectedCandidate))}</strong>`;
      heroPill.classList.remove("hidden");
    } else {
      heroPill.classList.add("hidden");
    }
  }

  const filtered = candidates.filter((n) => {
    if (!q) return true;
    const p = getPersonProfile(n);
    return (
      getDisplayName(n).toLowerCase().includes(q) ||
      String(p.nickname || "").toLowerCase().includes(q)
    );
  });

  if (!filtered.length) {
    grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:22px; opacity:0.75;">Ingen klassekammerater matcher "${escapeHtml(fgCandidateSearchQuery)}".</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((n) => {
      const prof = getPersonProfile(n);
      const isSelected = n === fgSelectedCandidate;
      const isSuspect = currentUser.statuses?.[n] === "suspect";
      const isExcluded = currentUser.statuses?.[n] === "excluded";
      const badge = isSelected
        ? `<span class="fg-cand-tag picked">✓ VALGT</span>`
        : n === currentUser.topGuess
        ? `<span class="fg-cand-tag top">🎯 Hovedgæt</span>`
        : isSuspect
        ? `<span class="fg-cand-tag suspect">⭐ Mistænkt</span>`
        : isExcluded
        ? `<span class="fg-cand-tag excl">❄️ Udelukket</span>`
        : "";
      return `
        <button type="button" class="fg-candidate-card ${isSelected ? "selected" : ""} ${isExcluded ? "muted" : ""}" data-fg-candidate="${escapeHtml(n)}">
          ${badge}
          <div class="fg-cand-avatar">${renderSnowmanSvg(prof.snowman, 72, { initials: getBaubleInitials(prof.displayName) })}</div>
          <div class="fg-cand-name">${escapeHtml(prof.displayName)}</div>
        </button>
      `;
    })
    .join("");
}

function renderFgSummaryPreview() {
  const box = document.getElementById("fgSummaryPreview");
  if (!box) return;
  const guess = fgSelectedCandidate || (document.getElementById("fgTargetSelect")?.value || "").trim();
  const gifts = (document.getElementById("fgReceivedGiftsInput")?.value || "").trim();
  const wordsRaw = (document.getElementById("fgNisseWordsInput")?.value || "").trim();
  const wish = (document.getElementById("fgChristmasWishInput")?.value || "").trim();
  const prof = guess ? getPersonProfile(guess) : null;
  const wordPills = wordsRaw
    .split(/[,;\n]+/)
    .map((w) => w.trim())
    .filter(Boolean);

  box.innerHTML = `
    <div class="fg-sum-hero">
      <div class="fg-sum-avatar">
        ${prof ? renderSnowmanSvg(prof.snowman, 108, { initials: getBaubleInitials(prof.displayName) }) : "🎯"}
      </div>
      <div class="fg-sum-who">
        <div class="fg-sum-kicker">🎯 MIT ENDELIGE GÆT</div>
        <div class="fg-sum-name">${prof ? escapeHtml(prof.displayName) : "Ikke valgt"}</div>
      </div>
    </div>
    <div class="fg-sum-rows">
      <div class="fg-sum-row">
        <span class="fg-sum-lbl">🎁 Det fik jeg</span>
        <div class="fg-sum-val">"${escapeHtml(gifts || "-")}"</div>
      </div>
      <div class="fg-sum-row">
        <span class="fg-sum-lbl">✨ Ord om min nisse</span>
        <div class="fg-sum-pills">
          ${wordPills.map((w) => `<span class="fg-sum-pill">${escapeHtml(w)}</span>`).join("") || "<em>-</em>"}
        </div>
      </div>
      <div class="fg-sum-row">
        <span class="fg-sum-lbl">🎄 Tror nissen ønsker sig</span>
        <div class="fg-sum-val">"${escapeHtml(wish || "-")}"</div>
      </div>
    </div>
  `;
}

function resetFgSlideToLock() {
  const fill = document.getElementById("fgSlideToLockFill");
  const thumb = document.getElementById("fgSlideToLockThumb");
  const lbl = document.getElementById("fgSlideToLockLabel");
  const track = document.getElementById("fgSlideToLockTrack");
  if (fill) fill.style.width = "0px";
  if (thumb) {
    thumb.style.transform = "translateX(0px)";
    thumb.textContent = "🔒";
  }
  if (lbl) lbl.textContent = "Træk for at låse dit gæt →→";
  if (track) {
    track.classList.remove("is-locked");
    track.setAttribute("aria-valuenow", "0");
  }
}

function renderFgWizardStep() {
  const modal = document.getElementById("finalGuessModal");
  const counterPill = document.getElementById("fgStepCounterPill");
  const bars = document.querySelectorAll("#fgProgressBars .reveal-progress-seg");
  const prevBtn = document.getElementById("fgCancelBtn");
  const nextBtn = document.getElementById("fgWizNextBtn");
  const hintEl = document.getElementById("fgWizHint");
  const bottomBar = document.getElementById("fgWizBottomBar");
  const alertEl = document.getElementById("finalGuessModalAlert");
  const stageForm = document.getElementById("finalGuessModalForm");
  if (alertEl) alertEl.classList.add("hidden");

  // Dismiss mobile soft keyboard cleanly when switching steps & scroll stage to top!
  try {
    if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
      document.activeElement.blur();
    }
  } catch (_) {}
  if (stageForm) stageForm.scrollTop = 0;

  const stepIds = ["fgStep0", "fgStep1", "fgStep2", "fgStep3", "fgStep4", "fgStepDone"];
  stepIds.forEach((id, idx) => {
    const el = document.getElementById(id);
    if (!el) return;
    const isNow = idx === fgWizStep;
    el.classList.toggle("hidden", !isNow);
    el.style.transform = "";
    el.style.opacity = "";
    if (isNow) {
      el.classList.remove("fg-enter-fwd", "fg-enter-back");
      void el.offsetWidth;
      el.classList.add(fgWizDir >= 0 ? "fg-enter-fwd" : "fg-enter-back");
    }
  });

  if (modal) {
    modal.classList.remove("fg-theme-0", "fg-theme-1", "fg-theme-2", "fg-theme-3", "fg-theme-4", "fg-theme-done");
    modal.classList.add(fgWizStep >= 5 ? "fg-theme-done" : `fg-theme-${fgWizStep}`);
  }

  bars.forEach((seg, idx) => {
    seg.classList.toggle("done", idx < fgWizStep);
    seg.classList.toggle("active", idx === fgWizStep);
  });

  const titles = [
    "🎯 TRIN 1 AF 5 • ENDELIGT GÆT",
    "🎁 TRIN 2 AF 5 • DINE GAVER",
    "✨ TRIN 3 AF 5 • BESKRIV NISSEN",
    "🎄 TRIN 4 AF 5 • JULEØNSKE-GÆT",
    "🔒 TRIN 5 AF 5 • BEKRÆFT & LÅS",
    "🏆 LÅST & KLAR!"
  ];
  if (counterPill) counterPill.textContent = titles[Math.min(fgWizStep, titles.length - 1)];

  if (bottomBar) bottomBar.classList.toggle("hidden", fgWizStep >= 5);
  if (prevBtn) prevBtn.textContent = fgWizStep === 0 ? "✕ Luk" : "← Tilbage";

  if (nextBtn) {
    if (fgWizStep >= 4) {
      nextBtn.classList.add("hidden");
    } else {
      nextBtn.classList.remove("hidden");
      const nextLabels = ["Næste →", "Næste →", "Næste →", "Tjek svar →"];
      nextBtn.textContent = nextLabels[fgWizStep] || "Næste →";
    }
  }

  if (hintEl) {
    hintEl.innerHTML =
      fgWizStep === 4
        ? "Træk i skyderen overfor 🔒"
        : "👈 Swipe eller tryk";
  }

  if (fgWizStep === 0) renderFgCandidatesGrid();
  if (fgWizStep === 1) syncFgGiftChipsVisual();
  if (fgWizStep === 2) syncFgWordChipsVisual();
  if (fgWizStep === 4) {
    renderFgSummaryPreview();
    resetFgSlideToLock();
  }
}

function showFgStepError(msg) {
  const alertEl = document.getElementById("finalGuessModalAlert");
  if (alertEl) {
    alertEl.className = "alert alert-error";
    alertEl.textContent = msg;
    alertEl.classList.remove("hidden");
  }
  playSound("quiz_wrong");
}

function goFgWizardNext() {
  if (fgWizStep === 0) {
    if (!fgSelectedCandidate) {
      showFgStepError("Vælg først hvem du gætter på som din hemmelige nisse! 🎯");
      return;
    }
  } else if (fgWizStep === 1) {
    const gifts = (document.getElementById("fgReceivedGiftsInput")?.value || "").trim();
    if (!gifts) {
      showFgStepError("Skriv lige kort hvad du har fået af din nisse (eller klik på en af knapperne)! 🎁");
      return;
    }
  } else if (fgWizStep === 2) {
    const words = (document.getElementById("fgNisseWordsInput")?.value || "").trim();
    if (!words) {
      showFgStepError("Vælg mindst ét ord der beskriver din nisse! ✨");
      return;
    }
  } else if (fgWizStep === 3) {
    const wish = (document.getElementById("fgChristmasWishInput")?.value || "").trim();
    if (!wish) {
      showFgStepError("Skriv dit gæt på hvad din nisse ønsker sig til jul! 🎄");
      return;
    }
  }

  if (fgWizStep < 4) {
    fgWizDir = 1;
    fgWizStep++;
    playSound("slide");
    renderFgWizardStep();
  }
}

function goFgWizardPrev() {
  if (fgWizStep <= 0) {
    playSound("pop");
    closeFinalGuessModal();
    return;
  }
  fgWizDir = -1;
  fgWizStep--;
  playSound("pop");
  renderFgWizardStep();
}

async function openFinalGuessModal() {
  if (!currentUser || isCurrentUserObserver()) return;
  if (!shopConfigData.revealSettings?.finalGuessOpen && !isSantaTestMode) {
    return;
  }
  await loadMyRevealNoteEntry();

  const giftsInp = document.getElementById("fgReceivedGiftsInput");
  const wordsInp = document.getElementById("fgNisseWordsInput");
  const wishInp = document.getElementById("fgChristmasWishInput");
  const searchInp = document.getElementById("fgSearchCandidateInput");

  const candidates = classRoster.filter((n) => n !== currentUser.name && !isPersonObserver(n));
  const currentGuess = myRevealNoteEntry?.finalGuess || currentUser.topGuess || "";
  fgSelectedCandidate = currentGuess && candidates.includes(currentGuess) ? currentGuess : "";
  fgCandidateSearchQuery = "";
  if (searchInp) searchInp.value = "";

  if (giftsInp) giftsInp.value = myRevealNoteEntry?.receivedGifts || "";
  if (wordsInp) wordsInp.value = myRevealNoteEntry?.nisseWords || "";
  if (wishInp) wishInp.value = myRevealNoteEntry?.guessedChristmasWish || "";

  fgWizStep = 0;
  fgWizDir = 1;
  renderFgWizardStep();

  document.body.classList.add("fg-lock-scroll");
  document.getElementById("mobileBottomNav")?.classList.add("hidden");
  document.getElementById("finalGuessModal")?.classList.remove("hidden");
  pushOverlayHistoryGuard("finalGuessModal");
}

function closeFinalGuessModal() {
  document.getElementById("finalGuessModal")?.classList.add("hidden");
  document.body.classList.remove("fg-lock-scroll");
  if (currentUser && !isAdminControlMode) {
    document.getElementById("mobileBottomNav")?.classList.remove("hidden");
  }
}

let fgIsSubmitting = false;

async function handleFinalGuessSubmit(e) {
  if (e && typeof e.preventDefault === "function") e.preventDefault();
  if (!currentUser) return;

  // If user pressed Enter / "Go" on mobile keyboard before Step 5, advance to next step cleanly!
  if (fgWizStep < 4) {
    goFgWizardNext();
    return;
  }
  if (fgIsSubmitting) return;

  const finalGuess = (fgSelectedCandidate || document.getElementById("fgTargetSelect")?.value || "").trim();
  const receivedGifts = (document.getElementById("fgReceivedGiftsInput")?.value || "").trim();
  const nisseWords = (document.getElementById("fgNisseWordsInput")?.value || "").trim();
  const guessedChristmasWish = (document.getElementById("fgChristmasWishInput")?.value || "").trim();

  if (!finalGuess || !receivedGifts || !nisseWords || !guessedChristmasWish) {
    resetFgSlideToLock();
    showFgStepError("Hov! Et af trinene mangler et svar — gå lige tilbage og udfyld det!");
    return;
  }

  fgIsSubmitting = true;
  const submitBtn = document.getElementById("fgSubmitBtn");
  const prevBtnTxt = submitBtn ? submitBtn.textContent : "";
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "⏳ Gemmer dit gæt...";
  }

  try {
    const nowIso = new Date().toISOString();
    const suspects = Object.entries(currentUser.statuses || {}).filter(([, st]) => st === "suspect").map(([p]) => p);
    const excluded = Object.entries(currentUser.statuses || {}).filter(([, st]) => st === "excluded").map(([p]) => p);
    const nonEmptyNotes = {};
    Object.entries(currentUser.notes || {}).forEach(([p, n]) => {
      if (n && n.trim()) nonEmptyNotes[p] = n.trim();
    });

    const prevHistory = (myRevealNoteEntry && typeof myRevealNoteEntry.guessHistory === "object" && myRevealNoteEntry.guessHistory) || {};
    const nextHistory = { ...prevHistory };
    if (finalGuess && !nextHistory[finalGuess]) {
      nextHistory[finalGuess] = nowIso;
    }

    const revealPayload = {
      studentName: currentUser.name,
      previousTopGuess: currentUser.topGuess || "",
      topGuess: finalGuess,
      finalGuess,
      guessHistory: nextHistory,
      finalSubmitted: true,
      finalSubmittedAt: nowIso,
      receivedGifts: receivedGifts.slice(0, 240),
      nisseWords: nisseWords.slice(0, 160),
      guessedChristmasWish: guessedChristmasWish.slice(0, 180),
      suspects,
      excluded,
      notes: nonEmptyNotes,
      updatedAt: nowIso
    };

    currentUser.topGuess = finalGuess;
    myRevealNoteEntry = { ...(myRevealNoteEntry || {}), ...revealPayload };

    if (isFirebaseConnected && !isSantaTestMode) {
      const { doc, setDoc } = firestoreApi;
      await setDoc(doc(db, "nisse_reveal_notes", currentUser.name), revealPayload, { merge: true });
      try {
        await saveCurrentUserProgress();
      } catch (eProg) {
        console.warn("Sekundær gemning fejlede (endeligt gæt er gemt):", eProg);
      }
    } else {
      const raw = localStorage.getItem(LOCAL_REVEAL_NOTES_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[currentUser.name] = revealPayload;
      localStorage.setItem(LOCAL_REVEAL_NOTES_KEY, JSON.stringify(map));
    }

    const detSelect = document.getElementById("finalGuessSelect");
    if (detSelect) detSelect.value = finalGuess;

    logServerActivity("calendar", currentUser.name, `🎯 ${getDisplayName(currentUser.name)} indsendte sit endelige gæt & svar til Afslørings-Showet!`);
    playSound("kaching");
    triggerPhoneHaptic([60, 30, 110], true);
    triggerConfettiBurst(window.innerWidth / 2, window.innerHeight * 0.36);
    setTimeout(() => triggerConfettiBurst(window.innerWidth * 0.25, window.innerHeight * 0.45), 240);
    setTimeout(() => triggerConfettiBurst(window.innerWidth * 0.75, window.innerHeight * 0.45), 420);
    refreshFinalGuessStudentUI();

    const doneLine = document.getElementById("fgDoneSummaryLine");
    if (doneLine) {
      doneLine.innerHTML = `Du har låst dit endelige gæt på <strong>${escapeHtml(getDisplayName(finalGuess))}</strong> — glæd dig til Klassens Store Afslørings-Show! 🎬🎄`;
    }
    fgWizDir = 1;
    fgWizStep = 5;
    renderFgWizardStep();
  } catch (err) {
    console.error("Kunne ikke låse endeligt gæt:", err);
    resetFgSlideToLock();
    showFgStepError("Kunne ikke gemme lige nu — tjek internetforbindelsen og prøv igen!");
  } finally {
    fgIsSubmitting = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = prevBtnTxt || "🔒 Eller tryk her for at låse!";
    }
  }
}

// ============================================================================
// 🎉 ADMIN: AFSLØRINGS-SHOW KONTROLPANEL & LAUNCHER
// ============================================================================
async function resolveAdminPairingsMapForShow() {
  const rs = normalizeRevealSettings(shopConfigData.revealSettings);
  let map = rs.pairingsEnc ? await decryptAdminPairingsMap(rs.pairingsEnc) : {};
  // In local demo mode without pasted pairings, gracefully fall back to DEMO_ROWS
  if (!Object.keys(map).length && !isFirebaseConnected) {
    DEMO_ROWS.forEach((r) => {
      if (r.name && r.targetName) map[r.targetName] = r.name;
    });
  }
  return map;
}

async function renderAdminRevealShowDashboard() {
  const container = document.getElementById("adminRevealNotesContainer");
  const toggleBtn = document.getElementById("adminToggleFinalGuessOpenBtn");
  const countLbl = document.getElementById("adminFinalGuessCountLabel");
  const pairStatusEl = document.getElementById("adminRevealPairingsStatus");
  if (!container) return;

  const rs = normalizeRevealSettings(shopConfigData.revealSettings);
  if (toggleBtn) {
    toggleBtn.textContent = rs.finalGuessOpen
      ? "🟢 ÅBEN for eleverne (Klik for at lukke)"
      : "🔒 LUKKET — Klik for at åbne Endeligt Gæt";
    toggleBtn.className = `btn ${rs.finalGuessOpen ? "btn-gold" : "btn-primary"}`;
  }

  const all = await fetchAllRevealNotesForAdmin();
  const byName = new Map(all.map((e) => [e.studentName, e]));
  const activeStudents = classRoster.filter((n) => !isPersonObserver(n));
  const submittedCount = activeStudents.filter((n) => Boolean(byName.get(n)?.finalSubmitted)).length;

  if (countLbl) {
    countLbl.textContent = `✅ ${submittedCount} / ${activeStudents.length} elever har indsendt endeligt svar til showet`;
  }

  const pairingsMap = await resolveAdminPairingsMapForShow();
  const pairedActiveCount = activeStudents.filter((n) => Boolean(pairingsMap[n])).length;
  if (pairStatusEl) {
    if (pairedActiveCount >= activeStudents.length && activeStudents.length > 0) {
      pairStatusEl.innerHTML = `<span style="color: var(--emerald-light); font-weight: 800;">✅ Nisse-fordeling klar til alle ${pairedActiveCount} elever!</span> Showet viser automatisk hvem der har gættet rigtigt.`;
    } else if (pairedActiveCount > 0) {
      pairStatusEl.innerHTML = `<span style="color: var(--gold-light); font-weight: 800;">⚠️ Nisse-fordeling indlæst for ${pairedActiveCount} af ${activeStudents.length} elever.</span> Indsæt hele listen herunder hvis nogen mangler.`;
    } else {
      pairStatusEl.innerHTML = `<span style="color: #fda4af; font-weight: 800;">⚠️ Mangler nisse-fordeling!</span> Åbn boksen herunder og indsæt <code>Navn | Nisse for</code> fra dit Google Sheet, så showet ved hvem der har gættet rigtigt.`;
      document.getElementById("adminRevealPairingsDetails")?.setAttribute("open", "open");
    }
  }

  if (!activeStudents.length) {
    container.innerHTML = `<div style="padding: 14px 0; color: var(--text-muted); font-size: 0.86rem;">Ingen aktive elever på klasselisten endnu.</div>`;
    return;
  }

  container.innerHTML = activeStudents
    .sort((a, b) => getDisplayName(a).localeCompare(getDisplayName(b), "da"))
    .map((name) => {
      const entry = byName.get(name) || {};
      const guess = entry.finalGuess || entry.topGuess || "";
      const realNisse = pairingsMap[name] || "";
      const hasTruth = Boolean(realNisse);
      const isRight = hasTruth && guess && guess === realNisse;
      const notesEntries = Object.entries(entry.notes || {});
      return `
        <div class="hairline-row" style="flex-direction: column; align-items: stretch; gap: 6px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <strong style="font-size:1rem;">🎅 ${escapeHtml(getDisplayName(name))}</strong>
              ${
                entry.finalSubmitted
                  ? `<span style="margin-left:6px; padding:2px 8px; border-radius:999px; font-size:0.68rem; font-weight:800; background:rgba(16,185,129,0.2); border:1px solid rgba(16,185,129,0.45); color:var(--emerald-light);">✅ KLAR TIL SHOW</span>`
                  : `<span style="margin-left:6px; padding:2px 8px; border-radius:999px; font-size:0.68rem; font-weight:800; background:rgba(255,255,255,0.06); color:var(--text-dim);">⏳ Mangler svar</span>`
              }
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; font-size:0.82rem; font-weight:800;">
              <span style="color:var(--gold-light);">🎯 Gæt: ${guess ? escapeHtml(getDisplayName(guess)) : "Ingen"}</span>
              ${
                hasTruth
                  ? `<span style="color:${isRight ? "var(--emerald-light)" : "#fda4af"};">${isRight ? "✓ RIGTIGT" : `✗ (Rigtig: ${escapeHtml(getDisplayName(realNisse))})`}</span>`
                  : ""
              }
            </div>
          </div>
          ${
            entry.receivedGifts || entry.nisseWords || entry.guessedChristmasWish
              ? `<div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 6px 14px; font-size: 0.8rem; color: var(--text-muted); padding: 8px 10px; border-radius: 10px; background: rgba(255,255,255,0.03);">
                   ${entry.receivedGifts ? `<div><strong style="color:#fff;">🎁 Fik:</strong> ${escapeHtml(entry.receivedGifts)}</div>` : ""}
                   ${entry.nisseWords ? `<div><strong style="color:#fff;">✨ Ord:</strong> ${escapeHtml(entry.nisseWords)}</div>` : ""}
                   ${entry.guessedChristmasWish ? `<div><strong style="color:#fff;">🎄 Tror nissen ønsker:</strong> ${escapeHtml(entry.guessedChristmasWish)}</div>` : ""}
                 </div>`
              : ""
          }
          ${
            notesEntries.length
              ? `<div style="font-size:0.78rem; color:var(--text-dim);">
                   ${notesEntries.map(([p, n]) => `<div>• Note om <strong>${escapeHtml(getDisplayName(p))}</strong>: <em>"${escapeHtml(n)}"</em></div>`).join("")}
                 </div>`
              : ""
          }
        </div>
      `;
    })
    .join("");
}

async function handleToggleFinalGuessOpen() {
  const cur = normalizeRevealSettings(shopConfigData.revealSettings);
  const nextOpen = !cur.finalGuessOpen;
  await saveShopConfig({
    ...shopConfigData,
    revealSettings: { ...cur, finalGuessOpen: nextOpen }
  });
  playSound(nextOpen ? "unlock" : "pop");
  logServerActivity(
    "admin",
    "Julemanden",
    nextOpen
      ? "🔓 Julemanden åbnede for Endeligt Gæt & Afslørings-Skemaet for hele klassen!"
      : "🔒 Julemanden lukkede for Endeligt Gæt-skemaet."
  );
  await renderAdminRevealShowDashboard();
  showAdminRevealToast(
    nextOpen
      ? "🔓 ÅBNET! Alle elever ser nu straks skemaet på deres forside og kan indsende deres endelige gæt & svar!"
      : "🔒 Skemaet er nu lukket — svarene er låst til Afslørings-Showet!"
  );
}

async function handleSaveRevealPairings() {
  const raw = (document.getElementById("adminRevealPairingsInput")?.value || "").trim();
  if (!raw) {
    showAdminRevealToast("Indsæt først klassens fordeling (Navn | Nisse for) i tekstfeltet!", true);
    return;
  }
  const rows = parseGoogleSheetsText(raw);
  if (!rows.length) {
    showAdminRevealToast("Kunne ikke læse nogen rækker — brug formatet: Navn [Tab] Nisse for", true);
    return;
  }
  const { count } = await saveAdminPairingsFromRows(rows);
  playSound("unlock");
  await renderAdminRevealShowDashboard();
  showAdminRevealToast(`✅ Nisse-fordeling gemt krypteret for ${count} elever — Showet er 100% klar!`);
}

async function fetchClassChatSnapshotForAdmin() {
  if (isFirebaseConnected) {
    try {
      const { collection, getDocs } = firestoreApi;
      const snap = await getDocs(collection(db, "nisse_class_chat"));
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      return list;
    } catch (_) {
      return [];
    }
  }
  try {
    const raw = localStorage.getItem(LOCAL_CLASS_CHAT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

async function fetchActivityLogSnapshotForAdmin() {
  if (adminActivityLog.length) return adminActivityLog;
  if (isFirebaseConnected) {
    try {
      const { doc, getDoc } = firestoreApi;
      const snap = await getDoc(doc(db, "nisse_meta", "activity_log"));
      if (snap.exists() && Array.isArray(snap.data().events)) {
        return snap.data().events;
      }
    } catch (_) {}
    return [];
  }
  try {
    const raw = localStorage.getItem(LOCAL_ACTIVITY_LOG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

async function handleLaunchRevealShow(isTestMode = false) {
  playSound("reveal");
  const [allNotes, loadedPairingsMap, loadedActivityEvents, classChatSnap] = await Promise.all([
    fetchAllRevealNotesForAdmin(),
    resolveAdminPairingsMapForShow(),
    fetchActivityLogSnapshotForAdmin(),
    fetchClassChatSnapshotForAdmin()
  ]);
  const byName = new Map(allNotes.map((e) => [e.studentName, e]));
  const orderMode = document.getElementById("adminRevealOrderSelect")?.value || "chain";

  let pairingsMap = { ...(loadedPairingsMap || {}) };
  let activityEvents = Array.isArray(loadedActivityEvents) ? [...loadedActivityEvents] : [];

  let activeStudents = classRoster
    .filter((n) => !isPersonObserver(n))
    .map((name) => {
      const entry = byName.get(name) || {};
      return {
        name,
        displayName: getDisplayName(name),
        topGuess: entry.topGuess || "",
        previousTopGuess: entry.previousTopGuess || "",
        finalGuess: entry.finalGuess || "",
        guessHistory: entry.guessHistory || {},
        finalSubmitted: Boolean(entry.finalSubmitted),
        receivedGifts: entry.receivedGifts || "",
        nisseWords: entry.nisseWords || "",
        guessedChristmasWish: entry.guessedChristmasWish || "",
        suspects: Array.isArray(entry.suspects) ? entry.suspects : [],
        excluded: Array.isArray(entry.excluded) ? entry.excluded : [],
        notes: entry.notes || {},
        noteUpdatedAt: entry.updatedAt || ""
      };
    });

  // 🧪 TEST-TILSTAND: Hydrér realistiske prøve-svar & fordeling, så Admin kan teste HELE showet + Easter Eggs + Telefon-Simulator uden at røre rigtige elever!
  if (isTestMode) {
    if (activeStudents.length < 3) {
      activeStudents = DEMO_ROWS.slice(0, 5).map((r) => ({
        name: r.name,
        displayName: getDisplayName(r.name),
        topGuess: "",
        previousTopGuess: "",
        finalGuess: "",
        guessHistory: {},
        finalSubmitted: false,
        receivedGifts: "",
        nisseWords: "",
        guessedChristmasWish: "",
        suspects: [],
        excluded: [],
        notes: {},
        noteUpdatedAt: ""
      }));
    }

    // Ensure every student has a pairing in test mode (simple cycle fallback if missing)
    const missingPairings = activeStudents.filter((s) => !pairingsMap[s.name]);
    if (missingPairings.length === activeStudents.length) {
      for (let i = 0; i < activeStudents.length; i++) {
        const santa = activeStudents[(i + 1) % activeStudents.length].name;
        pairingsMap[activeStudents[i].name] = santa;
      }
    }

    const sampleGifts = [
      "Kinder Bueno, pebernødder og et hemmeligt nissebrev i tasken!",
      "En juleskum-pose og verdens sjoveste gåde under bordet",
      "Chokoladejulemand, 2 klementiner og en mystisk tegning",
      "En lille gave indpakket i 7 lag gaffatape 😂",
      "Varm kakao-brev og julesokker med julemænd på!"
    ];
    const sampleWords = [
      "Sjov, Gavmild, Snedig, Overraskende",
      "Mystisk, Kreativ, Sød, Hemmelighedsfuld",
      "Fræk, Hurtig, Hyggelig, Legendarisk",
      "Sød, Opmærksom, Sjov, Ninja",
      "Kreativ, Gavmild, Klog, Sjov"
    ];
    const sampleWishes = [
      "Nye sneakers eller AirPods",
      "Et fedt spil og en hoodie",
      "En ny parfume eller biografbilletter",
      "En koncertbillet og masser af slik",
      "En god bog og et nyt headset"
    ];

    activeStudents = activeStudents.map((st, idx) => {
      const real = pairingsMap[st.name] || activeStudents[(idx + 1) % activeStudents.length].name;
      const decoy = activeStudents[(idx + 2) % activeStudents.length].name;
      const shouldGuessRight = idx % 2 === 0;
      const chosenGuess = st.finalGuess || st.topGuess || (shouldGuessRight ? real : decoy);
      const decDay = String(1 + (idx % 6)).padStart(2, "0");
      const sampleHistory =
        Object.keys(st.guessHistory || {}).length > 0
          ? st.guessHistory
          : { [chosenGuess]: `2026-12-${decDay}T09:15:00.000Z` };

      return {
        ...st,
        finalSubmitted: true,
        finalGuess: chosenGuess,
        topGuess: st.topGuess || chosenGuess,
        previousTopGuess: st.previousTopGuess || (idx === 2 ? decoy : ""),
        guessHistory: sampleHistory,
        receivedGifts: st.receivedGifts || sampleGifts[idx % sampleGifts.length],
        nisseWords: st.nisseWords || sampleWords[idx % sampleWords.length],
        guessedChristmasWish: st.guessedChristmasWish || sampleWishes[idx % sampleWishes.length],
        notes:
          Object.keys(st.notes || {}).length > 0
            ? st.notes
            : idx === 1
            ? { [real]: "Jeg så dem snige sig hen til min taske i frikvarteret! 👀" }
            : st.notes
      };
    });

    if (activityEvents.length === 0 && activeStudents[0]) {
      activityEvents = [
        { ts: "2026-12-03T01:42:00.000Z", cat: "game", actor: activeStudents[0].name, text: "spillede 3D Slæde-Jagt om natten!" },
        { ts: "2026-12-04T02:11:00.000Z", cat: "game", actor: activeStudents[0].name, text: "satte ny rekord i Jule-Surfers!" }
      ];
    }
  }

  if (!activeStudents.length) {
    showAdminRevealToast("Ingen elever på klasselisten endnu!", true);
    return;
  }

  const shouldBroadcastPhones =
    !isTestMode && Boolean(document.getElementById("adminShowTakeoverCheckbox")?.checked !== false);

  launchWrappedRevealShow({
    students: activeStudents,
    recipientToSantaMap: pairingsMap,
    activityEvents,
    classChatMessages: classChatSnap,
    getPersonProfile,
    getDisplayName,
    getBaubleInitials,
    orderMode,
    isTestMode: Boolean(isTestMode),
    onStateBroadcast: shouldBroadcastPhones ? (st) => publishLiveShowState(st) : null,
    subscribeLiveReactions: shouldBroadcastPhones ? subscribeToLiveShowReactions : null,
    onClose: shouldBroadcastPhones
      ? () => {
          publishLiveShowState({ active: false, isTest: false, pulseTs: Date.now() });
        }
      : null
  });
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
// HEMMELIG NISSE-BESKED, KLASSE-CHAT & LIVE NOTIFIKATIONER (ZERO-LEAK!)
// ============================================================================
let activeChatTab = "to_target"; // "to_target" | "from_nisse" | "class_chat"
let privateMessages = [];
let classChatMessages = [];
let privateMsgsUnsub = null;
let classChatUnsub = null;
let chatInitialPrivateLoaded = false;
let chatInitialClassLoaded = false;
const notifiedMsgIds = new Set();
let lastNotifyTargetTab = "class_chat";

function getChatReadKey(tabId) {
  return `${CHAT_READ_PREFIX}${currentUser?.name || "anon"}_${tabId}`;
}

function getChatReadAt(tabId) {
  try {
    return Number(localStorage.getItem(getChatReadKey(tabId)) || 0);
  } catch (_) {
    return 0;
  }
}

function markChatTabRead(tabId) {
  if (!currentUser) return;
  try {
    localStorage.setItem(getChatReadKey(tabId), String(Date.now()));
  } catch (_) {}
  updateChatUnreadBadges();
}

function markCurrentChatChannelRead() {
  markChatTabRead(activeChatTab);
}

function unsubscribeChats() {
  if (privateMsgsUnsub) {
    try { privateMsgsUnsub(); } catch (_) {}
    privateMsgsUnsub = null;
  }
  if (classChatUnsub) {
    try { classChatUnsub(); } catch (_) {}
    classChatUnsub = null;
  }
  chatInitialPrivateLoaded = false;
  chatInitialClassLoaded = false;
  privateMessages = [];
  classChatMessages = [];
}

function formatChatTime(ms) {
  if (!ms) return "";
  try {
    return new Date(ms).toLocaleTimeString("da-DK", { hour: "2-digit", minute: "2-digit" });
  } catch (_) {
    return "";
  }
}

function updateNotificationButtonUI() {
  const btn = document.getElementById("enableNotificationsBtn");
  if (!btn) return;
  if (!("Notification" in window)) {
    btn.textContent = "Notifikationer: Kun i appen";
    btn.disabled = true;
    return;
  }
  if (Notification.permission === "granted") {
    btn.textContent = "Notifikationer: Til ✓";
    btn.style.borderColor = "var(--emerald-light)";
    btn.style.color = "#a7f3d0";
  } else if (Notification.permission === "denied") {
    btn.textContent = "Notifikationer blokeret i browser";
    btn.style.borderColor = "rgba(244,63,94,0.45)";
    btn.style.color = "#fecdd3";
  } else {
    btn.textContent = "Slå notifikationer til";
    btn.style.borderColor = "";
    btn.style.color = "";
  }
}

async function handleEnableNotificationsClick() {
  playSound("pop");
  if (!("Notification" in window)) {
    showLiveNotifyToast("Notifikationer", "Din browser viser beskeder direkte her i appen!", activeChatTab);
    return;
  }
  if (Notification.permission === "granted") {
    showLiveNotifyToast("Notifikationer er aktive", "Du får besked så snart din nisse eller klassen skriver!", activeChatTab);
    return;
  }
  try {
    const res = await Notification.requestPermission();
    updateNotificationButtonUI();
    if (res === "granted") {
      playSound("unlock");
      showLiveNotifyToast("Notifikationer slået til!", "Du får nu besked ved nye nisse- og klassebeskeder.", activeChatTab);
      try {
        new Notification("Nissehuset", { body: "Notifikationer er nu slået til!" });
      } catch (_) {}
    }
  } catch (_) {
    updateNotificationButtonUI();
  }
}

function showLiveNotifyToast(title, body, targetTab = "class_chat") {
  const el = document.getElementById("liveNotifyToast");
  const tEl = document.getElementById("liveNotifyTitle");
  const bEl = document.getElementById("liveNotifyBody");
  if (!el) return;
  lastNotifyTargetTab = targetTab;
  if (tEl) tEl.textContent = title;
  if (bEl) bEl.textContent = body;
  el.classList.remove("hidden");
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => el.classList.add("hidden"), 5500);
}

function fireIncomingMessageNotification(title, body, targetTab) {
  if (currentMainPage === "chat" && activeChatTab === targetTab && !document.hidden) return;
  playSound("pop");
  showLiveNotifyToast(title, body, targetTab);
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body, tag: `nisse_${targetTab}` });
    } catch (_) {}
  }
}

function getMessagesForTab(tabId) {
  if (!currentUser) return [];
  if (tabId === "to_target") {
    return privateMessages
      .filter((m) => m.roomOwner === currentUser.targetName && (m.senderRole === "nisse" || m.senderRole === "modtager"))
      .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
  }
  if (tabId === "from_nisse") {
    return privateMessages
      .filter((m) => m.roomOwner === currentUser.name && (m.senderRole === "nisse" || m.senderRole === "modtager"))
      .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
  }
  if (tabId === "santa_chat") {
    return privateMessages
      .filter((m) => m.roomOwner === currentUser.name && (m.senderRole === "santa" || m.senderRole === "to_santa"))
      .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
  }
  return [...classChatMessages].sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
}

function isMessageMine(msg, tabId) {
  if (!currentUser || !msg) return false;
  if (tabId === "to_target") return msg.senderRole === "nisse";
  if (tabId === "from_nisse") return msg.senderRole === "modtager";
  if (tabId === "santa_chat") return msg.senderRole === "to_santa";
  return msg.sender === currentUser.name;
}

function applyChatObserverUI() {
  const obs = isCurrentUserObserver();
  document.getElementById("chatTabTargetBtn")?.classList.toggle("hidden", obs);
  document.getElementById("chatTabSecretBtn")?.classList.toggle("hidden", obs);
  document.getElementById("chatOpenGiftModalBtn")?.classList.toggle("hidden", obs);
  if (obs && activeChatTab !== "class_chat" && activeChatTab !== "santa_chat") {
    activeChatTab = "class_chat";
  }
  document.querySelectorAll("[data-chat-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-chat-tab") === activeChatTab);
  });
}

function updateChatUnreadBadges() {
  if (!currentUser) return;
  const obs = isCurrentUserObserver();
  const countUnreadIn = (tabId) => {
    const readAt = getChatReadAt(tabId);
    return getMessagesForTab(tabId).filter((m) => !isMessageMine(m, tabId) && (m.createdAtMs || 0) > readAt).length;
  };
  const uTarget = obs ? 0 : countUnreadIn("to_target");
  const uSecret = obs ? 0 : countUnreadIn("from_nisse");
  const uSanta = countUnreadIn("santa_chat");
  const uClass = countUnreadIn("class_chat");
  const total = uTarget + uSecret + uSanta + uClass;

  const badge = document.getElementById("headerChatBadge");
  if (badge) {
    badge.textContent = total > 9 ? "9+" : String(total);
    badge.classList.toggle("hidden", total <= 0);
  }
  const mobDot = document.getElementById("headerChatMobileDot");
  if (mobDot) mobDot.classList.toggle("hidden", total <= 0);

  const tBtn = document.getElementById("chatTabTargetBtn");
  const sBtn = document.getElementById("chatTabSecretBtn");
  const santaBtn = document.getElementById("chatTabSantaBtn");
  const cBtn = document.getElementById("chatTabClassBtn");
  if (tBtn) tBtn.textContent = uTarget > 0 ? `Til min Nisseven (${uTarget})` : "Til min Nisseven";
  if (sBtn) sBtn.textContent = uSecret > 0 ? `Min hemmelige Nisse (${uSecret})` : "Min hemmelige Nisse";
  if (santaBtn) santaBtn.textContent = uSanta > 0 ? `🎅 Julemanden (${uSanta})` : "🎅 Julemanden";
  if (cBtn) cBtn.textContent = uClass > 0 ? `Klasse-Chat (${uClass})` : "Klasse-Chat";
}

function processIncomingPrivateMessages(nextList) {
  if (chatInitialPrivateLoaded && currentUser) {
    const obs = isCurrentUserObserver();
    for (const m of nextList) {
      if (notifiedMsgIds.has(m.id)) continue;
      notifiedMsgIds.add(m.id);
      if (m.roomOwner === currentUser.name && m.senderRole === "santa") {
        fireIncomingMessageNotification("🎅 Besked fra Julemanden!", m.text.slice(0, 80), "santa_chat");
      } else if (!obs && m.roomOwner === currentUser.name && m.senderRole === "nisse") {
        fireIncomingMessageNotification("Besked fra din hemmelige Nisse!", m.text.slice(0, 80), "from_nisse");
      } else if (!obs && m.roomOwner === currentUser.targetName && m.senderRole === "modtager") {
        fireIncomingMessageNotification(`Svar fra ${getDisplayName(currentUser.targetName)}`, m.text.slice(0, 80), "to_target");
      }
    }
  } else {
    nextList.forEach((m) => notifiedMsgIds.add(m.id));
    chatInitialPrivateLoaded = true;
  }
  privateMessages = nextList;
  if (currentMainPage === "chat" && (activeChatTab === "to_target" || activeChatTab === "from_nisse" || activeChatTab === "santa_chat")) {
    markChatTabRead(activeChatTab);
    renderChatMessages();
  } else {
    updateChatUnreadBadges();
  }
}

function processIncomingClassMessages(nextList) {
  if (chatInitialClassLoaded && currentUser) {
    for (const m of nextList) {
      if (notifiedMsgIds.has(m.id)) continue;
      notifiedMsgIds.add(m.id);
      if (m.sender !== currentUser.name) {
        const senderTitle = m.sender === SANTA_CLASS_SENDER ? "🎅 Julemanden" : getDisplayName(m.sender);
        fireIncomingMessageNotification(`Klasse-Chat • ${senderTitle}`, m.text.slice(0, 80), "class_chat");
      }
    }
  } else {
    nextList.forEach((m) => notifiedMsgIds.add(m.id));
    chatInitialClassLoaded = true;
  }
  classChatMessages = nextList;
  if (currentMainPage === "chat" && activeChatTab === "class_chat") {
    markChatTabRead("class_chat");
    renderChatMessages();
  } else {
    updateChatUnreadBadges();
  }
}

function subscribeToChats() {
  if (!currentUser) return;
  if (isFirebaseConnected) {
    const { collection, onSnapshot } = firestoreApi;
    if (!privateMsgsUnsub) {
      try {
        privateMsgsUnsub = onSnapshot(collection(db, "nisse_messages"), (snap) => {
          const list = [];
          snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
          processIncomingPrivateMessages(list);
        });
      } catch (e) {
        console.warn("Kunne ikke abonnere på nisse_messages:", e);
      }
    }
    if (!classChatUnsub) {
      try {
        classChatUnsub = onSnapshot(collection(db, "nisse_class_chat"), (snap) => {
          const list = [];
          snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
          processIncomingClassMessages(list);
        });
      } catch (e) {
        console.warn("Kunne ikke abonnere på nisse_class_chat:", e);
      }
    }
  } else {
    try {
      const pRaw = localStorage.getItem(LOCAL_MESSAGES_KEY);
      processIncomingPrivateMessages(pRaw ? JSON.parse(pRaw) : []);
      const cRaw = localStorage.getItem(LOCAL_CLASS_CHAT_KEY);
      processIncomingClassMessages(cRaw ? JSON.parse(cRaw) : []);
    } catch (_) {}
  }
}

function switchChatTab(tabId) {
  if (isCurrentUserObserver() && tabId !== "class_chat" && tabId !== "santa_chat") {
    activeChatTab = "class_chat";
  } else {
    activeChatTab = tabId;
  }
  applyChatObserverUI();
  markChatTabRead(activeChatTab);
  renderChatMessages();
}

function renderChatMessages() {
  applyChatObserverUI();
  const feed = document.getElementById("chatMessagesFeed");
  const banner = document.getElementById("chatChannelBanner");
  const input = document.getElementById("chatMessageInput");
  if (!feed || !currentUser) return;

  if (activeChatTab === "to_target") {
    const targetDisp = getDisplayName(currentUser.targetName);
    if (banner) {
      banner.innerHTML = `<strong>Til din Nisseven (${escapeHtml(targetDisp)})</strong> — Dit navn er 100% skjult. De ser dig kun som <em>"Din hemmelige Nisse"</em>.`;
    }
    if (input) input.placeholder = `Skriv en anonym nisse-besked til ${targetDisp}...`;
  } else if (activeChatTab === "from_nisse") {
    if (banner) {
      banner.innerHTML = `<strong>Din hemmelige Nisse</strong> — Her modtager du anonyme beskeder fra den person der er nisse for dig, og du kan svare tilbage!`;
    }
    if (input) input.placeholder = "Skriv et svar eller hint til din hemmelige Nisse...";
  } else if (activeChatTab === "santa_chat") {
    if (banner) {
      banner.innerHTML = `<strong>🎅 Direkte linje til Julemanden</strong> — Skriv direkte til Julemanden om ønsker, handel i Julemandens Bod eller spørgsmål!`;
    }
    if (input) input.placeholder = "Skriv en besked direkte til 🎅 Julemanden...";
  } else {
    if (banner) {
      banner.innerHTML = `<strong>Klassens Fælles Chat</strong> — Alle i klassen (og 🎅 Julemanden!) kan læse og skrive her. Hold en god jule-tone!`;
    }
    if (input) input.placeholder = "Skriv en besked til hele klassen...";
  }

  const msgs = getMessagesForTab(activeChatTab).slice(-120);
  if (!msgs.length) {
    feed.innerHTML = `
      <div class="chat-empty-state">
        ${
          activeChatTab === "to_target"
            ? "Ingen beskeder endnu. Send et sjovt hint eller en sød julehilsen til din nisseven!"
            : activeChatTab === "from_nisse"
            ? "Din hemmelige nisse har ikke skrevet endnu — du kan også selv starte chatten ved at sende et lille hint!"
            : activeChatTab === "santa_chat"
            ? "Ingen beskeder med 🎅 Julemanden endnu — send en hilsen, et ønske eller et handelstilbud!"
            : "Ingen beskeder i klasse-chatten endnu. Sig glædelig jul til klassen!"
        }
      </div>
    `;
    updateChatUnreadBadges();
    return;
  }

  feed.innerHTML = msgs
    .map((m) => {
      const mine = isMessageMine(m, activeChatTab);
      const isFromSanta =
        (activeChatTab === "santa_chat" && m.senderRole === "santa") ||
        (activeChatTab === "class_chat" && m.sender === SANTA_CLASS_SENDER);
      const senderLabel =
        activeChatTab === "to_target"
          ? mine
            ? "Dig (som Hemmelig Nisse)"
            : getDisplayName(currentUser.targetName)
          : activeChatTab === "from_nisse"
          ? mine
            ? "Dig"
            : "Din hemmelige Nisse"
          : activeChatTab === "santa_chat"
          ? mine
            ? "Dig"
            : "🎅 Julemanden"
          : isFromSanta
          ? "🎅 Julemanden"
          : mine
          ? "Dig"
          : getDisplayName(m.sender);

      return `
        <div class="chat-msg-row ${mine ? "mine" : ""} ${isFromSanta ? "from-santa" : ""}">
          <div class="chat-msg-meta">${escapeHtml(senderLabel)} • ${formatChatTime(m.createdAtMs)}</div>
          <div class="chat-msg-bubble">${escapeHtml(m.text)}</div>
        </div>
      `;
    })
    .join("");

  feed.scrollTop = feed.scrollHeight;
  updateChatUnreadBadges();
}

async function handleChatSendSubmit(e) {
  e.preventDefault();
  if (!currentUser) return;
  const input = document.getElementById("chatMessageInput");
  const text = (input?.value || "").trim();
  if (!text) return;

  input.value = "";
  const nowMs = Date.now();
  const id = `msg_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;

  if (activeChatTab === "class_chat") {
    const entry = {
      id,
      sender: currentUser.name,
      text: text.slice(0, 280),
      createdAt: new Date(nowMs).toISOString(),
      createdAtMs: nowMs
    };
    notifiedMsgIds.add(id);
    if (isFirebaseConnected && !isSantaTestMode) {
      try {
        const { doc, setDoc } = firestoreApi;
        await setDoc(doc(db, "nisse_class_chat", id), entry);
      } catch (err) {
        console.warn("Kunne ikke sende klasse-chat besked:", err);
      }
    } else {
      classChatMessages = [...classChatMessages, entry];
      localStorage.setItem(LOCAL_CLASS_CHAT_KEY, JSON.stringify(classChatMessages.slice(-150)));
      renderChatMessages();
    }
    const snippet = text.length > 70 ? text.slice(0, 70) + "..." : text;
    logServerActivity("chat", currentUser.name, `${getDisplayName(currentUser.name)} skrev i Klasse-Chat: "${snippet}"`);
  } else if (activeChatTab === "santa_chat") {
    const entry = {
      id,
      roomOwner: currentUser.name,
      senderRole: "to_santa",
      text: text.slice(0, 280),
      createdAt: new Date(nowMs).toISOString(),
      createdAtMs: nowMs
    };
    notifiedMsgIds.add(id);
    if (isFirebaseConnected && !isSantaTestMode) {
      try {
        const { doc, setDoc } = firestoreApi;
        await setDoc(doc(db, "nisse_messages", id), entry);
      } catch (err) {
        console.warn("Kunne ikke sende besked til Julemanden:", err);
      }
    } else {
      privateMessages = [...privateMessages, entry];
      localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(privateMessages.slice(-200)));
      renderChatMessages();
    }
    const snippet = text.length > 70 ? text.slice(0, 70) + "..." : text;
    logServerActivity("chat", currentUser.name, `${getDisplayName(currentUser.name)} skrev til 🎅 Julemanden: "${snippet}"`);
  } else {
    // ZERO-LEAK: Only recipient's name ("roomOwner") + anonymous senderRole is stored!
    const entry = {
      id,
      roomOwner: activeChatTab === "to_target" ? currentUser.targetName : currentUser.name,
      senderRole: activeChatTab === "to_target" ? "nisse" : "modtager",
      text: text.slice(0, 280),
      createdAt: new Date(nowMs).toISOString(),
      createdAtMs: nowMs
    };
    notifiedMsgIds.add(id);
    if (isFirebaseConnected && !isSantaTestMode) {
      try {
        const { doc, setDoc } = firestoreApi;
        await setDoc(doc(db, "nisse_messages", id), entry);
      } catch (err) {
        console.warn("Kunne ikke sende nisse-besked:", err);
      }
    } else {
      privateMessages = [...privateMessages, entry];
      localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(privateMessages.slice(-200)));
      renderChatMessages();
    }
    logServerActivity("chat", "Anonym", "En anonym Nisse-besked blev sendt i chatten");
  }

  playSound("pop");
  markChatTabRead(activeChatTab);
}

// ============================================================================
// DAGLIG LIMITED EDITION POPUP (Ingen "Ny opdatering"-banner eller "Nye ting"-popup!)
// ============================================================================
function refreshUpdateVersionBanner() {
  // Removed per user request
}

function triggerWelcomePopupsSequence() {
  if (!currentUser) return;
  maybeShowDailyLimitedPopup();
}

function closeWhatsNewAndContinue() {
  playSound("pop");
  try {
    localStorage.setItem(WHATS_NEW_SEEN_KEY, "true");
  } catch (_) {}
  document.getElementById("whatsNewModal")?.classList.add("hidden");
  setTimeout(() => maybeShowDailyLimitedPopup(), 260);
}

function maybeShowDailyLimitedPopup() {
  if (!currentUser) return;
  const todayKey = getTodayDateKey();
  const seenKey = `${DAILY_LIMITED_SEEN_PREFIX}${currentUser.name}_${todayKey}`;
  try {
    if (localStorage.getItem(seenKey) === "true") return;
  } catch (_) {}

  const mySm = getMySnowman();
  const prof = getPersonProfile(currentUser.name);
  const initials = getBaubleInitials(prof.displayName);
  const canBeGod = isWilliamPerson(currentUser.name) || isSantaTestMode;
  const todayMD = getEffectiveMonthDay();

  const limitedNow = [];
  for (const [catId, list] of Object.entries(SNOWMAN_CATALOG)) {
    if (catId.startsWith("god_") && !canBeGod) continue;
    for (const item of list) {
      if (isItemLimited(item) && isItemVisibleInShopToday(item)) {
        const st = getStockInfo(item);
        if (!st.isSoldOut) limitedNow.push({ ...item, catId });
      }
    }
  }
  if (!limitedNow.length) return;

  limitedNow.sort((a, b) => {
    const score = (x) => (x.limitedDate === todayMD ? 0 : x.id === "tinka_hat" ? 1 : 2);
    return score(a) - score(b);
  });

  const featured = limitedNow.slice(0, 2);
  const bodyEl = document.getElementById("dailyLimitedBody");
  const kickerEl = document.getElementById("dailyLimitedKicker");
  const titleEl = document.getElementById("dailyLimitedTitle");
  if (!bodyEl) return;

  const dateLabel = getEffectiveDate().toLocaleDateString("da-DK", { day: "numeric", month: "long" });
  if (kickerEl) kickerEl.textContent = `Dagens Limited Edition • ${dateLabel}`;
  if (titleEl) titleEl.textContent = featured[0].limitedDate === todayMD ? `Kun i dag: ${featured[0].name}!` : "Sjældne Limited-ting i Julebutikken!";

  bodyEl.innerHTML = featured
    .map((it) => {
      const st = getStockInfo(it);
      const prevFig = getPreviewAvatarForCategory(it.catId, mySm.avatarType);
      return `
        <div class="daily-limited-card-row">
          <div style="flex-shrink: 0;">
            ${renderSnowmanSvg({ ...mySm, avatarType: prevFig, [it.catId]: it.id }, 74, { initials })}
          </div>
          <div style="min-width: 0; flex: 1;">
            <div style="font-size: 0.68rem; font-weight: 800; color: var(--ice-light); text-transform: uppercase;">
              ${escapeHtml(it.limitedTag || "LIMITED")} • ${escapeHtml(getCategoryFigureLabel(it.catId))}
            </div>
            <div style="font-size: 0.96rem; font-weight: 800; color: #fff;">${escapeHtml(it.name)}</div>
            <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 2px;">${escapeHtml(it.desc || "Sjælden vare i begrænset antal!")}</div>
            <div style="margin-top: 6px; font-size: 0.78rem; font-weight: 800; color: var(--gold-light);">
              ${it.cost.toLocaleString("da-DK")} Sne${st.hasLimit ? ` • Kun ${st.remaining} af ${it.maxStock} tilbage!` : ""}
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  try {
    localStorage.setItem(seenKey, "true");
  } catch (_) {}
  document.getElementById("dailyLimitedModal")?.classList.remove("hidden");
  pushOverlayHistoryGuard("dailyLimitedModal");
}

function closeDailyLimitedModal() {
  playSound("pop");
  document.getElementById("dailyLimitedModal")?.classList.add("hidden");
}

// ============================================================================
// 🎁 GIV GAVE TIL DIN NISSEVEN (TING OG/ELLER SNE — 100% ANONYMT!)
// ============================================================================
function showGiftTargetAlert(msg, isErr = false) {
  const el = document.getElementById("giftTargetAlert");
  if (!el) return;
  el.className = `alert ${isErr ? "alert-error" : "alert-success"}`;
  el.textContent = msg;
  el.classList.remove("hidden");
}

function openGiftTargetModal() {
  if (!currentUser || isCurrentUserObserver()) return;
  playSound("pop");
  const sm = getMySnowman();
  const targetName = currentUser.targetName;
  const targetDisp = getDisplayName(targetName);

  const titleEl = document.getElementById("giftTargetTitle");
  if (titleEl) titleEl.textContent = `Giv gave til ${targetDisp}`;

  const balEl = document.getElementById("giftMySneBalance");
  if (balEl) balEl.textContent = String(sm.points);

  const sneInput = document.getElementById("giftSneInput");
  if (sneInput) {
    sneInput.value = "0";
    sneInput.max = String(sm.points);
  }
  const noteInput = document.getElementById("giftNoteInput");
  if (noteInput) noteInput.value = "";
  document.getElementById("giftTargetAlert")?.classList.add("hidden");

  // Populate dropdown with user's giftable (owned, non-starter, non-calendarOnly) items
  const sel = document.getElementById("giftItemSelect");
  if (sel) {
    const giftable = sm.unlockedItems
      .map(findItemCatalogEntry)
      .filter((it) => it && !it.starter && !it.calendarOnly);
    sel.innerHTML =
      `<option value="">-- Ingen ting (giv kun Sne) --</option>` +
      giftable
        .map((it) => `<option value="${escapeHtml(it.id)}">${escapeHtml(it.name)} (${escapeHtml(getCategoryFigureLabel(it.catId))})</option>`)
        .join("");
  }

  document.getElementById("giftTargetModal")?.classList.remove("hidden");
  pushOverlayHistoryGuard("giftTargetModal");
}

function closeGiftTargetModal() {
  playSound("pop");
  document.getElementById("giftTargetModal")?.classList.add("hidden");
}

async function handleSendGiftToTarget(e) {
  e.preventDefault();
  if (!currentUser || isCurrentUserObserver()) return;
  const targetName = currentUser.targetName;
  if (!targetName || targetName === "__OBSERVER__") return;

  const itemId = document.getElementById("giftItemSelect")?.value || "";
  const giftSne = Math.max(0, Math.floor(Number(document.getElementById("giftSneInput")?.value) || 0));
  const giftNote = (document.getElementById("giftNoteInput")?.value || "").trim();

  if (!itemId && giftSne <= 0) {
    playSound("quiz_wrong");
    showGiftTargetAlert("Vælg mindst én ting eller et beløb i Sne for at sende en gave!", true);
    return;
  }

  if (isFirebaseConnected && !isSantaTestMode) await loadClassRosterAndProfiles();

  const mySm = getPersonProfile(currentUser.name).snowman;
  const targetSm = getPersonProfile(targetName).snowman;

  if (giftSne > mySm.points) {
    playSound("quiz_wrong");
    showGiftTargetAlert(`Du har kun ${mySm.points} Sne (du prøvede at give ${giftSne} Sne).`, true);
    return;
  }

  let giftItem = null;
  if (itemId) {
    giftItem = findItemCatalogEntry(itemId);
    if (!giftItem || giftItem.starter || giftItem.calendarOnly || !mySm.unlockedItems.includes(itemId)) {
      playSound("quiz_wrong");
      showGiftTargetAlert("Du ejer ikke længere den valgte ting.", true);
      return;
    }
    if (targetSm.unlockedItems.includes(itemId)) {
      playSound("quiz_wrong");
      showGiftTargetAlert(`${getDisplayName(targetName)} ejer allerede "${giftItem.name}" — vælg en anden ting eller giv Sne!`, true);
      return;
    }
  }

  const parts = [];
  if (giftItem) parts.push(`"${giftItem.name}"`);
  if (giftSne > 0) parts.push(`${giftSne} Sne`);

  if (!confirm(`Vil du sende ${parts.join(" + ")} som en anonym gave til ${getDisplayName(targetName)}?`)) return;

  let nextMySm = giftItem ? removeTradedItemsFromSnowman(mySm, [itemId]) : { ...mySm };
  nextMySm.points = Math.max(0, (Number(nextMySm.points) || 0) - giftSne);
  nextMySm = normalizeSnowmanProfile(nextMySm);

  let nextTargetSm = { ...targetSm };
  nextTargetSm.points = Math.max(0, (Number(nextTargetSm.points) || 0) + giftSne);
  if (giftItem) {
    nextTargetSm.unlockedItems = Array.from(new Set([...nextTargetSm.unlockedItems, itemId]));
  }
  nextTargetSm = normalizeSnowmanProfile(nextTargetSm);

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  classProfiles[currentUser.name] = { ...(classProfiles[currentUser.name] || {}), snowman: nextMySm, updatedAt: nowIso };
  classProfiles[targetName] = { ...(classProfiles[targetName] || {}), snowman: nextTargetSm, updatedAt: nowIso };

  // Send 100% anonym gave-besked i "Min hemmelige Nisse"-chatten!
  const msgId = `gift_${nowMs}_${Math.random().toString(36).slice(2, 6)}`;
  const msgText = `🎁 GAVE FRA DIN HEMMELIGE NISSE: Du har fået ${parts.join(" og ")}!${giftNote ? ` — "${giftNote}"` : ""}`;
  const msgEntry = {
    id: msgId,
    roomOwner: targetName,
    senderRole: "nisse",
    text: msgText.slice(0, 280),
    createdAt: nowIso,
    createdAtMs: nowMs
  };
  notifiedMsgIds.add(msgId);

  if (isFirebaseConnected && !isSantaTestMode) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(
      doc(db, "nisse_meta", "roster"),
      { profiles: { [currentUser.name]: classProfiles[currentUser.name], [targetName]: classProfiles[targetName] } },
      { merge: true }
    );
    await setDoc(doc(db, "nisse_messages", msgId), msgEntry);
  } else {
    if (!isSantaTestMode) localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
    privateMessages = [...privateMessages, msgEntry];
    localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(privateMessages.slice(-200)));
  }

  logServerActivity("shop", "Hemmelig Nisse", `En hemmelig nisse gav ${parts.join(" + ")} i gave til ${getDisplayName(targetName)}`);
  playSound("win");
  triggerConfettiBurst();
  renderHomeSnowmanWidget();
  renderSnowmanStudio();
  renderBaubleArenas();
  if (currentMainPage === "chat") renderChatMessages();
  showGiftTargetAlert(`🎉 Din hemmelige gave (${parts.join(" + ")}) er nu afleveret til ${getDisplayName(targetName)}!`);
  setTimeout(() => closeGiftTargetModal(), 1600);
}

// ============================================================================
// 🕵️‍♂️ JULEMANDEN / NISSECHEFEN: SE ALLE HEMMELIGE NISSE-BESKEDER!
// ============================================================================
let adminSecretMessages = [];
let adminSecretsUnsub = null;
let adminSecretsSearchQuery = "";

function unsubscribeAdminSecrets() {
  if (adminSecretsUnsub) {
    try { adminSecretsUnsub(); } catch (_) {}
    adminSecretsUnsub = null;
  }
}

function subscribeToAdminSecrets() {
  if (isFirebaseConnected) {
    if (adminSecretsUnsub) return;
    try {
      const { collection, onSnapshot } = firestoreApi;
      adminSecretsUnsub = onSnapshot(collection(db, "nisse_messages"), (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        adminSecretMessages = list.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
        renderAdminSecretsDashboard();
        renderSantaDirectThread();
      });
    } catch (e) {
      console.warn("Kunne ikke hente hemmelige beskeder til admin:", e);
    }
  } else {
    try {
      const raw = localStorage.getItem(LOCAL_MESSAGES_KEY);
      adminSecretMessages = (raw ? JSON.parse(raw) : []).sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
    } catch (_) {
      adminSecretMessages = [];
    }
    renderAdminSecretsDashboard();
    renderSantaDirectThread();
  }
}

function renderAdminSecretsDashboard() {
  const container = document.getElementById("adminSecretsList");
  const badge = document.getElementById("adminSecretsCountBadge");
  if (!container) return;

  const secretOnly = adminSecretMessages.filter((m) => m.senderRole === "nisse" || m.senderRole === "modtager");
  const q = adminSecretsSearchQuery.trim().toLowerCase();
  const filtered = secretOnly.filter((m) => {
    if (!q) return true;
    const ownerDisp = getDisplayName(m.roomOwner || "");
    return (
      String(m.roomOwner || "").toLowerCase().includes(q) ||
      ownerDisp.toLowerCase().includes(q) ||
      String(m.text || "").toLowerCase().includes(q)
    );
  });

  if (badge) {
    badge.textContent =
      filtered.length === secretOnly.length
        ? `${secretOnly.length} beskeder`
        : `${filtered.length} af ${secretOnly.length} beskeder`;
  }

  if (!filtered.length) {
    container.innerHTML = `
      <div style="text-align: center; padding: 26px 12px; color: var(--text-muted); font-size: 0.86rem;">
        ${secretOnly.length ? "Ingen hemmelige beskeder matcher din søgning." : "Ingen hemmelige nisse-beskeder sendt i klassen endnu."}
      </div>
    `;
    return;
  }

  // Group threads by recipient (roomOwner), newest activity first
  const grouped = new Map();
  for (const m of filtered) {
    const owner = m.roomOwner || "Ukendt";
    if (!grouped.has(owner)) grouped.set(owner, []);
    grouped.get(owner).push(m);
  }

  const threads = Array.from(grouped.entries()).sort((a, b) => {
    const lastA = a[1][a[1].length - 1]?.createdAtMs || 0;
    const lastB = b[1][b[1].length - 1]?.createdAtMs || 0;
    return lastB - lastA;
  });

  container.innerHTML = threads
    .map(([owner, msgs]) => {
      const ownerDisp = getDisplayName(owner);
      const msgsHtml = msgs
        .map((m) => {
          const isFromNisse = m.senderRole === "nisse";
          const roleBadge = isFromNisse
            ? `<span style="color: var(--gold-light); font-weight: 800;">🎅 Hemmelig Nisse</span>`
            : `<span style="color: var(--ice-light); font-weight: 800;">🎁 ${escapeHtml(ownerDisp)}</span>`;
          const timeStr = m.createdAt ? formatDanishTimestamp(m.createdAt) : formatChatTime(m.createdAtMs);
          return `
            <div style="padding: 7px 10px; border-radius: 10px; background: ${isFromNisse ? "rgba(245,207,123,0.08)" : "rgba(56,189,248,0.08)"}; border: 1px solid ${isFromNisse ? "rgba(245,207,123,0.22)" : "rgba(56,189,248,0.2)"};">
              <div style="display: flex; justify-content: space-between; gap: 8px; font-size: 0.72rem; margin-bottom: 3px;">
                ${roleBadge}
                <span style="color: var(--text-dim);">${escapeHtml(timeStr)}</span>
              </div>
              <div style="font-size: 0.85rem; color: #fff; line-height: 1.45; word-break: break-word;">${escapeHtml(m.text)}</div>
            </div>
          `;
        })
        .join("");

      return `
        <div style="background: rgba(255,255,255,0.035); border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 14px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px;">
            <strong style="font-size: 0.96rem; color: #fff;">💌 Tråd med ${escapeHtml(ownerDisp)} <span style="font-size:0.76rem; color:var(--text-muted); font-weight:600;">(& dennes hemmelige Nisse)</span></strong>
            <span style="font-size: 0.74rem; color: var(--gold-light); font-weight: 800;">${msgs.length} besked${msgs.length === 1 ? "" : "er"}</span>
          </div>
          <div style="display: flex; flex-direction: column; gap: 7px;">
            ${msgsHtml}
          </div>
        </div>
      `;
    })
    .join("");
}

// ============================================================================
// 🎅 JULEMANDENS BOD, POST & DIREKTE HANDEL MED SPILLERNE!
// ============================================================================
function showAdminSantaHubToast(msg, isErr = false) {
  const el = document.getElementById("adminSantaHubToast");
  if (!el) return;
  el.className = `alert ${isErr ? "alert-error" : "alert-success"}`;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 4800);
}

async function sendDirectMessageFromSanta(studentName, text) {
  const nowMs = Date.now();
  const id = `santa_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;
  const entry = {
    id,
    roomOwner: studentName,
    senderRole: "santa",
    text: String(text || "").slice(0, 280),
    createdAt: new Date(nowMs).toISOString(),
    createdAtMs: nowMs
  };
  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_messages", id), entry);
  } else {
    const raw = localStorage.getItem(LOCAL_MESSAGES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.push(entry);
    localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(list.slice(-240)));
    adminSecretMessages = list.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
    renderSantaDirectThread();
  }
}

function renderAdminSantaHub() {
  const msgTargetSel = document.getElementById("santaMsgTargetSelect");
  const tradeStudentSel = document.getElementById("santaTradeStudentSelect");

  if (msgTargetSel) {
    const prev = msgTargetSel.value || "__CLASS_CHAT__";
    msgTargetSel.innerHTML =
      `<option value="__CLASS_CHAT__">📢 Hele klassen (Klasse-Chat som 🎅 Julemanden)</option>` +
      `<option value="__ALL_INBOX__">🎁 Send til ALLE elevers Julemands-indbakke</option>` +
      classRoster
        .map((name) => `<option value="${escapeHtml(name)}">👤 ${escapeHtml(getDisplayName(name))}</option>`)
        .join("");
    if (prev === "__CLASS_CHAT__" || prev === "__ALL_INBOX__" || classRoster.includes(prev)) {
      msgTargetSel.value = prev;
    }
  }

  if (tradeStudentSel) {
    const prev = tradeStudentSel.value || "";
    tradeStudentSel.innerHTML =
      `<option value="">-- Vælg en elev --</option>` +
      classRoster
        .map((name) => {
          const sm = normalizeSnowmanProfile(getPersonProfile(name).snowman);
          return `<option value="${escapeHtml(name)}">${escapeHtml(getDisplayName(name))} (${sm.points} Sne)</option>`;
        })
        .join("");
    if (prev && classRoster.includes(prev)) {
      tradeStudentSel.value = prev;
    }
  }

  renderSantaDirectThread();
  renderAdminSantaMarketItems();
  renderAdminSantaDirectTradePanel();
  renderAdminSantaSellOffers();
}

function renderSantaDirectThread() {
  const container = document.getElementById("santaDirectThreadList");
  const badge = document.getElementById("santaUnreadRepliesBadge");
  const targetVal = document.getElementById("santaMsgTargetSelect")?.value || "__CLASS_CHAT__";
  if (!container) return;

  const santaMsgs = adminSecretMessages.filter((m) => m.senderRole === "santa" || m.senderRole === "to_santa");
  const shown =
    targetVal !== "__CLASS_CHAT__" && targetVal !== "__ALL_INBOX__"
      ? santaMsgs.filter((m) => m.roomOwner === targetVal)
      : santaMsgs.slice(-30);

  if (badge) {
    badge.textContent = `${shown.length} besked${shown.length === 1 ? "" : "er"}`;
  }

  if (!shown.length) {
    container.innerHTML = `
      <div style="text-align: center; padding: 18px 10px; color: var(--text-muted); font-size: 0.8rem;">
        ${targetVal === "__CLASS_CHAT__" || targetVal === "__ALL_INBOX__" ? "Ingen direkte Julemands-samtaler endnu. Skriv til en elev eller hele klassen!" : `Ingen beskeder med ${escapeHtml(getDisplayName(targetVal))} endnu.`}
      </div>
    `;
    return;
  }

  container.innerHTML = shown
    .slice(-40)
    .map((m) => {
      const fromSanta = m.senderRole === "santa";
      const ownerDisp = getDisplayName(m.roomOwner || "Elev");
      const timeStr = m.createdAt ? formatDanishTimestamp(m.createdAt) : formatChatTime(m.createdAtMs);
      return `
        <div style="padding: 7px 10px; border-radius: 10px; background: ${fromSanta ? "rgba(245, 207, 123, 0.1)" : "rgba(56, 189, 248, 0.1)"}; border: 1px solid ${fromSanta ? "rgba(245, 207, 123, 0.28)" : "rgba(56, 189, 248, 0.25)"};">
          <div style="display: flex; justify-content: space-between; gap: 6px; font-size: 0.7rem; margin-bottom: 2px;">
            <strong style="color: ${fromSanta ? "var(--gold-light)" : "var(--ice-light)"};">
              ${fromSanta ? `🎅 Julemanden → ${escapeHtml(ownerDisp)}` : `💬 ${escapeHtml(ownerDisp)} → Julemanden`}
            </strong>
            <span style="color: var(--text-dim);">${escapeHtml(timeStr)}</span>
          </div>
          <div style="font-size: 0.82rem; color: #fff; line-height: 1.4;">${escapeHtml(m.text)}</div>
        </div>
      `;
    })
    .join("");
  container.scrollTop = container.scrollHeight;
}

async function handleSantaSendMessage(e) {
  e.preventDefault();
  const targetVal = document.getElementById("santaMsgTargetSelect")?.value || "__CLASS_CHAT__";
  const input = document.getElementById("santaMsgTextInput");
  const text = (input?.value || "").trim();
  if (!text) return;

  input.value = "";
  const nowMs = Date.now();

  try {
    if (targetVal === "__CLASS_CHAT__") {
      const id = `santa_cls_${nowMs}_${Math.random().toString(36).slice(2, 6)}`;
      const entry = {
        id,
        sender: SANTA_CLASS_SENDER,
        text: text.slice(0, 280),
        createdAt: new Date(nowMs).toISOString(),
        createdAtMs: nowMs
      };
      if (isFirebaseConnected) {
        const { doc, setDoc } = firestoreApi;
        await setDoc(doc(db, "nisse_class_chat", id), entry);
      } else {
        const raw = localStorage.getItem(LOCAL_CLASS_CHAT_KEY);
        const list = raw ? JSON.parse(raw) : [];
        list.push(entry);
        localStorage.setItem(LOCAL_CLASS_CHAT_KEY, JSON.stringify(list.slice(-150)));
      }
      logServerActivity("admin", "Julemanden", `🎅 Julemanden skrev i Klasse-Chat: "${text.slice(0, 70)}"`);
      showAdminSantaHubToast("📢 Din besked som 🎅 Julemanden er nu sendt ud i Klasse-Chatten!");
    } else if (targetVal === "__ALL_INBOX__") {
      for (const name of classRoster) {
        await sendDirectMessageFromSanta(name, text);
      }
      logServerActivity("admin", "Julemanden", `🎅 Julemanden sendte en fælles Julemands-besked til alle ${classRoster.length} elever`);
      showAdminSantaHubToast(`🎁 Besked sendt til alle ${classRoster.length} elevers 🎅 Julemanden-indbakke!`);
    } else {
      await sendDirectMessageFromSanta(targetVal, text);
      logServerActivity("admin", "Julemanden", `🎅 Julemanden skrev direkte til ${getDisplayName(targetVal)}`);
      showAdminSantaHubToast(`💌 Besked sendt direkte til ${getDisplayName(targetVal)}!`);
    }
    playSound("chime");
  } catch (err) {
    console.warn("Fejl ved afsendelse af Julemandens besked:", err);
    showAdminSantaHubToast("Kunne ikke sende beskeden — prøv igen!", true);
  }
}

function renderAdminSantaMarketItems() {
  const listEl = document.getElementById("adminSantaMarketItemsList");
  const toggleOpenBtn = document.getElementById("santaToggleMarketOpenBtn");
  if (!listEl) return;

  const marketCfg = normalizeSantaMarketConfig(shopConfigData.santaMarket);
  if (toggleOpenBtn) {
    toggleOpenBtn.textContent = marketCfg.isOpen ? "🟢 Boden er ÅBEN (klik for at lukke)" : "🔴 Boden er LUKKET (klik for at åbne)";
    toggleOpenBtn.className = `btn ${marketCfg.isOpen ? "btn-gold" : "btn-outline"} btn-sm`;
  }

  const santaItems = getSantaMarketCatalogItems();
  listEl.innerHTML = santaItems
    .map((item) => {
      const st = getEffectiveSantaMarketItemState(item);
      const stock = getStockInfo(item);
      return `
        <div class="hairline-row santa-admin-item-row" data-santa-item-row="${escapeHtml(item.id)}" style="gap: 10px; opacity: ${st.active ? "1" : "0.58"};">
          <div style="flex: 1; min-width: 200px;">
            <div style="font-size: 0.9rem; font-weight: 800; color: #fff;">
              ${escapeHtml(item.emoji)} ${escapeHtml(item.name)}
              <span style="font-size: 0.68rem; font-weight: 800; color: ${st.active ? "var(--emerald-light)" : "#fda4af"}; margin-left: 6px;">
                ${st.active ? "PÅ HYLDEN" : "SKJULT"}
              </span>
            </div>
            <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 2px;">${escapeHtml(item.desc)}</div>
            <div style="font-size: 0.7rem; color: var(--gold-light); margin-top: 2px;">
              Solgt: ${stock.soldCount} stk.${stock.hasLimit ? ` • Tilbage: ${stock.remaining}/${stock.maxStock}` : " • Ubegrænset lager"}
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <label style="font-size: 0.68rem; color: var(--text-muted);">Pris:
              <input type="number" min="0" max="50000" step="10" value="${st.cost}" data-santa-item-cost="${escapeHtml(item.id)}" class="text-input" style="width: 78px; padding: 5px 7px; font-size: 0.8rem; text-align: center;" />
            </label>
            <label style="font-size: 0.68rem; color: var(--text-muted);">Lager:
              <input type="number" min="0" max="99" value="${st.maxStock}" data-santa-item-stock="${escapeHtml(item.id)}" class="text-input" style="width: 60px; padding: 5px 7px; font-size: 0.8rem; text-align: center;" title="0 = ubegrænset" />
            </label>
            <button type="button" class="btn btn-gold btn-sm" data-santa-save-item="${escapeHtml(item.id)}">Gem</button>
            <button type="button" class="btn btn-outline btn-sm" data-santa-toggle-item="${escapeHtml(item.id)}">${st.active ? "Skjul" : "Sæt frem"}</button>
            ${stock.soldCount > 0 ? `<button type="button" class="btn btn-outline btn-sm" data-santa-reset-stock="${escapeHtml(item.id)}" title="Nulstil antal solgte">🔄</button>` : ""}
          </div>
        </div>
      `;
    })
    .join("");
}

function renderAdminSantaDirectTradePanel() {
  const studentName = document.getElementById("santaTradeStudentSelect")?.value || "";
  const workspace = document.getElementById("santaDirectTradeWorkspace");
  const summaryEl = document.getElementById("santaTradeStudentSummary");
  const sellSel = document.getElementById("santaDirectSellItemSelect");
  const buySel = document.getElementById("santaDirectBuyItemSelect");
  if (!workspace) return;

  if (!studentName || !classRoster.includes(studentName)) {
    workspace.classList.add("hidden");
    return;
  }

  workspace.classList.remove("hidden");
  const prof = getPersonProfile(studentName);
  const sm = normalizeSnowmanProfile(prof.snowman);
  const ownedSet = new Set(sm.unlockedItems);

  if (summaryEl) {
    summaryEl.textContent = `👤 ${getDisplayName(studentName)} har ${sm.points.toLocaleString("da-DK")} Sne og ${sm.unlockedItems.length} ejede ting.`;
  }

  if (sellSel) {
    const santaItems = getSantaMarketCatalogItems();
    const otherItems = [];
    for (const [catId, items] of Object.entries(SNOWMAN_CATALOG)) {
      if (catId === "santa_special" || catId === "relic") continue;
      for (const it of items) {
        if (!it.starter && !it.hidden && !it.calendarOnly) {
          otherItems.push({ ...it, catId });
        }
      }
    }
    sellSel.innerHTML =
      `<optgroup label="🎅 Julemandens 10 Skatte">` +
      santaItems
        .map((it) => `<option value="santa_special::${escapeHtml(it.id)}">${escapeHtml(it.emoji)} ${escapeHtml(it.name)}${ownedSet.has(it.id) ? " (ejer allerede)" : ""}</option>`)
        .join("") +
      `</optgroup><optgroup label="🛍️ Øvrige Shop- & Limited-ting">` +
      otherItems
        .slice(0, 80)
        .map((it) => `<option value="${escapeHtml(it.catId)}::${escapeHtml(it.id)}">${escapeHtml(it.emoji || "🎁")} ${escapeHtml(it.name)}${ownedSet.has(it.id) ? " (ejer allerede)" : ""}</option>`)
        .join("") +
      `</optgroup>`;
  }

  if (buySel) {
    const buyable = [];
    const seen = new Set();
    for (const [catId, items] of Object.entries(SNOWMAN_CATALOG)) {
      if (catId === "relic") continue;
      for (const it of items) {
        if (!it || it.starter || it.calendarOnly || seen.has(it.id)) continue;
        if (ownedSet.has(it.id)) {
          seen.add(it.id);
          buyable.push({ ...it, catId });
        }
      }
    }
    if (!buyable.length) {
      buySel.innerHTML = `<option value="">-- Spilleren ejer ingen ikke-starter ting endnu --</option>`;
    } else {
      buySel.innerHTML = buyable
        .map((it) => `<option value="${escapeHtml(it.catId)}::${escapeHtml(it.id)}">${escapeHtml(it.emoji || "🎁")} ${escapeHtml(it.name)} (normalpris ${it.cost || 0} Sne)</option>`)
        .join("");
    }
  }
}

async function handleSantaDirectSell(e) {
  e.preventDefault();
  const studentName = document.getElementById("santaTradeStudentSelect")?.value || "";
  const val = document.getElementById("santaDirectSellItemSelect")?.value || "";
  const price = Math.max(0, Math.floor(Number(document.getElementById("santaDirectSellPriceInput")?.value) || 0));
  if (!studentName || !val.includes("::")) return;

  const [catId, itemId] = val.split("::");
  const itemObj = (SNOWMAN_CATALOG[catId] || []).find((i) => i.id === itemId);
  if (!itemObj) return;

  const prof = { ...getPersonProfile(studentName) };
  const sm = normalizeSnowmanProfile(prof.snowman);
  if (price > 0 && sm.points < price) {
    showAdminSantaHubToast(`${getDisplayName(studentName)} har kun ${sm.points} Sne (mangler ${price - sm.points} Sne)!`, true);
    return;
  }

  sm.points = Math.max(0, sm.points - price);
  sm.unlockedItems = Array.from(new Set([...sm.unlockedItems, itemId]));
  if (catId === "santa_special") sm.santa_special = itemId;
  prof.snowman = sm;
  classProfiles[studentName] = prof;

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [studentName]: prof } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }

  const msg = price > 0
    ? `🎅 Ho ho ho! Du har købt "${itemObj.name}" direkte af Julemanden for ${price} Sne — den ligger nu klar i din garderobe!`
    : `🎅 Ho ho ho! Julemanden har givet dig "${itemObj.name}" i særlig gave — tjek din garderobe!`;
  await sendDirectMessageFromSanta(studentName, msg);
  logServerActivity("admin", "Julemanden", `🎅 Julemanden ${price > 0 ? `solgte "${itemObj.name}" for ${price} Sne` : `gav "${itemObj.name}" gratis`} til ${getDisplayName(studentName)}`);
  playSound("unlock");
  renderAdminSantaHub();
  showAdminSantaHubToast(`✅ "${itemObj.name}" er overført til ${getDisplayName(studentName)}${price > 0 ? ` for ${price} Sne` : " (gratis gave)"}!`);
}

async function handleSantaDirectBuy(e) {
  e.preventDefault();
  const studentName = document.getElementById("santaTradeStudentSelect")?.value || "";
  const val = document.getElementById("santaDirectBuyItemSelect")?.value || "";
  const paySne = Math.max(0, Math.floor(Number(document.getElementById("santaDirectBuyPriceInput")?.value) || 0));
  if (!studentName || !val.includes("::")) return;

  const [catId, itemId] = val.split("::");
  const itemObj = (SNOWMAN_CATALOG[catId] || []).find((i) => i.id === itemId);
  if (!itemObj) return;

  const prof = { ...getPersonProfile(studentName) };
  const sm = normalizeSnowmanProfile(prof.snowman);
  if (!sm.unlockedItems.includes(itemId)) {
    showAdminSantaHubToast("Spilleren ejer ikke denne ting længere.", true);
    return;
  }

  sm.unlockedItems = sm.unlockedItems.filter((id) => id !== itemId);
  if (sm[catId] === itemId) {
    const defProf = normalizeSnowmanProfile(null);
    sm[catId] = defProf[catId] || (catId === "santa_special" ? "santa_none" : catId === "limited_aura" ? "lim_none" : "none");
  }
  sm.points += paySne;
  prof.snowman = sm;
  classProfiles[studentName] = prof;

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [studentName]: prof } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }

  await sendDirectMessageFromSanta(
    studentName,
    `💰 Ho ho ho! Julemanden har købt "${itemObj.name}" af dig og indsat +${paySne} Sne på din konto!`
  );
  logServerActivity("admin", "Julemanden", `🎅 Julemanden købte "${itemObj.name}" af ${getDisplayName(studentName)} for ${paySne} Sne`);
  playSound("coin");
  renderAdminSantaHub();
  showAdminSantaHubToast(`💰 Du købte "${itemObj.name}" af ${getDisplayName(studentName)} og betalte dem ${paySne} Sne!`);
}

function renderAdminSantaSellOffers() {
  const listEl = document.getElementById("adminSantaSellOffersList");
  const badge = document.getElementById("santaSellOffersCountBadge");
  if (!listEl) return;

  const marketCfg = normalizeSantaMarketConfig(shopConfigData.santaMarket);
  const openOffers = (marketCfg.sellOffers || []).filter((o) => o.status === "open");
  if (badge) badge.textContent = `${openOffers.length} åbne`;

  if (!openOffers.length) {
    listEl.innerHTML = `
      <div style="text-align: center; padding: 20px 10px; color: var(--text-muted); font-size: 0.8rem;">
        Ingen salgstilbud fra spillere lige nu.
      </div>
    `;
    return;
  }

  listEl.innerHTML = openOffers
    .map(
      (o) => `
      <div style="padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,0.04); border: 1px solid rgba(250,228,168,0.25);">
        <div style="font-size: 0.84rem; font-weight: 800; color: #fff;">
          👤 ${escapeHtml(getDisplayName(o.sellerName))} vil sælge <strong>${escapeHtml(o.itemName)}</strong>
        </div>
        <div style="font-size: 0.76rem; color: var(--gold-light); margin: 3px 0 8px;">
          Ønsket pris: <strong>${o.askPrice} Sne</strong> • ${escapeHtml(formatDanishTimestamp(o.createdAt))}
        </div>
        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <button type="button" class="btn btn-gold btn-sm" data-santa-accept-offer="${escapeHtml(o.id)}">✅ Køb for ${o.askPrice} Sne</button>
          <button type="button" class="btn btn-outline btn-sm" data-santa-reject-offer="${escapeHtml(o.id)}" style="border-color: rgba(244,63,94,0.45); color: #fda4af;">❌ Afvis</button>
        </div>
      </div>
    `
    )
    .join("");
}

async function handleSantaAcceptSellOffer(offerId) {
  const marketCfg = normalizeSantaMarketConfig(shopConfigData.santaMarket);
  const offer = marketCfg.sellOffers.find((o) => o.id === offerId && o.status === "open");
  if (!offer) return;

  const prof = { ...getPersonProfile(offer.sellerName) };
  const sm = normalizeSnowmanProfile(prof.snowman);
  if (!sm.unlockedItems.includes(offer.itemId)) {
    marketCfg.sellOffers = marketCfg.sellOffers.filter((o) => o.id !== offerId);
    await saveShopConfig({ ...shopConfigData, santaMarket: marketCfg });
    renderAdminSantaHub();
    showAdminSantaHubToast("Spilleren ejer ikke tingen længere — tilbuddet blev fjernet.", true);
    return;
  }

  sm.unlockedItems = sm.unlockedItems.filter((id) => id !== offer.itemId);
  if (sm[offer.catId] === offer.itemId) {
    sm[offer.catId] = offer.catId === "santa_special" ? "santa_none" : offer.catId === "limited_aura" ? "lim_none" : "none";
  }
  sm.points += Number(offer.askPrice) || 0;
  prof.snowman = sm;
  classProfiles[offer.sellerName] = prof;

  if (isFirebaseConnected) {
    const { doc, setDoc } = firestoreApi;
    await setDoc(doc(db, "nisse_meta", "roster"), { profiles: { [offer.sellerName]: prof } }, { merge: true });
  } else {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(classProfiles));
  }

  marketCfg.sellOffers = marketCfg.sellOffers.filter((o) => o.id !== offerId);
  await saveShopConfig({ ...shopConfigData, santaMarket: marketCfg });
  await sendDirectMessageFromSanta(
    offer.sellerName,
    `✅ Ho ho ho! Julemanden tog imod dit tilbud og købte "${offer.itemName}" for +${offer.askPrice} Sne! Tak for handlen!`
  );
  logServerActivity("admin", "Julemanden", `🎅 Julemanden accepterede salgstilbud og købte "${offer.itemName}" af ${getDisplayName(offer.sellerName)} for ${offer.askPrice} Sne`);
  playSound("coin");
  renderAdminSantaHub();
  showAdminSantaHubToast(`✅ Du købte "${offer.itemName}" af ${getDisplayName(offer.sellerName)} for ${offer.askPrice} Sne!`);
}

async function handleSantaRejectSellOffer(offerId) {
  const marketCfg = normalizeSantaMarketConfig(shopConfigData.santaMarket);
  const offer = marketCfg.sellOffers.find((o) => o.id === offerId && o.status === "open");
  if (!offer) return;
  marketCfg.sellOffers = marketCfg.sellOffers.filter((o) => o.id !== offerId);
  await saveShopConfig({ ...shopConfigData, santaMarket: marketCfg });
  await sendDirectMessageFromSanta(
    offer.sellerName,
    `🎅 Ho ho ho! Julemanden takkede nej til dit tilbud på "${offer.itemName}" (${offer.askPrice} Sne) i denne omgang — du har stadig tingen i din garderobe!`
  );
  playSound("pop");
  renderAdminSantaHub();
  showAdminSantaHubToast(`Afviste tilbuddet fra ${getDisplayName(offer.sellerName)}.`);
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
    if (headerText) headerText.textContent = playing ? "Spiller" : "Musik";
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
    playSound("slide"); navigateToPage("customize");
  });
  document.getElementById("drawerGoLeaderboardBtn")?.addEventListener("click", () => {
    playSound("slide");
    navigateToPage("arcade");
    setTimeout(() => {
      document.getElementById("arcadePanelLeaderboard")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 140);
  });
  document.getElementById("drawerGoTradeBtn")?.addEventListener("click", () => {
    playSound("slide"); navigateToPage("trade");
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

  // Interactive Julekalender Clicks, Storybook Reader Modal & Resumé-Arkiv
  document.getElementById("julehusScene").addEventListener("click", handleAdventCalendarClick);
  setupJulehusInteractiveProps();
  document.getElementById("closeCalendarReaderBtn").addEventListener("click", closeCalendarReaderModal);
  document.getElementById("readerDoneBtn").addEventListener("click", closeCalendarReaderModal);
  document.getElementById("openResumeArchiveBtn")?.addEventListener("click", openResumeArchiveModal);
  document.getElementById("readerOpenArchiveBtn")?.addEventListener("click", openResumeArchiveModal);
  document.getElementById("closeResumeArchiveBtn")?.addEventListener("click", closeResumeArchiveModal);
  document.getElementById("resumeArchiveDoneBtn")?.addEventListener("click", closeResumeArchiveModal);
  document.getElementById("resumeArchiveList")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-archive-open-day]");
    if (!btn) return;
    const day = Number(btn.getAttribute("data-archive-open-day"));
    closeResumeArchiveModal();
    openCalendarDoorModal(day);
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
  document.getElementById("profileQuickEditAvatarBtn")?.addEventListener("click", () => {
    playSound("slide");
    navigateToPage("customize");
  });
  document.getElementById("customizeGoShopBtn")?.addEventListener("click", () => {
    playSound("slide");
    navigateToPage("shop");
  });
  document.getElementById("customizeGoTradeBtn")?.addEventListener("click", () => {
    playSound("slide");
    navigateToPage("trade");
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

  // Admin Control Center Tabs & Julemandens Test Mode Actions
  document.getElementById("adminAuthForm").addEventListener("submit", handleAdminUnlock);
  document.getElementById("adminStartTestModeBtn")?.addEventListener("click", startSantaTestMode);
  document.getElementById("santaTestAdd500Btn")?.addEventListener("click", async () => {
    if (!isSantaTestMode || !currentUser) return;
    playSound("coin");
    const sm = { ...getMySnowman(), points: getMySnowman().points + 500 };
    await saveMySnowman(sm);
  });
  document.getElementById("santaTestAdd5000Btn")?.addEventListener("click", async () => {
    if (!isSantaTestMode || !currentUser) return;
    playSound("unlock");
    const sm = { ...getMySnowman(), points: getMySnowman().points + 5000 };
    await saveMySnowman(sm);
  });
  document.getElementById("santaTestToggleDec2Btn")?.addEventListener("click", () => {
    if (!isSantaTestMode) return;
    playSound("pop");
    const isNowDec2 = getSimulatedDateOverride() === "2026-12-02";
    setSimulatedDateOverride(isNowDec2 ? null : "2026-12-02");
    updateSantaTestDec2Button();
    renderAdventCalendarGrid();
    renderHomeCalendarIntro();
    renderShopCarousel();
    renderShopLimitedSection();
    renderShopCatalog();
  });
  document.getElementById("santaTestReturnAdminBtn")?.addEventListener("click", () => {
    playSound("slide");
    enterAdminControlCenter(true);
  });
  document.getElementById("adminExitCenterBtn")?.addEventListener("click", exitAdminControlCenter);
  document.getElementById("adminRefreshAllBtn")?.addEventListener("click", () => { playSound("pop"); refreshFullAdminControlCenter(); });

  const switchAdminTab = (id) => {
    playSound("slide");
    const list = [
      { btn: "adminTabRegistrationsBtn", panel: "adminRegistrationsPanel", id: "reg" },
      { btn: "adminTabSantaHubBtn", panel: "adminSantaHubPanel", id: "santa_hub" },
      { btn: "adminTabLogBtn", panel: "adminLogPanel", id: "log" },
      { btn: "adminTabSecretsBtn", panel: "adminSecretsPanel", id: "secrets" },
      { btn: "adminTabShopBtn", panel: "adminShopPanel", id: "shop" },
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
    if (id === "santa_hub") { subscribeToAdminSecrets(); renderAdminSantaHub(); }
    if (id === "log") { subscribeToAdminActivityLog(); renderAdminActivityLog(); }
    if (id === "secrets") { subscribeToAdminSecrets(); renderAdminSecretsDashboard(); }
    if (id === "shop") { populateAdminNewItemStyleOptions(); renderAdminShopManager(); }
    if (id === "cal") { loadSelectedDayIntoAdminCalendarEditor(); renderAdminCalendarPublishedList(); }
    if (id === "reveal") renderAdminRevealShowDashboard();
    if (id === "games") renderAdminGamesOverview();
  };

  document.getElementById("adminTabRegistrationsBtn").addEventListener("click", () => switchAdminTab("reg"));
  document.getElementById("adminTabSantaHubBtn")?.addEventListener("click", () => switchAdminTab("santa_hub"));
  document.getElementById("adminTabLogBtn")?.addEventListener("click", () => switchAdminTab("log"));
  document.getElementById("adminTabSecretsBtn")?.addEventListener("click", () => switchAdminTab("secrets"));
  document.getElementById("adminTabShopBtn")?.addEventListener("click", () => switchAdminTab("shop"));
  document.getElementById("adminTabCalendarBtn").addEventListener("click", () => switchAdminTab("cal"));
  document.getElementById("adminTabRevealBtn").addEventListener("click", () => switchAdminTab("reveal"));
  document.getElementById("adminTabSheetsBtn").addEventListener("click", () => switchAdminTab("sheets"));
  document.getElementById("adminTabGamesBtn")?.addEventListener("click", () => switchAdminTab("games"));

  // Julemandens Bod, Post & Direkte Handel Listeners
  document.getElementById("refreshSantaHubBtn")?.addEventListener("click", async () => {
    playSound("pop");
    await Promise.all([loadClassRosterAndProfiles(), loadShopConfig()]);
    renderAdminSantaHub();
  });
  document.getElementById("santaMsgTargetSelect")?.addEventListener("change", renderSantaDirectThread);
  document.getElementById("santaSendMessageForm")?.addEventListener("submit", handleSantaSendMessage);
  document.getElementById("santaTradeStudentSelect")?.addEventListener("change", renderAdminSantaDirectTradePanel);
  document.getElementById("santaDirectSellForm")?.addEventListener("submit", handleSantaDirectSell);
  document.getElementById("santaDirectBuyForm")?.addEventListener("submit", handleSantaDirectBuy);
  document.getElementById("santaToggleMarketOpenBtn")?.addEventListener("click", async () => {
    const marketCfg = normalizeSantaMarketConfig(shopConfigData.santaMarket);
    marketCfg.isOpen = !marketCfg.isOpen;
    await saveShopConfig({ ...shopConfigData, santaMarket: marketCfg });
    playSound("pop");
    renderAdminSantaMarketItems();
    showAdminSantaHubToast(marketCfg.isOpen ? "🟢 Julemandens Bod er nu ÅBEN for hele klassen!" : "🔴 Julemandens Bod er nu lukket midlertidigt.");
  });
  document.getElementById("adminSantaMarketItemsList")?.addEventListener("click", async (e) => {
    const saveBtn = e.target.closest("[data-santa-save-item]");
    if (saveBtn) {
      const itemId = saveBtn.getAttribute("data-santa-save-item");
      const costInp = document.querySelector(`[data-santa-item-cost="${itemId}"]`);
      const stockInp = document.querySelector(`[data-santa-item-stock="${itemId}"]`);
      const marketCfg = normalizeSantaMarketConfig(shopConfigData.santaMarket);
      marketCfg.items[itemId] = {
        ...(marketCfg.items[itemId] || { active: true }),
        cost: Math.max(0, Math.floor(Number(costInp?.value) || 0)),
        maxStock: Math.max(0, Math.floor(Number(stockInp?.value) || 0))
      };
      await saveShopConfig({ ...shopConfigData, santaMarket: marketCfg });
      playSound("unlock");
      renderAdminSantaMarketItems();
      showAdminSantaHubToast("💾 Pris og lager i Julemandens Bod er opdateret!");
      return;
    }
    const togBtn = e.target.closest("[data-santa-toggle-item]");
    if (togBtn) {
      const itemId = togBtn.getAttribute("data-santa-toggle-item");
      const marketCfg = normalizeSantaMarketConfig(shopConfigData.santaMarket);
      const cur = marketCfg.items[itemId] || { active: true, cost: 200, maxStock: 4 };
      marketCfg.items[itemId] = { ...cur, active: !cur.active };
      await saveShopConfig({ ...shopConfigData, santaMarket: marketCfg });
      playSound("pop");
      renderAdminSantaMarketItems();
      showAdminSantaHubToast(marketCfg.items[itemId].active ? "✅ Varen står nu fremme i Julemandens Bod!" : "Varen er skjult fra hylden.");
      return;
    }
    const resetBtn = e.target.closest("[data-santa-reset-stock]");
    if (resetBtn) {
      const itemId = resetBtn.getAttribute("data-santa-reset-stock");
      await adminResetItemSoldCount(itemId);
      playSound("pop");
      renderAdminSantaMarketItems();
      showAdminSantaHubToast("🔄 Antal solgte nulstillet for denne skat!");
    }
  });
  document.getElementById("adminSantaSellOffersList")?.addEventListener("click", (e) => {
    const acc = e.target.closest("[data-santa-accept-offer]");
    if (acc) {
      handleSantaAcceptSellOffer(acc.getAttribute("data-santa-accept-offer"));
      return;
    }
    const rej = e.target.closest("[data-santa-reject-offer]");
    if (rej) {
      handleSantaRejectSellOffer(rej.getAttribute("data-santa-reject-offer"));
    }
  });

  // Final Guess Fullscreen Wizard & Wrapped Reveal Show Listeners
  document.getElementById("homeOpenFinalGuessBtn")?.addEventListener("click", () => { playSound("pop"); openFinalGuessModal(); });
  document.getElementById("detectiveOpenFinalGuessBtn")?.addEventListener("click", () => { playSound("pop"); openFinalGuessModal(); });
  document.getElementById("closeFinalGuessModalBtn")?.addEventListener("click", () => { playSound("pop"); closeFinalGuessModal(); });
  document.getElementById("fgDoneCloseBtn")?.addEventListener("click", () => { playSound("pop"); closeFinalGuessModal(); });
  document.getElementById("fgCancelBtn")?.addEventListener("click", goFgWizardPrev);
  document.getElementById("fgWizNextBtn")?.addEventListener("click", goFgWizardNext);
  document.getElementById("finalGuessModalForm")?.addEventListener("click", (e) => {
    if (e.target?.closest?.("[data-fg-inline-next]")) {
      goFgWizardNext();
    }
  });
  document.getElementById("finalGuessModalForm")?.addEventListener("submit", handleFinalGuessSubmit);
  document.getElementById("fgSubmitBtn")?.addEventListener("click", handleFinalGuessSubmit);

  // Tappable Story Progress Bars at the top of Final Guess Wizard
  document.getElementById("fgProgressBars")?.addEventListener("click", (e) => {
    const seg = e.target?.closest?.("[data-fg-jump-step]");
    if (!seg || fgWizStep >= 5) return;
    const targetStep = Number(seg.getAttribute("data-fg-jump-step"));
    if (Number.isNaN(targetStep) || targetStep === fgWizStep) return;
    if (targetStep < fgWizStep) {
      fgWizDir = -1;
      fgWizStep = targetStep;
      playSound("pop");
      renderFgWizardStep();
    } else if (targetStep === fgWizStep + 1) {
      goFgWizardNext();
    }
  });

  // 🔥 Live Interactive Horizontal SWIPE (Left = Næste →, Right = ← Tilbage) on Phone & Touchscreens!
  (() => {
    const fgModal = document.getElementById("finalGuessModal");
    const edgeHint = document.getElementById("fgSwipeEdgeHint");
    if (!fgModal) return;
    let startX = 0;
    let startY = 0;
    let isSwiping = false;
    let swipeLocked = false;
    let lastDx = 0;
    let crossedThreshold = false;

    const getActiveStepEl = () => document.getElementById(`fgStep${fgWizStep}`);

    fgModal.addEventListener(
      "touchstart",
      (e) => {
        if (fgWizStep >= 5 || e.touches.length !== 1) return;
        const t = e.target;
        if (t?.closest?.("#fgSlideToLockTrack") || t?.closest?.("input, textarea, button.fg-touch-btn, button.fg-inline-next-btn, #fgSubmitBtn")) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        isSwiping = false;
        swipeLocked = false;
        lastDx = 0;
        crossedThreshold = false;
      },
      { passive: true }
    );

    fgModal.addEventListener(
      "touchmove",
      (e) => {
        if (fgWizStep >= 5 || e.touches.length !== 1 || !startX) return;
        const dx = e.touches[0].clientX - startX;
        const dy = e.touches[0].clientY - startY;
        if (!swipeLocked) {
          if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
            startX = 0; // Vertical scroll — do not hijack!
            return;
          }
          if (Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            isSwiping = true;
            swipeLocked = true;
          }
        }
        if (!isSwiping) return;
        lastDx = dx;
        const clamped = Math.max(-130, Math.min(130, dx * 0.65));
        const activeEl = getActiveStepEl();
        if (activeEl) {
          activeEl.style.transition = "none";
          activeEl.style.transform = `translate3d(${clamped}px, 0, 0) rotate(${clamped * 0.02}deg)`;
          activeEl.style.opacity = String(Math.max(0.55, 1 - Math.abs(clamped) / 300));
        }

        const past = Math.abs(dx) >= 62;
        if (past && !crossedThreshold) {
          crossedThreshold = true;
          try { if (navigator.vibrate) navigator.vibrate(18); } catch (_) {}
        } else if (!past) {
          crossedThreshold = false;
        }

        if (edgeHint) {
          if (dx < -28 && fgWizStep < 4) {
            edgeHint.textContent = past ? "👉 Slip for Næste →" : "← Bliv ved med at swipe";
            edgeHint.className = `fg-swipe-edge-hint right ${past ? "ready" : ""}`;
          } else if (dx > 28 && fgWizStep > 0) {
            edgeHint.textContent = past ? "← Slip for Tilbage 👈" : "Bliv ved med at swipe →";
            edgeHint.className = `fg-swipe-edge-hint left ${past ? "ready" : ""}`;
          } else {
            edgeHint.className = "fg-swipe-edge-hint hidden";
          }
        }
      },
      { passive: true }
    );

    const endSwipe = () => {
      if (!isSwiping) {
        startX = 0;
        return;
      }
      const dx = lastDx;
      isSwiping = false;
      startX = 0;
      if (edgeHint) edgeHint.className = "fg-swipe-edge-hint hidden";

      const activeEl = getActiveStepEl();
      if (activeEl) {
        activeEl.style.transition = "transform 0.28s cubic-bezier(0.2, 1.1, 0.3, 1), opacity 0.25s ease";
        activeEl.style.transform = "";
        activeEl.style.opacity = "";
      }

      if (dx <= -62 && fgWizStep < 4) {
        goFgWizardNext();
      } else if (dx >= 62 && fgWizStep > 0) {
        goFgWizardPrev();
      }
    };

    fgModal.addEventListener("touchend", endSwipe, { passive: true });
    fgModal.addEventListener("touchcancel", endSwipe, { passive: true });
  })();

  // 🔒 Tactile Slide-to-Lock Bar on Step 5 (Drag right all the way to lock your final guess!)
  (() => {
    const track = document.getElementById("fgSlideToLockTrack");
    const fill = document.getElementById("fgSlideToLockFill");
    const thumb = document.getElementById("fgSlideToLockThumb");
    const lbl = document.getElementById("fgSlideToLockLabel");
    if (!track || !fill || !thumb) return;

    let dragging = false;
    let startClientX = 0;
    let maxTravel = 1;
    let halfBuzzed = false;

    const getClientX = (ev) => (ev.touches ? ev.touches[0].clientX : ev.clientX);

    const startDrag = (ev) => {
      if (track.classList.contains("is-locked")) return;
      dragging = true;
      halfBuzzed = false;
      const rect = track.getBoundingClientRect();
      maxTravel = Math.max(40, rect.width - 64);
      startClientX = getClientX(ev);
      thumb.style.transition = "none";
      fill.style.transition = "none";
      try { if (navigator.vibrate) navigator.vibrate(15); } catch (_) {}
    };

    const moveDrag = (ev) => {
      if (!dragging) return;
      if (ev.cancelable) ev.preventDefault();
      const dx = Math.max(0, Math.min(maxTravel, getClientX(ev) - startClientX));
      const pct = dx / maxTravel;
      thumb.style.transform = `translateX(${dx}px)`;
      fill.style.width = `${dx + 58}px`;
      track.setAttribute("aria-valuenow", String(Math.round(pct * 100)));
      if (pct >= 0.5 && !halfBuzzed) {
        halfBuzzed = true;
        try { if (navigator.vibrate) navigator.vibrate(20); } catch (_) {}
      }
      if (lbl) lbl.textContent = pct >= 0.85 ? "🔓 Slip for at LÅSE!" : "Træk for at låse dit gæt →→";
      if (pct >= 0.88) {
        dragging = false;
        track.classList.add("is-locked");
        thumb.style.transform = `translateX(${maxTravel}px)`;
        fill.style.width = "100%";
        thumb.textContent = "✓";
        if (lbl) lbl.textContent = "🔒 LÅSER...";
        handleFinalGuessSubmit();
      }
    };

    const stopDrag = () => {
      if (!dragging) return;
      dragging = false;
      thumb.style.transition = "transform 0.32s cubic-bezier(0.2, 1.2, 0.3, 1)";
      fill.style.transition = "width 0.32s cubic-bezier(0.2, 1.2, 0.3, 1)";
      resetFgSlideToLock();
    };

    track.addEventListener("mousedown", startDrag);
    window.addEventListener("mousemove", moveDrag);
    window.addEventListener("mouseup", stopDrag);
    track.addEventListener("touchstart", startDrag, { passive: true });
    window.addEventListener("touchmove", moveDrag, { passive: false });
    window.addEventListener("touchend", stopDrag, { passive: true });
    window.addEventListener("touchcancel", stopDrag, { passive: true });
  })();
  document.getElementById("fgSearchCandidateInput")?.addEventListener("input", (e) => {
    fgCandidateSearchQuery = e.target.value || "";
    renderFgCandidatesGrid();
  });
  document.getElementById("fgCandidatesGrid")?.addEventListener("click", (e) => {
    const card = e.target.closest("[data-fg-candidate]");
    if (!card) return;
    const chosen = card.getAttribute("data-fg-candidate") || "";
    if (!chosen) return;
    fgSelectedCandidate = chosen;
    playSound("suspect");
    renderFgCandidatesGrid();
    const hintEl = document.getElementById("fgWizHint");
    if (hintEl) hintEl.innerHTML = `Valgt: <strong>${escapeHtml(getDisplayName(fgSelectedCandidate))}</strong> — tryk Næste!`;
    document.getElementById("finalGuessModalAlert")?.classList.add("hidden");
  });
  document.getElementById("fgReceivedGiftsInput")?.addEventListener("input", syncFgGiftChipsVisual);
  document.getElementById("fgGiftChips")?.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-fg-gift]");
    if (!chip) return;
    playSound("pop");
    const gift = chip.getAttribute("data-fg-gift");
    const inp = document.getElementById("fgReceivedGiftsInput");
    if (!inp || !gift) return;
    const parts = inp.value
      .split(/[,;\n]+/)
      .map((w) => w.trim())
      .filter(Boolean);
    const idx = parts.findIndex((p) => p.toLowerCase() === gift.toLowerCase());
    if (idx >= 0) parts.splice(idx, 1);
    else parts.push(gift);
    inp.value = parts.join(", ");
    syncFgGiftChipsVisual();
  });
  document.getElementById("fgNisseWordsInput")?.addEventListener("input", syncFgWordChipsVisual);
  document.getElementById("fgWordChips")?.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-fg-word]");
    if (!chip) return;
    playSound("pop");
    const word = chip.getAttribute("data-fg-word");
    const inp = document.getElementById("fgNisseWordsInput");
    if (!inp || !word) return;
    const parts = inp.value
      .split(/[,;\n]+/)
      .map((w) => w.trim())
      .filter(Boolean);
    const idx = parts.findIndex((p) => p.toLowerCase() === word.toLowerCase());
    if (idx >= 0) {
      parts.splice(idx, 1);
    } else {
      parts.push(word);
    }
    inp.value = parts.join(", ");
    syncFgWordChipsVisual();
  });
  document.getElementById("adminToggleFinalGuessOpenBtn")?.addEventListener("click", handleToggleFinalGuessOpen);
  document.getElementById("launchRevealShowBtn")?.addEventListener("click", () => handleLaunchRevealShow(false));
  document.getElementById("launchTestRevealShowBtn")?.addEventListener("click", () => handleLaunchRevealShow(true));
  document.getElementById("releaseAllPhonesBtn")?.addEventListener("click", async () => {
    playSound("pop");
    await publishLiveShowState({ active: false, isTest: false, pulseTs: Date.now() });
    showAdminRevealToast("🔓 Alle elevers telefoner er nu frigivet igen!");
  });
  document.getElementById("phoneReactionBar")?.addEventListener("click", (e) => {
    const btn = e.target?.closest?.("[data-pt-react]");
    if (!btn) return;
    const kind = btn.getAttribute("data-pt-react") || "clap";
    const emoji = btn.textContent.trim() || "👏";
    btn.classList.remove("is-popped");
    void btn.offsetWidth;
    btn.classList.add("is-popped");
    spawnPhoneReactionBurst(kind, emoji);
  });
  document.getElementById("phoneTokenDock")?.addEventListener("click", (e) => {
    const btn = e.target?.closest?.("[data-show-token-id]");
    if (!btn) return;
    const tid = btn.getAttribute("data-show-token-id") || "";
    selectedPhoneTokenId = selectedPhoneTokenId === tid ? "" : tid;
    playSound("pop");
    renderPhoneTokenDock();
  });
  window.addEventListener("storage", (ev) => {
    if (ev.key === LOCAL_SHOP_CONFIG_KEY && ev.newValue) {
      try {
        applyLoadedShopConfigDoc(JSON.parse(ev.newValue));
        applyStudentPhoneTakeover(shopConfigData.liveShowState);
      } catch (_) {}
    }
  });
  document.getElementById("saveRevealPairingsBtn")?.addEventListener("click", handleSaveRevealPairings);
  document.getElementById("copyFromSheetsToRevealBtn")?.addEventListener("click", () => {
    const sheetVal = (document.getElementById("sheetPasteInput")?.value || "").trim();
    const target = document.getElementById("adminRevealPairingsInput");
    if (target && sheetVal) {
      target.value = sheetVal;
      playSound("pop");
      showAdminRevealToast("Tabellen er kopieret ind — klik nu 'Gem fordeling til Showet'!");
    } else {
      showAdminRevealToast("Google Sheets-feltet er tomt lige nu — indsæt tabellen direkte her i stedet.", true);
    }
  });

  // Admin Rename Student Modal Listeners
  document.getElementById("closeAdminRenameModalBtn")?.addEventListener("click", () => { playSound("pop"); closeAdminRenameModal(); });
  document.getElementById("adminRenameCancelBtn")?.addEventListener("click", () => { playSound("pop"); closeAdminRenameModal(); });
  document.getElementById("adminRenameResetBtn")?.addEventListener("click", handleAdminRenameReset);
  document.getElementById("adminRenameForm")?.addEventListener("submit", handleAdminRenameSubmit);

  // Admin Secret Messages Viewer Listeners
  document.getElementById("adminSecretsSearchInput")?.addEventListener("input", (e) => {
    adminSecretsSearchQuery = e.target.value;
    renderAdminSecretsDashboard();
  });
  document.getElementById("refreshAdminSecretsBtn")?.addEventListener("click", () => {
    playSound("pop");
    unsubscribeAdminSecrets();
    subscribeToAdminSecrets();
  });

  // Admin Live Log Filter, Search, Refresh & Clear
  document.getElementById("adminLogSearchInput")?.addEventListener("input", (e) => {
    adminLogSearchQuery = e.target.value;
    renderAdminActivityLog();
  });
  document.getElementById("adminLogFilterBar")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-admin-log-cat]");
    if (!btn) return;
    playSound("pop");
    adminLogFilterCat = btn.getAttribute("data-admin-log-cat") || "all";
    document.querySelectorAll("#adminLogFilterBar [data-admin-log-cat]").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    renderAdminActivityLog();
  });
  document.getElementById("refreshAdminLogBtn")?.addEventListener("click", () => {
    playSound("pop");
    unsubscribeAdminActivityLog();
    subscribeToAdminActivityLog();
  });
  document.getElementById("clearAdminLogBtn")?.addEventListener("click", async () => {
    if (!confirm("Vil du rydde hele aktivitetsloggen?")) return;
    playSound("freeze");
    await clearAdminActivityLog();
  });

  // Admin Shop Manager Listeners
  document.getElementById("adminNewItemCat")?.addEventListener("change", populateAdminNewItemStyleOptions);
  document.getElementById("adminAddShopItemForm")?.addEventListener("submit", handleAdminAddShopItem);
  document.getElementById("adminShopSearchInput")?.addEventListener("input", (e) => {
    adminShopSearchQuery = e.target.value;
    renderAdminShopManager();
  });
  document.getElementById("adminShopRefreshBtn")?.addEventListener("click", async () => {
    playSound("pop");
    await loadShopConfig();
    renderAdminShopManager();
  });

  document.getElementById("adminShopFiguresList")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-admin-save-fig-price]");
    if (!btn) return;
    const figId = btn.getAttribute("data-admin-save-fig-price");
    const inp = document.querySelector(`[data-admin-fig-price-input="${figId}"]`);
    if (!inp) return;
    const nextPrice = Math.max(0, Math.floor(Number(inp.value) || 0));
    const nextFigOv = { ...(shopConfigData.figureOverrides || {}), [figId]: { purchaseCost: nextPrice } };
    await saveShopConfig({ ...shopConfigData, figureOverrides: nextFigOv });
    playSound("unlock");
    renderAdminShopManager();
    showAdminShopToast(`Pris på figuren er opdateret til ${nextPrice.toLocaleString("da-DK")} Sne!`);
  });

  document.getElementById("adminShopItemsList")?.addEventListener("click", async (e) => {
    const saveBtn = e.target.closest("[data-admin-save-item]");
    if (saveBtn) {
      const itemId = saveBtn.getAttribute("data-admin-save-item");
      const isCustom = saveBtn.getAttribute("data-admin-item-custom") === "1";
      const row = saveBtn.closest(".hairline-row");
      const costVal = Math.max(0, Math.floor(Number(row?.querySelector("[data-admin-item-cost]")?.value) || 0));
      const stockVal = Math.max(0, Math.floor(Number(row?.querySelector("[data-admin-item-stock]")?.value) || 0));

      if (isCustom) {
        const nextCustom = (shopConfigData.customItems || []).map((ci) =>
          ci.id === itemId
            ? { ...ci, cost: costVal, maxStock: stockVal, limitedTag: stockVal > 0 ? `KUN ${stockVal} STK.` : ci.limitedDate ? "LIMITED" : "" }
            : ci
        );
        await saveShopConfig({ ...shopConfigData, customItems: nextCustom });
      } else {
        const prevOv = (shopConfigData.itemOverrides || {})[itemId] || {};
        const nextOv = {
          ...(shopConfigData.itemOverrides || {}),
          [itemId]: { ...prevOv, cost: costVal, maxStock: stockVal }
        };
        await saveShopConfig({ ...shopConfigData, itemOverrides: nextOv });
      }
      playSound("unlock");
      renderAdminShopManager();
      showAdminShopToast(`Gemt: ${costVal} Sne${stockVal > 0 ? ` (Limited: maks ${stockVal} stk.)` : " (ubegrænset)"}!`);
      return;
    }

    const resetStockBtn = e.target.closest("[data-admin-reset-stock]");
    if (resetStockBtn) {
      const itemId = resetStockBtn.getAttribute("data-admin-reset-stock");
      await adminResetItemSoldCount(itemId);
      playSound("pop");
      renderAdminShopManager();
      showAdminShopToast("Lageret er fyldt op igen (0 solgt)!");
      return;
    }

    const toggleHideBtn = e.target.closest("[data-admin-toggle-hide]");
    if (toggleHideBtn) {
      const itemId = toggleHideBtn.getAttribute("data-admin-toggle-hide");
      const prevOv = (shopConfigData.itemOverrides || {})[itemId] || {};
      const nextHidden = !Boolean(prevOv.hidden);
      const nextOv = {
        ...(shopConfigData.itemOverrides || {}),
        [itemId]: { ...prevOv, hidden: nextHidden }
      };
      await saveShopConfig({ ...shopConfigData, itemOverrides: nextOv });
      playSound("pop");
      renderAdminShopManager();
      showAdminShopToast(nextHidden ? "Varen er fjernet fra Julebutikken." : "Varen er gendannet i Julebutikken!");
      return;
    }

    const delCustomBtn = e.target.closest("[data-admin-delete-custom]");
    if (delCustomBtn) {
      const itemId = delCustomBtn.getAttribute("data-admin-delete-custom");
      if (!confirm("Vil du slette denne egen-oprettede vare permanent fra Julebutikken?")) return;
      const nextCustom = (shopConfigData.customItems || []).filter((ci) => ci.id !== itemId);
      await saveShopConfig({ ...shopConfigData, customItems: nextCustom });
      playSound("freeze");
      renderAdminShopManager();
      showAdminShopToast("Varen blev slettet fra Julebutikken.");
    }
  });

  document.getElementById("refreshRegistrationsBtn").addEventListener("click", () => { playSound("pop"); renderAdminRegistrationsDashboard(); });
  document.getElementById("refreshRevealNotesBtn").addEventListener("click", () => { playSound("pop"); renderAdminRevealShowDashboard(); });
  document.getElementById("refreshAdminGamesBtn")?.addEventListener("click", () => { playSound("pop"); renderAdminGamesOverview(); });

  // Julemanden: Edit exact Sne (points), +/- Sne, Observer toggle, or Kick/Reset student!
  document.getElementById("adminGenObserverPinBtn")?.addEventListener("click", () => {
    playSound("pop");
    const pinInput = document.getElementById("adminNewObserverPin");
    if (pinInput) pinInput.value = generateRandom4DigitPin(new Set());
  });
  document.getElementById("adminAddObserverForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameEl = document.getElementById("adminNewObserverName");
    const pinEl = document.getElementById("adminNewObserverPin");
    const ok = await adminCreateObserverAccount(nameEl?.value, pinEl?.value);
    if (ok) {
      playSound("unlock");
      if (nameEl) nameEl.value = "";
      if (pinEl) pinEl.value = "";
    }
  });

  document.getElementById("adminRegistrationsContainer").addEventListener("click", async (e) => {
    const renameBtn = e.target.closest("[data-admin-rename-student]");
    if (renameBtn) {
      playSound("pop");
      openAdminRenameModal(renameBtn.getAttribute("data-admin-rename-student"));
      return;
    }

    const santaFigBtn = e.target.closest("[data-admin-toggle-santa-fig]");
    if (santaFigBtn) {
      const person = santaFigBtn.getAttribute("data-admin-toggle-santa-fig");
      const granted = await adminToggleSantaFigure(person);
      playSound(granted ? "win" : "pop");
      if (granted) triggerConfettiBurst();
      await renderAdminRegistrationsDashboard();
      renderBaubleArenas();
      showAdminObserverToast(
        granted
          ? `🎅 ${getDisplayName(person)} har nu fået Julemandens egen 🎅 Julemand-figur!`
          : `Julemand-figuren er fjernet fra ${getDisplayName(person)}.`
      );
      return;
    }

    const obsBtn = e.target.closest("[data-admin-toggle-observer]");
    if (obsBtn) {
      const person = obsBtn.getAttribute("data-admin-toggle-observer");
      const nowObs = await adminToggleStudentObserver(person);
      playSound(nowObs ? "pop" : "unlock");
      await renderAdminRegistrationsDashboard();
      renderBaubleArenas();
      showAdminObserverToast(
        nowObs
          ? `👀 ${person} er nu Observatør (udelukket fra Nissevenner, men kan alt det andet).`
          : `🎅 ${person} er igen almindelig Nisseven-deltager!`
      );
      return;
    }

    const saveBtn = e.target.closest("[data-admin-save-pts]");
    if (saveBtn) {
      const person = saveBtn.getAttribute("data-admin-save-pts");
      const row = saveBtn.closest(".hairline-row");
      const inp = row?.querySelector("[data-admin-pts-input]");
      if (inp) {
        playSound("unlock");
        await adminSetStudentPoints(person, Number(inp.value));
        await renderAdminRegistrationsDashboard();
        await renderAdminGamesOverview();
      }
      return;
    }

    const deltaBtn = e.target.closest("[data-admin-delta-pts]");
    if (deltaBtn) {
      const person = deltaBtn.getAttribute("data-admin-delta-pts");
      const delta = Number(deltaBtn.getAttribute("data-delta")) || 0;
      playSound(delta >= 0 ? "unlock" : "pop");
      await adminAwardBonusPointsToStudent(person, delta);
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
  document.getElementById("adminCalAutoSummaryBtn")?.addEventListener("click", generateAutoSummaryFromLiveLog);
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

  // Chat, Notifications, What's New & Daily Limited Popups
  document.querySelectorAll("[data-chat-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSound("slide");
      switchChatTab(btn.getAttribute("data-chat-tab"));
    });
  });
  document.getElementById("chatSendForm")?.addEventListener("submit", handleChatSendSubmit);
  document.getElementById("enableNotificationsBtn")?.addEventListener("click", handleEnableNotificationsClick);
  document.getElementById("liveNotifyToast")?.addEventListener("click", () => {
    document.getElementById("liveNotifyToast")?.classList.add("hidden");
    playSound("slide");
    navigateToPage("chat");
    switchChatTab(lastNotifyTargetTab);
  });

  document.getElementById("closeWhatsNewBtn")?.addEventListener("click", closeWhatsNewAndContinue);
  document.getElementById("closeDailyLimitedBtn")?.addEventListener("click", closeDailyLimitedModal);
  document.getElementById("dailyLimitedLaterBtn")?.addEventListener("click", closeDailyLimitedModal);
  document.getElementById("dailyLimitedGoShopBtn")?.addEventListener("click", () => {
    closeDailyLimitedModal();
    navigateToPage("shop");
  });

  // 🎁 Giv gave til din Nisseven Listeners
  document.getElementById("homeOpenGiftTargetBtn")?.addEventListener("click", openGiftTargetModal);
  document.getElementById("chatOpenGiftModalBtn")?.addEventListener("click", openGiftTargetModal);
  document.getElementById("closeGiftTargetBtn")?.addEventListener("click", closeGiftTargetModal);
  document.getElementById("giftCancelBtn")?.addEventListener("click", closeGiftTargetModal);
  document.getElementById("giftTargetForm")?.addEventListener("submit", handleSendGiftToTarget);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && currentUser && !isSantaTestMode) {
      recordUserPresence(false);
    }
  });

  // Klik udenfor en hvilken som helst modal-boks lukker den! (finalGuessModal er fuldskærms-guide og lukkes kun på ✕)
  const backdropCloseMap = [
    ["adminRenameModal", closeAdminRenameModal],
    ["giftTargetModal", closeGiftTargetModal],
    ["calendarReaderModal", closeCalendarReaderModal],
    ["resumeArchiveModal", closeResumeArchiveModal],
    ["baubleModal", closeBaubleModal],
    ["shopPreviewModal", closeShopPreviewModal],
    ["whatsNewModal", closeWhatsNewAndContinue],
    ["dailyLimitedModal", closeDailyLimitedModal]
  ];
  backdropCloseMap.forEach(([modalId, closeFn]) => {
    const backdrop = document.getElementById(modalId);
    if (!backdrop) return;
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeFn();
    });
  });

  // Onboarding-modal kan også lukkes ved klik udenfor, hvis brugeren allerede er oprettet
  const onbBackdrop = document.getElementById("onboardingModal");
  if (onbBackdrop) {
    onbBackdrop.addEventListener("click", (e) => {
      if (e.target === onbBackdrop && currentUser && getPersonProfile(currentUser.name).onboardingCompleted) {
        playSound("pop");
        onbBackdrop.classList.add("hidden");
      }
    });
  }

  // Escape-tast på PC lukker øverste boks (når et 3D-spil ikke er åbent)
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const fsOverlay = document.getElementById("fullscreenGameOverlay");
    if (fsOverlay && !fsOverlay.classList.contains("hidden")) return;
    closeTopmostOpenOverlay();
  });

  // Browser "Tilbage"-knap & iPhone/Android "Swipe tilbage"
  window.addEventListener("popstate", (e) => {
    // 1) Luk først eventuelle åbne bokse, fuldskærms-spil eller burger-menu
    if (closeTopmostOpenOverlay()) {
      return;
    }

    // 2) Hvis man står i Julemandens Kontrolcenter, gå pænt tilbage
    if (isAdminControlMode) {
      exitAdminControlCenter();
      return;
    }

    if (!currentUser) return;

    const targetPage = e.state?.nissePage;
    if (targetPage && targetPage !== currentMainPage) {
      playSound("slide");
      navigateToPage(targetPage, { skipHistory: true });
      return;
    }

    // Hvis vi ramte en "tom" overlay-guard på samme side (fordi boksen allerede blev lukket via ✕/klik-udenfor),
    // så hop straks ét trin videre tilbage til forrige side!
    if (targetPage === currentMainPage && currentMainPage !== "home") {
      history.back();
      return;
    }

    if (!targetPage && currentMainPage !== "home") {
      playSound("slide");
      navigateToPage("home", { skipHistory: true });
    }
  });
}

initSnowAndParticles();
attachEventListeners();
initJulehusWeatherEngine();
setupSnowmanStudioInteractions();
setupShopAndTradeInteractions();
setupBaubleInteractions();
initArcadeSystem({
  getDb: () => db,
  getFirestoreApi: () => firestoreApi,
  isFirebase: () => isFirebaseConnected,
  getCurrentUser: () => currentUser,
  getMyAvatarProfile: () => getMySnowman(),
  getPersonProfile: (name) => getPersonProfile(name),
  getXpLevelInfo: (xp) => getXpLevelInfo(xp),
  renderAvatarSvg: (sm, size, initials) => renderSnowmanSvg(sm, size, { initials }),
  getClassRoster: () => classRoster,
  getDisplayName: (name) => getDisplayName(name),
  getNickname: (name) => getNickname(name),
  triggerConfetti: () => triggerConfettiBurst(),
  navigateToPage: (p) => navigateToPage(p),
  onGameReward: async (gameId, score, isStrategoWin = false) => {
    const cleanScore = Math.max(0, Number(score) || 0);
    const activeRelic = currentUser ? getRelicBuffInfo(getMySnowman().relic) : null;
    const rBuff = activeRelic?.buff || {};

    // Performance-based Sne & live-matched XP rewards per game — NO upper cap + Floating Relic multipliers!
    const baseSne = isStrategoWin
      ? 45
      : cleanScore <= 0
      ? 0
      : gameId === "sleigh3d"
      ? Math.max(5, Math.floor(cleanScore * 0.55))
      : Math.max(5, Math.floor(cleanScore * 0.35));

    const baseXp = isStrategoWin
      ? 75
      : cleanScore <= 0
      ? 0
      : gameId === "sleigh3d"
      ? Math.max(10, Math.floor(cleanScore * 0.9))
      : Math.max(10, Math.floor(cleanScore * 0.6));

    const earned = Math.round(baseSne * (rBuff.sneMult || 1));
    const xpEarned = Math.round(baseXp * (rBuff.xpMult || 1));

    const dropChance = isStrategoWin
      ? 0.25
      : cleanScore >= 60
      ? 0.22
      : cleanScore >= 30
      ? 0.1
      : 0;

    const res = await awardSnowPointsAndDrop({
      pointsEarned: earned,
      xpEarned,
      guaranteeDrop: false,
      dropChance
    });

    if (currentUser) {
      const gameLabel = isStrategoWin
        ? "Nisse-Stratego"
        : gameId === "sleigh3d"
        ? "3D Slæde-Jagt"
        : "Jule-Surfers 3D";
      const dropTxt = res?.unlockedItem ? ` + tøj-drop: ${res.unlockedItem.name}` : "";
      const scoreTxt = isStrategoWin ? " (sejr!)" : ` (score: ${cleanScore})`;
      logServerActivity(
        "game",
        currentUser.name,
        `${getDisplayName(currentUser.name)} fik +${earned} Sne og +${xpEarned} XP i ${gameLabel}${scoreTxt}${dropTxt}`
      );
    }

    return res;
  }
});
initDatabase();
