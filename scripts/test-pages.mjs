// Renders every page of the site in a simulated browser (jsdom): the home page,
// each module page, the glossary, an old gallery link and every lesson page.
// Fails if React or a page logs an error, or a page renders empty.
// Usage: npm run test:pages
import { JSDOM } from 'jsdom';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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

const { HashRouter } = req('react-router-dom');
const App = (await server.ssrLoadModule('/src/App.jsx')).default;
const { modules } = await server.ssrLoadModule('/src/course/syllabus.js');

const routes = ['/', '/glossary', '/total-station-1', '/no-such-page'];
for (const m of modules) routes.push(`/module/${m.id}`);
for (const m of modules) for (const id of m.lessons) routes.push(`/lesson/${id}`);

const errors = [];
let current = '';
console.error = (...a) => {
  const msg = a.map((x) => (x instanceof Error ? x.stack : String(x))).join(' ');
  if (/act\(|not wrapped in act/.test(msg)) return;
  // jsdom has no WebGL, so the 3D datum lab can't start here; real browsers can.
  if (/Error creating WebGL context/.test(msg)) return;
  errors.push(`${current}: ${msg.slice(0, 600)}`);
};
process.on('uncaughtException', (e) => errors.push(`${current}: uncaught ${e.stack?.slice(0, 600)}`));

const settle = (ms) => act(() => new Promise((r) => setTimeout(r, ms)));
let ok = 0;
for (const route of routes) {
  current = route;
  const before = errors.length;
  // A page that crashes can leave React waiting forever, so give each one a deadline.
  const watchdog = setTimeout(() => {
    for (const e of errors) console.log(`error: ${e}`);
    console.log(`error: ${route}: the page did not finish rendering within 30 seconds`);
    process.exit(1);
  }, 30000);
  w.location.hash = `#${route}`;
  const el = document.createElement('div');
  document.body.appendChild(el);
  const root = createRoot(el);
  await act(async () => root.render(React.createElement(HashRouter, null, React.createElement(App))));
  await settle(route.startsWith('/lesson/') ? 400 : 150);
  const text = el.textContent.trim();
  if (text.length < 40) errors.push(`${route}: the page rendered almost nothing (${text.length} characters)`);
  await act(async () => root.unmount());
  el.remove();
  clearTimeout(watchdog);
  if (errors.length === before) ok++;
}
await server.close();
for (const e of errors) console.log(`error: ${e}`);
console.log(`${ok}/${routes.length} pages render cleanly.`);
process.exit(errors.length ? 1 : 0);
