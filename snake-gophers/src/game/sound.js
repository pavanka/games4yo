// Cheerful, gentle Web Audio API synthesizer + speechSynthesis helper

let audioCtx = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'sine', volume = 0.09, slideTo = null, delayMs = 0) {
  const ctx = getContext();
  if (!ctx) return;

  const startAt = ctx.currentTime + delayMs / 1000;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);
  if (slideTo !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), startAt + duration);
  }

  gain.gain.setValueAtTime(0.001, startAt);
  gain.gain.linearRampToValueAtTime(volume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startAt);
  osc.stop(startAt + duration + 0.02);
}

export function speakText(text, muted = false) {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.9;
    utter.pitch = 1.15;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on unsupported environments
  }
}

export const sound = {
  unlock() {
    getContext();
  },
  start(muted) {
    if (muted) return;
    playTone(523.25, 0.12, 'triangle', 0.08, null, 0);
    playTone(659.25, 0.12, 'triangle', 0.08, null, 85);
    playTone(783.99, 0.18, 'triangle', 0.09, null, 170);
  },
  gopherPop(muted) {
    if (muted) return;
    playTone(320, 0.09, 'sine', 0.06, 520);
  },
  catchGopher(muted) {
    if (muted) return;
    playTone(440, 0.1, 'triangle', 0.08, 620, 0);
    playTone(659.25, 0.14, 'triangle', 0.09, 880, 75);
  },
  boing(muted) {
    if (muted) return;
    playTone(260, 0.16, 'sine', 0.08, 420, 0);
    playTone(390, 0.14, 'sine', 0.06, 300, 90);
  },
  gopherNibble(muted) {
    if (muted) return;
    playTone(380, 0.07, 'sine', 0.04, 300);
  },
  puzzleCorrect(muted) {
    if (muted) return;
    playTone(523.25, 0.12, 'triangle', 0.09, null, 0);
    playTone(659.25, 0.12, 'triangle', 0.09, null, 90);
    playTone(783.99, 0.14, 'triangle', 0.09, null, 180);
    playTone(1046.5, 0.24, 'triangle', 0.1, null, 270);
  },
  puzzleTryAgain(muted) {
    if (muted) return;
    playTone(330, 0.12, 'sine', 0.06, 280, 0);
  },
  levelComplete(muted) {
    if (muted) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      playTone(n, 0.16, 'triangle', 0.09, null, i * 95);
    });
  },
};
