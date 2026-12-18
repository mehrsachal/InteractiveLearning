import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Toggle, Button, Callout, CategoryLegend } from '../../course/kit/ui';
import DragSvg from '../../course/kit/DragSvg';
import { ringPath, bbox, circleRing, fmt } from '../../course/kit/geom';
import { mulberry32 } from '../../course/kit/rng';

const W = 100;
const H = 70;
const OUTER = [[12, 30], [20, 14], [36, 8], [52, 12], [60, 24], [66, 12], [82, 10], [92, 22], [90, 40], [80, 52], [86, 62], [66, 64], [56, 50], [44, 58], [26, 60], [14, 48]];
const ISLAND = [[30, 28], [40, 24], [46, 32], [38, 40], [28, 38]].reverse(); // wound the other way
const RINGS = [OUTER, ISLAND];
const LAKE_D = ringPath(OUTER) + ringPath(ISLAND);

// Crossing number along a ray from p at angle deg (0 = east, measured clockwise
// because y points down). Uses the half-open rule and also a naive count that
// counts every edge whose closed segment meets the ray.
function castRay(p, deg) {
  const a = (deg * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const toLocal = ([x, y]) => {
    const dx = x - p[0];
    const dy = y - p[1];
    const lx = dx * ca + dy * sa;
    let ly = -dx * sa + dy * ca;
    if (Math.abs(ly) < 1e-9) ly = 0;
    return [lx, ly];
  };
  const toWorld = (lx) => [p[0] + lx * ca, p[1] + lx * sa];
  const hits = [];
  let naive = 0;
  const vertexHits = [];
  for (const ring of RINGS) {
    const loc = ring.map(toLocal);
    for (let i = 0, j = loc.length - 1; i < loc.length; j = i++) {
      const [xi, yi] = loc[i];
      const [xj, yj] = loc[j];
      if (yi > 0 !== yj > 0) {
        const x = xj + ((0 - yj) * (xi - xj)) / (yi - yj);
        if (x > 0) hits.push(toWorld(x));
      }
      // naive: closed segment meets the ray
      if (Math.min(yi, yj) <= 0 && Math.max(yi, yj) >= 0) {
        if (yi === yj) continue; // edge lying on the ray: skipped by both
        const x = xj + ((0 - yj) * (xi - xj)) / (yi - yj);
        if (x > 0) naive++;
      }
      if (yi === 0 && xi > 0) vertexHits.push(ring[i]);
    }
  }
  return { hits, naive, vertexHits };
}

function windingAngles(p, ring) {
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const ax = a[0] - p[0];
    const ay = a[1] - p[1];
    const bx = b[0] - p[0];
    const by = b[1] - p[1];
    return Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
  });
}

