// ============================================================================
// 🎧 NISSEPORTALENS PRO STUDIE-LYDMOTOR (22 UNIKKE STUDIE-LYDE + LIVE JULERADIO)
// ============================================================================

const SOUND_MUTE_KEY = "nisse_sound_muted_v2";
const MUSIC_STATION_KEY = "nisse_music_station_v2";
const MUSIC_VOLUME_KEY = "nisse_music_volume_v2";

let isMuted = localStorage.getItem(SOUND_MUTE_KEY) === "true";

// ============================================================================
// 1. DISTINCT, CRISP & SUBTLE STUDIO SFX SAMPLES (Zero weird or repetitive sounds!)
// ============================================================================
const STUDIO_SFX = {
  // Subtle modern UI interactions (short, quiet & tactile)
  pop:        { url: "https://assets.mixkit.co/active_storage/sfx/2580/2580-preview.mp3", vol: 0.18, maxMs: 220, varyPitch: true },  // Clean light button tap
  slide:      { url: "https://assets.mixkit.co/active_storage/sfx/2574/2574-preview.mp3", vol: 0.14, maxMs: 240 },                   // Quiet modern tab switch
  bubble:     { url: "https://assets.mixkit.co/active_storage/sfx/2357/2357-preview.mp3", vol: 0.24, maxMs: 360, varyPitch: true },  // Playful soft pop

  // Wardrobe, Quiz & Rewards
  equip:      { url: "https://assets.mixkit.co/active_storage/sfx/2820/2820-preview.mp3", vol: 0.34, maxMs: 750, varyPitch: true },  // Warm marimba equip
  unlock:     { url: "https://assets.mixkit.co/active_storage/sfx/2068/2068-preview.mp3", vol: 0.42, maxMs: 1500 },                  // Reward / figure unlocked
  quiz_ok:    { url: "https://assets.mixkit.co/active_storage/sfx/2870/2870-preview.mp3", vol: 0.36, maxMs: 850 },                   // Crisp quiz correct chime
  quiz_wrong: { url: "https://assets.mixkit.co/active_storage/sfx/946/946-preview.mp3",   vol: 0.28, maxMs: 650 },                   // Gentle quiz wrong cue

  // Julekalender & Weather
  door:       { url: "https://assets.mixkit.co/active_storage/sfx/960/960-preview.mp3",   vol: 0.36, maxMs: 950 },                   // Warm magical calendar door reveal
  weather:    { url: "https://assets.mixkit.co/active_storage/sfx/1461/1461-preview.mp3", vol: 0.22, maxMs: 850 },                   // Gentle winter breeze

  // Nissevenner Reveal & Detective Board
  reveal:     { url: "https://assets.mixkit.co/active_storage/sfx/2988/2988-preview.mp3", vol: 0.44, maxMs: 2200 },                  // Grand Christmas reveal tones
  suspect:    { url: "https://assets.mixkit.co/active_storage/sfx/933/933-preview.mp3",   vol: 0.32, maxMs: 900 },                   // Crisp bell mark for Suspect
  freeze:     { url: "https://assets.mixkit.co/active_storage/sfx/2350/2350-preview.mp3", vol: 0.28, maxMs: 700 },                   // Frosty crystal exclude

  // 3D Minigames & Nisse-Stratego
  coin:       { url: "https://assets.mixkit.co/active_storage/sfx/1999/1999-preview.mp3", vol: 0.32, maxMs: 650, varyPitch: true },  // Crisp gold coin
  hit:        { url: "https://assets.mixkit.co/active_storage/sfx/2069/2069-preview.mp3", vol: 0.34, maxMs: 700, varyPitch: true },  // Gift pickup
  jump:       { url: "https://assets.mixkit.co/active_storage/sfx/2605/2605-preview.mp3", vol: 0.24, maxMs: 360, varyPitch: true },  // Snappy air jump
  miss:       { url: "https://assets.mixkit.co/active_storage/sfx/2576/2576-preview.mp3", vol: 0.24, maxMs: 320 },                   // Soft muted cancel/miss
  crash:      { url: "https://assets.mixkit.co/active_storage/sfx/788/788-preview.mp3",   vol: 0.42, maxMs: 950 },                   // Cinematic snow impact
  battle:     { url: "https://assets.mixkit.co/active_storage/sfx/2160/2160-preview.mp3", vol: 0.38, maxMs: 900 },                   // Steel sword clash
  win:        { url: "https://assets.mixkit.co/active_storage/sfx/2039/2039-preview.mp3", vol: 0.44, maxMs: 1900 }                   // Joyful victory fanfare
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

export function playSwumSound() {
  if (isMuted) return;
  try {
    const ctx = getShowAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1) Airy downward gravity swoosh ("SWUUUM!")
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = createNoiseBuffer(ctx, 0.46);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1750, now);
    bp.frequency.exponentialRampToValueAtTime(190, now + 0.42);
    bp.Q.setValueAtTime(2.1, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.26, now + 0.09);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.44);
    noiseSrc.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.46);

    // 2) Deep resonant bass pitch drop (gives real physical weight to the falling coin!)
    playSynthTone(ctx, 275, now + 0.02, 0.38, {
      type: "sine",
      endFreq: 56,
      vol: 0.24,
      attack: 0.04
    });

    // 3) Subtle airy harmonic glide
    playSynthTone(ctx, 880, now, 0.28, {
      type: "triangle",
      endFreq: 280,
      vol: 0.055,
      attack: 0.03
    });
  } catch (_) {}
}

