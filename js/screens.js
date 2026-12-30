// Экраны телевизора: из состояния в разметку. Сцена 1920×1080, всё важное внутри полей 96/54.
const T_ = id => esc(TV.E.tag(id));
const av = (i, x = '') => `<span class="ava ${x}" title="${esc(TV.E.nm(i))}">${TV.E.p(i) ? TV.E.p(i).av : ''}</span>`;
const who = (i, x = '') => `<span class="who ${x}">${av(i)}<b>${esc(TV.E.nm(i))}</b></span>`;
const plus = (g, i) => g && g[i] ? `<em class="pl">+${g[i]}</em>` : '';
const btn = (act, label, o = {}) => `<button data-f ${o.first ? 'data-first' : ''} class="btn ${o.c || ''}" data-act="${act}" ${o.v !== undefined ? `data-v="${esc(o.v)}"` : ''}>${label}</button>`;
const head = (t, s = '') => `<header class="hd"><h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</header>`;
// Кто уже ответил. secret — только число, чтобы не выдать авторов и голоса
function strip(ids, did, secret, word = 'ответили') {
  const E = TV.E, n = ids.filter(did).length;
  if (secret) return `<footer class="ft"><p class="cnt">${word[0].toUpperCase() + word.slice(1)}: <b>${n}</b> из ${ids.length}</p></footer>`;
  return `<footer class="ft"><div class="avs">${ids.map(i => `<span class="ava ${did(i) ? 'ok' : 'no'}">${E.p(i).av}</span>`).join('')}</div></footer>`;
}
const wrap = (k, cls, html) => `<section class="scr ${cls}" data-k="${k}">${html}</section>`;
const fit = (t, a, b, c = '') => `<div class="fit ${c}" data-fit="${a},${b}"><span>${t}</span></div>`;

