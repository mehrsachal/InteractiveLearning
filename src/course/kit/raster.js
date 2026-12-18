// Minimal raster ("grid") helpers. A grid is { w, h, data, cellSize, x0, y0 }:
// w columns by h rows, row 0 at the top (north), data in row-major order,
// x0/y0 = easting/northing of the top-left corner, cellSize in metres.

export function makeGrid(w, h, fill = 0, opts = {}) {
  const data = new Float32Array(w * h);
  if (fill !== 0) data.fill(fill);
  return { w, h, data, cellSize: opts.cellSize ?? 1, x0: opts.x0 ?? 0, y0: opts.y0 ?? 0 };
}

export function gridFrom(w, h, fn, opts = {}) {
  const g = makeGrid(w, h, 0, opts);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) g.data[r * w + c] = fn(c, r);
  return g;
}

export function mapGrid(g, fn) {
  const out = makeGrid(g.w, g.h, 0, g);
  for (let i = 0; i < g.data.length; i++) out.data[i] = fn(g.data[i], i % g.w, Math.floor(i / g.w));
  return out;
}

export const at = (g, c, r) => g.data[r * g.w + c];

export function inside(g, c, r) {
  return c >= 0 && r >= 0 && c < g.w && r < g.h;
}

export function stats(g) {
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let n = 0;
  for (const v of g.data) {
    if (!Number.isFinite(v)) continue;
    if (v < min) min = v;
    if (v > max) max = v;
    sum += v;
    n++;
  }
  return { min, max, mean: n ? sum / n : NaN, count: n };
}

// Downsample by averaging blocks of `f` x `f` cells (continuous data).
export function aggregateMean(g, f) {
  const w = Math.floor(g.w / f);
  const h = Math.floor(g.h / f);
  const out = makeGrid(w, h, 0, { ...g, cellSize: g.cellSize * f });
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      let s = 0;
      for (let dr = 0; dr < f; dr++) for (let dc = 0; dc < f; dc++) s += g.data[(r * f + dr) * g.w + c * f + dc];
      out.data[r * w + c] = s / (f * f);
    }
  return out;
}

// Downsample by majority (categorical data).
export function aggregateMajority(g, f) {
  const w = Math.floor(g.w / f);
  const h = Math.floor(g.h / f);
  const out = makeGrid(w, h, 0, { ...g, cellSize: g.cellSize * f });
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      const counts = new Map();
      for (let dr = 0; dr < f; dr++)
        for (let dc = 0; dc < f; dc++) {
          const v = g.data[(r * f + dr) * g.w + c * f + dc];
          counts.set(v, (counts.get(v) || 0) + 1);
        }
      let best = 0;
      let bestN = -1;
      for (const [v, n] of counts) if (n > bestN) [best, bestN] = [v, n];
      out.data[r * w + c] = best;
    }
  return out;
}

// Histogram with `bins` equal-width bins between min and max.
export function histogram(values, bins = 20, min, max) {
  const vals = Array.from(values).filter(Number.isFinite);
  const lo = min ?? Math.min(...vals);
  const hi = max ?? Math.max(...vals);
  const counts = new Array(bins).fill(0);
  const width = (hi - lo) / bins || 1;
  for (const v of vals) {
    const i = Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / width)));
    counts[i]++;
  }
  return { counts, lo, hi, width };
}

// Binary min-heap keyed by a numeric priority (used by fill and cost-distance).
export class MinHeap {
  constructor() {
    this.keys = [];
    this.vals = [];
  }
  get size() {
    return this.keys.length;
  }
  push(key, val) {
    const k = this.keys;
    const v = this.vals;
    k.push(key);
    v.push(val);
    let i = k.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= k[i]) break;
      [k[p], k[i]] = [k[i], k[p]];
      [v[p], v[i]] = [v[i], v[p]];
      i = p;
    }
  }
  pop() {
    const k = this.keys;
    const v = this.vals;
    const topK = k[0];
    const topV = v[0];
    const lastK = k.pop();
    const lastV = v.pop();
    if (k.length) {
      k[0] = lastK;
      v[0] = lastV;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < k.length && k[l] < k[m]) m = l;
        if (r < k.length && k[r] < k[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]];
        [v[m], v[i]] = [v[i], v[m]];
        i = m;
      }
    }
    return [topK, topV];
  }
}
