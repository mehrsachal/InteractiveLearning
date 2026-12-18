// Shared data and helpers for the cartography module: districts of the Sarwan
// Valley with census-style attributes, class-break methods and colour science.
import { getValley, N, CELL } from './studyArea';
import { getValleyLayers } from './valleyLayers';
import { voronoiZones, zoneNeighbours } from './zones';
import { mulberry32, gaussian } from './kit/rng';
import { hexToRgb, rgbToHex, rampRgb } from './kit/ramps';

// ---------- Districts ----------

// Where people live: each household cluster spread over nearby cells, plus a
// thin rural population on farmland and pasture. Total about 31,000 people.
let popCache = null;
export function getPopulationGrid() {
  if (popCache) return popCache;
  const v = getValley();
  const { households } = getValleyLayers();
  const pop = new Float64Array(N * N);
  for (const h of households) {
    const s = 0.9 + Math.sqrt(h.pop) / 45;
    const R = Math.ceil(3 * s);
    const c0 = Math.floor(h.c);
    const r0 = Math.floor(h.r);
    let wsum = 0;
    const cells = [];
    for (let r = Math.max(0, r0 - R); r <= Math.min(N - 1, r0 + R); r++)
      for (let c = Math.max(0, c0 - R); c <= Math.min(N - 1, c0 + R); c++) {
        const lc = v.landcover.data[r * N + c];
        if (lc === 0 || lc === 6) continue;
        const w = Math.exp(-((c + 0.5 - h.c) ** 2 + (r + 0.5 - h.r) ** 2) / (2 * s * s));
        cells.push([r * N + c, w]);
        wsum += w;
      }
    for (const [i, w] of cells) pop[i] += (h.pop * w) / wsum;
  }
  const rand = mulberry32(83);
  for (let i = 0; i < N * N; i++) {
    const lc = v.landcover.data[i];
    const base = lc === 2 ? 1.1 : lc === 4 ? 0.35 : lc === 3 ? 0.08 : 0;
    if (base) pop[i] += base * Math.exp(0.6 * gaussian(rand));
  }
  popCache = pop;
  return pop;
}

const districtCache = new Map();

// About `count` districts drawn as Voronoi regions, each with attributes a census
// or survey might report. Areas vary a lot, which matters for counts vs rates.
export function getDistricts(count = 60, seed = 41) {
  const key = `${count}:${seed}`;
  if (districtCache.has(key)) return districtCache.get(key);
  const v = getValley();
  const z = voronoiZones(count, seed);
  const { waterPoints } = getValleyLayers();
  const pop = getPopulationGrid();
  const K = z.count;
  const acc = Array.from({ length: K }, () => ({ cells: 0, pop: 0, elev: 0, forest: 0, crop: 0, water: 0, slope: 0 }));
  for (let i = 0; i < N * N; i++) {
    const k = z.id[i];
    if (k < 0) continue;
    const a = acc[k];
    a.cells++;
    a.pop += pop[i];
    a.elev += v.dem.data[i];
    a.slope += v.slope.data[i];
    const lc = v.landcover.data[i];
    if (lc === 3) a.forest++;
    if (lc === 2) a.crop++;
    if (lc === 0) a.water++;
  }
  const wp = new Array(K).fill(0);
  const broken = new Array(K).fill(0);
  for (const w of waterPoints) {
    const k = z.id[Math.floor(w.r) * N + Math.floor(w.c)];
    if (k < 0) continue;
    wp[k]++;
    if (w.status === 'Broken') broken[k]++;
  }
  // Order districts north to south, west to east so the ids read naturally.
  const order = z.centers.map((c, k) => k).sort((a, b) => Math.floor(z.centers[a][1] / 20) - Math.floor(z.centers[b][1] / 20) || z.centers[a][0] - z.centers[b][0]);
  const rank = new Array(K);
  order.forEach((k, j) => (rank[k] = j));
  const list = acc.map((a, k) => {
    const areaKm2 = (a.cells * CELL * CELL) / 1e6;
    const people = Math.round(a.pop);
    return {
      k,
      id: `D${String(rank[k] + 1).padStart(2, '0')}`,
      cells: a.cells,
      area: areaKm2,
      pop: people,
      density: people / areaKm2,
      elev: a.elev / a.cells,
      slope: a.slope / a.cells,
      forest: (100 * a.forest) / a.cells,
      crop: (100 * a.crop) / a.cells,
      waterShare: (100 * a.water) / a.cells,
      wells: wp[k],
      broken: broken[k],
      center: z.centers[k],
    };
  });
  const out = { zones: z, list, neighbours: zoneNeighbours(z, 'queen') };
  districtCache.set(key, out);
  return out;
}

