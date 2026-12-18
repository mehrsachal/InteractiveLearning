import { useMemo, useState } from 'react';
import polygonClipping from 'polygon-clipping';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Button, Callout, CategoryLegend } from '../../course/kit/ui';
import DragSvg from '../../course/kit/DragSvg';
import { PARCELS } from '../../course/studyArea';
import { area, dist, distToPolyline, segmentIntersection, multiPolygonPath, multiPolygonArea, centroid, fmt } from '../../course/kit/geom';

// ---------- Parcels: spaghetti versus shared nodes ----------

const W = 600;
const H = 400;
const FRAME = [[[0, 0], [W, 0], [W, H], [0, H]]];
const key = (p) => `${p[0]},${p[1]}`;

// Build the node table once: every distinct corner becomes one node.
const NODE_INDEX = new Map();
const NODES0 = [];
const TOPO = PARCELS.map((p) => ({
  id: p.id,
  ring: p.ring.map((v) => {
    const k = key(v);
    if (!NODE_INDEX.has(k)) {
      NODE_INDEX.set(k, NODES0.length);
      NODES0.push(v);
    }
    return NODE_INDEX.get(k);
  }),
}));

function edgeCounts() {
  const seen = new Map();
  TOPO.forEach((p) =>
    p.ring.forEach((a, i) => {
      const b = p.ring[(i + 1) % p.ring.length];
      const k = a < b ? `${a}-${b}` : `${b}-${a}`;
      seen.set(k, (seen.get(k) || 0) + 1);
    }),
  );
  return { edges: seen.size, shared: [...seen.values()].filter((n) => n > 1).length };
}
const EDGES = edgeCounts();
const STORED_SPAGHETTI = PARCELS.reduce((s, p) => s + p.ring.length, 0);

const cleanRings = () => PARCELS.map((p) => p.ring.map((v) => [...v]));

// Two typical digitising slips: corners placed a few metres off.
function withErrors() {
  const r = cleanRings();
  r[6][0] = [293.5, 128]; // P-107 north-west corner
  r[9][1] = [281, 262.5]; // P-110 north-east corner
  r[2][2] = [462.5, 127]; // P-103 south-east corner
  return r;
}

// Greedy clustering, as a GIS "integrate" or cluster-tolerance tool does.
function snapRings(rings, tol) {
  const clusters = [];
  const where = rings.map((r) =>
    r.map((p) => {
      let best = -1;
      let bd = Infinity;
      clusters.forEach((c, k) => {
        const d = dist(p, [c.x / c.n, c.y / c.n]);
        if (d <= tol && d < bd) (best = k), (bd = d);
      });
      if (best < 0) {
        clusters.push({ x: p[0], y: p[1], n: 1 });
        return clusters.length - 1;
      }
      clusters[best].x += p[0];
      clusters[best].y += p[1];
      clusters[best].n += 1;
      return best;
    }),
  );
  return where.map((r) => r.map((k) => [clusters[k].x / clusters[k].n, clusters[k].y / clusters[k].n]));
}

function bboxOf(ring) {
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function errors(rings) {
  const polys = rings.map((r) => [r]);
  const boxes = rings.map(bboxOf);
  const overlaps = [];
  for (let i = 0; i < polys.length; i++)
    for (let j = i + 1; j < polys.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      if (a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1]) continue;
      const mp = polygonClipping.intersection(polys[i], polys[j]);
      const ar = multiPolygonArea(mp);
      if (ar > 0.01) overlaps.push({ a: PARCELS[i].id, b: PARCELS[j].id, mp, area: ar });
    }
  const gapMp = polygonClipping.difference(FRAME, ...polys).filter((poly) => Math.abs(area(poly[0])) > 0.01);
  const sum = rings.reduce((s, r) => s + Math.abs(area(r)), 0);
  return { overlaps, gapMp, gapArea: multiPolygonArea(gapMp), overlapArea: overlaps.reduce((s, o) => s + o.area, 0), sum };
}

