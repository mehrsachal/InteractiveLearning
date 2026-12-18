import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Stat, StatGrid, Toggle, Callout, CategoryLegend, RampLegend } from '../../course/kit/ui';
import RasterCanvas from '../../course/kit/RasterCanvas';
import { pointInPolygon, area, lineLength, circleRing, segmentIntersection, fmt } from '../../course/kit/geom';
import { rampRgb } from '../../course/kit/ramps';

const SIZE = 2000; // metres, a 2 km square west of Sarwan town
const CELLS = [20, 40, 50, 100, 200, 250];

const COMMON = [
  [260, 520], [520, 380], [800, 430], [1040, 360], [1210, 520], [1160, 760], [1260, 960], [1120, 1180],
  [860, 1230], [700, 1120], [480, 1210], [300, 1050], [340, 860], [220, 700],
];
const POND = circleRing(1560, 560, 45, 32);
const ROAD = [[0, 1560], [420, 1500], [760, 1590], [1100, 1470], [1400, 1520], [1720, 1380], [2000, 1420]];
const ROAD_WIDTH = 6;
const WELLS = [
  [180, 260], [640, 760], [910, 820], [1470, 1060], [1520, 1110], [1700, 300], [1810, 1830], [1210, 1790], [1240, 1770],
];

const POLY_FILL = [[96, 160, 86], [56, 126, 196]]; // common, pond
const RULES = [
  { value: 'centre', label: 'Cell centre' },
  { value: 'touched', label: 'All touched' },
  { value: 'majority', label: 'Majority' },
  { value: 'cover', label: 'Percent cover' },
];

function cellTouches(pts, closed, x0, y0, s) {
  const box = [[x0, y0], [x0 + s, y0], [x0 + s, y0 + s], [x0, y0 + s]];
  const m = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < m; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if (a[0] >= x0 && a[0] <= x0 + s && a[1] >= y0 && a[1] <= y0 + s) return true;
    for (let k = 0; k < 4; k++) if (segmentIntersection(a, b, box[k], box[(k + 1) % 4])) return true;
  }
  return false;
}

function coverage(ring, x0, y0, s, k = 8) {
  let n = 0;
  for (let a = 0; a < k; a++)
    for (let b = 0; b < k; b++) if (pointInPolygon([x0 + ((a + 0.5) * s) / k, y0 + ((b + 0.5) * s) / k], ring).inside) n++;
  return n / (k * k);
}

function burnPolygons(cell, rule) {
  const n = SIZE / cell;
  const val = new Int8Array(n * n).fill(-1);
  const frac = new Float32Array(n * n);
  [COMMON, POND].forEach((ring, id) => {
    const xs = ring.map((p) => p[0]);
    const ys = ring.map((p) => p[1]);
    const c0 = Math.max(0, Math.floor(Math.min(...xs) / cell));
    const c1 = Math.min(n - 1, Math.floor(Math.max(...xs) / cell));
    const r0 = Math.max(0, Math.floor(Math.min(...ys) / cell));
    const r1 = Math.min(n - 1, Math.floor(Math.max(...ys) / cell));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const x0 = c * cell;
        const y0 = r * cell;
        const i = r * n + c;
        const centreIn = pointInPolygon([x0 + cell / 2, y0 + cell / 2], ring).inside;
        let on = false;
        if (rule === 'centre') on = centreIn;
        else if (rule === 'touched') on = centreIn || cellTouches(ring, true, x0, y0, cell);
        else {
          const f = coverage(ring, x0, y0, cell);
          if (rule === 'majority') on = f > 0.5;
          else if (f > 0) {
            on = true;
            frac[i] = Math.max(frac[i], f);
          }
        }
        if (on) val[i] = id;
      }
  });
  return { n, val, frac };
}

function bresenham(c0, r0, c1, r1, out) {
  let dx = Math.abs(c1 - c0);
  let dy = -Math.abs(r1 - r0);
  const sx = c0 < c1 ? 1 : -1;
  const sy = r0 < r1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    out.add(`${c0},${r0}`);
    if (c0 === c1 && r0 === r1) break;
    const e2 = 2 * err;
    if (e2 >= dy) (err += dy), (c0 += sx);
    if (e2 <= dx) (err += dx), (r0 += sy);
  }
}

