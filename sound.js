// ============================================================================
// 🎧 NISSEPORTALENS PRO STUDIE-LYDMOTOR (22 UNIKKE STUDIE-LYDE + LIVE JULERADIO)
// ============================================================================

const SOUND_MUTE_KEY = "nisse_sound_muted_v2";
const MUSIC_STATION_KEY = "nisse_music_station_v2";
const MUSIC_VOLUME_KEY = "nisse_music_volume_v2";

let isMuted = localStorage.getItem(SOUND_MUTE_KEY) === "true";

// ============================================================================
// 1. 22 DISTINCT STUDIO-RECORDED SFX SAMPLES (Zero repetition!)
// ============================================================================
const STUDIO_SFX = {
  // UI & Navigation
  pop:        { url: "https://assets.mixkit.co/active_storage/sfx/2573/2573-preview.mp3", vol: 0.24, maxMs: 320, varyPitch: true },  // Crisp modern interface select
  bubble:     { url: "https://assets.mixkit.co/active_storage/sfx/2357/2357-preview.mp3", vol: 0.32, maxMs: 420, varyPitch: true },  // Playful bubble pop (chimney, baubles)
  slide:      { url: "https://assets.mixkit.co/active_storage/sfx/1474/1474-preview.mp3", vol: 0.18, maxMs: 380, varyPitch: true },  // Airy silk transition whoosh

  // Snowman Wardrobe & Daily Quiz
  equip:      { url: "https://assets.mixkit.co/active_storage/sfx/2820/2820-preview.mp3", vol: 0.38, maxMs: 900, varyPitch: true },  // Warm magic marimba outfit equip
  unlock:     { url: "https://assets.mixkit.co/active_storage/sfx/2068/2068-preview.mp3", vol: 0.46, maxMs: 1800 },                  // Achievement / item unlocked
  quiz_ok:    { url: "https://assets.mixkit.co/active_storage/sfx/2870/2870-preview.mp3", vol: 0.40, maxMs: 950 },                   // Crisp quiz correct answer tone
  quiz_wrong: { url: "https://assets.mixkit.co/active_storage/sfx/946/946-preview.mp3",   vol: 0.34, maxMs: 850 },                   // Soft quiz wrong answer cue

  // Julekalender House Interactive Props
  door:       { url: "https://assets.mixkit.co/active_storage/sfx/195/195-preview.mp3",   vol: 0.36, maxMs: 900 },                   // Real wooden door creak opening
  bell:       { url: "https://assets.mixkit.co/active_storage/sfx/109/109-preview.mp3",   vol: 0.44, maxMs: 1700 },                  // Authentic "Ding-Dong!" house doorbell
  sleigh:     { url: "https://assets.mixkit.co/active_storage/sfx/939/939-preview.mp3",   vol: 0.46, maxMs: 2100 },                  // Christmas magic sleigh bells
  weather:    { url: "https://assets.mixkit.co/active_storage/sfx/1461/1461-preview.mp3", vol: 0.34, maxMs: 1100 },                  // Nordic winter wind gust
  lights:     { url: "https://assets.mixkit.co/active_storage/sfx/2344/2344-preview.mp3", vol: 0.38, maxMs: 1300 },                  // Sparkling fairy-light magic ring

  // Nissevenner Reveal & Detective Board
  reveal:     { url: "https://assets.mixkit.co/active_storage/sfx/2988/2988-preview.mp3", vol: 0.48, maxMs: 2600 },                  // Grand orchestral Christmas reveal
  suspect:    { url: "https://assets.mixkit.co/active_storage/sfx/871/871-preview.mp3",   vol: 0.42, maxMs: 1600 },                  // Fairy magic sparkle
  freeze:     { url: "https://assets.mixkit.co/active_storage/sfx/2350/2350-preview.mp3", vol: 0.36, maxMs: 1300 },                  // Frosty magic swirl

  // 3D Minigames & Nisse-Stratego
  coin:       { url: "https://assets.mixkit.co/active_storage/sfx/1999/1999-preview.mp3", vol: 0.36, maxMs: 750, varyPitch: true },  // Gold coin clink
  hit:        { url: "https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3", vol: 0.38, maxMs: 850, varyPitch: true },  // Melodic gift pickup
  jump:       { url: "https://assets.mixkit.co/active_storage/sfx/2605/2605-preview.mp3", vol: 0.28, maxMs: 420, varyPitch: true },  // Snappy air jump whoosh
  miss:       { url: "https://assets.mixkit.co/active_storage/sfx/2182/2182-preview.mp3", vol: 0.30, maxMs: 450 },                   // Acoustic wood tap
  crash:      { url: "https://assets.mixkit.co/active_storage/sfx/788/788-preview.mp3",   vol: 0.46, maxMs: 1150 },                  // Big cinematic snow impact
  battle:     { url: "https://assets.mixkit.co/active_storage/sfx/2160/2160-preview.mp3", vol: 0.44, maxMs: 1050 },                  // Metallic sword strike
  win:        { url: "https://assets.mixkit.co/active_storage/sfx/2039/2039-preview.mp3", vol: 0.48, maxMs: 2200 }                   // Triumphant victory fanfare
};

