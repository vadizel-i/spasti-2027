// Большой экран: меню, полный экран, сцена, связь с телефонами. Вся игра решается здесь.
const OFFS = Q.get('clock') ? new Date(Q.get('clock')).getTime() - Date.now() : 0; // только для проверки: ?clock=2026-12-31T23:58:00
const TV = window.TV = { E: null, net: null, bots: null, up: 0, now: () => Date.now() + OFFS, joinURL() { if (location.protocol === 'file:') return ''; const b = location.href.split(/[?#]/)[0].replace(/[^/]*$/, ''); return b + 'play.html?r=' + this.E.S.room + (Q.get('broker') ? '&broker=' + encodeURIComponent(Q.get('broker')) : ''); } };
const CFG = Object.assign({ vol: .7, len: 'normal', rounds: [1, 2, 3, 4], inset: 0 }, ls.get('cfg')); snd.setVol(CFG.vol);
const U = { view: 'menu', ov: null, sel: 'start', say: null, sayN: 0, fresh: 0, back: null };
const midnight = () => new Date(2027, 0, 1).getTime();
const SAVED = () => { const s = ls.get('save'); return s && s.S && s.S.ord.length && s.S.ph !== 'title' && Date.now() + OFFS - s.at < 36 * 3600e3 ? s : null; };

// ---------- полный экран ----------
const FS = {
  el: document.documentElement, want: !!ss.get('fs'),
  can() { const e = this.el; return !!(e.requestFullscreen || e.webkitRequestFullscreen) && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true); },
  on() { return !!(document.fullscreenElement || document.webkitFullscreenElement) || matchMedia('(display-mode: fullscreen)').matches; },
  own() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  async enter() {
    if (!this.can()) return; this.want = true; ss.set('fs', 1);
    try { if (!this.on()) await (this.el.requestFullscreen ? this.el.requestFullscreen({ navigationUI: 'hide' }) : this.el.webkitRequestFullscreen()); } catch (e) { }
    try { if (navigator.keyboard && navigator.keyboard.lock) await navigator.keyboard.lock(['Escape']); } catch (e) { } // Esc остаётся игре, выход — долгим нажатием или F
    chrome_();
  },
  async exit() { this.want = false; ss.del('fs'); try { await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); } catch (e) { } chrome_(); },
  toggle() { if (!this.can()) { if (!this.on()) openOv('nofs'); return; } this.own() ? this.exit() : this.enter(); }
};
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { chrome_(); layout(); });

// ---------- раскладка ----------
function layout() {
  const w = innerWidth, h = innerHeight, k = Math.min(w / 1920, h / 1080) * (1 - CFG.inset * 2);
  const s = $('#stage'); s.style.transform = `translate(${(w - 1920 * k) / 2}px,${(h - 1080 * k) / 2}px) scale(${k})`;
  document.documentElement.style.setProperty('--k', k);
}
addEventListener('resize', layout);
function chrome_() { // служебные кнопки в углу окна
  const on = FS.on(), can = FS.can(), lost = can && FS.want && !on;
  morph($('#corner'), lost ? `<button class="fsback" data-act="fs">Вернуть полный экран</button>` : `<button class="fs" data-act="fs" aria-label="Полный экран">${can ? (on ? 'Свернуть · F' : 'Во весь экран · F') : on ? '' : 'Как развернуть?'}</button>`);
  document.body.classList.toggle('lost', !!lost); 
}
let idleT; function wakeUI() { const was = document.body.classList.contains('idle'); document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add('idle'), 3000); if (was) focusFix(); return was; }
let lastXY = ''; addEventListener('pointermove', e => { const p = e.screenX + ',' + e.screenY; if (p !== lastXY) { lastXY = p; wakeUI(); } }); addEventListener('pointerdown', () => { wakeUI(); snd.init(); }, true);

