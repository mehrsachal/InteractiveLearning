import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout, Formula, MiniTable } from '../../course/kit/ui';
import ValleyMap, { Places } from '../../course/valley/ValleyMap';
import { getValley, N } from '../../course/studyArea';
import { zoneOutline } from '../../course/zones';
import { getDistricts, equalInterval, quantileBreaks, jenksBreaks, stdDevBreaks, gvf, classCounts, classOf, schemeColors } from '../../course/cartography';
import { rampRgb, rgbToHex } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const VARIABLES = {
  density: { label: 'Population density', unit: 'people per km²', short: 'per km²', digits: 0, skewed: true },
  elev: { label: 'Mean elevation', unit: 'm', short: 'm', digits: 0 },
  forest: { label: 'Forest cover', unit: '% of the district', short: '%', digits: 0 },
};

const METHODS = [
  { value: 'equal', label: 'Equal interval' },
  { value: 'quantile', label: 'Quantile' },
  { value: 'jenks', label: 'Natural breaks' },
  { value: 'std', label: 'Standard deviation' },
  { value: 'none', label: 'Unclassed' },
];

const NOTES = {
  equal: 'Every class spans the same range of values. Easy to read and to compare between maps that share the same range, but skewed data pile into one or two classes and some classes may be empty.',
  quantile: 'Every class holds the same number of districts. The map always uses every colour, but very different values can share a class and nearly equal values can be split, and the class ranges are uneven.',
  jenks: 'Breaks go where they keep each class as uniform as possible (Fisher-Jenks: the smallest total squared deviation from the class means). Good for showing natural groups in one map; the breaks change with every dataset, so two maps are hard to compare.',
  std: 'Breaks at the mean plus or minus multiples of the standard deviation, with a diverging scheme: one hue below average, another above. Made for data that are roughly bell-shaped, and it shows how far each district lies from the mean.',
  none: 'No classes at all: each district gets its own shade on a continuous ramp (Tobler, 1973). Nothing is hidden by grouping, but readers cannot read a value back from the colour with much precision.',
};

function breaksFor(method, values, k, step) {
  if (method === 'equal') return equalInterval(values, k);
  if (method === 'quantile') return quantileBreaks(values, k);
  if (method === 'jenks') return jenksBreaks(values, k);
  if (method === 'std') return stdDevBreaks(values, step).breaks;
  return null;
}

function classColors(method, breaks, values) {
  const k = breaks.length - 1;
  if (method !== 'std') return schemeColors('oranges', k);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const m = classOf(mean, breaks);
  const span = Math.max(m, k - 1 - m, 1);
  // Blue below the mean, red above, white-ish for the class that holds the mean.
  return Array.from({ length: k }, (_, j) => rampRgb(0.5 - (0.42 * (j - m)) / span, 'rdbu'));
}

function useClassing(variable, method, k, step) {
  const D = getDistricts();
  return useMemo(() => {
    const values = D.list.map((d) => d[variable]);
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    if (method === 'none') return { values, lo, hi, breaks: null, colors: null, fit: 1 };
    const breaks = breaksFor(method, values, k, step);
    return { values, lo, hi, breaks, colors: classColors(method, breaks, values), fit: gvf(values, breaks), counts: classCounts(values, breaks) };
  }, [D, variable, method, k, step]);
}

function districtColor(C, value) {
  if (!C.breaks) return rampRgb(0.06 + (0.94 * (value - C.lo)) / (C.hi - C.lo || 1), 'oranges');
  return C.colors[classOf(value, C.breaks)];
}

