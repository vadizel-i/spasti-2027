// Рисунки лежат в media/art, живое поверх них (стрелки, шкала, таймер) рисует SVG. Чистые функции, возвращают разметку.
const pol = (cx, cy, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)]; };
const ART = n => `media/art/${n}.webp`, ARTS = ['tower', 'bg-cold', 'bg-warm', 'hand-h', 'hand-m', 'hub', ...[0, 1, 2, 3, 4, 5].map(i => 'y26-' + i), ...[1, 2, 3, 4, 5].map(i => 'part-' + i), ...[1, 2, 3, 4].map(i => 'door-' + i)];
let ARTK; const preload = L => { ARTK = L.map(n => { const i = new Image(); i.src = ART(n); return i; }); }; // ссылки держим, чтобы картинки не выгрузились

// parts: какие детали уже вернули: 1 шестерёнка, 2 стрелки, 3 колокол, 4 циферблат, 5 время.
// .box невидим: по нему tests/shots.js ищет накладки текста. Координаты в tower.webp: центр циферблата 511.5×864, эмаль радиусом 302, обод до 336. Внутри группы циферблата центр 400×500, эмаль 268.
function towerSVG({ parts = [], scene = '', point = null, clock = null, fresh = 0 }) {
  const has = n => parts.includes(n), cls = n => `part p${n} ${has(n) ? 'on' : 'off'} ${fresh === n ? 'fresh' : ''}`, s = .72, cx = 400, cy = 500;
  const h = clock ? clock.h : 330, m = clock ? clock.m : 330, img = (n, x, y, w, hh) => `<image href="${ART(n)}" x="${x}" y="${y}" width="${w}" height="${hh}"/>`;
  const gear = (x, y, r, c = '') => { const w = +(r * 512 / 210.5).toFixed(1); return `<g class="gear ${c}" style="transform-origin:${x}px ${y}px">${img('part-1', (x - w / 2).toFixed(1), (y - w / 2).toFixed(1), w, w)}</g>`; };
  const hand = (n, k, w, hh, ax, ay, c, deg) => `<g class="hand ${c}" style="transform:rotate(${deg}deg);transform-origin:${cx}px ${cy}px">${img(n, (cx - ax * k).toFixed(1), (cy - ay * k).toFixed(1), (w * k).toFixed(1), (hh * k).toFixed(1))}</g>`;
  const win = x => `<path class="win" d="M${x - 22} 1030V956a22 22 0 0 1 44 0V1030Z"/><path class="winb" d="M${x - 22} 981H${x + 22}"/>`;
  return `<svg viewBox="0 0 800 1130" class="tower sc-${scene} ${has(5) ? 'alive' : ''}" aria-hidden="true">
<defs><clipPath id="nc"><path d="M299 1500V976a101.5 78 0 0 1 203 0V1500Z"/></clipPath>
<radialGradient id="gl" cx=".5" cy=".5" r=".52"><stop offset="0" stop-color="#fff0c4" stop-opacity=".95"/><stop offset=".4" stop-color="#ffb45c" stop-opacity=".7"/><stop offset="1" stop-color="#ff8b3d" stop-opacity=".2"/></radialGradient>
<radialGradient id="gd" cx=".5" cy=".5" r=".52"><stop offset="0" stop-color="#fff6d8"/><stop offset=".5" stop-color="#ffcf74" stop-opacity=".97"/><stop offset="1" stop-color="#f0923a" stop-opacity=".9"/></radialGradient>
<radialGradient id="wl" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fff0c4"/><stop offset=".55" stop-color="#ffc56e"/><stop offset="1" stop-color="#ff8b3d"/></radialGradient>
<linearGradient id="ic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2fcff"/><stop offset="1" stop-color="#79bdd2"/></linearGradient></defs>
<g class="${cls(3)}"><g class="bellg">${img('part-3', 336, 211, 128, 128)}</g></g>
${img('tower', (400 - 511.5 * s).toFixed(1), (612 - 864 * s).toFixed(1), (1024 * s).toFixed(1), (2536 * s).toFixed(1))}
<g clip-path="url(#nc)">${gear(338, 1058, 40, 'small')}${gear(466, 1062, 42, 'small rev')}</g><g class="${cls(1)}">${gear(400, 992, 80, 'main')}</g>
<g transform="translate(400 612) scale(.811) translate(-400 -500)"><circle class="glow" cx="400" cy="500" r="268" fill="url(#gl)"/>
<g class="${cls(4)}">${img('part-4', 40, 141, 720, 720)}</g>
<g class="${cls(2)}">${hand('hand-h', .62, 72, 346, 36, 250, 'hh', h)}${hand('hand-m', .7, 72, 407, 36, 314, 'mh', m)}</g>
${point === null ? '' : `<g class="point" style="transform:rotate(${point}deg);transform-origin:${cx}px ${cy}px"><path fill="url(#ic)" d="M${cx - 16} ${cy + 26}L${cx - 13} ${cy - 90}L${cx - 6} ${cy - 210}L${cx} ${cy - 258}L${cx + 6} ${cy - 204}L${cx + 14} ${cy - 80}L${cx + 16} ${cy + 26}Z"/><path d="M${cx - 4} ${cy}L${cx - 2} ${cy - 190}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></g>`}
${img('hub', cx - 32, cy - 32, 64, 64)}</g><rect class="box" x="89" y="15" width="628" height="1115" fill="none"/>
<g class="wins">${win(208)}${win(597)}</g>
<g class="ghosts">${parts.length < 5 ? `<g data-p="1"><circle cx="400" cy="992" r="84"/></g><g data-p="2"><path d="M400 612L298 470M400 612L470 575"/></g><g data-p="3"><path d="M348 320q0-92 52-92t52 92Z"/></g><g data-p="4"><circle cx="400" cy="612" r="210"/></g>` : ''}</g>
</svg>`;
}

// 2026-й: лист отрывного календаря в смокинге. lv 0 спокоен … 5 сдался. .sheet невидим: по нему tests/shots.js ищет накладки текста
const y26SVG = (lv = 0) => `<svg viewBox="58 14 394 480" class="y26 lv${lv}" aria-hidden="true"><image href="${ART('y26-' + lv)}" x="0" y="0" width="512" height="512"/><rect class="sheet" x="112" y="22" width="300" height="400" fill="none"/></svg>`;

// Таймер: минутная дорожка циферблата, деления гаснут по кругу
function dialTimer(left, dur, paused) {
  const f = dur ? clamp(left / dur, 0, 1) : 0, on = Math.ceil(f * 60), hot = left <= 10000 && !paused;
  return `<svg viewBox="0 0 200 200" class="dt ${hot ? 'hot' : ''}"><circle class="dtb" cx="100" cy="100" r="97"/>${[...Array(60).keys()].map(i => { const [a, b] = pol(100, 100, 90, i * 6), [c, d] = pol(100, 100, i % 5 ? 80 : 74, i * 6); return `<path class="${i >= 60 - on ? 'o' : ''}" d="M${a} ${b}L${c} ${d}" stroke-width="${i % 5 ? 4 : 7}"/>`; }).join('')}${paused ? '<path class="pz" d="M82 72v56M118 72v56"/>' : `<text x="100" y="${dur >= 60000 ? 118 : 122}" class="${dur >= 60000 ? 'mm' : 'ss'}">${dur >= 60000 ? mmss(left) : Math.ceil(left / 1000)}</text>`}</svg>`;
}

// Шкала раунда 2. v 0..100 → угол
const gaugeA = v => -90 + v * 1.8;
function gauge({ avg = null, arrows = [], target = null, w = 1200, cls = '' }) {
  const cx = 600, cy = 590, R = 540, wedge = (a, b, c) => { a = clamp(a, 0, 100); b = clamp(b, 0, 100); const [x, y] = pol(cx, cy, R - 26, gaugeA(a)), [z, q] = pol(cx, cy, R - 26, gaugeA(b)); return `<path class="wd ${c}" d="M${cx} ${cy}L${x} ${y}A${R - 26} ${R - 26} 0 0 1 ${z} ${q}Z"/>`; };
  const tk = [...Array(51).keys()].map(i => { const g = gaugeA(i * 2), [a, b] = pol(cx, cy, R - 8, g), [c, d] = pol(cx, cy, R - (i % 5 ? 22 : 34), g); return `<path d="M${a} ${b}L${c} ${d}" stroke-width="${i % 5 ? 4 : 8}"/>`; }).join('');
  return `<svg viewBox="0 0 1200 640" class="gauge ${cls}"><path class="gb" d="M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}Z"/>${target === null ? '' : `<g class="tg">${wedge(target - 17, target + 17, 'w2')}${wedge(target - 10, target + 10, 'w3')}${wedge(target - 4, target + 4, 'w4')}${[[target - 13.5, 2], [target - 7, 3], [target, 4], [target + 7, 3], [target + 13.5, 2]].filter(x => x[0] > 1 && x[0] < 99).map(([v, n]) => { const [x, y] = pol(cx, cy, R - 74, gaugeA(v)); return `<text x="${x}" y="${y + 14}">${n}</text>`; }).join('')}</g>`}<g class="tk">${tk}</g>
${arrows.map(a => `<g class="ar" style="transform:rotate(${gaugeA(a.v).toFixed(1)}deg);transform-origin:${cx}px ${cy}px"><path d="M${cx} ${cy}V${cy - R + 128}"/><circle cx="${cx}" cy="${cy - R + 104}" r="34"/><text x="${cx}" y="${cy - R + 118}" style="transform:rotate(${(-gaugeA(a.v)).toFixed(1)}deg);transform-origin:${cx}px ${cy - R + 104}px">${a.av}</text></g>`).join('')}
${avg === null ? '' : `<g class="av" style="transform:rotate(${gaugeA(avg).toFixed(1)}deg);transform-origin:${cx}px ${cy}px"><path d="M${cx - 16} ${cy}L${cx - 6} ${cy - R + 60}L${cx} ${cy - R + 34}L${cx + 6} ${cy - R + 60}L${cx + 16} ${cy}Z"/></g>`}<circle class="hub" cx="${cx}" cy="${cy}" r="36"/></svg>`;
}
function qrSVG(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 3} ${y + 3}h1v1h-1z`; return `<svg viewBox="0 0 ${n + 6} ${n + 6}" class="qr" shape-rendering="crispEdges"><rect width="${n + 6}" height="${n + 6}" fill="#fffaf0"/><path d="${d}" fill="#07222b"/></svg>`; }
const PARTI = Object.fromEntries([1, 2, 3, 4, 5].map(r => [r, `<img class="pi" src="${ART('part-' + r)}" alt="">`]));
