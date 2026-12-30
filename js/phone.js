// Телефон игрока: показывает присланное и отправляет ответы. Решений сам не принимает.
const A = { dev: '', room: '', net: null, st: null, end: 0, cur: 0, cover: false, sheet: null, pong: 0, q: [], n: 0, opt: {}, up: 0, join: { av: '', name: '', err: '', busy: false, open: false }, half: {}, pad: '', mDone: null };
const D = ss.get('drafts') || {}; const saveD = () => ss.set('drafts', D);
const now = () => Date.now();

// У каждой вкладки свой номер устройства, иначе две вкладки одного браузера стали бы одним игроком.
async function claimDev() {
  const free = async id => { if (!navigator.locks) return true; for (let i = 0; i < 4; i++) { const ok = await new Promise(r => navigator.locks.request('ny27-' + id, { ifAvailable: true }, l => { r(!!l); return l ? new Promise(() => { }) : null; }).catch(() => r(true))); if (ok) return true; await new Promise(r => setTimeout(r, 250)); } return false; };
  for (const id of [Q.get('dev'), ss.get('dev'), ls.get('dev')]) if (id && await free(id)) { ss.set('dev', id); if (!ls.get('dev')) ls.set('dev', id); return id; }
  const id = rid(12); await free(id); ss.set('dev', id); if (!ls.get('dev')) ls.set('dev', id); return id;
}

// ---------- связь ----------
function connect(room) {
  if (A.net) A.net.close(); A.room = room; A.st = null; A.pong = 0; A.t0 = now(); ls.set('room', room); ss.set('room', room);
  A.net = new Net(room, on, n => { A.up = n; if (n) hi(); draw(); }); A.net.sub('d/' + A.dev); A.net.sub('all'); setTimeout(hi, 250); draw();
}
const hi = () => A.net && A.net.send('h', { t: 'hi', d: A.dev, e: A.st ? A.st.e : 0, v: A.st ? A.st.v : 0 });
function on(t, m) {
  A.pong = now();
  if (m.t === 'tv') return hi(); if (m.t === 'pong') return draw();
  if (m.t === 'ack') { const x = A.q.find(q => q.n === m.n); A.q = A.q.filter(q => q.n !== m.n); if (x && x.cb) x.cb(m.r || {}); else if (x && m.r && m.r.no) { delete A.opt[x.key]; if (A.auto === x.key) A.auto = null; draw(); } return; } // телевизор не принял ответ: снова даём ответить
  if (m.t === 'st') {
    if (!A.st || m.e > A.st.e || (m.e === A.st.e && m.v >= A.st.v)) {
      const v0 = view(), k0 = v0 && v0.k, n0 = A.st ? A.st.views.length : 0; A.st = m; A.end = {}; m.views.forEach(v => { if (v.left !== null) A.end[v.me.id] = now() + v.left; if (v.scr && v.scr.t === 'count') A.mid = now() + v.scr.ms; });
      if (A.cur >= m.views.length) A.cur = 0; const v = view();
      if (v && v.k !== k0) { A.pad = ''; if (m.views.length > 1 && n0) { const i = m.views.findIndex(needs); if (i >= 0) { A.cur = i; A.cover = true; } } if (m.views.some(needs) && navigator.vibrate) try { navigator.vibrate(60); } catch (e) { } clearInterval(A.ht); A.holdOn = false; if (A.sheet === 'cap') A.sheet = null; }
      if (v && v.scr.bad !== A.badN) { if (A.badN !== undefined) { A.pad = ''; if (navigator.vibrate && v.scr.bad) try { navigator.vibrate([40, 40, 90]); } catch (e) { } } A.badN = v.scr.bad; }
      draw();
    }
    A.net.send('h', { t: 'got', d: A.dev, e: m.e, v: m.v });
  }
}
function send(a, cb, pid) { const v = view(), x = { n: A.dev.slice(0, 4) + now().toString(36) + (A.n++), m: { t: 'act', d: A.dev, p: pid || (v && v.me.id), a: { k: v && v.k, ...a } }, cb, key: v && key(v), at: 0, tr: 0 }; A.q.push(x); pump(); }
function pump() { const n = now(); for (const x of A.q) if (n - x.at > Math.min(4000, 900 + x.tr * 500)) { x.at = n; x.tr++; A.net.send('h', { ...x.m, n: x.n }); } A.q = A.q.filter(x => x.tr < 40); }
const soft = (a, pid) => { const v = view(); A.net.send('h', { t: 'soft', d: A.dev, p: pid || v.me.id, a: { k: v.k, ...a } }); };
const lat = s => s.toUpperCase().replace(/[АВСЕНКМРТХ]/g, c => 'ABCEHKMPTX'['АВСЕНКМРТХ'.indexOf(c)]).replace(/[^A-Z0-9]/g, ''); // код часто набирают русскими буквами
const view = () => A.st && A.st.views[A.cur];
function needs(v) { const s = v.scr; if (!s || v.paused) return false; if (['text', 'ok', 'clue'].includes(s.t)) return !s.sent; if (['pick', 'num', 'doors', 'tf', 'who'].includes(s.t)) return s.sel === undefined; if (s.t === 'dial') return !s.ready; if (s.t === 'lever') return !s.down; return s.t === 'code' || s.t === 'hold'; }

