// Shared remote sensing helpers: a small spectral library, an approximate
// atmosphere, Planck's law, sensor band tables, indices, classifiers and
// accuracy statistics. Used by the module 11 lessons.
import { getValley, N, BANDS, LANDCOVER } from './studyArea';
import { mulberry32, gaussian } from './kit/rng';
import { makeNoise2D, fbm } from './kit/noise';

// ---------------------------------------------------------------------------
// Spectral library: reflectance (0..1) against wavelength (µm), 0.4 to 2.5 µm.
// The curves are simplified versions of typical laboratory spectra and pass
// through the six-band signatures used to draw the valley image.
export const SPECTRA = {
  0: [[0.4, 0.075], [0.48, 0.07], [0.56, 0.06], [0.655, 0.04], [0.75, 0.025], [0.865, 0.02], [1.0, 0.015], [1.2, 0.012], [1.61, 0.01], [2.2, 0.005], [2.5, 0.004]],
  1: [[0.4, 0.09], [0.48, 0.1], [0.56, 0.11], [0.655, 0.13], [0.75, 0.16], [0.865, 0.19], [1.1, 0.21], [1.38, 0.19], [1.61, 0.24], [1.9, 0.2], [2.2, 0.21], [2.5, 0.18]],
  2: [[0.4, 0.035], [0.48, 0.04], [0.56, 0.08], [0.62, 0.055], [0.655, 0.05], [0.68, 0.045], [0.7, 0.09], [0.73, 0.3], [0.76, 0.4], [0.865, 0.42], [1.05, 0.41], [1.2, 0.36], [1.4, 0.14], [1.5, 0.17], [1.61, 0.21], [1.8, 0.17], [1.93, 0.05], [2.05, 0.08], [2.2, 0.1], [2.4, 0.06], [2.5, 0.05]],
  3: [[0.4, 0.02], [0.48, 0.025], [0.56, 0.045], [0.62, 0.03], [0.655, 0.028], [0.68, 0.026], [0.7, 0.06], [0.73, 0.2], [0.76, 0.28], [0.865, 0.3], [1.05, 0.29], [1.2, 0.25], [1.4, 0.09], [1.5, 0.11], [1.61, 0.14], [1.8, 0.11], [1.93, 0.03], [2.05, 0.05], [2.2, 0.06], [2.4, 0.035], [2.5, 0.03]],
  4: [[0.4, 0.045], [0.48, 0.05], [0.56, 0.085], [0.62, 0.08], [0.655, 0.08], [0.68, 0.078], [0.7, 0.11], [0.73, 0.2], [0.76, 0.26], [0.865, 0.28], [1.05, 0.3], [1.2, 0.29], [1.4, 0.17], [1.5, 0.21], [1.61, 0.26], [1.8, 0.23], [1.93, 0.09], [2.05, 0.12], [2.2, 0.15], [2.4, 0.11], [2.5, 0.1]],
  5: [[0.4, 0.09], [0.48, 0.11], [0.56, 0.14], [0.655, 0.18], [0.75, 0.21], [0.865, 0.24], [1.0, 0.26], [1.2, 0.29], [1.4, 0.28], [1.61, 0.33], [1.9, 0.29], [2.2, 0.28], [2.35, 0.25], [2.5, 0.24]],
  6: [[0.4, 0.89], [0.48, 0.88], [0.56, 0.87], [0.655, 0.85], [0.75, 0.8], [0.865, 0.72], [0.95, 0.64], [1.03, 0.52], [1.15, 0.38], [1.26, 0.34], [1.35, 0.2], [1.5, 0.06], [1.61, 0.12], [1.75, 0.11], [1.85, 0.06], [2.0, 0.02], [2.2, 0.08], [2.3, 0.06], [2.5, 0.02]],
};

