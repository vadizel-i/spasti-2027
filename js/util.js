// Общие помощники. При загрузке не трогает страницу, поэтому работает и в тестах под Node.
const Q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rid = (n, a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') => [...crypto.getRandomValues(new Uint8Array(n))].map(x => a[x % a.length]).join('');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])).replace(/(\d)-(?=[а-яё])/g, '$1-\u2060'); // «2027-м» не рвётся на две строки
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const rnd = (a, b) => a + (Math.random() * (b - a + 1) | 0);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pl = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return n + ' ' + (m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c); };
const isk = n => pl(n, 'искра', 'искры', 'искр');
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
const hhmmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = s / 3600 | 0, m = (s / 60 | 0) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const store = area => ({
  get(k) { try { return JSON.parse(area().getItem('ny27.' + k)); } catch (e) { return null; } },
  set(k, v) { try { area().setItem('ny27.' + k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { area().removeItem('ny27.' + k); } catch (e) { } }
});
const ls = store(() => localStorage), ss = store(() => sessionStorage);

// Аккуратная замена разметки: меняется только то, что изменилось. Поэтому анимации
// не перезапускаются, а поля ввода не теряют текст и фокус.
function morph(host, html) {
  if (host._h === html) return; host._h = html;
  const t = document.createElement('template'); t.innerHTML = html;
  morphKids(host, t.content);
}
function morphKids(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  bn.forEach((n, i) => {
    const o = an[i];
    if (!o) return a.appendChild(n);
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.nodeType === 1 && (o.getAttribute('data-k') !== n.getAttribute('data-k')))) return a.replaceChild(n, o);
    if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    if (o.hasAttribute('data-keep')) return;
    for (const x of [...o.attributes]) if (!n.hasAttribute(x.name) && !x.name.startsWith('data-js')) o.removeAttribute(x.name);
    for (const x of n.attributes) if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value);
    if (o.nodeName !== 'TEXTAREA') morphKids(o, n);
  });
  for (let i = an.length - 1; i >= bn.length; i--) an[i].remove();
}
// Подгоняет размер шрифта, чтобы длинный текст поместился в свою рамку.
function fitText(root = document) {
  for (const e of $$('[data-fit]', root)) {
    const [max, min] = e.getAttribute('data-fit').split(',').map(Number);
    const sig = e.textContent + '|' + e.clientWidth + 'x' + e.clientHeight;
    if (e._sig === sig) { e.style.fontSize = e._fs; e.style.overflowWrap = e._ow; continue; }
    let s, ow = ''; // сначала уменьшаем целыми словами, рвём слово только если иначе никак
    const go = () => { s = max; e.style.overflowWrap = ow; e.style.fontSize = s + 'px'; while (s > min && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) { s -= 2; e.style.fontSize = s + 'px'; } };
    go(); if (e.scrollWidth > e.clientWidth + 1) { ow = 'anywhere'; go(); }
    e._sig = sig; e._fs = s + 'px'; e._ow = ow;
  }
}