function RayLab() {
  const [p, setP] = useState([70, 32]);
  const [deg, setDeg] = useState(0);
  const [naiveOn, setNaiveOn] = useState(false);
  const r = useMemo(() => castRay(p, deg), [p, deg]);
  const inside = r.hits.length % 2 === 1;
  const naiveInside = r.naive % 2 === 1;
  const a = (deg * Math.PI) / 180;
  const end = [p[0] + 200 * Math.cos(a), p[1] + 200 * Math.sin(a)];
  return (
    <Lab
      aside={
        <>
          <Panel title="Ray">
            <Slider label="Direction" value={deg} min={0} max={359} onChange={setDeg} unit="°" />
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => (setP([50, 30]), setDeg(180))}>Through a corner</Button>
              <Button onClick={() => (setP([36, 33]), setDeg(0))}>On the island</Button>
              <Button onClick={() => (setP([62, 16]), setDeg(90))}>From the bay</Button>
            </div>
            <Toggle label="Show the naive count too" checked={naiveOn} onChange={setNaiveOn} hint="counts every edge the ray touches, corners included" />
          </Panel>
          <Panel title="Result">
            <StatGrid>
              <Stat label="Boundary crossings" value={r.hits.length} hint={r.hits.length % 2 ? 'odd' : 'even'} />
              <Stat label="So the point is" value={inside ? 'inside' : 'outside'} tone={inside ? 'good' : 'neutral'} />
              {naiveOn && <Stat label="Naive count" value={r.naive} hint={naiveInside === inside ? 'same answer' : 'wrong answer'} tone={naiveInside === inside ? 'neutral' : 'bad'} />}
            </StatGrid>
          </Panel>
        </>
      }
    >
      <Figure caption="Sarwan Lake, with an island. Drag the black point anywhere and turn the ray. Each orange dot is a place where the ray crosses the lake’s boundary.">
        <DragSvg viewBox={`0 0 ${W} ${H}`} className="w-full block select-none rounded-xl bg-stone-50" onDrag={(_, q) => setP([Math.max(1, Math.min(W - 1, q[0])), Math.max(1, Math.min(H - 1, q[1]))])}>
          <path d={LAKE_D} fill="#93c5fd" fillRule="evenodd" stroke="#1d4ed8" strokeWidth={0.4} />
          <path d={ringPath(ISLAND)} fill="#bbf7d0" fillOpacity={0.9} />
          <line x1={p[0]} y1={p[1]} x2={end[0]} y2={end[1]} stroke="#b45309" strokeWidth={0.4} strokeDasharray="1.4 0.8" />
          {r.vertexHits.map((v, i) => (
            <circle key={`v${i}`} cx={v[0]} cy={v[1]} r={1.7} fill="none" stroke="#7c3aed" strokeWidth={0.4} />
          ))}
          {r.hits.map((h, i) => (
            <g key={i}>
              <circle cx={h[0]} cy={h[1]} r={1.1} fill="#f97316" stroke="#fff" strokeWidth={0.3} />
              <text x={h[0]} y={h[1] - 1.7} fontSize={2.2} textAnchor="middle" fill="#9a3412" fontWeight={700}>
                {i + 1}
              </text>
            </g>
          ))}
          <circle cx={p[0]} cy={p[1]} r={1.4} fill={inside ? '#1d4ed8' : '#1c1917'} stroke="#fff" strokeWidth={0.4} data-handle="p" style={{ cursor: 'grab' }} />
        </DragSvg>
      </Figure>
      {r.vertexHits.length > 0 && (
        <Callout tone={naiveInside === inside ? 'tip' : 'warn'} title="The ray runs through a corner">
          Two edges meet at the ringed corner, and the ray hits both of them at the same spot. Counting both would add 2 where the boundary is crossed only once. The half-open rule counts an edge only if one end is strictly above the ray and the other is on or below it, so a corner where the boundary passes through counts once and a corner the ray only grazes counts zero or two times.
          {naiveOn && naiveInside !== inside && ' Here the naive count gets the answer wrong.'}
        </Callout>
      )}
    </Lab>
  );
}

