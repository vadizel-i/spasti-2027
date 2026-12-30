// Вся логика вечера. Не знает ни про экран, ни про сеть: получает действия и время, хранит состояние S.
const MIN_PLAYERS = 3, MAX_PLAYERS = 10, OFFLINE_MS = 25000;
const PRICE = { hint: 25, time: 15 };
const EST = { 1: 12, 2: 14, 3: 10, 4: 9, 5: 12 }; // минут на раунд
const LIM = { name: 12, fact: 90, clue: 50, joke: 80, fjoke: 70 };
const TIMED = ph => /^rules$|write|vote|clue|guess|bet|\.q$|hide|\.b$|lock/.test(ph); // на показе ответов часы не торопят
const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const cnt = o => Object.keys(o).length;

class Engine {
  constructor({ state, room, demo, cfg, midnight, now } = {}) {
    this.now = now || (() => Date.now()); this.fx = () => { }; this.dirty = true;
    if (state) { this.S = state; return; }
    this.S = {
      v: 1, room, demo: !!demo, cfg: { len: 'normal', rounds: [1, 2, 3, 4], ...cfg }, P: {}, ord: [], cap: null,
      ph: 'lobby', k: 1, round: 0, T: {}, dur: 0, paused: 0, D: {}, plan: [], pi: -1, done: [], spent: 0,
      facts: [], jokes: [], caught: [], used: { spec: [], quiz: [], joke: [], blitz: [], miss: [] }, midnight: midnight || null, fake: false, toast: null, nid: 1, started: 0
    };
  }

  // ---------- люди ----------
  p(id) { return this.S.P[id]; }
  active(id) { const p = this.p(id); return !!p && !p.rest && (p.bot || this.now() - p.seen < OFFLINE_MS); }
  online(id) { const p = this.p(id); return !!p && (p.bot || this.now() - p.seen < OFFLINE_MS); }
  act() { return this.S.ord.filter(i => this.active(i)); }
  nm(id) { return this.p(id) ? this.p(id).name : '—'; }
  tag(id) { return this.p(id) ? this.p(id).av + ' ' + this.p(id).name : '—'; }
  pair(id) { return this.p(id) ? this.p(id).pair : null; }
  // Если капитан пропал, пульт временно у первого, кто в игре.
  capId() { const c = this.S.cap; if (c && this.online(c) && !this.p(c).bot) return c; return this.S.ord.find(i => !this.p(i).bot && this.active(i)) || c; }
  join(dev, name, av, bot) {
    const S = this.S; name = clean(name, LIM.name); if (!name) return { err: 'Напиши имя' };
    if (S.ord.length >= MAX_PLAYERS) return { err: 'Все 10 мест заняты' };
    if (S.ord.some(i => this.nm(i).toLowerCase() === name.toLowerCase())) return { err: 'Такое имя уже есть. Добавь букву фамилии' };
    const busy = S.ord.map(i => this.p(i).av); if (!AV.includes(av) || busy.includes(av)) av = pick(AV.filter(a => !busy.includes(a)));
    const id = 'p' + S.nid++;
    S.P[id] = { id, name, av, dev, bot: !!bot, rest: false, seen: this.now(), score: 0, pair: null, ms: [], had: [], st: { lied: 0, det: 0, dev: 0, devn: 0, votes: 0, quiz: 0, miss: 0, caught: 0, run: 0 } };
    S.ord.push(id); if (!S.cap || (this.p(S.cap).bot && !bot)) S.cap = id;
    if (S.started) this.refill(id);
    this.fx('join', id); this.dirty = true; return { id };
  }
  claim(dev, id) { const p = this.p(id); if (!p || p.bot || (p.dev !== dev && this.now() - p.seen < 9000)) return { err: 'Этот игрок сейчас в игре на другом телефоне' }; p.dev = dev; p.seen = this.now(); p.rest = false; this.dirty = true; return { id }; }
  kick(id) { const S = this.S; if (S.ph !== 'lobby' || !this.p(id)) return; const q = this.pair(id); if (q) this.p(q).pair = null; delete S.P[id]; S.ord = S.ord.filter(i => i !== id); if (S.cap === id) S.cap = S.ord.find(i => !this.p(i).bot) || S.ord[0] || null; this.dirty = true; }
  touch(dev) { for (const i of this.S.ord) if (this.p(i).dev === dev) { const was = this.online(i); this.p(i).seen = this.now(); if (!was) this.dirty = true; } }
  setPair(a, b) { const P = this.S.P; if (a === b || !P[a]) return; for (const x of [a, b]) if (x && P[x] && P[x].pair) { P[P[x].pair].pair = null; P[x].pair = null; } if (b && P[b]) { P[a].pair = b; P[b].pair = a; } }

  give(id, n, why) { const p = this.p(id); if (!p || !n) return; p.score += n; const g = this.S.D.gain || (this.S.D.gain = {}); g[id] = (g[id] || 0) + n; }
  sum() { return this.S.ord.reduce((a, i) => a + this.p(i).score, 0); }
  pool() { return Math.max(0, this.sum() - this.S.spent); }
  toast(txt) { this.S.toast = { txt, n: ((this.S.toast || {}).n || 0) + 1 }; this.dirty = true; }

