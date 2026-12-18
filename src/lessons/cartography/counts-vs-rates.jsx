import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Stat, StatGrid, Callout, Formula, MiniTable } from '../../course/kit/ui';
import ValleyMap, { Places } from '../../course/valley/ValleyMap';
import { getValley, N } from '../../course/studyArea';
import { zoneOutline } from '../../course/zones';
import { getDistricts, jenksBreaks, classOf, schemeColors } from '../../course/cartography';
import { pearson } from '../../course/imagery';
import { rgbToHex } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const COUNT = 20;
const SEED = 12;

const MEASURES = {
  forest: {
    label: 'Forest',
    count: { name: 'Forest area', unit: 'km²', digits: 1, get: (d) => (d.forest * d.area) / 100 },
    rate: { name: 'Forest share', unit: '% of the district', digits: 0, get: (d) => d.forest },
    by: 'the district area',
  },
  people: {
    label: 'People',
    count: { name: 'Population', unit: 'people', digits: 0, get: (d) => d.pop },
    rate: { name: 'Population density', unit: 'people per km²', digits: 0, get: (d) => d.density },
    by: 'the district area',
  },
  wells: {
    label: 'Water points',
    count: { name: 'Water points', unit: 'water points', digits: 0, get: (d) => d.wells },
    rate: { name: 'Water points per 1,000 people', unit: 'per 1,000 people', digits: 1, get: (d) => (d.pop > 0 ? (1000 * d.wells) / d.pop : NaN) },
    by: 'the population',
  },
  broken: {
    label: 'Broken water points',
    count: { name: 'Broken water points', unit: 'broken', digits: 0, get: (d) => d.broken },
    rate: { name: 'Share of water points broken', unit: '% of water points', digits: 0, get: (d) => (d.wells > 0 ? (100 * d.broken) / d.wells : NaN) },
    by: 'the number of water points',
  },
};

const SCALING = [
  { value: 'area', label: 'Area in proportion' },
  { value: 'radius', label: 'Radius in proportion' },
  { value: 'flannery', label: 'Flannery\u2019s compensation' },
];

const RMAX = 7; // cells, for the largest value

function radius(v, vmax, scaling) {
  const t = Math.max(0, v) / (vmax || 1);
  if (scaling === 'radius') return RMAX * t;
  if (scaling === 'flannery') return RMAX * t ** 0.5716;
  return RMAX * Math.sqrt(t);
}

function verdict(rep, symbol, m) {
  if (rep === 'count' && symbol === 'choropleth')
    return ['bad', 'Counts on a choropleth', `Shading areas by a total makes big districts look important just because they are big: a large district can have a lot of forest and still be mostly bare. Either divide by ${m.by} to get a rate, or show the totals with symbols.`];
  if (rep === 'count' && symbol === 'circles')
    return ['tip', 'Totals as proportional symbols', 'A circle sized by the total shows how much there is, and its size does not depend on how big the district is. This is the standard way to map counts.'];
  if (rep === 'rate' && symbol === 'choropleth')
    return ['tip', 'Rates on a choropleth', `Dividing by ${m.by} turns the total into a rate that can be compared between districts of any size, which is exactly what shading areas suggests.`];
  return ['warn', 'Rates as proportional symbols', 'Circles read as "how much is here", so big circles for high rates can be mistaken for large totals. It can work, but a choropleth is the more natural choice for rates and densities.'];
}

