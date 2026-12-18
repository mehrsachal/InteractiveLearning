import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Select, Toggle, Stat, StatGrid, Callout, Formula, RampLegend, CategoryLegend, MiniTable } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { getValley, LANDCOVER, N, CELL } from '../../course/studyArea';
import { rampRgb, hexToRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const LC_RGB = LANDCOVER.map((c) => hexToRgb(c.color));
const NODATA = [214, 211, 209];

function scale(val, min, max, ramp) {
  if (!Number.isFinite(val)) return NODATA;
  return rampRgb(Math.max(0, Math.min(1, (val - min) / (max - min || 1))), ramp);
}

// ---------------------------------------------------------------- local
const LOCAL = [
  {
    value: 'feet',
    label: 'Elevation in feet',
    expr: '"dem" * 3.28084',
    f: (v, i) => v.dem.data[i] * 3.28084,
    inputs: (v, i) => [['dem', `${fmt(v.dem.data[i], 1)} m`]],
    show: (v, i, out) => `${fmt(v.dem.data[i], 1)} × 3.28084 = ${fmt(out, 0)} ft`,
    ramp: 'elevation',
    unit: ' ft',
  },
  {
    value: 'temp',
    label: 'Mean air temperature from elevation',
    expr: '24.5 - 0.0065 * "dem"',
    f: (v, i) => 24.5 - 0.0065 * v.dem.data[i],
    inputs: (v, i) => [['dem', `${fmt(v.dem.data[i], 1)} m`]],
    show: (v, i, out) => `24.5 − 0.0065 × ${fmt(v.dem.data[i], 1)} = ${fmt(out, 1)} °C`,
    ramp: 'rdbu',
    flip: true,
    unit: ' °C',
  },
  {
    value: 'ndvi',
    label: 'NDVI from the red and near-infrared bands',
    expr: '("nir" - "red") / ("nir" + "red")',
    f: (v, i) => (v.bands[3].data[i] - v.bands[2].data[i]) / (v.bands[3].data[i] + v.bands[2].data[i]),
    inputs: (v, i) => [
      ['red', fmt(v.bands[2].data[i], 3)],
      ['nir', fmt(v.bands[3].data[i], 3)],
    ],
    show: (v, i, out) => `(${fmt(v.bands[3].data[i], 3)} − ${fmt(v.bands[2].data[i], 3)}) / (${fmt(v.bands[3].data[i], 3)} + ${fmt(v.bands[2].data[i], 3)}) = ${fmt(out, 2)}`,
    ramp: 'ndvi',
    range: [-1, 1],
  },
  {
    value: 'steepforest',
    label: 'Steep forest: slope over 25° AND forest',
    expr: 'Con(("slope" > 25) & ("landcover" == 3), 1, 0)',
    f: (v, i) => (v.slope.data[i] > 25 && v.landcover.data[i] === 3 ? 1 : 0),
    inputs: (v, i) => [
      ['slope', `${fmt(v.slope.data[i], 1)}°`],
      ['landcover', LANDCOVER[v.landcover.data[i]].name],
    ],
    show: (v, i, out) => `(${fmt(v.slope.data[i], 1)} > 25 is ${v.slope.data[i] > 25}) AND (${LANDCOVER[v.landcover.data[i]].name} is forest: ${v.landcover.data[i] === 3}) → ${out}`,
    bool: true,
  },
  {
    value: 'snow',
    label: 'Above 3,500 m',
    expr: 'Con("dem" > 3500, 1, 0)',
    f: (v, i) => (v.dem.data[i] > 3500 ? 1 : 0),
    inputs: (v, i) => [['dem', `${fmt(v.dem.data[i], 1)} m`]],
    show: (v, i, out) => `${fmt(v.dem.data[i], 1)} > 3500 → ${out}`,
    bool: true,
  },
];

function LocalLab() {
  const v = getValley();
  const [op, setOp] = useState('temp');
  const [cell, setCell] = useState([68, 54]);
  const def = LOCAL.find((o) => o.value === op);
  const out = useMemo(() => Float32Array.from({ length: N * N }, (_, i) => def.f(v, i)), [def, v]);
  const [min, max] = useMemo(() => {
    if (def.range) return def.range;
    let lo = Infinity;
    let hi = -Infinity;
    for (const x of out) (lo = Math.min(lo, x)), (hi = Math.max(hi, x));
    return [lo, hi];
  }, [out, def]);
  const i = cell[1] * N + cell[0];
  const share = def.bool ? out.reduce((s, x) => s + x, 0) : 0;
  const color = (k) => (def.bool ? (out[k] ? [220, 38, 38] : [245, 245, 244]) : scale(def.flip ? max + min - out[k] : out[k], min, max, def.ramp));
  return (
    <Lab
      aside={
        <>
          <Panel title="Local operation">
            <Select value={op} onChange={setOp} options={LOCAL.map((o) => ({ value: o.value, label: o.label }))} />
            <Formula>{`out = ${def.expr}`}</Formula>
          </Panel>
          <Panel title={`Cell (${cell[0]}, ${cell[1]})`}>
            {def.inputs(v, i).map(([k, val]) => (
              <div key={k} className="flex justify-between text-sm">
                <span className="font-mono text-stone-600">{k}</span>
                <span className="font-mono">{val}</span>
              </div>
            ))}
            <div className="text-sm text-stone-800 font-mono bg-stone-50 rounded-lg px-2 py-1.5 border border-stone-200">{def.show(v, i, out[i])}</div>
            <div className="text-xs text-stone-500">Each output cell uses only the input cells at the same location. Hover over the map to move the cell.</div>
          </Panel>
          {def.bool && (
            <StatGrid>
              <Stat label="Cells that are true" value={share.toLocaleString()} hint={`${fmt((share * CELL * CELL) / 1e6, 2)} km²`} />
            </StatGrid>
          )}
        </>
      }
    >
      <Figure caption="The output raster. Every cell is computed from the input values in that same cell and nothing else.">
        <ValleyMap color={color} deps={[op]} onHover={(c, r) => c != null && setCell([c, r])} onCell={(c, r) => setCell([c, r])}>
          <rect x={cell[0]} y={cell[1]} width={1} height={1} fill="none" stroke="#111827" strokeWidth={2} vectorEffect="non-scaling-stroke" pointerEvents="none" />
        </ValleyMap>
      </Figure>
      {def.bool ? (
        <CategoryLegend columns={2} items={[{ color: '#dc2626', label: '1 (true)' }, { color: '#f5f5f4', label: '0 (false)' }]} />
      ) : (
        <RampLegend ramp={def.ramp} min={def.flip ? max : min} max={def.flip ? min : max} label={def.label} format={(x) => `${fmt(x, def.value === 'ndvi' ? 1 : 0)}${def.unit || ''}`} />
      )}
      {op === 'temp' && <Callout tone="info">Air cools by about 6.5 °C for every 1,000 m you climb, the standard lapse rate. 24.5 °C is a made-up sea-level value for the valley; the point is that a whole temperature map comes from one line of arithmetic on the DEM.</Callout>}
    </Lab>
  );
}

// ---------------------------------------------------------------- focal
const STATS = [
  { value: 'mean', label: 'Mean' },
  { value: 'min', label: 'Minimum' },
  { value: 'max', label: 'Maximum' },
  { value: 'range', label: 'Range' },
  { value: 'std', label: 'Std. dev.' },
  { value: 'majority', label: 'Majority' },
];

function windowOffsets(size, shape) {
  const k = (size - 1) / 2;
  const out = [];
  for (let dr = -k; dr <= k; dr++) for (let dc = -k; dc <= k; dc++) if (shape === 'square' || dc * dc + dr * dr <= (k + 0.5) * (k + 0.5)) out.push([dc, dr]);
  return out;
}

function focalAt(grid, c, r, offs, stat, strict) {
  const vals = [];
  for (const [dc, dr] of offs) {
    const cc = c + dc;
    const rr = r + dr;
    if (cc < 0 || rr < 0 || cc >= N || rr >= N) {
      if (strict) return { value: NaN, vals: null };
      continue;
    }
    vals.push(grid[rr * N + cc]);
  }
  let value;
  if (stat === 'majority') {
    const counts = new Map();
    for (const x of vals) counts.set(x, (counts.get(x) || 0) + 1);
    let best = -1;
    for (const [x, n] of counts) if (n > best || (n === best && x < value)) (best = n), (value = x);
  } else if (stat === 'min') value = Math.min(...vals);
  else if (stat === 'max') value = Math.max(...vals);
  else if (stat === 'range') value = Math.max(...vals) - Math.min(...vals);
  else {
    const m = vals.reduce((s, x) => s + x, 0) / vals.length;
    value = stat === 'mean' ? m : Math.sqrt(vals.reduce((s, x) => s + (x - m) * (x - m), 0) / vals.length);
  }
  return { value, vals };
}

function FocalLab() {
  const v = getValley();
  const [stat, setStat] = useState('mean');
  const [size, setSize] = useState(3);
  const [shape, setShape] = useState('square');
  const [strict, setStrict] = useState(false);
  const [cell, setCell] = useState([64, 36]);
  const [showInput, setShowInput] = useState(false);
  const grid = stat === 'majority' ? v.landcover.data : v.dem.data;
  const offs = useMemo(() => windowOffsets(size, shape), [size, shape]);
  const out = useMemo(() => {
    const o = new Float32Array(N * N);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) o[r * N + c] = focalAt(grid, c, r, offs, stat, strict).value;
    return o;
  }, [grid, offs, stat, strict]);
  const [min, max] = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const x of out) if (Number.isFinite(x)) (lo = Math.min(lo, x)), (hi = Math.max(hi, x));
    return [lo, hi];
  }, [out]);
  const ramp = stat === 'range' || stat === 'std' ? 'magma' : 'elevation';
  const color = (k) => {
    if (showInput) return stat === 'majority' ? LC_RGB[v.landcover.data[k]] : scale(v.dem.data[k], 1200, 4200, 'elevation');
    if (!Number.isFinite(out[k])) return NODATA;
    if (stat === 'majority') return LC_RGB[out[k]];
    return scale(out[k], min, max, ramp);
  };
  const here = focalAt(grid, cell[0], cell[1], offs, stat, false);
  const k = (size - 1) / 2;
  const showGrid = size <= 5;
  const fmtV = (x) => (stat === 'majority' ? LANDCOVER[x].name.slice(0, 5) : fmt(x, 0));
  return (
    <Lab
      aside={
        <>
          <Panel title="Focal operation">
            <div className="text-xs text-stone-600">Statistic {stat === 'majority' ? '(on land cover)' : '(on elevation)'}</div>
            <Segmented options={STATS} value={stat} onChange={setStat} wrap />
            <div className="text-xs text-stone-600">Neighbourhood</div>
            <Segmented options={[3, 5, 9, 15].map((s) => ({ value: s, label: `${s} × ${s}` }))} value={size} onChange={setSize} />
            <Segmented options={[{ value: 'square', label: 'Square' }, { value: 'circle', label: 'Circle' }]} value={shape} onChange={setShape} />
            <Toggle label="NoData where the window runs off the edge" checked={strict} onChange={setStrict} hint="otherwise the window just uses the cells it has" />
            <Toggle label="Show the input instead" checked={showInput} onChange={setShowInput} />
          </Panel>
          <Panel title={`Window around cell (${cell[0]}, ${cell[1]})`}>
            {showGrid ? (
              <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
                {Array.from({ length: size * size }, (_, j) => {
                  const dc = (j % size) - k;
                  const dr = Math.floor(j / size) - k;
                  const inWin = offs.some(([a, b]) => a === dc && b === dr);
                  const cc = cell[0] + dc;
                  const rr = cell[1] + dr;
                  const ok = cc >= 0 && rr >= 0 && cc < N && rr < N;
                  return (
                    <div key={j} className={`text-[10px] font-mono text-center rounded py-1 ${!inWin ? 'bg-stone-50 text-stone-300' : dc === 0 && dr === 0 ? 'bg-amber-200 font-bold' : 'bg-amber-50'}`}>
                      {ok ? fmtV(grid[rr * N + cc]) : '–'}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-sm text-stone-600">A {size} × {size} {shape} window holds {offs.length} cells: too many to list, but the idea is the same.</div>
            )}
            <div className="text-sm">
              {STATS.find((s) => s.value === stat).label} of {here.vals.length} cells = <b className="font-mono">{stat === 'majority' ? LANDCOVER[here.value].name : `${fmt(here.value, stat === 'std' ? 1 : 0)} m`}</b>
            </div>
          </Panel>
        </>
      }
    >
      <Figure caption="Each output cell summarises the input cells in a window centred on it. Hover over the map to move the window.">
        <ValleyMap color={color} deps={[out, showInput, stat]} onHover={(c, r) => c != null && setCell([c, r])} onCell={(c, r) => setCell([c, r])}>
          <rect x={cell[0] - k} y={cell[1] - k} width={size} height={size} fill="none" stroke="#111827" strokeWidth={1.6} vectorEffect="non-scaling-stroke" pointerEvents="none" rx={shape === 'circle' ? size / 2 : 0} />
        </ValleyMap>
      </Figure>
      {stat === 'majority' ? (
        <CategoryLegend columns={3} items={LANDCOVER.map((c) => ({ color: c.color, label: c.name }))} />
      ) : (
        <RampLegend ramp={showInput ? 'elevation' : ramp} min={showInput ? 1200 : min} max={showInput ? 4200 : max} label={showInput ? 'Input: elevation (m)' : `Focal ${stat} (m)`} format={(x) => fmt(x, 0)} />
      )}
      {(stat === 'range' || stat === 'std') && <Callout tone="tip">A focal range or standard deviation of elevation measures how rugged the ground is around each cell. It picks out ridges and valley sides, and is flat on the valley floor and the high plateaus.</Callout>}
      {stat === 'majority' && size >= 9 && <Callout tone="tip">A large majority filter generalises the land cover map: small patches such as the villages and the narrow river disappear into whatever surrounds them.</Callout>}
    </Lab>
  );
}

// ---------------------------------------------------------------- zonal
const VALUE_LAYERS = [
  { value: 'dem', label: 'Elevation (m)', get: (v) => v.dem.data, d: 0 },
  { value: 'slope', label: 'Slope (°)', get: (v) => v.slope.data, d: 1 },
  { value: 'ndvi', label: 'NDVI', get: (v) => Float32Array.from(v.bands[3].data, (n, i) => (n - v.bands[2].data[i]) / (n + v.bands[2].data[i])), d: 2 },
];
const ZSTATS = ['mean', 'min', 'max', 'std'];
const PALETTE = ['#e11d48', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777'];

function ZonalLab() {
  const v = getValley();
  const [zoneLayer, setZoneLayer] = useState('landcover');
  const [valueLayer, setValueLayer] = useState('slope');
  const [stat, setStat] = useState('mean');
  const [view, setView] = useState('output');
  const [hover, setHover] = useState(null);
  const zones = useMemo(() => {
    if (zoneLayer === 'landcover') return { data: v.landcover.data, names: LANDCOVER.map((c) => c.name), colors: LANDCOVER.map((c) => c.color) };
    const data = new Uint8Array(N * N);
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        let best = 0;
        let bd = Infinity;
        v.villages.forEach((p, k) => {
          const d = Math.hypot(p.c - c - 0.5, p.r - r - 0.5);
          if (d < bd) (bd = d), (best = k);
        });
        data[r * N + c] = best;
      }
    return { data, names: v.villages.map((p) => p.name), colors: PALETTE };
  }, [zoneLayer, v]);
  const vl = VALUE_LAYERS.find((x) => x.value === valueLayer);
  const values = useMemo(() => vl.get(v), [vl, v]);
  const table = useMemo(() => {
    const acc = zones.names.map(() => ({ n: 0, sum: 0, sq: 0, min: Infinity, max: -Infinity }));
    for (let i = 0; i < N * N; i++) {
      const a = acc[zones.data[i]];
      const x = values[i];
      a.n++;
      a.sum += x;
      a.sq += x * x;
      a.min = Math.min(a.min, x);
      a.max = Math.max(a.max, x);
    }
    return acc
      .map((a, z) => {
        const mean = a.sum / a.n;
        return { key: z, z, name: zones.names[z], n: a.n, km2: (a.n * CELL * CELL) / 1e6, mean, min: a.min, max: a.max, std: Math.sqrt(Math.max(0, a.sq / a.n - mean * mean)) };
      })
      .filter((row) => row.n > 0);
  }, [zones, values]);
  const byZone = useMemo(() => {
    const m = new Map(table.map((row) => [row.z, row[stat]]));
    return m;
  }, [table, stat]);
  const [lo, hi] = useMemo(() => {
    const xs = table.map((row) => row[stat]);
    return [Math.min(...xs), Math.max(...xs)];
  }, [table, stat]);
  const ramp = valueLayer === 'ndvi' ? 'greens' : valueLayer === 'slope' ? 'oranges' : 'elevation';
  const color = (i) => {
    const z = zones.data[i];
    let rgb;
    if (view === 'zones') rgb = hexToRgb(zones.colors[z % zones.colors.length]);
    else if (view === 'values') {
      const s = VALUE_LAYERS.find((x) => x.value === valueLayer);
      const r = s.value === 'dem' ? [1200, 4200] : s.value === 'slope' ? [0, 50] : [-0.2, 0.8];
      rgb = scale(values[i], r[0], r[1], ramp);
    } else rgb = scale(byZone.get(z), lo, hi, ramp);
    if (hover != null && z !== hover) return rgb.map((x) => x * 0.35 + 160);
    return rgb;
  };
  return (
    <Lab
      aside={
        <>
          <Panel title="Zonal statistics">
            <div className="text-xs text-stone-600">Zones</div>
            <Segmented options={[{ value: 'landcover', label: 'Land cover' }, { value: 'village', label: 'Nearest village' }]} value={zoneLayer} onChange={setZoneLayer} />
            <div className="text-xs text-stone-600">Values</div>
            <Segmented options={VALUE_LAYERS.map((x) => ({ value: x.value, label: x.label }))} value={valueLayer} onChange={setValueLayer} wrap />
            <div className="text-xs text-stone-600">Statistic for the output map</div>
            <Segmented options={ZSTATS.map((s) => ({ value: s, label: s }))} value={stat} onChange={setStat} />
            <div className="text-xs text-stone-600">Map shows</div>
            <Segmented options={[{ value: 'zones', label: 'Zones' }, { value: 'values', label: 'Values' }, { value: 'output', label: 'Output' }]} value={view} onChange={setView} />
          </Panel>
        </>
      }
    >
      <Figure caption="Zonal statistics summarise one raster (the values) inside the zones of another. As a raster output, every cell of a zone gets the same number. Hover over a row to pick out its zone.">
        <ValleyMap color={color} deps={[view, zones, values, stat, hover]} />
      </Figure>
      {view === 'output' && <RampLegend ramp={ramp} min={lo} max={hi} label={`Zonal ${stat} of ${vl.label.toLowerCase()}`} format={(x) => fmt(x, vl.d)} />}
      {view === 'zones' && <CategoryLegend columns={3} items={zones.names.map((n, k) => ({ color: zones.colors[k % zones.colors.length], label: n }))} />}
      <div onMouseLeave={() => setHover(null)}>
        <MiniTable
          rows={table}
          highlight={(row) => row.z === hover}
          onRowClick={(row) => setHover(row.z === hover ? null : row.z)}
          columns={[
            { key: 'name', label: zoneLayer === 'landcover' ? 'land cover' : 'nearest village', render: (row) => <span onMouseEnter={() => setHover(row.z)}>{row.name}</span> },
            { key: 'km2', label: 'area km²', align: 'right', render: (row) => fmt(row.km2, 2) },
            ...ZSTATS.map((s) => ({ key: s, label: s, align: 'right', render: (row) => <span className={s === stat ? 'font-semibold' : ''}>{fmt(row[s], vl.d)}</span> })),
          ]}
        />
      </div>
    </Lab>
  );
}

export default function LocalFocalZonal() {
  const [tab, setTab] = useState('local');
  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { value: 'local', label: 'Local: cell by cell' },
          { value: 'focal', label: 'Focal: a moving window' },
          { value: 'zonal', label: 'Zonal: by zone' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'local' ? <LocalLab /> : tab === 'focal' ? <FocalLab /> : <ZonalLab />}
    </div>
  );
}
