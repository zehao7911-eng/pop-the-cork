// Fully synthesized Web Audio: swing-jazz party loop, cork clicks, POP, fizz, fireworks, Auld Lang Syne finale.
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class PartyAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicStarted = false;
    this.tension = 0;
    this.nextBeatTime = 0;
    this.beat = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const c = this.ctx;
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -14;
      this.comp.ratio.value = 4;
      this.master = c.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.comp);
      this.comp.connect(c.destination);
      this.musicFilter = c.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 16000;
      this.musicBus = c.createGain();
      this.musicBus.gain.value = 0.3;
      this.musicBus.connect(this.musicFilter);
      this.musicFilter.connect(this.master);
      this.sfx = c.createGain();
      this.sfx.gain.value = 0.95;
      this.sfx.connect(this.master);
      const len = c.sampleRate * 2;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.03);
    return this.muted;
  }

  _tone(freq, t, dur, { type = 'sine', gain = 0.2, attack = 0.005, dest = null, glide = null, detune = 0 } = {}) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, glide), t + dur);
    o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }

  _noise(t, dur, { type = 'bandpass', freq = 1000, q = 1, gain = 0.2, attack = 0.002, dest = null, sweepTo = null } = {}) {
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(dest || this.sfx);
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.05);
  }

  // ---------- Swing party loop ----------
  startMusic() {
    if (!this.ctx || this.musicStarted) return;
    this.musicStarted = true;
    this.nextBeatTime = this.ctx.currentTime + 0.1;
    this.beat = 0;
    this.timer = setInterval(() => this._schedule(), 40);
  }

  _schedule() {
    const c = this.ctx;
    const spb = 60 / 118;
    const prog = [
      { bass: [48, 52, 55, 57], chord: [60, 64, 67, 71] },
      { bass: [45, 49, 52, 55], chord: [61, 64, 67, 69] },
      { bass: [50, 53, 57, 60], chord: [62, 65, 69, 72] },
      { bass: [43, 47, 50, 53], chord: [59, 62, 65, 67] },
    ];
    while (this.nextBeatTime < c.currentTime + 0.2) {
      const t = this.nextBeatTime;
      const bar = Math.floor(this.beat / 4) % 4;
      const b = this.beat % 4;
      const ch = prog[bar];
      const bus = this.musicBus;
      // Walking bass
      this._tone(NOTE(ch.bass[b]), t, spb * 0.9, { type: 'triangle', gain: 0.5, attack: 0.01, dest: bus });
      // Ride cymbal with swung skip note
      this._noise(t, 0.12, { type: 'highpass', freq: 7000, gain: 0.07, dest: bus });
      if (b === 1 || b === 3) {
        this._noise(t + spb * 0.66, 0.08, { type: 'highpass', freq: 7500, gain: 0.05, dest: bus });
        this._noise(t, 0.18, { type: 'bandpass', freq: 1800, q: 0.7, gain: 0.06, dest: bus });
        // Piano comp
        ch.chord.forEach((n, i) => this._tone(NOTE(n), t + i * 0.006, 0.42, { type: 'sine', gain: 0.075, attack: 0.008, dest: bus }));
      }
      if (b === 3 && Math.random() < 0.5) {
        ch.chord.forEach((n) => this._tone(NOTE(n), t + spb * 0.66, 0.28, { type: 'sine', gain: 0.05, dest: bus }));
      }
      // Celesta sparkle
      if (b === 0 && Math.random() < 0.6) {
        const n = ch.chord[Math.floor(Math.random() * 4)] + 24;
        this._tone(NOTE(n), t, 0.7, { type: 'sine', gain: 0.045, dest: bus });
        this._tone(NOTE(n) * 2.01, t, 0.35, { type: 'sine', gain: 0.015, dest: bus });
      }
      // Heartbeat under tension
      if (this.tension > 0.45) {
        const hg = Math.min(0.55, (this.tension - 0.4) * 0.9);
        this._tone(58, t, 0.16, { type: 'sine', gain: hg, glide: 40, dest: this.sfx });
        this._tone(52, t + 0.17, 0.14, { type: 'sine', gain: hg * 0.7, glide: 38, dest: this.sfx });
      }
      this.nextBeatTime += spb;
      this.beat++;
    }
  }

  setTension(v) {
    this.tension = v;
    if (!this.ctx) return;
    const f = 16000 - Math.min(1, v) * 14200;
    this.musicFilter.frequency.setTargetAtTime(Math.max(900, f), this.ctx.currentTime, 0.15);
  }

  duckMusic(amount = 0.25, dur = 1.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(t);
    this.musicBus.gain.setTargetAtTime(0.3 * amount, t, 0.03);
    this.musicBus.gain.setTargetAtTime(0.3, t + dur, 0.4);
  }

  // ---------- SFX ----------
  click(ratio) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.035, { type: 'bandpass', freq: 2600, q: 3, gain: 0.45 });
    this._tone(190 + ratio * 60, t, 0.06, { type: 'sine', gain: 0.32 });
    // Wire & cork creak rising with pressure
    const c = this.ctx;
    const o = c.createOscillator();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(110 + ratio * 280, t);
    o.frequency.exponentialRampToValueAtTime(80 + ratio * 200, t + 0.14);
    f.type = 'bandpass';
    f.frequency.value = 900 + ratio * 900;
    f.Q.value = 7;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12 + ratio * 0.1, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(f);
    f.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + 0.2);
  }

  pop() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.14, { type: 'lowpass', freq: 3800, gain: 1.0, attack: 0.001 });
    this._tone(140, t, 0.3, { type: 'sine', gain: 0.95, glide: 42, attack: 0.002 });
    this._tone(1900, t, 0.09, { type: 'sine', gain: 0.25, glide: 800 });
    // Fizz hiss
    this._noise(t + 0.03, 1.9, { type: 'highpass', freq: 3200, gain: 0.3, attack: 0.02 });
    for (let i = 0; i < 26; i++) {
      this._tone(2500 + Math.random() * 3500, t + 0.05 + Math.random() * 1.4, 0.02, { type: 'sine', gain: 0.05 });
    }
    this.duckMusic(0.15, 1.4);
  }

  splash() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.5, { type: 'lowpass', freq: 1400, gain: 0.55, sweepTo: 500 });
  }

  glassBreak() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.05;
    this._noise(t, 0.18, { type: 'highpass', freq: 5000, gain: 0.3 });
    for (let i = 0; i < 7; i++) {
      this._tone(3000 + Math.random() * 3500, t + Math.random() * 0.12, 0.25, { type: 'sine', gain: 0.07 });
    }
  }

  clink() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [2637, 3520, 4186].forEach((f, i) => this._tone(f, t + i * 0.004, 0.75, { type: 'sine', gain: 0.12 - i * 0.025 }));
    [2793, 3729].forEach((f) => this._tone(f, t + 0.11, 0.6, { type: 'sine', gain: 0.07 }));
  }

  whoosh() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.6, { type: 'bandpass', freq: 400, q: 1.5, gain: 0.35, sweepTo: 2600, attack: 0.08 });
  }

  listen() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [0, 0.55].forEach((d) => {
      this._tone(70, t + d, 0.16, { type: 'sine', gain: 0.55, glide: 45 });
      this._tone(62, t + d + 0.18, 0.14, { type: 'sine', gain: 0.4, glide: 42 });
    });
    this._noise(t, 1.0, { type: 'lowpass', freq: 500, gain: 0.08 });
  }

  verdict(isPop) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (isPop) {
      this._tone(220, t, 0.35, { type: 'square', gain: 0.08 });
      this._tone(207, t + 0.18, 0.4, { type: 'square', gain: 0.08 });
    } else {
      this._tone(NOTE(76), t, 0.25, { type: 'triangle', gain: 0.12 });
      this._tone(NOTE(83), t + 0.1, 0.35, { type: 'triangle', gain: 0.12 });
    }
  }

  dare() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 14; i++) this._noise(t + i * 0.04, 0.05, { type: 'bandpass', freq: 1300, q: 1, gain: 0.12 + i * 0.012 });
    this._noise(t + 0.6, 0.3, { type: 'bandpass', freq: 900, gain: 0.4 });
    this._tone(98, t + 0.6, 0.4, { type: 'sine', gain: 0.5, glide: 60 });
  }

  propGain() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [72, 76, 79, 84].forEach((n, i) => this._tone(NOTE(n), t + i * 0.07, 0.4, { type: 'triangle', gain: 0.13 }));
  }

  partyHorn() {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime + 0.05;
    const o = c.createOscillator();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    const lfo = c.createOscillator();
    const lg = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(320, t);
    o.frequency.linearRampToValueAtTime(380, t + 0.6);
    lfo.frequency.value = 14;
    lg.gain.value = 12;
    lfo.connect(lg);
    lg.connect(o.frequency);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(600, t);
    f.frequency.linearRampToValueAtTime(2600, t + 0.3);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.05);
    g.gain.setValueAtTime(0.14, t + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    o.connect(f);
    f.connect(g);
    g.connect(this.sfx);
    o.start(t);
    lfo.start(t);
    o.stop(t + 0.8);
    lfo.stop(t + 0.8);
  }

  laugh(pitch = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.1;
    for (let i = 0; i < 4; i++) {
      this._tone(420 * pitch * (1 - i * 0.06), t + i * 0.13, 0.09, { type: 'square', gain: 0.045 });
    }
  }

  trombone() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.2;
    [[58, 0.32], [57, 0.32], [56, 0.32], [55, 1.0]].reduce((acc, [n, d]) => {
      this._tone(NOTE(n), acc, d, { type: 'sawtooth', gain: 0.09, attack: 0.04 });
      return acc + d;
    }, t);
  }

  tick() {
    if (!this.ctx) return;
    this._tone(1400, this.ctx.currentTime, 0.04, { type: 'sine', gain: 0.08 });
  }

  hiss(intensity = 0.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.24, { type: 'highpass', freq: 3800, gain: 0.14 + intensity * 0.16, sweepTo: 6500, attack: 0.01 });
  }

  chargePulse(step) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const freq = 320 + step * 110;
    this._tone(freq, t, 0.08, { type: 'triangle', gain: 0.09, glide: freq * 1.18 });
  }

  coinTick(idx = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [79, 81, 83, 84, 86, 88, 91, 93, 96];
    const n = notes[Math.min(notes.length - 1, idx)];
    this._tone(NOTE(n), t, 0.18, { type: 'sine', gain: 0.11, attack: 0.003 });
    this._tone(NOTE(n + 12), t, 0.1, { type: 'triangle', gain: 0.04, attack: 0.003 });
  }

  jackpot() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => {
      this._tone(NOTE(n), t + i * 0.045, 0.45, { type: 'triangle', gain: 0.13, attack: 0.006 });
    });
    [48, 55, 60].forEach((n) => {
      this._tone(NOTE(n), t + 0.12, 0.55, { type: 'sawtooth', gain: 0.045, attack: 0.02 });
    });
  }

  chime() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [67, 72].forEach((n, i) => this._tone(NOTE(n), t + i * 0.18, 0.9, { type: 'sine', gain: 0.12 }));
  }

  countdownBeep(final = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (final) {
      [1, 2.76, 5.4, 8.93].forEach((m, i) => this._tone(196 * m, t, 2.6 - i * 0.4, { type: 'sine', gain: 0.22 / (i + 1) }));
    } else {
      this._tone(880, t, 0.18, { type: 'sine', gain: 0.18 });
    }
  }

  fireworkBoom(v = 0.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.15;
    this._tone(80, t, 0.5, { type: 'sine', gain: 0.35 * v, glide: 40 });
    this._noise(t, 0.4, { type: 'lowpass', freq: 600, gain: 0.25 * v });
    for (let i = 0; i < 8; i++) this._noise(t + 0.25 + Math.random() * 0.5, 0.03, { type: 'highpass', freq: 4000, gain: 0.12 * v });
  }

  auldLangSyne() {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + 0.2;
    const q = 0.42;
    const mel = [[60, 1], [65, 1.5], [64, 0.5], [65, 1], [69, 1], [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [65, 0.5], [69, 1], [72, 1], [74, 3]];
    let t = t0;
    mel.forEach(([n, d]) => {
      this._tone(NOTE(n + 12), t, d * q + 0.4, { type: 'sine', gain: 0.17 });
      this._tone(NOTE(n + 24), t, d * q * 0.8, { type: 'sine', gain: 0.04 });
      this._tone(NOTE(n), t, d * q + 0.2, { type: 'triangle', gain: 0.06 });
      t += d * q;
    });
    [[53, 57, 60], [48, 52, 55], [53, 57, 60], [46, 50, 53]].forEach((ch, i) => {
      ch.forEach((n) => this._tone(NOTE(n), t0 + i * q * 4, q * 4, { type: 'sine', gain: 0.05, attack: 0.1 }));
    });
  }
}