export function spectrumAt(cls, lambda) {
  const k = SPECTRA[cls];
  if (lambda <= k[0][0]) return k[0][1];
  for (let j = 1; j < k.length; j++) {
    if (lambda <= k[j][0]) {
      const [x0, y0] = k[j - 1];
      const [x1, y1] = k[j];
      return y0 + ((lambda - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return k[k.length - 1][1];
}

// Mean reflectance of a library spectrum across a band [lo, hi] µm.
export function bandMean(cls, lo, hi) {
  const n = 24;
  let s = 0;
  for (let j = 0; j <= n; j++) s += spectrumAt(cls, lo + ((hi - lo) * j) / n);
  return s / (n + 1);
}

// ---------------------------------------------------------------------------
// The atmosphere, approximately: transmission of a vertical path from 0.3 to
// 15 µm. Rayleigh and aerosol scattering plus the main absorption bands.
const ABSORB = [
  // centre µm, width µm, depth (0..1), gas
  [0.762, 0.006, 0.55, 'O₂'],
  [0.94, 0.03, 0.6, 'H₂O'],
  [1.13, 0.035, 0.6, 'H₂O'],
  [1.38, 0.06, 0.985, 'H₂O'],
  [1.87, 0.08, 0.99, 'H₂O'],
  [2.7, 0.22, 1, 'H₂O, CO₂'],
  [4.27, 0.14, 1, 'CO₂'],
  [6.3, 0.95, 1, 'H₂O'],
  [9.6, 0.22, 0.65, 'O₃'],
  [15, 1.3, 1, 'CO₂'],
];
export const ABSORBERS = ABSORB.map(([c, w, d, gas]) => ({ centre: c, width: w, depth: d, gas }));

export function transmission(lambda) {
  const tauR = 0.0088 * lambda ** -4.05;
  const tauA = 0.08 * lambda ** -1.3;
  let t = Math.exp(-(tauR + tauA));
  if (lambda < 0.32) t *= Math.max(0, Math.min(1, (lambda - 0.29) / 0.03)); // ozone cuts off ultraviolet
  for (const [c, w, d] of ABSORB) t *= 1 - d * Math.exp(-(((lambda - c) / w) ** 2));
  if (lambda > 12.5) t *= Math.max(0, 1 - (lambda - 12.5) / 2.5);
  return Math.max(0, Math.min(1, t));
}

// Planck's law: spectral radiance (W m⁻² sr⁻¹ µm⁻¹) of a black body.
export function planck(lambdaUm, T) {
  const h = 6.62607015e-34;
  const c = 2.99792458e8;
  const k = 1.380649e-23;
  const l = lambdaUm * 1e-6;
  return ((2 * h * c * c) / l ** 5 / (Math.exp((h * c) / (l * k * T)) - 1)) * 1e-6;
}
export const wienPeak = (T) => 2897.77 / T; // µm

export const REGIONS = [
  { name: 'Ultraviolet', from: 0.3, to: 0.38, color: '#c4b5fd' },
  { name: 'Visible', from: 0.38, to: 0.7, color: null },
  { name: 'Near infrared', from: 0.7, to: 1.3, color: '#fca5a5' },
  { name: 'Shortwave infrared', from: 1.3, to: 3, color: '#fdba74' },
  { name: 'Mid-wave infrared', from: 3, to: 8, color: '#fcd34d' },
  { name: 'Thermal infrared', from: 8, to: 15, color: '#f87171' },
];

// Approximate colour of visible light, for drawing the rainbow strip.
export function wavelengthRgb(lambda) {
  const nm = lambda * 1000;
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) (r = -(nm - 440) / 60), (b = 1);
  else if (nm < 490) (g = (nm - 440) / 50), (b = 1);
  else if (nm < 510) (g = 1), (b = -(nm - 510) / 20);
  else if (nm < 580) (r = (nm - 510) / 70), (g = 1);
  else if (nm < 645) (r = 1), (g = -(nm - 645) / 65);
  else r = 1;
  let f = 1;
  if (nm < 420) f = 0.3 + (0.7 * (nm - 380)) / 40;
  else if (nm > 645) f = 0.3 + (0.7 * (700 - nm)) / 55;
  f = Math.max(0, Math.min(1, f));
  return [r, g, b].map((x) => Math.round(255 * Math.max(0, x) * f));
}

// ---------------------------------------------------------------------------
// Sensor bands (µm). Landsat 8 and 9 OLI/TIRS and Sentinel-2 MSI.
export const LANDSAT_BANDS = [
  { n: 1, name: 'Coastal aerosol', lo: 0.435, hi: 0.451, res: 30 },
  { n: 2, name: 'Blue', lo: 0.452, hi: 0.512, res: 30 },
  { n: 3, name: 'Green', lo: 0.533, hi: 0.59, res: 30 },
  { n: 4, name: 'Red', lo: 0.636, hi: 0.673, res: 30 },
  { n: 5, name: 'Near infrared', lo: 0.851, hi: 0.879, res: 30 },
  { n: 6, name: 'Shortwave infrared 1', lo: 1.566, hi: 1.651, res: 30 },
  { n: 7, name: 'Shortwave infrared 2', lo: 2.107, hi: 2.294, res: 30 },
  { n: 8, name: 'Panchromatic', lo: 0.503, hi: 0.676, res: 15 },
  { n: 9, name: 'Cirrus', lo: 1.363, hi: 1.384, res: 30 },
  { n: 10, name: 'Thermal infrared 1', lo: 10.6, hi: 11.19, res: 100 },
  { n: 11, name: 'Thermal infrared 2', lo: 11.5, hi: 12.51, res: 100 },
];

export const SENTINEL2_BANDS = [
  { n: '1', lo: 0.433, hi: 0.453, res: 60 },
  { n: '2', lo: 0.458, hi: 0.523, res: 10 },
  { n: '3', lo: 0.543, hi: 0.578, res: 10 },
  { n: '4', lo: 0.65, hi: 0.68, res: 10 },
  { n: '5', lo: 0.698, hi: 0.713, res: 20 },
  { n: '6', lo: 0.733, hi: 0.748, res: 20 },
  { n: '7', lo: 0.773, hi: 0.793, res: 20 },
  { n: '8', lo: 0.785, hi: 0.9, res: 10 },
  { n: '8A', lo: 0.855, hi: 0.875, res: 20 },
  { n: '9', lo: 0.935, hi: 0.955, res: 60 },
  { n: '10', lo: 1.36, hi: 1.39, res: 60 },
  { n: '11', lo: 1.565, hi: 1.655, res: 20 },
  { n: '12', lo: 2.1, hi: 2.28, res: 20 },
];

// The valley image's six bands, with their Landsat band numbers.
export const IMAGE_BANDS = BANDS.map((b, k) => ({ ...b, k, landsat: [2, 3, 4, 5, 6, 7][k] }));

// ---------------------------------------------------------------------------
// The scene: a more realistic version of the valley image for module 11.
// Edge pixels mix the signatures of their neighbours, vegetation vigour and
// grass dryness vary smoothly across the valley, and sensor noise is added.
// bands: six Float32Arrays (blue, green, red, NIR, SWIR1, SWIR2), reflectance.
let scene = null;
export function getScene() {
  if (scene) return scene;
  const v = getValley();
  const lc = v.landcover.data;
  const SIG = LANDCOVER.map(({ code }) => SPECTRA[code] && IMAGE_BANDS_RAW.map(([lo, hi]) => bandMean(code, lo, hi)));
  const noise = makeNoise2D(905);
  const rand = mulberry32(907);
  const bands = Array.from({ length: 6 }, () => new Float32Array(N * N));
  const W = [
    [0.0375, 0.0875, 0.0375],
    [0.0875, 0.5, 0.0875],
    [0.0375, 0.0875, 0.0375],
  ];
  const sig = new Array(6);
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const i = r * N + c;
      sig.fill(0);
      let wsum = 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
          const w = W[dr + 1][dc + 1];
          const s = varied(lc[rr * N + cc], cc, rr);
          for (let b = 0; b < 6; b++) sig[b] += w * s[b];
          wsum += w;
        }
      const illum = 0.55 + 0.6 * v.hill.data[i];
      for (let b = 0; b < 6; b++) {
        const x = (sig[b] / wsum) * illum * (1 + 0.03 * gaussian(rand)) + 0.005 * gaussian(rand);
        bands[b][i] = Math.max(0, Math.min(1, x));
      }
    }
  function varied(cls, c, r) {
    const s = SIG[cls].slice();
    const g = fbm(noise, c / 14, r / 14, 3); // about -0.6..0.6, smooth
    if (cls === 2 || cls === 3) {
      // vigour: greener plants reflect more NIR and absorb more red
      const vig = 1 + 0.45 * g;
      s[3] *= vig;
      s[2] *= 2 - vig;
      s[0] *= 2 - vig;
      s[4] *= 1 - 0.25 * g;
      s[5] *= 1 - 0.35 * g;
    } else if (cls === 4) {
      // dry grass drifts toward bare ground
      const dry = Math.max(0, Math.min(1, 0.35 + 0.8 * g));
      const rock = SIG[5];
      for (let b = 0; b < 6; b++) s[b] = s[b] * (1 - 0.55 * dry) + rock[b] * 0.55 * dry;
    } else if (cls === 5) {
      const t = 1 + 0.25 * g;
      for (let b = 0; b < 6; b++) s[b] *= t;
    }
    return s;
  }
  scene = { bands, ref: lc, hill: v.hill.data, v };
  return scene;
}

const IMAGE_BANDS_RAW = BANDS.map((b) => b.range.split('–').map(parseFloat));

// ---------------------------------------------------------------------------
// Image helpers.
export function pixel(i) {
  return getScene().bands.map((b) => b[i]);
}

export function percentile(arr, p) {
  const s = Float32Array.from(arr).sort();
  const k = Math.max(0, Math.min(s.length - 1, Math.round((p / 100) * (s.length - 1))));
  return s[k];
}

// Normalised difference of two bands, per pixel.
export function normDiff(a, b) {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) {
    const s = a[i] + b[i];
    out[i] = s > 0 ? (a[i] - b[i]) / s : 0;
  }
  return out;
}