// ---------- фокус и управление ----------
let foc = null;
const live = () => { const ov = $('#ov'); if (U.ov) return $$('[data-f]', ov); const a = $$('#scr [data-f]'); return document.body.classList.contains('idle') ? a : a.concat($$('#bar [data-f]')); };
function setFoc(e) { if (foc && foc !== e) foc.removeAttribute('data-js-foc'); foc = e; if (e) { e.setAttribute('data-js-foc', ''); if (e.dataset.menu && U.sel !== e.dataset.menu) { U.sel = e.dataset.menu; menuSay(); render(); } } }
function focusFix() { const l = live(); if (foc && foc.isConnected && l.includes(foc)) { foc.setAttribute('data-js-foc', ''); return; } setFoc(U.view === 'menu' && !U.ov ? l.find(e => e.dataset.menu === U.sel) || l[0] : l.find(e => e.hasAttribute('data-first')) || l[0] || null); }
function moveFoc(dx, dy) {
  const l = live(); if (!l.length) return; if (!foc || !l.includes(foc)) return focusFix();
  const a = foc.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let b = null, bs = 1e9;
  for (const e of l) if (e !== foc) { const r = e.getBoundingClientRect(), x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay, f = dx ? x * dx : y * dy; if (f < 4) continue; const side = dx ? Math.max(0, Math.abs(y) - a.height / 2) : Math.max(0, Math.abs(x) - (a.width + r.width) / 2); const s = f + side * 3; if (s < bs) { bs = s; b = e; } }
  if (b) { setFoc(b); snd.move(); }
}
document.addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest('[data-f]'); if (b && live().includes(b) && b !== foc) setFoc(b); });
document.addEventListener('click', e => { const b = e.target.closest('[data-act],[data-menu]'); if (!b) return; snd.init(); if (b.dataset.menu) { U.sel = b.dataset.menu; return menu(b.dataset.menu); } if (b.dataset.act === 'next' && TV.E && TV.now() - (TV.E.goAt || 0) < 700) return; /* экран сменился сам под рукой */ act(b.dataset.act, b.dataset.v); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; snd.init(); const k = e.key;
  if (k === 'f' || k === 'F' || k === 'а' || k === 'А') { e.preventDefault(); if (!e.repeat) FS.toggle(); return; }
  const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (D) { e.preventDefault(); const was = wakeUI(); if (was && U.view === 'game' && !U.ov && hasBar()) return; moveFoc(...D); }
  else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (e.repeat) return; const was = wakeUI(); if (was && U.view === 'game' && !U.ov && hasBar()) return; focusFix(); if (foc) foc.click(); }
  else if (k === 'Escape' || k === 'Backspace' || k === 'GoBack') { e.preventDefault(); if (!e.repeat) back(); }
});
function back() { wakeUI(); if (U.ov) return act(U.ov === 'pause' ? 'resume' : 'close'); if (U.view === 'game') openOv('pause'); }
const PAUSABLE = () => { const S = TV.E && TV.E.S; return S && !['lobby', 'inter', 'count', 'strike', 'title'].includes(S.ph); };
const hasBar = () => TV.E && PAUSABLE();
function openOv(o) { U.back = U.ov; if (o === 'pause' && PAUSABLE() && !TV.E.S.paused) { TV.E.pause(true); U.own = true; } U.ov = o; foc = null; render(); }
function dropOv() { const S = TV.E && TV.E.S; if (!S) return; const nw = U._ph !== S.ph; U._ph = S.ph; if (U.own && !S.paused) { U.own = false; if (U.ov === 'pause' || U.back === 'pause') closeOv(); } if (U.ov && nw && ['count', 'strike'].includes(S.ph)) closeOv(); } // капитан снял паузу или пришла полночь: окно не закрывает игру
function closeOv() { U.ov = null; U.back = null; foc = null; render(); }

