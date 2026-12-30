// Что видит телефон. Собирается белым списком: чужие секреты сюда не попадают.
function viewFor(E, id) {
  const S = E.S, p = E.p(id), d = S.D, c = d.cur, cap = E.capId() === id, q = p.pair;
  const v = {
    k: S.k, ph: S.ph, left: E.left(), dur: S.dur, paused: !!S.paused, demo: S.demo,
    me: { id, name: p.name, av: p.av, score: p.score, rest: p.rest, cap }, pair: q,
    people: S.ord.map(i => ({ id: i, name: E.nm(i), av: E.p(i).av, off: !E.active(i) })),
    ms: S.started && S.ph !== 'title' ? p.ms.map(m => ({ m: m.m, t: MISS[m.m], st: m.st, who: m.who ? E.tag(m.who) : '' })) : [], scr: null
  };
  if (cap) v.cap = capView(E);
  if (S.ph !== 'lobby' && p.rest) { v.scr = { t: 'info', h: 'Ты отдыхаешь', s: 'Игра идёт дальше без тебя. Возвращайся, когда захочешь.', rest: 1 }; return v; }
  v.scr = SCR[S.ph] ? SCR[S.ph](E, id, c, d) : { t: 'info', h: 'Смотри на большой экран' };
  return v;
}
function capView(E) {
  const S = E.S, b = [], ph = S.ph, add = (a, l, x = {}) => b.push({ a, l, ...x });
  if (ph === 'lobby') { const n = E.act().length; add('c.start', n < MIN_PLAYERS ? `Нужно ещё ${pl(MIN_PLAYERS - n, 'игрок', 'игрока', 'игроков')}` : `Начать игру · ${pl(n, 'игрок', 'игрока', 'игроков')}`, { main: 1, off: n < MIN_PLAYERS }); }
  else if (ph === 'inter') {
    const nx = S.plan[S.pi + 1]; add('c.next', !nx ? 'К полуночи' : nx === 5 ? 'К финалу' : `Раунд ${S.pi + 2}: ${RULES[nx].n}`, { main: 1 });
    if (nx && nx !== 5) { add('c.skip', 'Пропустить этот раунд', { ask: 1 }); if (S.plan.length - S.pi > 2) add('c.final', 'Сразу к финалу', { ask: 1 }); }
  } else if (['count', 'strike', 'title'].includes(ph)) { }
  else {
    add('c.next', ph === 'rules' ? 'Поехали' : ph === 'f.lock' ? 'Открыть замок' : 'Дальше', { main: 1 });
    add('c.pause', S.paused ? 'Продолжить' : 'Пауза', { on: !S.paused }); if (S.T.end) add('c.plus', '+30 секунд');
    add('c.skip', S.round === 5 ? 'Пропустить финал' : 'Пропустить раунд', { ask: 1 });
  }
  if (E.canMid() && S.started && !['count', 'strike', 'title'].includes(ph) || ph === 'count' && E.canMid() && !S.fake) add('c.mid', 'Показать полночь', { ask: 1 });
  return b;
}
const gainLine = (g, id) => g && g[id] ? '+' + isk(g[id]) : '';
const LOOK = 'Смотри на большой экран';
// Правила только про то, что будет: без пар не говорим о парах, втроём не говорим о соперниках.
const rulesOf = (E, r) => RULES[r].g.map((x, i) => r === 1 && i === 2 && !E.act().some(p => E.pair(p)) ? '' : r === 2 && i === 2 && E.act().length < 4 ? 'Вас мало, поэтому вы все в одной команде.' : x).filter(Boolean);
const teamOf = (d, id) => d.one || d.team[id] === undefined ? '' : 'Твоя команда: ' + TEAM[d.team[id]];
const SCR = {
  lobby: (E, id) => ({ t: 'lobby', n: E.S.ord.length }),
  rules: (E, id, c, d) => ({ t: 'ok', h: RULES[E.S.round].n, s: rulesOf(E, E.S.round), sent: !!d.ok[id], a: 'ok', b: 'Понятно' }),
  inter: (E, id, c, d) => ({ t: 'info', h: gainLine(d.gain, id) || 'Перерыв', s: d.gain && d.gain[id] ? 'за этот раунд. Всего: ' + isk(E.p(id).score) : 'Всего: ' + isk(E.p(id).score), sub: 'Самое время выполнить тайную миссию.' }),
  'r1.write': (E, id, c, d) => ({ t: 'text', a: 'facts', h: 'Две правды и ложь о твоём 2026-м', f: [{ l: 'Правда', max: LIM.fact }, { l: 'Ещё правда', max: LIM.fact }, { l: 'Ложь', max: LIM.fact, bad: 1 }], hints: HINTS, sent: !!d.sets[id], val: d.sets[id] && d.sets[id].raw }),
  'r1.vote': (E, id, c) => {
    if (id === c.pid) return { t: 'info', h: 'Это про тебя', s: 'Сделай честное лицо. Каждый обманутый принесёт тебе искру.' };
    if (id === E.pair(c.pid)) return { t: 'num', a: 'guess', h: 'Сколько человек ошибётся?', s: E.tag(c.pid) + ' с тобой в паре, поэтому ложь ты не угадываешь. Точный ответ: 2 искры.', n: r1voters(E).length, sel: c.guess[id] };
    return { t: 'pick', a: 'vote', h: 'Что здесь ложь?', s: E.tag(c.pid), ab: 1, o: c.opts.map(x => x.t), sel: c.votes[id] };
  },
  'r1.reveal': (E, id, c) => id === c.pid ? { t: 'info', h: c.wrong ? 'Обманутых: ' + c.wrong : 'Никто не поверил', s: gainLine(c.gain, id) } : { t: 'info', h: c.gain[id] ? 'Точно!' : c.votes[id] !== undefined ? 'Тебя провели' : c.guess[id] !== undefined ? 'Мимо' : LOOK, s: gainLine(c.gain, id), good: !!c.gain[id] },
  'r2.clue': (E, id, c, d) => id === c.pid ? { t: 'clue', a: 'clue', h: 'Дай подсказку к отметке', spec: c.spec, target: c.target, s: 'Одно слово или короткая фраза. Числа нельзя.', sub: teamOf(d, id), max: LIM.clue, sent: !!c.clue, val: c.clue } : { t: 'info', h: d.team[id] === c.team ? 'Сейчас будет подсказка' : 'Соперники думают', s: E.tag(c.pid) + ' видит цель и подбирает слова.', sub: teamOf(d, id) },
  'r2.guess': (E, id, c, d) => id === c.pid ? { t: 'info', h: 'Молчи и не подглядывай', s: 'Твоя подсказка: «' + c.clue + '»', spec: c.spec, target: c.target } : d.team[id] === c.team ? { t: 'dial', a: 'arrow', h: '«' + c.clue + '»', spec: c.spec, val: c.arrows[id], ready: !!c.ready[id] } : { t: 'info', h: '«' + c.clue + '»', s: 'Соперники двигают стрелки. Скоро спросим, куда они промахнутся.', spec: c.spec },
  'r2.bet': (E, id, c, d) => r2opp(E).includes(id) ? { t: 'pick', a: 'bet', h: 'Где на самом деле цель?', s: '«' + c.clue + '» · ' + c.spec.join(' ↔ '), o: ['Левее стрелки', 'Прямо в точку', 'Правее стрелки'], vals: ['l', 'hit', 'r'], sel: c.bet[id] === undefined ? undefined : ['l', 'hit', 'r'].indexOf(c.bet[id]) } : { t: 'info', h: 'Соперники делают ставку', s: 'Держи лицо.' },
  'r2.reveal': (E, id, c) => ({ t: 'info', h: gainLine(c.gain, id) || (c.pts ? LOOK : 'Не на той волне'), s: 'Промах: ' + Math.round(c.df), good: !!c.gain[id] }),
  'r3.write': (E, id, c, d) => { const m = r3mine(E, id); return m.length ? { t: 'text', a: 'jokes', h: 'Закончи так, чтобы все засмеялись', f: m.map(o => ({ l: o.x.q, max: LIM.joke, q: 1 })), sent: !!(d.sent || {})[id], val: m.some(o => o.x.t[o.s]) ? m.map(o => o.x.t[o.s]) : null } : { t: 'info', h: 'Все пишут шутки', s: 'Ты в деле со следующей фразы: будешь голосовать.' }; },
  'r3.vote': (E, id, c) => c.a.includes(id) ? { t: 'info', h: 'Это твоя фраза', s: 'Не выдавай себя.' } : { t: 'pick', a: 'vote', h: c.q, s: 'Что смешнее?', o: c.t, sel: c.v[id] },
  'r3.reveal': (E, id, c) => c.a.includes(id) ? { t: 'info', h: gainLine(c.gain, id) || 'В этот раз мимо', s: c.swept === c.a.indexOf(id) ? 'Все голоса твои!' : '', good: !!c.gain[id] } : { t: 'info', h: LOOK },
  'r3.fwrite': (E, id, c, d) => ({ t: 'text', a: 'fjoke', h: 'Последняя фраза, одна на всех', f: [{ l: d.fq, max: LIM.fjoke, q: 1 }], sent: !!d.ft[id], val: d.ft[id] ? [d.ft[id]] : null }),
  'r3.fvote': (E, id, c, d) => ({ t: 'pick', a: 'fvote', h: d.fq, s: 'Голос принесёт автору 2 искры.', o: d.fl.map(x => x.t), mine: d.fl.findIndex(x => x.pid === id), sel: d.fv[id] }),
  'r3.freveal': (E, id, c, d) => { const x = d.fl.find(y => y.pid === id); return { t: 'info', h: x && x.n ? '+' + isk(x.n * 2) : LOOK, good: !!(x && x.n) }; },
  'r4.q': (E, id, c, d) => ({ t: 'pick', a: 'ans', h: c.q, o: c.opts, sel: c.ans[id], ghost: !!d.ghost[id] }),
  'r4.ans': (E, id, c, d) => ({ t: 'info', h: c.right.includes(id) ? 'Верно! +1 искра' : 'Мимо', s: 'Ответ: ' + c.opts[c.ok] + '. ' + (c.run.includes(id) ? 'Сейчас придётся прятаться.' : ''), good: c.right.includes(id), ghost: !!d.ghost[id] }),
  'r4.hide': (E, id, c, d) => c.run.includes(id) ? { t: 'doors', a: 'door', h: 'Прячься!', s: 'Одно укрытие сейчас замёрзнет.', o: DOORS, sel: c.door[id] } : { t: 'doors', a: 'door', ice: 1, h: 'Что заморозить?', s: 'Прячутся: ' + c.run.map(i => E.nm(i)).join(', '), o: DOORS, sel: c.frz[id], ghost: !!d.ghost[id] },
  'r4.frz': (E, id, c, d) => c.dead.includes(id) ? { t: 'info', h: 'Ты замёрз 👻', s: 'Теперь ты призрак. Отвечай дальше: в рывке призраки разгоняются.', ghost: 1 } : c.run.includes(id) ? { t: 'info', h: 'Пронесло!', s: 'Замёрзло другое укрытие.', good: 1 } : { t: 'info', h: LOOK, ghost: !!d.ghost[id] },
  'r4.dash': (E, id, c, d) => ({ t: 'info', h: 'Рывок к выходу', s: d.ghost[id] ? 'Ты призрак: стартуешь сзади, зато второй верный ответ подряд даёт два шага.' : 'Ты цел: стартуешь на два шага впереди. Верный ответ = шаг.', ghost: !!d.ghost[id] }),
  'r4.b': (E, id, c, d) => ({ t: 'tf', a: 'tf', h: c.t, sel: c.ans[id], ghost: !!d.ghost[id] }),
  'r4.bres': (E, id, c, d) => ({ t: 'info', h: c.step[id] ? (c.step[id] === 2 ? 'Два шага вперёд!' : 'Шаг вперёд!') : 'Стоим на месте', s: 'Это ' + (c.v ? 'правда' : 'ложь'), good: !!c.step[id], ghost: !!d.ghost[id] }),
  'r4.fin': (E, id, c, d) => ({ t: 'info', h: d.place[id] ? d.place[id] + '-е место' : LOOK, s: d.pr[id] ? '+' + isk(d.pr[id]) : '', good: !!d.pr[id] }),
  'f.lock': (E, id, c, d) => {
    const L = d.L, S = E.S, z = { pool: E.pool(), pr: PRICE, canHint: L.type === 1 ? L.hints < L.seq.length : L.type === 2 ? L.hints < L.code.length : L.type === 3 ? L.hints < 1 && !L.show : false };
    if (L.type === 1) { const x = L.seq.findIndex(q => q.id === id), k = L.clue[id]; if (x < 0) return { t: 'info', h: 'Рычаги уже розданы', s: 'Помогай вслух. Следующий замок откроем вместе.', ...z }; return { t: 'lever', h: 'Твой рычаг', g: L.seq[x].s, n: L.seq[x].n, clue: k.b ? [k.a, 'сразу после', k.b] : [k.a, 'самый первый'], down: x < L.at, bad: L.bad, ...z }; }
    if (L.type === 2) {
      const h = (L.half[id] || []).map(([i, w]) => { const r = L.rule[i]; return w ? (r.d > 0 ? ['К числу ', r.g, ' прибавь ' + r.d] : ['Из числа ', r.g, ' вычти ' + -r.d]) : ['Цифра ' + (i + 1) + ' считается по ', r.g, '']; });
      return { t: 'code', h: id === L.pad ? 'Клавиатура у тебя' : h.length ? 'Твоя часть инструкции' : 'Считай предметы вслух', pad: id === L.pad, n: L.code.length, half: h, bad: L.bad, ...z };
    }
    if (L.type === 3) { if (id === L.cur.pid) return { t: 'info', h: L.show ? 'Это твоё!' : 'Это твоих рук дело', s: L.show ? '' : 'Молчи: пусть вспоминают сами.', ...z }; const o = L.opts.map(i => ({ id: i, cut: false })); if (L.hints) { let n = 0; o.forEach(x => { if (x.id !== L.cur.pid && n < L.opts.length - 2) { x.cut = true; n++; } }); } if (L.show) return { t: 'info', h: L.show.ok ? 'Вспомнили!' : 'Не угадали', good: L.show.ok, ...z }; return { t: 'who', a: 'who', n: L.n, h: 'Кто это написал?', s: '«' + L.cur.t + '»', o: o.map(x => ({ id: x.id, l: E.tag(x.id), cut: x.cut })), sel: L.v[id], ...z }; }
    return { t: 'hold', h: 'Держите все вместе', s: 'Две с половиной секунды, никто не отпускает.', full: !!S.T.full, ...z, canHint: false };
  },
  'f.open': (E, id, c, d) => ({ t: 'info', h: 'Замок открыт!', good: 1 }),
  'f.won': () => ({ t: 'info', h: 'Куранты пошли!', s: '2027-й спасён.', good: 1 }),
  count: E => ({ t: 'count', h: 'До 2027-го', ms: Math.max(0, (E.S.midnight || 0) - E.now()) }),
  strike: () => ({ t: 'info', h: 'С Новым годом!', s: 'Наконец-то 2027-й.', good: 1, fest: 1 }),
  title: (E, id) => { const T = E.S.titles || { hero: [], noms: [] }, n = T.noms.filter(x => x.pid === id); return { t: 'info', h: T.hero.includes(id) ? 'Герой 2027-го!' : n.length ? n[0].t : 'С Новым годом!', s: isk(E.p(id).score) + (n.length ? ' · ' + n.map(x => x.s).join(' · ') : ''), good: 1, fest: 1 }; }
};
