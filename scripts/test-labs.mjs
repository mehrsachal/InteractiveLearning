// Renders every course lesson in a simulated browser (jsdom), works each
// control (sliders to both ends and the middle, selects, checkboxes, buttons,
// clicks on maps) and fails if React or the lesson logs an error.
// Usage: npm run test:labs [-- name-filter]
import { JSDOM } from 'jsdom';
import path from 'node:path';
import { globSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const filter = process.argv[2] || '';

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { pretendToBeVisual: true, url: 'http://localhost/' });
const w = dom.window;
for (const k of Object.getOwnPropertyNames(w)) {
  if (k in globalThis) continue;
  try { globalThis[k] = w[k]; } catch { /* ignore */ }
}
globalThis.window = w;
globalThis.document = w.document;
Object.defineProperty(globalThis, "navigator", { value: w.navigator, configurable: true });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
w.ResizeObserver = globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
w.matchMedia = globalThis.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
w.scrollTo = () => {};
const ctx2d = new Proxy({}, {
  get(t, p) {
    if (p === 'createImageData') return (a, b) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) });
    if (p === 'getImageData') return (x, y, a, b) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) });
    if (p === 'measureText') return (s) => ({ width: String(s).length * 6 });
    if (p === 'canvas') return { width: 100, height: 100 };
    if (p in t) return t[p];
    return () => {};
  },
  set(t, p, v) { t[p] = v; return true; },
});
w.HTMLCanvasElement.prototype.getContext = function (kind) { return kind === '2d' ? ctx2d : null; };
w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
w.SVGElement.prototype.createSVGPoint = function () { return { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } }; };
w.SVGElement.prototype.getScreenCTM = function () { return { inverse() { return this; } }; };
w.SVGElement.prototype.getBBox = function () { return { x: 0, y: 0, width: 10, height: 10 }; };
w.SVGElement.prototype.getTotalLength = function () { return 100; };
w.SVGElement.prototype.getPointAtLength = function () { return { x: 0, y: 0 }; };
w.Element.prototype.setPointerCapture = function () {};
w.Element.prototype.getBoundingClientRect = function () { return { x: 0, y: 0, left: 0, top: 0, width: 600, height: 400, right: 600, bottom: 400 }; };
globalThis.requestAnimationFrame = (f) => setTimeout(() => f(Date.now()), 16);
globalThis.cancelAnimationFrame = (id) => clearTimeout(id);

const { createServer } = await import('vite');
const server = await createServer({ root: repo, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
const req = createRequire(path.join(repo, 'package.json'));
const React = req('react');
const { createRoot } = req('react-dom/client');
const { act } = React;

const files = globSync('src/lessons/**/*.jsx', { cwd: repo }).filter((f) => f.includes(filter)).sort();

const errors = [];
const origErr = console.error;
let current = '';
console.error = (...a) => {
  const msg = a.map((x) => (x instanceof Error ? x.stack : String(x))).join(' ');
  if (/act\(|not wrapped in act/.test(msg)) return;
  errors.push(`${current}: ${msg.slice(0, 600)}`);
};
process.on('uncaughtException', (e) => errors.push(`${current}: uncaught ${e.stack?.slice(0, 600)}`));

const setVal = (el, v) => {
  const proto = el.tagName === 'SELECT' ? w.HTMLSelectElement.prototype : w.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
  el.dispatchEvent(new w.Event('change', { bubbles: true }));
};

let ok = 0;
for (const f of files) {
  current = f;
  const before = errors.length;
  const t0 = Date.now();
  try {
    const mod = await server.ssrLoadModule('/' + f);
    const C = mod.default;
    const el = document.createElement('div');
    document.body.appendChild(el);
    const root = createRoot(el);
    await act(async () => root.render(React.createElement(C)));
    await act(async () => new Promise((r) => setTimeout(r, 30)));
    // Poke controls.
    for (const r of [...el.querySelectorAll('input[type=range]')].slice(0, 12)) {
      for (const v of [r.min, r.max, (Number(r.min) + Number(r.max)) / 2]) await act(async () => setVal(r, String(v)));
    }
    for (const s of [...el.querySelectorAll('select')].slice(0, 6)) {
      for (const o of [...s.options]) await act(async () => setVal(s, o.value));
    }
    for (const c of [...el.querySelectorAll('input[type=checkbox]')].slice(0, 12)) {
      await act(async () => c.click());
      await act(async () => c.click());
    }
    const buttons = [...el.querySelectorAll('button')].slice(0, 60);
    for (const b of buttons) {
      if (!b.isConnected || b.disabled) continue;
      await act(async () => b.click());
    }
    for (const g of [...el.querySelectorAll('svg')].slice(0, 4)) {
      await act(async () => {
        g.dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: 50, clientY: 50 }));
        g.dispatchEvent(new w.MouseEvent('pointermove', { bubbles: true, clientX: 60, clientY: 40 }));
      });
    }
    await act(async () => new Promise((r) => setTimeout(r, 20)));
    const text = el.textContent.length;
    await act(async () => root.unmount());
    el.remove();
    if (errors.length === before) ok++;
    console.log(`${errors.length === before ? 'ok  ' : 'FAIL'} ${f} (${Date.now() - t0} ms, ${text} chars)`);
  } catch (e) {
    errors.push(`${f}: ${e.stack?.slice(0, 800)}`);
    console.log(`FAIL ${f}`);
  }
}
console.error = origErr;
console.log(`\n${ok}/${files.length} labs rendered cleanly`);
if (errors.length) {
  console.log('\nErrors:');
  for (const e of errors.slice(0, 30)) console.log('-', e);
}
await server.close();
process.exit(errors.length ? 1 : 0);