function menu(id) {
  if (id === 'start') { FS.enter(); if (SAVED()) return openOv('fresh'); return newGame(false); }
  if (id === 'cont') { FS.enter(); const s = SAVED(); if (s) openGame(s, true); return; }
  if (id === 'demo') { FS.enter(); return newGame(true); }
  openOv(id === 'how' ? 'how' : 'set');
}
function act(a, v) {
  const E = TV.E, c = (x, o) => { E.do('TV', { a: x, k: E.S.k, ...o }); render(); };
  switch (a) {
    case 'fs': return FS.want && !FS.on() ? FS.enter() : FS.toggle();
    case 'close': if (U.back && U.view === 'game' && U.back === 'pause') { U.ov = 'pause'; U.back = null; foc = null; return render(); } return closeOv();
    case 'fresh': closeOv(); return newGame(false);
    case 'resume': if (U.own) { E.pause(false); U.own = false; } return closeOv();
    case 'qr': return openOv('qr'); case 'sets': return openOv('set'); case 'askskip': return openOv('skip'); case 'askmid': return openOv('mid');
    case 'quit': return quit();
    case 'mid': closeOv(); return c('c.mid'); case 'next': case 'final': return c('c.' + a);
    case 'skip': closeOv(); return c('c.skip'); case 'plus': return c('c.plus');
    case 'pause': return E.S.paused ? (E.pause(false), U.own = false, render()) : openOv('pause');
    case 'vol': CFG.vol = +v; snd.setVol(CFG.vol); snd.in(); break;
    case 'len': CFG.len = v; if (E) E.S.cfg.len = v; break;
    case 'inset': CFG.inset = +v; layout(); break;
    case 'rnd': { const r = +v; CFG.rounds = CFG.rounds.includes(r) ? CFG.rounds.filter(x => x !== r) : [...CFG.rounds, r].sort(); if (E) { E.S.cfg.rounds = CFG.rounds; if (E.S.started) { const head = E.S.plan.slice(0, E.S.pi + 1), max = Math.max(0, ...head); if (max < 5) E.S.plan = [...head, ...CFG.rounds.filter(x => x > max), 5]; } } break; }
  }
  ls.set('cfg', CFG); render();
}

// ---------- игра ----------
function newGame(demo) {
  const E = new Engine({ room: rid(5, 'ABCEHKMPTX2345789'), demo, cfg: { len: CFG.len, rounds: CFG.rounds }, midnight: midnight(), now: TV.now });
  if (demo) { const n = clamp(+Q.get('bots') || 7, 0, 10); shuf(BOTN).slice(0, n).forEach(x => E.join('bot', x, null, true)); const o = E.S.ord; if (n > 3) { E.setPair(o[0], o[1]); E.setPair(o[2], o[3]); } }
  boot(E);
}
function openGame(s, cold) { const E = new Engine({ state: s.S, now: TV.now }); E.wake(s.at); if (cold && !E.S.paused && !['lobby', 'inter', 'count', 'strike', 'title'].includes(E.S.ph)) E.pause(true); if (E.S.paused) { U.own = true; U.ov = 'pause'; } boot(E); } // сохранили на паузе — вернулись на паузу
function boot(E) {
  if (TV.net) TV.net.close(); TV.E = E; TV.bots = new Bots(E); U.view = 'game'; foc = null; if (U.ov === 'fresh') U.ov = null; E.fx = fx; HOST.start(E.S.room);
  ss.set('live', E.S.room); save(); lock(); say(true); render(); snd.go();
}
function quit() { save(); if (TV.net) TV.net.close(); TV.net = null; TV.E = null; U.view = 'menu'; U.ov = null; U.own = false; ss.del('live'); foc = null; U.sel = SAVED() ? 'cont' : 'start'; menuSay(); render(); }
function save() { const E = TV.E; if (!E) return; const o = { S: E.S, at: TV.now() }; E.S.demo ? ss.set('demo', o) : ls.set('save', o); }
addEventListener('pagehide', save);

let WL = null; async function lock() { try { if (document.visibilityState === 'visible' && !WL) { WL = await navigator.wakeLock.request('screen'); WL.addEventListener('release', () => { WL = null; }); } } catch (e) { WL = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (TV.E) lock(); chrome_(); } });

