// Боты для репетиции и тестов. Отвечают теми же действиями, что и телефоны.
const BOTN = ['Мороз', 'Искра', 'Валенок', 'Мандарин', 'Метель', 'Бубенец', 'Сугроб', 'Гирлянда', 'Пломбир', 'Хлопушка'];
const BOTF = ['Проспал собственный день рождения', 'Подрался с голубем за круассан', 'Три дня жил по часовому поясу Токио без причины', 'Отправил маме мем, который предназначался не маме', 'Сломал палец о диван, который сам и купил', 'Купил гантели и держит ими дверь', 'Застрял в лифте с человеком, которому не ответил', 'Случайно уехал в другой город на автобусе', 'Приручил соседскую ворону', 'Подписался на курс по дисциплине и не открыл', 'Перепутал созвон и просидел час на чужом', 'Назвал робот-пылесос Валерой и извиняется перед ним', 'Ел только гречку весь февраль', 'Уронил телефон в аквариум к сому', 'Записался на бокс из-за одного рилса', 'Помахал в ответ тому, кто махал не ему', 'Подстриг сам себя перед свадьбой брата', 'Поспорил с нейросетью и проиграл', 'Забыл, где оставил машину, на четыре дня', 'Сказал официанту «и вам приятного аппетита»', 'Выиграл в лотерею электрический чайник', 'Посмотрел сериал на скорости 2x и всё равно плакал'];
const BOTJ = ['Можно. А зачем?', 'Я не опоздал, я настоялся', 'Давайте без этого', 'Горошек, который всё видел', 'Подождите, я не готов', 'По личным причинам. Личным для оленя', 'Больше никогда, до завтра', 'Извините, это была кнопка мута', 'Мне сказали, будет тепло', 'Он просто хотел обниматься', 'Триста писем от одного мальчика', 'Валера', 'Я в домике, и домик в ипотеке', 'Здесь был ваш диван', 'Мы перезвоним', 'Спросите у оленя'];
const BOTC = ['Голосовое на девять минут', 'Понедельник', 'Холодец', 'Кот в три часа ночи', 'Бывшая в рекомендациях', 'Робот-пылесос Валера', 'Танцы на столе', 'Носки с сандалиями', 'Созвон без повестки', 'Йога'];
class Bots {
  constructor(E) { this.E = E; this.due = {}; this.fast = E.S.demo ? .35 : 1; }
  tick() {
    const E = this.E, S = E.S, n = E.now(); if (S.paused) return;
    for (const id of S.ord) {
      if (!E.p(id).bot) continue; const a = this.think(id); if (!a) continue;
      const key = id + '|' + S.k + '|' + (a._ || a.a); if (this.due[key] === undefined) { this.due[key] = n + (a.w || 1500 + Math.random() * 6000) * (a.w ? 1 : this.fast); continue; }
      if (n >= this.due[key]) { if (!a.rep) this.due[key] = Infinity; delete a.w; E.do(id, { k: S.k, ...a }); }
    }
    if (Object.keys(this.due).length > 600) for (const k in this.due) if (k.split('|')[1] != S.k) delete this.due[k];
  }
  think(id) {
    const E = this.E, S = E.S, d = S.D, v = viewFor(E, id).scr; if (E.p(id).rest) return null;
    switch (v.t) {
      case 'ok': return v.sent ? null : { a: v.a };
      case 'text': return v.sent ? null : v.a === 'facts' ? { a: 'facts', t: shuf(BOTF).slice(0, 3), w: 3000 + Math.random() * 9000 * this.fast } : v.a === 'jokes' ? { a: 'jokes', t: shuf(BOTJ).slice(0, 2) } : { a: 'fjoke', t: pick(BOTJ) };
      case 'pick': { if (v.sel !== undefined) return null; const o = v.o.map((_, i) => i).filter(i => i !== v.mine); let x = pick(o); if (S.ph === 'r4.q' && Math.random() < .35) x = d.cur.ok; return { a: v.a, v: v.vals ? v.vals[x] : x }; }
      case 'num': return v.sel !== undefined ? null : { a: v.a, v: rnd(0, v.n) };
      case 'clue': return v.sent ? null : { a: 'clue', t: pick(BOTC) };
      case 'dial': { if (v.ready) return null; const t = clamp(d.cur.target + (Math.random() - .5) * 60, 0, 100); return v.val === undefined ? { a: 'arrow', v: t, _: 'a1' } : { a: 'ready', v: clamp(v.val + (d.cur.target - v.val) * Math.random() * .8, 0, 100), _: 'rd' }; }
      case 'doors': return v.sel !== undefined ? null : { a: v.a, v: rnd(0, 3) };
      case 'tf': return v.sel !== undefined ? null : { a: 'tf', v: Math.random() < .65 ? d.cur.v : !d.cur.v };
      case 'lever': { const x = d.L.seq.findIndex(q => q.id === id); if (x < d.L.at) return null; const wrong = x > d.L.at; return wrong && Math.random() > .0005 ? null : { a: 'lever', _: 'lv' + d.L.at + '.' + d.L.bad, w: 2500 + Math.random() * 2500 }; }
      case 'code': return v.pad ? { a: 'code', v: d.L.bad ? d.L.code.join('') : '000', _: 'cd' + d.L.bad, w: 9000 + Math.random() * 5000 } : null;
      case 'who': return v.sel !== undefined ? null : { a: 'who', v: Math.random() < .6 ? d.L.cur.pid : pick(v.o.filter(x => !x.cut)).id, _: 'w' + d.L.n };
      case 'hold': return { a: 'hold', on: 1, rep: 1, w: 3000 + Math.random() * 3000 };
    }
    return null;
  }
}
