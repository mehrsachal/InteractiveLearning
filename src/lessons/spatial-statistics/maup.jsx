import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Callout, Button, RampLegend } from '../../course/kit/ui';
import ValleyMap, { Places } from '../../course/valley/ValleyMap';
import { getValley, N, CELL } from '../../course/studyArea';
import { getValleyLayers } from '../../course/valleyLayers';
import { gridZones, hexZones, voronoiZones, zoneOutline, zoneMean, zoneSum } from '../../course/zones';
import { linearFit } from '../../course/kit/interp';
import { rampRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const SIZES = [5, 10, 20, 30, 40]; // cells: 0.5 to 4 km
const km = (cells) => (cells * CELL) / 1000;

const PAIRS = {
  people: {
    label: 'People and cropland',
    x: { label: 'Cropland share', unit: '%' },
    y: { label: 'People per km²', unit: '' },
    map: 'y',
    ramp: 'oranges',
  },
  forest: {
    label: 'Slope and forest',
    x: { label: 'Mean slope', unit: '°' },
    y: { label: 'Forest share', unit: '%' },
    map: 'y',
    ramp: 'greens',
  },
};

let layers = null;
function cellLayers() {
  if (layers) return layers;
  const v = getValley();
  layers = {
    crop: Float32Array.from(v.landcover.data, (x) => (x === 2 ? 100 : 0)),
    forest: Float32Array.from(v.landcover.data, (x) => (x === 3 ? 100 : 0)),
    slope: v.slope.data,
    households: getValleyLayers().households,
  };
  return layers;
}

function makeZones(shape, size, ox, oy, seed) {
  if (shape === 'squares') return gridZones(size, ox, oy);
  if (shape === 'hexagons') return hexZones(size, ox, oy);
  return voronoiZones(Math.round((N * N) / (size * size)), seed);
}

function measure(z, pair) {
  const L = cellLayers();
  let x;
  let y;
  if (pair === 'people') {
    x = zoneMean(z, L.crop);
    y = zoneSum(z, L.households, 'pop').map((p, k) => p / ((z.cells[k] * CELL * CELL) / 1e6));
  } else {
    x = zoneMean(z, L.slope);
    y = zoneMean(z, L.forest);
  }
  const f = linearFit(x, y);
  const r = Math.sign(f.b) * Math.sqrt(f.r2);
  return { x, y, fit: f, r };
}

function Scatter({ m, pair }) {
  const P = PAIRS[pair];
  const W = 300;
  const H = 220;
  const L = 44;
  const xmax = Math.max(...m.x) * 1.05 || 1;
  const ymax = Math.max(...m.y) * 1.05 || 1;
  const sx = (v) => L + (v / xmax) * (W - L - 10);
  const sy = (v) => H - 30 - (v / ymax) * (H - 40);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <rect x={L} y={10} width={W - L - 10} height={H - 40} fill="#fafaf9" stroke="#e7e5e4" />
      {m.x.map((xv, k) => (
        <circle key={k} cx={sx(xv)} cy={sy(m.y[k])} r={m.x.length > 200 ? 1.6 : 3} fill="#44403c" fillOpacity={0.5} />
      ))}
      <line x1={sx(0)} y1={sy(Math.max(0, m.fit.a))} x2={sx(xmax)} y2={sy(Math.max(0, Math.min(ymax, m.fit.a + m.fit.b * xmax)))} stroke="#7c3aed" strokeWidth={2} />
      <text x={(W + L) / 2} y={H - 8} fontSize={10} textAnchor="middle" fill="#44403c">
        {P.x.label} ({P.x.unit})
      </text>
      <text x={12} y={(H - 30) / 2} fontSize={10} textAnchor="middle" fill="#44403c" transform={`rotate(-90 12 ${(H - 30) / 2})`}>
        {P.y.label}
      </text>
      <text x={L} y={H - 18} fontSize={9} fill="#78716c">
        0
      </text>
      <text x={W - 10} y={H - 18} fontSize={9} textAnchor="end" fill="#78716c">
        {fmt(xmax, 0)}
      </text>
      <text x={L - 3} y={16} fontSize={9} textAnchor="end" fill="#78716c">
        {fmt(ymax, 0)}
      </text>
    </svg>
  );
}

