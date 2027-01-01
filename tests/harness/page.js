// HB-04: egy lap „élete” a tesztekben. Ha egy tesztfájl többször is elindítja az appot (vi.resetModules()), az előző példány
// figyelői, időzítői és csatornái tovább élnének, és beleírnának az új példány tárába. Egy valódi újratöltésnél megszűnnek:
// a trackPage() után az unloadPage() ugyanezt teszi.
export function trackPage() {
  const undo = new Set();
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target);
    target.addEventListener = (type, fn, opts) => { undo.add(() => target.removeEventListener(type, fn, opts)); add(type, fn, opts); };
  }
  for (const [start, stop] of [['setTimeout', 'clearTimeout'], ['setInterval', 'clearInterval']]) {
    const real = globalThis[start];
    globalThis[start] = (fn, ms, ...args) => { const id = real(fn, ms, ...args); undo.add(() => globalThis[stop](id)); return id; };
  }
  if (window.BroadcastChannel) {
    const Real = window.BroadcastChannel;
    window.BroadcastChannel = class extends Real { constructor(name) { super(name); undo.add(() => this.close()); } };
  }
  return function unloadPage() { undo.forEach(fn => fn()); undo.clear(); };
}
