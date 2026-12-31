/**
 * Synthesized Web Audio API chimes for NI Roads.
 * Zero external MP3 dependencies — works 100% offline.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.musicEnabled = true;
    this.musicGain = null;
    this.musicFilter = null;
    this.musicTimer = null;
    this.musicActive = false;
    this.musicPaused = false;
    this.musicStep = 0;
  }

  _ensureContext({ forMusic = false } = {}) {
    if (!forMusic && !this.enabled) return null;
    if (forMusic && !this.musicEnabled) return null;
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

  _ensureMusicBus() {
    const ctx = this._ensureContext({ forMusic: true });
    if (!ctx) return null;
    if (!this.musicGain) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1450;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      filter.connect(gain);
      gain.connect(ctx.destination);

      this.musicFilter = filter;
      this.musicGain = gain;
    }
    return { ctx, gain: this.musicGain, filter: this.musicFilter };
  }

  unlock() {
    if (this.enabled || this.musicEnabled) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx && AudioCtx) this.ctx = new AudioCtx();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.musicEnabled && !this.musicPaused) {
        this.startMusic();
      }
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (this.musicEnabled && !this.musicPaused) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  setMusicPaused(paused) {
    this.musicPaused = Boolean(paused);
    if (this.musicPaused) {
      this.stopMusic();
    } else if (this.musicEnabled && this.ctx && this.ctx.state === 'running') {
      this.startMusic();
    }
  }

  /** Original copyright-free ambient exploration loop (Fmaj7 -> Em7 -> Dm7 -> Cmaj7) */
  startMusic() {
    if (!this.musicEnabled || this.musicPaused || this.musicActive) return;
    const bus = this._ensureMusicBus();
    if (!bus) return;

    this.musicActive = true;
    const { ctx, gain } = bus;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0.095, now, 0.45);

    const chords = [
      { bass: 174.61, pad: [261.63, 329.63, 392.00, 440.00], melody: [523.25, 659.25, 587.33, 440.00] }, // Fmaj7
      { bass: 164.81, pad: [246.94, 293.66, 392.00, 493.88], melody: [587.33, 493.88, 392.00, 523.25] }, // Em7
      { bass: 146.83, pad: [220.00, 261.63, 329.63, 349.23], melody: [523.25, 440.00, 349.23, 392.00] }, // Dm7
      { bass: 130.81, pad: [246.94, 261.63, 329.63, 392.00], melody: [493.88, 523.25, 659.25, 587.33] }  // Cmaj7
    ];

    const stepMs = 760; // ~79 BPM gentle walking pulse
    const scheduleTick = () => {
      if (!this.musicActive || !this.musicEnabled || this.musicPaused || !this.ctx || !this.musicFilter) return;
      if (this.ctx.state !== 'running') return;

      const chordIdx = Math.floor(this.musicStep / 4) % chords.length;
      const beatInBar = this.musicStep % 4;
      const chord = chords[chordIdx];
      const t = this.ctx.currentTime;

      // Soft warm chord pad + gentle root bass on downbeat
      if (beatInBar === 0) {
        this._playMusicVoice(chord.bass, t, 2.85, 0.22, 'sine');
        chord.pad.forEach((f, idx) => {
          this._playMusicVoice(f, t + idx * 0.035, 2.95, 0.075, 'triangle');
        });
      }

      // Delicate airy bell arpeggio note (organic variation)
      const noteFreq = chord.melody[(beatInBar + (Math.floor(this.musicStep / 16) % 2)) % chord.melody.length];
      if (beatInBar !== 3 || this.musicStep % 8 === 7) {
        this._playMusicVoice(noteFreq * (this.musicStep % 16 >= 12 ? 1.5 : 1), t + 0.02, 0.85, 0.055, 'sine');
      }

      this.musicStep += 1;
    };

    scheduleTick();
    this.musicTimer = setInterval(scheduleTick, stepMs);
  }

  stopMusic() {
    this.musicActive = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0.0001, now, 0.18);
    }
  }

  _playMusicVoice(freq, startTime, duration, volume, type = 'sine') {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(volume, startTime + Math.min(0.14, duration * 0.18));
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.08);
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