// ---------- Class breaks ----------
// Every method returns the class boundaries as an array of k + 1 numbers,
// from the minimum to the maximum. A value x is in class j when
// breaks[j] <= x < breaks[j + 1] (the last class includes the maximum).

export function equalInterval(values, k) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return Array.from({ length: k + 1 }, (_, j) => lo + ((hi - lo) * j) / k);
}

export function quantileBreaks(values, k) {
  const s = [...values].sort((a, b) => a - b);
  const n = s.length;
  const b = [s[0]];
  for (let j = 1; j < k; j++) {
    // Boundary halfway between the last value of one class and the first of the next.
    const pos = (n * j) / k;
    const lo = s[Math.max(0, Math.ceil(pos) - 1)];
    const hi = s[Math.min(n - 1, Math.ceil(pos))];
    b.push((lo + hi) / 2);
  }
  b.push(s[n - 1]);
  return b;
}

// Fisher-Jenks natural breaks: the exact partition of the sorted values into
// k groups with the smallest total within-class squared deviation.
export function jenksBreaks(values, k) {
  const s = [...values].sort((a, b) => a - b);
  const n = s.length;
  // A class may only start where the value changes, so ties stay together.
  const distinct = s.filter((x, i) => i === 0 || x !== s[i - 1]).length;
  k = Math.min(k, distinct);
  const pre = new Float64Array(n + 1);
  const pre2 = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    pre[i + 1] = pre[i] + s[i];
    pre2[i + 1] = pre2[i] + s[i] * s[i];
  }
  const ssd = (i, j) => {
    // values s[i..j] inclusive
    const m = j - i + 1;
    const sum = pre[j + 1] - pre[i];
    return pre2[j + 1] - pre2[i] - (sum * sum) / m;
  };
  const cost = Array.from({ length: k + 1 }, () => new Float64Array(n).fill(Infinity));
  const back = Array.from({ length: k + 1 }, () => new Int32Array(n));
  for (let j = 0; j < n; j++) cost[1][j] = ssd(0, j);
  for (let c = 2; c <= k; c++)
    for (let j = c - 1; j < n; j++)
      for (let i = c - 1; i <= j; i++) {
        if (s[i] === s[i - 1]) continue;
        const v = cost[c - 1][i - 1] + ssd(i, j);
        if (v < cost[c][j]) {
          cost[c][j] = v;
          back[c][j] = i;
        }
      }
  const starts = [];
  let j = n - 1;
  for (let c = k; c >= 2; c--) {
    const i = back[c][j];
    starts.unshift(i);
    j = i - 1;
  }
  return [s[0], ...starts.map((i) => (s[i - 1] + s[i]) / 2), s[n - 1]];
}

// Standard deviation classes: boundaries at the mean plus or minus whole
// (or half) standard deviations, with open classes at each end.
export function stdDevBreaks(values, step = 1) {
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const inner = [];
  for (let t = -6; t <= 6; t++) {
    const x = mean + (t + 0.5) * step * sd;
    if (x > lo && x < hi) inner.push(x);
  }
  return { breaks: [lo, ...inner, hi], mean, sd };
}

export function classOf(x, breaks) {
  const k = breaks.length - 1;
  for (let j = 0; j < k - 1; j++) if (x < breaks[j + 1]) return j;
  return k - 1;
}