function ParcelLab() {
  const [mode, setMode] = useState('spaghetti');
  const [rings, setRings] = useState(withErrors);
  const [nodes, setNodes] = useState(NODES0);
  const [sel, setSel] = useState(6);
  const [tol, setTol] = useState(2);
  const [snapped, setSnapped] = useState(null);

  const shown = useMemo(() => (mode === 'topological' ? TOPO.map((p) => p.ring.map((k) => nodes[k])) : rings), [mode, rings, nodes]);
  const err = useMemo(() => errors(shown), [shown]);

  const clampP = ([x, y]) => [Math.max(0, Math.min(W, Math.round(x * 2) / 2)), Math.max(0, Math.min(H, Math.round(y * 2) / 2))];
  const onDrag = (id, p) => {
    const q = clampP(p);
    setSnapped(null);
    if (id.startsWith('n')) {
      const k = Number(id.slice(1));
      setNodes((ns) => ns.map((v, i) => (i === k ? q : v)));
    } else {
      const [pi, vi] = id.slice(1).split(':').map(Number);
      setRings((rs) => rs.map((r, i) => (i === pi ? r.map((v, j) => (j === vi ? q : v)) : r)));
    }
  };

  const snap = () => {
    const before = errors(rings);
    const next = snapRings(rings, tol);
    const after = errors(next);
    setRings(next);
    setSnapped({ tol, before: before.gapArea + before.overlapArea, after: after.gapArea + after.overlapArea });
  };

  const bad = err.overlapArea > 0.05 || err.gapArea > 0.05;

  return (
    <Lab
      aside={
        <>
          <Panel title="Storage">
            <Segmented
              options={[
                { value: 'spaghetti', label: 'Spaghetti' },
                { value: 'topological', label: 'Topological' },
              ]}
              value={mode}
              onChange={(m) => (setMode(m), setSnapped(null))}
            />
            <StatGrid>
              <Stat label="Coordinates stored" value={mode === 'spaghetti' ? STORED_SPAGHETTI : NODES0.length} hint={mode === 'spaghetti' ? '4 per parcel, repeated' : 'one per node'} />
              <Stat label="Edges" value={mode === 'spaghetti' ? STORED_SPAGHETTI : EDGES.edges} hint={mode === 'spaghetti' ? 'each parcel its own' : `${EDGES.shared} shared by two parcels`} />
            </StatGrid>
            <p className="text-sm text-stone-600">
              {mode === 'spaghetti'
                ? 'Click a parcel, then drag its corners. Only that parcel changes.'
                : 'Each dot is a node. Dragging it moves every parcel that uses it.'}
            </p>
          </Panel>
          <Panel title="Topology rules">
            <Rule ok={err.overlapArea <= 0.05} text="Must not overlap" detail={`${fmt(err.overlapArea, 1)} m² in ${err.overlaps.length} overlap${err.overlaps.length === 1 ? '' : 's'}`} />
            <Rule ok={err.gapArea <= 0.05} text="Must not have gaps" detail={`${fmt(err.gapArea, 1)} m² in ${err.gapMp.length} gap${err.gapMp.length === 1 ? '' : 's'}`} />
            <div className="text-xs text-stone-500">
              Parcel areas add up to {fmt(err.sum, 0)} m²; the surveyed block is {fmt(W * H, 0)} m².
            </div>
          </Panel>
          {mode === 'spaghetti' && (
            <Panel title="Clean up">
              <Slider label="Snapping tolerance" value={tol} min={0} max={10} step={0.5} onChange={setTol} unit=" m" />
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={snap}>
                  Snap vertices
                </Button>
                <Button onClick={() => (setRings(withErrors()), setSnapped(null))}>Load digitising errors</Button>
                <Button onClick={() => (setRings(cleanRings()), setSnapped(null))}>Clean copy</Button>
              </div>
              {snapped && (
                <div className="text-sm text-stone-700">
                  At {snapped.tol} m: errors went from {fmt(snapped.before, 1)} m² to {fmt(snapped.after, 1)} m².
                  {snapped.after > 0.05 ? ' Some corners were further apart than the tolerance.' : ' All slivers closed.'}
                </div>
              )}
            </Panel>
          )}
          {mode === 'topological' && <Button onClick={() => setNodes(NODES0)}>Reset nodes</Button>}
        </>
      }
    >
      <Figure caption="Twelve land parcels around Sarwan town, 600 m by 400 m. Gaps are amber, overlaps red. Slivers are often thin, so look closely.">
        <DragSvg viewBox="-12 -12 624 424" className="w-full block select-none" onDrag={onDrag}>
          <rect x={0} y={0} width={W} height={H} fill="#f5f5f4" stroke="#a8a29e" strokeDasharray="6 4" strokeWidth={1} />
          {shown.map((r, i) => {
            const on = mode === 'spaghetti' && i === sel;
            const c = centroid(r);
            return (
              <g key={PARCELS[i].id} onClick={() => mode === 'spaghetti' && setSel(i)} style={{ cursor: mode === 'spaghetti' ? 'pointer' : 'default' }}>
                <path d={`M${r.map((p) => p.join(',')).join('L')}Z`} fill={on ? 'rgba(124,58,237,0.16)' : 'rgba(255,255,255,0.85)'} stroke={on ? '#7c3aed' : '#57534e'} strokeWidth={on ? 2 : 1} strokeLinejoin="round" />
                <text x={c[0]} y={c[1]} textAnchor="middle" dominantBaseline="middle" className="fill-stone-500" fontSize={13}>
                  {PARCELS[i].id}
                </text>
              </g>
            );
          })}
          <path d={multiPolygonPath(err.gapMp)} fill="#f59e0b" stroke="#b45309" strokeWidth={1.2} pointerEvents="none" />
          {err.overlaps.map((o) => (
            <path key={`${o.a}${o.b}`} d={multiPolygonPath(o.mp)} fill="#ef4444" stroke="#b91c1c" strokeWidth={1.2} pointerEvents="none" />
          ))}
          {bad &&
            [...err.gapMp.map((poly) => centroid(poly[0])), ...err.overlaps.map((o) => centroid(o.mp[0][0]))].map((c, i) => (
              <circle key={i} cx={c[0]} cy={c[1]} r={14} fill="none" stroke="#dc2626" strokeWidth={1.5} strokeDasharray="3 3" pointerEvents="none" />
            ))}
          {mode === 'topological'
            ? nodes.map((p, k) => <circle key={k} cx={p[0]} cy={p[1]} r={6} fill="#7c3aed" stroke="#fff" strokeWidth={2} data-handle={`n${k}`} style={{ cursor: 'grab' }} />)
            : rings[sel].map((p, vi) => <rect key={vi} x={p[0] - 5.5} y={p[1] - 5.5} width={11} height={11} fill="#fff" stroke="#7c3aed" strokeWidth={2} data-handle={`p${sel}:${vi}`} style={{ cursor: 'grab' }} />)}
        </DragSvg>
      </Figure>
      <CategoryLegend
        columns={2}
        items={[
          { color: '#f59e0b', label: 'Gap: land in no parcel' },
          { color: '#ef4444', label: 'Overlap: land in two parcels' },
        ]}
      />
      {bad && mode === 'spaghetti' && (
        <Callout tone="warn">
          These slivers are a few metres wide, yet each one is land that is either owned twice or by nobody. The rule checks find them even when the eye cannot.
        </Callout>
      )}
    </Lab>
  );
}