// Polyphonic Audio Pool (3 voices per sound so rapid events never cut each other off!)
const sfxPools = {};
let sfxPreloaded = false;

function initSfxPoolFor(type) {
  const def = STUDIO_SFX[type];
  if (!def) return null;
  if (!sfxPools[type]) {
    const voices = [];
    for (let i = 0; i < 3; i++) {
      const a = new Audio(def.url);
      a.preload = "auto";
      a.volume = def.vol;
      voices.push(a);
    }
    sfxPools[type] = { voices, cursor: 0 };
  }
  return sfxPools[type];
}

function warmPreloadStudioSfx() {
  if (sfxPreloaded) return;
  sfxPreloaded = true;
  Object.keys(STUDIO_SFX).forEach((key) => {
    const pool = initSfxPoolFor(key);
    if (pool && pool.voices[0]) {
      try {
        pool.voices[0].load();
      } catch (_) {}
    }
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", warmPreloadStudioSfx, { once: true, passive: true });
  window.addEventListener("keydown", warmPreloadStudioSfx, { once: true, passive: true });
}

// ============================================================================
// 2. FESTLIG JULEMUSIK-PLAYLISTE (Ægte Glade Julehits + Live Radio!)
// ============================================================================
export const MUSIC_STATIONS = [
  {
    id: "mixkit_dance_xmas",
    name: "🎄 Let's All Dance This Christmas",
    subtitle: "Glad & festlig jule-pop • Spiller videre automatisk",
    type: "playlist",
    url: "https://assets.mixkit.co/music/911/911.mp3"
  },
  {
    id: "mixkit_gifts",
    name: "🎁 Christmas Gifts (Glad Jul)",
    subtitle: "Klassisk munter julestemning med bjælder",
    type: "playlist",
    url: "https://assets.mixkit.co/music/862/862.mp3"
  },
  {
    id: "mixkit_tinsel",
    name: "✨ Tinsel & Mistletoe",
    subtitle: "Hygge-julemusik med klaver & klokkespil",
    type: "playlist",
    url: "https://assets.mixkit.co/music/93/93.mp3"
  },
  {
    id: "mixkit_stars",
    name: "⭐ Christmas Stars",
    subtitle: "Varm og magisk julemelodi",
    type: "playlist",
    url: "https://assets.mixkit.co/music/866/866.mp3"
  },
  {
    id: "mixkit_see_you",
    name: "🎅 See You Next Christmas",
    subtitle: "Akustisk & opløftende julehit",
    type: "playlist",
    url: "https://assets.mixkit.co/music/916/916.mp3"
  },
  {
    id: "somafm_soul",
    name: "🎷 Jolly Ol' Soul (Live Jule-Soul)",
    subtitle: "Klassisk varm Motown & Jule-Soul • 24/7 Live",
    type: "stream",
    url: "https://ice1.somafm.com/jollysoul-128-mp3"
  },
  {
    id: "somafm_rocks",
    name: "🎸 Christmas Rocks (Live Jule-Rock/Pop)",
    subtitle: "Festlige julehits • 24/7 Live",
    type: "stream",
    url: "https://ice1.somafm.com/xmasrocks-128-mp3"
  }
];

let musicAudioEl = null;
let isMusicPlaying = false;
let currentStationId = localStorage.getItem(MUSIC_STATION_KEY) || "mixkit_dance_xmas";
if (!MUSIC_STATIONS.some((s) => s.id === currentStationId)) {
  currentStationId = MUSIC_STATIONS[0].id;
}
let musicVolume = Number(localStorage.getItem(MUSIC_VOLUME_KEY) ?? "0.42");
if (Number.isNaN(musicVolume) || musicVolume < 0 || musicVolume > 1) musicVolume = 0.42;

let musicStateListeners = [];

function notifyMusicListeners(statusOverride = null) {
  const station = getCurrentMusicStation();
  const payload = {
    playing: isMusicPlaying,
    station,
    volume: musicVolume,
    statusText:
      statusOverride ||
      (isMusicPlaying ? `🎶 Spiller: ${station.name}` : "🔇 Julemusik er sat på pause")
  };
  musicStateListeners.forEach((fn) => {
    try {
      fn(payload);
    } catch (_) {}
  });
}

export function onMusicStateChange(listener) {
  musicStateListeners.push(listener);
  notifyMusicListeners();
}

export function getCurrentMusicStation() {
  return MUSIC_STATIONS.find((s) => s.id === currentStationId) || MUSIC_STATIONS[0];
}

export function isChristmasMusicPlaying() {
  return isMusicPlaying;
}

export function getChristmasMusicVolume() {
  return musicVolume;
}

export function setChristmasMusicVolume(vol) {
  musicVolume = Math.max(0, Math.min(1, Number(vol)));
  localStorage.setItem(MUSIC_VOLUME_KEY, String(musicVolume));
  if (musicAudioEl) {
    musicAudioEl.volume = musicVolume;
  }
  notifyMusicListeners();
}

export function stopChristmasMusic() {
  isMusicPlaying = false;
  if (musicAudioEl) {
    try {
      musicAudioEl.pause();
      musicAudioEl.removeAttribute("src");
      musicAudioEl.load();
    } catch (_) {}
  }
  notifyMusicListeners();
}

export function setChristmasMusicStation(stationId) {
  const found = MUSIC_STATIONS.find((s) => s.id === stationId);
  if (!found) return;
  currentStationId = found.id;
  localStorage.setItem(MUSIC_STATION_KEY, currentStationId);
  if (isMusicPlaying) {
    startChristmasMusic();
  } else {
    notifyMusicListeners(`Valgt: ${found.name} (Klik afspil)`);
  }
}

export function nextChristmasTrack() {
  const idx = MUSIC_STATIONS.findIndex((s) => s.id === currentStationId);
  const next = MUSIC_STATIONS[(idx + 1) % MUSIC_STATIONS.length];
  currentStationId = next.id;
  localStorage.setItem(MUSIC_STATION_KEY, currentStationId);
  startChristmasMusic();
  return next;
}

export function startChristmasMusic() {
  const station = getCurrentMusicStation();
  isMusicPlaying = true;

  if (!musicAudioEl) {
    musicAudioEl = new Audio();
    musicAudioEl.preload = "auto";
  }

  musicAudioEl.loop = false;
  musicAudioEl.volume = musicVolume;
  musicAudioEl.src = station.url;

  notifyMusicListeners(`⏳ Starter ${station.name}...`);

  musicAudioEl.onplaying = () => {
    if (isMusicPlaying) notifyMusicListeners(`🎶 Spiller: ${station.name}`);
  };

  // Auto-advance seamlessly to the next Christmas song when a playlist track finishes!
  musicAudioEl.onended = () => {
    if (!isMusicPlaying) return;
    const playlistTracks = MUSIC_STATIONS.filter((s) => s.type === "playlist");
    const curIdx = playlistTracks.findIndex((s) => s.id === currentStationId);
    const nextTrack = playlistTracks[(curIdx + 1) % playlistTracks.length];
    currentStationId = nextTrack.id;
    localStorage.setItem(MUSIC_STATION_KEY, currentStationId);
    startChristmasMusic();
  };

  musicAudioEl.onerror = () => {
    if (!isMusicPlaying) return;
    const fallback = MUSIC_STATIONS[0];
    if (fallback && musicAudioEl.src !== fallback.url) {
      currentStationId = fallback.id;
      musicAudioEl.src = fallback.url;
      musicAudioEl.play().catch(() => {});
      notifyMusicListeners(`🎄 Skiftede til: ${fallback.name}`);
    } else {
      notifyMusicListeners("⚠️ Kunne ikke indlæse musikken lige nu");
    }
  };

  const p = musicAudioEl.play();
  if (p && typeof p.catch === "function") {
    p.catch(() => {
      notifyMusicListeners("▶ Klik igen på Julemusik for at starte lyden");
    });
  }
}

export function toggleChristmasMusic() {
  if (isMusicPlaying) {
    stopChristmasMusic();
    return false;
  } else {
    startChristmasMusic();
    return true;
  }
}

// ============================================================================
// 3. PUBLIC SFX API (Zero-Latency Studio MP3 Playback + Subtle Pitch Variance)
// ============================================================================
let fallbackCtx = null;

function playSubtleOfflineFallback(type) {
  try {
    if (!fallbackCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) fallbackCtx = new AC();
    }
    if (!fallbackCtx) return;
    if (fallbackCtx.state === "suspended") fallbackCtx.resume().catch(() => {});

    const now = fallbackCtx.currentTime;
    const osc = fallbackCtx.createOscillator();
    const g = fallbackCtx.createGain();
    osc.type = "sine";
    const freqMap = { pop: 620, bubble: 720, slide: 440, coin: 980, hit: 920, reveal: 740, win: 880, miss: 260, crash: 120, battle: 340, bell: 660, sleigh: 1040, freeze: 1180, suspect: 780, jump: 420, door: 220, equip: 700, unlock: 900, quiz_ok: 840, quiz_wrong: 240, weather: 380, lights: 1020 };
    osc.frequency.setValueAtTime(freqMap[type] || 580, now);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.12);
    osc.connect(g);
    g.connect(fallbackCtx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch (_) {}
}

export function isSoundMuted() {
  return isMuted;
}

export function toggleSoundMute() {
  isMuted = !isMuted;
  localStorage.setItem(SOUND_MUTE_KEY, String(isMuted));
  if (!isMuted) {
    playSound("pop");
  }
  return isMuted;
}

export function playSound(type) {
  if (isMuted) return;
  const def = STUDIO_SFX[type] || STUDIO_SFX.pop;

  const pool = initSfxPoolFor(STUDIO_SFX[type] ? type : "pop");
  if (!pool) return;

  const voice = pool.voices[pool.cursor];
  pool.cursor = (pool.cursor + 1) % pool.voices.length;

  try {
    if (voice._stopTimer) {
      clearTimeout(voice._stopTimer);
      voice._stopTimer = null;
    }
    voice.pause();
    voice.currentTime = 0;
    voice.volume = def.vol;
    // Natural AAA game micro-pitch variation so rapid clicks/coins never sound robotic
    voice.playbackRate = def.varyPitch ? 0.96 + Math.random() * 0.09 : 1.0;

    const p = voice.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => playSubtleOfflineFallback(type));
    }

    if (def.maxMs) {
      voice._stopTimer = setTimeout(() => {
        try {
          if (!voice.paused) {
            voice.pause();
            voice.currentTime = 0;
          }
        } catch (_) {}
      }, def.maxMs);
    }
  } catch (_) {
    playSubtleOfflineFallback(type);
  }
}