  // ---------- время ----------
  fast() { return this.S.demo && !this.S.ord.some(i => !this.p(i).bot); } // ускоряемся, только если играют одни боты
  sec(s) { return Math.max(s > 3 ? 4000 : 1500, s * 1000 * (this.S.cfg.len === 'short' ? .7 : 1) * (this.fast() ? .35 : 1)); }
  go(ph, s, raw) { const S = this.S, n = this.now(); S.ph = ph; S.k++; S.dur = s ? (raw ? s * 1000 : this.sec(s)) : 0; S.T = { start: n, end: s ? n + S.dur : 0 }; this.goAt = n; /* S.T сдвигается при паузах, goAt нет */ if (S.paused) S.paused = n; this.dirty = true; this.fx('phase', ph); }
  left() { const S = this.S; return S.T.end ? Math.max(0, S.T.end - (S.paused || this.now())) : null; }
  pause(on) { const S = this.S, n = this.now(); if (on === !!S.paused) return; if (on) S.paused = n; else { this.shift(n - S.paused); S.paused = 0; } this.dirty = true; }
  shift(d) { for (const k in this.S.T) if (this.S.T[k]) this.S.T[k] += d; }
  // После перезагрузки телевизора: время, пока страницы не было, не считается.
  wake(savedAt) { const d = Math.max(0, this.now() - savedAt); if (!this.S.paused && !['strike', 'count'].includes(this.S.ph)) this.shift(d); else if (this.S.paused) { this.shift(d); this.S.paused += d; } for (const i of this.S.ord) if (this.now() - this.p(i).seen < d + OFFLINE_MS) this.p(i).seen = this.now(); if (this.S.D.L && this.S.D.L.hold) this.S.D.L.hold = {}; this.dirty = true; }

  tick() {
    const S = this.S, n = this.now(), H = PH[S.ph], dt = this._t ? Math.max(0, n - this._t) : 0; this._t = n;
    const sig = S.ord.map(i => (this.active(i) ? 1 : 0) + (this.online(i) ? 1 : 0)).join('') + this.capId(); if (sig !== this._sig) { this._sig = sig; this.dirty = true; }
    if (S.ph === 'title' && S.real && n >= S.real - 75000 && n < S.real) { S.midnight = S.real; S.real = 0; S.fake = false; S.D = {}; return this.go('count'); } // полночь уже показали детям, а теперь настоящая
    if (S.midnight && !S.fake && S.started && S.started < S.midnight && !['count', 'strike', 'title'].includes(S.ph) && n >= S.midnight - 75000 && n < S.midnight + 600000) { S.D.cut = true; S.paused = 0; S.D = { cut: true }; return this.go('count'); }
    if (S.ph === 'count') { this.out = false; if (S.midnight && n >= S.midnight) this.go('strike', 28, true); return; }
    if (S.paused || !H) return;
    // Пропали сразу все телефоны (роутер, интернет): раунд ждёт, а не проскакивает. Компьютер спал: время не сгорает.
    const free = !S.started || ['inter', 'strike', 'title'].includes(S.ph), out = !free && S.ord.length > 0 && !S.ord.some(i => this.online(i)); if (out !== !!this.out) { this.out = out; this.dirty = true; if (out) this.shift(Math.max(0, n - dt - Math.max(S.T.start || 0, ...S.ord.map(i => this.p(i).seen)))); }
    if (out || dt > 5000 && !free) this.shift(dt); if (out) return;
    if (H.tick && H.tick(this, n)) return;
    if (S.k !== this._k) { this._k = S.k; this._all = 0; }
    if (H.wait) {
      const w = H.wait(this);
      if (w.every(i => H.did(this, i))) { if (!this._all) this._all = n; if (n - this._all > (w.length ? 900 : 1500)) return H.next(this); } else this._all = 0;
    }
    if (S.T.end && n >= S.T.end + (H.grace || 0)) H.next(this);
  }

  // ---------- вечер ----------
  begin() {
    const S = this.S; if (S.ph !== 'lobby' || this.act().length < MIN_PLAYERS) return false;
    S.started = this.now(); S.plan = [...S.cfg.rounds].sort().concat(5); S.pi = -1;
    S.ord.forEach(i => this.refill(i)); this.nextRound(); return true;
  }
  nextRound() {
    const S = this.S; for (const c of S.caught) c.shown = true;
    S.pi++; if (S.pi >= S.plan.length) return this.goCount();
    S.round = S.plan[S.pi]; S.D = {}; const hurry = S.round === 5 && this.budget() < 240000;
    this.go('rules', hurry ? 10 : 40, hurry); S.D.ok = {};
  }
  startRound() { const r = this.S.round; this.S.D = { gain: {} }; ({ 1: r1init, 2: r2init, 3: r3init, 4: r4init, 5: f_init }[r])(this); }
  endRound() { const S = this.S; if (!S.done.includes(S.round)) S.done.push(S.round); const gain = S.D.gain || {}; S.ord.forEach(i => this.refill(i)); S.D = { gain, part: S.round }; this.go('inter', this.fast() ? 20 : 0); this.fx('part'); }
  goCount() { const S = this.S; if (S.demo || !S.midnight || S.midnight < this.now()) { S.midnight = this.now() + 20000; S.fake = true; } S.D = {}; this.go('count'); }
  showMid() { const S = this.S; if (!S.demo && !S.fake && S.midnight > this.now()) S.real = S.midnight; S.midnight = this.now() + 13000; S.fake = true; S.D = {}; S.paused = 0; this.go('count'); }
  canMid() { const S = this.S; return S.demo || (S.ph === 'count' && !S.fake && S.midnight - this.now() > 10 * 60e3); }
  budget() { return this.S.midnight && this.S.midnight > this.now() && !this.S.fake && !this.S.demo ? this.S.midnight - 240000 - this.now() : Infinity; }
  need() { const S = this.S, k = (S.cfg.len === 'short' ? .75 : 1) * clamp(this.act().length / 8, .5, 1.2); return S.plan.slice(S.pi + 1).reduce((a, r) => a + EST[r] * (r === 5 ? 1 : k), 0) * 60000; }
  late() { return !this.S.demo && this.budget() < this.need(); }