function Strip({ C, log, digits, picked }) {
  const W = 600;
  const H = 120;
  const pad = 14;
  const tf = (x) => (log ? Math.log10(1 + Math.max(0, x)) : x);
  const lo = tf(C.lo);
  const hi = tf(C.hi);
  const X = (x) => pad + ((tf(x) - lo) / (hi - lo || 1)) * (W - 2 * pad);
  // Stack dots that would overlap.
  const sorted = C.values.map((v, k) => ({ v, k })).sort((a, b) => a.v - b.v);
  const placed = [];
  for (const d of sorted) {
    const x = X(d.v);
    let level = 0;
    while (placed.some((p) => p.level === level && Math.abs(p.x - x) < 8)) level++;
    placed.push({ ...d, x, level });
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <line x1={pad} x2={W - pad} y1={H - 30} y2={H - 30} stroke="#a8a29e" />
      {C.breaks &&
        C.breaks.slice(1, -1).map((b, j) => (
          <g key={j}>
            <line x1={X(b)} x2={X(b)} y1={6} y2={H - 24} stroke="#1c1917" strokeDasharray="3 3" />
            <text x={X(b)} y={H - 10} fontSize={10} textAnchor="middle" fill="#44403c">
              {fmt(b, digits)}
            </text>
          </g>
        ))}
      {placed.map((p) => (
        <circle
          key={p.k}
          cx={p.x}
          cy={H - 36 - p.level * 7}
          r={3.4}
          fill={rgbToHex(districtColor(C, p.v))}
          stroke={p.k === picked ? '#1c1917' : '#78716c'}
          strokeWidth={p.k === picked ? 2 : 0.6}
        />
      ))}
      <text x={pad} y={H - 10} fontSize={10} fill="#78716c">
        {fmt(C.lo, digits)}
      </text>
      <text x={W - pad} y={H - 10} fontSize={10} textAnchor="end" fill="#78716c">
        {fmt(C.hi, digits)}
      </text>
    </svg>
  );
}

function SmallMap({ variable, method, k, step, outline }) {
  const C = useClassing(variable, method, k, step);
  const D = getDistricts();
  const v = getValley();
  const color = (i) => {
    const z = D.zones.id[i];
    const c = districtColor(C, D.list[z][variable]);
    const h = 0.9 + 0.1 * v.hill.data[i];
    return c.map((x) => x * h);
  };
  return (
    <div>
      <ValleyMap color={color} deps={[C]} maxWidth={300}>
        <path d={outline} fill="none" stroke="#1c1917" strokeOpacity={0.35} strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
      </ValleyMap>
      <div className="text-xs text-stone-600 mt-1">
        <b>{METHODS.find((m) => m.value === method).label}</b>
        {C.breaks && `: fit ${fmt(C.fit, 2)}, classes of ${C.counts.join(', ')}`}
      </div>
    </div>
  );
}

