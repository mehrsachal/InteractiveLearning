import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Button, Callout, CategoryLegend, MiniTable, Toggle } from '../../course/kit/ui';
import { douglasPeucker, distToSegment, distToPolyline, lineLength, segmentIntersection, fmt } from '../../course/kit/geom';
import { mulberry32 } from '../../course/kit/rng';

// ---------- Part 1: one short track, step by step ----------

const TRACK = [
  [20, 220], [60, 200], [95, 215], [130, 170], [160, 160], [190, 122], [230, 135], [260, 90],
  [300, 100], [330, 62], [370, 80], [410, 70], [450, 112], [480, 96], [520, 142], [560, 130],
];

function stateAt(trace, k, n) {
  const kept = new Set([0, n - 1]);
  const dropped = new Set();
  for (let s = 0; s < k; s++) {
    const t = trace[s];
    if (t.kept) kept.add(t.far);
    else for (let i = t.from + 1; i < t.to; i++) dropped.add(i);
  }
  return { kept, dropped };
}

function StepLab() {
  const [tol, setTol] = useState(25);
  const [k, setK] = useState(0);
  const trace = useMemo(() => {
    const t = [];
    douglasPeucker(TRACK, tol, t);
    return t;
  }, [tol]);
  const step = Math.min(k, trace.length);
  const { kept, dropped } = stateAt(trace, step, TRACK.length);
  const cur = step < trace.length ? trace[step] : null;
  const keptIdx = [...kept].sort((a, b) => a - b);
  const perp = cur ? distToSegment(TRACK[cur.far], TRACK[cur.from], TRACK[cur.to]) : null;

  return (
    <Lab
      aside={
        <>
          <Panel title="Douglas–Peucker">
            <Slider label="Tolerance" value={tol} min={5} max={80} step={1} onChange={(v) => (setTol(v), setK(0))} unit=" m" />
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setK(Math.max(0, step - 1))} disabled={step === 0}>
                Back
              </Button>
              <Button variant="primary" onClick={() => setK(step + 1)} disabled={!cur}>
                Next step
              </Button>
              <Button onClick={() => setK(trace.length)} disabled={!cur}>
                Run to the end
              </Button>
              <Button onClick={() => setK(0)}>Restart</Button>
            </div>
            <StatGrid>
              <Stat label="Step" value={`${step} of ${trace.length}`} />
              <Stat label="Vertices kept" value={cur ? `${kept.size} so far` : `${kept.size} of ${TRACK.length}`} tone={cur ? 'neutral' : 'accent'} />
            </StatGrid>
          </Panel>
          <Panel title={cur ? `Step ${step + 1}` : 'Finished'}>
            {cur ? (
              <p className="text-sm text-stone-700 leading-relaxed">
                Trend line from vertex {cur.from} to vertex {cur.to}. The furthest vertex between them is <b>{cur.far}</b>, at <b>{fmt(cur.d, 1)} m</b>.{' '}
                {cur.kept ? (
                  <>
                    That is more than the {tol} m tolerance, so vertex {cur.far} is <span className="text-emerald-700 font-medium">kept</span>, and the two halves {cur.from}–{cur.far} and {cur.far}–{cur.to} are tested next.
                  </>
                ) : (
                  <>
                    That is within the {tol} m tolerance, so every vertex between {cur.from} and {cur.to} is <span className="text-rose-700 font-medium">dropped</span>.
                  </>
                )}
              </p>
            ) : (
              <p className="text-sm text-stone-700 leading-relaxed">
                Every stretch has been tested. {kept.size} of {TRACK.length} vertices remain, and no dropped vertex is more than {tol} m from the simplified line.
              </p>
            )}
          </Panel>
        </>
      }
    >
      <Figure caption="A 600 m hill track with 16 vertices. The shaded band is the tolerance either side of the current trend line.">
        <svg viewBox="0 20 580 230" className="w-full block">
          <defs>
            <pattern id="ls-grid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M50 0H0V50" fill="none" stroke="#e7e5e4" strokeWidth="1" />
            </pattern>
          </defs>
          <rect x={0} y={20} width={580} height={230} fill="url(#ls-grid)" />
          <path d={`M${TRACK.map((p) => p.join(',')).join('L')}`} fill="none" stroke="#d6d3d1" strokeWidth={2.5} strokeLinejoin="round" />
          {cur && (
            <g>
              <line x1={TRACK[cur.from][0]} y1={TRACK[cur.from][1]} x2={TRACK[cur.to][0]} y2={TRACK[cur.to][1]} stroke="rgba(124,58,237,0.13)" strokeWidth={tol * 2} />
              <line x1={TRACK[cur.from][0]} y1={TRACK[cur.from][1]} x2={TRACK[cur.to][0]} y2={TRACK[cur.to][1]} stroke="#7c3aed" strokeWidth={1.5} strokeDasharray="5 4" />
              <line x1={TRACK[cur.far][0]} y1={TRACK[cur.far][1]} x2={perp.q[0]} y2={perp.q[1]} stroke={cur.kept ? '#059669' : '#dc2626'} strokeWidth={2} />
              <text x={(TRACK[cur.far][0] + perp.q[0]) / 2 + 6} y={(TRACK[cur.far][1] + perp.q[1]) / 2} fontSize={12} className={cur.kept ? 'fill-emerald-700' : 'fill-rose-700'}>
                {fmt(cur.d, 1)} m
              </text>
            </g>
          )}
          <path d={`M${keptIdx.map((i) => TRACK[i].join(',')).join('L')}`} fill="none" stroke="#7c3aed" strokeWidth={2.5} strokeLinejoin="round" />
          {TRACK.map((p, i) => {
            const isKept = kept.has(i);
            const isDropped = dropped.has(i);
            const isFar = cur && cur.far === i;
            return (
              <g key={i}>
                <circle cx={p[0]} cy={p[1]} r={isFar ? 6.5 : 5} fill={isKept ? '#7c3aed' : isDropped ? '#fff' : '#44403c'} stroke={isDropped ? '#a8a29e' : isFar ? '#f59e0b' : '#fff'} strokeWidth={isFar ? 2.5 : 1.5} />
                <text x={p[0]} y={p[1] + (i % 2 ? -10 : 17)} textAnchor="middle" fontSize={10} className={isDropped ? 'fill-stone-400' : 'fill-stone-700'}>
                  {i}
                </text>
              </g>
            );
          })}
        </svg>
      </Figure>
      <CategoryLegend
        columns={2}
        items={[
          { color: '#7c3aed', label: 'Kept vertex' },
          { color: '#44403c', label: 'Not yet tested' },
          { color: '#d6d3d1', label: 'Dropped vertex' },
          { color: '#f59e0b', label: 'Furthest vertex in this step' },
        ]}
      />
    </Lab>
  );
}