// ---------- связь ----------
const HOST = {
  start(room) {
    this.dev = {}; this.epoch = Date.now(); this.v = 0;
    TV.net = new Net(room, (t, m) => this.on(m), n => { TV.up = n; TV.E && (TV.E.dirty = true); }); TV.net.sub('h'); setTimeout(() => TV.net && TV.net.send('all', { t: 'tv' }), 700);
  },
  on(m) {
    const E = TV.E; if (!E || !m.d) return; const d = this.dev[m.d] || (this.dev[m.d] = { v: 0, got: 0, at: 0, sig: '', acts: {}, tries: 0 }); d.seen = Date.now(); E.touch(m.d);
    if (m.v !== undefined) { if (m.e === this.epoch) d.got = Math.max(d.got, m.v); else d.got = 0; }
    if (m.t === 'hi') { TV.net.send('d/' + m.d, { t: 'pong' }); d.tries = 0; return; }
    if (m.t === 'soft') { const p = E.p(m.p); if (p && p.dev === m.d) E.do(m.p, m.a); return; }
    if (m.t === 'act') {
      if (!(m.n in d.acts)) {
        let r = {}; const a = m.a || {};
        if (a.a === 'join') { const old = E.S.ord.find(i => E.p(i).dev === m.d && E.nm(i) === clean(a.name, LIM.name)); r = old ? { id: old } : E.join(m.d, a.name, a.av); if (r.id && !old && E.S.demo && E.S.ph === 'lobby' && !Q.get('bots')) for (const i of E.S.ord.filter(i => E.p(i).bot).reverse()) if (E.S.ord.length > 4) E.kick(i); } // на репетицию пришли люди: хватит четверых
        else if (a.a === 'claim') r = E.claim(m.d, a.id);
        else { const p = E.p(m.p); if (p && p.dev === m.d && E.do(m.p, a) === 'no') r = { no: 1 }; }
        d.acts[m.n] = r; const ks = Object.keys(d.acts); if (ks.length > 80) for (const k of ks.slice(0, 30)) delete d.acts[k];
      }
      TV.net.send('d/' + m.d, { t: 'ack', n: m.n, r: d.acts[m.n] });
    }
  },
  payload(dev) {
    const E = TV.E, S = E.S, mine = S.ord.filter(i => E.p(i).dev === dev);
    return { views: mine.map(i => viewFor(E, i)), room: S.room, ph: S.ph, free: AV.filter(a => !S.ord.some(i => E.p(i).av === a)), full: S.ord.length >= MAX_PLAYERS, back: S.ord.filter(i => !E.p(i).bot && !E.online(i) || (!E.p(i).bot && E.p(i).dev !== dev && E.now() - E.p(i).seen > 9000)).map(i => ({ id: i, name: E.nm(i), av: E.p(i).av })) };
  },
  push() { // снимок уходит только если изменился; без подтверждения повторяется
    const E = TV.E, n = Date.now(); for (const id in this.dev) {
      const d = this.dev[id]; if (n - d.seen > 40000) continue;
      if (E.dirty || !d.v) {
        const p = this.payload(id), sig = JSON.stringify(p, (k, v) => k === 'left' || k === 'ms' && typeof v === 'number' ? undefined : v) + E.S.T.end + '|' + E.S.paused + '|' + E.S.midnight;
        if (sig !== d.sig) { d.sig = sig; d.v = ++this.v; d.at = n; d.tries = 0; TV.net.send('d/' + id, { t: 'st', e: this.epoch, v: d.v, ...p }); continue; }
      }
      if (d.got < d.v && n - d.at > 1400 * (1 + d.tries * .5) && d.tries < 8) { d.at = n; d.tries++; TV.net.send('d/' + id, { t: 'st', e: this.epoch, v: d.v, ...this.payload(id) }); }
    }
  }
};

// ---------- звук и реплики ----------
function fx(n, x) {
  ({ join: () => snd.in(), reveal: () => snd.win(), part: () => { snd.part(); U.fresh = TV.now(); }, ice: () => snd.ice(), good: () => snd.in(), bad: () => snd.bad(), unlock: () => snd.part(), hint: () => snd.go(), win: () => snd.win(), phase: () => { if (/vote|guess|clue|write|\.q$|\.b$|hide|rules|dash/.test(x)) snd.go(); say(); } }[n] || (() => { }))();
}
const SAYG = ph => ph === 'lobby' ? 'lobby' : /write/.test(ph) ? 'write' : /^r1.vote/.test(ph) ? 'vote' : /^r1.reveal/.test(ph) ? 'reveal' : /^r2.(clue|guess|bet)/.test(ph) ? 'wave' : /^r3.(vote|fvote)/.test(ph) ? 'joke' : /^r4.(hide|dash)/.test(ph) ? 'ice' : ph === 'inter' ? 'inter' : ph === 'f.lock' ? 'fin' : /f.won|title/.test(ph) ? 'won' : null;
function say(force) { const S = TV.E.S, g = SAYG(S.ph); if (!g || ['r4.dash', 'r2.clue'].includes(S.ph) || (!force && ['r2.guess', 'r2.bet'].includes(S.ph) && S.k % 2)) { U.say = null; return; } U.say = SAY[g][(S.k + S.pi + 3) % SAY[g].length]; U.sayN++; U.sayT = TV.now(); }
function menuSay() { const m = MENU.find(x => x.id === U.sel); U.say = m.say; U.sayN++; }

