// Рисунки: башенные часы, 2026-й, таймер-циферблат, шкала. Чистые функции, возвращают SVG.
const pol = (cx, cy, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)]; };
function gearPath(cx, cy, r, n, h) { let p = ''; for (let i = 0; i < n; i++) { const s = 360 / n, a = i * s;[[r, a], [r + h, a + s * .14], [r + h, a + s * .42], [r, a + s * .56]].forEach(([q, d], k) => { const [x, y] = pol(cx, cy, q, d); p += (i || k ? 'L' : 'M') + x + ' ' + y; }); } return p + 'Z'; }
function gear(cx, cy, r, n, cls = '', h = r * .2) { return `<g class="gear ${cls}" style="transform-origin:${cx}px ${cy}px"><path d="${gearPath(cx, cy, r, n, h)}"/><circle class="gh" cx="${cx}" cy="${cy}" r="${r * .62}"/>${[0, 60, 120].map(a => { const [x, y] = pol(cx, cy, r * .66, a), [z, w] = pol(cx, cy, r * .66, a + 180); return `<path class="gs" d="M${x} ${y}L${z} ${w}"/>`; }).join('')}<circle cx="${cx}" cy="${cy}" r="${r * .2}"/></g>`; }

// parts — какие детали уже вернули: 1 шестерёнка, 2 стрелки, 3 колокол, 4 циферблат, 5 время
function towerSVG({ parts = [], scene = '', point = null, clock = null, fresh = 0 }) {
  const has = n => parts.includes(n), cls = n => `part p${n} ${has(n) ? 'on' : 'off'} ${fresh === n ? 'fresh' : ''}`, cx = 400, cy = 500, R = 268;
  const ticks = [...Array(60).keys()].map(i => { const [a, b] = pol(cx, cy, R - 20, i * 6), [c, d] = pol(cx, cy, R - (i % 5 ? 34 : 44), i * 6); return `<path d="M${a} ${b}L${c} ${d}" stroke-width="${i % 5 ? 4 : 9}"/>`; }).join('');
  const nums = [...Array(12).keys()].map(i => { const [x, y] = pol(cx, cy, R - 84, (i + 1) * 30); return `<text x="${x}" y="${y + 20}">${i + 1}</text>`; }).join('');
  const holes = [...Array(12).keys()].map(i => { const [x, y] = pol(cx, cy, R - 70, i * 30); return `<circle cx="${x}" cy="${y}" r="9"/>`; }).join('');
  const h = clock ? clock.h : 330, m = clock ? clock.m : 330;
  const win = (x, y) => `<g class="win"><path d="M${x - 34} ${y + 96}V${y + 20}a34 34 0 0 1 68 0V${y + 96}Z"/><path class="bar" d="M${x} ${y - 12}V${y + 96}M${x - 34} ${y + 40}H${x + 34}"/></g>`;
  return `<svg viewBox="0 0 800 1130" class="tower sc-${scene} ${has(5) ? 'alive' : ''}" aria-hidden="true">
<defs>
<linearGradient id="tw" x1="0" x2="1"><stop offset="0" stop-color="#0a2c36"/><stop offset=".32" stop-color="#1a5361"/><stop offset=".62" stop-color="#134350"/><stop offset="1" stop-color="#07222b"/></linearGradient>
<radialGradient id="dl" cx=".36" cy=".28" r=".95"><stop offset="0" stop-color="#2b7685"/><stop offset=".45" stop-color="#134753"/><stop offset="1" stop-color="#08252e"/></radialGradient>
<radialGradient id="gl" cx=".5" cy=".5" r=".52"><stop offset="0" stop-color="#fff0c4" stop-opacity=".95"/><stop offset=".4" stop-color="#ffb45c" stop-opacity=".62"/><stop offset="1" stop-color="#ff8b3d" stop-opacity=".12"/></radialGradient>
<radialGradient id="wl" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fff0c4"/><stop offset=".55" stop-color="#ffc56e"/><stop offset="1" stop-color="#ff8b3d"/></radialGradient>
<linearGradient id="br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9b4"/><stop offset=".45" stop-color="#d8a955"/><stop offset="1" stop-color="#8d6127"/></linearGradient>
<linearGradient id="ic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2fcff"/><stop offset="1" stop-color="#79bdd2"/></linearGradient>
</defs>
<g class="roof"><path d="M400 6V60" stroke="url(#br)" stroke-width="8"/><circle cx="400" cy="6" r="13" fill="url(#br)"/><path d="M400 40Q440 130 574 196H226Q360 130 400 40Z" fill="url(#tw)" stroke="#d8a955" stroke-opacity=".5" stroke-width="3"/><path class="snow" d="M400 34Q442 128 580 194q-14 12-28 0t-30-6-34-10-34 2-22-18-32-10-32 12-24 12-32 4-32 14-28 2-34-2Q358 128 400 34Z"/></g>
<path d="M252 196H548V336H252Z" fill="url(#tw)"/><path class="belfry" d="M312 336V286a88 76 0 0 1 176 0V336Z"/><path d="M312 336V286a88 76 0 0 1 176 0V336" fill="none" stroke="#d8a955" stroke-width="6"/>
<g class="${cls(3)}"><g class="bellg"><path d="M400 214c-9 0-9 11-4 13-34 7-38 42-43 74h94c-5-32-9-67-43-74 5-2 5-13-4-13Z"/><circle cx="400" cy="310" r="10"/></g></g>
<path d="M106 1400L160 340H640L694 1400Z" fill="url(#tw)"/><path d="M146 334H654V358H146Z" fill="url(#br)" opacity=".9"/>
${gear(206, 420, 40, 10, 'bg1')}${gear(610, 800, 48, 12, 'bg2')}
<g transform="translate(400 612) scale(.86) translate(-400 -500)"><g class="dialw"><circle cx="${cx}" cy="${cy}" r="${R + 24}" fill="url(#br)"/><circle cx="${cx}" cy="${cy}" r="${R + 10}" fill="#072029"/><circle class="dial" cx="${cx}" cy="${cy}" r="${R}" fill="url(#dl)"/><circle class="glow" cx="${cx}" cy="${cy}" r="${R}" fill="url(#gl)"/></g>
<g class="holes">${parts.includes(4) ? '' : holes}<path class="crack${parts.length > 4 ? ' off' : ''}" d="M${cx + 60} ${cy + 210}l-18-50 26-34-20-44M${cx - 200} ${cy - 90}l52 22 22-16 40 34"/></g>
<g class="${cls(4)}"><g class="ticks">${ticks}</g><g class="nums">${nums}</g></g>
<path class="gloss" d="M${cx - 214} ${cy - 96}A236 236 0 0 1 ${cx + 60} ${cy - 228}A300 300 0 0 0 ${cx - 214} ${cy - 96}Z"/>
<g class="${cls(2)}"><g class="hand hh" style="transform:rotate(${h}deg);transform-origin:${cx}px ${cy}px"><path d="M${cx} ${cy + 34}L${cx - 13} ${cy}L${cx - 9} ${cy - 120}q-18-24 9-52q27 28 9 52L${cx + 13} ${cy}Z"/></g><g class="hand mh" style="transform:rotate(${m}deg);transform-origin:${cx}px ${cy}px"><path d="M${cx} ${cy + 46}L${cx - 9} ${cy}L${cx - 5} ${cy - 214}L${cx} ${cy - 236}L${cx + 5} ${cy - 214}L${cx + 9} ${cy}Z"/></g></g>
${point === null ? '' : `<g class="point" style="transform:rotate(${point}deg);transform-origin:${cx}px ${cy}px"><path fill="url(#ic)" d="M${cx - 16} ${cy + 26}L${cx - 13} ${cy - 90}L${cx - 6} ${cy - 210}L${cx} ${cy - 258}L${cx + 6} ${cy - 204}L${cx + 14} ${cy - 80}L${cx + 16} ${cy + 26}Z"/><path d="M${cx - 4} ${cy}L${cx - 2} ${cy - 190}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></g>`}
<circle cx="${cx}" cy="${cy}" r="20" fill="url(#br)"/>
<path class="snow" d="M${cx - 268} ${cy - 118}q30-84 104-142q-4 44-38 74t-66 68Z"/></g>
<g class="gwin"><path d="M278 1400V986a122 92 0 0 1 244 0V1400Z"/><g class="${cls(1)}">${gear(400, 1016, 62, 14, 'main')}</g>${gear(316, 1090, 34, 9, 'small')}${gear(492, 1086, 38, 10, 'small rev')}</g>
${win(204, 930)}${win(596, 930)}
<g class="snow ledge"><path d="M146 334q30-22 84-14t96-6 40 20ZM470 334q34-22 78-12t106 12Z"/></g>
<g class="ghosts">${parts.length < 5 ? `<g data-p="1"><circle cx="400" cy="1016" r="80"/></g><g data-p="2"><path d="M400 612L298 436M400 612L474 569"/></g><g data-p="3"><path d="M350 304q0-84 50-84t50 84Z"/></g><g data-p="4"><circle cx="400" cy="612" r="200"/></g>` : ''}</g>
</svg>`;
}

// 2026-й: лист отрывного календаря в мятом смокинге. lv 0 спокоен … 5 сдался
function y26SVG(lv = 0, say = '') {
  const F = [
    { b: [-6, 8], e: 9, l: .5, m: 'M116 178q34 12 62-4', s: 0, r: 0 }, { b: [10, 10], e: 10, l: .35, m: 'M118 182q30-6 60 0', s: 0, r: 4 }, { b: [-10, -10], e: 12, l: .1, m: 'M122 186q26-16 54 0', s: 1, r: -10 },
    { b: [-14, -14], e: 14, l: 0, m: 'M120 188l12-10 12 10 12-10 12 10 10-9', s: 2, r: 16 }, { b: [-20, -20], e: 17, l: 0, m: 'M126 176q22-14 44 0q4 26-22 28q-26-2-22-28Z', s: 3, r: -26 }, { b: [-12, -12], e: 10, l: .4, m: 'M122 180q26 14 52 0', s: 0, r: 34 }][lv];
  const eye = (x, k) => `<ellipse cx="${x}" cy="146" rx="${F.e}" ry="${F.e + 2}" fill="#fff" stroke="#1d2b33" stroke-width="3"/><circle cx="${x + (lv === 4 ? 0 : 3)}" cy="${148}" r="${lv === 4 ? 3.5 : 5}" fill="#1d2b33"/>${F.l ? `<path d="M${x - F.e - 2} ${146 - F.e * (1 - F.l * 1.6)}h${F.e * 2 + 4}V${146 - F.e - 6}h-${F.e * 2 + 4}Z" fill="#f6ead0"/><path d="M${x - F.e - 1} ${146 - F.e * (1 - F.l * 1.6)}h${F.e * 2 + 2}" stroke="#1d2b33" stroke-width="4"/>` : ''}`;
  const arm = lv >= 3 && lv < 5 ? 'M62 236q-44-20-26-84M236 236q44-20 26-84' : lv === 5 ? 'M62 236q-22 40-10 82M236 236q26 30 14 78' : 'M62 236q-40 30 4 58M236 236q42 24 16 62';
  const hand = lv >= 3 && lv < 5 ? [[36, 146], [262, 146]] : lv === 5 ? [[53, 324], [250, 320]] : [[70, 298], [250, 304]];
  return `<svg viewBox="0 0 300 400" class="y26 lv${lv}" aria-hidden="true">
<g class="legs"><path d="M118 330v46h-22M182 330v46h22" stroke="#0a1c23" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<path d="${arm}" stroke="#0e2730" stroke-width="19" fill="none" stroke-linecap="round"/>${hand.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#fff6df" stroke="#1d2b33" stroke-width="3"/>`).join('')}
<g class="sheet"><path d="M58 46l12-7 12 8 13-8 12 7 13-8 13 8 12-7 13 8 12-8 13 7 12-7 13 8 12-7 13 8V${lv > 2 ? 322 : 334}${lv > 1 ? 'l-26 14' : 'q-6 6-14 6'}H70q-12 0-12-12Z" fill="#f6ead0" stroke="#1d2b33" stroke-width="4"/>
<path d="M60 52h178v42H60Z" fill="#e2622b"/><circle cx="98" cy="48" r="6" fill="#0c313b"/><circle cx="200" cy="48" r="6" fill="#0c313b"/><text x="149" y="85" class="yr">2026</text>
<path d="M66 ${lv > 2 ? 116 : 110}l24-4M232 ${lv > 2 ? 110 : 114}l-22-4M70 208l14 5M228 204l-16 7" stroke="#cdb98c" stroke-width="3"/>
<path d="M${106} ${122 + F.b[0] * .3}l30 ${F.b[0]}M${192} ${122 + F.b[1] * .3}l-30 ${lv === 0 ? F.b[1] : F.b[1]}" stroke="#1d2b33" stroke-width="7" stroke-linecap="round"/>${eye(121)}${eye(177)}
<path d="${F.m}" fill="${lv === 4 ? '#7c2a18' : 'none'}" stroke="#1d2b33" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M58 222L112 214L149 290L186 214L240 222V${lv > 2 ? 322 : 334}${lv > 1 ? 'l-26 14' : 'q-6 6-14 6'}H70q-12 0-12-12Z" fill="#12333d" stroke="#1d2b33" stroke-width="4"/><path d="M112 214L149 290L186 214L172 210H126Z" fill="#fffaf0"/><path d="M112 214l-20 34 28 4-10 12 39 48M186 214l20 34-28 4 10 12-39 48" fill="none" stroke="#2c6472" stroke-width="5"/>
<circle cx="149" cy="256" r="4" fill="#1d2b33"/><circle cx="149" cy="276" r="4" fill="#1d2b33"/>
<g transform="rotate(${F.r} 149 222)"><path d="M149 222l-30-15v30ZM149 222l30-15v30Z" fill="#e2622b" stroke="#1d2b33" stroke-width="4" stroke-linejoin="round"/><circle cx="149" cy="222" r="7" fill="#e2622b" stroke="#1d2b33" stroke-width="4"/></g></g>
${[[74, 116], [232, 126], [84, 160]].slice(0, F.s).map(([x, y]) => `<path class="sweat" d="M${x} ${y}q-11 16 0 22q11-6 0-22Z" fill="#8fd3ea" stroke="#1d2b33" stroke-width="2.5"/>`).join('')}</svg>`;
}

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
const PARTI = { 1: '<svg viewBox="0 0 100 100" class="pi"><path fill-rule="evenodd" d="' + gearPath(50, 50, 34, 10, 10) + 'M50 34a16 16 0 1 0 .1 0Z"/></svg>', 2: '<svg viewBox="0 0 100 100" class="pi"><path d="M50 58L24 10 57 52ZM46 54L86 40 54 62Z"/><circle cx="50" cy="56" r="9"/></svg>', 3: '<svg viewBox="0 0 100 100" class="pi"><path d="M50 10c-7 0-7 9-3 10-24 5-24 30-31 52h68c-7-22-7-47-31-52 4-1 4-10-3-10Z"/><circle cx="50" cy="82" r="9"/></svg>', 4: '<svg viewBox="0 0 100 100" class="pi"><path fill-rule="evenodd" d="M50 6a44 44 0 1 0 .1 0ZM50 16a34 34 0 1 1-.1 0Z"/>' + [...Array(12).keys()].map(i => { const [x, y] = pol(50, 50, 26, i * 30); return `<circle cx="${x}" cy="${y}" r="${i % 3 ? 3 : 5}"/>`; }).join('') + '</svg>', 5: '<svg viewBox="0 0 100 100" class="pi"><path fill-rule="evenodd" d="M50 6a44 44 0 1 0 .1 0ZM45 20h10v28l20 12-5 9-25-15Z"/></svg>' };