const SCREENS = {
  lobby(E, S) {
    const url = TV.joinURL(), n = S.ord.length, ready = E.act().length >= MIN_PLAYERS, cap = E.capId();
    return wrap('lobby', 'lob', `<div class="qrp">${url ? qrSVG(url) : '<div class="noqr">Чтобы зайти с телефонов, откройте игру по адресу сайта, а не из папки</div>'}
<p class="lbl">Код комнаты</p><p class="code">${S.room}</p>${url ? `<p class="url">${esc(url.replace(/^https?:\/\//, '').replace(/\?.*/, ''))}</p>` : ''}</div>
<div class="gst"><h2>${n ? 'В комнате ' + pl(n, 'гость', 'гостя', 'гостей') : 'Наведите камеру телефона на код'}</h2><div class="gl ${n > 8 ? 'dense' : ''}">${S.ord.map(i => `<div class="g ${E.active(i) ? '' : 'off'}" data-k="${i}">${av(i)}<div><b>${esc(E.nm(i))}</b>${cap === i && !E.p(i).bot ? '<i class="cap">пульт</i>' : ''}${E.p(i).pair ? `<i>в паре с ${E.p(E.p(i).pair).av}</i>` : ''}</div></div>`).join('')}${n < 8 ? [...Array(Math.max(0, 8 - n)).keys()].map(i => `<div class="g emp" data-k="e${n + i}"></div>`).join('') : ''}</div>
<div class="row">${ready ? btn('next', 'Начать игру', { first: 1, c: 'hot' }) : `<p class="hint">${n ? 'Нужно хотя бы трое' : 'Пришли парой? Отметьте это на телефоне'}</p>`}</div></div>`);
  },
  rules(E, S) {
    const r = S.round, R = RULES[r], N = S.pi + 1;
    return wrap('rules' + r, 'rul', `<div class="num">${PARTI[r]}</div><div class="rt"><p class="over">${r === 5 ? 'Финал' : 'Раунд ' + N}. На кону ${{ 1: 'шестерёнка', 2: 'стрелки', 3: 'колокол', 4: 'циферблат', 5: 'само время' }[r]}</p><h1>${R.n}</h1><ul>${rulesOf(E, r).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>${strip(E.act(), i => S.D.ok[i])}`);
  },
  'r1.write': (E, S) => wrap('r1w', 'mid', `${head('Две правды и ложь')}<p class="big">Вспомните свой 2026-й: два честных факта и один выдуманный</p><p class="lbl">Не знаете, о чём? Например:</p><div class="chips">${HINTS.map(h => `<span>${h}</span>`).join('')}</div>${strip(E.act(), i => S.D.sets[i])}`),
  'r1.vote': (E, S) => r1cards(E, S, false), 'r1.reveal': (E, S) => r1cards(E, S, true),
  'r2.clue': (E, S) => r2scr(E, S, 0), 'r2.guess': (E, S) => r2scr(E, S, 1), 'r2.bet': (E, S) => r2scr(E, S, 2), 'r2.reveal': (E, S) => r2scr(E, S, 3),
  'r3.write': (E, S) => wrap('r3w', 'mid', `${head('Последнее слово')}<p class="big">У каждого на телефоне две фразы. Закончите их так, чтобы засмеялись остальные</p><p class="lbl">Вашу фразу дописывает ещё кто-то. Кто именно, узнаете после голосования.</p>${strip(E.act().filter(i => r3mine(E, i).length), i => (S.D.sent || {})[i])}`),
  'r3.vote': (E, S) => r3duel(E, S, false), 'r3.reveal': (E, S) => r3duel(E, S, true),
  'r3.fwrite': (E, S) => wrap('r3fw', 'mid', `${head('Одна фраза на всех', 'Каждый голос принесёт автору 2 искры')}${fit(esc(S.D.fq), 96, 60, 'ask tall')}${strip(E.act(), i => S.D.ft[i])}`),
  'r3.fvote': (E, S) => r3all(E, S, false), 'r3.freveal': (E, S) => r3all(E, S, true),
  'r4.q': (E, S) => r4quiz(E, S, false), 'r4.ans': (E, S) => r4quiz(E, S, true),
  'r4.hide': (E, S) => r4doors(E, S, false), 'r4.frz': (E, S) => r4doors(E, S, true),
  'r4.dash': (E, S) => wrap('dash', 'run', `${head('Рывок к выходу')}<p class="ask2">Правда или ложь? Верный ответ двигает вперёд. Призрак за второй верный подряд делает сразу два шага</p>${track(E, S)}`),
  'r4.b': (E, S) => r4blitz(E, S, 0), 'r4.bres': (E, S) => r4blitz(E, S, 1),
  'r4.fin': (E, S) => wrap('r4b', 'run', `${head('Добежали!')}<div class="ask2 pod">${[1, 2, 3].map(n => { const a = S.D.lane.filter(i => S.D.place[i] === n); return a.length ? `<span>${n}-е место: ${a.map(i => av(i)).join('')} ${plus(S.D.pr, a[0])}</span>` : ''; }).join('')}</div>${track(E, S)}`),
  inter(E, S) {
    const nx = S.plan[S.pi + 1], L = S.ord.slice().sort((a, b) => E.p(b).score - E.p(a).score), c = S.caught.filter(x => !x.shown), i = c.length ? Math.floor(TV.now() / 6000) % c.length : 0, x = c[i], left = S.midnight - TV.now();
    return wrap('inter' + S.pi, 'int', `<h1>${{ 1: 'Шестерёнка на месте!', 2: 'Стрелки вернулись!', 3: 'Колокол снова висит!', 4: 'Циферблат оттаял!', 5: 'Часы собраны!' }[S.D.part] || 'Перерыв'}</h1>
<ol class="sc ${L.length > 8 ? 'dense' : ''}">${L.map(i => `<li data-k="${i}">${who(i)}<span class="s">${E.p(i).score}</span>${plus(S.D.gain, i)}</li>`).join('')}</ol>
${x ? `<div class="cgt" data-k="c${i}"><p class="lbl">Пойман на миссии${c.length > 1 ? ` · ${i + 1} из ${c.length}` : ''}</p><p>${who(x.by)} → ${who(x.who)}</p>${fit('«' + esc(MISS[x.m]) + '»', 42, 38, 'mt')}</div>` : `<div class="cgt none"><p class="lbl">Тайные миссии</p><p>Пока никого не поймали. Или никто не признаётся.</p></div>`}
<div class="row">${btn('next', !nx ? 'К полуночи' : nx === 5 ? 'К финалу' : 'Дальше: ' + RULES[nx].n, { first: 1, c: 'hot' })}${nx && nx !== 5 && E.late() ? btn('final', 'Сразу к финалу') : ''}${left > 0 && left < 12 * 3600e3 ? `<p class="ml ${E.late() ? 'warn' : ''}">До полуночи<br>${hm(left)}</p>` : ''}</div>`);
  },
  'f.lock'(E, S) {
    const d = S.D, L = d.L, n = d.li + 1; let b = '';
    if (L.type === 1) b = `<p class="big">У каждого рычаг и подсказка про чужой. Договоритесь вслух и нажмите по порядку</p><div class="lev">${L.row.map(g => { const x = L.seq.findIndex(q => q.s === g); return `<div class="lv ${x < L.at ? 'dn' : ''}" data-k="${g}"><i></i><span>${g}</span></div>`; }).join('')}</div><p class="ord" data-k="b${L.bad}">${L.hints ? 'Подсказка: ' + L.seq.slice(0, L.hints).map(x => x.s).join(' → ') + (L.hints < L.seq.length ? ' → ?' : '') : L.bad ? `Рано! ${L.miss} не в свой черёд. Всё сначала` : 'Один неверный рычаг сбрасывает всё'}</p>`;
    if (L.type === 2) b = `<div class="bagw"><div class="bag">${L.bag.map(o => `<span style="left:${(o.x * 100).toFixed(1)}%;top:${(o.y * 100).toFixed(1)}%;transform:translate(-50%,-50%) rotate(${o.r | 0}deg)">${o.s}</span>`).join('')}</div><div class="cdw"><p class="big2">Инструкция разрезана на части.<br>Клавиатура: ${T_(L.pad)}</p><div class="cd">${L.code.map((c, i) => `<b class="${i < L.hints ? 'h' : ''}">${i < L.hints ? c : '•'}</b>`).join('')}</div><p class="ord" data-k="b${L.bad}">${L.bad ? `${esc(L.last)} не подошло` : 'Читайте вслух, экраны не показывайте'}</p></div></div>`;
    if (L.type === 3) b = `<p class="lbl">${esc(L.cur.q)}</p>${fit('«' + esc(L.cur.t) + '»', 84, 50, 'ask q3')}<div class="opt4">${L.opts.map(i => { let cut = false; if (L.hints) { const w = L.opts.filter(x => x !== L.cur.pid).slice(0, L.opts.length - 2); cut = w.includes(i); } return `<div class="o ${L.show ? (i === L.cur.pid ? 'good' : 'dim') : cut ? 'dim' : ''}">${who(i)}${L.show ? `<span class="vs">${Object.keys(L.v).filter(x => L.v[x] === i).map(x => av(x)).join('')}</span>` : ''}</div>`; }).join('')}</div><p class="ord">${L.show ? (L.show.ok ? 'Верно!' : L.show.none ? 'Никто не ответил' : 'Большинство ошиблось') : 'Кто это написал? Решает большинство'} · Верных ${L.good} из ${L.need}</p>`;
    if (L.type === 4) { const h = f4in(E), a = E.act(); b = `<p class="big">Нажмите кнопку на телефонах и держите. Все сразу, две с половиной секунды</p><div class="hld ${S.T.full ? 'full' : ''}"><div class="ring"></div><b>${h.length} / ${a.length}</b></div><div class="avs c">${a.map(i => `<span class="ava ${h.includes(i) ? 'ok' : 'no'}">${E.p(i).av}</span>`).join('')}</div>`; }
    return wrap('f' + d.li + (L.type === 3 ? '.' + L.n : ''), 'loc l' + L.type, `<header class="hd"><h2>Замок ${n}. ${LOCKN[L.type]}</h2></header><div class="lb">${b}</div><footer class="ft"><p class="pool">Запас: <b>${isk(E.pool())}</b></p></footer>`);
  },
  'f.open'(E, S) { const d = S.D, L = d.L; return wrap('fo' + d.li, 'cen', `<div class="lks">${d.locks.map((_, i) => `<i class="${i <= d.li ? 'on' : ''}"></i>`).join('')}</div><h1>${L.open === 'self' ? 'Замок открыт!' : 'Замок оттаял сам'}</h1><p class="big">${L.open === 'self' ? pick2(['Без единой инструкции на всех. Почти.', '2026-й нервно поправил бабочку.', 'Вот что бывает, когда говорят вслух.', 'Держались до последнего.'], d.li) : '2026-й тоже не железный. Идём дальше.'}</p>${L.type === 1 ? `<p class="ord">${L.seq.map(x => x.s).join(' → ')}</p>` : L.type === 2 ? `<p class="cd sm">${L.code.map(c => `<b class="h">${c}</b>`).join('')}</p>` : ''}`); },
  'f.won': (E, S) => wrap('fw', 'side', `<h1>Куранты идут!</h1><p class="big">${S.D.self >= S.D.locks.length ? 'Все замки открыты своими силами.' : S.D.self ? `Своими силами открыто замков: ${S.D.self} из ${S.D.locks.length}.` : 'Замки сдались первыми.'} 2027-й спасён.</p><p class="big">Вместе вы собрали ${isk(E.sum())}.</p>`),
  count(E, S) {
    const ms = S.midnight - TV.now(), J = best(S), i = Math.floor(TV.now() / 9000) % Math.max(1, J.length), j = J[i];
    if (ms <= 10400) return wrap('c10', 'ten', `<b data-k="${Math.ceil(ms / 1000)}">${Math.max(1, Math.ceil(ms / 1000))}</b>`);
    return wrap('cnt', 'side cn', `<p class="over">До 2027-го</p><p class="clk ${ms > 3600e3 ? 'lng' : ''}" data-live="mid">${hhmmss(ms)}</p>${j ? `<div class="jk" data-k="j${i}"><p class="lbl">${esc(j.q)}</p>${fit(esc(j.t), 64, 42, 'jt')}<p>${who(j.pid)}</p></div>` : '<p class="big">Готовьте бокалы, желания и хорошие места у окна.</p>'}${E.canMid() && !S.fake ? `<div class="row">${btn('askmid', 'Показать полночь')}</div>` : ''}`);
  },
  strike: (E, S) => wrap('str', 'side ny', '<h1>С Новым<br>2027-м!</h1><p class="big">2026-й сдал смену.</p>'),
  title(E, S) {
    const X = S.titles || { hero: [], noms: [] };
    return wrap('ttl', 'ttl', `<div class="hero"><p class="over">${X.hero.length > 1 ? 'Герои' : 'Герой'} 2027-го</p><div class="hav">${X.hero.slice(0, 4).map(i => E.p(i).av).join('')}</div>${fit(X.hero.map(i => esc(E.nm(i))).join(', '), 100, 48, 'hn')}<p class="big">${isk(X.score)}</p></div><div class="nom">${X.noms.map(n => `<div><p class="lbl">${n.t}</p><p>${who(n.pid)}</p><p class="ns">${esc(n.s)}</p></div>`).join('')}</div>`);
  }
};
const pick2 = (a, n) => a[n % a.length];
const hm = ms => { const m = Math.ceil(ms / 60000), h = m / 60 | 0; return (h ? h + ' ч ' : '') + (m % 60) + ' мин'; };
function best(S) { const j = S.jokes.filter(x => S.P[x.pid]).slice().sort((a, b) => b.v - a.v).slice(0, 12); return j.length ? j : S.facts.filter(x => S.P[x.pid] && x.kind === 'fact').slice(0, 10).map(x => ({ q: 'Чистая правда о 2026-м', t: x.t, pid: x.pid })); }

function r1cards(E, S, open) {
  const c = S.D.cur, q = E.pair(c.pid);
  const g = open ? Object.keys(c.guess).map(i => `${E.tag(i)} ставит на ${c.guess[i]}${c.guess[i] === c.wrong ? ': точно! +2' : ''}`).join('') : '';
  return wrap('r1.' + S.D.i, 'r1', `${head('Где здесь ложь?', `${who(c.pid)} <span class="lbl">${S.D.i + 1} из ${S.D.q.length}</span>`)}<div class="cards n${c.opts.length}">${c.opts.map((o, i) => `<div class="card ${open ? (o.lie ? 'lie' : 'tru') : ''}"><b class="ab">${'АБВ'[i]}</b>${fit(esc(o.t), 62, 40)}${open ? `<p class="st">${o.lie ? 'Ложь' : 'Правда'}</p><p class="vs">${Object.keys(c.votes).filter(x => c.votes[x] === i).map(x => av(x)).join('')}</p>` : ''}</div>`).join('')}</div>${open ? `<footer class="ft"><p class="cnt">${c.wrong ? `Обманутых: <b>${c.wrong}</b>. ${esc(E.nm(c.pid))} <em class="pl">+${c.wrong}</em>` : 'Никто не поверил'}${g ? `<br><span class="lbl">${esc(g)}</span>` : ''}</p></footer>` : strip(others(E, c.pid), i => c.votes[i] !== undefined || c.guess[i] !== undefined)}`);
}
function r2scr(E, S, st) {
  const c = S.D.cur, d = S.D, arrows = st === 1 || st === 3 ? Object.keys(c.arrows).map(i => ({ v: c.arrows[i], av: E.p(i).av })) : [], avg = st === 0 ? null : st === 1 ? (cnt(c.arrows) ? r2avg(c) : null) : c.avg;
  const team = d.one ? '' : `<span class="tm t${c.team}">${TEAM[c.team]}</span>`, sides = d.one ? '' : `<footer class="ft"><div class="tms">${[0, 1].map(t => `<div><span class="tm t${t}">${TEAM[t]}</span>${E.act().filter(i => d.team[i] === t).map(i => av(i)).join('')}</div>`).join('')}</div></footer>`;
  const sub = st === 0 ? `${who(c.pid)} <span class="lbl">видит цель и ищет подсказку</span>` : st === 1 ? `${who(c.pid)} <span class="lbl">молчит. Команда, спорьте вслух</span>` : st === 2 ? '<span class="lbl">Соперники, где цель: левее, правее или точно тут?</span>' : `<span class="lbl">${c.pts ? `Команде по <em class="pl">+${c.pts}</em>` : 'Мимо, искр нет'}${Object.values(c.bet).filter(b => b === c.ans).length ? ` · Угадали соперники: ${Object.keys(c.bet).filter(i => c.bet[i] === c.ans).map(i => av(i)).join('')} <em class="pl">+1</em>` : ''}</span>`;
  return wrap('r2.' + d.turn, 'r2', `${head(st === 3 ? (c.pts === 4 ? 'Прямо в точку!' : c.pts ? 'На одной волне!' : 'Помехи на линии') : 'На одной волне ' + team, sub)}<div class="gw">${gauge({ avg, arrows, target: st === 3 ? c.target : null, cls: 's' + st })}<div class="sp l">${fit(esc(c.spec[0]), 58, 40)}</div><div class="sp r">${fit(esc(c.spec[1]), 58, 40)}</div></div>${st ? `<div class="cl">${fit('«' + esc(c.clue) + '»', 76, 44)}</div>` : '<div class="cl wait"><i></i><i></i><i></i></div>'}${st === 1 ? strip(r2mates(E), i => c.ready[i]) : st === 2 ? strip(r2opp(E), i => c.bet[i], true, 'ставок') : st === 0 ? sides : ''}`);
}
function r3duel(E, S, open) {
  const c = S.D.cur, two = c.t[0] && c.t[1];
  return wrap('r3.' + S.D.i, 'r3', `${fit(esc(c.q), 72, 48, 'ask')}<div class="duel ${two ? '' : 'one'}">${[0, 1].filter(s => c.t[s]).map(s => `<div class="card ${open && c.swept === s ? 'win' : ''} ${open && two && c.n[s] < c.n[1 - s] ? 'lose' : ''}">${fit(esc(c.t[s]), 78, 44)}${open ? `<p class="by">${who(c.a[s])} ${plus(c.gain, c.a[s])}</p><p class="vs">${Object.keys(c.v).filter(i => c.v[i] === s).map(i => av(i)).join('')}</p>` : ''}</div>`).join('')}</div>${open ? `<footer class="ft"><p class="cnt">${c.solo ? 'Соперник промолчал, искра без боя' : c.swept !== undefined ? 'Все голоса в одни руки: ещё 2 искры сверху' : ''}</p></footer>` : strip(r3voters(E), i => c.v[i] !== undefined, true, 'проголосовали')}`);
}
function r3all(E, S, open) {
  const d = S.D;
  return wrap('r3all', 'ra', `${fit(esc(d.fq), 56, 44, 'ask s')}<div class="all ${open ? 'op' : ''}">${d.fl.map((x, i) => `<div class="card sm ${open && x.n && x.n === d.fl[0].n ? 'win' : ''}" data-k="${x.pid}">${open ? `<p class="by">${av(x.pid)}${x.n ? `<em class="pl">+${x.n * 2}</em>` : ''}</p>` : ''}${fit(esc(x.t), 46, 38)}</div>`).join('')}</div>${open ? '' : strip(E.act(), i => d.fv[i] !== undefined, true, 'проголосовали')}`);
}
function r4quiz(E, S, open) {
  const c = S.D.cur, d = S.D;
  return wrap('r4.' + d.i, 'r4', `<header class="hd"><h2 class="lbl">Вопрос ${d.i + 1} из ${d.qs.length}</h2></header>${fit(esc(c.q), 76, 52, 'ask')}<div class="opt4 q">${c.opts.map((o, i) => `<div class="o ${open ? (i === c.ok ? 'good' : 'dim') : ''}"><b>${esc(o)}</b>${open ? `<span class="vs">${Object.keys(c.ans).filter(x => c.ans[x] === i).map(x => av(x, d.ghost[x] ? 'gho' : '')).join('')}</span>` : ''}</div>`).join('')}</div>${open ? `<footer class="ft"><p class="why">${esc(c.why)}</p></footer>` : strip(E.act(), i => c.ans[i] !== undefined)}`);
}
function r4doors(E, S, open) {
  const c = S.D.cur;
  return wrap('dr' + S.D.i, 'drs', `${head(open ? (c.dead.length ? (c.dead.length > 1 ? 'Замёрзли!' : 'Есть ледышка!') : 'Никого не задело') : 'Прячьтесь!', open ? `<span class="lbl">${c.self ? '2026-й сам выбрал, что заморозить:' : 'Лёд пришёл сюда:'} ${DOORS[c.ice][1].toLowerCase()}</span>` : `${c.run.map(i => av(i)).join('')} <span class="lbl">${c.run.length > 1 ? 'ищут' : 'ищет'} укрытие. ${E.act().some(i => !c.run.includes(i)) ? 'Остальные решают' : '2026-й решает'}, что заморозить</span>`)}<div class="doors">${DOORS.map(([g, t], i) => `<div class="door ${open && c.ice === i ? 'ice' : ''}"><img class="dg" src="${ART('door-' + (i + 1))}" alt="${g}"><b>${t}</b><p class="vs">${open ? c.run.filter(x => c.door[x] === i).map(x => av(x, c.dead.includes(x) ? 'gho' : '')).join('') : ''}</p>${open && c.ice === i ? '<video data-keep src="media/frost.mp4" muted autoplay playsinline></video>' : ''}</div>`).join('')}</div>${open ? '' : strip(E.act(), i => c.run.includes(i) ? c.door[i] !== undefined : c.frz[i] !== undefined, true, 'решили')}`);
}
function track(E, S) {
  const d = S.D, L = d.lane || Object.keys(d.pos), max = 9, c = d.cur || {};
  return `<div class="trk n${L.length}">${L.map(i => `<div class="ln ${d.ghost[i] ? 'gh' : ''}" data-k="${i}"><b>${esc(E.nm(i))}</b><div class="rl"><i style="left:${(Math.min(max, d.pos[i]) / max * 100).toFixed(1)}%"><span>${E.p(i).av}</span>${d.ghost[i] ? '<u>👻</u>' : ''}</i></div></div>`).join('')}</div>`;
}
function r4blitz(E, S, open) {
  const c = S.D.cur;
  return wrap('r4b', 'run', `${head(open ? (c.v ? 'Правда!' : 'Ложь!') : 'Правда или ложь?', `<span class="lbl">${S.D.bi + 1} из ${S.D.bs.length}</span>`)}<div class="ask2w" data-k="${S.D.bi}">${fit(esc(c.t), 60, 44, 'ask2 ' + (open ? (c.v ? 'good' : 'bad') : ''))}</div>${track(E, S)}`);
}

// ---------- меню и окна поверх игры ----------
const MENU = [
  { id: 'start', t: 'Начать вечер', s: 'Комната, QR-код и все в сборе', say: 'Полночь отменяется. Я разобрал часы.', lv: 1 },
  { id: 'cont', t: 'Продолжить', s: '', say: 'Опять вы. А я уже почти всё спрятал.', lv: 2 },
  { id: 'demo', t: 'Репетиция', s: 'Боты и пара ваших телефонов', say: 'Боты? С ботами я договорюсь.', lv: 0 },
  { id: 'how', t: 'Как играть', s: 'Пять раундов за минуту', say: 'Инструкция? Нет никакой инструкции!', lv: 3 },
  { id: 'set', t: 'Настройки', s: 'Звук, длина, раунды, края экрана', say: 'Не крутите там ничего. Это несущее.', lv: 2 }
];
function menuHTML(items, sel, saved) {
  return `<section class="menu" data-k="menu"><h1><small>Спасти</small>2027-й</h1><nav class="n${items.length}">${items.map((m, i) => `<button data-f data-menu="${m.id}" class="pt ${m.id === sel ? 'on' : ''}" style="--i:${i}"><b>${m.t}</b><span>${m.id === 'cont' && saved ? saved : m.s}</span></button>`).join('')}</nav></section>`;
}
const OV = {
  how: () => `<div class="ovw how"><h2>Как играть</h2><p class="lead">2026-й разобрал куранты, чтобы полночь не наступила. Каждый раунд возвращает одну деталь.</p><div class="hw">${[1, 2, 3, 4, 5].map(r => `<div><i>${PARTI[r]}</i><b>${RULES[r].n}</b><p>${{ 1: 'Два факта честных, один выдуман. Найдите чужую ложь.', 2: 'Подсказка одного, стрелки всей команды. Поймайте цель на шкале.', 3: 'Двое дописывают одну фразу. Смешнее та, за которую голоса.', 4: 'Ошиблись в вопросе? Прячьтесь, пока укрытие не заморозили.', 5: 'Одна команда и четыре замка. Экраны не показывать, говорить вслух.' }[r]}</p></div>`).join('')}</div><div class="row">${btn('close', 'Понятно', { first: 1, c: 'hot' })}</div></div>`,
  set: C => `<div class="ovw set"><h2>Настройки</h2><div class="srow"><p>Громкость</p><div>${[0, .35, .7, 1].map((v, i) => btn('vol', ['Без звука', 'Тише', 'Обычная', 'Громче'][i], { v, c: C.vol === v ? 'sel' : '', first: i === 0 })).join('')}</div></div>
<div class="srow"><p>Длина раундов</p><div>${btn('len', 'Обычные', { v: 'normal', c: C.len === 'normal' ? 'sel' : '' })}${btn('len', 'Короткие', { v: 'short', c: C.len === 'short' ? 'sel' : '' })}</div></div>
<div class="srow"><p>Раунды</p><div class="wr">${[1, 2, 3, 4].map(r => btn('rnd', RULES[r].n, { v: r, c: C.rounds.includes(r) ? 'sel' : '' })).join('')}</div></div>
<div class="srow"><p>Отступ от краёв</p><div>${[0, .03, .06, .09].map((v, i) => btn('inset', ['Нет', 'Малый', 'Средний', 'Большой'][i], { v, c: C.inset === v ? 'sel' : '' })).join('')}</div></div><p class="nt">Если телевизор обрезает картинку, увеличивайте отступ, пока не увидите уголки целиком.</p><div class="row">${btn('close', 'Готово', { c: 'hot' })}</div></div><div class="corners"><i></i><i></i><i></i><i></i></div>`,
  pause: (C, E) => `<div class="ovw pau"><h2>Пауза</h2><div class="col">${btn('resume', 'Продолжить игру', { first: 1, c: 'hot' })}${btn('qr', 'Показать QR-код')}${btn('sets', 'Настройки')}${btn('quit', 'Выйти в меню')}</div><p class="nt">Игра сохраняется сама. Вернуться можно пунктом «Продолжить».</p></div>`,
  qr: (C, E) => `<div class="ovw qrv">${TV.joinURL() ? qrSVG(TV.joinURL()) : ''}<div><h2>Заходите</h2><p class="code">${E.S.room}</p><div class="row">${btn('close', 'Закрыть', { first: 1, c: 'hot' })}</div></div></div>`,
  fresh: () => `<div class="ovw sm"><h2>Начать заново?</h2><p class="lead">Есть незаконченная игра. Новая сотрёт её вместе со счётом.</p><div class="row">${btn('close', 'Не надо', { first: 1, c: 'hot' })}${btn('fresh', 'Начать новую')}</div></div>`,
  skip: (C, E) => `<div class="ovw sm"><h2>Пропустить ${E.S.round === 5 ? 'финал' : 'раунд'}?</h2><p class="lead">Уже заработанные искры останутся.</p><div class="row">${btn('close', 'Играем дальше', { first: 1, c: 'hot' })}${btn('skip', 'Пропустить')}</div></div>`,
  mid: () => `<div class="ovw sm"><h2>Показать полночь сейчас?</h2><p class="lead">Например, для детей. Настоящий отсчёт потом включится сам за 75 секунд до полуночи.</p><div class="row">${btn('close', 'Не надо', { first: 1, c: 'hot' })}${btn('mid', 'Показать')}</div></div>`,
  nofs: () => `<div class="ovw sm"><h2>Полный экран</h2><p class="lead">Этот браузер не умеет разворачивать страницу сам. На компьютере нажмите F11. На планшете добавьте страницу на экран «Домой» и откройте оттуда.</p><div class="row">${btn('close', 'Понятно', { first: 1, c: 'hot' })}</div></div>`
};