  refill(id) {
    const p = this.p(id), S = this.S; p.ms = p.ms.filter(m => m.st === 0);
    while (p.ms.length < 3) {
      const mine = new Set(p.had); let c = MISS.map((_, i) => i).filter(i => !mine.has(i)); const fresh = c.filter(i => !S.used.miss.includes(i));
      const live = new Set(S.ord.flatMap(x => this.p(x).ms.map(m => m.m))); if (fresh.length) c = fresh; else { const f2 = c.filter(i => !live.has(i)); if (f2.length) c = f2; }
      if (!c.length) return; const m = pick(c); S.used.miss.push(m); p.had.push(m); p.ms.push({ m, st: 0 });
    }
  }
  take(key, arr, n = 1) { const u = this.S.used[key]; let c = arr.map((_, i) => i).filter(i => !u.includes(i)); if (c.length < n) { u.length = 0; c = arr.map((_, i) => i); } c = shuf(c).slice(0, n); u.push(...c); return c; }

  // ---------- действия ----------
  // id — игрок или 'TV'. a: {a:имя, k:номер экрана, ...}
  do(id, a) {
    const S = this.S, tv = id === 'TV', p = this.p(id); if (!tv && !p) return;
    const now = a.k === S.k;
    if (a.a.startsWith('c.')) { if (tv || id === this.capId()) this.captain(a, now && (tv || a.a !== 'c.next' || this.now() - (this.goAt || 0) > 700)); this.dirty = true; return; }
    if (tv) return;
    switch (a.a) {
      case 'rest': p.rest = !!a.on; this.dirty = true; return;
      case 'pair': if (S.ph === 'lobby') { this.setPair(id, a.to); this.dirty = true; } return;
      case 'm.done': { const m = p.ms.find(x => x.m === a.m && x.st === 0), w = this.p(a.who); if (!m || !w || a.who === id || a.who === p.pair || ['title', 'lobby'].includes(S.ph)) return; m.st = 1; m.who = a.who; p.score += 3; p.st.miss++; w.st.caught++; S.caught.push({ by: id, who: a.who, m: a.m, shown: false }); this.dirty = true; return; }
      case 'm.fail': { const m = p.ms.find(x => x.m === a.m && x.st === 0); if (m) { m.st = 2; this.dirty = true; } return; }
    }
    if (!now || S.paused && a.a !== 'hold') return 'no';
    const H = PH[S.ph]; if (H && H.on && H.on[a.a]) { if (H.on[a.a](this, id, a) === false) return 'no'; this.dirty = true; }
  }
  captain(a, now) {
    const S = this.S;
    switch (a.a) {
      case 'c.start': return this.begin();
      case 'c.next': if (now) this.next(); return;
      case 'c.pause': if (!['lobby', 'inter', 'count', 'strike', 'title'].includes(S.ph)) this.pause(!!a.on); return;
      case 'c.plus': if (S.T.end) { S.T.end += 30000; delete S.T.cut; S.dur = Math.max(S.dur, S.T.end - this.now()); } return;
      case 'c.skip': if (now && S.round && !['lobby', 'count', 'strike', 'title'].includes(S.ph)) { S.paused = 0; if (S.ph === 'inter') { S.pi++; S.done.push(S.plan[S.pi]); S.D.part = S.plan[S.pi]; S.k++; if (S.pi >= S.plan.length - 1) this.goCount(); } else if (S.round === 5) { S.done.push(5); this.goCount(); } else this.endRound(); } return;
      case 'c.final': if (now && S.ph === 'inter') { S.pi = S.plan.length - 2; this.nextRound(); } return;
      case 'c.mid': if (this.canMid()) this.showMid(); return;
      case 'c.pass': if (this.p(a.to) && !this.p(a.to).bot) { S.cap = a.to; this.toast('Пульт теперь у ' + this.tag(a.to)); } return;
      case 'c.kick': this.kick(a.to); return;
    }
  }
  next() { const S = this.S; if (S.paused) this.pause(false); if (S.ph === 'lobby') return this.begin(); const H = PH[S.ph]; if (!H || !H.next || H.noskip) return;
    if ((S.ph === 'rules' || H.grace) && !S.ord.some(i => this.online(i))) return this.toast('Разблокируйте телефоны, и поехали'); // иначе раунд засчитается пустым
    // Кто-то ещё пишет: телефоны успевают сдать черновики, и только потом идём дальше.
    if (H.grace && S.T.end) { if (S.T.cut) return; if (H.wait(this).some(i => !H.did(this, i))) { S.T.cut = 1; S.T.end = Math.min(S.T.end, this.now() + 1500); this.toast('Собираем, что успели написать'); return; } }
    H.next(this); }
}

const others = (E, id) => E.act().filter(i => i !== id);
const topv = v => { const c = {}; Object.values(v).forEach(x => c[x] = (c[x] || 0) + 1); const m = Math.max(0, ...Object.values(c)); return { c, max: m, who: Object.keys(c).filter(k => c[k] === m).map(Number) }; };
const Dat = E => E.S.D, Cur = E => E.S.D.cur;
const PH = {
  lobby: {}, count: { noskip: true }, strike: { noskip: true, next: E => { E.S.D = {}; E.S.titles = titles(E); E.go('title'); } }, title: { noskip: true },
  rules: { wait: E => E.act(), did: (E, i) => Dat(E).ok[i], on: { ok: (E, i) => { Dat(E).ok[i] = 1; } }, next: E => E.startRound() },
  inter: { next: E => E.nextRound() }
};

