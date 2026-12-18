// Extra vector layers for the Sarwan Valley, used by the vector analysis
// lessons: water points (wells, hand pumps and springs) with attributes, and
// household clusters that carry the valley's population. All coordinates are
// in cell units (column, row; 0..120), like the layers in studyArea.js.
import { getValley, N, CELL } from './studyArea';
import { mulberry32, gaussian } from './kit/rng';

let cache = null;

const WELLS_PER_VILLAGE = { 1: 14, 2: 8, 3: 7, 4: 6, 5: 5, 6: 4, 7: 3 };
const CLUSTERS_PER_VILLAGE = { 1: 18, 2: 9, 3: 8, 4: 7, 5: 5, 6: 4, 7: 3 };

function landAt(v, c, r) {
  const ci = Math.max(0, Math.min(N - 1, Math.floor(c)));
  const ri = Math.max(0, Math.min(N - 1, Math.floor(r)));
  return v.landcover.data[ri * N + ci];
}

function scatter(v, rand, p, spread) {
  for (let k = 0; k < 40; k++) {
    const c = p.c + gaussian(rand) * spread;
    const r = p.r + gaussian(rand) * spread;
    if (c < 1 || r < 1 || c > N - 1 || r > N - 1) continue;
    if (landAt(v, c, r) !== 0) return [c, r];
  }
  return [p.c, p.r];
}

export function getValleyLayers() {
  if (cache) return cache;
  const v = getValley();
  const rand = mulberry32(61);

  const waterPoints = [];
  for (const p of v.villages) {
    const spread = 1.3 + Math.sqrt(p.pop) / 70;
    for (let k = 0; k < WELLS_PER_VILLAGE[p.id]; k++) {
      const [c, r] = scatter(v, rand, p, spread);
      const u = rand();
      const type = u < 0.62 ? 'Hand pump' : 'Tube well';
      const depth = type === 'Hand pump' ? Math.round(12 + rand() * 30) : Math.round(45 + rand() * 75);
      const land = landAt(v, c, r);
      const farm = land === 2 || land === 1 ? 1 : 0.35;
      const nitrate = Math.max(2, Math.round(6 + farm * 95 * Math.exp(-depth / 22) + 9 * gaussian(rand)));
      const built = Math.round(1988 + rand() * 35);
      const broken = rand() < 0.12 + (2024 - built) / 140;
      waterPoints.push({ c, r, type, depth, nitrate, built, status: broken ? 'Broken' : 'Working', village: p.name });
    }
  }
  // Springs high on the valley sides, away from the villages.
  const springSites = [
    [52, 35], [83, 19], [52, 77], [107, 53], [74, 103], [59, 4],
  ];
  for (const [c0, r0] of springSites) {
    const c = c0 + gaussian(rand) * 1.5;
    const r = r0 + gaussian(rand) * 1.5;
    let near = v.villages[0];
    for (const p of v.villages) if (Math.hypot(p.c - c, p.r - r) < Math.hypot(near.c - c, near.r - r)) near = p;
    waterPoints.push({
      c, r, type: 'Spring', depth: 0,
      nitrate: Math.max(1, Math.round(3 + 2 * gaussian(rand))),
      built: null,
      status: rand() < 0.2 ? 'Broken' : 'Working',
      village: near.name,
    });
  }
  waterPoints.forEach((w, i) => {
    w.id = `W-${String(i + 1).padStart(2, '0')}`;
    w.elev = Math.round(v.dem.data[Math.floor(w.r) * N + Math.floor(w.c)]);
  });

  const households = [];
  for (const p of v.villages) {
    const n = CLUSTERS_PER_VILLAGE[p.id];
    const spread = 1 + Math.sqrt(p.pop) / 55;
    const weights = Array.from({ length: n }, () => 0.4 + rand());
    const total = weights.reduce((a, b) => a + b, 0);
    let left = p.pop;
    for (let k = 0; k < n; k++) {
      const [c, r] = k === 0 ? [p.c, p.r] : scatter(v, rand, p, spread);
      const pop = k === n - 1 ? left : Math.round((p.pop * weights[k]) / total);
      left -= pop;
      households.push({ id: households.length + 1, c, r, pop, village: p.name });
    }
  }

  cache = { waterPoints, households };
  return cache;
}

// Metres between two points given in cell units.
export const metres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * CELL;
