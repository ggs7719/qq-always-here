const BARK_FILES = ['./assets/audio/qq-bark-01.mp3', './assets/audio/qq-bark-02.mp3'];

class SoundManager {
  constructor() {
    this.muted = false;
    this.unlocked = false;
    this.ctx = null;
    this.barkIndex = 0;
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx && !this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  isMuted() {
    return this.muted;
  }

  playBark(preferredIndex = null) {
    if (this.muted || !this.unlocked) return;
    const idx =
      preferredIndex !== null
        ? preferredIndex % BARK_FILES.length
        : this.barkIndex++ % BARK_FILES.length;
    const audio = new Audio(BARK_FILES[idx]);
    audio.volume = 0.72;
    audio.play().catch(() => {});
  }

  playSoftTone(freq = 520, duration = 0.09, gainVal = 0.05) {
    if (this.muted || !this.unlocked || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // Ignore audio context errors on restricted browsers
    }
  }
}

export const soundManager = new SoundManager();
