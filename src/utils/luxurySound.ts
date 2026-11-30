/**
 * Maison Harmane — Bespoke Web Audio API Luxury Perfumery Sound Engine
 * Zero external MP3 dependencies, zero latency, studio-soft harmonic synthesis.
 * Automatically respects browser autoplay policies (activates on first user gesture)
 * and persists the customer's mute/unmute preference in localStorage.
 */

const SOUND_STORAGE_KEY = 'mh_sound_enabled';

let audioCtx: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;

function readInitialEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return saved === null ? true : saved === '1';
  } catch {
    return true;
  }
}

let soundEnabledState = readInitialEnabled();

export function isSoundEnabled(): boolean {
  return soundEnabledState;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabledState = enabled;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore private-mode storage errors
    }
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !soundEnabledState) return null;
  try {
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function getWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.floor(ctx.sampleRate * 0.42);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Gently shaped noise for silky mist texture
  let prev = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    data[i] = white * 0.72 + prev * 0.28;
    prev = white;
  }
  noiseBufferCache = buffer;
  return buffer;
}

/**
 * 1. Realistic Luxury Perfume Atomizer Spritz ("pssshh!" + whisper crystal shimmer)
 */
export function playPerfumeSpritz(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = getWhiteNoiseBuffer(ctx);

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(2100, now);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.setValueAtTime(1.15, now);
    bandpass.frequency.setValueAtTime(5800, now);
    bandpass.frequency.exponentialRampToValueAtTime(2400, now + 0.28);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.022, now + 0.13);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);

    source.connect(highpass);
    highpass.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(ctx.destination);

    source.start(now);
    source.stop(now + 0.33);

    // Subtle glass nozzle click & airy shimmer overtone
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(1760, now + 0.015);
    shimmer.frequency.exponentialRampToValueAtTime(2349.32, now + 0.19);
    shimmerGain.gain.setValueAtTime(0.0001, now + 0.015);
    shimmerGain.gain.linearRampToValueAtTime(0.016, now + 0.04);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    shimmer.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    shimmer.start(now + 0.015);
    shimmer.stop(now + 0.26);
  } catch {
    // Ignore audio scheduling errors
  }
}

/**
 * 2. Crystal Bottle Landing Chime (synced to exact arrival inside the Cart button)
 */
export function playCartChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [
      { freq: 587.33, start: 0, dur: 0.55, vol: 0.055 }, // D5
      { freq: 880.0, start: 0.055, dur: 0.65, vol: 0.048 }, // A5
      { freq: 1174.66, start: 0.11, dur: 0.78, vol: 0.036 }, // D6
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.linearRampToValueAtTime(note.vol, now + note.start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }
  } catch {
    // Ignore audio scheduling errors
  }
}

/**
 * 3. Ultra-Subtle Tactile Glass Tap (theme toggle, wishlist heart, quick filters)
 */
export function playSoftTap(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.048);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  } catch {
    // Ignore audio scheduling errors
  }
}

/**
 * 4. Velvet Silk Drawer Breeze (subtle airy swoosh when opening Cart or Search)
 */
export function playDrawerWhoosh(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = getWhiteNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.2, now);
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1250, now + 0.09);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.19);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.028, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.stop(now + 0.22);
  } catch {
    // Ignore audio scheduling errors
  }
}

/**
 * 5. Royal Harp / Celesta Celebration Chord (Order Confirmed & Smart 4-Pack Upgrade)
 */
export function playOrderSuccessChord(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const chord = [
      { freq: 523.25, delay: 0.0, dur: 1.05, vol: 0.052 }, // C5
      { freq: 659.25, delay: 0.075, dur: 1.1, vol: 0.05 }, // E5
      { freq: 783.99, delay: 0.15, dur: 1.15, vol: 0.048 }, // G5
      { freq: 987.77, delay: 0.225, dur: 1.2, vol: 0.04 }, // B5
      { freq: 1174.66, delay: 0.3, dur: 1.35, vol: 0.036 }, // D6
    ];

    for (const note of chord) {
      const t0 = now + note.delay;

      // Warm fundamental sine
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(note.vol, t0 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + note.dur + 0.03);

      // Delicate harmonic overtone (celesta sparkle)
      const overtone = ctx.createOscillator();
      const overGain = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(note.freq * 2, t0);

      overGain.gain.setValueAtTime(0.0001, t0);
      overGain.gain.linearRampToValueAtTime(note.vol * 0.22, t0 + 0.012);
      overGain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.dur * 0.45);

      overtone.connect(overGain);
      overGain.connect(ctx.destination);
      overtone.start(t0);
      overtone.stop(t0 + note.dur * 0.5);
    }
  } catch {
    // Ignore audio scheduling errors
  }
}