function burnRoad(cell, rule) {
  const n = SIZE / cell;
  const val = new Int8Array(n * n).fill(-1);
  const clampC = (v) => Math.max(0, Math.min(n - 1, Math.floor(v / cell)));
  if (rule === 'touched') {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (cellTouches(ROAD, false, c * cell, r * cell, cell)) val[r * n + c] = 2;
  } else {
    const set = new Set();
    for (let i = 1; i < ROAD.length; i++) bresenham(clampC(ROAD[i - 1][0]), clampC(ROAD[i - 1][1]), clampC(ROAD[i][0]), clampC(ROAD[i][1]), set);
    set.forEach((k) => {
      const [c, r] = k.split(',').map(Number);
      val[r * n + c] = 2;
    });
  }
  return { n, val };
}

function burnWells(cell) {
  const n = SIZE / cell;
  const count = new Int16Array(n * n);
  WELLS.forEach(([x, y]) => count[Math.floor(y / cell) * n + Math.floor(x / cell)]++);
  return { n, count };
}

export default function Rasterization() {
  const [layer, setLayer] = useState('polygons');
  const [cell, setCell] = useState(100);
  const [rule, setRule] = useState('centre');
  const [lineRule, setLineRule] = useState('thin');
  const [showVector, setShowVector] = useState(true);

  const n = SIZE / cell;
  const polys = useMemo(() => (layer === 'polygons' ? burnPolygons(cell, rule) : null), [layer, cell, rule]);
  const road = useMemo(() => (layer === 'road' ? burnRoad(cell, lineRule) : null), [layer, cell, lineRule]);
  const wells = useMemo(() => (layer === 'wells' ? burnWells(cell) : null), [layer, cell]);

  const trueArea = [Math.abs(area(COMMON)), Math.abs(area(POND))];
  let stats = null;
  if (polys) {
    const cellsOf = (id) => {
      let s = 0;
      for (let i = 0; i < n * n; i++) if (polys.val[i] === id) s += rule === 'cover' ? polys.frac[i] : 1;
      return s;
    };
    const est = [cellsOf(0) * cell * cell, cellsOf(1) * cell * cell];
    stats = { est, cells: [0, 1].map((id) => polys.val.reduce((s, v) => s + (v === id ? 1 : 0), 0)) };
  }
  const roadLen = lineLength(ROAD);
  const roadCells = road ? road.val.reduce((s, v) => s + (v === 2 ? 1 : 0), 0) : 0;
  const occupied = wells ? wells.count.reduce((s, v) => s + (v > 0 ? 1 : 0), 0) : 0;
  const shared = wells ? wells.count.reduce((s, v) => s + (v > 1 ? v : 0), 0) : 0;

  const color = (i) => {
    if (polys) {
      const v = polys.val[i];
      if (v < 0) return [246, 244, 238];
      if (rule === 'cover') {
        const t = polys.frac[i];
        const base = POLY_FILL[v];
        return base.map((b) => Math.round(246 + (b - 246) * t));
      }
      return POLY_FILL[v];
    }
    if (road) return road.val[i] === 2 ? [120, 113, 108] : [246, 244, 238];
    const k = wells.count[i];
    return k ? rampRgb(Math.min(1, 0.35 + 0.3 * k), 'purples') : [246, 244, 238];
  };

  const s = 1 / cell;
  const ringD = (ring) => `M${ring.map((p) => `${p[0] * s},${p[1] * s}`).join('L')}Z`;

  return (
    <Lab
      aside={
        <>
          <Panel title="What to rasterize">
            <Segmented
              options={[
                { value: 'polygons', label: 'Common and pond' },
                { value: 'road', label: 'Road' },
                { value: 'wells', label: 'Wells' },
              ]}
              value={layer}
              onChange={setLayer}
              wrap
            />
            <div className="text-xs text-stone-600">Cell size</div>
            <Segmented options={CELLS.map((c) => ({ value: c, label: `${c} m` }))} value={cell} onChange={setCell} wrap />
            <div className="text-xs text-stone-500">
              {n} × {n} = {(n * n).toLocaleString()} cells
            </div>
            {layer === 'polygons' && (
              <>
                <div className="text-xs text-stone-600">Rule</div>
                <Segmented options={RULES} value={rule} onChange={setRule} wrap />
              </>
            )}
            {layer === 'road' && (
              <>
                <div className="text-xs text-stone-600">Rule</div>
                <Segmented
                  options={[
                    { value: 'thin', label: 'One cell per step' },
                    { value: 'touched', label: 'All touched' },
                  ]}
                  value={lineRule}
                  onChange={setLineRule}
                />
              </>
            )}
            <Toggle label="Show the vector features on top" checked={showVector} onChange={setShowVector} />
          </Panel>
          <Panel title="What the raster says">
            {stats && (
              <StatGrid>
                <Stat label="Common, raster area" value={`${fmt(stats.est[0] / 10000, 1)} ha`} hint={`true ${fmt(trueArea[0] / 10000, 1)} ha, ${pct(stats.est[0], trueArea[0])}`} tone={Math.abs(stats.est[0] / trueArea[0] - 1) > 0.1 ? 'bad' : 'neutral'} />
                <Stat label="Pond, raster area" value={`${fmt(stats.est[1] / 10000, 2)} ha`} hint={`true ${fmt(trueArea[1] / 10000, 2)} ha, ${stats.cells[1] ? pct(stats.est[1], trueArea[1]) : 'vanished'}`} tone={stats.cells[1] === 0 || Math.abs(stats.est[1] / trueArea[1] - 1) > 0.25 ? 'bad' : 'neutral'} />
              </StatGrid>
            )}
            {road && (
              <StatGrid>
                <Stat label="Road cells" value={roadCells} hint={`${fmt(roadLen / 1000, 2)} km of road`} />
                <Stat label="Width it now covers" value={`${fmt((roadCells * cell * cell) / roadLen, 0)} m`} hint={`true width ${ROAD_WIDTH} m`} tone="bad" />
              </StatGrid>
            )}
            {wells && (
              <StatGrid>
                <Stat label="Cells with a well" value={`${occupied} of ${n * n}`} />
                <Stat label="Wells sharing a cell" value={`${shared} of ${WELLS.length}`} tone={shared ? 'bad' : 'good'} hint={shared ? 'each such cell stores one count' : 'every well in its own cell'} />
              </StatGrid>
            )}
          </Panel>
        </>
      }
    >
      <Figure caption="A 2 km square west of Sarwan town. Grey lines are the cell edges; the thin outlines are the original vector features.">
        <RasterCanvas w={n} h={n} color={color} deps={[layer, cell, rule, lineRule, polys, road, wells]} grid={n <= 50} maxWidth={620}>
          {showVector && layer === 'polygons' && (
            <g fill="none" stroke="#1c1917" strokeWidth={1.4} vectorEffect="non-scaling-stroke">
              <path d={ringD(COMMON)} vectorEffect="non-scaling-stroke" />
              <path d={ringD(POND)} vectorEffect="non-scaling-stroke" />
            </g>
          )}
          {showVector && layer === 'road' && <path d={`M${ROAD.map((p) => `${p[0] * s},${p[1] * s}`).join('L')}`} fill="none" stroke="#dc2626" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />}
          {layer === 'polygons' && rule === 'centre' && n <= 20 &&
            Array.from({ length: n * n }, (_, i) => <circle key={i} cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.06} fill="#1c1917" opacity={0.5} />)}
          {layer === 'wells' && (
            <>
              {showVector && WELLS.map((p, i) => <circle key={i} cx={p[0] * s} cy={p[1] * s} r={0.18 * Math.max(1, n / 20)} fill="#dc2626" stroke="#fff" strokeWidth={1} vectorEffect="non-scaling-stroke" />)}
              {n <= 40 &&
                Array.from(wells.count).map((k, i) =>
                  k > 0 ? (
                    <text key={`t${i}`} x={(i % n) + 0.5} y={Math.floor(i / n) + 0.72} textAnchor="middle" fontSize={0.6} fontWeight={700} fill="#fff">
                      {k}
                    </text>
                  ) : null,
                )}
            </>
          )}
        </RasterCanvas>
      </Figure>
      {layer === 'polygons' && rule === 'cover' ? (
        <RampLegend ramp="greens" min={0} max={100} label="Share of the cell inside the polygon (%)" format={(v) => `${v}%`} />
      ) : (
        <CategoryLegend
          columns={2}
          items={
            layer === 'polygons'
              ? [
                  { color: '#60a056', label: 'Village common' },
                  { color: '#387ec4', label: 'Pond' },
                ]
              : layer === 'road'
                ? [{ color: '#78716c', label: 'Road cell' }]
                : [{ color: '#9e9ac8', label: 'Cell value = number of wells' }]
          }
        />
      )}
      {stats && stats.cells[1] === 0 && <Callout tone="bad">The pond is about 90 m across. No cell centre falls inside it at this cell size, so it is gone from the raster altogether.</Callout>}
      {road && cell >= 100 && (
        <Callout tone="warn">The road is 6 m wide, but every road cell is {cell} m across. Anything you calculate from this raster, such as the area of road or land lost to it, will be far too large.</Callout>
      )}
    </Lab>
  );
}

function pct(est, truth) {
  const d = (100 * (est - truth)) / truth;
  return `${d >= 0 ? '+' : ''}${fmt(d, 1)}%`;
}
