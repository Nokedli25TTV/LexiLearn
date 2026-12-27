// Ábrák: oszlop, vonal és vízszintes sáv. Egy ábra egy színt használ, a kiemelés világosság és vastagság.
// Minden ábrának van szöveges neve, táblázatos párja és buboréka; a buborék billentyűzetről is elérhető.
import { h, s, icon } from './dom.js';

const AXIS = 26, TOP = 20, LEFT = 40, RIGHT = 12, WIDTH = 640; // WIDTH: amíg a lap nem mérhető (teszt, háttérben nyitott lap)

// Kerek osztásköz, hogy legfeljebb négy vonal legyen, és a darabszám egész maradjon
export function axisTicks(max) {
  const raw = Math.max(max, 1) / 4, size = 10 ** Math.floor(Math.log10(raw)), step = Math.max(1, [1, 2, 2.5, 5, 10].map(k => k * size).find(v => v >= raw && Number.isInteger(v)) || Math.ceil(raw)), out = [];
  for (let v = 0; v < max + step; v += step) out.push(v);
  return out;
}

const monthDay = new Intl.DateTimeFormat('hu-HU', { timeZone: 'UTC', month: 'short', day: 'numeric' });
export const dayLabel = date => monthDay.format(new Date(`${date}T12:00:00Z`));
export const spanLabel = (from, to) => (from === to ? dayLabel(from) : `${dayLabel(from)} és ${dayLabel(to)} között`);

// Az ábra kerete: a szélességéhez rajzol, és a legközelebbi adathoz ugró buborékot ad egérrel, érintéssel és nyilakkal
function plot(label, height, draw) {
  const svg = s('svg', { class: 'plot-svg', role: 'img', 'aria-label': `${label}. Az értékek a táblázatban is megvannak.`, tabindex: '0', height }), tip = h('div', { class: 'tip', 'aria-hidden': 'true', hidden: true });
  const box = h('div', { class: 'plot' }, svg, tip);
  let width = 0, stops = [], at = -1;
  const hide = () => { at = -1; tip.hidden = true; for (const el of svg.querySelectorAll('.on')) el.classList.remove('on'); };
  const show = i => {
    hide(); at = Math.max(0, Math.min(stops.length - 1, i));
    const stop = stops[at]; if (!stop) return;
    for (const el of stop.marks) el.classList.add('on');
    tip.replaceChildren(...stop.lines.map((t, n) => h('div', { class: n ? 'tip-label' : 'tip-value' }, t)));
    tip.hidden = false;
    const half = tip.offsetWidth / 2, x = Math.max(half, Math.min(width - half, stop.x));
    tip.style.setProperty('--x', `${x}px`); tip.style.setProperty('--y', `${Math.max(0, stop.y - 12)}px`);
  };
  const paint = w => { if (w === width) return; width = w; hide(); svg.setAttribute('viewBox', `0 0 ${w} ${height}`); svg.replaceChildren(); stops = draw(svg, w); };
  const nearest = e => { const x = e.clientX - svg.getBoundingClientRect().left; return stops.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(stops[best].x - x) ? i : best), 0); };
  for (const type of ['pointermove', 'pointerdown']) svg.addEventListener(type, e => { if (stops.length) show(nearest(e)); });
  svg.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hide(); });
  svg.addEventListener('blur', hide);
  svg.addEventListener('keydown', e => {
    const to = { ArrowLeft: at < 0 ? stops.length - 1 : at - 1, ArrowRight: at + 1, Home: 0, End: stops.length - 1 }[e.key];
    if (e.key === 'Escape' && at >= 0) { hide(); e.stopPropagation(); } // a keretben az Escape csak a második nyomásra zárja a központot
    if (to !== undefined) { e.preventDefault(); show(to); }
  });
  paint(WIDTH);
  if (typeof ResizeObserver === 'function') new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w) paint(w); }).observe(box);
  return box;
}

// Függőleges tengely hajszálvonalakkal; a nullavonal az alap
function scaleY(svg, w, height, max) {
  const ticks = axisTicks(max), top = ticks.at(-1), base = height - AXIS, y = v => base - (v / top) * (base - TOP);
  for (const v of ticks) svg.append(s('line', { class: v ? 'grid-line' : 'base-line', x1: LEFT, x2: w - RIGHT, y1: Math.round(y(v)) + 0.5, y2: Math.round(y(v)) + 0.5 }), s('text', { class: 'tick', x: LEFT - 8, y: y(v) + 4, 'text-anchor': 'end' }, String(v)));
  return y;
}
// Dátumok a tengely alatt, legalább 64 képpontonként; a széleken befelé igazítva, hogy ne lógjanak ki
function scaleX(svg, w, height, points) {
  let last = -Infinity;
  for (const p of points) {
    const x = Math.max(LEFT + 22, p.x); // a felirat közepe
    if (x - last < 64 || x > w - RIGHT - 22) continue;
    svg.append(s('text', { class: 'tick', x, y: height - 6, 'text-anchor': 'middle' }, dayLabel(p.date))); last = x;
  }
}

