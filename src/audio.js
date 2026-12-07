(function (global) {
  'use strict';
  const DCB = (global.DCB = global.DCB || {});

  const PENTATONIC = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      try {
        this.muted = global.localStorage && global.localStorage.getItem('dcb_muted') === '1';
      } catch (_) {
        this.muted = false;
      }
      this._lastExposeAt = 0;
      this._lastTickAt = 0;
    }

    ensureContext() {
      if (this.muted) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      try {
        if (global.localStorage) {
          global.localStorage.setItem('dcb_muted', this.muted ? '1' : '0');
        }
      } catch (_) {}
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    _tone(freqStart, freqEnd, duration, type, volume, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(Math.max(40, freqStart), t0);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + Math.min(0.02, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    }

    _noise(duration, filterFreq, volume, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (frameCount * 0.45));
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.4;

      const gain = ctx.createGain();
      const t0 = ctx.currentTime + delay;
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
    }

    playThrow() {
      this._tone(420, 740, 0.12, 'sine', 0.11);
      this._noise(0.11, 1400, 0.08);
    }

    playRecall() {
      this._tone(680, 320, 0.11, 'triangle', 0.1);
      this._noise(0.09, 2100, 0.09);
    }

    playExpose() {
      const now = performance.now();
      if (now - this._lastExposeAt < 180) return;
      this._lastExposeAt = now;
      this._tone(587.33, 659.25, 0.09, 'sine', 0.055);
    }

    playSlice(comboCount) {
      const idx = Math.min(PENTATONIC.length - 1, Math.max(0, (comboCount || 1) - 1));
      const root = PENTATONIC[idx];
      this._noise(0.12, 2600, 0.13);
      this._tone(root, root * 1.02, 0.22, 'triangle', 0.14);
      if (comboCount >= 2) {
        const fifth = PENTATONIC[Math.min(PENTATONIC.length - 1, idx + 2)];
        this._tone(fifth, fifth * 1.01, 0.26, 'sine', 0.11, 0.045);
      }
      if (comboCount >= 3) {
        const oct = root * 1.5;
        this._tone(oct, oct, 0.3, 'sine', 0.09, 0.09);
      }
    }

    playDash() {
      this._noise(0.1, 950, 0.11);
      this._tone(240, 140, 0.1, 'sine', 0.07);
    }

    playMirrorLit() {
      this._tone(587.33, 587.33, 0.26, 'sine', 0.09);
      this._tone(880.0, 880.0, 0.34, 'triangle', 0.07, 0.05);
    }

    playLotus() {
      this._tone(440, 587.33, 0.18, 'sine', 0.1);
      this._tone(659.25, 880, 0.24, 'triangle', 0.08, 0.07);
    }

    playHurt() {
      this._tone(190, 82, 0.26, 'sawtooth', 0.12);
      this._noise(0.16, 520, 0.12);
    }

    playLowOilTick() {
      const now = performance.now();
      if (now - this._lastTickAt < 750) return;
      this._lastTickAt = now;
      this._tone(293.66, 260, 0.09, 'sine', 0.05);
    }

    playCanhStart() {
      this._tone(293.66, 293.66, 0.25, 'triangle', 0.1);
      this._tone(440.0, 440.0, 0.3, 'sine', 0.09, 0.12);
      this._tone(587.33, 587.33, 0.42, 'sine', 0.1, 0.24);
    }

    playBossPhase() {
      this._tone(146.83, 110, 0.45, 'sawtooth', 0.11);
      this._tone(293.66, 220, 0.42, 'triangle', 0.1, 0.1);
    }

    playVictory() {
      const notes = [293.66, 392.0, 440.0, 587.33, 783.99];
      notes.forEach((n, i) => {
        this._tone(n, n, 0.45, 'sine', 0.11, i * 0.1);
      });
    }

    playGameOver() {
      const notes = [392.0, 329.63, 293.66, 220.0];
      notes.forEach((n, i) => {
        this._tone(n, n * 0.96, 0.42, 'triangle', 0.1, i * 0.14);
      });
    }
  }

  DCB.Audio = new SoundEngine();
})(window);
