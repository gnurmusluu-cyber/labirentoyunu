/**
 * ============================================================================
 * WEB AUDIO API SES MOTORU (Harici ses dosyası gerektirmez)
 * ============================================================================
 * Siber-Neon & Modern Arcade temasına uygun, tarayıcıda gerçek zamanlı
 * sentezlenen oyun efektleri.
 */
(function () {
  const MUTE_STORAGE_KEY = "veri_labirenti_muted_v1";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = this._loadMuteState();
      this._lastMoveTime = 0;
    }

    _loadMuteState() {
      try {
        return localStorage.getItem(MUTE_STORAGE_KEY) === "true";
      } catch (_) {
        return false;
      }
    }

    _ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    unlock() {
      if (!this.muted) {
        this._ensureContext();
      }
    }

    isMuted() {
      return this.muted;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      try {
        localStorage.setItem(MUTE_STORAGE_KEY, String(this.muted));
      } catch (_) {}
      if (!this.muted) {
        this._ensureContext();
        this.playClick();
      }
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    /**
     * Temel osilatör notası çalar
     */
    _tone({
      freq = 440,
      endFreq = null,
      type = "sine",
      duration = 0.12,
      delay = 0,
      volume = 0.14
    }) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    /**
     * Kısa beyaz gürültü (parlama / çarpma dokusu)
     */
    _noise({ duration = 0.12, delay = 0, volume = 0.08, filterFreq = 1200 }) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(filterFreq, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      source.start(now);
      source.stop(now + duration + 0.01);
    }

    /** Hafif arayüz tıklama sesi */
    playClick() {
      this._tone({ freq: 680, endFreq: 920, type: "triangle", duration: 0.055, volume: 0.08 });
    }

    /** Labirentte hareket ederken hafif dijital adım sesi */
    playMove() {
      const nowMs = performance.now();
      if (nowMs - this._lastMoveTime < 155) return;
      this._lastMoveTime = nowMs;
      this._tone({ freq: 240, endFreq: 310, type: "sine", duration: 0.04, volume: 0.032 });
    }

    /** Doğru veri türü portalına giriş (parlak neon arpej) */
    playCorrect() {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
      notes.forEach((f, idx) => {
        this._tone({
          freq: f,
          type: idx === notes.length - 1 ? "triangle" : "sine",
          duration: idx === notes.length - 1 ? 0.28 : 0.11,
          delay: idx * 0.055,
          volume: 0.14
        });
      });
      this._noise({ duration: 0.09, delay: 0.05, volume: 0.035, filterFreq: 3200 });
    }

    /** Yanlış portala giriş */
    playWrong() {
      this._tone({ freq: 280, endFreq: 130, type: "sawtooth", duration: 0.22, delay: 0, volume: 0.13 });
      this._tone({ freq: 200, endFreq: 95, type: "square", duration: 0.26, delay: 0.11, volume: 0.11 });
      this._noise({ duration: 0.16, delay: 0, volume: 0.07, filterFreq: 600 });
    }

    /** Hata Virüsüne (Bug) çarpma */
    playEnemyHit() {
      this._tone({ freq: 420, endFreq: 75, type: "sawtooth", duration: 0.28, delay: 0, volume: 0.16 });
      this._tone({ freq: 180, endFreq: 55, type: "square", duration: 0.3, delay: 0.06, volume: 0.13 });
      this._noise({ duration: 0.2, delay: 0, volume: 0.1, filterFreq: 480 });
    }

    /** Seviye / tempo artışı (yeni virüs veya aşama) */
    playLevelUp() {
      const seq = [440, 554.37, 659.25, 880, 1108.73];
      seq.forEach((f, i) => {
        this._tone({
          freq: f,
          type: "triangle",
          duration: 0.16,
          delay: i * 0.06,
          volume: 0.12
        });
      });
    }

    /** Tüm soruları tamamlama / Kazanma fanfarı */
    playVictory() {
      const melody = [
        { f: 523.25, d: 0.12, t: 0.0 },   // C5
        { f: 659.25, d: 0.12, t: 0.11 },  // E5
        { f: 783.99, d: 0.12, t: 0.22 },  // G5
        { f: 1046.5, d: 0.24, t: 0.34 },  // C6
        { f: 783.99, d: 0.12, t: 0.56 },  // G5
        { f: 1046.5, d: 0.48, t: 0.69 }   // C6
      ];
      melody.forEach((n) => {
        this._tone({ freq: n.f, type: "triangle", duration: n.d, delay: n.t, volume: 0.15 });
        this._tone({ freq: n.f * 0.5, type: "sine", duration: n.d, delay: n.t, volume: 0.08 });
      });
    }

    /** Canlar bittiğinde Oyun Bitti efekti */
    playGameOver() {
      const notes = [392.0, 349.23, 311.13, 261.63]; // G4 - F4 - Eb4 - C4
      notes.forEach((f, idx) => {
        this._tone({
          freq: f,
          endFreq: idx === notes.length - 1 ? f * 0.88 : null,
          type: "sawtooth",
          duration: idx === notes.length - 1 ? 0.45 : 0.18,
          delay: idx * 0.16,
          volume: 0.11
        });
      });
    }
  }

  window.soundEngine = new SoundEngine();
})();