export function pearson(a, b, mask) {
  let n = 0;
  let sa = 0;
  let sb = 0;
  for (let i = 0; i < a.length; i++) if (!mask || mask[i]) (n++, (sa += a[i]), (sb += b[i]));
  const ma = sa / n;
  const mb = sb / n;
  let cov = 0;
  let va = 0;
  let vb = 0;
  for (let i = 0; i < a.length; i++)
    if (!mask || mask[i]) {
      cov += (a[i] - ma) * (b[i] - mb);
      va += (a[i] - ma) ** 2;
      vb += (b[i] - mb) ** 2;
    }
  return cov / Math.sqrt(va * vb);
}

// ---------------------------------------------------------------------------
// Training samples: 3 × 3 blocks whose cells are (nearly) all one class.
export function defaultTraining(perClass = 5, seed = 11) {
  const v = getValley();
  const rand = mulberry32(seed);
  const lc = v.landcover.data;
  const samples = LANDCOVER.map(() => []);
  for (const { code } of LANDCOVER) {
    const cand = [];
    for (let r = 1; r < N - 1; r++)
      for (let c = 1; c < N - 1; c++) {
        if (lc[r * N + c] !== code) continue;
        let same = 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) same += lc[(r + dr) * N + c + dc] === code ? 1 : 0;
        if (same >= 8) cand.push([c, r]);
      }
    const picked = [];
    let tries = 0;
    while (picked.length < perClass && cand.length && tries < 2000) {
      tries++;
      const [c, r] = cand[Math.floor(rand() * cand.length)];
      if (picked.some(([pc, pr]) => Math.abs(pc - c) < 6 && Math.abs(pr - r) < 6)) continue;
      picked.push([c, r]);
    }
    samples[code] = picked;
  }
  return samples;
}