export default function DataClassification() {
  const v = getValley();
  const D = getDistricts();
  const [variable, setVariable] = useState('density');
  const [method, setMethod] = useState('equal');
  const [k, setK] = useState(5);
  const [step, setStep] = useState(1);
  const [log, setLog] = useState(false);
  const [compare, setCompare] = useState(false);
  const [picked, setPicked] = useState(-1);

  const V = VARIABLES[variable];
  const C = useClassing(variable, method, k, step);
  const outline = useMemo(() => zoneOutline(D.zones), [D]);

  const color = (i) => {
    const z = D.zones.id[i];
    const c = districtColor(C, D.list[z][variable]);
    const h = 0.88 + 0.12 * v.hill.data[i];
    return c.map((x) => x * h);
  };
  const onCell = (c, r) => setPicked(D.zones.id[Math.floor(r) * N + Math.floor(c)]);
  const pd = picked >= 0 ? D.list[picked] : null;

  const n = C.values.length;
  const mean = C.values.reduce((a, b) => a + b, 0) / n;
  const median = [...C.values].sort((a, b) => a - b)[Math.floor(n / 2)];
  const biggest = C.counts ? Math.max(...C.counts) : 0;
  const empty = C.counts ? C.counts.filter((x) => x === 0).length : 0;

  const skew = useMemo(() => {
    const vals = D.list.map((d) => d.density);
    const q = quantileBreaks(vals, k);
    return {
      equal: classCounts(vals, equalInterval(vals, k))[0],
      jenks: Math.max(...classCounts(vals, jenksBreaks(vals, k))),
      qLow: Math.min(...vals.filter((x) => x >= q[k - 1])),
    };
  }, [D, k]);

  const legendRows = C.breaks
    ? C.colors.map((col, j) => ({
        key: j,
        swatch: col,
        range: `${fmt(C.breaks[j], V.digits)} to ${j === C.colors.length - 1 ? '' : 'under '}${fmt(C.breaks[j + 1], V.digits)}`,
        count: C.counts[j],
      }))
    : [];

  return (
    <Lab
      aside={
        <>
          <Panel title="Data for 60 districts">
            <Segmented options={Object.entries(VARIABLES).map(([value, x]) => ({ value, label: x.label }))} value={variable} onChange={setVariable} wrap />
          </Panel>
          <Panel title="Classification">
            <Segmented options={METHODS} value={method} onChange={setMethod} wrap />
            {method === 'std' ? (
              <Segmented
                options={[
                  { value: 1, label: '1 standard deviation' },
                  { value: 0.5, label: '½ standard deviation' },
                ]}
                value={step}
                onChange={setStep}
              />
            ) : (
              method !== 'none' && <Slider label="Number of classes" value={k} min={3} max={7} onChange={(x) => setK(Math.round(x))} />
            )}
            <Toggle label="Show all four methods side by side" checked={compare} onChange={setCompare} />
          </Panel>
          <StatGrid>
            <Stat label="Goodness of variance fit" value={C.breaks ? fmt(C.fit, 2) : 'n/a'} hint="1 means every class is uniform" tone="accent" />
            <Stat label="Largest class" value={C.breaks ? `${biggest} of ${n}` : 'n/a'} hint={empty ? `${empty} empty class${empty > 1 ? 'es' : ''}` : 'no empty classes'} tone={C.breaks && biggest > n / 2 ? 'bad' : 'neutral'} />
            <Stat label="Mean" value={`${fmt(mean, V.digits)} ${V.short}`} />
            <Stat label="Median" value={`${fmt(median, V.digits)} ${V.short}`} hint={V.skewed ? 'far below the mean: skewed data' : undefined} />
          </StatGrid>
          {pd && (
            <Panel title={`District ${pd.id}`}>
              <div className="text-sm text-stone-700">
                {V.label}: <b>{fmt(pd[variable], V.digits)}</b> {V.unit}
                {C.breaks && <> (class {classOf(pd[variable], C.breaks) + 1} of {C.breaks.length - 1})</>}
              </div>
            </Panel>
          )}
        </>
      }
    >
      {compare ? (
        <div className="grid grid-cols-2 gap-3">
          {['equal', 'quantile', 'jenks', 'std'].map((m) => (
            <SmallMap key={m} variable={variable} method={m} k={k} step={1} outline={outline} />
          ))}
        </div>
      ) : (
        <Figure caption={`${V.label} (${V.unit}) for 60 districts. Click a district to read its value.`}>
          <ValleyMap color={color} deps={[C, variable]} onCell={onCell}>
            <g pointerEvents="none">
              <path d={outline} fill="none" stroke="#1c1917" strokeOpacity={0.35} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
              {pd && <circle cx={pd.center[0]} cy={pd.center[1]} r={2} fill="none" stroke="#1c1917" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
              <Places />
            </g>
          </ValleyMap>
        </Figure>
      )}
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-semibold text-stone-600">Every district on a number line, with the class breaks</div>
          <Toggle label="Log scale" checked={log} onChange={setLog} />
        </div>
        <Strip C={C} log={log} digits={V.digits} picked={picked} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 items-start">
        {C.breaks ? (
          <MiniTable
            columns={[
              { key: 'swatch', label: '', render: (r) => <span className="inline-block w-4 h-3 rounded-sm border border-black/10" style={{ background: rgbToHex(r.swatch) }} /> },
              { key: 'range', label: `Class (${V.short})` },
              { key: 'count', label: 'Districts', align: 'right' },
            ]}
            rows={legendRows}
            highlight={(r) => pd && C.breaks && classOf(pd[variable], C.breaks) === r.key}
          />
        ) : (
          <div className="text-xs text-stone-600">Each district has its own shade between the lightest ({fmt(C.lo, V.digits)}) and the darkest ({fmt(C.hi, V.digits)}).</div>
        )}
        <Callout tone="info" title={METHODS.find((m) => m.value === method).label}>
          {NOTES[method]}
        </Callout>
      </div>
      {variable === 'density' && method !== 'none' && (
        <Callout tone="warn" title="Skewed data have no perfect classes">
          Half the districts have fewer than {fmt(median, 0)} people per km², but the town districts have thousands. With {k} classes, equal intervals put {skew.equal} of 60 districts in the first class. Quantiles use every colour but lump {fmt(skew.qLow, 0)} and {fmt(C.hi, 0)} people per km² into the same top class. Natural breaks score the best fit, yet still leave {skew.jenks} districts in one pale class. Mapmakers often turn to geometric or logarithmic breaks for data like these; try the log scale above to see why.
        </Callout>
      )}
      <Formula>{'GVF = 1 − (sum of squared deviations from each class mean) ÷ (sum of squared deviations from the overall mean)'}</Formula>
    </Lab>
  );
}
