// Crimson Derby — every sound is synthesized with WebAudio at play time.
// No audio files, no network: the game ships silent files and makes its own
// whistle, kick thump, pass click and crowd cheer.

export function createSoundKit() {
  const kit = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        try {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          this.ctx = new Ctor();
        } catch {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type, gain, when = 0, slideTo = 0) {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      amp.gain.setValueAtTime(gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    noise(dur, gain, when = 0, lowpass = 1200) {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t0 = ctx.currentTime + when;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(amp).connect(ctx.destination);
      src.start(t0);
    },
    kick(power = 1) {
      this.tone(150, 0.09, 'sine', 0.5 * power, 0, 55);
      this.noise(0.05, 0.18 * power, 0, 900);
    },
    pass() {
      this.tone(320, 0.06, 'triangle', 0.22, 0, 210);
    },
    click() {
      this.tone(660, 0.05, 'square', 0.08);
    },
    whistle(blasts = 1) {
      for (let i = 0; i < blasts; i++) {
        this.tone(2350, 0.32, 'square', 0.1, i * 0.42);
        this.tone(2480, 0.32, 'sine', 0.06, i * 0.42);
      }
    },
    cheer() {
      this.noise(1.4, 0.5, 0, 1800);
      this.noise(1.1, 0.35, 0.15, 2600);
      this.tone(523, 0.18, 'triangle', 0.12, 0.05);
      this.tone(659, 0.18, 'triangle', 0.12, 0.2);
      this.tone(784, 0.3, 'triangle', 0.14, 0.35);
    },
    groan() {
      this.noise(0.7, 0.2, 0, 700);
    },
  };
  return kit;
}
