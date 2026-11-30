// ============================================================================
// 🎵 NISSEPORTALENS MODERNE LYDMOTOR & LIVE JULEMUSIK (Studio Reverb + Radio)
// ============================================================================

const SOUND_MUTE_KEY = "nisse_sound_muted_v2";
const MUSIC_STATION_KEY = "nisse_music_station_v2";
const MUSIC_VOLUME_KEY = "nisse_music_volume_v2";

let audioCtx = null;
let masterComp = null;
let sfxDryGain = null;
let sfxWetGain = null;
let reverbNode = null;
let noiseBuffer = null;

let isMuted = localStorage.getItem(SOUND_MUTE_KEY) === "true";

// ============================================================================
// 1. LIVE CHRISTMAS MUSIC PLAYER + BUILT-IN LUSH LO-FI PIANO FALLBACK
// ============================================================================
export const MUSIC_STATIONS = [
  {
    id: "somafm_lounge",
    name: "🎄 Christmas Lounge (Live Radio)",
    subtitle: "Moderne hyggelig jule-lounge • Reklamefri",
    type: "stream",
    url: "https://ice1.somafm.com/christmas-128-mp3"
  },
  {
    id: "somafm_soul",
    name: "🎷 Jolly Ol' Soul (Live Jule-Soul)",
    subtitle: "Klassisk varm jule-soul & Motown • Reklamefri",
    type: "stream",
    url: "https://ice1.somafm.com/jollysoul-128-mp3"
  },
  {
    id: "somafm_rocks",
    name: "🎸 Christmas Rocks (Jule-Pop & Indie)",
    subtitle: "Friske & festlige julehits • Reklamefri",
    type: "stream",
    url: "https://ice1.somafm.com/xmasrocks-128-mp3"
  },
  {
    id: "orchestra_loop",
    name: "✨ Magisk Jule-Orkester (Studie-loop)",
    subtitle: "Varm filmisk julemusik i baggrunden",
    type: "loop",
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Wish%20Background.mp3"
  },
  {
    id: "lofi_piano",
    name: "🎹 Hyggelig Lo-Fi Jule-Klaver (Virker altid)",
    subtitle: "Blødt varmt el-klaver, celesta & kanebjælder",
    type: "synth"
  }
];

let musicAudioEl = null;
let isMusicPlaying = false;
let currentStationId = localStorage.getItem(MUSIC_STATION_KEY) || "somafm_lounge";
let musicVolume = Number(localStorage.getItem(MUSIC_VOLUME_KEY) ?? "0.38");
if (Number.isNaN(musicVolume) || musicVolume < 0 || musicVolume > 1) musicVolume = 0.38;

let lofiTimer = null;
let lofiStep = 0;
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

function stopLofiSynthMusic() {
  if (lofiTimer) {
    clearInterval(lofiTimer);
    lofiTimer = null;
  }
}

function stopHtmlAudioMusic() {
  if (musicAudioEl) {
    try {
      musicAudioEl.pause();
      musicAudioEl.removeAttribute("src");
      musicAudioEl.load();
    } catch (_) {}
  }
}

