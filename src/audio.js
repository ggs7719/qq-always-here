const BARK_FILES = ['./assets/audio/qq-bark-01.mp3', './assets/audio/qq-bark-02.mp3'];

// 客廳：慵懶緩慢的 Fmaj7 -> Em7 -> Dm7 -> Cmaj7 和弦與零星柔音
const LIVING_CHORDS = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [164.81, 196.0, 246.94, 293.66], // Em7
  [146.83, 174.61, 220.0, 261.63], // Dm7
  [130.81, 164.81, 196.0, 246.94]  // Cmaj7
];
const LIVING_MELODY = [523.25, null, 440.0, null, 392.0, null, 329.63, null, 349.23, null, 392.0, null, 329.63, null, null, null];

// 公園：輕快明亮的 C -> G -> Am -> F 撥弦與跳躍旋律
const PARK_CHORDS = [
  [261.63, 329.63, 392.0], // C
  [196.0, 246.94, 293.66], // G
  [220.0, 261.63, 329.63], // Am
  [174.61, 220.0, 261.63]  // F
];
const PARK_MELODY = [523.25, 587.33, 659.25, 523.25, 783.99, 659.25, 587.33, 523.25, 659.25, 587.33, 523.25, 440.0, 523.25, 587.33, 523.25, null];

class SoundManager {
  constructor() {
    this.muted = false;
    this.unlocked = false;
    this.ctx = null;
    this.bgmGain = null;
    this.bgmScene = 'living';
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.barkIndex = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.muted ? 0 : 0.16;
        this.bgmGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.unlocked = true;
      this.startBgmLoop();
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(this.muted ? 0 : 0.16, this.ctx.currentTime, 0.08);
    }
  }

  isMuted() {
    return this.muted;
  }

  setBgmScene(sceneId) {
    const next = sceneId === 'park' ? 'park' : 'living';
    if (this.bgmScene === next) return;
    this.bgmScene = next;
    this.bgmStep = 0;
    if (this.unlocked) {
      this.startBgmLoop();
    }
  }

  startBgmLoop() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (!this.ctx || !this.bgmGain) return;

    const isPark = this.bgmScene === 'park';
    const intervalMs = isPark ? 270 : 520; // 公園輕快 (270ms)，客廳慵懶緩慢 (520ms)

    const tick = () => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      if (isPark) {
        this.playParkStep(this.bgmStep);
      } else {
        this.playLivingStep(this.bgmStep);
      }
      this.bgmStep = (this.bgmStep + 1) % 16;
    };

    tick();
    this.bgmTimer = setInterval(tick, intervalMs);
  }

  playLivingStep(step) {
    const now = this.ctx.currentTime;
    // 每 4 拍換一個溫暖長和弦
    if (step % 4 === 0) {
      const chord = LIVING_CHORDS[Math.floor(step / 4) % LIVING_CHORDS.length];
      for (const freq of chord) {
        this.triggerNote(freq, now, 1.9, 0.08, 'sine', 780);
      }
    }
    const mel = LIVING_MELODY[step];
    if (mel) {
      this.triggerNote(mel, now, 0.85, 0.045, 'triangle', 1100);
    }
  }

  playParkStep(step) {
    const now = this.ctx.currentTime;
    const chord = PARK_CHORDS[Math.floor(step / 4) % PARK_CHORDS.length];
    // 輕快撥弦分解和弦
    const arpFreq = chord[step % chord.length];
    this.triggerNote(arpFreq, now, 0.24, 0.085, 'triangle', 1800);

    if (step % 4 === 0) {
      this.triggerNote(chord[0] / 2, now, 0.45, 0.09, 'sine', 600);
    }
    const mel = PARK_MELODY[step];
    if (mel && step % 2 === 0) {
      this.triggerNote(mel, now, 0.28, 0.075, 'sine', 2400);
    }
  }

  triggerNote(freq, startTime, duration, peakGain, type = 'sine', filterFreq = 1200) {
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.03);
    } catch {
      // Ignore audio errors
    }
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