export default function CountsVsRates() {
  const v = getValley();
  const D = getDistricts(COUNT, SEED);
  const [measure, setMeasure] = useState('forest');
  const [rep, setRep] = useState('count');
  const [symbol, setSymbol] = useState('choropleth');
  const [scaling, setScaling] = useState('area');
  const [picked, setPicked] = useState(-1);
  const outline = useMemo(() => zoneOutline(D.zones), [D]);

  const m = MEASURES[measure];
  const q = m[rep];
  const vals = D.list.map(q.get);
  const finite = vals.filter(Number.isFinite);
  const breaks = jenksBreaks(finite, 5);
  const colors = schemeColors(measure === 'forest' ? 'blues' : 'oranges', breaks.length - 1);
  // Legend ranges from the values actually in each class.
  const classRange = colors.map((_, j) => {
    const inClass = finite.filter((x) => classOf(x, breaks) === j);
    return [Math.min(...inClass), Math.max(...inClass)];
  });
  const vmax = Math.max(...finite);
  const areas = D.list.map((d) => d.area);
  const rArea = pearson(
    Float64Array.from(vals.map((x) => (Number.isFinite(x) ? x : 0))),
    Float64Array.from(areas),
    Uint8Array.from(vals, (x) => (Number.isFinite(x) ? 1 : 0)),
  );
  const [tone, title, text] = verdict(rep, symbol, m);

  const color = (i) => {
    const k = D.zones.id[i];
    const h = 0.9 + 0.1 * v.hill.data[i];
    if (symbol === 'circles') {
      const g = 236 * h;
      return [g, g - 2, g - 6];
    }
    const x = vals[k];
    if (!Number.isFinite(x)) return [214 * h, 211 * h, 209 * h];
    return colors[classOf(x, breaks)].map((c) => c * h);
  };
  const onCell = (c, r) => setPicked(D.zones.id[Math.floor(r) * N + Math.floor(c)]);
  const pd = picked >= 0 ? D.list[picked] : null;

  const order = D.list.map((d, k) => k).sort((a, b) => (Number.isFinite(vals[b]) ? vals[b] : -1) - (Number.isFinite(vals[a]) ? vals[a] : -1));
  const circleOrder = order.filter((k) => Number.isFinite(vals[k]) && vals[k] > 0);
  const legendVals = [vmax, vmax / 2, vmax / 8];
  const top = order[0];

  const other = m[rep === 'count' ? 'rate' : 'count'];
  const tableRows = order.slice(0, 8).map((k) => ({
    key: k,
    id: D.list[k].id,
    area: fmt(D.list[k].area, 1),
    count: fmt(m.count.get(D.list[k]), m.count.digits),
    rate: Number.isFinite(m.rate.get(D.list[k])) ? fmt(m.rate.get(D.list[k]), m.rate.digits) : 'none',
  }));

  return (
    <Lab
      aside={
        <>
          <Panel title="What to map">
            <Segmented options={Object.entries(MEASURES).map(([value, x]) => ({ value, label: x.label }))} value={measure} onChange={setMeasure} wrap />
            <Segmented
              options={[
                { value: 'count', label: `Total: ${m.count.name.toLowerCase()}` },
                { value: 'rate', label: `Rate: ${m.rate.name.toLowerCase()}` },
              ]}
              value={rep}
              onChange={setRep}
              wrap
            />
          </Panel>
          <Panel title="Symbol">
            <Segmented
              options={[
                { value: 'choropleth', label: 'Shaded districts' },
                { value: 'circles', label: 'Proportional circles' },
              ]}
              value={symbol}
              onChange={setSymbol}
            />
            {symbol === 'circles' && <Segmented options={SCALING} value={scaling} onChange={setScaling} wrap />}
          </Panel>
          <StatGrid>
            <Stat label="Correlation with district area" value={`r = ${fmt(rArea, 2)}`} hint={Math.abs(rArea) > 0.6 ? 'the map mostly shows district size' : 'district size has little effect'} tone={Math.abs(rArea) > 0.6 ? 'bad' : 'good'} />
            <Stat label={`Highest ${q.name.toLowerCase()}`} value={`${D.list[top].id}: ${fmt(vals[top], q.digits)}`} hint={q.unit} />
          </StatGrid>
          {pd && (
            <Panel title={`District ${pd.id}`}>
              <div className="text-sm text-stone-700 space-y-0.5">
                <div>Area: {fmt(pd.area, 1)} km²</div>
                <div>
                  {m.count.name}: <b>{fmt(m.count.get(pd), m.count.digits)}</b>
                </div>
                <div>
                  {m.rate.name}: <b>{Number.isFinite(m.rate.get(pd)) ? fmt(m.rate.get(pd), m.rate.digits) : 'not defined'}</b>
                </div>
              </div>
            </Panel>
          )}
        </>
      }
    >
      <Figure caption={`${q.name} (${q.unit}) for ${COUNT} districts of very different sizes, from ${fmt(Math.min(...areas), 1)} to ${fmt(Math.max(...areas), 1)} km². Click a district for its figures.`}>
        <ValleyMap color={color} deps={[measure, rep, symbol]} onCell={onCell}>
          <g pointerEvents="none">
            <path d={outline} fill="none" stroke="#1c1917" strokeOpacity={0.4} strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
            <Places labels={false} />
            {symbol === 'circles' &&
              circleOrder.map((k) => (
                <circle
                  key={k}
                  cx={D.list[k].center[0]}
                  cy={D.list[k].center[1]}
                  r={radius(vals[k], vmax, scaling)}
                  fill={measure === 'forest' ? '#2563eb' : '#ea580c'}
                  fillOpacity={0.55}
                  stroke="white"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            {pd && <circle cx={pd.center[0]} cy={pd.center[1]} r={1.6} fill="#1c1917" />}
          </g>
        </ValleyMap>
        {symbol === 'choropleth' ? (
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
            {colors.map((c, j) => (
              <div key={j} className="flex items-center gap-1.5 text-xs text-stone-700">
                <span className="inline-block w-5 h-3.5 rounded-sm border border-black/10" style={{ background: rgbToHex(c) }} />
                {classRange[j][0] === classRange[j][1] ? fmt(classRange[j][0], q.digits) : `${fmt(classRange[j][0], q.digits)} to ${fmt(classRange[j][1], q.digits)}`}
              </div>
            ))}
            {finite.length < vals.length && (
              <div className="flex items-center gap-1.5 text-xs text-stone-700">
                <span className="inline-block w-5 h-3.5 rounded-sm border border-black/10 bg-stone-300" />
                not defined (no {measure === 'broken' ? 'water points' : 'people'})
              </div>
            )}
          </div>
        ) : (
          <svg viewBox="0 0 260 70" className="w-64 mt-2">
            {legendVals.map((x, j) => {
              const r = radius(x, vmax, scaling) * 4;
              return (
                <g key={j}>
                  <circle cx={40} cy={64 - r} r={r} fill="none" stroke="#57534e" />
                  <line x1={40} x2={100} y1={64 - 2 * r} y2={64 - 2 * r} stroke="#a8a29e" strokeDasharray="2 2" />
                  <text x={104} y={67 - 2 * r} fontSize={9} fill="#44403c">
                    {fmt(x, q.digits)} {q.unit}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </Figure>
      <Callout tone={tone} title={title}>
        {text}
      </Callout>
      {symbol === 'circles' && scaling !== 'area' && (
        <Callout tone="warn" title={scaling === 'radius' ? 'Radius scaling exaggerates' : 'Compensating for the eye'}>
          {scaling === 'radius'
            ? `With the radius in proportion, a value twice as large gets a circle four times the area. The largest districts look far more dominant than the numbers say: the circle for ${fmt(vmax / 2, q.digits)} looks a quarter, not half, the size of the one for ${fmt(vmax, q.digits)}.`
            : 'Readers tend to underestimate the area of large circles. James Flannery found that scaling the radius by the value to the power 0.57 (instead of 0.5) makes circles look closer to their true ratios. Some cartographers use it; others keep true area and add a clear legend.'}
        </Callout>
      )}
      {measure === 'broken' && rep === 'rate' && (
        <Callout tone="warn" title="Small numbers make jumpy rates">
          A district with 2 water points, 1 of them broken, scores 50%, as bad as a district with 4 of 8 broken. One repair would change its rate by half. Rates built on small counts swing wildly, so report the counts alongside, merge small areas, or use statistical smoothing.
        </Callout>
      )}
      {measure === 'wells' && (
        <Callout tone="info" title="The same data, opposite stories">
          By total, the town district is among the best supplied. Per 1,000 people it has fewer water points than any other district that has some at all, because it has by far the most people. Which map is right depends on the question: where are the pumps, or who is underserved?
        </Callout>
      )}
      <div className="grid gap-4 sm:grid-cols-2 items-start">
        <MiniTable
          columns={[
            { key: 'id', label: 'District' },
            { key: 'area', label: 'km²', align: 'right' },
            { key: 'count', label: m.count.name, align: 'right' },
            { key: 'rate', label: m.rate.name, align: 'right' },
          ]}
          rows={tableRows}
          highlight={(r) => r.key === picked}
          onRowClick={(r) => setPicked(r.key)}
        />
        <div className="space-y-2">
          <Formula>{`${m.rate.name} = ${m.count.name.toLowerCase()} ÷ ${m.by.replace('the ', '')}${measure === 'wells' ? ' × 1,000' : measure === 'people' ? '' : ' × 100'}`}</Formula>
          <div className="text-xs text-stone-600">Top eight districts by the {rep === 'count' ? 'total' : 'rate'} shown. Note how the order changes when you switch to the {other.name.toLowerCase()}.</div>
        </div>
      </div>
    </Lab>
  );
}