// ---------- экраны ----------
const B = (a, l, c = '', x = '') => `<button class="b ${c}" data-a="${a}" ${x}>${l}</button>`;
const key = v => v.k + '.' + v.me.id + (v.scr && v.scr.n && v.scr.t === 'who' ? '.' + v.scr.n : '');
const sel = v => A.opt[key(v)] !== undefined ? A.opt[key(v)] : v.scr.sel;
function draw() {
  const st = A.st, v = view(); let h;
  if (!A.room) h = `<section class="c" data-k="room"><h1>Спасти 2027-й</h1><p>Введи код с большого экрана</p><input id="room" class="code" maxlength="5" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="•••••">${A.rerr ? `<p class="err">${A.rerr}</p>` : ''}${B('room', 'Войти', 'hot')}</section>`;
  else if (!st) h = `<section class="c" data-k="wait"><div class="ld"><i></i></div><h1>Ищу телевизор</h1><p>Комната ${esc(A.room)}. ${A.up ? 'Интернет есть, жду ответа большого экрана.' : 'Подключаюсь…'}</p>${now() - (A.t0 || 0) > 12000 ? `<p>Долго? Проверь, что на телевизоре тот же код, или переключись между Wi-Fi и мобильным интернетом.</p>${B('newroom', 'Другой код')}` : ''}</section>`;
  else if (!v || A.join.open) h = joinScr(st, !!v);
  else if (A.cover && st.views.length > 1) h = `<section class="c cover" data-k="cov${v.me.id}"><p>Передай устройство</p><div class="huge">${v.me.av}</div><h1>${esc(v.me.name)}</h1>${B('uncover', 'Это я', 'hot')}</section>`;
  else h = main(st, v);
  morph($('#app'), h); morph($('#sheet'), v && !A.cover && A.sheet ? sheet(v) : ''); after(v);
}
function joinScr(st, add) {
  const j = A.join; if (!j.av || !st.free.includes(j.av)) j.av = st.free.includes(ls.get('av')) && !add ? ls.get('av') : st.free[0];
  return `<section class="join" data-k="join${add}"><h1>${add ? 'Ещё один игрок' : 'Как тебя зовут?'}</h1>${st.full ? '<p>Все 10 мест заняты.</p>' : `<input id="name" maxlength="${LIM.name}" autocomplete="off" placeholder="Имя">${j.err ? `<p class="err">${esc(j.err)}</p>` : ''}<div class="avg">${st.free.map(a => `<button data-a="av" data-v="${a}" class="${a === j.av ? 'on' : ''}">${a}</button>`).join('')}</div>${B('join', j.busy ? 'Захожу…' : 'Войти в игру', 'hot')}`}${add ? B('nojoin', 'Отмена') : st.back.length ? `<p class="or">Уже играешь? Вернись на своё место:</p><div class="ppl">${st.back.map(p => `<button data-a="claim" data-v="${p.id}">${p.av} ${esc(p.name)}</button>`).join('')}</div>` : ''}</section>`;
}
function main(st, v) {
  const s = v.scr, many = st.views.length > 1, multi = many ? `<div class="sw">${st.views.map((x, i) => `<button data-a="sw" data-v="${i}" class="${i === A.cur ? 'on' : ''} ${needs(x) ? 'nd' : ''}">${x.me.av} ${esc(x.me.name)}</button>`).join('')}</div>` : '';
  const nx = many && !needs(v) ? st.views.findIndex((x, i) => i !== A.cur && needs(x)) : -1, c = v.cap || [], mn = c.find(x => x.main), inl = mn && ['lobby', 'inter'].includes(v.ph);
  return `<header class="top"><span class="me">${v.me.av} <b>${esc(v.me.name)}</b></span><span class="tm" data-live></span><span class="sc">${isk(v.me.score)}</span></header>${multi}
<section class="body t-${s.t} ${s.good ? 'good' : ''} ${s.ghost ? 'ghost' : ''} ${v.paused ? 'psd' : ''}" data-k="${v.k}.${v.me.id}.${s.t}">${v.paused ? '<div class="pau"><h1>Пауза</h1><p>Скоро продолжим</p></div>' : (W[s.t] || W.info)(s, v)}</section>
${nx >= 0 ? B('sw', 'Передать: ' + st.views[nx].me.av + ' ' + esc(st.views[nx].me.name), 'hot nxt', `data-v="${nx}"`) : ''}
${s.pr && !v.paused ? `<div class="buy"><span>Запас: ${s.pool}</span>${B('buy', `Подсказка · ${s.pr.hint}`, '', `data-v="hint" ${s.canHint && s.pool >= s.pr.hint ? '' : 'disabled'}`)}${B('buy', `+30 сек · ${s.pr.time}`, '', `data-v="time" ${s.pool >= s.pr.time ? '' : 'disabled'}`)}</div>` : ''}
${inl ? B('cap', mn.l, 'hot capm', `data-v="${mn.a}" ${mn.off ? 'disabled' : ''}`) : ''}
<nav class="bot">${v.ms.length ? B('sheet', `Миссии${v.ms.some(m => !m.st) ? `<u>${v.ms.filter(m => !m.st).length}</u>` : ''}`, '', 'data-v="ms"') : ''}${v.me.cap ? B('sheet', 'Пульт', 'cp', 'data-v="cap"') : ''}${B('sheet', 'Ещё', '', 'data-v="more"')}</nav>`;
}
const listS = s => Array.isArray(s) ? `<ul>${s.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : s ? `<p>${esc(s)}</p>` : '';
const mini = (s, t) => gauge({ target: t === undefined ? null : t, avg: null }) + `<div class="ends"><b>${esc(s.spec[0])}</b><b>${esc(s.spec[1])}</b></div>`;
const W = {
  info: s => `<div class="inf"><h1>${esc(s.h)}</h1>${s.spec ? mini(s, s.target) : ''}${listS(s.s)}${s.sub ? `<p class="sub">${esc(s.sub)}</p>` : ''}${s.rest ? B('rest', 'Я снова в игре', 'hot', 'data-v="0"') : ''}${s.fest ? '<div class="fest">🎉</div>' : ''}</div>`,
  lobby: (s, v) => { const o = v.people.filter(p => p.id !== v.me.id); return `<h1>Ты в игре!</h1><p>${o.length ? 'С кем ты пришёл? Вас разведут по разным командам.' : 'Жди остальных. Имена появятся здесь.'}</p><div class="ppl">${o.map(p => `<button data-a="pair" data-v="${p.id}" class="${(A.opt.pair !== undefined ? A.opt.pair : v.pair) === p.id ? 'on' : ''}">${p.av} ${esc(p.name)}</button>`).join('')}</div>${o.length ? '<p class="sub">Пришёл без пары? Ничего не нажимай.</p>' : ''}`; },
  ok: (s, v) => `<h1>${esc(s.h)}</h1>${listS(s.s)}${B('ok', s.sent || sel(v) !== undefined ? 'Ждём остальных' : s.b, s.sent || sel(v) !== undefined ? '' : 'hot', s.sent ? 'disabled' : '')}`,
  text: (s, v) => { const ed = A.edit === key(v), done = (s.sent || A.opt[key(v)]) && !ed; return done ? `<div class="inf"><h1>Записано</h1>${(s.val || []).map(x => x ? `<p class="qt">${esc(x)}</p>` : '').join('')}${B('edit', 'Исправить')}</div>` : `<h1>${esc(s.h)}</h1>${s.f.map((f, i) => `<label class="${f.bad ? 'bad' : ''} ${f.q ? 'q' : ''}"><span>${esc(f.l)}</span><textarea data-i="${i}" maxlength="${f.max}" rows="2"></textarea></label>`).join('')}${B('text', 'Готово', 'hot')}${A.err ? `<p class="err">${esc(A.err)}</p>` : ''}${s.hints ? `<p class="sub">О чём? ${s.hints.map(esc).join(', ')}.</p>` : ''}`; },
  clue: (s, v) => { const done = s.sent || A.opt[key(v)]; return done ? `<div class="inf"><h1>«${esc(s.val || '')}»</h1><p>Подсказка ушла на экран</p></div>` : `<h1>${esc(s.h)}</h1>${mini(s, s.target)}<textarea data-i="0" maxlength="${s.max}" rows="1" placeholder="Подсказка"></textarea>${B('clue', 'Отправить', 'hot')}<p class="sub">${esc(s.s)}${s.sub ? '<br>' + esc(s.sub) : ''}</p>`; },
  pick: (s, v) => `<h1 class="${s.h.length > 60 ? 'sm' : ''}">${esc(s.h)}</h1>${s.s ? `<p>${esc(s.s)}</p>` : ''}<div class="ops">${s.o.map((o, i) => `<button data-a="pick" data-v="${i}" class="${sel(v) === i ? 'on' : ''}" ${s.mine === i ? 'disabled' : ''}>${s.ab ? `<b class="ab">${'АБВ'[i]}</b>` : ''}${esc(o)}${s.mine === i ? '<small>это твоё</small>' : ''}</button>`).join('')}</div>`,
  num: (s, v) => `<h1>${esc(s.h)}</h1><p>${esc(s.s)}</p><div class="nums">${[...Array(s.n + 1).keys()].map(i => `<button data-a="pick" data-v="${i}" class="${sel(v) === i ? 'on' : ''}">${i}</button>`).join('')}</div>`,
  dial: (s, v) => { const x = dv(v); return `<h1>${esc(s.h)}</h1><div id="gz">${gauge({ avg: x })}</div><div class="ends"><b>${esc(s.spec[0])}</b><b>${esc(s.spec[1])}</b></div><input type="range" id="rng" min="0" max="100" step="0.5" aria-label="Стрелка">${B('ready', s.ready || A.opt[key(v)] ? 'Готово. Ждём команду' : 'Готово', s.ready || A.opt[key(v)] ? '' : 'hot')}`; },
  doors: (s, v) => `<h1>${esc(s.h)}</h1><p>${esc(s.s)}</p><div class="drs ${s.ice ? 'ice' : ''}">${s.o.map((o, i) => `<button data-a="pick" data-v="${i}" class="${sel(v) === i ? 'on' : ''}"><img src="${ART('door-' + (i + 1))}" alt="${o[0]}">${esc(o[1])}</button>`).join('')}</div>`,
  tf: (s, v) => `<h1>${esc(s.h)}</h1><div class="tf"><button data-a="tf" data-v="1" class="${sel(v) === true ? 'on' : ''}">Правда</button><button data-a="tf" data-v="0" class="${sel(v) === false ? 'on' : ''}">Ложь</button></div>`,
  lever: s => `<h1>${s.down ? 'Рычаг нажат' : 'Твой рычаг'}</h1><button class="lvr ${s.down ? 'dn' : ''}" data-a="lever" data-k="l${s.bad}" ${s.down ? 'disabled' : ''}><span>${s.g}</span></button><div class="clue"><small>Твоя подсказка, прочти вслух</small><p>${s.clue.map((c, i) => i === 1 ? c : `<span>${c}</span>`).join(' ')}</p></div>`,
  code: s => `<h1>${esc(s.h)}</h1>${s.half.map(h => `<p class="rule">${h[0]}<span>${h[1]}</span>${h[2]}</p>`).join('')}${s.pad ? `<div class="scrn" data-k="s${s.bad}">${[...Array(s.n).keys()].map(i => `<b>${A.pad[i] || ''}</b>`).join('')}</div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'ОК'].map(k => `<button data-a="key" data-v="${k}" class="${k === 'ОК' ? 'hot' : ''}">${k}</button>`).join('')}</div>` : '<p class="sub">Читай вслух. Экран не показывай.</p>'}`,
  who: (s, v) => `<h1>${esc(s.h)}</h1><p class="qt">${esc(s.s)}</p><div class="ops two">${s.o.map(o => `<button data-a="pick" data-v="${o.id}" class="${sel(v) === o.id ? 'on' : ''}" ${o.cut ? 'disabled' : ''}>${esc(o.l)}</button>`).join('')}</div>`,
  hold: s => `<h1>${esc(s.h)}</h1><button id="hold" class="${A.holdOn ? 'on' : ''} ${s.full ? 'full' : ''}">${A.holdOn ? 'Держи!' : 'Нажми и держи'}</button><p>${esc(s.s)}</p>`,
  count: s => `<div class="inf"><h1>${esc(s.h)}</h1><div class="big" data-live="mid"></div><p>Поднимай глаза на большой экран</p></div>`
};
const dv = v => D['a' + key(v)] !== undefined ? D['a' + key(v)] : v.scr.val !== undefined ? v.scr.val : 50;
function sheet(v) {
  let h = ''; const c = v.cap || [];
  if (A.sheet === 'ms') h = A.mDone !== null ? `<h2>Кого поймал?</h2><p class="qt">${esc((v.ms.find(m => m.m === A.mDone) || {}).t)}</p><div class="ppl">${v.people.filter(p => p.id !== v.me.id && p.id !== v.pair).map(p => `<button data-a="mwho" data-v="${p.id}">${p.av} ${esc(p.name)}</button>`).join('')}</div>${B('mback', 'Назад')}` : `<h2>Тайные миссии</h2><p class="sub">Выполни незаметно: 3 искры. Спросили «Это задание?» — миссия провалена. На партнёре не считается.</p>${v.ms.map(m => `<div class="ms s${m.st}"><p>${esc(m.t)}</p>${m.st ? `<em>${m.st === 1 ? 'Пойман: ' + esc(m.who) + ' · +3' : 'Провалена'}</em>` : `<div>${B('mdone', 'Сделано', 'hot', `data-v="${m.m}"`)}${B('mfail', 'Раскусили', '', `data-v="${m.m}"`)}</div>`}</div>`).join('')}<p class="sub">Новые миссии появятся в перерыве.</p>`;
  if (A.sheet === 'cap') h = A.ask ? `<h2>${esc(A.ask.l)}?</h2>${B('cap', 'Да', 'hot', `data-v="${A.ask.a}" data-y="1"`)}${B('noask', 'Нет')}` : `<h2>Пульт капитана</h2>${c.length ? c.map(x => B('cap', x.l, x.main ? 'hot' : '', `data-v="${x.a}" ${x.off ? 'disabled' : ''} ${x.ask ? 'data-ask="1"' : ''} data-on="${x.on ? 1 : 0}"`)).join('') : '<p>Сейчас всё идёт само.</p>'}<h3>Передать пульт</h3><div class="ppl">${v.people.filter(p => p.id !== v.me.id && !p.off).map(p => `<button data-a="pass" data-v="${p.id}">${p.av} ${esc(p.name)}</button>`).join('')}</div>${v.ph === 'lobby' && v.people.length > 1 ? `<h3>Убрать из комнаты</h3><div class="ppl">${v.people.filter(p => p.id !== v.me.id).map(p => `<button data-a="kick" data-v="${p.id}">${p.av} ${esc(p.name)} ✕</button>`).join('')}</div>` : ''}`;
  if (A.sheet === 'more') h = `<h2>${v.me.av} ${esc(v.me.name)}</h2>${B('rest', v.me.rest ? 'Я снова в игре' : 'Отдыхаю', v.me.rest ? 'hot' : '', `data-v="${v.me.rest ? 0 : 1}"`)}<p class="sub">${v.me.rest ? '' : 'Игра не будет тебя ждать. Вернуться можно в любой момент.'}</p>${A.st.full ? '' : B('addp', 'Ещё игрок на этом устройстве')}<p class="sub">Комната ${esc(A.room)}. Серверов связи: ${A.up}.</p>`;
  return `<div class="shb" data-a="shut"></div><div class="sh" data-k="${A.sheet}${A.mDone !== null ? 'w' : ''}${A.ask ? 'a' : ''}">${h}${B('shut', 'Закрыть', 'x')}</div>`;
}
function after(v) {
  if (v) for (const t of $$('textarea', $('#app'))) if (!t._in) { t._in = 1; const d = D['t' + key(v)] || v.scr.val; const x = Array.isArray(d) ? d[t.dataset.i] : d; if (x) t.value = x; }
  const r = $('#rng'); if (r && !r._in) { r._in = 1; r.value = dv(v); } const nm = $('#name'); if (nm && !nm._in) { nm._in = 1; if (!A.join.open) nm.value = ls.get('name') || ''; }
  live();
}
function live() {
  const v = view(), t = $('.top .tm'); if (t && v) { const e = A.end[v.me.id]; const l = e ? Math.max(0, e - now()) : null; const x = l === null || v.paused || !TIMED(v.ph) ? '' : mmss(l); if (t.textContent !== x) t.textContent = x; t.classList.toggle('hot', l !== null && l < 10000); }
  const m = $('[data-live=mid]'); if (m && A.mid) m.textContent = hhmmss(A.mid - now());
  const bad = A.room && A.st && now() - A.pong > 14000; $('#lost').hidden = !bad;
}
const vals = () => $$('textarea', $('#app')).map(t => t.value.trim());
function submitText(auto) {
  const v = view(), s = v.scr, t = vals(); if (s.t === 'clue') { if (!t[0]) return; A.opt[key(v)] = 1; v.scr.val = t[0]; send({ a: 'clue', t: t[0] }); return draw(); }
  if (s.a === 'facts' && !auto && t.some(x => !x)) { A.err = 'Заполни все три строки'; return draw(); }
  if (!t.some(Boolean)) { if (!auto) { A.err = 'Напиши хоть что-нибудь'; draw(); } return; }
  A.err = ''; A.edit = null; A.opt[key(v)] = 1; v.scr.val = t; D['t' + key(v)] = t; saveD(); if (document.activeElement) document.activeElement.blur(); send({ a: s.a, t: s.a === 'fjoke' ? t[0] : t }); draw();
}

// ---------- нажатия ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, x = b.dataset.v, v = view(), s = v && v.scr; wlock();
  switch (a) {
    case 'room': { const r = lat($('#room').value); A.rerr = r.length === 5 ? '' : 'В коде пять букв и цифр. Он под QR-кодом на телевизоре'; if (A.rerr) return draw(); { history.replaceState(null, '', location.pathname + '?r=' + r); connect(r); } return; }
    case 'newroom': A.net.close(); A.net = null; A.room = ''; A.st = null; return draw();
    case 'av': A.join.av = x; return draw();
    case 'join': { const n = $('#name').value.trim(), j = A.join; if (!n) { j.err = 'Напиши имя'; return draw(); } if (j.busy) return; j.busy = true; j.err = ''; if (!j.open) { ls.set('name', n); ls.set('av', j.av); } send({ a: 'join', name: n, av: j.av }, r => { j.busy = false; if (r.err) j.err = r.err; else { j.av = ''; j.open = false; } draw(); }); return draw(); }
    case 'claim': return send({ a: 'claim', id: x }, r => { A.join.err = r.err || ''; draw(); });
    case 'addp': A.join.open = true; A.join.av = ''; A.sheet = null; return draw(); case 'nojoin': A.join.open = false; return draw();
    case 'sw': if (+x === A.cur) return; A.cur = +x; A.cover = true; A.sheet = null; A.edit = null; A.pad = ''; return draw(); case 'uncover': A.cover = false; return draw();
    case 'sheet': A.sheet = A.sheet === x ? null : x; A.mDone = null; A.ask = null; return draw(); case 'shut': A.sheet = null; return draw();
    case 'pair': { const p = v.pair === x ? null : x; send({ a: 'pair', to: p }); v.pair = p; return draw(); }
    case 'ok': A.opt[key(v)] = 1; send({ a: s.a }); return draw();
    case 'text': case 'clue': return submitText(); case 'edit': A.edit = key(v); return draw();
    case 'pick': { const val = s.t === 'who' ? x : +x; A.opt[key(v)] = val; send({ a: s.a, v: s.vals ? s.vals[val] : val }); return draw(); }
    case 'tf': A.opt[key(v)] = x === '1'; send({ a: 'tf', v: x === '1' }); return draw();
    case 'ready': A.opt[key(v)] = 1; send({ a: 'ready', v: dv(v) }); return draw();
    case 'lever': return send({ a: 'lever' });
    case 'key': if (x === '⌫') A.pad = A.pad.slice(0, -1); else if (x === 'ОК') { if (A.pad.length === s.n) send({ a: 'code', v: A.pad }); } else if (A.pad.length < s.n) A.pad += x; return draw();
    case 'buy': return send({ a: 'buy', v: x });
    case 'rest': A.sheet = null; v.me.rest = x === '1'; return send({ a: 'rest', on: x === '1' });
    case 'mdone': A.mDone = +x; return draw(); case 'mback': A.mDone = null; return draw(); case 'mfail': return send({ a: 'm.fail', m: +x });
    case 'mwho': send({ a: 'm.done', m: A.mDone, who: x }); A.mDone = null; return draw();
    case 'noask': A.ask = null; return draw(); case 'pass': A.sheet = null; send({ a: 'c.pass', to: x }); return draw(); case 'kick': return send({ a: 'c.kick', to: x });
    case 'cap': { if (b.dataset.ask && !b.dataset.y) { A.ask = v.cap.find(c => c.a === x); return draw(); } A.ask = null; if (x !== 'c.pause' && x !== 'c.plus') A.sheet = null; send({ a: x, on: b.dataset.on === '1' }); return draw(); }
  }
});
document.addEventListener('input', e => {
  const v = view(), t = e.target; if (t.id === 'room') { t.value = lat(t.value); if (A.rerr) { A.rerr = ''; draw(); } return; } if (!v) return;
  if (t.tagName === 'TEXTAREA') { D['t' + key(v)] = $$('textarea', $('#app')).map(x => x.value); saveD(); return; }
  if (t.id === 'rng') { D['a' + key(v)] = +t.value; morph($('#gz'), gauge({ avg: +t.value })); if (A.opt[key(v)] || v.scr.ready) { delete A.opt[key(v)]; v.scr.ready = false; send({ a: 'ready', v: +t.value, on: false }); draw(); } clearTimeout(A.rt); const go = () => { A.ra = now(); soft({ a: 'arrow', v: +t.value }); }; if (now() - (A.ra || 0) > 220) go(); else A.rt = setTimeout(go, 220); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { if (e.target.id === 'name') $('[data-a=join]').click(); if (e.target.id === 'room') $('[data-a=room]').click(); } });
// Кнопка «держи»: шлём сигнал каждые полсекунды, пропал сигнал — значит отпустили
const hold = onn => { if (A.holdOn === onn) return; A.holdOn = onn; clearInterval(A.ht); const go = () => A.st && A.st.views.forEach(v => soft({ a: 'hold', on: onn }, v.me.id)); go(); if (onn) A.ht = setInterval(go, 500); else setTimeout(go, 150); draw(); };
document.addEventListener('pointerdown', e => { const h = e.target.closest('#hold'); if (h) { e.preventDefault(); try { h.setPointerCapture(e.pointerId); } catch (x) { } hold(true); } });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => A.holdOn && hold(false));
document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') e.preventDefault(); });

let WL = null; async function wlock() { try { if (!WL && document.visibilityState === 'visible') { WL = await navigator.wakeLock.request('screen'); WL.addEventListener('release', () => WL = null); } } catch (e) { WL = null; } }
function woke() { if (document.visibilityState !== 'visible') { if (A.holdOn) hold(false); return; } wlock(); if (!A.net) return; hi(); setTimeout(() => { if (now() - A.pong > 2500) { A.net.kick(); A.kick = now(); } }, 2500); }
document.addEventListener('visibilitychange', woke); addEventListener('pageshow', woke); addEventListener('online', woke);

(async () => {
  A.dev = await claimDev(); const r = (Q.get('r') || ss.get('room') || '').toUpperCase(); if (/^[A-Z0-9]{5}$/.test(r)) connect(r); else draw();
  let last = 0; setInterval(() => {
    const n = now(); if (!A.net) return; pump(); if (n - last > (A.st ? 4000 : 1800)) { last = n; hi(); if (!A.st) draw(); }
    if (document.visibilityState === 'visible' && n - Math.max(A.pong, A.t0) > 16000 && n - (A.kick || 0) > 15000) { A.kick = n; A.net.kick(); }
    const v = view(); if (v && !A.cover && ['text', 'clue'].includes(v.scr.t) && !v.paused && !v.scr.sent && !A.opt[key(v)] && A.end[v.me.id] && n >= A.end[v.me.id] - 200 && A.auto !== key(v)) { A.auto = key(v); submitText(true); }
    live();
  }, 250);
  setTimeout(() => preload([1, 2, 3, 4].map(i => 'door-' + i)), 2500);
})();
