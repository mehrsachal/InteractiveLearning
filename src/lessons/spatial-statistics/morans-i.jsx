import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Stat, StatGrid, Callout, Toggle, Button, RampLegend, CategoryLegend, Formula } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { getValley, N } from '../../course/studyArea';
import { getValleyLayers } from '../../course/valleyLayers';
import { gridZones, hexZones, zoneOutline, zoneNeighbours, distanceNeighbours, zoneMean, zoneSum, moransI, moransPermutations, localMoran, standardise, spatialLag, shuffle, fdrSignificant } from '../../course/zones';
import { mulberry32 } from '../../course/kit/rng';
import { rampRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const VARIABLES = [
  { value: 'elev', label: 'Mean elevation' },
  { value: 'forest', label: 'Forest share' },
  { value: 'people', label: 'People' },
  { value: 'checker', label: 'Checkerboard' },
  { value: 'random', label: 'Shuffled' },
];

const LISA = {
  HH: { label: 'High among high (hot cluster)', color: [220, 38, 38] },
  LL: { label: 'Low among low (cold cluster)', color: [37, 99, 235] },
  HL: { label: 'High among low (outlier)', color: [249, 168, 212] },
  LH: { label: 'Low among high (outlier)', color: [147, 197, 253] },
  ns: { label: 'Not significant', color: [231, 229, 228] },
};
const hex = (rgb) => `#${rgb.map((k) => k.toString(16).padStart(2, '0')).join('')}`;

function useZoneData(zoning, size, variable, seed) {
  const v = getValley();
  return useMemo(() => {
    const z = zoning === 'squares' ? gridZones(size) : hexZones(size);
    const forest = Float32Array.from(v.landcover.data, (x) => (x === 3 ? 1 : 0));
    let x;
    if (variable === 'elev' || variable === 'random') x = zoneMean(z, v.dem.data);
    else if (variable === 'forest') x = zoneMean(z, forest).map((f) => f * 100);
    else if (variable === 'people') x = zoneSum(z, getValleyLayers().households, 'pop');
    else x = z.centers.map(([cx, cy]) => ((Math.floor(cx / size) + Math.floor(cy / size)) % 2 ? 100 : 0));
    if (variable === 'random') x = shuffle(x, mulberry32(seed));
    return { z, x, outline: zoneOutline(z) };
  }, [zoning, size, variable, seed, v]);
}

const UNITS = { elev: ' m', forest: '%', people: ' people', checker: '', random: ' m' };

function Scatter({ zs, lag, I, pick, onPick }) {
  const W = 300;
  const H = 300;
  const lim = Math.max(2.5, ...zs.map(Math.abs), ...lag.map(Math.abs)) * 1.05;
  const s = (v) => W / 2 + (v / lim) * (W / 2 - 16);
  const sy = (v) => H / 2 - (v / lim) * (H / 2 - 16);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xs">
      <rect x={0} y={0} width={W} height={H} fill="#fafaf9" stroke="#e7e5e4" />
      <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#d6d3d1" />
      <line x1={W / 2} x2={W / 2} y1={0} y2={H} stroke="#d6d3d1" />
      <text x={W - 6} y={14} fontSize={11} textAnchor="end" fill="#dc2626" fontWeight={700}>
        HH
      </text>
      <text x={6} y={H - 6} fontSize={11} fill="#2563eb" fontWeight={700}>
        LL
      </text>
      <text x={W - 6} y={H - 6} fontSize={11} textAnchor="end" fill="#db2777" fontWeight={700}>
        HL
      </text>
      <text x={6} y={14} fontSize={11} fill="#3b82f6" fontWeight={700}>
        LH
      </text>
      {zs.map((zi, i) => (
        <circle key={i} cx={s(zi)} cy={sy(lag[i])} r={i === pick ? 5.5 : 3} fill={i === pick ? '#f59e0b' : '#44403c'} fillOpacity={i === pick ? 1 : 0.55} stroke={i === pick ? '#111827' : 'none'} onClick={() => onPick(i)} className="cursor-pointer" />
      ))}
      <line x1={s(-lim)} y1={sy(-lim * I)} x2={s(lim)} y2={sy(lim * I)} stroke="#7c3aed" strokeWidth={2} />
      <text x={W / 2 + 4} y={H - 20} fontSize={10} fill="#44403c">
        value (standardised) →
      </text>
      <text x={W / 2 - 6} y={26} fontSize={10} fill="#44403c" textAnchor="end">
        ↑ neighbours’ average
      </text>
    </svg>
  );
}

