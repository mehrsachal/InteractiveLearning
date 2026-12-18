// Terrain algorithms on a DEM grid (see raster.js for the grid shape).
import { makeGrid, MinHeap } from './raster';

const clampIdx = (g, c, r) => {
  const cc = Math.max(0, Math.min(g.w - 1, c));
  const rr = Math.max(0, Math.min(g.h - 1, r));
  return g.data[rr * g.w + cc];
};

// The 3x3 window around a cell, labelled as in most GIS textbooks:
//   a b c      (north row)
//   d e f
//   g h i      (south row)
// Edge cells reuse their nearest neighbour.
export function window3(g, c, r) {
  return {
    a: clampIdx(g, c - 1, r - 1), b: clampIdx(g, c, r - 1), c: clampIdx(g, c + 1, r - 1),
    d: clampIdx(g, c - 1, r), e: clampIdx(g, c, r), f: clampIdx(g, c + 1, r),
    g: clampIdx(g, c - 1, r + 1), h: clampIdx(g, c, r + 1), i: clampIdx(g, c + 1, r + 1),
  };
}

// Horn (1981) gradients. Returns rise per metre towards east and towards north.
export function hornGradient(w, cellSize) {
  const dzdx = ((w.c + 2 * w.f + w.i) - (w.a + 2 * w.d + w.g)) / (8 * cellSize);
  const dzdy = ((w.a + 2 * w.b + w.c) - (w.g + 2 * w.h + w.i)) / (8 * cellSize);
  return { dzdx, dzdy };
}

export function slopeDeg(dzdx, dzdy) {
  return (Math.atan(Math.hypot(dzdx, dzdy)) * 180) / Math.PI;
}

// Compass aspect: the direction the slope faces (downhill), 0 = north, 90 = east.
// Flat cells return -1, the usual GIS convention.
export function aspectDeg(dzdx, dzdy) {
  if (dzdx === 0 && dzdy === 0) return -1;
  const a = (Math.atan2(-dzdx, -dzdy) * 180) / Math.PI;
  return (a + 360) % 360;
}

export function slopeAspectGrids(dem) {
  const slope = makeGrid(dem.w, dem.h, 0, dem);
  const aspect = makeGrid(dem.w, dem.h, 0, dem);
  for (let r = 0; r < dem.h; r++)
    for (let c = 0; c < dem.w; c++) {
      const { dzdx, dzdy } = hornGradient(window3(dem, c, r), dem.cellSize);
      slope.data[r * dem.w + c] = slopeDeg(dzdx, dzdy);
      aspect.data[r * dem.w + c] = aspectDeg(dzdx, dzdy);
    }
  return { slope, aspect };
}

// Hillshade, 0..1. Lambertian: cosine of the angle between the surface normal
// and the direction to the light. azimuth is clockwise from north.
export function hillshadeValue(dzdx, dzdy, azimuthDeg = 315, altitudeDeg = 45, zFactor = 1) {
  const A = (azimuthDeg * Math.PI) / 180;
  const h = (altitudeDeg * Math.PI) / 180;
  const nx = -dzdx * zFactor;
  const ny = -dzdy * zFactor;
  const nz = 1;
  const len = Math.hypot(nx, ny, nz);
  const lx = Math.sin(A) * Math.cos(h);
  const ly = Math.cos(A) * Math.cos(h);
  const lz = Math.sin(h);
  return Math.max(0, (nx * lx + ny * ly + nz * lz) / len);
}

export function hillshadeGrid(dem, azimuth = 315, altitude = 45, zFactor = 1) {
  const out = makeGrid(dem.w, dem.h, 0, dem);
  for (let r = 0; r < dem.h; r++)
    for (let c = 0; c < dem.w; c++) {
      const { dzdx, dzdy } = hornGradient(window3(dem, c, r), dem.cellSize);
      out.data[r * dem.w + c] = hillshadeValue(dzdx, dzdy, azimuth, altitude, zFactor);
    }
  return out;
}

// D8 neighbours in ESRI code order: E, SE, S, SW, W, NW, N, NE.
export const D8 = [
  { code: 1, dc: 1, dr: 0, name: 'E' },
  { code: 2, dc: 1, dr: 1, name: 'SE' },
  { code: 4, dc: 0, dr: 1, name: 'S' },
  { code: 8, dc: -1, dr: 1, name: 'SW' },
  { code: 16, dc: -1, dr: 0, name: 'W' },
  { code: 32, dc: -1, dr: -1, name: 'NW' },
  { code: 64, dc: 0, dr: -1, name: 'N' },
  { code: 128, dc: 1, dr: -1, name: 'NE' },
];

// Priority-flood depression filling (Barnes et al. 2014) with a tiny epsilon
// so filled flats still drain.
export function fillDepressions(dem, epsilon = 1e-3) {
  const { w, h } = dem;
  const out = makeGrid(w, h, 0, dem);
  out.data.set(dem.data);
  const closed = new Uint8Array(w * h);
  const heap = new MinHeap();
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++)
      if (r === 0 || c === 0 || r === h - 1 || c === w - 1) {
        const i = r * w + c;
        heap.push(out.data[i], i);
        closed[i] = 1;
      }
  while (heap.size) {
    const [z, i] = heap.pop();
    const c = i % w;
    const r = (i - c) / w;
    for (const n of D8) {
      const cc = c + n.dc;
      const rr = r + n.dr;
      if (cc < 0 || rr < 0 || cc >= w || rr >= h) continue;
      const j = rr * w + cc;
      if (closed[j]) continue;
      closed[j] = 1;
      if (out.data[j] <= z) out.data[j] = z + epsilon;
      heap.push(out.data[j], j);
    }
  }
  return out;
}