// ---------- Раунд 1. Две правды и ложь ----------
function r1init(E) { Dat(E).sets = {}; E.go('r1.write', 180); }
function r1next(E) {
  const d = Dat(E); d.i++; if (d.i >= d.q.length) return E.endRound();
  const s = d.sets[d.q[d.i]]; d.cur = { pid: d.q[d.i], opts: shuf([...s.t.map(x => ({ t: x, lie: 0 })), { t: s.l, lie: 1 }]), votes: {}, guess: {} };
  E.go('r1.vote', 35);
}
const r1voters = E => others(E, Cur(E).pid).filter(i => i !== E.pair(Cur(E).pid));
PH['r1.write'] = {
  grace: 2000, wait: E => E.act(), did: (E, i) => Dat(E).sets[i],
  on: { facts: (E, i, a) => { const t = [clean(a.t && a.t[0], LIM.fact), clean(a.t && a.t[1], LIM.fact)].filter(Boolean), l = clean(a.t && a.t[2], LIM.fact); if (!t.length || !l) return false; Dat(E).sets[i] = { t, l, raw: a.t.map(x => clean(x, LIM.fact)) }; } },
  next: E => { const d = Dat(E); d.q = shuf(Object.keys(d.sets)); d.i = -1; for (const i of d.q) { for (const x of d.sets[i].t) E.S.facts.push({ t: x, pid: i, kind: 'fact' }); E.S.facts.push({ t: d.sets[i].l, pid: i, kind: 'lie' }); } r1next(E); }
};
PH['r1.vote'] = {
  wait: E => others(E, Cur(E).pid), did: (E, i) => Cur(E).votes[i] !== undefined || Cur(E).guess[i] !== undefined,
  on: {
    vote: (E, i, a) => { const c = Cur(E); if (i === c.pid || i === E.pair(c.pid) || !c.opts[a.v]) return false; c.votes[i] = a.v; },
    guess: (E, i, a) => { if (i !== E.pair(Cur(E).pid)) return false; Cur(E).guess[i] = clamp(a.v | 0, 0, 10); }
  },
  next: E => {
    const c = Cur(E); let wrong = 0; c.gain = {}; const g = (i, n) => { E.give(i, n); c.gain[i] = n; };
    for (const i in c.votes) if (c.opts[c.votes[i]].lie) { g(i, 2); E.p(i).st.det++; } else wrong++;
    c.wrong = wrong; if (wrong) g(c.pid, wrong); E.p(c.pid).st.lied += wrong; for (const i in c.guess) if (c.guess[i] === wrong) g(i, 2);
    E.go('r1.reveal', 12); E.fx('reveal');
  }
};
PH['r1.reveal'] = { next: r1next };

// ---------- Раунд 2. На одной волне ----------
function r2teams(E) {
  const d = Dat(E), a = E.act(); d.one = a.length < 4; d.team = {};
  if (d.one) { E.S.ord.forEach(i => d.team[i] = 0); return; }
  const n = [0, 0], put = (i, t) => { d.team[i] = t; n[t]++; }, seen = new Set();
  for (const i of shuf(a)) if (!seen.has(i)) { const q = E.pair(i); if (q && a.includes(q)) { const t = Math.random() < .5 ? 0 : 1; put(i, t); put(q, 1 - t); seen.add(q); seen.add(i); } }
  for (const i of shuf(a)) if (!seen.has(i)) put(i, n[0] <= n[1] ? 0 : 1);
}
function r2init(E) { const d = Dat(E); r2teams(E); d.had = {}; d.turn = 0; d.total = E.act().length; r2next(E); }
function r2next(E) {
  const d = Dat(E), a = E.act(); if (!a.length) return E.endRound();
  const size = t => a.filter(i => d.team[i] === t).length;
  if (d.one !== (a.length < 4) || (!d.one && (size(0) + a.filter(i => d.team[i] === undefined).length < 2 || size(1) + a.filter(i => d.team[i] === undefined).length < 2))) r2teams(E);
  for (const i of a) if (d.team[i] === undefined) { const q = E.pair(i); d.team[i] = d.one ? 0 : q && d.team[q] !== undefined ? 1 - d.team[q] : size(0) <= size(1) ? 0 : 1; }
  if (!d.one && (size(0) < 2 || size(1) < 2)) r2teams(E);
  const todo = a.filter(i => !d.had[i]); if (!todo.length || a.length < 2) return E.endRound();
  const want = d.last === undefined ? 0 : 1 - d.last, id = pick(todo.filter(i => d.team[i] === want).length ? todo.filter(i => d.team[i] === want) : todo);
  d.had[id] = 1; d.last = d.team[id]; d.turn++; d.total = d.turn + todo.length - 1;
  d.cur = { pid: id, team: d.team[id], spec: SPEC[E.take('spec', SPEC)[0]], target: rnd(4, 96), clue: '', arrows: {}, ready: {}, bet: {} };
  E.go('r2.clue', 40);
}
const r2mates = E => others(E, Cur(E).pid).filter(i => Dat(E).team[i] === Cur(E).team), r2opp = E => Dat(E).one ? [] : E.act().filter(i => Dat(E).team[i] === 1 - Cur(E).team);
const r2avg = c => { const v = Object.values(c.arrows); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 50; };
PH['r2.clue'] = {
  grace: 2000, wait: E => [Cur(E).pid], did: (E, i) => Cur(E).clue || !E.active(i),
  on: { clue: (E, i, a) => { if (i !== Cur(E).pid || !clean(a.t, LIM.clue)) return false; Cur(E).clue = clean(a.t, LIM.clue); } },
  next: E => { if (!Cur(E).clue) { E.toast('Без подсказки. Ход переходит дальше'); return r2next(E); } E.go('r2.guess', 40); }
};
PH['r2.guess'] = {
  wait: r2mates, did: (E, i) => Cur(E).ready[i],
  on: {
    arrow: (E, i, a) => { if (!r2mates(E).includes(i)) return false; Cur(E).arrows[i] = clamp(+a.v || 0, 0, 100); },
    ready: (E, i, a) => { if (!r2mates(E).includes(i)) return false; if (a.v !== undefined) Cur(E).arrows[i] = clamp(+a.v || 0, 0, 100); Cur(E).ready[i] = a.on !== false; }
  },
  next: E => { Cur(E).avg = r2avg(Cur(E)); if (r2opp(E).length) E.go('r2.bet', 12); else r2score(E); }
};
PH['r2.bet'] = { wait: r2opp, did: (E, i) => Cur(E).bet[i], on: { bet: (E, i, a) => { if (!r2opp(E).includes(i) || !['l', 'r', 'hit'].includes(a.v)) return false; Cur(E).bet[i] = a.v; } }, next: r2score };
function r2score(E) {
  const d = Dat(E), c = Cur(E), df = Math.abs(c.avg - c.target); c.df = df; c.pts = df <= 4 ? 4 : df <= 10 ? 3 : df <= 17 ? 2 : 0; c.gain = {};
  c.ans = df <= 4 ? 'hit' : c.target < c.avg ? 'l' : 'r';
  for (const i of [c.pid, ...Object.keys(c.arrows)]) { if (c.pts) { E.give(i, c.pts); c.gain[i] = c.pts; } const s = E.p(i).st; s.dev += df; s.devn++; }
  for (const i in c.bet) if (c.bet[i] === c.ans) { E.give(i, 1); c.gain[i] = 1; }
  E.go('r2.reveal', 11); E.fx('reveal');
}
PH['r2.reveal'] = { next: r2next };