// ---------- Part 2: a river reach and the road beside it ----------

const LEN = 3600;
function makeLines() {
  const rand = mulberry32(17);
  const waves = Array.from({ length: 6 }, () => ({ l: 28 + rand() * 45, a: 2 + rand() * 4, ph: rand() * 6.3 }));
  const smooth = (x) => 330 + 170 * Math.sin((2 * Math.PI * x) / 1500 + 0.5) + 60 * Math.sin((2 * Math.PI * x) / 560 + 1.3);
  const river = [];
  for (let x = 0; x <= LEN; x += 9) {
    let y = smooth(x) + 18 * Math.sin((2 * Math.PI * x) / 110 + 0.4);
    waves.forEach((w) => (y += w.a * Math.sin((2 * Math.PI * x) / w.l + w.ph)));
    river.push([x, y]);
  }
  const road = [];
  for (let x = 0; x <= LEN; x += 30) road.push([x, smooth(x) - 72 + 7 * Math.sin((2 * Math.PI * x) / 240)]);
  return { river, road };
}
const { river: RIVER, road: ROAD } = makeLines();

// y of an x-monotonic line at x, by linear interpolation.
function yAt(line, x) {
  let i = 1;
  while (i < line.length - 1 && line[i][0] < x) i++;
  const [a, b] = [line[i - 1], line[i]];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}

// Buildings on the inside of river bends; side is +1 below the river, -1 above.
const BUILDINGS = [
  { name: 'School', x: 336, off: 25 },
  { name: 'Ferry house', x: 904, off: 45 },
  { name: 'Water mill', x: 1779, off: -30 },
  { name: 'Farmhouse', x: 2593, off: 40 },
  { name: 'Orchard hut', x: 3228, off: -30 },
].map((b) => {
  const p = [b.x, yAt(RIVER, b.x) + b.off];
  return { ...b, p, side: Math.sign(b.off), d: distToPolyline(p, RIVER).d };
});

