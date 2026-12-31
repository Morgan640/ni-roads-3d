/**
 * Synthesized Web Audio API chimes for NI Roads.
 * Zero external MP3 dependencies — works 100% offline.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _ensureContext() {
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

  unlock() {
    this._ensureContext();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  _playTone(freq, startOffset, duration, volume = 0.12, type = 'triangle') {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  /** Crisp celebratory ascending triad when a road is completed */
  playRoadComplete() {
    if (!this.enabled) return;
    this._playTone(523.25, 0.00, 0.28, 0.14, 'triangle'); // C5
    this._playTone(659.25, 0.09, 0.30, 0.14, 'triangle'); // E5
    this._playTone(783.99, 0.18, 0.42, 0.15, 'triangle'); // G5
    this._playTone(1046.50, 0.27, 0.65, 0.11, 'sine');    // C6
  }

  /** Soft crystalline shimmer when a landmark is uncovered */
  playLandmarkDiscovered() {
    if (!this.enabled) return;
    this._playTone(587.33, 0.00, 0.32, 0.10, 'sine');     // D5
    this._playTone(880.00, 0.10, 0.45, 0.10, 'sine');     // A5
    this._playTone(1174.66, 0.20, 0.60, 0.09, 'triangle'); // D6
  }

  /** Warm fanfare when an achievement unlocks */
  playAchievement() {
    if (!this.enabled) return;
    this._playTone(440.00, 0.00, 0.22, 0.11, 'triangle'); // A4
    this._playTone(554.37, 0.08, 0.22, 0.11, 'triangle'); // C#5
    this._playTone(659.25, 0.16, 0.24, 0.12, 'triangle'); // E5
    this._playTone(880.00, 0.26, 0.55, 0.13, 'triangle'); // A5
  }

  /** Subtle low click when toggling battery saver */
  playDimToggle(entering) {
    if (!this.enabled) return;
    const freq = entering ? 240 : 360;
    this._playTone(freq, 0.00, 0.14, 0.06, 'sine');
  }
}

export const soundEngine = new SoundEngine();