export function stopChristmasMusic() {
  isMusicPlaying = false;
  stopHtmlAudioMusic();
  stopLofiSynthMusic();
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

export function startChristmasMusic() {
  const station = getCurrentMusicStation();
  stopHtmlAudioMusic();
  stopLofiSynthMusic();
  isMusicPlaying = true;

  if (station.type === "synth") {
    startLofiChristmasPiano();
    notifyMusicListeners(`🎹 Spiller: ${station.name}`);
    return;
  }

  if (!musicAudioEl) {
    musicAudioEl = new Audio();
    musicAudioEl.preload = "none";
  }

  musicAudioEl.loop = station.type === "loop";
  musicAudioEl.volume = musicVolume;
  musicAudioEl.src = station.url;

  notifyMusicListeners(`⏳ Forbinder til ${station.name}...`);

  const handleFallback = () => {
    if (!isMusicPlaying) return;
    stopHtmlAudioMusic();
    startLofiChristmasPiano();
    notifyMusicListeners("🎹 Skiftede automatisk til Hyggelig Lo-Fi Jule-Klaver");
  };

  musicAudioEl.onerror = handleFallback;
  musicAudioEl.onplaying = () => {
    if (isMusicPlaying) notifyMusicListeners(`🎶 Spiller live: ${station.name}`);
  };

  const playPromise = musicAudioEl.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {
      handleFallback();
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
// 2. AUDIO ENGINE CORE (Stereo Convolution Hall Reverb + Warm Master Bus)
// ============================================================================
function ensureAudioEngine(allowEvenIfSfxMuted = false) {
  if (isMuted && !allowEvenIfSfxMuted) return null;

  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();

    // Master limiter/compressor for silky, never-clipping modern loudness
    masterComp = audioCtx.createDynamicsCompressor();
    masterComp.threshold.value = -14;
    masterComp.knee.value = 18;
    masterComp.ratio.value = 4;
    masterComp.attack.value = 0.004;
    masterComp.release.value = 0.16;

    // Gentle warmth EQ (roll off harsh brittle frequencies above 11kHz)
    const warmthFilter = audioCtx.createBiquadFilter();
    warmthFilter.type = "lowpass";
    warmthFilter.frequency.value = 11500;
    warmthFilter.Q.value = 0.5;

    masterComp.connect(warmthFilter);
    warmthFilter.connect(audioCtx.destination);

    // Dry bus
    sfxDryGain = audioCtx.createGain();
    sfxDryGain.gain.value = 0.85;
    sfxDryGain.connect(masterComp);

    // Stereo Convolution Room Reverb (1.65s silky warm winter hall)
    reverbNode = audioCtx.createConvolver();
    reverbNode.buffer = createWarmStereoImpulse(audioCtx, 1.65, 2.8);
    sfxWetGain = audioCtx.createGain();
    sfxWetGain.gain.value = 0.42;
    reverbNode.connect(sfxWetGain);
    sfxWetGain.connect(masterComp);

    // Reusable 1.5s white noise buffer for sleigh bells, snow whooshes & drums
    const len = Math.floor(audioCtx.sampleRate * 1.5);
    noiseBuffer = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = noiseBuffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function createWarmStereoImpulse(ctx, durationSec, decayFactor) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const impulse = ctx.createBuffer(2, length, rate);

  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const progress = i / length;
      const env = Math.pow(1 - progress, decayFactor);
      // Smooth 1-pole lowpass inside the IR so the reverb tail feels warm, not metallic
      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      channelData[i] = lp * env;
    }
  }
  return impulse;
}

function routeToMaster(node, wetAmount = 0.35) {
  node.connect(sfxDryGain);
  if (wetAmount > 0 && reverbNode) {
    const send = audioCtx.createGain();
    send.gain.value = wetAmount;
    node.connect(send);
    send.connect(reverbNode);
  }
}

// Warm Rhodes / Celesta harmonic note builder (zero 80s harshness!)
function playWarmBellNote(freq, startTime, duration, volume = 0.14, wet = 0.45, harmonicMix = 0.25) {
  const ctx = audioCtx;
  if (!ctx) return;

  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, startTime);
  out.gain.linearRampToValueAtTime(volume, startTime + 0.008);
  out.gain.exponentialRampToValueAtTime(volume * 0.45, startTime + duration * 0.28);
  out.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  // Fundamental (warm pure sine)
  const osc1 = ctx.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(freq, startTime);
  osc1.connect(out);

  // Gentle 2nd harmonic (octave warmth)
  const osc2 = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq * 2, startTime);
  g2.gain.setValueAtTime(harmonicMix, startTime);
  g2.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.45);
  osc2.connect(g2);
  g2.connect(out);

  // Soft glassy 3rd/celesta shimmer transient
  const osc3 = ctx.createOscillator();
  const g3 = ctx.createGain();
  osc3.type = "sine";
  osc3.frequency.setValueAtTime(freq * 3.005, startTime);
  g3.gain.setValueAtTime(harmonicMix * 0.35, startTime);
  g3.gain.exponentialRampToValueAtTime(0.0005, startTime + Math.min(0.18, duration * 0.3));
  osc3.connect(g3);
  g3.connect(out);

  routeToMaster(out, wet);

  osc1.start(startTime);
  osc2.start(startTime);
  osc3.start(startTime);
  const stopAt = startTime + duration + 0.04;
  osc1.stop(stopAt);
  osc2.stop(stopAt);
  osc3.stop(stopAt);
}

