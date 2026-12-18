import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Toggle, Callout, CategoryLegend } from '../../course/kit/ui';
import ValleyMap, { Line } from '../../course/valley/ValleyMap';
import { getValley, lakeRing, CELL } from '../../course/studyArea';
import { getValleyLayers } from '../../course/valleyLayers';
import { bufferPoints, bufferLines, bufferPolygon, dissolve, vertexCount, inMulti } from '../../course/kit/buffer';
import { multiPolygonPath, multiPolygonArea, ringPath, fmt } from '../../course/kit/geom';

const FEATURES = [
  { value: 'points', label: 'Health facilities (points)' },
  { value: 'line', label: 'River (line)' },
  { value: 'polygon', label: 'Reservoir (polygon)' },
];
const QUALITY = [1, 2, 4, 8, 16];
const RANGE = { points: [100, 4000, 100], line: [50, 2000, 50], polygon: [-700, 2000, 50] };

export default function Buffers() {
  const v = getValley();
  const { households } = getValleyLayers();
  const lake = useMemo(() => lakeRing(), []);
  const health = useMemo(() => v.facilities.filter((f) => f.kind !== 'school'), [v]);
  const [feature, setFeature] = useState('points');
  const [dists, setDists] = useState({ points: 2000, line: 200, polygon: 300 });
  const [q, setQ] = useState(8);
  const [dissolved, setDissolved] = useState(true);
  const [cap, setCap] = useState('round');
  const [showVerts, setShowVerts] = useState(false);

  const d = dists[feature];
  const r = d / CELL;
  const [min, max, step] = RANGE[feature];

  const out = useMemo(() => {
    if (feature === 'points') {
      const parts = bufferPoints(
        health.map((f) => [f.c, f.r]),
        r,
        q,
      );
      return { parts, union: dissolve(parts) };
    }
    if (feature === 'line') return { union: bufferLines([v.river, v.tributary], r, q, cap) };
    return { union: bufferPolygon(lake, r, q) };
  }, [feature, health, r, q, cap, v, lake]);

  const stats = useMemo(() => {
    const inside = households.filter((h) => inMulti([h.c, h.r], out.union));
    const pop = inside.reduce((s, h) => s + h.pop, 0);
    let popSum = pop;
    if (out.parts) popSum = out.parts.reduce((s, part) => s + households.filter((h) => inMulti([h.c, h.r], part)).reduce((a, h) => a + h.pop, 0), 0);
    const villages = v.villages.filter((p) => inMulti([p.c, p.r], out.union)).map((p) => p.name);
    const areaKm2 = (multiPolygonArea(out.union) * CELL * CELL) / 1e6;
    const sumKm2 = out.parts ? (out.parts.reduce((s, part) => s + multiPolygonArea(part), 0) * CELL * CELL) / 1e6 : areaKm2;
    return { pop, popSum, villages, areaKm2, sumKm2, verts: vertexCount(out.union), inside: new Set(inside.map((h) => h.id)) };
  }, [out, households, v]);

  const total = households.reduce((s, h) => s + h.pop, 0);
  const lakeKm2 = (multiPolygonArea([[[...lake, lake[0]]]]) * CELL * CELL) / 1e6;
  const circleErr = (100 * ((2 * q * Math.sin(Math.PI / (2 * q))) - Math.PI)) / Math.PI;
  const showParts = feature === 'points' && !dissolved;

  return (
    <Lab
      aside={
        <>
          <Panel title="Input">
            <Segmented options={FEATURES} value={feature} onChange={setFeature} wrap />
            <Slider
              label={feature === 'polygon' && d < 0 ? 'Distance (inward)' : 'Distance'}
              value={d}
              min={min}
              max={max}
              step={step}
              onChange={(x) => setDists((s) => ({ ...s, [feature]: x }))}
              unit=" m"
            />
            {feature === 'points' && <Toggle label="Dissolve overlapping buffers" checked={dissolved} onChange={setDissolved} />}
            {feature === 'line' && (
              <>
                <div className="text-xs text-stone-600">End caps</div>
                <Segmented options={[{ value: 'round', label: 'Round' }, { value: 'flat', label: 'Flat' }]} value={cap} onChange={setCap} />
              </>
            )}
          </Panel>
          <Panel title="How curves are drawn">
            <div className="text-xs text-stone-600">Straight segments per quarter circle</div>
            <Segmented options={QUALITY.map((x) => ({ value: x, label: String(x) }))} value={q} onChange={setQ} />
            <Toggle label="Show the output vertices" checked={showVerts} onChange={setShowVerts} />
            <div className="text-xs text-stone-500">A circle drawn this way is {fmt(Math.abs(circleErr), 1)}% smaller than a true circle.</div>
          </Panel>
          <Panel title="Output">
            <StatGrid>
              <Stat label={showParts ? 'Area, summed' : 'Buffer area'} value={`${fmt(showParts ? stats.sumKm2 : stats.areaKm2, 2)} km²`} hint={showParts ? `${fmt(stats.areaKm2, 2)} km² on the ground` : feature === 'polygon' ? `reservoir alone ${fmt(lakeKm2, 2)} km²` : undefined} tone={showParts && stats.sumKm2 - stats.areaKm2 > 0.01 ? 'bad' : 'neutral'} />
              <Stat label="Vertices" value={stats.verts.toLocaleString()} />
              <Stat label={showParts ? 'People, summed' : 'People inside'} value={(showParts ? stats.popSum : stats.pop).toLocaleString()} hint={showParts ? `${stats.pop.toLocaleString()} different people` : `${fmt((100 * stats.pop) / total, 0)}% of the valley`} tone={showParts && stats.popSum > stats.pop ? 'bad' : 'neutral'} />
              <Stat label="Villages inside" value={stats.villages.length} hint={stats.villages.join(', ') || 'none'} />
            </StatGrid>
          </Panel>
        </>
      }
    >
      <Figure caption="Buffers in the Sarwan Valley. Dots are household clusters, sized by population; orange ones fall inside the buffer.">
        <ValleyMap base="hillshade" rivers roads facilities={feature === 'points'} places labels>
          {feature === 'polygon' && <path d={ringPath(lake)} fill="#1d4ed8" fillOpacity={0.55} stroke="#1e3a8a" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />}
          {showParts
            ? out.parts.map((part, i) => <path key={i} d={multiPolygonPath(part)} fill="#f97316" fillOpacity={0.22} stroke="#c2410c" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />)
            : out.union.length > 0 && <path d={multiPolygonPath(out.union)} fill="#f97316" fillOpacity={0.3} fillRule="evenodd" stroke="#c2410c" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />}
          {feature === 'line' && (
            <>
              <Line pts={v.river} stroke="#1e3a8a" width={2.5} />
              <Line pts={v.tributary} stroke="#1e3a8a" width={2} />
            </>
          )}
          {showVerts &&
            out.union.flatMap((poly, a) => poly.flatMap((ring, b) => ring.slice(0, -1).map((p, k) => <circle key={`${a}-${b}-${k}`} cx={p[0]} cy={p[1]} r={0.35} fill="#7c2d12" />)))}
          {households.map((h) => (
            <circle key={h.id} cx={h.c} cy={h.r} r={0.25 + Math.sqrt(h.pop) / 30} fill={stats.inside.has(h.id) ? '#ea580c' : '#fafaf9'} stroke="#292524" strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
          ))}
        </ValleyMap>
      </Figure>
      <CategoryLegend
        columns={3}
        items={[
          { color: '#f97316', label: 'Buffer' },
          { color: '#ea580c', label: 'Households inside' },
          { color: '#fafaf9', label: 'Households outside' },
        ]}
      />
      {showParts && stats.popSum > stats.pop && (
        <Callout tone="bad" title="Counted twice">
          Where buffers overlap, the same households are inside two of them. Adding up each buffer’s population gives {stats.popSum.toLocaleString()}, but only {stats.pop.toLocaleString()} different people live within {d.toLocaleString()} m of a health facility. Dissolve first, then count.
        </Callout>
      )}
      {feature === 'polygon' && out.union.length === 0 && (
        <Callout tone="warn">An inward buffer of {Math.abs(d)} m is wider than half the reservoir, so nothing is left. A negative buffer can make small or narrow polygons disappear completely.</Callout>
      )}
      {q === 1 && <Callout tone="tip">With one segment per quarter circle every circle becomes a diamond. Real software uses 8 or more, which is why buffer outputs can have hundreds of vertices even when the input was a single point.</Callout>}
    </Lab>
  );
}