export function blockCells(c, r) {
  const out = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      const cc = c + dc;
      const rr = r + dr;
      if (cc >= 0 && rr >= 0 && cc < N && rr < N) out.push(rr * N + cc);
    }
  return out;
}

function invertSym(m) {
  const n = m.length;
  const a = m.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  let det = 1;
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(a[r][col]) > Math.abs(a[piv][col])) piv = r;
    if (piv !== col) {
      [a[piv], a[col]] = [a[col], a[piv]];
      det = -det;
    }
    const p = a[col][col];
    det *= p;
    for (let j = 0; j < 2 * n; j++) a[col][j] /= p;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = a[r][col];
      if (f) for (let j = 0; j < 2 * n; j++) a[r][j] -= f * a[col][j];
    }
  }
  return { inv: a.map((row) => row.slice(n)), logdet: Math.log(Math.abs(det)) };
}

// Mean and covariance per class from training pixels. useBands: band indices.
export function trainStats(samples, useBands) {
  const { bands } = getScene();
  return samples.map((blocks, cls) => {
    const idx = blocks.flatMap(([c, r]) => blockCells(c, r));
    if (idx.length < 2) return null;
    const d = useBands.length;
    const mean = new Array(d).fill(0);
    for (const i of idx) useBands.forEach((b, k) => (mean[k] += bands[b][i]));
    for (let k = 0; k < d; k++) mean[k] /= idx.length;
    const cov = Array.from({ length: d }, () => new Array(d).fill(0));
    for (const i of idx)
      for (let a = 0; a < d; a++)
        for (let b = 0; b < d; b++) cov[a][b] += (bands[useBands[a]][i] - mean[a]) * (bands[useBands[b]][i] - mean[b]);
    for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) cov[a][b] /= idx.length - 1;
    for (let a = 0; a < d; a++) cov[a][a] += 1e-6; // keeps the matrix invertible
    const { inv, logdet } = invertSym(cov);
    return { cls, n: idx.length, mean, cov, inv, logdet };
  });
}