// Visvalingam–Whyatt: the order in which vertices are removed, so any vertex
// count can be read off without recomputing.
function vwRank(pts) {
  const n = pts.length;
  const prev = pts.map((_, i) => i - 1);
  const next = pts.map((_, i) => i + 1);
  const alive = new Uint8Array(n).fill(1);
  const tri = (i) => {
    const a = pts[prev[i]];
    const b = pts[i];
    const c = pts[next[i]];
    return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
  };
  const eff = pts.map((_, i) => (i === 0 || i === n - 1 ? Infinity : tri(i)));
  const removedAt = new Array(n).fill(Infinity);
  let floor = 0;
  for (let r = 0; r < n - 2; r++) {
    let m = -1;
    for (let i = 1; i < n - 1; i++) if (alive[i] && (m < 0 || eff[i] < eff[m])) m = i;
    floor = Math.max(floor, eff[m]);
    alive[m] = 0;
    removedAt[m] = r;
    const p = prev[m];
    const q = next[m];
    next[p] = q;
    prev[q] = p;
    if (p > 0) eff[p] = Math.max(floor, tri(p));
    if (q < n - 1) eff[q] = Math.max(floor, tri(q));
  }
  return removedAt;
}
const VW_RANK = vwRank(RIVER);
const keepVW = (count) => {
  const drop = RIVER.length - count;
  return RIVER.map((_, i) => i).filter((i) => VW_RANK[i] >= drop);
};
const keepNth = (count) => Array.from({ length: count }, (_, i) => Math.round((i * (RIVER.length - 1)) / (count - 1)));

function maxDeviation(orig, simp) {
  let m = 0;
  for (const p of orig) m = Math.max(m, distToPolyline(p, simp).d);
  return m;
}

function crossings(a, b) {
  const out = [];
  for (let i = 1; i < a.length; i++)
    for (let j = 1; j < b.length; j++) {
      const x = segmentIntersection(a[i - 1], a[i], b[j - 1], b[j]);
      if (x) out.push(x);
    }
  return out;
}

const METHODS = [
  { id: 'dp', label: 'Douglas–Peucker', color: '#7c3aed' },
  { id: 'vw', label: 'Visvalingam–Whyatt', color: '#0891b2' },
  { id: 'nth', label: 'Every nth vertex', color: '#ea580c' },
];
const ORIG_LEN = lineLength(RIVER);