export function playKachingSound() {
  if (isMuted) return;
  try {
    const ctx = getShowAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 0) Subtle heavy impact thud when the coin hits the phone screen!
    playSynthTone(ctx, 135, now, 0.14, { type: "sine", endFreq: 42, vol: 0.22, attack: 0.004 });

    // 1) "KA-" — Crisp mechanical cash-register latch + metallic coin clink
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = createNoiseBuffer(ctx, 0.08);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(3400, now);
    bp.Q.setValueAtTime(2.6, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.24, now + 0.006);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.068);
    noiseSrc.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.075);

    playSynthTone(ctx, 1174.66, now, 0.065, { type: "triangle", vol: 0.16, attack: 0.004 });
    playSynthTone(ctx, 1567.98, now + 0.042, 0.075, { type: "triangle", vol: 0.17, attack: 0.004 });

    // 2) "-CHING!!" — Bright sparkling golden register bell chord (C7 + E7 + G7 + C8 shimmer)
    const chingAt = now + 0.088;
    const harmonics = [
      { f: 2093.0, vol: 0.19, dur: 0.62, type: "sine" },
      { f: 2637.02, vol: 0.15, dur: 0.56, type: "sine" },
      { f: 3135.96, vol: 0.13, dur: 0.52, type: "triangle" },
      { f: 4186.01, vol: 0.09, dur: 0.48, type: "sine" },
      { f: 5274.04, vol: 0.045, dur: 0.34, type: "sine" }
    ];
    harmonics.forEach((h, i) => {
      playSynthTone(ctx, h.f, chingAt + i * 0.007, h.dur, {
        type: h.type,
        vol: h.vol,
        attack: 0.004
      });
    });
  } catch (_) {}
}

export function playSound(type) {
  if (isMuted) return;
  if (type === "swum") {
    playSwumSound();
    return;
  }
  if (type === "kaching") {
    playKachingSound();
    return;
  }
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

// ============================================================================
// 4. 🎬 SPOTIFY WRAPPED AFSLØRINGS-SHOW LYD- & MUSIKMOTOR (PRO WEB AUDIO + DUCKING)
// ============================================================================
let showAudioCtx = null;
let showDuckTimer = null;
let activeDrumrollNodes = [];
let showSynthFallbackTimer = null;
let showSynthPlaying = false;

function getShowAudioCtx() {
  if (typeof window === "undefined") return null;
  if (!showAudioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) showAudioCtx = new AC();
  }
  if (showAudioCtx && showAudioCtx.state === "suspended") {
    showAudioCtx.resume().catch(() => {});
  }
  return showAudioCtx;
}

