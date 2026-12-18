// Point samples of continuous fields over the valley, with the "true" surface
// they were drawn from, so lessons can measure interpolation error exactly.
import { getValley, N } from './studyArea';
import { makeNoise2D, fbm } from './kit/noise';
import { mulberry32 } from './kit/rng';

let rainCache = null;
// Annual rainfall (mm). The gauges in the study area record the trend below
// plus local noise; the trend alone is treated as the true surface.
export function getRainfall() {
  if (rainCache) return rainCache;
  const v = getValley();
  const truth = new Float32Array(N * N);
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) truth[r * N + c] = 650 + 0.32 * (v.dem.data[r * N + c] - 1200) + 60 * (1 - (r + 0.5) / N);
  const points = v.gauges.map((g) => ({ id: g.id, x: g.c, y: g.r, v: g.rain, z: g.z }));
  rainCache = { points, truth };
  return rainCache;
}

let soilCache = null;
// Topsoil moisture (% by volume): a smooth random field with patches roughly
// 2 km across, plus small-scale variation and measurement error (the nugget).
export function getSoilSurvey(n = 150) {
  if (soilCache && soilCache.points.length === n) return soilCache;
  const noise = makeNoise2D(41);
  const fine = makeNoise2D(42);
  const truth = new Float32Array(N * N);
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) truth[r * N + c] = 26 + 22 * fbm(noise, c / 26, r / 26, 2, 2, 0.35) + 2.2 * fine(c / 2.5, r / 2.5);
  const rand = mulberry32(43);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());
  const points = [];
  for (let k = 0; k < n; k++) {
    const x = 1 + rand() * (N - 2);
    const y = 1 + rand() * (N - 2);
    const t = truth[Math.floor(y) * N + Math.floor(x)];
    points.push({ id: k + 1, x, y, v: Math.round((t + 1.8 * gauss()) * 10) / 10 });
  }
  soilCache = { points, truth };
  return soilCache;
}
