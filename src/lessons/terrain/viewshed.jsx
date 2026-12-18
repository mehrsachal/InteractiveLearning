import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout, CategoryLegend, Button } from '../../course/kit/ui';
import ValleyMap, { Places } from '../../course/valley/ValleyMap';
import { getValley, N, CELL } from '../../course/studyArea';
import { getValleyLayers } from '../../course/valleyLayers';
import { viewshed } from '../../course/kit/terrain';
import { fmt } from '../../course/kit/geom';

const R_EARTH = 6371000;
const K_REFRACTION = 0.13;

function sampler(dem) {
  return (x, y) => {
    const fx0 = Math.max(0, Math.min(N - 1, x - 0.5));
    const fy0 = Math.max(0, Math.min(N - 1, y - 0.5));
    const c0 = Math.min(N - 2, Math.floor(fx0));
    const r0 = Math.min(N - 2, Math.floor(fy0));
    const fx = fx0 - c0;
    const fy = fy0 - r0;
    const z = (c, r) => dem.data[r * N + c];
    return (z(c0, r0) * (1 - fx) + z(c0 + 1, r0) * fx) * (1 - fy) + (z(c0, r0 + 1) * (1 - fx) + z(c0 + 1, r0 + 1) * fx) * fy;
  };
}

const SITES = [
  { key: 'town', label: 'Sarwan Town', cell: [68, 54] },
  { key: 'kund', label: 'Side valley near Kund', cell: [84, 55] },
  { key: 'peak', label: 'Highest peak', cell: [109, 8] },
  { key: 'shoulder', label: 'North-east shoulder', cell: [102, 14] },
  { key: 'west', label: 'West slope above Banda', cell: [38, 70] },
];
const SITE_WEST = SITES.find((s) => s.key === 'west').cell;