// Goodness of variance fit: 1 - (sum of squared deviations from class means)
// / (sum of squared deviations from the overall mean). 1 is a perfect fit.
export function gvf(values, breaks) {
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const sdam = values.reduce((a, b) => a + (b - mean) ** 2, 0);
  const k = breaks.length - 1;
  const sum = new Array(k).fill(0);
  const cnt = new Array(k).fill(0);
  for (const x of values) {
    const j = classOf(x, breaks);
    sum[j] += x;
    cnt[j]++;
  }
  let sdcm = 0;
  for (const x of values) {
    const j = classOf(x, breaks);
    sdcm += (x - sum[j] / cnt[j]) ** 2;
  }
  return sdam ? 1 - sdcm / sdam : 1;
}

export function classCounts(values, breaks) {
  const c = new Array(breaks.length - 1).fill(0);
  for (const x of values) c[classOf(x, breaks)]++;
  return c;
}

// ---------- Colour science ----------

const toLinear = (u) => {
  const x = u / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};
const toGamma = (x) => {
  const y = Math.max(0, Math.min(1, x));
  return 255 * (y <= 0.0031308 ? 12.92 * y : 1.055 * y ** (1 / 2.4) - 0.055);
};

// CIE L*a*b* (D65) of an sRGB colour given as [r, g, b] in 0..255.
export function rgbToLab([r, g, b]) {
  const R = toLinear(r);
  const G = toLinear(g);
  const B = toLinear(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const fx = f(X);
  const fy = f(Y);
  const fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export const lightness = (rgb) => rgbToLab(rgb)[0];

// Euclidean distance in Lab (CIE76 delta E): about 2.3 is just noticeable.
export function deltaE(a, b) {
  const p = rgbToLab(a);
  const q = rgbToLab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

// Colour vision deficiency simulation, Machado, Oliveira and Fernandes (2009),
// full severity, applied to linear RGB.
const CVD = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

export function simulateCvd(rgb, type) {
  if (type === 'normal') return rgb;
  const lin = rgb.map(toLinear);
  if (type === 'grey') {
    const Y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    const g = toGamma(Y);
    return [g, g, g];
  }
  const m = CVD[type];
  return m.map((row) => toGamma(row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2]));
}

// ---------- Colour schemes ----------
// Class colours for k classes. Sequential and diverging schemes come from the
// course ramps; the qualitative and rainbow ones are listed or built here.

const QUAL = ['#1b9e77', '#d95f02', '#7570b3', '#e7298a', '#66a61e', '#e6ab02', '#a6761d', '#666666'];
const QUAL_LIGHT = ['#8dd3c7', '#ffffb3', '#bebada', '#fb8072', '#80b1d3', '#fdb462', '#b3de69', '#fccde5'];

function hslRgb(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [f(0), f(8), f(4)];
}

export const SCHEMES = {
  blues: { label: 'Blues', kind: 'sequential', ramp: 'blues', lo: 0.12, hi: 1 },
  oranges: { label: 'Oranges', kind: 'sequential', ramp: 'oranges', lo: 0.12, hi: 1 },
  viridis: { label: 'Viridis', kind: 'sequential', ramp: 'viridis', lo: 0, hi: 1, reverse: true },
  rdbu: { label: 'Red-blue', kind: 'diverging', ramp: 'rdbu', lo: 0.05, hi: 0.95 },
  brbg: { label: 'Brown-teal', kind: 'diverging', ramp: 'brbg', lo: 0.05, hi: 0.95 },
  dark: { label: 'Dark qualitative', kind: 'qualitative', list: QUAL },
  pastel: { label: 'Pastel qualitative', kind: 'qualitative', list: QUAL_LIGHT },
  rainbow: { label: 'Rainbow', kind: 'rainbow' },
};

export function schemeColors(name, k) {
  const s = SCHEMES[name];
  if (s.kind === 'qualitative') return Array.from({ length: k }, (_, j) => hexToRgb(s.list[j % s.list.length]));
  if (s.kind === 'rainbow') return Array.from({ length: k }, (_, j) => hslRgb(240 - (240 * j) / Math.max(1, k - 1), 1, 0.5));
  return Array.from({ length: k }, (_, j) => {
    const t = k === 1 ? 0.5 : j / (k - 1);
    const u = s.lo + (s.hi - s.lo) * (s.reverse ? 1 - t : t);
    return rampRgb(u, s.ramp);
  });
}

export { rgbToHex };
