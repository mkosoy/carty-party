// Tiny WebAudio sound effects — camera shutter, vinyl scratch, pickup chime.
function ac() {
  if (!window.__ac) window.__ac = new (window.AudioContext || window.webkitAudioContext)();
  if (window.__ac.state === 'suspended') window.__ac.resume().catch(() => {});
  return window.__ac;
}

export function sfxCamera() {
  const AC = ac();
  const t = AC.currentTime;
  // shutter: two quick noise clicks
  for (const dt of [0, 0.07]) {
    const len = 0.03;
    const buf = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = AC.createBufferSource();
    src.buffer = buf;
    const f = AC.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 1.2;
    const g = AC.createGain();
    g.gain.value = 0.5;
    src.connect(f); f.connect(g); g.connect(AC.destination);
    src.start(t + dt);
  }
}

export function sfxVinyl() {
  const AC = ac();
  const t = AC.currentTime;
  // scratch: noise sweep down-up through bandpass
  const len = 0.35;
  const buf = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
  const src = AC.createBufferSource();
  src.buffer = buf;
  const f = AC.createBiquadFilter();
  f.type = 'bandpass'; f.Q.value = 2.5;
  f.frequency.setValueAtTime(2600, t);
  f.frequency.exponentialRampToValueAtTime(700, t + 0.15);
  f.frequency.exponentialRampToValueAtTime(2400, t + 0.33);
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  src.connect(f); f.connect(g); g.connect(AC.destination);
  src.start(t); src.stop(t + len);
}

export function sfxChime() {
  const AC = ac();
  const t = AC.currentTime;
  for (const [fq, dt] of [[880, 0], [1320, 0.09]]) {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine';
    o.frequency.value = fq;
    g.gain.setValueAtTime(0.0001, t + dt);
    g.gain.exponentialRampToValueAtTime(0.22, t + dt + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.5);
    o.connect(g); g.connect(AC.destination);
    o.start(t + dt); o.stop(t + dt + 0.55);
  }
}

export function sfxStep(running = false) {
  const AC = ac();
  const t = AC.currentTime;
  const len = 0.05;
  const buf = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
  const src = AC.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = 0.85 + Math.random() * 0.35; // no two steps identical
  const f = AC.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = (running ? 480 : 380) * (0.9 + Math.random() * 0.25);
  const g = AC.createGain();
  g.gain.value = 0.09 + Math.random() * 0.05;
  src.connect(f); f.connect(g); g.connect(AC.destination);
  src.start(t);
}

export function sfxBlade(braking, speed) {
  if (!window.AudioContext && !window.webkitAudioContext) return;
  const audio = ac();
  const now = audio.currentTime;
  const duration = braking ? .32 : .17;
  const noise = audio.createBuffer(1, audio.sampleRate*duration, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i=0;i<samples.length;i++) samples[i] = 2*Math.random()-1;
  const source = audio.createBufferSource();
  source.buffer = noise;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(braking ? 3400 : 1800, now);
  filter.frequency.exponentialRampToValueAtTime(720, now+duration);
  const volume = audio.createGain();
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime((braking ? .11 : .042)*Math.min(speed/4,1), now+.025);
  volume.gain.exponentialRampToValueAtTime(.0001, now+duration);
  source.connect(filter).connect(volume).connect(audio.destination);
  source.start(now);
}

export function sfxCrash() {
  const AC = ac();
  const t = AC.currentTime;
  // thud: low noise burst + frequency drop
  const len = 0.25;
  const buf = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.6);
  const src = AC.createBufferSource();
  src.buffer = buf;
  const f = AC.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(400, t);
  f.frequency.exponentialRampToValueAtTime(90, t + len);
  const g = AC.createGain();
  g.gain.value = 0.5;
  src.connect(f); f.connect(g); g.connect(AC.destination);
  src.start(t);
  // metal clank harmonic
  const o = AC.createOscillator();
  o.type = 'square';
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(60, t + 0.2);
  const og = AC.createGain();
  og.gain.setValueAtTime(0.12, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(og); og.connect(AC.destination);
  o.start(t); o.stop(t + 0.24);
}

