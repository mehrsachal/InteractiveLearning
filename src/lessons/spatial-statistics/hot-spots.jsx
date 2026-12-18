import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Stat, StatGrid, Callout, Toggle, CategoryLegend, RampLegend, Formula } from '../../course/kit/ui';
import ValleyMap, { Places, Roads } from '../../course/valley/ValleyMap';
import { getValley, N, CELL } from '../../course/studyArea';
import { getLandslides } from '../../course/sampleFields';
import { hexZones, zoneOutline, zoneSum, distanceNeighbours, getisOrdGiStar, pFromZ, fdrSignificant } from '../../course/zones';
import { rampRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const CLASSES = [
  { key: 'hot99', label: 'Hot spot, 99% confidence', color: [185, 28, 28] },
  { key: 'hot95', label: 'Hot spot, 95%', color: [239, 68, 68] },
  { key: 'hot90', label: 'Hot spot, 90%', color: [252, 165, 165] },
  { key: 'ns', label: 'Not significant', color: [241, 239, 236] },
  { key: 'cold90', label: 'Cold spot, 90%', color: [191, 219, 254] },
  { key: 'cold95', label: 'Cold spot, 95%', color: [96, 165, 250] },
  { key: 'cold99', label: 'Cold spot, 99% confidence', color: [29, 78, 216] },
];
const BY_KEY = Object.fromEntries(CLASSES.map((c) => [c.key, c]));
const hex = (rgb) => `#${rgb.map((k) => k.toString(16).padStart(2, '0')).join('')}`;

function classify(z, p, keep) {
  if (!keep) return 'ns';
  const side = z > 0 ? 'hot' : 'cold';
  if (p <= 0.01) return `${side}99`;
  if (p <= 0.05) return `${side}95`;
  if (p <= 0.1) return `${side}90`;
  return 'ns';
}

export default function HotSpots() {
  const v = getValley();
  const { points } = getLandslides();
  const [size, setSize] = useState(10);
  const [band, setBand] = useState(20);
  const [view, setView] = useState('gi');
  const [fdr, setFdr] = useState(false);
  const [showPts, setShowPts] = useState(true);
  const [showSlope, setShowSlope] = useState(false);
  const [pick, setPick] = useState(-1);

  const z = useMemo(() => hexZones(size), [size]);
  const outline = useMemo(() => zoneOutline(z), [z]);
  const counts = useMemo(() => zoneSum(z, points), [z, points]);
  const nb = useMemo(() => distanceNeighbours(z.centers, band, true), [z, band]);
  const gi = useMemo(() => getisOrdGiStar(counts, nb), [counts, nb]);
  const ps = useMemo(() => gi.map(pFromZ), [gi]);
  const classes = useMemo(() => {
    if (!fdr) return gi.map((g, k) => classify(g, ps[k], true));
    // With FDR, each confidence level keeps only the zones that pass the correction at that level.
    const k90 = fdrSignificant(ps, 0.1);
    const k95 = fdrSignificant(ps, 0.05);
    const k99 = fdrSignificant(ps, 0.01);
    return gi.map((g, k) => {
      const side = g > 0 ? 'hot' : 'cold';
      if (k99[k]) return `${side}99`;
      if (k95[k]) return `${side}95`;
      if (k90[k]) return `${side}90`;
      return 'ns';
    });
  }, [gi, ps, fdr]);

  const n = counts.length;
  const mean = counts.reduce((a, b) => a + b, 0) / n;
  const maxC = Math.max(...counts);
  const top = counts.indexOf(maxC);
  const tally = (prefix) => classes.filter((c) => c.startsWith(prefix)).length;
  const avgNb = nb.reduce((s, l) => s + l.length, 0) / n;
  const picked = pick >= 0 && pick < n ? pick : -1;

  const color = (i) => {
    const k = z.id[i];
    const h = 0.82 + 0.18 * v.hill.data[i];
    let rgb;
    if (showSlope) rgb = rampRgb(Math.min(1, v.slope.data[i] / 50), 'greys').map((c) => 255 - (255 - c) * 0.6);
    else if (k < 0) rgb = [245, 245, 244];
    else if (view === 'counts') rgb = rampRgb(0.04 + 0.92 * (counts[k] / (maxC || 1)), 'oranges');
    else rgb = BY_KEY[classes[k]].color;
    return rgb.map((c) => c * h);
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Show">
            <Segmented
              options={[
                { value: 'counts', label: 'Landslides per hexagon' },
                { value: 'gi', label: 'Hot spots (Gi*)' },
              ]}
              value={view}
              onChange={setView}
            />
            <Toggle label="Landslide points" checked={showPts} onChange={setShowPts} />
            <Toggle label="Slope instead (darker is steeper)" checked={showSlope} onChange={setShowSlope} />
          </Panel>
          <Panel title="Analysis settings">
            <div className="text-xs text-stone-500">Hexagon size</div>
            <Segmented
              options={[
                { value: 5, label: '0.5 km²' },
                { value: 10, label: '1 km²' },
              ]}
              value={size}
              onChange={(s) => {
                setSize(s);
                setPick(-1);
              }}
            />
            <div className="text-xs text-stone-500">Neighbourhood (distance band)</div>
            <Segmented
              options={[15, 20, 30].map((b) => ({ value: b, label: `${fmt((b * CELL) / 1000, 1)} km` }))}
              value={band}
              onChange={setBand}
            />
            <div className="text-xs text-stone-500">Each hexagon is compared with {fmt(avgNb, 1)} hexagons on average, itself included.</div>
            <Toggle label="Correct for many tests (FDR)" checked={fdr} onChange={setFdr} hint={`${n} hexagons are tested at once`} />
          </Panel>
          <StatGrid cols={2}>
            <Stat label="Hot spot hexagons" value={tally('hot')} tone="accent" />
            <Stat label="Cold spot hexagons" value={tally('cold')} />
            <Stat label="Landslides" value={points.length} hint={`mean ${fmt(mean, 2)} per hexagon`} />
            <Stat label="Busiest hexagon" value={maxC} hint={`Gi* z = ${fmt(gi[top], 2)}: ${classes[top] === 'ns' ? 'not a hot spot' : BY_KEY[classes[top]].label.toLowerCase()}`} />
          </StatGrid>
        </>
      }
    >
      <Figure caption={view === 'gi' ? 'Getis-Ord Gi* for each hexagon: does it sit in a neighbourhood with more (or fewer) landslides than chance would give? Click a hexagon to see its neighbourhood.' : 'Raw counts. The darkest hexagon (outlined) is not necessarily part of a hot spot.'}>
        <ValleyMap color={color} deps={[view, classes, counts, showSlope, z]} onCell={(c, r) => setPick(z.id[r * N + c])}>
          <g pointerEvents="none">
            {!showSlope && <path d={outline} fill="none" stroke="#1c1917" strokeOpacity={0.25} strokeWidth={0.5} vectorEffect="non-scaling-stroke" />}
            <Roads />
            {showPts && points.map((p) => <circle key={p.id} cx={p.x} cy={p.y} r={0.55} fill="#111827" fillOpacity={0.8} />)}
            {top >= 0 && <circle cx={z.centers[top][0]} cy={z.centers[top][1]} r={size * 0.6} fill="none" stroke="#7c2d12" strokeWidth={2} strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />}
            {picked >= 0 && (
              <>
                <circle cx={z.centers[picked][0]} cy={z.centers[picked][1]} r={band} fill="#f59e0b" fillOpacity={0.08} stroke="#b45309" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                {nb[picked].map((j) => (
                  <circle key={j} cx={z.centers[j][0]} cy={z.centers[j][1]} r={0.8} fill="#b45309" />
                ))}
              </>
            )}
            <Places />
          </g>
        </ValleyMap>
        {view === 'gi' ? <CategoryLegend items={CLASSES.map((c) => ({ label: c.label, color: hex(c.color) }))} columns={2} /> : <RampLegend ramp="oranges" min={0} max={maxC} label="Landslides per hexagon" />}
      </Figure>
      {picked >= 0 && (
        <div className="text-sm text-stone-700">
          This hexagon holds {counts[picked]} landslides. Its neighbourhood of {nb[picked].length} hexagons holds {nb[picked].reduce((s, j) => s + counts[j], 0)}, against {fmt(mean * nb[picked].length, 1)} expected from the valley average. Gi* z = {fmt(gi[picked], 2)}, p = {fmt(ps[picked], 3)}.
        </div>
      )}
      <Formula>Gi* = (Σ wᵢⱼ xⱼ − x̄ Σ wᵢⱼ) ÷ ( S √[(n Σ wᵢⱼ² − (Σ wᵢⱼ)²) ÷ (n − 1)] )</Formula>
      <Callout tone="info" title="A hot spot is a neighbourhood, not a hexagon">
        Gi* adds up each hexagon and its neighbours and compares that local sum with what the valley-wide average would give. One busy hexagon among quiet ones is not a hot spot; a group of moderately busy hexagons can be. Try the 0.5 km² hexagons and look at the busiest one.
      </Callout>
    </Lab>
  );
}