// Classify every pixel. method: 'distance' (minimum distance to means) or
// 'likelihood' (Gaussian maximum likelihood, equal priors).
export function classifyImage(stats, useBands, method) {
  const { bands } = getScene();
  const out = new Int8Array(N * N);
  const live = stats.filter(Boolean);
  const x = new Array(useBands.length);
  for (let i = 0; i < N * N; i++) {
    for (let k = 0; k < useBands.length; k++) x[k] = bands[useBands[k]][i];
    let best = -1;
    let bestScore = Infinity;
    for (const s of live) {
      let score = 0;
      if (method === 'distance') {
        for (let k = 0; k < x.length; k++) score += (x[k] - s.mean[k]) ** 2;
      } else {
        let q = 0;
        for (let a = 0; a < x.length; a++) {
          const da = x[a] - s.mean[a];
          for (let b = 0; b < x.length; b++) q += da * s.inv[a][b] * (x[b] - s.mean[b]);
        }
        score = 0.5 * (s.logdet + q);
      }
      if (score < bestScore) (bestScore = score), (best = s.cls);
    }
    out[i] = best;
  }
  return out;
}

// k-means clustering of all pixels on the chosen bands (k-means++ start).
export function kmeans(useBands, k, seed = 3, iters = 25) {
  const { bands } = getScene();
  const rand = mulberry32(seed);
  const n = N * N;
  const d = useBands.length;
  const X = new Float32Array(n * d);
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) X[i * d + j] = bands[useBands[j]][i];
  const dist2 = (i, cen) => {
    let s = 0;
    for (let j = 0; j < d; j++) s += (X[i * d + j] - cen[j]) ** 2;
    return s;
  };
  const first = Math.floor(rand() * n);
  const centres = [Array.from(X.subarray(first * d, first * d + d))];
  const D = new Float64Array(n);
  while (centres.length < k) {
    let tot = 0;
    for (let i = 0; i < n; i++) {
      D[i] = Math.min(...centres.map((c) => dist2(i, c)));
      tot += D[i];
    }
    let t = rand() * tot;
    let pick = 0;
    for (; pick < n - 1; pick++) {
      t -= D[pick];
      if (t <= 0) break;
    }
    centres.push(Array.from(X.subarray(pick * d, pick * d + d)));
  }
  const label = new Int8Array(n);
  for (let it = 0; it < iters; it++) {
    let moved = 0;
    for (let i = 0; i < n; i++) {
      let best = 0;
      let bd = Infinity;
      for (let c = 0; c < k; c++) {
        const dd = dist2(i, centres[c]);
        if (dd < bd) (bd = dd), (best = c);
      }
      if (label[i] !== best) moved++;
      label[i] = best;
    }
    const sum = Array.from({ length: k }, () => new Array(d).fill(0));
    const cnt = new Array(k).fill(0);
    for (let i = 0; i < n; i++) {
      cnt[label[i]]++;
      for (let j = 0; j < d; j++) sum[label[i]][j] += X[i * d + j];
    }
    for (let c = 0; c < k; c++) if (cnt[c]) centres[c] = sum[c].map((s) => s / cnt[c]);
    if (!moved && it > 0) break;
  }
  return { label, centres };
}