// ---------- Раунд 3. Последнее слово ----------
function r3ring(E, a) { // соседи по кругу пишут одну фразу, поэтому пары не должны стоять рядом
  let best = null, bs = 99; for (let t = 0; t < 400 && bs; t++) { const r = shuf(a), s = r.filter((x, i) => E.pair(x) === r[(i + 1) % r.length]).length; if (s < bs) { bs = s; best = r; } } return best;
}
function r3init(E) {
  const a = r3ring(E, E.act()), q = E.take('joke', JOKE, a.length); Dat(E).items = q.map((j, i) => ({ q: JOKE[j], a: [a[i], a[(i + 1) % a.length]], t: ['', ''], v: {} }));
  E.go('r3.write', 150);
}
const r3mine = (E, i) => Dat(E).items.map((x, n) => ({ x, n, s: x.a.indexOf(i) })).filter(o => o.s >= 0);
PH['r3.write'] = {
  grace: 2000, wait: E => E.act().filter(i => r3mine(E, i).length), did: (E, i) => (Dat(E).sent || {})[i],
  on: { jokes: (E, i, a) => { const m = r3mine(E, i); if (!m.length || !a.t || !a.t.some(x => clean(x, LIM.joke))) return false; m.forEach((o, k) => o.x.t[o.s] = clean(a.t[k], LIM.joke)); (Dat(E).sent = Dat(E).sent || {})[i] = 1; } },
  next: E => { const d = Dat(E); d.list = shuf(d.items.filter(x => x.t[0] || x.t[1])); d.i = -1; r3next(E); }
};
function r3next(E) {
  const d = Dat(E); d.i++; if (d.i >= d.list.length) { d.fq = pick(JOKEF); d.ft = {}; return E.go('r3.fwrite', 75); }
  const c = d.cur = d.list[d.i]; if (Math.random() < .5) { c.a.reverse(); c.t.reverse(); }
  if (c.t[0] && c.t[1]) return E.go('r3.vote', 20); r3score(E);
}
const r3voters = E => E.act().filter(i => !Cur(E).a.includes(i));
function r3score(E) {
  const c = Cur(E), n = cnt(c.v); c.gain = {}; c.n = [0, 1].map(s => Object.values(c.v).filter(x => x === s).length); c.solo = !(c.t[0] && c.t[1]);
  for (const s of [0, 1]) if (c.t[s]) {
    const id = c.a[s]; let g = c.solo ? 1 : c.n[s]; c.all = c.all || 0; if (!c.solo && n && c.n[s] === n) { g += 2; c.swept = s; }
    if (g) { E.give(id, g); c.gain[id] = g; } E.p(id).st.votes += c.n[s]; E.S.jokes.push({ q: c.q, t: c.t[s], pid: id, v: c.n[s] / Math.max(1, n) + c.n[s] / 100 });
  }
  E.go('r3.reveal', c.solo ? 7 : 10); E.fx('reveal');
}
PH['r3.vote'] = { wait: r3voters, did: (E, i) => Cur(E).v[i] !== undefined, on: { vote: (E, i, a) => { if (Cur(E).a.includes(i) || ![0, 1].includes(a.v)) return false; Cur(E).v[i] = a.v; } }, next: r3score };
PH['r3.reveal'] = { next: r3next };
PH['r3.fwrite'] = {
  grace: 2000, wait: E => E.act(), did: (E, i) => Dat(E).ft[i], on: { fjoke: (E, i, a) => { const t = clean(a.t, LIM.fjoke); if (!t) return false; Dat(E).ft[i] = t; } },
  next: E => { const d = Dat(E), k = shuf(Object.keys(d.ft)); if (k.length < 2) return E.endRound(); d.fl = k.map(i => ({ pid: i, t: d.ft[i] })); d.fv = {}; E.go('r3.fvote', 35); }
};
PH['r3.fvote'] = {
  wait: E => E.act(), did: (E, i) => Dat(E).fv[i] !== undefined, on: { fvote: (E, i, a) => { const x = Dat(E).fl[a.v]; if (!x || x.pid === i) return false; Dat(E).fv[i] = a.v; } },
  next: E => { const d = Dat(E); d.fl.forEach((x, n) => { x.n = Object.values(d.fv).filter(v => v === n).length; E.give(x.pid, x.n * 2); E.p(x.pid).st.votes += x.n; E.S.jokes.push({ q: d.fq, t: x.t, pid: x.pid, v: x.n / 3 }); }); d.fl.sort((a, b) => b.n - a.n); E.go('r3.freveal', 16); E.fx('reveal'); }
};
PH['r3.freveal'] = { next: E => E.endRound() };