// ---------------------------------------------------------------- line of sight
function LineOfSight({ v }) {
  const sample = useMemo(() => sampler(v.dem), [v]);
  const [obs, setObs] = useState([68.5, 54.5]);
  const [tgt, setTgt] = useState([99.5, 49.5]);
  const [hObs, setHObs] = useState(2);
  const [hTgt, setHTgt] = useState(2);
  const [curv, setCurv] = useState(false);

  const res = useMemo(() => {
    const lenCells = Math.hypot(tgt[0] - obs[0], tgt[1] - obs[1]);
    const len = lenCells * CELL;
    const n = Math.max(2, Math.ceil(lenCells * 4));
    const drop = (d) => (curv ? (d * d * (1 - K_REFRACTION)) / (2 * R_EARTH) : 0);
    const z0 = sample(obs[0], obs[1]) + hObs;
    const zt = sample(tgt[0], tgt[1]) + hTgt - drop(len);
    const pts = [];
    let worst = null;
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      const d = len * t;
      const ground = sample(obs[0] + (tgt[0] - obs[0]) * t, obs[1] + (tgt[1] - obs[1]) * t) - drop(d);
      const sight = z0 + (zt - z0) * t;
      pts.push({ d, ground, sight, t });
      if (s > 0 && s < n) {
        const above = ground - sight;
        if (!worst || above > worst.above) worst = { above, d, t };
      }
    }
    return { pts, len, z0, zt, worst, visible: !worst || worst.above <= 0, curvDrop: drop(len) };
  }, [obs, tgt, hObs, hTgt, curv, sample]);

  const W = 640;
  const H = 220;
  const P = { l: 52, r: 12, t: 14, b: 28 };
  const zs = res.pts.flatMap((p) => [p.ground, p.sight]);
  const lo = Math.min(...zs) - 40;
  const hi = Math.max(...zs) + 40;
  const px = (d) => P.l + (d / Math.max(1, res.len)) * (W - P.l - P.r);
  const py = (z) => P.t + ((hi - z) / (hi - lo)) * (H - P.t - P.b);
  const ground = res.pts.map((p, i) => `${i ? 'L' : 'M'}${px(p.d).toFixed(1)},${py(p.ground).toFixed(1)}`).join('');
  const zStep = [50, 100, 200, 500, 1000].find((s) => (hi - lo) / s <= 6) || 2000;
  const ticks = [];
  for (let z = Math.ceil(lo / zStep) * zStep; z <= hi; z += zStep) ticks.push(z);
  const block = res.worst && res.worst.above > 0 ? res.pts.find((p) => p.t === res.worst.t) : null;
  const blockXY = block ? [obs[0] + (tgt[0] - obs[0]) * block.t, obs[1] + (tgt[1] - obs[1]) * block.t] : null;

  const move = (x, y) => {
    if (Math.hypot(x - obs[0], y - obs[1]) <= Math.hypot(x - tgt[0], y - tgt[1])) setObs([x, y]);
    else setTgt([x, y]);
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Heights above the ground">
            <Slider label="Observer" value={hObs} min={0} max={50} onChange={setHObs} unit=" m" />
            <Slider label="Target" value={hTgt} min={0} max={50} onChange={setHTgt} unit=" m" />
            <Toggle label="Allow for the curve of the Earth" checked={curv} onChange={setCurv} hint={`drops the far end by ${fmt(res.curvDrop, 1)} m here`} />
          </Panel>
          <StatGrid cols={1}>
            <Stat label="Can the observer see the target?" value={res.visible ? 'Yes' : 'No'} tone={res.visible ? 'good' : 'bad'} hint={res.visible ? `the sight line clears the ground by at least ${fmt(-res.worst?.above || 0, 0)} m` : `ground ${fmt(res.worst.above, 0)} m above the sight line, ${fmt(res.worst.d / 1000, 2)} km out`} />
          </StatGrid>
          <div className="text-xs text-stone-500">Click the map to move the nearer of the two points.</div>
        </>
      }
    >
      <Figure caption="O is the observer and T the target. Click the map to move whichever is nearer.">
        <ValleyMap base="hillshade" onCell={(c, r, e, x, y) => move(x, y)}>
          <g pointerEvents="none">
            <Places labels />
            <line x1={obs[0]} y1={obs[1]} x2={tgt[0]} y2={tgt[1]} stroke={res.visible ? '#16a34a' : '#dc2626'} strokeWidth={2.2} vectorEffect="non-scaling-stroke" />
            {blockXY && <circle cx={blockXY[0]} cy={blockXY[1]} r={1.6} fill="#dc2626" stroke="white" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />}
            {[
              ['O', obs],
              ['T', tgt],
            ].map(([t, p]) => (
              <g key={t}>
                <circle cx={p[0]} cy={p[1]} r={1.7} fill="#f59e0b" stroke="#111827" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                <text x={p[0] + 2.4} y={p[1] - 2} fontSize={4} fontWeight={700} fill="#111827" stroke="white" strokeWidth={0.8} paintOrder="stroke">
                  {t}
                </text>
              </g>
            ))}
          </g>
        </ValleyMap>
      </Figure>
      <Figure caption="Profile under the line of sight. The straight line runs from the observer’s eye to the target; any ground above it blocks the view.">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          {ticks.map((z) => (
            <g key={z}>
              <line x1={P.l} x2={W - P.r} y1={py(z)} y2={py(z)} stroke="#e7e5e4" />
              <text x={P.l - 6} y={py(z)} fontSize={11} textAnchor="end" dominantBaseline="middle" fill="#78716c">
                {z.toLocaleString()}
              </text>
            </g>
          ))}
          <path d={`${ground}L${px(res.len)},${H - P.b}L${P.l},${H - P.b}Z`} fill="#d6c7a8" />
          <path d={ground} fill="none" stroke="#3f2a14" strokeWidth={1.5} />
          <line x1={px(0)} y1={py(res.z0)} x2={px(res.len)} y2={py(res.zt)} stroke={res.visible ? '#16a34a' : '#dc2626'} strokeWidth={2} strokeDasharray={res.visible ? undefined : '6 4'} />
          {block && <circle cx={px(block.d)} cy={py(block.ground)} r={4} fill="#dc2626" />}
          <text x={px(0) + 4} y={py(res.z0) - 8} fontSize={12} fontWeight={700}>O</text>
          <text x={px(res.len) - 4} y={py(res.zt) - 8} fontSize={12} fontWeight={700} textAnchor="end">T</text>
          <text x={W - P.r} y={H - 8} fontSize={11} textAnchor="end" fill="#78716c">{fmt(res.len / 1000, 2)} km</text>
        </svg>
      </Figure>
    </Lab>
  );
}