// ---------- отрисовка ----------
const LONG = ['lobby', 'inter', 'count', 'f.won', 'title'];
function render() {
  const E = TV.E, S = E && E.S, game = U.view === 'game', ph = game ? S.ph : 'menu', sv = game ? null : SAVED();
  const done = game ? S.done : [], plan = game && S.plan.length ? S.plan : [1, 2, 3, 4, 5], prog = game && S.started ? done.filter(x => plan.includes(x)).length / plan.length : 0;
  const has = game && S.started ? [1, 2, 3, 4, 5].filter(r => done.includes(r) || (r < 5 && !plan.includes(r)) || (r < 5 && S.round === 5)) : [];
  const end = ['f.won', 'count', 'strike', 'title'].includes(ph); if (end) for (const r of [1, 2, 3, 4, 5]) if (!has.includes(r)) has.push(r);
  document.body.className = [...document.body.classList].filter(c => ['idle', 'lost'].includes(c)).concat('v-' + ph.replace('.', '-'), game && !LONG.includes(ph) && ph !== 'strike' ? 'round' : 'scene', U.ov ? 'ovon' : '').join(' ').trim();
  document.documentElement.style.setProperty('--warm', end ? 1 : prog); frost(end ? 1 : prog, end);
  let clock = null; if (has.includes(2)) { const m = ph === 'count' ? clamp((S.midnight - TV.now()) / 60000, 0, 719) : ['strike', 'title'].includes(ph) ? 0 : 5; clock = { h: 360 - m / 2, m: 360 - m * 6 }; }
  const menuPt = { start: 38, cont: 61, demo: 84, how: 107, set: 130 };
  const items = MENU.filter(m => m.id !== 'cont' || sv); if (!game && U.sel === 'cont' && !sv) U.sel = 'start';
  const scene = game ? ph === 'inter' ? 'back' : end ? 'done' : '' : U.sel, mp = !game && U.sel === 'cont' && sv ? sv.S.done : has;
  if (!document.body.classList.contains('round')) morph($('#tower'), towerSVG({ parts: mp, scene, point: game ? null : 38 + (items.findIndex(m => m.id === U.sel) * 92 / (items.length - 1)), clock, fresh: ph === 'inter' ? S.D.part : 0 }));
  const lv = game ? (end ? 5 : Math.min(4, done.length)) : MENU.find(m => m.id === U.sel).lv;
  morph($('#y26'), `<div class="ych">${y26SVG(lv)}</div>${U.say && !U.ov && !(ph === 'lobby' && game && TV.E.act().length < MIN_PLAYERS) ? `<p class="bub ${game && ph !== 'lobby' ? 'fade' : ''}" data-k="${U.sayN}">${esc(U.say)}</p>` : ''}`);
  const svs = sv ? `${pl(sv.S.ord.length, 'гость', 'гостя', 'гостей')}, ${sv.S.started ? 'деталей на месте: ' + sv.S.done.length : 'ещё в лобби'}` : '';
  morph($('#scr'), game ? (SCREENS[ph] ? SCREENS[ph](E, S) : '') : menuHTML(items, U.sel, svs));
  morph($('#ov'), U.ov ? `<div class="ovb" data-k="${U.ov}">${OV[U.ov](CFG, E)}</div>` : '');
  morph($('#bar'), game && hasBar() && !U.ov ? btn('next', S.ph === 'rules' ? 'Поехали' : S.ph === 'f.lock' ? 'Открыть замок' : 'Дальше', { first: 1 }) + btn('pause', S.paused ? 'Продолжить' : 'Пауза') + (S.T.end ? btn('plus', '+30 секунд') : '') + btn('askskip', 'Пропустить') : '');
  net(); timer(); $('#paused').hidden = !(game && S.paused && !U.ov);
  if (game && S.toast && S.toast.n !== U.tn) { if (U.tn !== undefined || S.toast.n === 1) { U.toastT = Date.now(); } U.tn = S.toast.n; } const tt = game && U.toastT && Date.now() - U.toastT < 4500 ? S.toast.txt : ''; morph($('#toast'), tt ? `<p data-k="${U.tn}">${esc(tt)}</p>` : '');
  fitText($('#stage')); focusFix(); if (E) TV._drawn = E.S.k;
}
// Нет связи: говорим вслух, иначе кажется, что игра зависла
let downAt = 0; function net() { const E = TV.E, n = Date.now(), dn = U.view === 'game' && BROKERS.length && !TV.up; if (!dn) downAt = 0; else if (!downAt) downAt = n; const x = U.view !== 'game' ? '' : dn && n - downAt > 8000 ? 'Нет интернета. Телефоны не видят игру' : E.out ? 'Телефоны не на связи. Игра ждёт' : ''; morph($('#net'), x ? `<p>${x}</p>` : ''); }
function timer() { const E = TV.E; const S = E && E.S; const show = U.view === 'game' && S.T.end && TIMED(S.ph) && !U.ov; morph($('#timer'), show ? dialTimer(E.left(), S.dur, !!S.paused) : ''); }