// ---------- Раунд 4. Побег из 2026-го ----------
function r4init(E) { const d = Dat(E); d.qs = E.take('quiz', QUIZ, E.S.cfg.len === 'short' ? 5 : 7); d.i = -1; d.ghost = {}; r4next(E); }
function r4next(E) {
  const d = Dat(E); d.i++; if (d.i >= d.qs.length) { d.pos = {}; d.str = {}; d.bi = -1; d.bs = E.take('blitz', BLITZ, 5); E.act().forEach(i => r4lane(E, i)); return E.go('r4.dash', 14); }
  const [q, ok, bad, why] = QUIZ[d.qs[d.i]]; d.cur = { q, why, opts: shuf([ok, ...bad]), ans: {} }; d.cur.ok = d.cur.opts.indexOf(ok); E.go('r4.q', 20);
}
const r4lane = (E, i) => { const d = Dat(E); if (d.pos[i] === undefined) { d.pos[i] = d.ghost[i] ? 0 : 2; d.str[i] = 0; } };
PH['r4.q'] = {
  wait: E => E.act(), did: (E, i) => Cur(E).ans[i] !== undefined, on: { ans: (E, i, a) => { if (!Cur(E).opts[a.v]) return false; Cur(E).ans[i] = a.v; } },
  next: E => { const d = Dat(E), c = Cur(E); c.right = E.S.ord.filter(i => c.ans[i] === c.ok); c.right.forEach(i => { E.give(i, 1); E.p(i).st.quiz++; }); c.run = E.act().filter(i => !d.ghost[i] && c.ans[i] !== c.ok); E.go('r4.ans', 9); E.fx('reveal'); }
};
PH['r4.ans'] = { next: E => { const c = Cur(E); if (!c.run.length) return r4next(E); c.door = {}; c.frz = {}; E.go('r4.hide', 18); } };
PH['r4.hide'] = {
  wait: E => E.act(), did: (E, i) => { const c = Cur(E); return c.run.includes(i) ? c.door[i] !== undefined : c.frz[i] !== undefined; },
  on: { door: (E, i, a) => { const c = Cur(E); if (!DOORS[a.v]) return false; (c.run.includes(i) ? c.door : c.frz)[i] = a.v; } },
  next: E => { const d = Dat(E), c = Cur(E); c.run.forEach(i => { if (c.door[i] === undefined) c.door[i] = rnd(0, 3); }); const t = topv(c.frz); c.ice = t.who.length ? pick(t.who) : rnd(0, 3); c.self = !t.who.length; c.dead = c.run.filter(i => c.door[i] === c.ice); c.dead.forEach(i => d.ghost[i] = 1); E.go('r4.frz', 8); E.fx('ice'); }
};
PH['r4.frz'] = { next: r4next };
function r4bnext(E) {
  const d = Dat(E); d.bi++; if (d.bi >= d.bs.length) {
    const L = Object.keys(d.pos).sort((a, b) => d.pos[b] - d.pos[a]); d.place = {}; d.pr = {};
    L.forEach(i => { const pl = 1 + L.filter(j => d.pos[j] > d.pos[i]).length; d.place[i] = pl; const g = { 1: 6, 2: 4, 3: 2 }[pl] || 0; d.pr[i] = g; E.give(i, g); E.p(i).st.run = pl; }); d.lane = L; E.go('r4.fin', 14); return E.fx('win');
  }
  E.act().forEach(i => r4lane(E, i)); const [t, v] = BLITZ[d.bs[d.bi]]; d.cur = { t, v: !!v, ans: {} }; E.go('r4.b', 10);
}
PH['r4.dash'] = { next: r4bnext };
PH['r4.b'] = {
  wait: E => E.act(), did: (E, i) => Cur(E).ans[i] !== undefined, on: { tf: (E, i, a) => { Cur(E).ans[i] = !!a.v; } },
  next: E => { const d = Dat(E), c = Cur(E); c.step = {}; for (const i in d.pos) { if (c.ans[i] === c.v) { const s = d.ghost[i] && d.str[i] >= 1 ? 2 : 1; d.pos[i] += s; d.str[i]++; c.step[i] = s; } else d.str[i] = 0; } E.go('r4.bres', 5); E.fx('reveal'); }
};
PH['r4.bres'] = { next: r4bnext };
PH['r4.fin'] = { next: E => E.endRound() };