// Realistic shimmering sleigh-bell burst using layered high-Q band-pass metallic filters
function playSleighBellShake(startTime, volume = 0.09, length = 0.18) {
  const ctx = audioCtx;
  if (!ctx || !noiseBuffer) return;

  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, startTime);
  out.gain.linearRampToValueAtTime(volume, startTime + 0.015);
  out.gain.exponentialRampToValueAtTime(0.0008, startTime + length);

  // Cluster of tiny jingle-bell resonances
  const freqs = [5400, 6950, 8600, 10800];
  freqs.forEach((f) => {
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(f + (Math.random() - 0.5) * 350, startTime);
    bp.Q.value = 9.5;
    src.connect(bp);
    bp.connect(out);
  });

  routeToMaster(out, 0.5);
  src.start(startTime, Math.random() * 0.4, length + 0.05);
}

// ============================================================================
// 3. BUILT-IN COZY LO-FI CHRISTMAS PIANO ENGINE (Fallback & Offline Mode)
// ============================================================================
const LOFI_CHORDS = [
  // Warm Jazzy Christmas Progression: Cmaj9 -> Am9 -> Fmaj9 -> G13
  { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88, 587.33], melody: [783.99, 659.25, 783.99, 1046.5] },
  { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0, 493.88], melody: [987.77, 783.99, 659.25, 587.33] },
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63, 392.0], melody: [659.25, 698.46, 783.99, 880.0] },
  { bass: 98.0, notes: [196.0, 246.94, 293.66, 349.23, 440.0], melody: [783.99, 659.25, 587.33, 493.88] }
];

function startLofiChristmasPiano() {
  stopLofiSynthMusic();
  const ctx = ensureAudioEngine(true);
  if (!ctx) return;

  lofiStep = 0;

  const playBar = () => {
    if (!isMusicPlaying) {
      stopLofiSynthMusic();
      return;
    }
    const c = ensureAudioEngine(true);
    if (!c) return;

    const now = c.currentTime + 0.04;
    const bar = LOFI_CHORDS[lofiStep % LOFI_CHORDS.length];
    const v = Math.max(0.04, musicVolume * 0.28);

    // Warm sub-bass root note
    playWarmBellNote(bar.bass, now, 2.5, v * 0.9, 0.15, 0.08);

    // Gently rolled Rhodes chord
    bar.notes.forEach((f, idx) => {
      playWarmBellNote(f, now + idx * 0.045, 2.2, v * 0.42, 0.55, 0.16);
    });

    // Sparkly celesta melody notes across the bar
    bar.melody.forEach((f, idx) => {
      const t = now + idx * 0.65 + 0.15;
      if (idx === 0 || idx === 2 || Math.random() > 0.25) {
        playWarmBellNote(f, t, 1.15, v * 0.34, 0.65, 0.32);
      }
    });

    // Soft brushed sleigh bells on beats 2 and 4
    playSleighBellShake(now + 0.65, v * 0.22, 0.15);
    playSleighBellShake(now + 1.95, v * 0.2, 0.16);

    lofiStep += 1;
  };

  playBar();
  lofiTimer = setInterval(playBar, 2600);
}