function Rule({ ok, text, detail }) {
  return (
    <div className={`flex items-start gap-2 text-sm ${ok ? 'text-emerald-800' : 'text-rose-700'}`}>
      <span className="font-semibold">{ok ? '✓' : '✗'}</span>
      <span>
        <span className="font-medium">{text}</span>
        <span className="block text-xs opacity-80">{ok ? 'No errors' : detail}</span>
      </span>
    </div>
  );
}

// ---------- Roads: dangles and snapping tolerance ----------

// truth says what each end should be: join (meets another road), end (a real
// dead end) or edge (leaves the map).
const ROADS = [
  { id: 'main', name: 'Main road', coords: [[0, 210], [200, 200], [400, 195], [600, 190]], ends: ['edge', 'edge'], color: '#b45309', width: 5 },
  { id: 'school', name: 'School lane', coords: [[250, 30], [252, 120], [255, 192]], ends: ['end', 'join'], color: '#57534e', width: 3 },
  { id: 'mill', name: 'Mill road', coords: [[425, 188], [430, 290], [440, 400]], ends: ['join', 'edge'], color: '#57534e', width: 3 },
  { id: 'orchard', name: 'Orchard track', coords: [[80, 60], [90, 140], [100, 205]], ends: ['end', 'join'], color: '#57534e', width: 3 },
  { id: 'canal', name: 'Canal road', coords: [[0, 330], [150, 318], [300, 290], [419, 252]], ends: ['edge', 'join'], color: '#57534e', width: 3 },
  { id: 'footpath', name: 'Footpath to the farmhouse', coords: [[540, 191.5], [530, 250], [480, 300], [447, 302]], ends: ['join', 'end'], color: '#78716c', width: 2 },
];
const END_LABEL = { school: ['school gate', ''], orchard: ['orchard', ''], footpath: ['', 'farmhouse'] };