// ---------- Финал ----------
const LOCKN = { 1: 'Рычаги', 2: 'Код', 3: 'Память вечера', 4: 'Вместе' };
function f_init(E) { const d = Dat(E); d.mem = f_mem(E); d.locks = d.mem.length ? [1, 2, 3, 4] : [1, 2, 4]; d.li = -1; d.self = 0; f_next(E); }
function f_mem(E) { // по одному-двум текстам от разных авторов вперемешку
  const all = [...E.S.jokes.map(x => ({ t: x.t, q: x.q, pid: x.pid })), ...E.S.facts.map(x => ({ t: x.t, q: x.kind === 'lie' ? 'Ложь из первого раунда' : 'Правда из первого раунда', pid: x.pid }))].filter(x => E.p(x.pid));
  const by = {}; shuf(all).forEach(x => (by[x.pid] = by[x.pid] || []).push(x)); const out = []; for (let k = 0; k < 2; k++) for (const i of shuf(Object.keys(by))) if (by[i][k]) out.push(by[i][k]); return out;
}
function f_next(E) {
  const d = Dat(E), S = E.S; d.li++; if (d.li >= d.locks.length) { if (!S.done.includes(5)) S.done.push(5); E.go('f.won', 16); return E.fx('win'); }
  const type = d.locks[d.li], left = d.locks.length - d.li; d.L = { type, hints: 0, who: E.act() };
  const base = 210 * (S.demo ? .35 : 1), lim = clamp(Math.min(base, E.budget() / 1000 / left - 8), 15, base), r = lim / 210; d.L.r = r;
  ({ 1: f1make, 2: f2make, 3: f3make, 4: f4make })[type](E); E.go('f.lock', lim, true); if (S.demo && !E.fast() && type < 3) E.toast('Репетиция: боты молчат, подсказки придут сами'); S.T.hint = E.now() + 75000 * r; if (type === 3) f3ask(E);
}
function f_solved(E, self) { const d = Dat(E); d.L.open = self ? 'self' : 'auto'; if (self) d.self++; E.go('f.open', d.L.r < .3 && !E.S.demo ? 3 : 7, true); E.fx('unlock'); }
function f_hint(E) { const L = Dat(E).L, max = { 1: (L.seq || []).length, 2: (L.code || []).length, 3: 1, 4: 0 }[L.type]; if (L.hints >= max) return false; L.hints++; if (L.type === 1) L.at = Math.max(L.at, 0); E.dirty = true; E.fx('hint'); return true; }
function f1make(E) { const L = Dat(E).L, w = shuf(L.who), g = shuf(GL).slice(0, Math.max(1, w.length)); L.seq = w.map((id, i) => ({ id, s: g[i][0], n: g[i][1] })); L.at = 0; L.clue = {}; const n = w.length, c = L.seq.map((x, i) => i ? { a: x.s, b: L.seq[i - 1].s } : { a: x.s }); w.forEach((id, i) => L.clue[id] = c[(i + (n < 3 ? 1 : 2)) % n]); L.row = shuf(L.seq.map(x => x.s)); L.bad = 0; }
function f2make(E) {
  const L = Dat(E).L, nd = clamp(Math.ceil((L.who.length - 1) / 2), 3, 5), g = shuf(GL).map(x => x[0]); L.code = []; L.rule = []; const bag = [];
  for (let i = 0; i < nd; i++) { const n = rnd(2, 7); let d; do d = rnd(-5, 5); while (!d || n + d < 0 || n + d > 9); L.code.push(n + d); L.rule.push({ g: g[i], d }); for (let k = 0; k < n; k++)bag.push(g[i]); }
  for (let k = rnd(2, 4); k--;) bag.push(g[nd]);
  const cols = 8, rows = Math.ceil((bag.length + 4) / cols), cells = shuf([...Array(cols * rows).keys()]).slice(0, bag.length); L.bag = shuf(bag).map((s, i) => ({ s, x: .075 + .85 * clamp((cells[i] % cols + (Math.random() - .5) * .25) / (cols - 1), 0, 1), y: .09 + .82 * clamp(((cells[i] / cols | 0) + (Math.random() - .5) * .2) / (rows - 1), 0, 1), r: rnd(-25, 25) })); L.rows = rows;
  L.bad = 0; f2deal(E);
}
function f2deal(E) {
  const L = Dat(E).L, w = shuf(L.who); L.pad = w.find(i => !E.p(i).bot && i === L.pad) || w.find(i => i === L.pad) || w[0]; const h = w.length > 1 ? w.filter(i => i !== L.pad) : w, n = L.rule.length; L.half = {}; h.forEach(i => L.half[i] = []);
  if (!h.length) return; L.rule.forEach((_, i) => L.half[h[i % h.length]].push([i, 0])); const sh = n % h.length === 0 ? 1 : 0; L.rule.forEach((_, i) => L.half[h[(n + i + sh) % h.length]].push([i, 1]));
}
function f3make(E) { const d = Dat(E), L = d.L; L.q = d.mem.slice(); L.good = 0; L.tries = 0; L.need = Math.min(3, L.q.length); }
function f3ask(E) { const L = Dat(E).L, S = E.S; L.cur = L.q.shift(); L.opts = shuf([L.cur.pid, ...shuf(S.ord.filter(i => i !== L.cur.pid)).slice(0, 3)]); L.v = {}; L.show = null; L.hints = 0; L.n = (L.n || 0) + 1; S.T.q = E.now() + Math.max(8000, 30000 * (E.fast() ? .4 : 1) * Math.min(1, L.r * (S.demo ? 3 : 1))); S.T.show = 0; E.dirty = true; }
const f3voters = E => E.act().filter(i => i !== Dat(E).L.cur.pid);
function f4make(E) { Dat(E).L.hold = {}; }
const f4in = E => { const L = Dat(E).L, n = E.now(); return E.act().filter(i => L.hold[i] && n - L.hold[i] < 2000); };

