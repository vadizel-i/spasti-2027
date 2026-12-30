// Каждый текст из content.js по очереди подставляется в живой экран и проверяется на вёрстку. Работает внутри страницы.
module.exports = check => {
  const chk = eval('(' + check + ')'), S = TV.E.S, D = S.D, c = D.cur, out = new Set(); let n = 0;
  const fin = () => document.getAnimations().forEach(a => { try { if (a.animationName !== 'gone' && a.effect.getComputedTiming().iterations !== Infinity) a.finish(); } catch (e) { } });
  const go = t => { redraw(); fin(); n++; for (const b of chk()) out.add(`«${t.slice(0, 40)}» → ${b}`); };
  const each = (o, k, L, t = x => x) => { const v = o[k]; for (const x of L) { o[k] = x; go(t(x)); } o[k] = v; };
  if (/^r2/.test(S.ph)) each(c, 'spec', SPEC, x => x.join('/'));
  if (/^r3.(vote|reveal)/.test(S.ph)) each(c, 'q', JOKE);
  if (/^r3.f/.test(S.ph)) each(D, 'fq', JOKEF);
  if (/^r4.(q|ans)/.test(S.ph)) { const o = { ...c }; for (const [q, ok, bad, why] of QUIZ) { Object.assign(c, { q, why, opts: [ok, ...bad], ok: 0 }); go(q); } Object.assign(c, o); }
  if (/^r4.(b|bres)$/.test(S.ph)) each(c, 't', BLITZ.map(x => x[0]));
  if (S.ph === 'inter') { const o = S.caught.map(x => x.m); MISS.forEach((t, m) => { S.caught.forEach(x => x.m = m); go(t); }); S.caught.forEach((x, i) => x.m = o[i]); }
  if (S.ph === 'count' && S.jokes.length) { const o = S.jokes.map(x => x.q); [...JOKE, ...JOKEF].forEach(t => { S.jokes.forEach(x => x.q = t); go(t); }); S.jokes.forEach((x, i) => x.q = o[i]); }
  const g = SAYG(S.ph); if (g && S.ph !== 'r4.dash' && U.say) each(U, 'say', SAY[g]);
  redraw(); return [n, [...out]];
};
