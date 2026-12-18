// The Sarwan Valley: a fictional Himalayan foothill valley used throughout the
// course, so lessons build on the same place. Everything is generated from a
// fixed seed, so it is identical on every visit.
//
// Extent: 12 km x 12 km, 120 x 120 cells of 100 m. The top-left corner sits at
// easting 360 000 m, northing 3 858 000 m in UTM zone 43N (EPSG:32643), which
// is roughly 73.5° E, 34.8° N. The river flows from north to south.

import { makeNoise2D, fbm } from './kit/noise';
import { mulberry32, gaussian } from './kit/rng';
import { makeGrid } from './kit/raster';
import { slopeAspectGrids, hillshadeGrid } from './kit/terrain';

export const N = 120;
export const CELL = 100;
export const X0 = 360000;
export const Y0 = 3858000;
export const EPSG = 32643;

export const toEN = ([c, r]) => [X0 + c * CELL, Y0 - r * CELL];
export const toCell = ([e, n]) => [(e - X0) / CELL, (Y0 - n) / CELL];

// River centreline in normalised units (u east, v south), v from 0 to 1.
export const riverU = (v) => 0.48 + 0.1 * Math.sin(v * 3.2 + 0.6) + 0.035 * Math.sin(v * 9 + 1);
const TRIB_START = [1.02, 0.3];
const TRIB_JOIN_V = 0.56;
const floorZ = (v) => 2150 - 950 * v; // valley floor drops from 2150 m to 1200 m
export const LAKE = { v0: 0.84, v1: 0.93, halfWidth: 0.055 };

// Outline of the reservoir as a polygon in cell units (column, row).
export function lakeRing() {
  const left = [];
  const right = [];
  for (let k = 0; k <= 12; k++) {
    const v = LAKE.v0 + ((LAKE.v1 - LAKE.v0) * k) / 12;
    left.push([(riverU(v) - LAKE.halfWidth) * N, v * N]);
    right.push([(riverU(v) + LAKE.halfWidth) * N, v * N]);
  }
  return [...left, ...right.reverse()];
}

function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return { d: Math.hypot(px - (ax + t * dx), py - (ay + t * dy)), t };
}

export const LANDCOVER = [
  { code: 0, name: 'Water', color: '#2b6cb0' },
  { code: 1, name: 'Settlement', color: '#c0392b' },
  { code: 2, name: 'Cropland', color: '#e9c46a' },
  { code: 3, name: 'Forest', color: '#2d6a4f' },
  { code: 4, name: 'Grassland', color: '#95c47a' },
  { code: 5, name: 'Bare rock', color: '#9c8f80' },
  { code: 6, name: 'Snow and ice', color: '#eef4f7' },
];

// Typical surface reflectance (0..1) per land cover in six Landsat-like bands.
export const BANDS = [
  { id: 'blue', name: 'Blue', range: '0.45–0.51 µm', centre: 0.48 },
  { id: 'green', name: 'Green', range: '0.53–0.59 µm', centre: 0.56 },
  { id: 'red', name: 'Red', range: '0.64–0.67 µm', centre: 0.655 },
  { id: 'nir', name: 'Near infrared', range: '0.85–0.88 µm', centre: 0.865 },
  { id: 'swir1', name: 'Shortwave IR 1', range: '1.57–1.65 µm', centre: 1.61 },
  { id: 'swir2', name: 'Shortwave IR 2', range: '2.11–2.29 µm', centre: 2.2 },
];
export const SIGNATURES = {
  0: [0.07, 0.06, 0.04, 0.02, 0.01, 0.005],
  1: [0.1, 0.11, 0.13, 0.19, 0.24, 0.21],
  2: [0.04, 0.08, 0.05, 0.42, 0.21, 0.1],
  3: [0.025, 0.045, 0.028, 0.3, 0.14, 0.06],
  4: [0.05, 0.085, 0.08, 0.28, 0.26, 0.15],
  5: [0.11, 0.14, 0.18, 0.24, 0.33, 0.28],
  6: [0.88, 0.87, 0.85, 0.72, 0.12, 0.08],
};

let cache = null;