function WindingLab() {
  const [p, setP] = useState([70, 32]);
  const [walk, setWalk] = useState(100);
  const per = useMemo(() => RINGS.map((ring) => windingAngles(p, ring)), [p]);
  const totals = per.map((angs) => angs.reduce((s, x) => s + x, 0) / (2 * Math.PI));
  const net = Math.round(totals[0] + totals[1]);
  // walker on the outer ring
  const n = OUTER.length;
  const pos = (walk / 100) * n;
  const k = Math.min(n - 1, Math.floor(pos));
  const f = pos - k;
  const a = OUTER[k];
  const b = OUTER[(k + 1) % n];
  const walker = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  let swept = 0;
  for (let i = 0; i < k; i++) swept += per[0][i];
  {
    const ax = a[0] - p[0];
    const ay = a[1] - p[1];
    const bx = walker[0] - p[0];
    const by = walker[1] - p[1];
    swept += Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
  }
  const walked = [...OUTER.slice(0, k + 1), walker];
  return (
    <Lab
      aside={
        <>
          <Panel title="Walk the shoreline">
            <Slider label="Distance walked around the outer shore" value={walk} min={0} max={100} onChange={setWalk} unit="%" />
            <div className="text-sm text-stone-700">
              Turned so far: <b>{fmt((swept * 180) / Math.PI, 0)}°</b>
            </div>
          </Panel>
          <Panel title="Winding numbers">
            <StatGrid>
              <Stat label="Outer shore" value={fmt(totals[0], 2)} hint="turns around the point" />
              <Stat label="Island shore" value={fmt(totals[1], 2)} hint="wound the other way" />
              <Stat label="Net winding number" value={net} tone={net ? 'good' : 'neutral'} hint={net ? 'non-zero: inside' : 'zero: outside'} />
            </StatGrid>
          </Panel>
        </>
      }
    >
      <Figure caption="Stand at the point and keep facing someone who walks once around the shore. If you turn a full circle, you are inside. The island’s shore is stored running the other way, so it subtracts a turn.">
        <DragSvg viewBox={`0 0 ${W} ${H}`} className="w-full block select-none rounded-xl bg-stone-50" onDrag={(_, q) => setP([Math.max(1, Math.min(W - 1, q[0])), Math.max(1, Math.min(H - 1, q[1]))])}>
          <path d={LAKE_D} fill="#bfdbfe" fillRule="evenodd" stroke="#93c5fd" strokeWidth={0.4} />
          <path d={ringPath(ISLAND)} fill="#bbf7d0" />
          <path d={ringPath(walked, false)} fill="none" stroke="#1d4ed8" strokeWidth={1} strokeLinejoin="round" />
          {OUTER.map((v, i) => {
            const w2 = OUTER[(i + 1) % n];
            const mx = (v[0] + w2[0]) / 2;
            const my = (v[1] + w2[1]) / 2;
            const ang = (Math.atan2(w2[1] - v[1], w2[0] - v[0]) * 180) / Math.PI;
            return <path key={i} d="M-0.9,-0.8L0.9,0L-0.9,0.8Z" fill="#1d4ed8" transform={`translate(${mx} ${my}) rotate(${ang})`} opacity={0.6} />;
          })}
          {ISLAND.map((v, i) => {
            const w2 = ISLAND[(i + 1) % ISLAND.length];
            const mx = (v[0] + w2[0]) / 2;
            const my = (v[1] + w2[1]) / 2;
            const ang = (Math.atan2(w2[1] - v[1], w2[0] - v[0]) * 180) / Math.PI;
            return <path key={`i${i}`} d="M-0.9,-0.8L0.9,0L-0.9,0.8Z" fill="#15803d" transform={`translate(${mx} ${my}) rotate(${ang})`} opacity={0.7} />;
          })}
          <line x1={p[0]} y1={p[1]} x2={walker[0]} y2={walker[1]} stroke="#b45309" strokeWidth={0.4} />
          <circle cx={walker[0]} cy={walker[1]} r={1.1} fill="#f97316" stroke="#fff" strokeWidth={0.3} />
          <circle cx={p[0]} cy={p[1]} r={1.4} fill={net ? '#1d4ed8' : '#1c1917'} stroke="#fff" strokeWidth={0.4} data-handle="p" style={{ cursor: 'grab' }} />
        </DragSvg>
      </Figure>
    </Lab>
  );
}

const PONDS = [circleRing(14, 64, 3.5, 12), circleRing(96, 6, 3, 12), circleRing(76, 34, 4, 12)];
const POLYS = [
  { name: 'Sarwan Lake', rings: [OUTER, ISLAND] },
  ...PONDS.map((r, i) => ({ name: `Pond ${i + 1}`, rings: [r] })),
];
const BOXES = POLYS.map((poly) => bbox(poly.rings[0]));
const EDGES = POLYS.map((poly) => poly.rings.reduce((s, r) => s + r.length, 0));
const TOTAL_EDGES = EDGES.reduce((s, x) => s + x, 0);

