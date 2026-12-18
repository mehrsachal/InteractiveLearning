// Zonings of the valley grid for areal statistics (MAUP, Moran's I, hot spots).
// A zoning is { id: Int32Array(N*N) zone of each cell (-1 = none), count, centers: [[x,y]] }.
// Everything works on cells, so any zone shape (squares, hexagons, Voronoi regions)
// gets the same aggregation, adjacency and outline code.
import { N } from './studyArea';
import { mulberry32 } from './kit/rng';

function finish(id, minShare = 0) {
  // Optionally drop slivers (zones much smaller than the typical zone), e.g. clipped hexagons.
  if (minShare > 0) {
    const size = new Map();
    for (const k of id) size.set(k, (size.get(k) || 0) + 1);
    const sorted = [...size.values()].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    for (let i = 0; i < id.length; i++) if (size.get(id[i]) < minShare * median) id[i] = -1;
  }
  // Renumber zones 0..k-1 in order of first appearance and compute centroids.
  const map = new Map();
  const out = new Int32Array(N * N).fill(-1);
  const sx = [];
  const sy = [];
  const n = [];
  for (let i = 0; i < N * N; i++) {
    if (id[i] < 0) continue;
    let k = map.get(id[i]);
    if (k === undefined) {
      k = map.size;
      map.set(id[i], k);
      sx.push(0);
      sy.push(0);
      n.push(0);
    }
    out[i] = k;
    sx[k] += (i % N) + 0.5;
    sy[k] += Math.floor(i / N) + 0.5;
    n[k]++;
  }
  return { id: out, count: map.size, cells: n, centers: n.map((m, k) => [sx[k] / m, sy[k] / m]) };
}

// Square zones of `size` cells, with the grid shifted by (ox, oy) cells.
export function gridZones(size, ox = 0, oy = 0) {
  const id = new Int32Array(N * N);
  const cols = Math.ceil((N + size) / size) + 1;
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const gx = Math.floor((c - ox + size) / size);
      const gy = Math.floor((r - oy + size) / size);
      id[r * N + c] = gy * cols + gx;
    }
  return finish(id);
}

// Pointy-top hexagons with roughly the area of a `size` x `size` square.
export function hexZones(size, ox = 0, oy = 0) {
  // Clipped hexagons at the edge with less than half the usual area are dropped (zone -1).
  const s = Math.sqrt((2 * size * size) / (3 * Math.sqrt(3))); // side length
  const w = Math.sqrt(3) * s;
  const h = 1.5 * s;
  const id = new Int32Array(N * N);
  const centers = [];
  for (let row = -1; row * h < N + 2 * s; row++)
    for (let col = -1; col * w < N + w; col++) centers.push([col * w + (row % 2 ? w / 2 : 0) + ox, row * h + oy]);
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      let best = 0;
      let bd = Infinity;
      const x = c + 0.5;
      const y = r + 0.5;
      const row0 = Math.round((y - oy) / h);
      for (let dr = -1; dr <= 1; dr++) {
        const row = row0 + dr;
        if (row < -1) continue;
        const col0 = Math.round((x - ox - (row % 2 ? w / 2 : 0)) / w);
        for (let dc = -1; dc <= 1; dc++) {
          const col = col0 + dc;
          const cx = col * w + (Math.abs(row) % 2 ? w / 2 : 0) + ox;
          const cy = row * h + oy;
          const d = (cx - x) ** 2 + (cy - y) ** 2;
          if (d < bd) {
            bd = d;
            best = (row + 2) * 10000 + (col + 2);
          }
        }
      }
      id[r * N + c] = best;
    }
  return finish(id, 0.5);
}

// Irregular zones: Voronoi regions around k random seeds (like districts).
export function voronoiZones(k, seed = 1) {
  const rand = mulberry32(seed);
  const seeds = Array.from({ length: k }, () => [rand() * N, rand() * N]);
  const id = new Int32Array(N * N);
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      let best = 0;
      let bd = Infinity;
      for (let s = 0; s < k; s++) {
        const d = (seeds[s][0] - c - 0.5) ** 2 + (seeds[s][1] - r - 0.5) ** 2;
        if (d < bd) {
          bd = d;
          best = s;
        }
      }
      id[r * N + c] = best;
    }
  return finish(id);
}

// SVG path of the boundaries between zones (in cell units).
export function zoneOutline(z) {
  let d = '';
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const a = z.id[r * N + c];
      if (c + 1 < N && z.id[r * N + c + 1] !== a) d += `M${c + 1},${r}v1`;
      if (r + 1 < N && z.id[(r + 1) * N + c] !== a) d += `M${c},${r + 1}h1`;
    }
  return d;
}

// Neighbour lists. 'rook' = zones sharing an edge, 'queen' = edge or corner.
export function zoneNeighbours(z, rule = 'queen') {
  const sets = Array.from({ length: z.count }, () => new Set());
  const link = (a, b) => {
    if (a < 0 || b < 0 || a === b) return;
    sets[a].add(b);
    sets[b].add(a);
  };
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const a = z.id[r * N + c];
      if (c + 1 < N) link(a, z.id[r * N + c + 1]);
      if (r + 1 < N) link(a, z.id[(r + 1) * N + c]);
      if (rule === 'queen' && r + 1 < N) {
        if (c + 1 < N) link(a, z.id[(r + 1) * N + c + 1]);
        if (c > 0) link(a, z.id[(r + 1) * N + c - 1]);
      }
    }
  return sets.map((s) => [...s]);
}