// D8 flow direction: each cell drains to the neighbour with the steepest drop
// (drop divided by distance; diagonals are sqrt(2) cells away). 0 = no outlet.
export function flowDirection(dem) {
  const { w, h } = dem;
  const dir = new Uint8Array(w * h);
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      const z = dem.data[r * w + c];
      let best = 0;
      let bestCode = 0;
      for (const n of D8) {
        const cc = c + n.dc;
        const rr = r + n.dr;
        if (cc < 0 || rr < 0 || cc >= w || rr >= h) {
          continue;
        }
        const dist = n.dc !== 0 && n.dr !== 0 ? Math.SQRT2 : 1;
        const drop = (z - dem.data[rr * w + cc]) / dist;
        if (drop > best) {
          best = drop;
          bestCode = n.code;
        }
      }
      // Edge cells with no lower neighbour drain out of the map.
      if (!bestCode && (r === 0 || c === 0 || r === h - 1 || c === w - 1)) bestCode = 255;
      dir[r * w + c] = bestCode;
    }
  return dir;
}

export function downstreamIndex(dir, w, h, i) {
  const code = dir[i];
  const n = D8.find((d) => d.code === code);
  if (!n) return -1;
  const c = (i % w) + n.dc;
  const r = Math.floor(i / w) + n.dr;
  if (c < 0 || r < 0 || c >= w || r >= h) return -1;
  return r * w + c;
}

// Flow accumulation: number of upstream cells draining through each cell
// (not counting itself), computed in order of decreasing elevation.
export function flowAccumulation(dem, dir) {
  const { w, h } = dem;
  const acc = new Float32Array(w * h);
  const order = Array.from({ length: w * h }, (_, i) => i).sort((a, b) => dem.data[b] - dem.data[a]);
  for (const i of order) {
    const j = downstreamIndex(dir, w, h, i);
    if (j >= 0) acc[j] += acc[i] + 1;
  }
  return acc;
}

// All cells that drain through `pour` (index), found by walking upstream.
export function watershed(dir, w, h, pour) {
  const inWs = new Uint8Array(w * h);
  inWs[pour] = 1;
  const stack = [pour];
  while (stack.length) {
    const i = stack.pop();
    const c = i % w;
    const r = (i - c) / w;
    for (const n of D8) {
      const cc = c - n.dc;
      const rr = r - n.dr;
      if (cc < 0 || rr < 0 || cc >= w || rr >= h) continue;
      const j = rr * w + cc;
      if (!inWs[j] && dir[j] === n.code) {
        inWs[j] = 1;
        stack.push(j);
      }
    }
  }
  return inWs;
}

// Visibility of every cell from an observer at (oc, or), `obsHeight` metres
// above the ground, for a target `targetHeight` above the ground. Optionally
// corrects for Earth curvature and refraction (k = 0.13).
export function viewshed(dem, oc, or, obsHeight = 2, targetHeight = 0, curvature = false) {
  const { w, h, cellSize } = dem;
  const vis = new Uint8Array(w * h);
  const R = 6371000;
  const k = 0.13;
  const z0 = dem.data[or * w + oc] + obsHeight;
  const drop = (d) => (curvature ? (d * d * (1 - k)) / (2 * R) : 0);
  const sample = (x, y) => {
    // bilinear sample in cell coordinates
    const c0 = Math.max(0, Math.min(w - 1, Math.floor(x)));
    const r0 = Math.max(0, Math.min(h - 1, Math.floor(y)));
    const c1 = Math.min(w - 1, c0 + 1);
    const r1 = Math.min(h - 1, r0 + 1);
    const fx = x - c0;
    const fy = y - r0;
    const top = dem.data[r0 * w + c0] * (1 - fx) + dem.data[r0 * w + c1] * fx;
    const bot = dem.data[r1 * w + c0] * (1 - fx) + dem.data[r1 * w + c1] * fx;
    return top * (1 - fy) + bot * fy;
  };
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      if (c === oc && r === or) {
        vis[r * w + c] = 1;
        continue;
      }
      const dc = c - oc;
      const dr = r - or;
      const steps = Math.ceil(Math.max(Math.abs(dc), Math.abs(dr)));
      const distT = Math.hypot(dc, dr) * cellSize;
      const zt = dem.data[r * w + c] + targetHeight - drop(distT);
      const angT = (zt - z0) / distT;
      let visible = true;
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const d = distT * t;
        const z = sample(oc + dc * t, or + dr * t) - drop(d);
        if ((z - z0) / d > angT) {
          visible = false;
          break;
        }
      }
      vis[r * w + c] = visible ? 1 : 0;
    }
  return vis;
}

// Elevation profile along a straight line between two cell positions.
export function profile(dem, c0, r0, c1, r1, n = 120) {
  const pts = [];
  const len = Math.hypot(c1 - c0, r1 - r0) * dem.cellSize;
  for (let s = 0; s <= n; s++) {
    const t = s / n;
    const x = c0 + (c1 - c0) * t;
    const y = r0 + (r1 - r0) * t;
    const cc = Math.max(0, Math.min(dem.w - 1, Math.round(x)));
    const rr = Math.max(0, Math.min(dem.h - 1, Math.round(y)));
    pts.push({ d: len * t, z: dem.data[rr * dem.w + cc], x, y });
  }
  return pts;
}