function Histogram({ values, observed }) {
  const W = 320;
  const H = 120;
  const lo = Math.min(...values, observed, -0.2);
  const hi = Math.max(...values, observed, 0.2);
  const nb = 24;
  const bins = new Array(nb).fill(0);
  for (const v of values) bins[Math.min(nb - 1, Math.floor(((v - lo) / (hi - lo)) * nb))]++;
  const top = Math.max(...bins);
  const sx = (v) => 10 + ((v - lo) / (hi - lo)) * (W - 20);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {bins.map((b, k) => (
        <rect key={k} x={10 + (k / nb) * (W - 20) + 1} y={H - 24 - (b / top) * (H - 36)} width={(W - 20) / nb - 2} height={(b / top) * (H - 36)} fill="#a8a29e" />
      ))}
      <line x1={sx(0)} x2={sx(0)} y1={8} y2={H - 24} stroke="#78716c" strokeDasharray="3 2" />
      <line x1={sx(observed)} x2={sx(observed)} y1={8} y2={H - 24} stroke="#7c3aed" strokeWidth={2.5} />
      <text x={sx(observed)} y={H - 8} fontSize={10} textAnchor="middle" fill="#7c3aed">
        I = {fmt(observed, 3)}
      </text>
    </svg>
  );
}

export default function MoransI() {
  const v = getValley();
  const [tab, setTab] = useState('global');
  const [zoning, setZoning] = useState('squares');
  const [size, setSize] = useState(10);
  const [variable, setVariable] = useState('elev');
  const [rule, setRule] = useState('queen');
  const [seed, setSeed] = useState(1);
  const [pick, setPick] = useState(-1);
  const [alpha, setAlpha] = useState(0.05);
  const [fdr, setFdr] = useState(false);
  const { z, x, outline } = useZoneData(zoning, size, variable, seed);
  const nb = useMemo(() => (rule === 'distance' ? distanceNeighbours(z.centers, size * 1.5) : zoneNeighbours(z, rule)), [z, rule, size]);
  const I = useMemo(() => moransI(x, nb), [x, nb]);
  const perms = useMemo(() => moransPermutations(x, nb, 199), [x, nb]);
  const zs = useMemo(() => standardise(x), [x]);
  const lag = useMemo(() => spatialLag(zs, nb), [zs, nb]);
  const lisa = useMemo(() => (tab === 'local' ? localMoran(x, nb, 199) : null), [tab, x, nb]);
  const sig = useMemo(() => {
    if (!lisa) return null;
    return fdr ? fdrSignificant(lisa.map((l) => l.p), alpha) : lisa.map((l) => l.p <= alpha);
  }, [lisa, fdr, alpha]);

  const n = x.length;
  const EI = -1 / (n - 1);
  const pm = perms.reduce((a, b) => a + b, 0) / perms.length;
  const psd = Math.sqrt(perms.reduce((a, b) => a + (b - pm) ** 2, 0) / perms.length) || 1;
  const extreme = perms.filter((p) => (I >= pm ? p >= I : p <= I)).length;
  const pseudoP = (extreme + 1) / (perms.length + 1);
  const xmin = Math.min(...x);
  const xmax = Math.max(...x);
  const avgNb = nb.reduce((s, l) => s + l.length, 0) / n;

  const picked = pick >= 0 && pick < n ? pick : -1;
  const color = (i) => {
    const k = z.id[i];
    if (k < 0) return [245, 245, 244];
    const h = 0.85 + 0.15 * v.hill.data[i];
    let rgb;
    if (tab === 'local') rgb = sig[k] ? LISA[lisa[k].quad].color : LISA.ns.color;
    else rgb = rampRgb(xmax > xmin ? (x[k] - xmin) / (xmax - xmin) : 0.5, variable === 'people' ? 'oranges' : variable === 'forest' ? 'greens' : 'viridis');
    if (picked >= 0 && k !== picked && !nb[picked].includes(k)) rgb = rgb.map((c) => c * 0.75 + 255 * 0.25);
    return rgb.map((c) => c * h);
  };
  const counts = lisa ? Object.keys(LISA).map((q) => ({ q, n: q === 'ns' ? sig.filter((s) => !s).length : lisa.filter((l, i) => sig[i] && l.quad === q).length })) : [];

  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { value: 'global', label: 'Global Moran’s I' },
          { value: 'local', label: 'Local Moran (LISA)' },
        ]}
        value={tab}
        onChange={setTab}
      />
      <Lab
        aside={
          <>
            <Panel title="Data">
              <Segmented options={VARIABLES} value={variable} onChange={(val) => {
                  setVariable(val);
                  setPick(-1);
                }} wrap />
              {variable === 'random' && <Button onClick={() => setSeed(seed + 1)}>Shuffle again</Button>}
              <Segmented
                options={[
                  { value: 'squares', label: 'Squares' },
                  { value: 'hexagons', label: 'Hexagons' },
                ]}
                value={zoning}
                onChange={(val) => {
                  setZoning(val);
                  setPick(-1);
                }}
              />
              <Segmented
                options={[
                  { value: 10, label: '1 km zones' },
                  { value: 20, label: '2 km zones' },
                ]}
                value={size}
                onChange={(val) => {
                  setSize(val);
                  setPick(-1);
                }}
              />
            </Panel>
            <Panel title="Who counts as a neighbour?">
              <Segmented
                options={[
                  { value: 'rook', label: 'Rook (edges)' },
                  { value: 'queen', label: 'Queen (edges and corners)' },
                  { value: 'distance', label: `Within ${fmt(size * 0.15, 1)} km` },
                ]}
                value={rule}
                onChange={setRule}
                wrap
              />
              <div className="text-xs text-stone-500">
                {n} zones, {fmt(avgNb, 1)} neighbours on average. Click a zone to see its neighbours.
              </div>
            </Panel>
            {tab === 'global' ? (
              <>
                <StatGrid cols={2}>
                  <Stat label="Moran’s I" value={fmt(I, 3)} hint={I > EI + 2 * psd ? 'positive autocorrelation' : I < EI - 2 * psd ? 'negative autocorrelation' : 'no clear pattern'} tone="accent" />
                  <Stat label="Expected if random" value={fmt(EI, 3)} hint="−1 ÷ (n − 1)" />
                  <Stat label="Pseudo p-value" value={fmt(pseudoP, 3)} hint="199 random shuffles" />
                  <Stat label="z (from shuffles)" value={fmt((I - pm) / psd, 1)} />
                </StatGrid>
                <Panel title="Moran’s I of 199 shuffled maps">
                  <Histogram values={perms} observed={I} />
                </Panel>
              </>
            ) : (
              <Panel title="Significance">
                <Segmented
                  options={[
                    { value: 0.05, label: 'p ≤ 0.05' },
                    { value: 0.01, label: 'p ≤ 0.01' },
                  ]}
                  value={alpha}
                  onChange={setAlpha}
                />
                <Toggle label="Correct for many tests (FDR)" checked={fdr} onChange={setFdr} hint={`${n} zones are tested at once, so some will pass by luck`} />
                <CategoryLegend items={counts.map(({ q, n: c }) => ({ label: `${LISA[q].label}: ${c}`, color: hex(LISA[q].color) }))} />
              </Panel>
            )}
          </>
        }
      >
        <Figure caption={tab === 'global' ? 'Each zone shaded by its value. The scatterplot sets each zone’s value against the average of its neighbours; the slope of the purple line is Moran’s I.' : 'Local Moran’s I for each zone: is it surrounded by similar values (a cluster) or by different ones (an outlier), more than chance would explain?'}>
          <ValleyMap color={color} deps={[x, tab, sig, picked, nb]} onCell={(c, r) => setPick(z.id[r * N + c])}>
            <g pointerEvents="none">
              <path d={outline} fill="none" stroke="#1c1917" strokeOpacity={0.35} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
              {picked >= 0 &&
                nb[picked].map((j) => <line key={j} x1={z.centers[picked][0]} y1={z.centers[picked][1]} x2={z.centers[j][0]} y2={z.centers[j][1]} stroke="#111827" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />)}
              {picked >= 0 && <circle cx={z.centers[picked][0]} cy={z.centers[picked][1]} r={1.5} fill="#f59e0b" stroke="#111827" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />}
            </g>
          </ValleyMap>
          {tab === 'global' && <RampLegend ramp={variable === 'people' ? 'oranges' : variable === 'forest' ? 'greens' : 'viridis'} min={xmin} max={xmax} format={(t) => `${fmt(t, 0)}${UNITS[variable]}`} />}
        </Figure>
        <div className="grid gap-4 sm:grid-cols-2 items-start">
          <Scatter zs={zs} lag={lag} I={I} pick={picked} onPick={setPick} />
          <div className="space-y-2 text-sm text-stone-700">
            {picked >= 0 ? (
              <p>
                This zone: {fmt(x[picked], 0)}
                {UNITS[variable]}, {fmt(zs[picked], 2)} standard deviations from the mean. Its {nb[picked].length} neighbours average {fmt(lag[picked], 2)}.
                {lisa && ` Local I = ${fmt(lisa[picked].Ii, 2)}, pseudo p = ${fmt(lisa[picked].p, 3)}.`}
              </p>
            ) : (
              <p>Click a zone on the map or a point on the scatterplot.</p>
            )}
            {variable === 'checker' && rule !== 'rook' && zoning === 'squares' && (
              <Callout tone="info">Under the queen rule each square also touches four diagonal squares of its own colour, which cancels most of the contrast. Switch to rook to see a perfect −1.</Callout>
            )}
            {variable === 'random' && <Callout tone="info">Shuffling keeps exactly the same values but throws away their arrangement. I falls to about −1 ÷ (n − 1), close to 0. This is how the permutation test builds its reference distribution.</Callout>}
            {tab === 'local' && !fdr && <Callout tone="warn">With {n} separate tests at p ≤ {alpha}, about {fmt(n * alpha, 0)} zones would look significant even on random data. Turn on the FDR correction to be stricter.</Callout>}
          </div>
        </div>
        {tab === 'global' && <Formula>I = (n ÷ ΣΣ wᵢⱼ) × ΣΣ wᵢⱼ (xᵢ − x̄)(xⱼ − x̄) ÷ Σ (xᵢ − x̄)²</Formula>}
      </Lab>
    </div>
  );
}
