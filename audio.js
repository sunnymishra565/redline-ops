// REDLINE OPS — Procedural Tactical FPS Web Audio Engine
(() => {
  class TacAudio {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('strikezone_muted') === '1';
      this.noise = null;
    }

    unlock() {
      if (this.muted) return;
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
          const len = Math.floor(this.ctx.sampleRate * 0.5);
          this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const d = this.noise.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      } catch (_) {}
    }

    toggleMute() {
      this.muted = !this.muted;
      try { localStorage.setItem('strikezone_muted', this.muted ? '1' : '0'); } catch (_) {}
      if (!this.muted) this.unlock();
      return this.muted;
    }

    _osc(f0, f1, dur, type = 'sawtooth', vol = 0.14, delay = 0) {
      if (this.muted || !this.ctx) return;
      try {
        const now = this.ctx.currentTime + delay;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(Math.max(30, f0), now);
        if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(now);
        o.stop(now + dur + 0.02);
      } catch (_) {}
    }

    _noise(dur, freq, q = 0.9, vol = 0.16, type = 'bandpass', delay = 0) {
      if (this.muted || !this.ctx || !this.noise) return;
      try {
        const now = this.ctx.currentTime + delay;
        const s = this.ctx.createBufferSource();
        s.buffer = this.noise;
        const f = this.ctx.createBiquadFilter();
        f.type = type;
        f.frequency.setValueAtTime(freq, now);
        f.Q.setValueAtTime(q, now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        s.connect(f);
        f.connect(g);
        g.connect(this.ctx.destination);
        s.start(now);
        s.stop(now + dur + 0.02);
      } catch (_) {}
    }

    playShoot(weaponId) {
      this.unlock();
      if (weaponId === 1) {
        // Sniper cannon + bolt rack
        this._osc(190, 38, 0.28, 'sawtooth', 0.24);
        this._noise(0.30, 1200, 0.55, 0.26, 'lowpass');
        this._noise(0.09, 2800, 1.5, 0.14, 'bandpass');
        this._osc(480, 320, 0.06, 'square', 0.04, 0.28);
        this._osc(620, 740, 0.05, 'triangle', 0.05, 0.36);
      } else if (weaponId === 2) {
        // SMG crisp fast snap
        this._osc(260, 75, 0.07, 'square', 0.09);
        this._noise(0.065, 2200, 1.1, 0.14, 'bandpass');
      } else {
        // Tactical Rifle punch
        this._osc(210, 52, 0.12, 'sawtooth', 0.14);
        this._noise(0.11, 1500, 0.75, 0.19, 'lowpass');
        this._noise(0.04, 3200, 1.4, 0.08, 'highpass');
      }
    }

    playDistantShot(atten = 0.3) {
      const v = Math.max(0.02, Math.min(0.11, atten * 0.11));
      this._noise(0.09, 750, 0.6, v, 'lowpass');
    }

    playHitmarker(isHeadshot = false) {
      this.unlock();
      if (isHeadshot) {
        // Iconic crisp metallic headshot ding!
        this._osc(1568, 1568, 0.18, 'triangle', 0.16);
        this._osc(2349, 2320, 0.22, 'sine', 0.12, 0.008);
        this._noise(0.05, 4200, 2.5, 0.09, 'bandpass');
      } else {
        this._osc(980, 420, 0.045, 'triangle', 0.09);
      }
    }

    playKill(streak = 1) {
      this.unlock();
      const notes = [392, 493.88, 587.33, 698.46, 783.99];
      const f = notes[Math.min(notes.length - 1, Math.max(0, streak - 1))];
      this._osc(f, f * 1.02, 0.32, 'triangle', 0.14);
      this._osc(f * 1.5, f * 1.52, 0.38, 'sine', 0.1, 0.04);
      this._osc(130, 55, 0.22, 'sine', 0.16);
    }

    playReload(done = false) {
      this.unlock();
      if (!done) {
        this._osc(520, 240, 0.07, 'square', 0.05);
        this._noise(0.06, 1800, 2.0, 0.06);
      } else {
        this._osc(360, 680, 0.06, 'square', 0.06);
        this._osc(780, 520, 0.05, 'triangle', 0.07, 0.08);
      }
    }

    playDash() {
      this.unlock();
      this._noise(0.24, 1400, 1.0, 0.16, 'bandpass');
      this._osc(480, 140, 0.18, 'sine', 0.11);
    }

    playSmoke() {
      this.unlock();
      this._osc(280, 120, 0.12, 'triangle', 0.1);
      this._noise(0.42, 950, 0.7, 0.12, 'bandpass', 0.04);
    }

    playHeal() {
      this.unlock();
      this._osc(440, 660, 0.22, 'sine', 0.1);
      this._osc(660, 880, 0.26, 'triangle', 0.08, 0.14);
    }

    playFootstep() {
      this._noise(0.045, 320, 1.0, 0.045, 'lowpass');
    }

    playPickup() {
      this.unlock();
      this._osc(660, 880, 0.08, 'triangle', 0.09);
      this._osc(990, 1180, 0.12, 'sine', 0.08, 0.06);
    }

    playHurt() {
      this.unlock();
      this._osc(160, 52, 0.16, 'sawtooth', 0.14);
      this._noise(0.09, 600, 1.0, 0.1);
    }

    playVictory() {
      this.unlock();
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._osc(f, f, 0.45, 'triangle', 0.12, i * 0.09);
      });
    }

    playClick() {
      this.unlock();
      this._osc(660, 480, 0.05, 'triangle', 0.06);
    }
  }

  window.TacFX = new TacAudio();
})();