function ScaleChart({ curves, size, r }) {
  const W = 300;
  const H = 160;
  const L = 34;
  const sx = (s) => L + ((s - 5) / 35) * (W - L - 12);
  const sy = (v) => 12 + ((1 - v) / 2) * (H - 40);
  const colors = { squares: '#0f766e', hexagons: '#b45309', districts: '#7c3aed' };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {[-1, -0.5, 0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={L} x2={W - 12} y1={sy(t)} y2={sy(t)} stroke={t === 0 ? '#a8a29e' : '#eeeceb'} />
          <text x={L - 4} y={sy(t) + 3} fontSize={9} textAnchor="end" fill="#57534e">
            {t}
          </text>
        </g>
      ))}
      {SIZES.map((s) => (
        <text key={s} x={sx(s)} y={H - 14} fontSize={9} textAnchor="middle" fill="#57534e">
          {fmt(km(s), 1)} km
        </text>
      ))}
      {Object.entries(curves).map(([shape, rs]) => (
        <g key={shape}>
          <path d={rs.map((v, k) => `${k ? 'L' : 'M'}${sx(SIZES[k])},${sy(v)}`).join('')} fill="none" stroke={colors[shape]} strokeWidth={1.8} />
          {rs.map((v, k) => (
            <circle key={k} cx={sx(SIZES[k])} cy={sy(v)} r={2.2} fill={colors[shape]} />
          ))}
        </g>
      ))}
      <circle cx={sx(size)} cy={sy(r)} r={5} fill="none" stroke="#dc2626" strokeWidth={2} />
      {Object.keys(curves).map((shape, k) => (
        <text key={shape} x={L + 4 + k * 70} y={H - 2} fontSize={9} fill={colors[shape]}>
          {shape}
        </text>
      ))}
    </svg>
  );
}

function Strip({ values, current }) {
  const W = 300;
  const H = 46;
  const sx = (v) => 12 + ((v + 1) / 2) * (W - 24);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <line x1={sx(-1)} x2={sx(1)} y1={20} y2={20} stroke="#d6d3d1" />
      <rect x={sx(lo)} y={13} width={Math.max(1, sx(hi) - sx(lo))} height={14} fill="#e7e5e4" rx={3} />
      {values.map((v, k) => (
        <circle key={k} cx={sx(v)} cy={20} r={3} fill="#57534e" fillOpacity={0.6} />
      ))}
      <circle cx={sx(current)} cy={20} r={5} fill="none" stroke="#dc2626" strokeWidth={2} />
      {[-1, 0, 1].map((t) => (
        <text key={t} x={sx(t)} y={42} fontSize={9} textAnchor="middle" fill="#57534e">
          r = {t}
        </text>
      ))}
    </svg>
  );
}