export function getValley() {
  if (cache) return cache;
  const noise = makeNoise2D(7);
  const noise2 = makeNoise2D(19);
  const dem = makeGrid(N, N, 0, { cellSize: CELL, x0: X0, y0: Y0 });
  const riverDist = new Float32Array(N * N);
  const joinU = riverU(TRIB_JOIN_V);
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const u = (c + 0.5) / N;
      const v = (r + 0.5) / N;
      const d = Math.abs(u - riverU(v));
      const trib = distToSeg(u, v, TRIB_START[0], TRIB_START[1], joinU, TRIB_JOIN_V);
      // Flat-bottomed valleys: no rise within `fl` of the channel.
      const wall = (x, s, fl) => 1750 * (1 - Math.exp(-((Math.max(0, x - fl) / s) ** 2)));
      const zMain = floorZ(v) + wall(d, 0.19, 0.035);
      const tribFloor = floorZ(TRIB_JOIN_V) + 520 * (1 - trib.t) + 40;
      const zTrib = tribFloor + wall(trib.d, 0.1, 0.012) * 0.85;
      let z = Math.min(zMain, zTrib);
      // Massifs to the north-west and north-east.
      z += 750 * Math.exp(-(((u - 0.14) ** 2 + (v - 0.18) ** 2) / 0.02));
      z += 520 * Math.exp(-(((u - 0.86) ** 2 + (v - 0.08) ** 2) / 0.015));
      const rough = 12 + 300 * (1 - Math.exp(-((Math.max(0, Math.min(d - 0.035, trib.d)) / 0.1) ** 2)));
      z += rough * fbm(noise, u * 6, v * 6, 5);
      if (v > LAKE.v0 && v < LAKE.v1 && d < LAKE.halfWidth) z = Math.min(z, floorZ(LAKE.v1) + 2);
      dem.data[r * N + c] = z;
      riverDist[r * N + c] = Math.min(d, v < TRIB_JOIN_V + 0.01 ? trib.d : 1);
    }

  const { slope, aspect } = slopeAspectGrids(dem);
  const hill = hillshadeGrid(dem, 315, 45);
  const town = { c: riverU(0.45) * N + 4, r: 0.45 * N };
  const landcover = makeGrid(N, N, 0, dem);
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const i = r * N + c;
      const u = (c + 0.5) / N;
      const v = (r + 0.5) / N;
      const z = dem.data[i];
      const s = slope.data[i];
      const a = aspect.data[i];
      const nz = fbm(noise2, u * 9, v * 9, 3);
      const northFacing = a >= 0 && (a > 270 || a < 90);
      let lc;
      const inLake = v > LAKE.v0 && v < LAKE.v1 && Math.abs(u - riverU(v)) < LAKE.halfWidth;
      if (riverDist[i] < 0.011 || inLake) lc = 0;
      else if (((c - town.c) / 6.5) ** 2 + ((r - town.r) / 4.5) ** 2 < 1 + nz * 0.6) lc = 1;
      else if (z > 3720 + nz * 160) lc = 6;
      else if (s > 40 || z > 3480 + nz * 120) lc = 5;
      else if (s < 12 && z < floorZ(v) + 300) lc = nz > 0.22 ? 4 : 2;
      else if (z > 1750 && z < 3250 && (northFacing ? nz > -0.4 : nz > -0.02)) lc = 3;
      else lc = 4;
      landcover.data[i] = lc;
    }

  // Multispectral image: signature x topographic illumination + sensor noise.
  const rand = mulberry32(42);
  const bands = BANDS.map(() => makeGrid(N, N, 0, dem));
  for (let i = 0; i < N * N; i++) {
    const sig = SIGNATURES[landcover.data[i]];
    const illum = 0.55 + 0.6 * hill.data[i];
    for (let b = 0; b < 6; b++) {
      const v = sig[b] * illum * (1 + 0.06 * gaussian(rand)) + 0.004 * gaussian(rand);
      bands[b].data[i] = Math.max(0, Math.min(1, v));
    }
  }

  // Vector layers, in cell coordinates (column, row; 0..120).
  const river = [];
  for (let v = 0; v <= 1.0001; v += 0.02) river.push([riverU(v) * N, v * N]);
  const tributary = [];
  for (let t = 0; t <= 1.0001; t += 0.1) {
    tributary.push([
      (TRIB_START[0] + (joinU - TRIB_START[0]) * t) * N,
      (TRIB_START[1] + (TRIB_JOIN_V - TRIB_START[1]) * t) * N,
    ]);
  }
  const roadMain = [];
  for (let v = 0.02; v <= 1.0001; v += 0.04) roadMain.push([(riverU(v) + 0.035) * N, v * N]);
  const roadSpur = tributary.map(([x, y], k) => [x - 1.5, y - 2.2 + k * 0.1]).reverse();

  const villages = [
    { id: 1, name: 'Sarwan', type: 'Town', pop: 18400, c: town.c, r: town.r },
    { id: 2, name: 'Dhoke', type: 'Village', pop: 3100, c: riverU(0.2) * N + 3.5, r: 0.2 * N },
    { id: 3, name: 'Banda', type: 'Village', pop: 2250, c: riverU(0.7) * N - 4, r: 0.7 * N },
    { id: 4, name: 'Nila Bagh', type: 'Village', pop: 1450, c: riverU(0.8) * N + 4, r: 0.8 * N },
    { id: 5, name: 'Kund', type: 'Hamlet', pop: 980, c: 0.83 * N, r: 0.41 * N },
    { id: 6, name: 'Gali Bala', type: 'Hamlet', pop: 620, c: riverU(0.07) * N - 3, r: 0.07 * N },
    { id: 7, name: 'Pir Dhok', type: 'Hamlet', pop: 410, c: riverU(0.32) * N - 7, r: 0.33 * N },
  ];
  const facilities = [
    { id: 1, name: 'District hospital', kind: 'hospital', c: town.c + 1.5, r: town.r - 1 },
    { id: 2, name: 'Dhoke health post', kind: 'health', c: villages[1].c + 1, r: villages[1].r + 1 },
    { id: 3, name: 'Banda health post', kind: 'health', c: villages[2].c - 1, r: villages[2].r + 1 },
    { id: 4, name: 'Sarwan high school', kind: 'school', c: town.c - 2, r: town.r + 2 },
    { id: 5, name: 'Nila Bagh primary school', kind: 'school', c: villages[3].c + 1.5, r: villages[3].r - 1 },
    { id: 6, name: 'Kund primary school', kind: 'school', c: villages[4].c - 1, r: villages[4].r + 1 },
  ];

  // Rain gauges: annual rainfall rises with elevation (orographic effect).
  const rand2 = mulberry32(5);
  const gauges = [];
  for (let k = 0; k < 28; k++) {
    const c = 6 + rand2() * (N - 12);
    const r = 6 + rand2() * (N - 12);
    const z = dem.data[Math.floor(r) * N + Math.floor(c)];
    const mm = 650 + 0.32 * (z - 1200) + 60 * (1 - r / N) + 45 * gaussian(rand2);
    gauges.push({ id: k + 1, c, r, z: Math.round(z), rain: Math.round(mm) });
  }

  cache = { dem, slope, aspect, hill, landcover, bands, river, tributary, roadMain, roadSpur, villages, facilities, gauges, town };
  return cache;
}

