/**
 * Web Audio API sound effects & ambient alpine wind engine for Glacier Bellows.
 * Synthesizes all audio procedurally so no external media files are required.
 */
(function (global) {
  class GlacierAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.ambientGain = null;
      this.started = false;
    }

    unlock() {
      if (this.started) {
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume();
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.started = true;
      this.startAmbientWind();
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.ambientGain && this.ctx) {
        this.ambientGain.gain.setTargetAtTime(this.muted ? 0 : 0.035, this.ctx.currentTime, 0.08);
      }
      return this.muted;
    }

    startAmbientWind() {
      if (!this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const bufferSize = sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 340;
      filter.Q.value = 1.2;

      const gain = this.ctx.createGain();
      gain.gain.value = this.muted ? 0 : 0.035;
      this.ambientGain = gain;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start();
    }

    playTone(freq, duration, type = "sine", volume = 0.09, slideTo = null) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
      }

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playMove() {
      this.playTone(220, 0.06, "triangle", 0.04, 150);
    }

    playRotate() {
      this.playTone(520, 0.08, "square", 0.045, 680);
    }

    playBellowsGust(pressure = 60) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const dur = 0.22 + (pressure / 100) * 0.18;
      const bufferSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(280 + pressure * 6, now);
      filter.frequency.exponentialRampToValueAtTime(900 + pressure * 8, now + dur);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11 + (pressure / 100) * 0.08, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    }

    playForgeHeat() {
      this.playTone(440, 0.18, "triangle", 0.06, 660);
    }

    playCorniceCrack() {
      this.playTone(130, 0.28, "sawtooth", 0.07, 52);
    }

    playWin() {
      this.playTone(523.25, 0.16, "triangle", 0.08);
      setTimeout(() => this.playTone(659.25, 0.16, "triangle", 0.08), 110);
      setTimeout(() => this.playTone(783.99, 0.28, "triangle", 0.09), 220);
    }

    playFail() {
      this.playTone(260, 0.22, "sawtooth", 0.06, 180);
      setTimeout(() => this.playTone(180, 0.3, "sawtooth", 0.06, 120), 180);
    }
  }

  global.GlacierAudio = new GlacierAudio();
})(window);