function createNoiseBuffer(ctx, durationSec = 1.0) {
  const sampleRate = ctx.sampleRate;
  const len = Math.max(1, Math.floor(sampleRate * durationSec));
  const buf = ctx.createBuffer(1, len, sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function playSynthTone(ctx, freq, startTime, duration, opts = {}) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type || "triangle";
  osc.frequency.setValueAtTime(freq, startTime);
  if (opts.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), startTime + duration);
  }

  const peak = opts.vol ?? 0.16;
  const attack = Math.min(opts.attack ?? 0.015, duration * 0.4);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  let dest = ctx.destination;
  if (opts.filterFreq) {
    const flt = ctx.createBiquadFilter();
    flt.type = opts.filterType || "lowpass";
    flt.frequency.setValueAtTime(opts.filterFreq, startTime);
    osc.connect(flt);
    flt.connect(gain);
  } else {
    osc.connect(gain);
  }
  gain.connect(dest);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.03);
  return osc;
}

export function duckChristmasMusic(ducked, restoreAfterMs = 0) {
  if (showDuckTimer) {
    clearTimeout(showDuckTimer);
    showDuckTimer = null;
  }
  if (!musicAudioEl || !isMusicPlaying) return;
  const targetVol = ducked ? Math.max(0.05, musicVolume * 0.18) : musicVolume;
  const startVol = musicAudioEl.volume;
  const steps = 10;
  let step = 0;
  const iv = setInterval(() => {
    step++;
    if (!musicAudioEl) {
      clearInterval(iv);
      return;
    }
    const t = step / steps;
    musicAudioEl.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
    if (step >= steps) clearInterval(iv);
  }, 25);

  if (ducked && restoreAfterMs > 0) {
    showDuckTimer = setTimeout(() => duckChristmasMusic(false), restoreAfterMs);
  }
}

export function stopRevealDrumroll() {
  activeDrumrollNodes.forEach((n) => {
    try {
      n.stop();
    } catch (_) {}
  });
  activeDrumrollNodes = [];
}

export function playRevealDrumroll(durationMs = 2200) {
  if (isMuted) return;
  stopRevealDrumroll();
  duckChristmasMusic(true, durationMs + 1900);

  const ctx = getShowAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;
  const totalSec = Math.max(0.9, durationMs / 1000);
  const noiseBuf = createNoiseBuffer(ctx, 0.14);

  // Accelerating crisp snare hits with dynamic crescendo
  let t = 0;
  let stepIdx = 0;
  while (t < totalSec - 0.06) {
    const progress = t / totalSec; // 0 -> 1
    const interval = Math.max(0.036, 0.115 - progress * 0.078);
    const hitTime = now + t;
    const hitVol = 0.06 + Math.pow(progress, 1.55) * 0.24;

    // Snare wire noise burst
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.setValueAtTime(1600 + progress * 900, hitTime);
    hp.Q.setValueAtTime(1.4, hitTime);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, hitTime);
    g.gain.linearRampToValueAtTime(hitVol, hitTime + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, hitTime + 0.075);
    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start(hitTime);
    src.stop(hitTime + 0.085);
    activeDrumrollNodes.push(src);

    // Subtle drum shell body every alternating hit
    if (stepIdx % 2 === 0) {
      const bodyOsc = playSynthTone(ctx, 165 + progress * 35, hitTime, 0.065, {
        type: "sine",
        endFreq: 95,
        vol: hitVol * 0.55,
        attack: 0.004
      });
      activeDrumrollNodes.push(bodyOsc);
    }

    t += interval;
    stepIdx++;
  }

  // Rising cinematic tension shimmer underneath the snare roll
  const riser = playSynthTone(ctx, 220, now, totalSec, {
    type: "sawtooth",
    endFreq: 660,
    vol: 0.045,
    attack: totalSec * 0.75,
    filterFreq: 950
  });
  activeDrumrollNodes.push(riser);
}

