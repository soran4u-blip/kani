import { Platform } from 'react-native';

export interface SoundscapeOptions {
  night: boolean;
  hasCampfire: boolean;
}

class ValleySoundscape {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private campfireGain: GainNode | null = null;
  private lfo: OscillatorNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private crackleTimer: ReturnType<typeof setInterval> | null = null;
  private cricketTimer: ReturnType<typeof setInterval> | null = null;
  private opts: SoundscapeOptions = { night: false, hasCampfire: false };
  private running = false;

  private ensureContext(): AudioContext | null {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    return this.ctx;
  }

  start(opts: SoundscapeOptions): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.opts = opts;
    if (this.running) {
      this.update(opts);
      return true;
    }

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.8);
    master.connect(ctx.destination);
    this.master = master;

    // 3-second soft pink noise buffer for mountain breeze & stream shimmer
    const sampleRate = ctx.sampleRate;
    const len = sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.04) * 0.25;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 0.7;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.42;

    noise.connect(filter);
    filter.connect(breezeGain);
    breezeGain.connect(master);

    noise.start();
    lfo.start();
    this.noiseSource = noise;
    this.lfo = lfo;
    this.breezeGain = breezeGain;

    // Subtle campfire crackle gain bus
    const campfireGain = ctx.createGain();
    campfireGain.gain.value = opts.hasCampfire ? 0.26 : 0;
    campfireGain.connect(master);
    this.campfireGain = campfireGain;

    this.crackleTimer = setInterval(() => {
      if (!this.opts.hasCampfire || !this.ctx || !this.campfireGain) return;
      if (Math.random() > 0.65) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(900 + Math.random() * 1100, now);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(g);
      g.connect(this.campfireGain);
      osc.start(now);
      osc.stop(now + 0.05);
    }, 260);

    this.cricketTimer = setInterval(() => {
      if (!this.opts.night || !this.ctx || !this.master) return;
      if (Math.random() > 0.55) return;
      const now = this.ctx.currentTime;
      for (let pulse = 0; pulse < 3; pulse++) {
        const start = now + pulse * 0.065;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(3950, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.025, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
        osc.connect(g);
        g.connect(this.master);
        osc.start(start);
        osc.stop(start + 0.05);
      }
    }, 1800);

    this.running = true;
    return true;
  }

  update(opts: SoundscapeOptions) {
    this.opts = opts;
    if (this.campfireGain && this.ctx) {
      this.campfireGain.gain.setTargetAtTime(opts.hasCampfire ? 0.26 : 0, this.ctx.currentTime, 0.2);
    }
  }

  stop() {
    this.running = false;
    if (this.crackleTimer) {
      clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.cricketTimer) {
      clearInterval(this.cricketTimer);
      this.cricketTimer = null;
    }
    try {
      this.noiseSource?.stop();
    } catch {
      // already stopped
    }
    try {
      this.lfo?.stop();
    } catch {
      // already stopped
    }
    this.noiseSource = null;
    this.lfo = null;
    this.master?.disconnect();
    this.master = null;
    this.breezeGain = null;
    this.campfireGain = null;
  }

  playChime(kind: 'spirit' | 'prop' | 'ritual') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes =
      kind === 'ritual' ? [523.25, 659.25, 783.99] : kind === 'prop' ? [440, 587.33] : [523.25, 783.99];
    notes.forEach((freq, i) => {
      const start = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }
}

export const valleySoundscape = new ValleySoundscape();