function endInfo(road, which) {
  const pts = road.coords;
  const p = which === 0 ? pts[0] : pts[pts.length - 1];
  const next = which === 0 ? pts[1] : pts[pts.length - 2];
  let near = { d: Infinity };
  let over = null;
  for (const other of ROADS) {
    if (other === road) continue;
    const r = distToPolyline(p, other.coords);
    if (r.d < near.d) near = { ...r, to: other.id };
    for (let i = 1; i < other.coords.length; i++) {
      const x = segmentIntersection(p, next, other.coords[i - 1], other.coords[i]);
      if (x && dist(p, x) > 0.01 && (!over || dist(p, x) < over.d)) over = { d: dist(p, x), q: x, to: other.id };
    }
  }
  return { p, near, over };
}

const ENDS = ROADS.flatMap((road) =>
  [0, 1].filter((w) => road.ends[w] !== 'edge').map((w) => ({ road, which: w, truth: road.ends[w], ...endInfo(road, w) })),
);

function classify(e, tol) {
  if (e.near.d < 0.01) return { state: 'node', to: e.near.to, q: e.p };
  if (e.over && e.over.d <= tol) return { state: 'trimmed', to: e.over.to, q: e.over.q, d: e.over.d };
  if (e.near.d <= tol) return { state: 'snapped', to: e.near.to, q: e.near.q, d: e.near.d };
  return { state: 'dangle', d: e.over ? e.over.d : e.near.d, kind: e.over ? 'overshoot' : 'undershoot' };
}

function components(links) {
  const parent = Object.fromEntries(ROADS.map((r) => [r.id, r.id]));
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  links.forEach(([a, b]) => (parent[find(a)] = find(b)));
  return new Set(ROADS.map((r) => find(r.id))).size;
}