function RiverLab() {
  const [tol, setTol] = useState(20);
  const [show, setShow] = useState('dp');
  const [roadToo, setRoadToo] = useState(false);
  const [showOrig, setShowOrig] = useState(true);

  const res = useMemo(() => {
    const dpIdx = douglasPeucker(RIVER, tol);
    const count = dpIdx.length;
    const sets = { dp: dpIdx, vw: keepVW(count), nth: keepNth(count) };
    return METHODS.map((m) => {
      const pts = sets[m.id].map((i) => RIVER[i]);
      return { ...m, pts, n: pts.length, len: lineLength(pts) / ORIG_LEN, dev: maxDeviation(RIVER, pts) };
    });
  }, [tol]);
  const roadS = useMemo(() => (roadToo ? douglasPeucker(ROAD, tol).map((i) => ROAD[i]) : ROAD), [tol, roadToo]);
  const cur = res.find((r) => r.id === show);
  const hits = useMemo(() => crossings(cur.pts, roadS), [cur, roadS]);
  const moved = BUILDINGS.filter((b) => Math.sign(b.p[1] - yAt(cur.pts, b.p[0])) !== b.side);
  const gap = useMemo(() => Math.min(...ROAD.map((p) => distToPolyline(p, RIVER).d)), []);

  return (
    <Lab
      aside={
        <>
          <Panel title="Simplify">
            <Slider label="Douglas–Peucker tolerance" value={tol} min={1} max={120} step={1} onChange={setTol} unit=" m" />
            <p className="text-xs text-stone-500">The other two methods are set to keep the same number of vertices, so the comparison is fair.</p>
            <Segmented options={METHODS.map((m) => ({ value: m.id, label: m.label }))} value={show} onChange={setShow} wrap />
            <Toggle label="Show the original line" checked={showOrig} onChange={setShowOrig} />
            <Toggle label="Simplify the road too, with the same tolerance" checked={roadToo} onChange={setRoadToo} hint="Each line is simplified on its own, as most tools do." />
          </Panel>
          <Panel title="Result">
            <StatGrid>
              <Stat label="Vertices" value={`${cur.n} of ${RIVER.length}`} hint={`${fmt((100 * cur.n) / RIVER.length, 1)}% kept`} />
              <Stat label="Max deviation" value={`${fmt(cur.dev, 1)} m`} tone={cur.dev > 60 ? 'bad' : 'neutral'} />
              <Stat label="Length kept" value={`${fmt(cur.len * 100, 1)}%`} hint={`of ${fmt(ORIG_LEN / 1000, 2)} km`} />
              <Stat label="Road crossings" value={hits.length} tone={hits.length ? 'bad' : 'good'} hint={hits.length ? 'topology broken' : 'none, as in reality'} />
              <Stat label="Buildings on the wrong bank" value={`${moved.length} of ${BUILDINGS.length}`} tone={moved.length ? 'bad' : 'good'} />
            </StatGrid>
          </Panel>
        </>
      }
    >
      <Figure caption={`A 3.6 km reach of the Sarwan river, digitised with a vertex every 9 m, the valley road that runs beside it (never closer than ${fmt(gap, 0)} m) and five buildings near the banks.`}>
        <svg viewBox="-20 60 3640 560" className="w-full block">
          <rect x={-20} y={60} width={3640} height={560} fill="#f7fee7" />
          {showOrig && <path d={`M${RIVER.map((p) => p.join(',')).join('L')}`} fill="none" stroke="#93c5fd" strokeWidth={14} strokeLinejoin="round" />}
          <path d={`M${roadS.map((p) => p.join(',')).join('L')}`} fill="none" stroke="#a16207" strokeWidth={9} strokeLinejoin="round" />
          <path d={`M${cur.pts.map((p) => p.join(',')).join('L')}`} fill="none" stroke={cur.color} strokeWidth={6} strokeLinejoin="round" />
          {cur.n <= 120 && cur.pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={11} fill={cur.color} stroke="#fff" strokeWidth={3} />)}
          {BUILDINGS.map((b) => {
            const wrong = moved.includes(b);
            return (
              <g key={b.name}>
                <rect x={b.p[0] - 14} y={b.p[1] - 14} width={28} height={28} fill={wrong ? '#dc2626' : '#44403c'} stroke="#fff" strokeWidth={4} />
                <text x={b.p[0]} y={b.p[1] + (b.side > 0 ? 62 : -32)} textAnchor="middle" fontSize={38} className={wrong ? 'fill-rose-700' : 'fill-stone-700'}>
                  {b.name}
                </text>
              </g>
            );
          })}
          {hits.map((p, i) => (
            <circle key={`x${i}`} cx={p[0]} cy={p[1]} r={38} fill="none" stroke="#dc2626" strokeWidth={8} />
          ))}
          <line x1={3000} y1={590} x2={3500} y2={590} stroke="#44403c" strokeWidth={6} />
          <text x={3250} y={575} textAnchor="middle" fontSize={44} className="fill-stone-600">
            500 m
          </text>
        </svg>
      </Figure>
      <MiniTable
        columns={[
          { key: 'label', label: 'Method' },
          { key: 'n', label: 'Vertices', align: 'right' },
          { key: 'dev', label: 'Max deviation', align: 'right', render: (r) => `${fmt(r.dev, 1)} m` },
          { key: 'len', label: 'Length kept', align: 'right', render: (r) => `${fmt(r.len * 100, 1)}%` },
        ]}
        rows={res.map((r) => ({ ...r, key: r.id }))}
        highlight={(r) => r.id === show}
        onRowClick={(r) => setShow(r.id)}
      />
      {(hits.length > 0 || moved.length > 0) && (
        <Callout tone="bad" title="Simplification has broken topology">
          {moved.length > 0 && `The ${moved.map((b) => b.name.toLowerCase()).join(' and the ')} ${moved.length === 1 ? 'now sits' : 'now sit'} on the wrong bank: the simplified river cut across the inside of the bend, ${fmt(Math.min(...moved.map((b) => b.d)), 0)} m from the real bank. `}
          {hits.length > 0 && `The road and river cross ${hits.length === 1 ? 'once' : `${hits.length} times`}, though they never meet in the original data. `}
          A topology-preserving method would refuse to drop the vertices that cause this.
        </Callout>
      )}
      {!hits.length && cur.id === 'nth' && cur.n < RIVER.length / 4 && (
        <Callout tone="warn">Keeping every nth vertex ignores the shape, so whole bends can vanish while straight stretches keep vertices they do not need.</Callout>
      )}
    </Lab>
  );
}

export default function LineSimplification() {
  const [tab, setTab] = useState('step');
  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { value: 'step', label: 'Step through the algorithm' },
          { value: 'river', label: 'Compare methods on a river' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'step' ? <StepLab /> : <RiverLab />}
    </div>
  );
}