// ============================================================================
// 4. PUBLIC SFX API (Modern, Silky, Tactile 2026 Sound Design)
// ============================================================================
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
  const ctx = ensureAudioEngine(false);
  if (!ctx) return;

  const now = ctx.currentTime;

  switch (type) {
    // Modern Apple/Switch-style soft glass-wood droplet tap
    case "pop": {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(510, now);
      osc.frequency.exponentialRampToValueAtTime(790, now + 0.032);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.065);
      osc.connect(gain);
      routeToMaster(gain, 0.22);
      osc.start(now);
      osc.stop(now + 0.075);

      // Subtle tactile crisp wooden click transient
      if (noiseBuffer) {
        const n = ctx.createBufferSource();
        n.buffer = noiseBuffer;
        const f = ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = 2600;
        f.Q.value = 3.5;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.045, now);
        ng.gain.exponentialRampToValueAtTime(0.0005, now + 0.016);
        n.connect(f);
        f.connect(ng);
        routeToMaster(ng, 0.1);
        n.start(now, 0, 0.02);
      }
      break;
    }

    // Airy silk glass-card whoosh (zero retro triangle beep!)
    case "slide": {
      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(420, now);
        bp.frequency.exponentialRampToValueAtTime(1650, now + 0.065);
        bp.frequency.exponentialRampToValueAtTime(640, now + 0.15);
        bp.Q.value = 2.4;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.085, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.155);

        src.connect(bp);
        bp.connect(g);
        routeToMaster(g, 0.35);
        src.start(now, Math.random() * 0.4, 0.17);
      }
      playWarmBellNote(587.33, now + 0.01, 0.13, 0.045, 0.35, 0.15);
      break;
    }

    // Shimmering crystalline frost chimes + crisp snow sparkle (❄️ Udeluk / Snemand)
    case "freeze": {
      const crystals = [1318.51, 1567.98, 2093.0, 1760.0];
      crystals.forEach((freq, i) => {
        playWarmBellNote(freq, now + i * 0.042, 0.36, 0.075, 0.65, 0.45);
      });
      playSleighBellShake(now + 0.02, 0.065, 0.22);
      break;
    }

    // Warm golden harp/celesta major-9th glissando (⭐ Mistænkt / Stjerne / Bonus)
    case "suspect": {
      const notes = [587.33, 739.99, 880.0, 1108.73, 1318.51];
      notes.forEach((freq, i) => {
        playWarmBellNote(freq, now + i * 0.042, 0.48, 0.095, 0.6, 0.32);
      });
      break;
    }

    // Magical cinematic Christmas reveal: Sleigh bells + warm Dmaj9 harp bloom (🎁)
    case "reveal": {
      playSleighBellShake(now, 0.075, 0.18);
      playSleighBellShake(now + 0.12, 0.09, 0.24);
      const chord = [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66];
      chord.forEach((freq, i) => {
        playWarmBellNote(freq, now + i * 0.048, 0.85, 0.088, 0.7, 0.28);
      });
      break;
    }

    // Realistic jingling sleigh bells passing by (🌙 Månen / Flyvende slæde)
    case "sleigh": {
      const offsets = [0, 0.14, 0.28, 0.44, 0.6, 0.78];
      offsets.forEach((off, i) => {
        const vol = 0.055 + Math.sin((i / (offsets.length - 1)) * Math.PI) * 0.06;
        playSleighBellShake(now + off, vol, 0.18);
      });
      playWarmBellNote(1046.5, now + 0.1, 0.55, 0.06, 0.65, 0.35);
      playWarmBellNote(1318.51, now + 0.28, 0.65, 0.065, 0.65, 0.35);
      break;
    }

    // Antique warm brass Christmas Doorbell ("Ding-Dong!" 🔔)
    case "bell": {
      playWarmBellNote(659.25, now, 0.75, 0.14, 0.65, 0.38);
      playWarmBellNote(523.25, now + 0.26, 1.05, 0.14, 0.7, 0.36);
      break;
    }

    // Crisp modern glossy marimba-chime gift/coin pickup (🎁 / 🪙)
    case "coin":
    case "hit": {
      playWarmBellNote(987.77, now, 0.18, 0.11, 0.35, 0.3);
      playWarmBellNote(1318.51, now + 0.055, 0.28, 0.12, 0.45, 0.35);
      break;
    }

    // Modern smooth airy elastic jump (3D Sleigh & Surfers)
    case "jump": {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.12);
      lp.type = "lowpass";
      lp.frequency.value = 1400;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);
      osc.connect(lp);
      lp.connect(gain);
      routeToMaster(gain, 0.25);
      osc.start(now);
      osc.stop(now + 0.16);

      if (noiseBuffer) {
        const n = ctx.createBufferSource();
        n.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(600, now);
        bp.frequency.exponentialRampToValueAtTime(1900, now + 0.12);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.05, now);
        ng.gain.exponentialRampToValueAtTime(0.0005, now + 0.13);
        n.connect(bp);
        bp.connect(ng);
        routeToMaster(ng, 0.3);
        n.start(now, 0.1, 0.14);
      }
      break;
    }

    // Gentle muted wooden felt-marimba "nope" (never a harsh buzzer!)
    case "miss": {
      const notes = [293.66, 233.08];
      notes.forEach((f, i) => {
        const t = now + i * 0.085;
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.92, t + 0.13);
        lp.type = "lowpass";
        lp.frequency.value = 540;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.13, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0006, t + 0.15);
        osc.connect(lp);
        lp.connect(g);
        routeToMaster(g, 0.22);
        osc.start(t);
        osc.stop(t + 0.16);
      });
      break;
    }

    // Cinematic deep snow-thud + crunchy snow scatter (zero sawtooth!)
    case "crash": {
      // Sub punch
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(118, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.24);
      sg.gain.setValueAtTime(0.24, now);
      sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
      sub.connect(sg);
      routeToMaster(sg, 0.2);
      sub.start(now);
      sub.stop(now + 0.3);

      // Low-passed snow impact crunch
      if (noiseBuffer) {
        const n = ctx.createBufferSource();
        n.buffer = noiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(1250, now);
        lp.frequency.exponentialRampToValueAtTime(240, now + 0.26);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.16, now);
        ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.27);
        n.connect(lp);
        lp.connect(ng);
        routeToMaster(ng, 0.35);
        n.start(now, 0.2, 0.29);
      }
      break;
    }

    // Modern epic Stratego clash: Deep taiko drum + bright steel bell ring
    case "battle": {
      // Deep war drum
      const drum = ctx.createOscillator();
      const dg = ctx.createGain();
      drum.type = "sine";
      drum.frequency.setValueAtTime(140, now);
      drum.frequency.exponentialRampToValueAtTime(48, now + 0.22);
      dg.gain.setValueAtTime(0.22, now);
      dg.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);
      drum.connect(dg);
      routeToMaster(dg, 0.35);
      drum.start(now);
      drum.stop(now + 0.27);

      // Metallic sword/shield shimmer
      [840, 1295, 1940].forEach((f) => {
        playWarmBellNote(f, now + 0.01, 0.32, 0.055, 0.55, 0.4);
      });
      if (noiseBuffer) {
        const n = ctx.createBufferSource();
        n.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = "bandpass";
        hp.frequency.value = 3400;
        hp.Q.value = 2.2;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.1, now);
        ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
        n.connect(hp);
        hp.connect(ng);
        routeToMaster(ng, 0.45);
        n.start(now, 0.3, 0.16);
      }
      break;
    }

    // Glorious warm Christmas celesta + sleigh-bell victory fanfare!
    case "win": {
      playSleighBellShake(now, 0.075, 0.2);
      playSleighBellShake(now + 0.32, 0.095, 0.28);
      const fanfare = [
        { f: 523.25, t: 0.0, d: 0.45 },
        { f: 659.25, t: 0.09, d: 0.45 },
        { f: 783.99, t: 0.18, d: 0.45 },
        { f: 1046.5, t: 0.28, d: 0.9 },
        { f: 659.25, t: 0.28, d: 0.9 },
        { f: 783.99, t: 0.28, d: 0.9 },
        { f: 1318.51, t: 0.42, d: 1.0 }
      ];
      fanfare.forEach((n) => {
        playWarmBellNote(n.f, now + n.t, n.d, 0.095, 0.68, 0.35);
      });
      break;
    }
  }
}
