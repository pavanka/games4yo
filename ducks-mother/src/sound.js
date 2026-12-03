// Simple Web Audio API sound effects for Mama Duck's Rainbow Adventure

class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, duration, type = 'sine', startTimeOffset = 0, gainPeak = 0.16, slideTo = null) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startTimeOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playQuack() {
    this._tone(340, 0.11, 'sawtooth', 0, 0.08, 240);
    this._tone(320, 0.12, 'triangle', 0.13, 0.09, 220);
  }

  playPeep() {
    this._tone(880, 0.1, 'sine', 0, 0.14, 1180);
    this._tone(980, 0.12, 'sine', 0.12, 0.14, 1320);
  }

  playSplash() {
    this._tone(300, 0.1, 'sine', 0, 0.12, 520);
    this._tone(420, 0.14, 'triangle', 0.08, 0.1, 260);
  }

  playMud() {
    this._tone(180, 0.12, 'triangle', 0, 0.11, 130);
  }

  playWingMagic() {
    this._tone(523.25, 0.12, 'sine', 0, 0.13);
    this._tone(659.25, 0.12, 'sine', 0.1, 0.13);
    this._tone(783.99, 0.14, 'sine', 0.2, 0.14);
    this._tone(1046.5, 0.22, 'sine', 0.3, 0.15);
  }

  playCloudBoing() {
    this._tone(392, 0.15, 'sine', 0, 0.12, 587);
  }

  playLullaby() {
    const notes = [
      [523.25, 0.0, 0.26],
      [523.25, 0.26, 0.26],
      [783.99, 0.52, 0.26],
      [783.99, 0.78, 0.26],
      [880.0, 1.04, 0.26],
      [880.0, 1.3, 0.26],
      [783.99, 1.56, 0.45],
    ];
    notes.forEach(([f, offset, dur]) => {
      this._tone(f, dur, 'sine', offset, 0.13);
    });
  }
}

export const sound = new SoundManager();
