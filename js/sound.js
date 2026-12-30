// Все звуки синтезируются, файлов нет. До первого касания браузер звук не даёт.
let AC = null, MG = null;
const snd = {
  vol: .7,
  init() { try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); MG = AC.createGain(); MG.gain.value = this.vol; MG.connect(AC.destination); } if (AC.state !== 'running') AC.resume(); } catch (e) { } },
  setVol(v) { this.vol = v; if (MG) MG.gain.value = v; },
  t(f, d = .15, v = .12, ty = 'sine', at = 0) {
    if (!AC || AC.state !== 'running' || !this.vol) return;
    const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + at; o.type = ty; o.frequency.value = f;
    g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .008); g.gain.exponentialRampToValueAtTime(.0001, n + d);
    o.connect(g).connect(MG); o.start(n); o.stop(n + d + .05);
  },
  noise(d = .4, v = .1, f = 900, at = 0) {
    if (!AC || AC.state !== 'running' || !this.vol) return;
    const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++)x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2;
    const s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; l.type = 'lowpass'; l.frequency.value = f; g.gain.value = v; s.connect(l).connect(g).connect(MG); s.start(AC.currentTime + at);
  },
  move() { this.t(880, .05, .04, 'triangle'); },
  in() { this.t(660, .12, .07); this.t(990, .1, .05, 'sine', .06); },
  go() { [392, 523, 659].forEach((f, i) => this.t(f, .3, .09, 'triangle', i * .09)); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.t(f, .5, .1, 'triangle', i * .12)); },
  bad() { this.t(150, .4, .1, 'sawtooth'); },
  ice() { [2100, 2600, 1800, 3100].forEach((f, i) => this.t(f, .25, .04, 'sine', i * .05)); this.noise(.5, .08, 4000); },
  tick() { this.t(1500, .04, .05, 'square'); },
  part() { this.noise(.12, .3, 500); [262, 330, 392, 523, 659].forEach((f, i) => this.t(f, .7, .08, 'triangle', .1 + i * .1)); },
  boom() { this.noise(.9, .28, 420); this.noise(.5, .05, 5000, .15); },
  bell() { [[220, 3.4, .24], [440, 2.4, .1], [523, 1.9, .07], [659, 1.4, .04], [1108, 1.1, .04]].forEach(a => this.t(a[0], a[1], a[2])); }
};