function NetworkLab() {
  const [tol, setTol] = useState(0);
  const res = useMemo(() => ENDS.map((e) => ({ ...e, ...classify(e, tol) })), [tol]);
  const links = res.filter((r) => r.state !== 'dangle').map((r) => [r.road.id, r.to]);
  const parts = components(links);
  const missed = res.filter((r) => r.truth === 'join' && r.state === 'dangle');
  const falseJoins = res.filter((r) => r.truth === 'end' && r.state !== 'dangle');
  const fixed = res.filter((r) => r.truth === 'join' && (r.state === 'snapped' || r.state === 'trimmed'));

  // Geometry after clean-up: move each joined end to its snap point.
  const drawn = ROADS.map((road) => {
    const pts = road.coords.map((p) => [...p]);
    res.filter((r) => r.road === road && r.state !== 'dangle').forEach((r) => (pts[r.which ? pts.length - 1 : 0] = r.q));
    return { ...road, pts };
  });

  const color = (r) => {
    if (r.state === 'dangle') return r.truth === 'join' ? '#dc2626' : '#a8a29e';
    return r.truth === 'end' ? '#dc2626' : '#059669';
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Snapping tolerance">
            <Slider label="Join ends closer than" value={tol} min={0} max={25} step={0.5} onChange={setTol} unit=" m" />
            <StatGrid>
              <Stat label="Separate networks" value={parts} tone={parts === 1 ? 'good' : 'bad'} hint={parts === 1 ? 'every road reachable' : 'some roads unreachable'} />
              <Stat label="Errors fixed" value={`${fixed.length} of 3`} tone={fixed.length === 3 ? 'good' : 'neutral'} />
              <Stat label="Errors left" value={missed.length} tone={missed.length ? 'bad' : 'good'} />
              <Stat label="False joins" value={falseJoins.length} tone={falseJoins.length ? 'bad' : 'good'} />
            </StatGrid>
          </Panel>
          <Panel title="Every line end">
            <div className="space-y-1.5">
              {res.map((r) => (
                <div key={`${r.road.id}${r.which}`} className="text-sm flex gap-2">
                  <span className="mt-1.5 w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color(r) }} />
                  <span>
                    <span className="font-medium">{r.road.name}</span>, {END_LABEL[r.road.id]?.[r.which] || (r.which ? 'far end' : 'near end')}:{' '}
                    <span className="text-stone-600">{describe(r)}</span>
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </>
      }
    >
      <Figure caption="A road network digitised from imagery. Circles show the snapping tolerance around each line end. Green ends are joined, red ones are errors, grey ones are real dead ends.">
        <svg viewBox="-12 -12 624 424" className="w-full block">
          <rect x={0} y={0} width={W} height={H} fill="#f7fee7" stroke="#d6d3d1" />
          {drawn.map((r) => (
            <path key={r.id} d={`M${r.pts.map((p) => p.join(',')).join('L')}`} fill="none" stroke={r.color} strokeWidth={r.width} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {res.map((r) => (
            <g key={`${r.road.id}${r.which}`}>
              {tol > 0 && <circle cx={r.p[0]} cy={r.p[1]} r={tol} fill="rgba(124,58,237,0.08)" stroke="#7c3aed" strokeWidth={0.8} strokeDasharray="3 2" />}
              {r.state !== 'dangle' && r.state !== 'node' && <line x1={r.p[0]} y1={r.p[1]} x2={r.q[0]} y2={r.q[1]} stroke={color(r)} strokeWidth={1.5} strokeDasharray="2 2" />}
              <circle cx={(r.state === 'dangle' ? r.p : r.q)[0]} cy={(r.state === 'dangle' ? r.p : r.q)[1]} r={5} fill={color(r)} stroke="#fff" strokeWidth={1.5} />
            </g>
          ))}
          <text x={250} y={22} textAnchor="middle" fontSize={12} className="fill-stone-600">
            School
          </text>
          <rect x={455} y={296} width={14} height={12} fill="#78716c" />
          <text x={462} y={325} textAnchor="middle" fontSize={12} className="fill-stone-600">
            Farmhouse
          </text>
          <text x={80} y={50} textAnchor="middle" fontSize={12} className="fill-stone-600">
            Orchard
          </text>
        </svg>
      </Figure>
      {falseJoins.length > 0 && (
        <Callout tone="bad" title="The tolerance is now too large">
          The footpath really does stop at the farmhouse, {fmt(falseJoins[0].near.d, 1)} m from the Mill road. Joining it invents a short cut that does not exist, and a routing tool will send people through someone’s yard.
        </Callout>
      )}
      {!falseJoins.length && !missed.length && (
        <Callout tone="tip" title="A good tolerance">
          Every digitising error is closed and every real dead end is left alone. Any value from about {fmt(Math.max(...ENDS.filter((e) => e.truth === 'join').map((e) => Math.min(e.near.d, e.over?.d ?? Infinity))), 1)} m up to just under {fmt(Math.min(...ENDS.filter((e) => e.truth === 'end').map((e) => e.near.d)), 1)} m works here.
        </Callout>
      )}
    </Lab>
  );
}

function describe(r) {
  const to = ROADS.find((x) => x.id === r.to)?.name;
  if (r.state === 'node') return `meets the ${to} at a node.`;
  if (r.state === 'trimmed') return `overshot the ${to} by ${fmt(r.d, 1)} m; trimmed back to it.`;
  if (r.state === 'snapped') return r.truth === 'end' ? `pulled ${fmt(r.d, 1)} m onto the ${to}. False join.` : `undershot by ${fmt(r.d, 1)} m; snapped to the ${to}.`;
  if (r.truth === 'end') return 'a real dead end. Leave it.';
  return `dangle: ${r.kind} of ${fmt(r.d, 1)} m. The roads do not connect.`;
}

export default function Topology() {
  const [tab, setTab] = useState('parcels');
  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { value: 'parcels', label: 'Parcels: shared boundaries' },
          { value: 'roads', label: 'Roads: dangles and snapping' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'parcels' ? <ParcelLab /> : <NetworkLab />}
    </div>
  );
}
