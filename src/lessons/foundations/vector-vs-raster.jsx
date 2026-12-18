import { useMemo, useState } from 'react';
import { contours } from 'd3-contour';
import { Lab, Figure, Panel, Segmented, Stat, StatGrid, Toggle, Callout, CategoryLegend, RampLegend } from '../../course/kit/ui';
import RasterCanvas from '../../course/kit/RasterCanvas';
import { getValley, lakeRing, N } from '../../course/studyArea';
import { area, ringPath, pointInPolygon, fmt, multiPolygonPath } from '../../course/kit/geom';
import { rampRgb } from '../../course/kit/ramps';

// A 4 km x 4 km window around the reservoir, in valley cell units (100 m).
const WIN = { c0: 36, r0: 78, size: 40 };
const SIZES = [25, 50, 100, 200, 400, 800];

const CLASSES = [
  { code: 0, label: 'Land', color: '#efe9da' },
  { code: 1, label: 'Reservoir', color: '#8ab8e6' },
  { code: 2, label: 'Road', color: '#52525b' },
  { code: 3, label: 'River', color: '#1d4ed8' },
  { code: 4, label: 'Village', color: '#f59e0b' },
];
const RGB = CLASSES.map((c) => [parseInt(c.color.slice(1, 3), 16), parseInt(c.color.slice(3, 5), 16), parseInt(c.color.slice(5, 7), 16)]);

const inWin = ([x, y]) => x >= WIN.c0 && x < WIN.c0 + WIN.size && y >= WIN.r0 && y < WIN.r0 + WIN.size;

