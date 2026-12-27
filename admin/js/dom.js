// Elemek építése. Minden szöveg szövegként kerül a lapra, HTML-ként soha: a commit üzenete és a GitHub adata idegen szöveg.
const SVG = 'http://www.w3.org/2000/svg';

export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== null && v !== undefined && v !== false) el.setAttribute(k, v === true ? '' : v);
  el.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return el;
}

// SVG-elem ábrákhoz, ugyanígy: attribútumok és szöveg, HTML nélkül
export function s(tag, attrs, ...children) {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== null && v !== undefined) el.setAttribute(k, v);
  el.append(...children);
  return el;
}

const ICONS = {
  attekintes: ['M4 5h7v6H4z', 'M13 5h7v4h-7z', 'M13 11h7v8h-7z', 'M4 13h7v6H4z'],
  roadmap: ['M5 19V5', 'M5 6h11l-2.5 3L16 12H5'],
  naplo: ['M6 4h12v16H6z', 'M9 8h6', 'M9 12h6', 'M9 16h3'],
  feladatok: ['M4 7l2 2 3-3.5', 'M4 16l2 2 3-3.5', 'M12 7.5h8', 'M12 16.5h8'],
  kiadasok: ['M12 4v11', 'M7.5 8.5L12 4l4.5 4.5', 'M5 15v5h14v-5'],
  statisztikak: ['M5 20V11', 'M12 20V5', 'M19 20v-6'],
  technika: ['M8 8l-4 4 4 4', 'M16 8l4 4-4 4', 'M13.5 5l-3 14'],
  rendben: ['M5 12.5l4.5 4.5L19 7.5'],
  hiba: ['M12 4l9 16H3z', 'M12 10v4.5', 'M12 17.2v.1'],
  figyelem: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M12 8v5', 'M12 16v.1'],
  dontes: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M9.6 9.6a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8', 'M12 16.4v.1'],
  var: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M12 7.5V12l3 2'],
  lenyit: ['M7 10l5 5 5-5'],
  zarva: ['M6 11h12v9H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3']
};

export function icon(name, cls = 'icon') {
  return s('svg', { viewBox: '0 0 24 24', class: cls, 'aria-hidden': 'true', focusable: 'false' }, ...(ICONS[name] || []).map(d => s('path', { d })));
}

export const badge = (kind, iconName, text) => h('span', { class: `badge ${kind}` }, icon(iconName), text);
export const code = text => h('code', null, text);
