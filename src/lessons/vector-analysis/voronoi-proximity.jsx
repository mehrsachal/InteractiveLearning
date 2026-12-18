import { useMemo, useState } from 'react';
import { Delaunay } from 'd3-delaunay';
import { Lab, Figure, Panel, Segmented, Toggle, Button, Stat, StatGrid, Callout, MiniTable } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { getValley, N, CELL } from '../../course/studyArea';
import { getValleyLayers } from '../../course/valleyLayers';
import { ringPath, fmt } from '../../course/kit/geom';

const PALETTE = ['#e11d48', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777'];
const FAR = 3000; // metres

function allocate(sites, households) {
  const served = sites.map(() => ({ pop: 0, n: 0, far: 0, sum: 0 }));
  let beyond = 0;
  let total = 0;
  let sum = 0;
  for (const h of households) {
    let best = 0;
    let bd = Infinity;
    sites.forEach((s, k) => {
      const d = Math.hypot(s.c - h.c, s.r - h.r);
      if (d < bd) {
        bd = d;
        best = k;
      }
    });
    const m = bd * CELL;
    const s = served[best];
    s.pop += h.pop;
    s.n++;
    s.far = Math.max(s.far, m);
    s.sum += m * h.pop;
    sum += m * h.pop;
    total += h.pop;
    if (m > FAR) beyond += h.pop;
  }
  return { served, mean: sum / total, beyond };
}

export default function VoronoiProximity() {
  const v = getValley();
  const { households } = getValleyLayers();
  const [set, setSet] = useState('health');
  const [extra, setExtra] = useState(null);
  const [triangles, setTriangles] = useState(false);
  const [circles, setCircles] = useState(false);
  const [base, setBase] = useState('hillshade');

  const sites = useMemo(() => {
    const list = v.facilities.filter((f) => (set === 'health' ? f.kind !== 'school' : f.kind === 'school')).map((f) => ({ name: f.name, c: f.c, r: f.r }));
    if (extra) list.push({ name: set === 'health' ? 'New health post' : 'New school', c: extra[0], r: extra[1], isNew: true });
    return list;
  }, [v, set, extra]);

  const geo = useMemo(() => {
    const d = Delaunay.from(sites.map((s) => [s.c, s.r]));
    const vor = d.voronoi([0, 0, N, N]);
    const cells = sites.map((_, i) => vor.cellPolygon(i));
    const tris = [];
    for (let t = 0; t < d.triangles.length / 3; t++) tris.push([d.triangles[3 * t], d.triangles[3 * t + 1], d.triangles[3 * t + 2]].map((k) => [sites[k].c, sites[k].r]));
    const cc = [];
    for (let t = 0; t < tris.length; t++) cc.push([vor.circumcenters[2 * t], vor.circumcenters[2 * t + 1]]);
    return { cells, tris, cc };
  }, [sites]);

  const alloc = useMemo(() => allocate(sites, households), [sites, households]);
  const baseline = useMemo(() => allocate(sites.filter((s) => !s.isNew), households), [sites, households]);

  const suggest = () => {
    const existing = sites.filter((s) => !s.isNew);
    let best = null;
    for (let r = 2; r < N - 2; r++)
      for (let c = 2; c < N - 2; c++) {
        if (v.landcover.data[r * N + c] === 0) continue;
        const a = allocate([...existing, { c: c + 0.5, r: r + 0.5 }], households);
        if (!best || a.mean < best.mean) best = { c: c + 0.5, r: r + 0.5, mean: a.mean };
      }
    setExtra([best.c, best.r]);
  };

  const rows = sites.map((s, k) => ({ key: k, k, ...s, ...alloc.served[k] }));

  return (
    <Lab
      aside={
        <>
          <Panel title="Facilities">
            <Segmented
              options={[
                { value: 'health', label: 'Health (3)' },
                { value: 'schools', label: 'Schools (3)' },
              ]}
              value={set}
              onChange={(x) => (setSet(x), setExtra(null))}
            />
            <div className="text-xs text-stone-500">Click anywhere on the map to place one new facility there. Click again to move it.</div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={suggest}>Find the best site</Button>
              <Button onClick={() => setExtra(null)} disabled={!extra}>
                Remove it
              </Button>
            </div>
          </Panel>
          <Panel title="Show">
            <Toggle label="Delaunay triangles" checked={triangles} onChange={setTriangles} />
            <Toggle label="Their circumcircles" checked={circles} onChange={setCircles} hint="each centre is a Voronoi corner" />
            <Segmented
              options={[
                { value: 'hillshade', label: 'Hillshade' },
                { value: 'elevation', label: 'Elevation' },
              ]}
              value={base}
              onChange={setBase}
            />
          </Panel>
          <Panel title="Straight-line access">
            <StatGrid>
              <Stat label="Average distance" value={`${fmt(alloc.mean / 1000, 2)} km`} hint={extra ? `was ${fmt(baseline.mean / 1000, 2)} km` : 'weighted by population'} tone={extra && alloc.mean < baseline.mean ? 'good' : 'neutral'} />
              <Stat label={`People over ${FAR / 1000} km away`} value={alloc.beyond.toLocaleString()} hint={extra ? `was ${baseline.beyond.toLocaleString()}` : undefined} tone={alloc.beyond ? 'bad' : 'good'} />
            </StatGrid>
          </Panel>
        </>
      }
    >
      <Figure caption="Thiessen (Voronoi) polygons: every place inside a polygon is closer, in a straight line, to that polygon’s facility than to any other. Household clusters take the colour of the facility they are nearest to.">
        <ValleyMap base={base} rivers roads places labels onCell={(c, r) => setExtra([c + 0.5, r + 0.5])}>
          {geo.cells.map((cell, i) =>
            cell ? <path key={i} d={ringPath(cell)} fill={PALETTE[i % PALETTE.length]} fillOpacity={0.18} stroke={PALETTE[i % PALETTE.length]} strokeWidth={2} vectorEffect="non-scaling-stroke" pointerEvents="none" /> : null,
          )}
          {triangles && geo.tris.map((t, i) => <path key={`t${i}`} d={ringPath(t)} fill="none" stroke="#1c1917" strokeWidth={1.2} strokeDasharray="5 3" vectorEffect="non-scaling-stroke" pointerEvents="none" />)}
          {circles &&
            geo.cc.map((c, i) => {
              const t = geo.tris[i];
              const rr = Math.hypot(t[0][0] - c[0], t[0][1] - c[1]);
              return (
                <g key={`c${i}`} pointerEvents="none">
                  <circle cx={c[0]} cy={c[1]} r={rr} fill="none" stroke="#7c3aed" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
                  <circle cx={c[0]} cy={c[1]} r={0.8} fill="#7c3aed" />
                </g>
              );
            })}
          {households.map((h) => {
            let best = 0;
            let bd = Infinity;
            sites.forEach((s, k) => {
              const d = Math.hypot(s.c - h.c, s.r - h.r);
              if (d < bd) (bd = d), (best = k);
            });
            return <circle key={h.id} cx={h.c} cy={h.r} r={0.25 + Math.sqrt(h.pop) / 32} fill={PALETTE[best % PALETTE.length]} stroke="#fff" strokeWidth={0.7} vectorEffect="non-scaling-stroke" pointerEvents="none" />;
          })}
          {sites.map((s, i) => (
            <g key={`s${i}`} pointerEvents="none">
              <rect x={s.c - 1.3} y={s.r - 1.3} width={2.6} height={2.6} fill={PALETTE[i % PALETTE.length]} stroke="#111827" strokeWidth={1.6} vectorEffect="non-scaling-stroke" transform={s.isNew ? `rotate(45 ${s.c} ${s.r})` : undefined} />
            </g>
          ))}
        </ValleyMap>
      </Figure>
      <MiniTable
        rows={rows}
        columns={[
          { key: 'name', label: 'Facility', render: (r) => <span className="inline-flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: PALETTE[r.k % PALETTE.length] }} />{r.name}</span> },
          { key: 'pop', label: 'People nearest', align: 'right', render: (r) => r.pop.toLocaleString() },
          { key: 'n', label: 'Clusters', align: 'right' },
          { key: 'far', label: 'Farthest (km)', align: 'right', render: (r) => (r.n ? fmt(r.far / 1000, 1) : '–') },
        ]}
      />
      {base === 'elevation' && (
        <Callout tone="warn">These polygons measure distance as the crow flies. Kund falls in the District hospital’s polygon, 3 km away in a straight line, but a spur of high ground lies between them and the road runs down the side valley and back up, nearly 6 km. Real catchments follow travel time, which the cost distance lab in the raster module works out.</Callout>
      )}
    </Lab>
  );
}