export default function Maup() {
  const v = getValley();
  const [pair, setPair] = useState('people');
  const [shape, setShape] = useState('squares');
  const [size, setSize] = useState(20);
  const [ox, setOx] = useState(0);
  const [oy, setOy] = useState(0);
  const [seed, setSeed] = useState(3);
  const P = PAIRS[pair];
  const z = useMemo(() => makeZones(shape, size, ox, oy, seed), [shape, size, ox, oy, seed]);
  const outline = useMemo(() => zoneOutline(z), [z]);
  const m = useMemo(() => measure(z, pair), [z, pair]);
  const curves = useMemo(() => {
    const out = {};
    for (const s of ['squares', 'hexagons', 'districts']) out[s] = SIZES.map((sz) => measure(makeZones(s, sz, 0, 0, 3), pair).r);
    return out;
  }, [pair]);
  const zoning = useMemo(() => {
    const rs = [];
    for (let k = 0; k < 16; k++) {
      const zz = shape === 'districts' ? makeZones(shape, size, 0, 0, 100 + k) : makeZones(shape, size, ((k % 4) * size) / 4, (Math.floor(k / 4) * size) / 4, 0);
      rs.push(measure(zz, pair).r);
    }
    return rs;
  }, [shape, size, pair]);
  const mapVals = m[P.map];
  const vmax = Math.max(...mapVals.filter(Number.isFinite));
  const top = mapVals.indexOf(vmax);
  const color = (i) => {
    const k = z.id[i];
    if (k < 0) return [245, 245, 244];
    const h = 0.85 + 0.15 * v.hill.data[i];
    const t = pair === 'people' ? Math.sqrt(mapVals[k] / (vmax || 1)) : mapVals[k] / 100;
    const rgb = rampRgb(0.04 + 0.92 * t, P.ramp);
    return rgb.map((c) => c * h);
  };
  const changeSize = (s) => {
    setSize(s);
    setOx(0);
    setOy(0);
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Variables">
            <Segmented options={Object.entries(PAIRS).map(([value, p]) => ({ value, label: p.label }))} value={pair} onChange={setPair} />
          </Panel>
          <Panel title="Zones">
            <Segmented
              options={[
                { value: 'squares', label: 'Squares' },
                { value: 'hexagons', label: 'Hexagons' },
                { value: 'districts', label: 'Districts' },
              ]}
              value={shape}
              onChange={setShape}
            />
            <div className="text-xs text-stone-500">Zone size (the scale effect)</div>
            <Segmented options={SIZES.map((s) => ({ value: s, label: `${fmt(km(s), 1)} km` }))} value={size} onChange={changeSize} wrap />
            <div className="text-xs text-stone-500">Zone boundaries at the same size (the zoning effect)</div>
            {shape === 'districts' ? (
              <Button onClick={() => setSeed(seed + 1)}>Redraw the districts</Button>
            ) : (
              <>
                <Slider label="Shift east" value={ox} min={0} max={size - 1} onChange={(x) => setOx(Math.round(x))} format={(c) => `${fmt(km(Math.round(c)) * 1000, 0)} m`} />
                <Slider label="Shift south" value={oy} min={0} max={size - 1} onChange={(x) => setOy(Math.round(x))} format={(c) => `${fmt(km(Math.round(c)) * 1000, 0)} m`} />
              </>
            )}
          </Panel>
          <StatGrid cols={2}>
            <Stat label="Zones" value={z.count} />
            <Stat label="Correlation r" value={fmt(m.r, 2)} hint={`${P.x.label.toLowerCase()} against ${P.y.label.toLowerCase()}`} tone="accent" />
            <Stat label={pair === 'people' ? 'Densest zone' : 'Most forested zone'} value={pair === 'people' ? `${fmt(vmax, 0)} per km²` : `${fmt(vmax, 0)}%`} />
            <Stat label="Same data, other boundaries" value={`r ${fmt(Math.min(...zoning), 2)} to ${fmt(Math.max(...zoning), 2)}`} hint="16 versions of this zoning" />
          </StatGrid>
        </>
      }
    >
      <Figure caption={`${P.y.label} for each zone. The outlined zone has the highest value. The data never change, only the boundaries used to add them up.`}>
        <ValleyMap color={color} deps={[z, pair]}>
          <g pointerEvents="none">
            <path d={outline} fill="none" stroke="#1c1917" strokeOpacity={0.4} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
            {top >= 0 && <circle cx={z.centers[top][0]} cy={z.centers[top][1]} r={Math.max(2, size * 0.45)} fill="none" stroke="#dc2626" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
            <Places />
          </g>
        </ValleyMap>
        <RampLegend ramp={P.ramp} min={0} max={Math.round(vmax)} label={P.y.label} format={(t) => `${t}${P.y.unit}`} />
      </Figure>
      <div className="grid gap-4 sm:grid-cols-2 items-start">
        <div>
          <div className="text-xs font-semibold text-stone-600 mb-1">One point per zone</div>
          <Scatter m={m} pair={pair} />
        </div>
        <div className="space-y-3">
          <div>
            <div className="text-xs font-semibold text-stone-600 mb-1">Scale effect: r for each zone size</div>
            <ScaleChart curves={curves} size={size} r={m.r} />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-600 mb-1">Zoning effect: r for 16 versions at {fmt(km(size), 1)} km</div>
            <Strip values={zoning} current={m.r} />
          </div>
        </div>
      </div>
      <Callout tone="warn" title="The ecological fallacy">
        {pair === 'people'
          ? 'With large zones, the zones with more cropland have more people. That does not mean people live on their fields: almost every cropland cell has no household on it. Reading a zone-level relationship as true for each place or person inside the zones is the ecological fallacy.'
          : 'With 3 to 4 km zones, steeper zones have clearly less forest, yet cell by cell slope and forest are almost unrelated (r of about 0.04). Reading a zone-level relationship as true for each place inside the zones is the ecological fallacy.'}
      </Callout>
    </Lab>
  );
}