// For each cluster, the reference class most of its pixels belong to.
export function clusterMajority(label, k) {
  const v = getValley();
  const tally = Array.from({ length: k }, () => new Array(LANDCOVER.length).fill(0));
  for (let i = 0; i < label.length; i++) tally[label[i]][v.landcover.data[i]]++;
  return tally.map((t) => ({ cls: t.indexOf(Math.max(...t)), share: Math.max(...t) / (t.reduce((a, b) => a + b, 0) || 1), n: t.reduce((a, b) => a + b, 0) }));
}

// ---------------------------------------------------------------------------
// Accuracy. Confusion matrix with rows = map (classified) class and columns =
// reference class, the usual layout in remote sensing.
export function confusion(pred, ref, idx, K = LANDCOVER.length) {
  const m = Array.from({ length: K }, () => new Array(K).fill(0));
  for (const i of idx) if (pred[i] >= 0) m[pred[i]][ref[i]]++;
  const n = idx.length;
  const rowT = m.map((r) => r.reduce((a, b) => a + b, 0));
  const colT = m[0].map((_, j) => m.reduce((s, r) => s + r[j], 0));
  let diag = 0;
  for (let k = 0; k < K; k++) diag += m[k][k];
  const oa = diag / n;
  const pe = rowT.reduce((s, r, k) => s + r * colT[k], 0) / (n * n);
  return {
    m,
    n,
    rowT,
    colT,
    oa,
    kappa: (oa - pe) / (1 - pe),
    users: m.map((r, k) => (rowT[k] ? r[k] / rowT[k] : null)),
    producers: m.map((r, k) => (colT[k] ? r[k] / colT[k] : null)),
    ci: 1.96 * Math.sqrt((oa * (1 - oa)) / n),
  };
}

// Contrast stretch limits: the clip% and (100 − clip)% percentiles.
export function stretchLimits(arr, clip = 2, clipHi = clip) {
  if (clip <= 0 && clipHi <= 0) {
    let lo = Infinity;
    let hi = -Infinity;
    for (const x of arr) {
      if (x < lo) lo = x;
      if (x > hi) hi = x;
    }
    return [lo, hi];
  }
  const s = Float32Array.from(arr).sort();
  const at = (p) => s[Math.max(0, Math.min(s.length - 1, Math.round((p / 100) * (s.length - 1))))];
  return [at(clip), at(100 - clipHi)];
}

// Colour function for an RGB composite of scene bands with linear stretches.
export function compositeColor(bands, rgb, lims, gamma = 1) {
  return (i) =>
    rgb.map((b, k) => {
      const [lo, hi] = lims[k];
      const t = Math.max(0, Math.min(1, (bands[b][i] - lo) / (hi - lo || 1)));
      return Math.round(255 * t ** gamma);
    });
}

let trueLims = null;
// True-colour display (bands 4-3-2) with one fixed stretch for the whole course.
export function trueColourOf(red, green, blue) {
  if (!trueLims) {
    const { bands } = getScene();
    trueLims = [2, 1, 0].map((b) => stretchLimits(bands[b], 0.5, 6));
  }
  return [red, green, blue].map((x, k) => {
    const [lo, hi] = trueLims[k];
    return Math.round(255 * Math.max(0, Math.min(1, (x - lo) / (hi - lo))) ** 0.8);
  });
}
export function trueColour(i) {
  const { bands } = getScene();
  return trueColourOf(bands[2][i], bands[1][i], bands[0][i]);
}