// ---------------------------------------------------------------- viewshed
function Viewshed({ v }) {
  const { households } = getValleyLayers();
  const [obsA, setObsA] = useState(SITES[0].cell);
  const [obsB, setObsB] = useState(null);
  const [active, setActive] = useState('A');
  const [hObs, setHObs] = useState(10);
  const [hTgt, setHTgt] = useState(2);
  const [curv, setCurv] = useState(false);

  const visA = useMemo(() => viewshed(v.dem, obsA[0], obsA[1], hObs, hTgt, curv), [v, obsA, hObs, hTgt, curv]);
  const visB = useMemo(() => (obsB ? viewshed(v.dem, obsB[0], obsB[1], hObs, hTgt, curv) : null), [v, obsB, hObs, hTgt, curv]);

  const stats = useMemo(() => {
    let a = 0;
    let both = 0;
    let any = 0;
    for (let i = 0; i < N * N; i++) {
      const x = visA[i] + (visB ? visB[i] : 0);
      if (visA[i]) a++;
      if (x) any++;
      if (x === 2) both++;
    }
    const seen = (h) => {
      const i = Math.min(N - 1, Math.floor(h.r)) * N + Math.min(N - 1, Math.floor(h.c));
      return visA[i] || (visB && visB[i]);
    };
    const people = households.reduce((s, h) => s + (seen(h) ? h.pop : 0), 0);
    const totalPeople = households.reduce((s, h) => s + h.pop, 0);
    const villages = v.villages.filter((p) => seen(p)).map((p) => p.name);
    return { a, any, both, people, totalPeople, villages };
  }, [visA, visB, households, v]);

  const color = (i) => {
    const base = 120 + v.hill.data[i] * 120;
    const n = visA[i] + (visB ? visB[i] : 0);
    if (!n) return [base * 0.55, base * 0.55, base * 0.6];
    if (n === 2) return [base * 0.55 + 90, base * 0.35 + 40, base * 0.75 + 40];
    if (visB && !visA[i]) return [base * 0.45 + 30, base * 0.6 + 40, base * 0.9 + 25];
    return [base * 0.8 + 50, base * 0.85 + 40, base * 0.35];
  };

  const place = (c, r) => {
    if (active === 'A') setObsA([c, r]);
    else setObsB([c, r]);
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Mast">
            <Slider label="Mast height" value={hObs} min={0} max={60} onChange={setHObs} unit=" m" />
            <Segmented options={[{ value: 0, label: 'Ground' }, { value: 2, label: 'Person (2 m)' }, { value: 10, label: 'Rooftop (10 m)' }]} value={hTgt} onChange={setHTgt} />
            <div className="text-xs text-stone-500">What counts as seen: a point on the ground, a person standing, or a rooftop aerial.</div>
            <Toggle label="Allow for the curve of the Earth" checked={curv} onChange={setCurv} />
          </Panel>
          <Panel title="Sites">
            <div className="flex flex-wrap gap-1.5">
              {SITES.map((s) => (
                <Button key={s.key} onClick={() => (active === 'A' ? setObsA(s.cell) : setObsB(s.cell))}>
                  {s.label}
                </Button>
              ))}
            </div>
            <Segmented
              options={[
                { value: 'A', label: 'Placing mast A' },
                { value: 'B', label: 'Placing mast B' },
              ]}
              value={active}
              onChange={(x) => {
                setActive(x);
                if (x === 'B' && !obsB) setObsB(SITE_WEST);
              }}
            />
            {obsB && (
              <Button
                onClick={() => {
                  setObsB(null);
                  setActive('A');
                }}
              >
                Remove mast B
              </Button>
            )}
            <div className="text-xs text-stone-500">Or click the map to put the selected mast there.</div>
          </Panel>
        </>
      }
    >
      <Figure caption="Cells a mast can see, computed by casting a line of sight from the mast to the centre of every cell.">
        <ValleyMap color={color} deps={[visA, visB]} onCell={place}>
          <g pointerEvents="none">
            <Places labels />
            {[
              ['A', obsA],
              ['B', obsB],
            ]
              .filter(([, p]) => p)
              .map(([t, p]) => (
                <g key={t}>
                  <path d={`M${p[0] + 0.5},${p[1] - 2.8}L${p[0] + 2.2},${p[1] + 1.8}L${p[0] - 1.2},${p[1] + 1.8}Z`} fill="#111827" stroke="white" strokeWidth={1} vectorEffect="non-scaling-stroke" />
                  <text x={p[0] + 3} y={p[1] - 1.5} fontSize={4.2} fontWeight={700} fill="#111827" stroke="white" strokeWidth={0.8} paintOrder="stroke">
                    {t}
                  </text>
                </g>
              ))}
          </g>
        </ValleyMap>
      </Figure>
      <CategoryLegend
        columns={2}
        items={obsB ? [{ color: '#cbcb43', label: 'Seen from A only' }, { color: '#749bc6', label: 'Seen from B only' }, { color: '#c36bb8', label: 'Seen from both' }, { color: '#6a6a73', label: 'Hidden' }] : [{ color: '#cbcb43', label: 'Visible' }, { color: '#6a6a73', label: 'Hidden' }]}
      />
      <StatGrid cols={3}>
        <Stat label={obsB ? 'Seen from A or B' : 'Visible area'} value={`${fmt((stats.any * CELL * CELL) / 1e6, 1)} km²`} hint={`${fmt((100 * stats.any) / (N * N), 0)}% of the map`} tone="accent" />
        <Stat label="People in view" value={stats.people.toLocaleString()} hint={`of ${stats.totalPeople.toLocaleString()} in the valley`} />
        {obsB ? <Stat label="Seen from both" value={`${fmt((stats.both * CELL * CELL) / 1e6, 1)} km²`} hint="overlap, so partly wasted" /> : <Stat label="Villages in view" value={stats.villages.length} hint={stats.villages.join(', ') || 'none'} />}
      </StatGrid>
      {!obsB && <Callout tone="tip">A single mast rarely covers a mountain valley. Switch to Placing mast B and look for a second site that sees what A cannot, rather than one that repeats it.</Callout>}
    </Lab>
  );
}

export default function Viewsheds() {
  const v = getValley();
  const [tab, setTab] = useState('los');
  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { value: 'los', label: 'Line of sight' },
          { value: 'viewshed', label: 'Viewshed' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'los' ? <LineOfSight v={v} /> : <Viewshed v={v} />}
    </div>
  );
}