PH['f.lock'] = {
  noskip: false,
  tick: (E, n) => {
    const S = E.S, d = Dat(E), L = d.L, a = E.act();
    if (n >= S.T.hint) { S.T.hint = n + 35000 * L.r; f_hint(E); }
    if ((L.type === 1 || L.type === 2) && L.who.some(i => !a.includes(i)) && a.length) { L.who = L.who.filter(i => a.includes(i)); if (L.who.length < 1) L.who = a; if (L.type === 1) f1make(E); else f2deal(E); E.toast(L.type === 1 ? 'Кто-то вышел: рычаги пересобраны' : 'Кто-то вышел: правила розданы заново'); }
    if (L.type === 3) {
      if (S.T.show) { if (n >= S.T.show) { if (L.good >= L.need) { f_solved(E, true); return true; } f3ask(E); } return false; }
      const w = f3voters(E);
      if (n >= S.T.q || (w.length && w.every(i => L.v[i] !== undefined))) {
        const t = topv(Object.fromEntries(Object.entries(L.v).map(([i, x]) => [i, L.opts.indexOf(x)]))), ok = t.who.length === 1 && L.opts[t.who[0]] === L.cur.pid;
        L.show = { ok, none: !t.max }; if (ok) L.good++; else L.q.push(L.cur); S.T.show = n + (E.fast() ? 2500 : 4500); E.fx(ok ? 'good' : 'bad'); E.dirty = true;
      }
    }
    if (L.type === 4) {
      const h = f4in(E), full = a.length > 0 && h.length === a.length; if (h.length !== L.hn) { L.hn = h.length; E.dirty = true; }
      if (full) { if (!S.T.full) { S.T.full = n; E.dirty = true; } if (n - S.T.full >= 2500) { f_solved(E, true); return true; } } else if (S.T.full) { S.T.full = 0; E.dirty = true; }
    }
    return false;
  },
  on: {
    lever: (E, i) => { const L = Dat(E).L; if (L.type !== 1) return false; const x = L.seq.findIndex(q => q.id === i); if (x < 0 || x < L.at) return false; if (x === L.at) { L.at++; E.fx('good'); if (L.at >= L.seq.length) f_solved(E, true); } else { L.at = 0; L.bad++; L.miss = L.seq[x].s; E.fx('bad'); } },
    code: (E, i, a) => { const L = Dat(E).L; if (L.type !== 2 || i !== L.pad) return false; if (String(a.v) === L.code.join('')) f_solved(E, true); else { L.bad++; L.last = String(a.v).slice(0, 5); E.fx('bad'); } },
    who: (E, i, a) => { const L = Dat(E).L; if (L.type !== 3 || L.show || i === L.cur.pid || !L.opts.includes(a.v)) return false; L.v[i] = a.v; },
    hold: (E, i, a) => { const L = Dat(E).L; if (L.type !== 4) return false; if (a.on) L.hold[i] = E.now(); else delete L.hold[i]; return false; },
    buy: (E, i, a) => {
      const S = E.S, d = Dat(E), n = E.now(), c = PRICE[a.v]; if (!c || E.pool() < c || n - (d.bought || 0) < 1500) return false;
      if (a.v === 'hint') { if (!f_hint(E)) return false; } else { S.T.end += 30000; S.dur = Math.max(S.dur, S.T.end - n); }
      S.spent += c; d.bought = n; E.toast(E.tag(i) + (a.v === 'hint' ? ': подсказка куплена' : ': плюс 30 секунд'));
    }
  },
  next: E => f_solved(E, false)
};
PH['f.open'] = { next: f_next };
PH['f.won'] = { next: E => E.goCount() };

// ---------- Титулы ----------
function titles(E) {
  const S = E.S, P = S.ord.map(i => E.p(i)), m = Math.max(0, ...P.map(p => p.score)), hero = P.filter(p => p.score === m).map(p => p.id);
  const N = [
    ['Лучший лжец', p => p.st.lied, v => 'обманутых: ' + v], ['Детектор лжи', p => p.st.det, v => 'пойманной лжи: ' + v],
    ['Комик года', p => p.st.votes, v => 'голосов за шутки: ' + v], ['Агент под прикрытием', p => p.st.miss, v => pl(v, 'миссия', 'миссии', 'миссий')],
    ['Телепат', p => p.st.devn ? 40 - p.st.dev / p.st.devn : 0, (v, p) => 'промах всего ' + Math.round(p.st.dev / p.st.devn)], ['Профессор бреда', p => p.st.quiz, v => 'верных ответов: ' + v],
    ['Чемпион побега', p => p.st.run ? 5 - p.st.run : 0, (v, p) => p.st.run + '-е место в рывке'], ['Доверчивая душа', p => p.st.caught, v => 'поймали ' + pl(v, 'раз', 'раза', 'раз')]
  ];
  const out = [], had = {}; // сначала каждому по одной, где он сильнее всех
  const c = N.map(([t, f, s], n) => { const b = Math.max(0, ...P.map(f)); return { t, n, b, who: b > 0 ? P.filter(p => f(p) >= b - .001) : [], s }; }).filter(x => x.who.length).sort((a, b) => a.who.length - b.who.length);
  for (const x of c) { const w = x.who.slice().sort((a, b) => (had[a.id] || 0) - (had[b.id] || 0))[0]; had[w.id] = (had[w.id] || 0) + 1; out.push({ t: x.t, pid: w.id, s: x.s(x.b, w), n: x.n }); }
  return { hero, score: m, noms: out.sort((a, b) => a.n - b.n) };
}
if (typeof module !== 'undefined') module.exports = {};