// Neighbours whose centres lie within `dist` cells.
export function distanceNeighbours(centers, dist, includeSelf = false) {
  return centers.map((p, i) => {
    const out = [];
    centers.forEach((q, j) => {
      if ((i !== j || includeSelf) && Math.hypot(p[0] - q[0], p[1] - q[1]) <= dist) out.push(j);
    });
    return out;
  });
}

// Mean of a per-cell value in each zone.
export function zoneMean(z, values, mask) {
  const s = new Float64Array(z.count);
  const n = new Float64Array(z.count);
  for (let i = 0; i < N * N; i++) {
    const k = z.id[i];
    if (k < 0 || (mask && !mask[i])) continue;
    s[k] += values[i];
    n[k]++;
  }
  return Array.from(s, (v, k) => (n[k] ? v / n[k] : NaN));
}

// Sum of point attributes (or a count when key is null) in each zone.
export function zoneSum(z, points, key = null) {
  const s = new Float64Array(z.count);
  for (const p of points) {
    const c = Math.max(0, Math.min(N - 1, Math.floor(p.x ?? p.c)));
    const r = Math.max(0, Math.min(N - 1, Math.floor(p.y ?? p.r)));
    const k = z.id[r * N + c];
    if (k >= 0) s[k] += key ? p[key] : 1;
  }
  return Array.from(s);
}

// ---------- Statistics on zones ----------

export function moransI(x, nb) {
  const n = x.length;
  const mean = x.reduce((a, b) => a + b, 0) / n;
  const d = x.map((v) => v - mean);
  const m2 = d.reduce((a, b) => a + b * b, 0);
  let num = 0;
  let S0 = 0;
  nb.forEach((list, i) => {
    if (!list.length) return;
    const w = 1 / list.length; // row-standardised weights
    for (const j of list) {
      num += w * d[i] * d[j];
      S0 += w;
    }
  });
  return (n / S0) * (num / m2);
}

// Spatial lag (mean of neighbours) of standardised values, for the Moran scatterplot.
export function spatialLag(x, nb) {
  return nb.map((list) => (list.length ? list.reduce((s, j) => s + x[j], 0) / list.length : 0));
}

export function standardise(x) {
  const n = x.length;
  const mean = x.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(x.reduce((a, b) => a + (b - mean) ** 2, 0) / n) || 1;
  return x.map((v) => (v - mean) / sd);
}

export function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Permutation test: Moran's I of `perms` random shuffles of the values.
export function moransPermutations(x, nb, perms = 199, seed = 7) {
  const rand = mulberry32(seed);
  const out = [];
  for (let k = 0; k < perms; k++) out.push(moransI(shuffle(x, rand), nb));
  return out;
}

// Local Moran's I (Anselin 1995) with conditional permutation pseudo p-values.
export function localMoran(x, nb, perms = 199, seed = 11) {
  const z = standardise(x);
  const n = z.length;
  const rand = mulberry32(seed);
  return z.map((zi, i) => {
    const list = nb[i];
    if (!list.length) return { i, Ii: 0, z: zi, lag: 0, p: 1, quad: 'none' };
    const lag = list.reduce((s, j) => s + z[j], 0) / list.length;
    const Ii = zi * lag;
    let extreme = 0;
    for (let k = 0; k < perms; k++) {
      // draw |list| other values at random (without replacement)
      let s = 0;
      const used = new Set([i]);
      for (let m = 0; m < list.length; m++) {
        let j;
        do j = Math.floor(rand() * n);
        while (used.has(j));
        used.add(j);
        s += z[j];
      }
      const Ik = zi * (s / list.length);
      if (Ii >= 0 ? Ik >= Ii : Ik <= Ii) extreme++;
    }
    const p = (extreme + 1) / (perms + 1);
    const quad = zi >= 0 ? (lag >= 0 ? 'HH' : 'HL') : lag >= 0 ? 'LH' : 'LL';
    return { i, Ii, z: zi, lag, p, quad };
  });
}

// Getis-Ord Gi* z-scores with binary distance-band weights including the zone itself.
export function getisOrdGiStar(x, nbSelf) {
  const n = x.length;
  const mean = x.reduce((a, b) => a + b, 0) / n;
  const S = Math.sqrt(x.reduce((a, b) => a + b * b, 0) / n - mean * mean) || 1;
  return nbSelf.map((list) => {
    const W = list.length;
    const sum = list.reduce((s, j) => s + x[j], 0);
    const denom = S * Math.sqrt((n * W - W * W) / (n - 1));
    return denom ? (sum - mean * W) / denom : 0;
  });
}

// Two-sided p-value of a standard normal z.
export function pFromZ(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const dens = Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
  const tail = dens * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return Math.min(1, 2 * tail);
}

// Benjamini-Hochberg false discovery rate: which p-values stay significant at `alpha`.
export function fdrSignificant(ps, alpha = 0.05) {
  const order = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]);
  const m = ps.length;
  let cut = -1;
  order.forEach(([p], k) => {
    if (p <= ((k + 1) / m) * alpha) cut = k;
  });
  const keep = new Array(m).fill(false);
  for (let k = 0; k <= cut; k++) keep[order[k][1]] = true;
  return keep;
}
