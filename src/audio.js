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
    this.barkBuffers = [null, null];
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.connect(this.ctx.destination);
        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.muted ? 0 : 0.85;
        this.bgmGain.connect(comp);
        this.preloadBarkBuffers();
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

  async preloadBarkBuffers() {
    if (!this.ctx) return;
    for (let i = 0; i < BARK_FILES.length; i++) {
      try {
        const res = await fetch(BARK_FILES[i]);
        const arr = await res.arrayBuffer();
        this.barkBuffers[i] = await this.ctx.decodeAudioData(arr);
      } catch {
        // Fallback to HTMLAudioElement if decode fails
      }
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.08);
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
    const intervalMs = isPark ? 270 : 520;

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
    if (step % 4 === 0) {
      const chord = LIVING_CHORDS[Math.floor(step / 4) % LIVING_CHORDS.length];
      for (const freq of chord) {
        this.triggerNote(freq, now, 1.9, 0.26, 'sine', 1500);
      }
    }
    const mel = LIVING_MELODY[step];
    if (mel) {
      this.triggerNote(mel, now, 0.9, 0.19, 'triangle', 1800);
    }
  }

  playParkStep(step) {
    const now = this.ctx.currentTime;
    const chord = PARK_CHORDS[Math.floor(step / 4) % PARK_CHORDS.length];
    const arpFreq = chord[step % chord.length];
    this.triggerNote(arpFreq, now, 0.25, 0.27, 'triangle', 2600);

    if (step % 4 === 0) {
      this.triggerNote(chord[0] / 2, now, 0.45, 0.29, 'sine', 1000);
    }
    const mel = PARK_MELODY[step];
    if (mel && step % 2 === 0) {
      this.triggerNote(mel, now, 0.3, 0.24, 'sine', 3000);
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

    const buf = this.barkBuffers[idx];
    if (buf && this.ctx) {
      const src = this.ctx.createBufferSource();
      const g = this.ctx.createGain();
      src.buffer = buf;
      g.gain.value = 0.28; // 調小原叫聲，避免嚇到使用者
      src.connect(g);
      g.connect(this.ctx.destination);
      src.start();
      return;
    }

    const audio = new Audio(BARK_FILES[idx]);
    audio.volume = 0.28;
    audio.play().catch(() => {});
  }

  /**
   * 吃東西時的叫聲：比原本叫聲高亢 (playbackRate ~1.38)，音量較小，只叫 1~2 聲
   */
  playEatBark(count = 1) {
    if (this.muted || !this.unlocked) return;
    const n = Math.min(2, Math.max(1, count));
    for (let i = 0; i < n; i++) {
      const delayMs = i * 420;
      setTimeout(() => {
        if (this.muted) return;
        const buf = this.barkBuffers[0];
        if (buf && this.ctx) {
          const src = this.ctx.createBufferSource();
          const g = this.ctx.createGain();
          src.buffer = buf;
          src.playbackRate.value = 1.38 + i * 0.05; // 高亢音高
          g.gain.value = 0.18; // 小聲一點
          src.connect(g);
          g.connect(this.ctx.destination);
          src.start();
          return;
        }
        const audio = new Audio(BARK_FILES[0]);
        audio.volume = 0.18;
        audio.playbackRate = 1.38;
        audio.preservesPitch = false;
        audio.play().catch(() => {});
      }, delayMs);
    }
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