function inRings(p, rings) {
  let inside = false;
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > p[1] !== yj > p[1] && xj + ((p[1] - yj) * (xi - xj)) / (yi - yj) > p[0]) inside = !inside;
    }
  return inside;
}

function BatchLab() {
  const [n, setN] = useState(600);
  const [useBox, setUseBox] = useState(true);
  const [seed, setSeed] = useState(3);
  const res = useMemo(() => {
    const rand = mulberry32(seed);
    const pts = Array.from({ length: n }, () => [rand() * W, rand() * H]);
    let tests = 0;
    let rejected = 0;
    const where = pts.map((p) => {
      let hit = -1;
      POLYS.forEach((poly, k) => {
        const b = BOXES[k];
        if (useBox && (p[0] < b.minX || p[0] > b.maxX || p[1] < b.minY || p[1] > b.maxY)) {
          rejected++;
          return;
        }
        tests += EDGES[k];
        if (inRings(p, poly.rings)) hit = k;
      });
      return hit;
    });
    return { pts, where, tests, rejected };
  }, [n, useBox, seed]);
  const inside = res.where.filter((k) => k >= 0).length;
  const naive = n * TOTAL_EDGES;
  return (
    <Lab
      aside={
        <>
          <Panel title="Test many points">
            <Slider label="Points" value={n} min={100} max={3000} step={100} onChange={setN} />
            <Toggle label="Check bounding boxes first" checked={useBox} onChange={setUseBox} />
            <Button onClick={() => setSeed((s) => s + 1)}>New random points</Button>
          </Panel>
          <Panel title="Work done">
            <StatGrid>
              <Stat label="Points in water" value={`${inside} of ${n}`} />
              <Stat label="Edge checks" value={res.tests.toLocaleString()} hint={useBox ? `${fmt((100 * res.tests) / naive, 0)}% of ${naive.toLocaleString()}` : 'every point against every edge'} tone={useBox ? 'good' : 'neutral'} />
              {useBox && <Stat label="Polygons ruled out by box" value={res.rejected.toLocaleString()} hint={`of ${(n * POLYS.length).toLocaleString()} point and polygon pairs`} />}
            </StatGrid>
          </Panel>
        </>
      }
    >
      <Figure caption="Random sample points over the lake and three ponds. Each dashed rectangle is a polygon’s bounding box: a point outside the box cannot be inside the polygon, so its edges never need checking.">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full block rounded-xl bg-stone-50">
          {POLYS.map((poly, k) => (
            <path key={k} d={poly.rings.map((r) => ringPath(r)).join('')} fill="#bfdbfe" fillRule="evenodd" stroke="#1d4ed8" strokeWidth={0.3} />
          ))}
          {useBox &&
            BOXES.map((b, k) => <rect key={k} x={b.minX} y={b.minY} width={b.maxX - b.minX} height={b.maxY - b.minY} fill="none" stroke="#7c3aed" strokeWidth={0.3} strokeDasharray="1 0.7" />)}
          {res.pts.map((p, i) => (
            <circle key={i} cx={p[0]} cy={p[1]} r={0.45} fill={res.where[i] >= 0 ? '#1d4ed8' : '#a8a29e'} />
          ))}
        </svg>
      </Figure>
      <CategoryLegend
        columns={3}
        items={[
          { color: '#1d4ed8', label: 'Inside a water body' },
          { color: '#a8a29e', label: 'Outside' },
          { color: '#7c3aed', label: 'Bounding box' },
        ]}
      />
      <Callout tone="info">A real layer may hold thousands of polygons. A spatial index such as an R-tree stores their boxes in a tree, so each point is compared with a handful of nearby boxes and only a few polygons get the full test.</Callout>
    </Lab>
  );
}

export default function PointInPolygon() {
  const [tab, setTab] = useState('ray');
  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { value: 'ray', label: 'Ray casting' },
          { value: 'winding', label: 'Winding number' },
          { value: 'batch', label: 'Many points' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'ray' ? <RayLab /> : tab === 'winding' ? <WindingLab /> : <BatchLab />}
    </div>
  );
}