function densify(pts, step = 0.05) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export default function VectorVsRaster() {
  const v = getValley();
  const [mode, setMode] = useState('objects');
  const [size, setSize] = useState(100);
  const [overlay, setOverlay] = useState(true);
  const [hover, setHover] = useState(null);

  const lake = useMemo(() => lakeRing(), []);
  const villages = useMemo(() => v.villages.filter((p) => inWin([p.c, p.r])), [v]);
  const riverDense = useMemo(() => densify(v.river), [v]);
  const roadDense = useMemo(() => densify(v.roadMain), [v]);

  const exact = useMemo(() => {
    let len = 0;
    for (let i = 1; i < riverDense.length; i++) {
      const a = riverDense[i - 1];
      const b = riverDense[i];
      if (inWin([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) len += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    const vertices = lake.length + v.river.filter(inWin).length + v.roadMain.filter(inWin).length + villages.length;
    return { lakeArea: area(lake) * 1e4, riverLen: len * 100, vertices };
  }, [lake, riverDense, v, villages]);

  const fieldMode = mode === 'field';
  const effSize = fieldMode ? Math.max(100, size) : size;
  const f = effSize / 100; // cell size in valley cells
  const n = Math.round(WIN.size / f);

  const raster = useMemo(() => {
    const grid = new Uint8Array(n * n);
    const cellsOf = (pts) => {
      const set = new Set();
      for (const [x, y] of pts) {
        if (!inWin([x, y])) continue;
        set.add(Math.floor((y - WIN.r0) / f) * n + Math.floor((x - WIN.c0) / f));
      }
      return set;
    };
    let lakeCells = 0;
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const p = [WIN.c0 + (c + 0.5) * f, WIN.r0 + (r + 0.5) * f];
        if (pointInPolygon(p, lake).inside) {
          grid[r * n + c] = 1;
          lakeCells++;
        }
      }
    const road = cellsOf(roadDense);
    const river = cellsOf(riverDense);
    const vill = cellsOf(villages.map((p) => [p.c, p.r]));
    let conflicts = 0;
    for (const i of road) grid[i] = 2;
    for (const i of river) {
      if (road.has(i)) conflicts++;
      grid[i] = 3;
    }
    for (const i of vill) {
      if (road.has(i) || river.has(i)) conflicts++;
      grid[i] = 4;
    }
    return { grid, lakeArea: lakeCells * effSize * effSize, riverLen: river.size * effSize, conflicts };
  }, [n, f, effSize, lake, roadDense, riverDense, villages]);

  // Elevation: block mean of the 100 m DEM.
  const field = useMemo(() => {
    const vals = new Float32Array(n * n);
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        let s = 0;
        for (let dr = 0; dr < f; dr++) for (let dc = 0; dc < f; dc++) s += v.dem.data[(WIN.r0 + r * f + dr) * N + WIN.c0 + c * f + dc];
        vals[r * n + c] = s / (f * f);
      }
    let lo = Infinity;
    let hi = -Infinity;
    for (let r = 0; r < WIN.size; r++)
      for (let c = 0; c < WIN.size; c++) {
        const z = v.dem.data[(WIN.r0 + r) * N + WIN.c0 + c];
        lo = Math.min(lo, z);
        hi = Math.max(hi, z);
      }
    return { vals, lo, hi };
  }, [n, f, v]);

  const contourPaths = useMemo(() => {
    const vals = new Float64Array(WIN.size * WIN.size);
    for (let r = 0; r < WIN.size; r++) for (let c = 0; c < WIN.size; c++) vals[r * WIN.size + c] = v.dem.data[(WIN.r0 + r) * N + WIN.c0 + c];
    const levels = [];
    for (let z = Math.ceil(field.lo / 100) * 100; z <= field.hi; z += 100) levels.push(z);
    return contours().size([WIN.size, WIN.size]).thresholds(levels)(vals).map((g) => ({ z: g.value, d: multiPolygonPath(g.coordinates) }));
  }, [v, field.lo, field.hi]);

  const err = (a, b) => (100 * (a - b)) / b;
  const rasterBytes = n * n * (fieldMode ? 2 : 1);
  const vectorBytes = fieldMode ? contourPaths.reduce((s, c) => s + (c.d.match(/[ML]/g) || []).length, 0) * 16 : exact.vertices * 16;
  const lakeErr = err(raster.lakeArea, exact.lakeArea);
  const riverErr = err(raster.riverLen, exact.riverLen);

  const vb = `${WIN.c0} ${WIN.r0} ${WIN.size} ${WIN.size}`;
  const hoverZ = hover
    ? {
        raster: field.vals[Math.floor((hover[1] - WIN.r0) / f) * n + Math.floor((hover[0] - WIN.c0) / f)],
        true: v.dem.data[Math.floor(hover[1]) * N + Math.floor(hover[0])],
      }
    : null;
  const below = hoverZ ? contourPaths.filter((c) => c.z <= hoverZ.true).pop() : null;

  const vectorObjects = (
    <>
      <path d={ringPath(lake)} fill="#8ab8e6" stroke="#1e40af" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
      <path d={ringPath(v.roadMain, false)} fill="none" stroke="#52525b" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
      <path d={ringPath(v.river, false)} fill="none" stroke="#1d4ed8" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
      {villages.map((p) => (
        <circle key={p.id} cx={p.c} cy={p.r} r={0.8} fill="#f59e0b" stroke="#111" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
      ))}
      {v.river.filter(inWin).map((p, k) => (
        <circle key={`v${k}`} cx={p[0]} cy={p[1]} r={0.3} fill="#1d4ed8" />
      ))}
    </>
  );

  return (
    <Lab
      aside={
        <>
          <Panel title="Model">
            <Segmented
              size="md"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'objects', label: 'Objects' },
                { value: 'field', label: 'Elevation' },
              ]}
            />
            <div>
              <div className="text-sm text-stone-700 mb-1.5">Raster cell size</div>
              <Segmented
                wrap
                value={size}
                onChange={setSize}
                options={SIZES.map((s) => ({ value: s, label: `${s} m`, disabled: fieldMode && s < 100 }))}
              />
              {fieldMode && size < 100 && <p className="text-xs text-amber-700 mt-1.5">The elevation data was measured at 100 m, so cells finer than that would add no real detail. Showing 100 m.</p>}
            </div>
            <Toggle label="Draw the vector data over the raster" checked={overlay} onChange={setOverlay} />
          </Panel>
          {!fieldMode ? (
            <Panel title="Vector versus raster">
              <StatGrid>
                <Stat label="Reservoir area, vector" value={`${fmt(exact.lakeArea / 1e6, 3)} km²`} />
                <Stat label="Raster" value={`${fmt(raster.lakeArea / 1e6, 3)} km²`} hint={`${lakeErr >= 0 ? '+' : ''}${fmt(lakeErr, 1)} %`} tone={Math.abs(lakeErr) > 5 ? 'bad' : 'good'} />
                <Stat label="River length, vector" value={`${fmt(exact.riverLen / 1000, 2)} km`} />
                <Stat label="Raster (cells x size)" value={`${fmt(raster.riverLen / 1000, 2)} km`} hint={`${riverErr >= 0 ? '+' : ''}${fmt(riverErr, 1)} %`} tone={Math.abs(riverErr) > 10 ? 'bad' : 'good'} />
                <Stat label="Village position" value="exact" hint="vector point" />
                <Stat label="Raster" value={`± ${fmt((effSize * Math.SQRT2) / 2, 0)} m`} hint="anywhere in its cell" tone={effSize > 100 ? 'warn' : 'neutral'} />
                <Stat label="Storage, vector" value={`${fmt(vectorBytes, 0)} B`} hint={`${exact.vertices} vertices`} />
                <Stat label="Storage, raster" value={rasterBytes >= 1000 ? `${fmt(rasterBytes / 1000, 1)} kB` : `${rasterBytes} B`} hint={`${n} x ${n} cells`} />
              </StatGrid>
              {raster.conflicts > 0 && (
                <Callout tone="warn">
                  {raster.conflicts} {raster.conflicts === 1 ? 'cell has' : 'cells have'} a conflict: two features fall in the same cell, but a cell holds one value, so one of them is lost.
                </Callout>
              )}
            </Panel>
          ) : (
            <Panel title="Elevation field">
              <StatGrid>
                <Stat label="Raster cells" value={`${n} x ${n}`} hint={`${fmt(effSize, 0)} m each`} />
                <Stat label="Contour interval" value="100 m" hint={`${contourPaths.length} lines`} />
              </StatGrid>
              {hoverZ ? (
                <div className="text-sm text-stone-700 space-y-1">
                  <div>
                    Raster says <b className="font-mono">{fmt(hoverZ.raster, 0)} m</b> for this cell.
                  </div>
                  <div>
                    Contours say only that it lies {below ? <>above the <b className="font-mono">{below.z} m</b> line</> : 'below the lowest line'} and below the next one.
                  </div>
                </div>
              ) : (
                <p className="text-sm text-stone-500">Hover either map to compare what each model knows about a spot.</p>
              )}
              <RampLegend ramp="elevation" min={field.lo} max={field.hi} label="Elevation" format={(z) => `${fmt(z, 0)} m`} />
            </Panel>
          )}
        </>
      }
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <Figure caption={fieldMode ? 'Vector: contour lines every 100 m' : 'Vector: points, lines and a polygon'}>
          <svg
            viewBox={vb}
            className="w-full block rounded-lg"
            style={{ aspectRatio: '1 / 1', background: fieldMode ? '#fafaf9' : '#efe9da' }}
            onPointerMove={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              setHover([WIN.c0 + ((e.clientX - b.left) / b.width) * WIN.size, WIN.r0 + ((e.clientY - b.top) / b.height) * WIN.size]);
            }}
            onPointerLeave={() => setHover(null)}
          >
            {fieldMode ? (
              <g transform={`translate(${WIN.c0} ${WIN.r0})`}>
                {contourPaths.map((c) => (
                  <path key={c.z} d={c.d} fill="none" stroke={c.z % 500 === 0 ? '#7c2d12' : '#b45309'} strokeWidth={c.z % 500 === 0 ? 1.6 : 0.8} vectorEffect="non-scaling-stroke" />
                ))}
              </g>
            ) : (
              vectorObjects
            )}
            {hover && <circle cx={hover[0]} cy={hover[1]} r={0.6} fill="none" stroke="#e11d48" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
          </svg>
        </Figure>
        <Figure caption={`Raster: ${n} x ${n} cells of ${effSize} m`}>
          <RasterCanvas
            w={n}
            h={n}
            deps={[mode, raster, field]}
            grid={n <= 40}
            color={(i) => (fieldMode ? rampRgb((field.vals[i] - field.lo) / (field.hi - field.lo), 'elevation') : RGB[raster.grid[i]])}
            onHover={(c, r, x, y) => setHover(c == null ? null : [WIN.c0 + x * f, WIN.r0 + y * f])}
          >
            {overlay && (
              <g transform={`scale(${1 / f}) translate(${-WIN.c0} ${-WIN.r0})`} opacity={0.85}>
                {fieldMode ? (
                  <g transform={`translate(${WIN.c0} ${WIN.r0})`}>
                    {contourPaths.map((c) => (
                      <path key={c.z} d={c.d} fill="none" stroke="#1c1917" strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
                    ))}
                  </g>
                ) : (
                  <>
                    <path d={ringPath(lake)} fill="none" stroke="#0f172a" strokeWidth={1} strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />
                    <path d={ringPath(v.river, false)} fill="none" stroke="#fff" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
                    {villages.map((p) => (
                      <circle key={p.id} cx={p.c} cy={p.r} r={0.5} fill="#fff" stroke="#111" strokeWidth={1} vectorEffect="non-scaling-stroke" />
                    ))}
                  </>
                )}
              </g>
            )}
            {hover && (
              <rect
                x={Math.floor((hover[0] - WIN.c0) / f)}
                y={Math.floor((hover[1] - WIN.r0) / f)}
                width={1}
                height={1}
                fill="none"
                stroke="#e11d48"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            )}
          </RasterCanvas>
        </Figure>
      </div>
      {!fieldMode && <CategoryLegend columns={2} items={CLASSES.map((c) => ({ label: c.label, color: c.color }))} />}
      {!fieldMode && (
        <p className="text-xs text-stone-500">
          Small blue dots on the vector map are the river&rsquo;s stored vertices. The raster gives each cell the most important class that touches it: village, then river, road, reservoir, land.
        </p>
      )}
    </Lab>
  );
}