export function playShowSfx(kind) {
  if (isMuted) return;
  const ctx = getShowAudioCtx();
  if (!ctx) {
    playSound("reveal");
    return;
  }
  const now = ctx.currentTime + 0.01;

  if (kind === "whoosh") {
    // Sleek Spotify-Wrapped card transition swoosh + soft sub pulse
    const nBuf = createNoiseBuffer(ctx, 0.36);
    const src = ctx.createBufferSource();
    src.buffer = nBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(320, now);
    flt.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
    flt.frequency.exponentialRampToValueAtTime(480, now + 0.34);
    flt.Q.setValueAtTime(1.8, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    src.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.36);
    playSynthTone(ctx, 150, now, 0.24, { type: "sine", endFreq: 58, vol: 0.16, attack: 0.01 });
    return;
  }

  if (kind === "pop_card") {
    const pitches = [523.25, 659.25, 783.99, 880, 1046.5];
    const base = pitches[Math.floor(Math.random() * pitches.length)];
    playSynthTone(ctx, base, now, 0.19, { type: "triangle", endFreq: base * 1.04, vol: 0.13, attack: 0.006 });
    playSynthTone(ctx, base * 2, now + 0.01, 0.12, { type: "sine", vol: 0.05, attack: 0.004 });
    return;
  }

  if (kind === "spotlight") {
    // Shimmering festive celesta/harp sweep
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      playSynthTone(ctx, f, now + idx * 0.055, 0.55, { type: "sine", vol: 0.11, attack: 0.008 });
      playSynthTone(ctx, f * 0.5, now + idx * 0.055, 0.45, { type: "triangle", vol: 0.05, attack: 0.01 });
    });
    playSynthTone(ctx, 130.81, now, 0.65, { type: "sine", endFreq: 98, vol: 0.14, attack: 0.02 });
    return;
  }

  if (kind === "intro_gala") {
    duckChristmasMusic(true, 1500);
    playSound("reveal");
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5];
    chord.forEach((f, i) => {
      playSynthTone(ctx, f, now + i * 0.065, 1.35, { type: i < 2 ? "triangle" : "sine", vol: 0.11, attack: 0.02 });
    });
    playSynthTone(ctx, 130.81, now, 0.9, { type: "sine", endFreq: 65.4, vol: 0.2, attack: 0.015 });
    return;
  }

  if (kind === "suspense_hit") {
    duckChristmasMusic(true, 1600);
    // Dramatic bass boom + eerie sparkling fifth
    playSynthTone(ctx, 110, now, 1.15, { type: "sine", endFreq: 42, vol: 0.28, attack: 0.008 });
    playSynthTone(ctx, 220, now + 0.02, 0.9, { type: "sawtooth", vol: 0.05, filterFreq: 420, attack: 0.04 });
    playSynthTone(ctx, 659.25, now + 0.08, 0.85, { type: "sine", vol: 0.09, attack: 0.02 });
    playSynthTone(ctx, 987.77, now + 0.16, 0.95, { type: "sine", vol: 0.07, attack: 0.02 });
    return;
  }

  if (kind === "reveal_correct") {
    // MASSIVE celebratory victory fanfare + studio win sample + sparkling chimes!
    stopRevealDrumroll();
    duckChristmasMusic(true, 2600);
    playSound("win");
    // Triumphant brass-like fanfare melody (C5 -> E5 -> G5 -> C6!)
    const fanfare = [
      { f: 523.25, t: 0.0, d: 0.2 },
      { f: 659.25, t: 0.12, d: 0.2 },
      { f: 783.99, t: 0.24, d: 0.22 },
      { f: 1046.5, t: 0.38, d: 1.2 }
    ];
    fanfare.forEach((n) => {
      playSynthTone(ctx, n.f, now + n.t, n.d, { type: "sawtooth", vol: 0.12, filterFreq: 2400, attack: 0.015 });
      playSynthTone(ctx, n.f * 0.5, now + n.t, n.d, { type: "triangle", vol: 0.14, attack: 0.015 });
    });
    // Full joyful C-major9 shimmer chord + sub boom
    playSynthTone(ctx, 130.81, now, 0.7, { type: "sine", endFreq: 65.4, vol: 0.22 });
    [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5, 1567.98].forEach((f, i) => {
      playSynthTone(ctx, f, now + 0.38 + i * 0.045, 0.95, { type: "sine", vol: 0.08, attack: 0.01 });
    });
    return;
  }

  if (kind === "reveal_wrong") {
    // Funny playful "PLOT TWIST!" brass wah-wah + cheerful comedic jingle bounce!
    stopRevealDrumroll();
    duckChristmasMusic(true, 2300);
    const wahNotes = [
      { f: 466.16, end: 440.0, t: 0.0, d: 0.26 },
      { f: 440.0, end: 415.3, t: 0.28, d: 0.26 },
      { f: 415.3, end: 392.0, t: 0.56, d: 0.26 },
      { f: 392.0, end: 329.63, t: 0.84, d: 0.72 }
    ];
    wahNotes.forEach((n) => {
      playSynthTone(ctx, n.f, now + n.t, n.d, {
        type: "sawtooth",
        endFreq: n.end,
        vol: 0.13,
        filterFreq: 1350,
        attack: 0.02
      });
      playSynthTone(ctx, n.f * 0.5, now + n.t, n.d, {
        type: "triangle",
        endFreq: n.end * 0.5,
        vol: 0.1,
        attack: 0.02
      });
    });
    // Playful sparkle bounce at the end so it feels fun & festive!
    playSynthTone(ctx, 783.99, now + 1.48, 0.22, { type: "triangle", vol: 0.09, attack: 0.008 });
    playSynthTone(ctx, 1046.5, now + 1.62, 0.34, { type: "sine", vol: 0.1, attack: 0.008 });
    return;
  }

  if (kind === "easter_egg") {
    // Magical shimmering Zelda/Wrapped secret discovery chime!
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((f, i) => {
      playSynthTone(ctx, f, now + i * 0.065, 0.45, { type: "triangle", vol: 0.12, attack: 0.008 });
      playSynthTone(ctx, f * 2, now + i * 0.065 + 0.015, 0.32, { type: "sine", vol: 0.055, attack: 0.006 });
    });
    return;
  }

  if (kind === "finale") {
    stopRevealDrumroll();
    duckChristmasMusic(true, 2800);
    playSound("win");
    const prog = [
      [261.63, 329.63, 392.0, 523.25],
      [349.23, 440.0, 523.25, 698.46],
      [392.0, 493.88, 587.33, 783.99],
      [523.25, 659.25, 783.99, 1046.5, 1318.5]
    ];
    prog.forEach((ch, step) => {
      const t0 = now + step * 0.34;
      ch.forEach((f) => {
        playSynthTone(ctx, f, t0, step === 3 ? 1.5 : 0.42, { type: "triangle", vol: 0.095, attack: 0.015 });
        playSynthTone(ctx, f * 2, t0 + 0.03, step === 3 ? 1.3 : 0.32, { type: "sine", vol: 0.045, attack: 0.01 });
      });
    });
  }
}

export function startRevealShowMusic() {
  // Start upbeat festive Christmas playlist automatically for the show!
  if (!isMusicPlaying) {
    currentStationId = "mixkit_dance_xmas";
    startChristmasMusic();
  }
  duckChristmasMusic(false);
  // Ensure we stop any leftover fallback synth
  stopShowSynthFallback();
}

export function stopShowSynthFallback() {
  showSynthPlaying = false;
  if (showSynthFallbackTimer) {
    clearInterval(showSynthFallbackTimer);
    showSynthFallbackTimer = null;
  }
}

export function stopRevealShowAudio() {
  stopRevealDrumroll();
  stopShowSynthFallback();
  duckChristmasMusic(false);
}