// Oszlopok egyetlen alapvonalról; csak a legmagasabb kap számot
export function columnChart(label, list, unit) {
  const max = Math.max(0, ...list.map(b => b.n)), peak = list.findIndex(b => b.n === max);
  return plot(label, 200, (svg, w) => {
    const y = scaleY(svg, w, 200, max), band = (w - LEFT - RIGHT) / list.length, bar = Math.max(1, Math.min(24, band - 2)), base = y(0);
    const stops = list.map((b, i) => {
      const x = LEFT + band * i + band / 2, top = y(b.n), r = Math.min(4, bar / 2, base - top), marks = [];
      if (b.n) { const m = s('path', { class: 'bar', d: `M${x - bar / 2} ${base}V${top + r}q0 ${-r} ${r} ${-r}H${x + bar / 2 - r}q${r} 0 ${r} ${r}V${base}z` }); svg.append(m); marks.push(m); }
      return { x, y: top, date: b.from, marks, lines: [`${b.n} ${unit}`, spanLabel(b.from, b.to)] };
    });
    if (max) svg.append(s('text', { class: 'value', x: Math.max(LEFT + 8, Math.min(w - RIGHT - 8, stops[peak].x)), y: y(max) - 6, 'text-anchor': 'middle' }, String(max)));
    scaleX(svg, w, 200, stops);
    return stops;
  });
}

// Egyetlen lépcsős vonal az idő tengelyén: az érték a következő mérésig változatlan, köztes emelkedést nem mutat. Csak az utolsó pont kap jelet és számot. A skála felső értéke megadható, hogy két ábra összevethető legyen.
export function lineChart(label, points, { from, to, max, unit }) {
  return plot(label, 200, (svg, w) => {
    const day = d => Date.parse(`${d}T12:00:00Z`), span = Math.max(1, day(to) - day(from)), right = w - RIGHT - 36;
    const y = scaleY(svg, w, 200, max), x = d => LEFT + 6 + ((day(d) - day(from)) / span) * (right - LEFT - 6);
    const xy = points.map(p => ({ ...p, x: x(p.date), y: y(p.value) })), end = xy.at(-1);
    svg.append(s('path', { class: 'line', d: xy.map((p, i) => (i ? `H${p.x.toFixed(1)}V${p.y.toFixed(1)}` : `M${p.x.toFixed(1)} ${p.y.toFixed(1)}`)).join('') }));
    const stops = xy.map(p => {
      const cross = s('line', { class: 'cross', x1: p.x, x2: p.x, y1: TOP, y2: y(0) }), dot = s('circle', { class: `dot${p === end ? ' end' : ''}`, cx: p.x, cy: p.y, r: 4.5 });
      svg.append(cross, dot);
      return { x: p.x, y: p.y, date: p.date, marks: [cross, dot], lines: [`${p.value} ${unit}`, dayLabel(p.date), ...(p.note ? [p.note] : [])] };
    });
    svg.append(s('text', { class: 'value', x: end.x + 9, y: end.y + 4 }, String(end.value)));
    scaleX(svg, w, 200, stops);
    return stops;
  });
}

// Vízszintes sávok közös skálával, minden sáv végén a száma
export const barRows = (rows, max, unit) => h('ul', { class: 'bars' }, ...rows.map(([label, n]) => h('li', null, h('span', { class: 'bar-name' }, label), h('span', { class: 'bar-area' }, n ? h('span', { class: 'hbar', 'data-w': (n / max) * 100 }) : null, h('span', { class: 'num' }, String(n), h('span', { class: 'sr' }, ` ${unit}`))))));

// Táblázat: a head oszlopnevei telefonon a sorok elé kerülnek (.grid); a legfeljebb három rövid oszlop táblázat marad (compact)
const cell = c => (Array.isArray(c) ? h('div', null, ...c) : c);
export const table = (head, rows, cls = '') => h('table', { class: `grid ${cls}` }, h('thead', null, h('tr', null, ...head.map(t => h('th', { scope: 'col' }, t)))),
  h('tbody', null, ...rows.map(cells => h('tr', null, ...cells.map((c, i) => (i ? h('td', { 'data-label': head[i] }, cell(c)) : h('th', { scope: 'row' }, cell(c))))))));
export const fold = (title, ...body) => h('details', { class: 'fold' }, h('summary', null, title, icon('lenyit', 'icon chevron')), h('div', { class: 'fold-body' }, ...body));

export const NEED = 'Ehhez GitHub-adat kell. A frissítés: npm run admin.';
export const panel = (title, note, ...body) => h('section', { class: 'panel stack' }, h('div', null, h('h2', null, title), note && h('p', { class: 'muted' }, note)), ...body);
// Az első néhány sor látszik, a többi egy kattintásra
export const capped = (head, rows, noun, limit = 5) => [table(head, rows.slice(0, limit), 'tight'), rows.length > limit && fold(`További ${rows.length - limit} ${noun}`, table(head, rows.slice(limit), 'tight'))];

// Egy ábra a címével, egy kiemelt számmal, a táblázatos párjával és a forrásával
export function figure({ title, value = null, unit = '', note = null, body, data = null, source, wide = false }) {
  return h('section', { class: `panel figure${wide ? ' wide' : ''}` },
    h('div', { class: 'figure-head' }, h('h2', null, title), value !== null && h('p', { class: 'figure-value' }, h('strong', null, String(value)), unit && h('span', { class: 'unit' }, unit)), note && h('p', { class: 'muted' }, note)),
    ...[body].flat(), data && fold('Adatok táblázatban', table(data.head, data.rows, data.head.length < 4 ? 'tight compact' : 'tight')), h('p', { class: 'source' }, source));
}
