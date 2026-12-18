import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Callout, CategoryLegend, RampLegend } from '../../course/kit/ui';
import RasterCanvas from '../../course/kit/RasterCanvas';
import { getValley, N, CELL, LANDCOVER } from '../../course/studyArea';
import { makeGrid } from '../../course/kit/raster';
import { hillshadeGrid } from '../../course/kit/terrain';
import { rampRgb, hexToRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const WN = 32; // input window, in 100 m cells
const C0 = 46;
const R0 = 38;
const EXTENT = WN * CELL;
const SIZES = [25, 50, 80, 100, 160, 200, 320];
const METHODS = [
  { value: 'nearest', label: 'Nearest' },
  { value: 'bilinear', label: 'Bilinear' },
  { value: 'cubic', label: 'Cubic' },
  { value: 'mode', label: 'Majority' },
  { value: 'average', label: 'Average' },
];
const LC_RGB = LANDCOVER.map((c) => hexToRgb(c.color));
const clampI = (v) => Math.max(0, Math.min(N - 1, v));

function keys(t) {
  const a = -0.5;
  const x = Math.abs(t);
  if (x <= 1) return (a + 2) * x ** 3 - (a + 3) * x ** 2 + 1;
  if (x < 2) return a * x ** 3 - 5 * a * x ** 2 + 8 * a * x - 4 * a;
  return 0;
}

// Where an output cell's centre (or a point offset from it) lands on the input grid, in full-grid cell units.
function toInput(i, j, out, rot, du = 0.5, dv = 0.5) {
  const ox = (j + du) * out - EXTENT / 2;
  const oy = (i + dv) * out - EXTENT / 2;
  const x = ox * Math.cos(rot) - oy * Math.sin(rot);
  const y = ox * Math.sin(rot) + oy * Math.cos(rot);
  return [C0 + (EXTENT / 2 + x) / CELL, R0 + (EXTENT / 2 + y) / CELL];
}

function sample(grid, i, j, out, rot, method) {
  const [gu, gv] = toInput(i, j, out, rot);
  const val = (c, r) => grid[clampI(r) * N + clampI(c)];
  if (method === 'nearest') {
    const c = Math.floor(gu);
    const r = Math.floor(gv);
    return { v: val(c, r), cells: [[c, r, 1]], pt: [gu, gv] };
  }
  if (method === 'bilinear' || method === 'cubic') {
    const x = gu - 0.5;
    const y = gv - 0.5;
    const c0 = Math.floor(x);
    const r0 = Math.floor(y);
    const fx = x - c0;
    const fy = y - r0;
    const cells = [];
    if (method === 'bilinear') {
      cells.push([c0, r0, (1 - fx) * (1 - fy)], [c0 + 1, r0, fx * (1 - fy)], [c0, r0 + 1, (1 - fx) * fy], [c0 + 1, r0 + 1, fx * fy]);
    } else {
      for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) cells.push([c0 + a, r0 + b, keys(a - fx) * keys(b - fy)]);
    }
    const v = cells.reduce((s, [c, r, w]) => s + w * val(c, r), 0);
    return { v, cells, pt: [gu, gv] };
  }
  // Majority and average: look at the old cells under the new cell.
  const k = Math.max(3, Math.min(10, Math.ceil((2 * out) / CELL)));
  const counts = new Map();
  for (let b = 0; b < k; b++)
    for (let a = 0; a < k; a++) {
      const [u, w] = toInput(i, j, out, rot, (a + 0.5) / k, (b + 0.5) / k);
      const key = `${Math.floor(u)},${Math.floor(w)}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  const cells = [...counts].map(([key, n]) => {
    const [c, r] = key.split(',').map(Number);
    return [c, r, n / (k * k)];
  });
  if (method === 'average') return { v: cells.reduce((s, [c, r, w]) => s + w * val(c, r), 0), cells, pt: [gu, gv] };
  const tally = new Map();
  cells.forEach(([c, r, w]) => tally.set(val(c, r), (tally.get(val(c, r)) || 0) + w));
  const v = [...tally].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0][0];
  return { v, cells, pt: [gu, gv] };
}

function resample(grid, out, rot, method, categorical, eps = 0.05) {
  const n = Math.round(EXTENT / out);
  const data = new Float32Array(n * n);
  const invented = new Uint8Array(n * n);
  let overshoot = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const s = sample(grid, i, j, out, rot, method);
      const idx = i * n + j;
      const used = s.cells.map(([c, r]) => grid[clampI(r) * N + clampI(c)]);
      if (categorical) {
        const code = Math.max(0, Math.min(LANDCOVER.length - 1, Math.round(s.v)));
        data[idx] = code;
        if (!used.includes(code)) invented[idx] = 1;
      } else {
        data[idx] = s.v;
        // Compare with the four cell centres around the point, the range a plain average would stay in.
        const x = s.pt[0] - 0.5;
        const y = s.pt[1] - 0.5;
        const near = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => grid[clampI(Math.floor(y) + b) * N + clampI(Math.floor(x) + a)]);
        if ((method === 'bilinear' || method === 'cubic') && (s.v > Math.max(...near) + eps || s.v < Math.min(...near) - eps)) overshoot++;
      }
    }
  return { n, data, invented, overshoot };
}

const share = (data, code) => {
  let k = 0;
  for (const v of data) if (v === code) k++;
  return k / data.length;
};

export default function Resampling() {
  const v = getValley();
  const [layer, setLayer] = useState('landcover');
  const [method, setMethod] = useState('nearest');
  const [out, setOut] = useState(200);
  const [rotDeg, setRotDeg] = useState(0);
  const [probe, setProbe] = useState(null);

  const categorical = layer === 'landcover';
  const nir = layer === 'nir';
  const grid = categorical ? v.landcover.data : nir ? v.bands[3].data : v.dem.data;
  const eps = nir ? 0.0005 : 0.05;
  const rot = (rotDeg * Math.PI) / 180;
  const res = useMemo(() => resample(grid, out, rot, method, categorical, eps), [grid, out, rot, method, categorical, eps]);
  const outHill = useMemo(() => {
    if (categorical || nir) return null;
    const g = makeGrid(res.n, res.n, 0, { cellSize: out });
    g.data.set(res.data);
    return hillshadeGrid(g);
  }, [res, out, categorical, nir]);

  const pr = probe && probe[0] < res.n && probe[1] < res.n ? probe : [Math.floor(res.n / 2), Math.floor(res.n / 2)];
  const ps = sample(grid, pr[0], pr[1], out, rot, method);

  const inWindow = [];
  for (let r = 0; r < WN; r++) for (let c = 0; c < WN; c++) inWindow.push(grid[(R0 + r) * N + C0 + c]);
  const inMin = Math.min(...inWindow);
  const inMax = Math.max(...inWindow);
  let outMin = Infinity;
  let outMax = -Infinity;
  for (const x of res.data) (outMin = Math.min(outMin, x)), (outMax = Math.max(outMax, x));
  const invented = res.invented.reduce((s, x) => s + x, 0);
  const negative = res.data.reduce((s, x) => s + (x < 0 ? 1 : 0), 0);
  const grey = (x) => {
    if (x < 0) return [220, 38, 38];
    const g = 255 * Math.min(1, x / 0.45);
    return [g, g, g];
  };

  const demRgb = (z, h) => {
    const e = rampRgb(Math.max(0, Math.min(1, (z - 1150) / 3100)), 'elevation');
    const s = 0.4 + 0.75 * h;
    return [Math.min(255, e[0] * s), Math.min(255, e[1] * s), Math.min(255, e[2] * s)];
  };
  const inColor = (i, c, r) => {
    const gi = (R0 + r) * N + C0 + c;
    return categorical ? LC_RGB[grid[gi]] : nir ? grey(grid[gi]) : demRgb(grid[gi], v.hill.data[gi]);
  };
  const outColor = (i) => (categorical ? LC_RGB[res.data[i]] : nir ? grey(res.data[i]) : demRgb(res.data[i], outHill.data[i]));

  // The probed output cell's outline, drawn on the input map.
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => toInput(pr[0], pr[1], out, rot, a, b)).map(([x, y]) => [x - C0, y - R0]);

  const showLabel = (x) => (categorical ? LANDCOVER[x]?.name ?? x : nir ? fmt(x, 3) : `${fmt(x, 1)} m`);
  const showIn = (x) => (categorical ? LANDCOVER[x].name : fmt(x, nir ? 3 : 1));
  const probeOut = res.data[pr[0] * res.n + pr[1]];

  return (
    <Lab
      asideWidth="lg:w-[22rem]"
      aside={
        <>
          <Panel title="Resample">
            <Segmented
              options={[
                { value: 'landcover', label: 'Land cover (categories)' },
                { value: 'dem', label: 'Elevation' },
                { value: 'nir', label: 'Near-infrared reflectance' },
              ]}
              value={layer}
              onChange={(l) => (setLayer(l), l !== 'landcover' && method === 'mode' && setMethod('bilinear'))}
              wrap
            />
            <Segmented options={METHODS.map((m) => ({ ...m, disabled: m.value === 'mode' && !categorical }))} value={method} onChange={setMethod} wrap />
            <div className="text-xs text-stone-600">New cell size (the input is 100 m)</div>
            <Segmented options={SIZES.map((s) => ({ value: s, label: `${s} m` }))} value={out} onChange={(s) => (setOut(s), setProbe(null))} wrap />
            <Slider label="Rotate the new grid (as in reprojection)" value={rotDeg} min={0} max={45} step={1} onChange={setRotDeg} unit="°" />
          </Panel>
          <Panel title="Result">
            {categorical ? (
              <StatGrid>
                <Stat label="Invented classes" value={`${invented} cells`} hint={`${fmt((100 * invented) / res.data.length, 1)}% of output`} tone={invented ? 'bad' : 'good'} />
                <Stat label="Water share" value={`${fmt(100 * share(res.data, 0), 1)}%`} hint={`input ${fmt(100 * share(inWindow, 0), 1)}%`} />
              </StatGrid>
            ) : (
              <StatGrid>
                <Stat label="Output range" value={nir ? `${fmt(outMin, 3)} to ${fmt(outMax, 3)}` : `${fmt(outMin, 0)}–${fmt(outMax, 0)} m`} hint={nir ? `input ${fmt(inMin, 3)} to ${fmt(inMax, 3)}` : `input ${fmt(inMin, 0)}–${fmt(inMax, 0)} m`} />
                <Stat label="Overshoots" value={method === 'bilinear' || method === 'cubic' ? res.overshoot : '—'} hint="outside the 4 nearest cells" tone={res.overshoot ? 'warn' : 'good'} />
                {nir && <Stat label="Below zero" value={negative} hint="impossible reflectance" tone={negative ? 'bad' : 'good'} />}
              </StatGrid>
            )}
            <div className="text-xs text-stone-500">
              {res.n} × {res.n} output cells
            </div>
          </Panel>
          <Panel title="Inspect one output cell">
            <p className="text-sm text-stone-700">
              Output cell ({pr[1]}, {pr[0]}) = <b>{showLabel(probeOut)}</b>
              {categorical && res.invented[pr[0] * res.n + pr[1]] ? <span className="text-rose-700"> (no input cell used has this class)</span> : null}
            </p>
            <div className="max-h-40 overflow-auto text-xs font-mono text-stone-600 space-y-0.5">
              {ps.cells
                .filter(([, , w]) => Math.abs(w) > 1e-4)
                .map(([c, r, w], k) => (
                  <div key={k}>
                    {showIn(grid[clampI(r) * N + clampI(c)])} × {fmt(w, 3)}
                  </div>
                ))}
            </div>
            <div className="text-xs text-stone-500">Click any output cell to inspect it.</div>
          </Panel>
        </>
      }
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <Figure caption="Input: 32 × 32 cells of 100 m. The outline is the output cell being inspected; boxes are the input cells it used.">
          <RasterCanvas w={WN} h={WN} color={inColor} deps={[layer]} grid>
            <polygon points={corners.map((p) => p.join(',')).join(' ')} fill="rgba(255,255,255,0.15)" stroke="#fff" strokeWidth={2.2} vectorEffect="non-scaling-stroke" />
            <polygon points={corners.map((p) => p.join(',')).join(' ')} fill="none" stroke="#7c3aed" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
            {ps.cells
              .filter(([, , w]) => Math.abs(w) > 1e-4)
              .map(([c, r], k) => (
                <rect key={k} x={c - C0 + 0.08} y={r - R0 + 0.08} width={0.84} height={0.84} fill="none" stroke="#f59e0b" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
              ))}
            <circle cx={ps.pt[0] - C0} cy={ps.pt[1] - R0} r={0.25} fill="#7c3aed" stroke="#fff" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          </RasterCanvas>
        </Figure>
        <Figure caption={`Output: ${res.n} × ${res.n} cells of ${out} m${rotDeg ? `, grid turned ${rotDeg}°` : ''}. Red outlines mark invented classes.`}>
          <RasterCanvas w={res.n} h={res.n} color={outColor} deps={[res, outHill]} grid={res.n <= 40} onCell={(c, r) => setProbe([r, c])}>
            {categorical &&
              Array.from(res.invented).map((x, i) => (x ? <rect key={i} x={(i % res.n) + 0.06} y={Math.floor(i / res.n) + 0.06} width={0.88} height={0.88} fill="none" stroke="#dc2626" strokeWidth={1.6} vectorEffect="non-scaling-stroke" /> : null))}
            <rect x={pr[1]} y={pr[0]} width={1} height={1} fill="none" stroke="#7c3aed" strokeWidth={2.2} vectorEffect="non-scaling-stroke" />
          </RasterCanvas>
        </Figure>
      </div>
      {nir && <RampLegend ramp="greys" min={0} max={0.45} label="Near-infrared reflectance (red: below zero)" />}
      {categorical && <CategoryLegend columns={2} items={LANDCOVER.map((c) => ({ color: c.color, label: `${c.code} ${c.name}` }))} />}
      {categorical && invented > 0 && (
        <Callout tone="bad" title={`${invented} cells have classes that are not there`}>
          {method === 'average' ? 'Average' : method === 'cubic' ? 'Cubic convolution' : 'Bilinear'} treats the class codes as numbers. A cell between Water (0) and Cropland (2) comes out as 1, Settlement, and edges between classes fill with wrong labels. Use nearest neighbour or majority for categories.
        </Callout>
      )}
      {nir && negative > 0 && (
        <Callout tone="bad" title={`${negative} cells now reflect less than nothing`}>
          Reflectance cannot be below zero, yet cubic convolution has undershot next to the dark river, where it meets bright cropland. Its sharper edges come at the cost of ringing at strong contrasts. These cells are shown in red.
        </Callout>
      )}
      {!categorical && method === 'nearest' && out < CELL && (
        <Callout tone="warn">Nearest neighbour copies each 100 m value into several smaller cells, so the surface keeps its 100 m steps. Smaller cells do not add detail that was never measured.</Callout>
      )}
    </Lab>
  );
}