// Иней: проигрываем кусочек видео таяния, когда вернулась деталь, и замираем
const VG = $('#vg'), VM = $('#vm'); let fT = 0, fInit = false;
function frost(p, gone) {
  const el = $('#frost'); el.style.setProperty('--fs', 1 + p * .55 + (gone ? .5 : 0)); el.style.setProperty('--fo', gone ? .0 : 1 - p * .3);
  const t = .05 + p * 7.3; if (Math.abs(t - fT) < .01) return; const back = t < fT; fT = t; if (VM.readyState < 1) return; if (back || !fInit) VM.currentTime = t; else VM.play().catch(() => { VM.currentTime = fT; });
}
VM.addEventListener('timeupdate', () => { if (!VM.paused && VM.currentTime >= fT) VM.pause(); });
VM.addEventListener('loadeddata', () => { VM.currentTime = fT || .05; fInit = true; if (VG.ended || VG.paused || VG.error) $('#frost').classList.add('melt'); }, { once: true });
VG.addEventListener('ended', () => $('#frost').classList.add('melt')); VG.addEventListener('error', () => $('#frost').classList.add('melt'));

// Салют
const FW = { // всё считается от времени, поэтому салют одинаков на любом мониторе
  s: [], on: false,
  shell(t, w, h) {
    const C = [['255,139,61', '255,226,160'], ['255,226,160', '255,255,255'], ['143,211,234', '255,255,255'], ['255,139,61', '143,211,234']], [a, b] = pick(C), R = h * (.5 + Math.random() * .35), p = [];
    for (let k = 0; k < 2; k++) { const n = k ? 44 : 84; for (let i = 0; i < n; i++) { const g = (i + Math.random() * .6) / n * 6.283, v = R * (k ? .48 : 1) * (.86 + Math.random() * .22); p.push({ x: Math.cos(g) * v, y: Math.sin(g) * v, c: k ? b : a, l: 1.5 + Math.random() * .7, f: Math.random() * 6 }); } }
    this.s.push({ t, X: w * (.08 + Math.random() * .84), Y: h * (.12 + Math.random() * .38), dx: (Math.random() - .5) * w * .08, c: a, p, up: .55, bang: false });
  },
  run() {
    if (this.on) return; this.on = true; const c = $('#fw'), x = c.getContext('2d'); let last = -9;
    const step = ms => {
      const t = ms / 1000, S = TV.E && TV.E.S, st = S && S.ph === 'strike', go = st || S && S.ph === 'title' && TV.now() - S.T.start < 25000, w = Math.min(1920, innerWidth), h = Math.round(w * innerHeight / innerWidth);
      if (!go && !this.s.length) { this.on = false; x.clearRect(0, 0, c.width, c.height); return; }
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else x.clearRect(0, 0, w, h);
      if (go && t - last > (st ? .42 : 1.1)) { last = t; this.shell(t, w, h); if (st && Math.random() < .35) this.shell(t + .12, w, h); }
      x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
      const D = 2.1, at = q => (1 - Math.exp(-D * q)) / D, G = h * .07;
      for (const s of this.s) {
        const e = t - s.t; if (e < 0) continue;
        if (e < s.up) { const k = 1 - (1 - e / s.up) ** 2, k0 = 1 - (1 - Math.max(0, e - .09) / s.up) ** 2, y = q => h + (s.Y - h) * q, X = q => s.X - s.dx * (1 - q); x.strokeStyle = `rgba(${s.c},.9)`; x.lineWidth = w / 520; x.beginPath(); x.moveTo(X(k0), y(k0)); x.lineTo(X(k), y(k)); x.stroke(); continue; }
        const q = e - s.up, q0 = Math.max(0, q - .13); if (!s.bang) { s.bang = true; if (st || Math.random() < .5) snd.boom(); }
        if (q < .22) { const r = h * .2, g = x.createRadialGradient(s.X, s.Y, 0, s.X, s.Y, r); g.addColorStop(0, `rgba(${s.c},${.55 * (1 - q / .22)})`); g.addColorStop(1, `rgba(${s.c},0)`); x.fillStyle = g; x.fillRect(s.X - r, s.Y - r, r * 2, r * 2); }
        for (const o of s.p) { const L = 1 - q / o.l; if (L <= 0) continue; const tw = L < .45 ? .55 + .45 * Math.sin(q * 26 + o.f) : 1; x.strokeStyle = `rgba(${o.c},${Math.min(1, L * 1.7) * tw})`; x.lineWidth = w / 560 * (.5 + L * .7); x.beginPath(); x.moveTo(s.X + o.x * at(q0), s.Y + o.y * at(q0) + G * q0 * q0); x.lineTo(s.X + o.x * at(q), s.Y + o.y * at(q) + G * q * q); x.stroke(); }
      }
      this.s = this.s.filter(s => t - s.t < s.up + 2.3); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
};

// ---------- пульс ----------
let lastSec = -1, lastSave = 0, bellN = -1, lastR = 0;
function beat() {
  const E = TV.E; if (!E || TV.frozen) return; const S = E.S, n = Date.now(); E.tick(); TV.bots.tick(); dropOv();
  if (S.ph === 'count') { const s = Math.ceil((S.midnight - TV.now()) / 1000); if (s !== lastSec) { lastSec = s; if (s <= 10 && s > 0) snd.t(880, .12, .12, 'triangle'); render(); } }
  else if (S.ph === 'strike') { FW.run(); const b = Math.floor((TV.now() - S.T.start) / 2000); if (b !== bellN && b < 12) { bellN = b; snd.bell(); } }
  else if (S.ph === 'title') { bellN = -1; if (TV.now() - S.T.start < 25000) FW.run(); }
  else if (S.T.end && !S.paused && TIMED(S.ph)) { const s = Math.ceil(E.left() / 1000); if (s !== lastSec) { lastSec = s; if (s <= 5 && s > 0) snd.tick(); } }
  const slow = n - lastR > 250; if (E.dirty) { HOST.push(); E.dirty = false; render(); lastR = n; if (n - lastSave > 400) { lastSave = n; save(); } }
  else { HOST.push(); if (slow) { lastR = n; if (S.ph === 'inter' || U.toastT && n - U.toastT < 6000) render(); else { timer(); net(); } } }
  if (n - lastSave > 1500) { lastSave = n; save(); }
}
function ticker(f, ms) { try { const w = new Worker(URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`]))); w.onmessage = f; w.onerror = () => setInterval(f, ms); } catch (e) { setInterval(f, ms); } } // в фоновой вкладке обычный таймер засыпает

(function init() {
  if (/Mobi|iPhone/.test(navigator.userAgent) && Math.min(screen.width, screen.height) < 560 && !Q.has('tv')) { location.replace('play.html'); return; }
  preload(ARTS); layout(); wakeUI(); chrome_(); VG.currentTime = 3.6; VG.play().catch(() => $('#frost').classList.add('melt'));
  const room = ss.get('live'), s = [ls.get('save'), ss.get('demo')].find(x => x && x.S && x.S.room === room);
  if (room && s) { $('#frost').classList.add('melt'); openGame(s, false); } else { U.sel = SAVED() ? 'cont' : 'start'; menuSay(); render(); }
  document.fonts && document.fonts.ready.then(() => { $$('[data-fit]').forEach(e => e._sig = ''); render(); });
  ticker(beat, 100);
})();
