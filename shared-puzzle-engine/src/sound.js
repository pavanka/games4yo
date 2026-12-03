// Shared Web Audio API synthesizer & optional speech helper for all Aira games

let audioCtx = null;
let isMuted = false;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setMuted(muted) {
  isMuted = Boolean(muted);
  if (isMuted && typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

export function getMuted() {
  return isMuted;
}

function playTone(freq, duration = 0.25, type = 'sine', startTimeOffset = 0, volume = 0.18) {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startTimeOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.03);
}

export function playClick() {
  playTone(520, 0.07, 'sine', 0, 0.12);
}

export function playCorrect() {
  playTone(523.25, 0.16, 'triangle', 0, 0.2);
  playTone(659.25, 0.16, 'triangle', 0.1, 0.2);
  playTone(783.99, 0.28, 'triangle', 0.2, 0.22);
  playTone(1046.5, 0.35, 'sine', 0.32, 0.18);
}

export function playTryAgain() {
  playTone(330, 0.15, 'sine', 0, 0.12);
  playTone(293.66, 0.22, 'sine', 0.12, 0.12);
}

export function playBoing() {
  playTone(280, 0.12, 'sine', 0, 0.13);
  playTone(420, 0.16, 'sine', 0.09, 0.12);
}

export function playBlowCandle() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const bufferSize = ctx.sampleRate * 0.45;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.18));
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.42);
  filter.Q.value = 1.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.28, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.44);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();

  playTone(880, 0.18, 'sine', 0.25, 0.12);
  playTone(1174.66, 0.25, 'sine', 0.36, 0.14);
}

export function playSplash() {
  playTone(400, 0.1, 'sine', 0, 0.12);
  playTone(620, 0.12, 'sine', 0.08, 0.14);
  playTone(840, 0.15, 'sine', 0.16, 0.12);
}

export function playTwinkle() {
  playTone(783.99, 0.18, 'sine', 0, 0.12);
  playTone(1046.5, 0.22, 'sine', 0.12, 0.14);
  playTone(1318.51, 0.35, 'sine', 0.24, 0.12);
}

export function playLevelComplete() {
  const notes = [
    [523.25, 0, 0.15],
    [659.25, 0.12, 0.15],
    [783.99, 0.24, 0.15],
    [1046.5, 0.36, 0.32],
    [783.99, 0.54, 0.14],
    [1046.5, 0.68, 0.45],
  ];
  notes.forEach(([f, t, d]) => playTone(f, d, 'triangle', t, 0.2));
}

export function playLullaby() {
  const notes = [
    [392.0, 0, 0.35],
    [392.0, 0.38, 0.35],
    [493.88, 0.76, 0.65],
    [392.0, 1.45, 0.35],
    [392.0, 1.83, 0.35],
    [493.88, 2.21, 0.65],
    [392.0, 2.9, 0.35],
    [493.88, 3.28, 0.35],
    [587.33, 3.66, 0.55],
    [523.25, 4.25, 0.75],
  ];
  notes.forEach(([f, t, d]) => playTone(f, d, 'sine', t, 0.13));
}

export function playHappyBirthday(onLyricStep) {
  if (isMuted) {
    if (onLyricStep) onLyricStep(0);
    return () => {};
  }

  const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23;
  const G4 = 392.0, A4 = 440.0, Bb4 = 466.16, C5 = 523.25;

  const melody = [
    [C4, 0.0, 0.26, 0], [C4, 0.28, 0.18, 0], [D4, 0.48, 0.42, 0],
    [C4, 0.94, 0.42, 0], [F4, 1.4, 0.42, 0], [E4, 1.86, 0.75, 0],
    [C4, 2.75, 0.26, 1], [C4, 3.03, 0.18, 1], [D4, 3.23, 0.42, 1],
    [C4, 3.69, 0.42, 1], [G4, 4.15, 0.42, 1], [F4, 4.61, 0.75, 1],
    [C4, 5.5, 0.26, 2], [C4, 5.78, 0.18, 2], [C5, 5.98, 0.42, 2],
    [A4, 6.44, 0.42, 2], [F4, 6.9, 0.42, 2], [E4, 7.36, 0.42, 2], [D4, 7.82, 0.65, 2],
    [Bb4, 8.6, 0.26, 3], [Bb4, 8.88, 0.18, 3], [A4, 9.08, 0.42, 3],
    [F4, 9.54, 0.42, 3], [G4, 10.0, 0.42, 3], [F4, 10.46, 0.9, 3],
  ];

  const timers = [];
  let lastPhrase = -1;

  melody.forEach(([freq, start, dur, phrase]) => {
    const t = setTimeout(() => {
      playTone(freq, dur, 'triangle', 0, 0.17);
      if (onLyricStep && phrase !== lastPhrase) {
        lastPhrase = phrase;
        onLyricStep(phrase);
      }
    }, start * 1000);
    timers.push(t);
  });

  return () => {
    timers.forEach((t) => clearTimeout(t));
  };
}

export function speakText(text) {
  if (isMuted) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.9;
    utter.pitch = 1.1;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore if speech synthesis is unavailable
  }
}