// Land parcels around Sarwan town: a small cadastral layer used in the vector
// lessons. Coordinates are in metres in a local frame (0..600 x 0..400).
export const PARCELS = [
  { id: 'P-101', owner: 'Private', use: 'Residential', ring: [[0, 0], [150, 0], [150, 120], [0, 110]] },
  { id: 'P-102', owner: 'Private', use: 'Residential', ring: [[150, 0], [290, 0], [290, 125], [150, 120]] },
  { id: 'P-103', owner: 'Government', use: 'School', ring: [[290, 0], [450, 0], [460, 130], [290, 125]] },
  { id: 'P-104', owner: 'Private', use: 'Commercial', ring: [[450, 0], [600, 0], [600, 135], [460, 130]] },
  { id: 'P-105', owner: 'Private', use: 'Agricultural', ring: [[0, 110], [150, 120], [150, 260], [0, 250]] },
  { id: 'P-106', owner: 'Waqf', use: 'Mosque', ring: [[150, 120], [290, 125], [285, 265], [150, 260]] },
  { id: 'P-107', owner: 'Private', use: 'Agricultural', ring: [[290, 125], [460, 130], [455, 270], [285, 265]] },
  { id: 'P-108', owner: 'Government', use: 'Health', ring: [[460, 130], [600, 135], [600, 275], [455, 270]] },
  { id: 'P-109', owner: 'Private', use: 'Agricultural', ring: [[0, 250], [150, 260], [150, 400], [0, 400]] },
  { id: 'P-110', owner: 'Private', use: 'Residential', ring: [[150, 260], [285, 265], [290, 400], [150, 400]] },
  { id: 'P-111', owner: 'Government', use: 'Park', ring: [[285, 265], [455, 270], [450, 400], [290, 400]] },
  { id: 'P-112', owner: 'Private', use: 'Agricultural', ring: [[455, 270], [600, 275], [600, 400], [450, 400]] },
];