export function sfxGobble() {
  const AC = ac();
  const t = AC.currentTime;
  // turkey gobble: rapid warbling bursts — pitch wobbles fast
  const o = AC.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(320, t);
  const g = AC.createGain();
  g.gain.value = 0;
  const f = AC.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 1400;
  o.connect(f); f.connect(g); g.connect(AC.destination);
  // warble via LFO on frequency
  const lfo = AC.createOscillator();
  lfo.frequency.value = 28;
  const lfoG = AC.createGain();
  lfoG.gain.value = 90;
  lfo.connect(lfoG); lfoG.connect(o.frequency);
  o.start(t); lfo.start(t);
  g.gain.setValueAtTime(0.16, t);
  g.gain.setValueAtTime(0.16, t + 0.28);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  o.stop(t + 0.42); lfo.stop(t + 0.42);
}

export function sfxBoost() {
  const AC = ac();
  const t = AC.currentTime;
  // speed boost: rising whoosh
  const o = AC.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(300, t);
  o.frequency.exponentialRampToValueAtTime(900, t + 0.28);
  const g = AC.createGain();
  g.gain.setValueAtTime(0.14, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
  o.connect(g); g.connect(AC.destination);
  o.start(t); o.stop(t + 0.34);
}

// car horn: two-tone detuned square blare, 0.35s
export function sfxHorn() {
  const ctx = ac();
  const t = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t);
  master.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
  master.gain.setValueAtTime(0.09, t + 0.28);
  master.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  master.connect(ctx.destination);
  for (const f of [370, 463]) {
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = f;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    o.connect(lp); lp.connect(master);
    o.start(t); o.stop(t + 0.4);
  }
}

// snowball splat: soft noise thump
export function sfxSplat() {
  const ctx = ac();
  const t = ctx.currentTime;
  const len = ctx.sampleRate * 0.18;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 900;
  const g = ctx.createGain();
  g.gain.value = 0.35;
  src.connect(lp); lp.connect(g); g.connect(ctx.destination);
  src.start(t);
}

// positional loop helper: a noise/tone loop whose volume scales by inverse
// distance to a world point. call .update(px, pz) each frame with player pos.
export function positionalLoop({ freq = 200, type = 'noise', x = 0, z = 0, maxDist = 8, gain = 0.2, rate = 2 }) {
  const ctx = ac();
  const g = ctx.createGain();
  g.gain.value = 0;
  let src;
  if (type === 'noise') {
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(Math.random(), rate);
    src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = freq;
    src.connect(lp).connect(g);
  } else {
    src = ctx.createOscillator();
    src.type = type;
    src.frequency.value = freq;
    src.connect(g);
  }
  g.connect(ac().destination);
  src.start();
  const api = {
    x, z, maxDist, gain,
    update(px, pz) {
      const d = Math.hypot(px - this.x, pz - this.z);
      const v = Math.max(0, 1 - d / this.maxDist);
      g.gain.value = v * v * this.gain;
    },
    stop() { try { src.stop(); } catch {} try { g.disconnect(); } catch {} }
  };
  if (typeof window !== 'undefined') {
    if (!window.__activeLoops) window.__activeLoops = [];
    window.__activeLoops.push(api);
  }
  return api;
}

export function sfxBuzz() {
  const AC = ac();
  const t = AC.currentTime;
  for (const dt of [0, 0.14]) {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine';
    o.frequency.value = 175;
    g.gain.setValueAtTime(0.0001, t + dt);
    g.gain.exponentialRampToValueAtTime(0.3, t + dt + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.1);
    o.connect(g); g.connect(AC.destination);
    o.start(t + dt); o.stop(t + dt + 0.12);
  }
}
if (typeof window !== 'undefined') window.__sfxBuzz = sfxBuzz;
