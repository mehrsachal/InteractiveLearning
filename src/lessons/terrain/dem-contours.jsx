import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Toggle, Stat, StatGrid, Callout, Button } from '../../course/kit/ui';
import ValleyMap, { Places } from '../../course/valley/ValleyMap';
import { getValley, N, CELL } from '../../course/studyArea';
import { isolines, linesPath, labelSpot } from '../../course/kit/contour';
import { fmt } from '../../course/kit/geom';

const PRESETS = [
  { key: 'across', label: 'Across the valley at Sarwan', a: [12.5, 50.5], b: [116.5, 58.5] },
  { key: 'up', label: 'Up the valley floor', a: [60.5, 116.5], b: [72.5, 4.5] },
  { key: 'kund', label: 'From Kund to the hospital', a: [99.6, 49.2], b: [69.8, 53] },
  { key: 'peak', label: 'Up to the highest point', a: [68.3, 54], b: [0, 0] },
];

function sampler(dem) {
  return (x, y) => {
    // map coordinates: cell centre at c + 0.5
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

function highestCell(dem) {
  let best = 0;
  for (let i = 1; i < dem.data.length; i++) if (dem.data[i] > dem.data[best]) best = i;
  return [(best % N) + 0.5, Math.floor(best / N) + 0.5];
}

const W = 640;
const H = 220;
const PAD = { l: 52, r: 12, t: 12, b: 30 };

export default function DemContours() {
  const v = getValley();
  const sample = useMemo(() => sampler(v.dem), [v]);
  const peak = useMemo(() => highestCell(v.dem), [v]);
  const [interval, setContourStep] = useState(100);
  const [base, setBase] = useState('elevation');
  const [labels, setLabels] = useState(true);
  const [a, setA] = useState(PRESETS[0].a);
  const [b, setB] = useState(PRESETS[0].b);
  const [ve, setVe] = useState('auto');
  const [hoverD, setHoverD] = useState(null);
  const [hoverCell, setHoverCell] = useState(null);

  const levels = useMemo(() => {
    const out = [];
    for (let z = Math.ceil(1200 / interval) * interval; z < 4200; z += interval) out.push(z);
    return out;
  }, [interval]);
  const lines = useMemo(() => isolines(Array.from(v.dem.data), N, N, levels), [v, levels]);
  const indexEvery = interval * 5;

  const prof = useMemo(() => {
    const lenCells = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(2, Math.ceil(lenCells * 4));
    const pts = [];
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      pts.push({ d: lenCells * CELL * t, z: sample(x, y), x, y });
    }
    let up = 0;
    let down = 0;
    let steep = 0;
    for (let i = 1; i < pts.length; i++) {
      const dz = pts[i].z - pts[i - 1].z;
      if (dz > 0) up += dz;
      else down -= dz;
    }
    // steepest gradient over 100 m (one cell) of horizontal distance
    const per = Math.max(1, Math.round(n / Math.max(1, lenCells)));
    for (let i = per; i < pts.length; i++) steep = Math.max(steep, Math.abs(pts[i].z - pts[i - per].z) / (pts[i].d - pts[i - per].d));
    const zs = pts.map((p) => p.z);
    const crossings = [];
    for (let i = 1; i < pts.length; i++)
      for (const L of levels) {
        const z0 = pts[i - 1].z;
        const z1 = pts[i].z;
        if ((z0 < L && z1 >= L) || (z0 >= L && z1 < L)) {
          const t = (L - z0) / (z1 - z0);
          crossings.push({ d: pts[i - 1].d + (pts[i].d - pts[i - 1].d) * t, z: L });
        }
      }
    return { pts, len: lenCells * CELL, up, down, steep, lo: Math.min(...zs), hi: Math.max(...zs), crossings };
  }, [a, b, sample, levels]);

  // ---- profile chart scales
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const hScale = plotW / Math.max(1, prof.len); // px per m horizontally
  let zLo;
  let zHi;
  if (ve === 'auto') {
    const span = Math.max(50, prof.hi - prof.lo);
    zLo = prof.lo - span * 0.08;
    zHi = prof.hi + span * 0.08;
  } else {
    const range = plotH / (hScale * Number(ve));
    const mid = (prof.hi + prof.lo) / 2;
    zLo = mid - range / 2;
    zHi = mid + range / 2;
  }
  const vScale = plotH / (zHi - zLo);
  const veActual = vScale / hScale;
  const fits = prof.lo >= zLo - 1 && prof.hi <= zHi + 1;
  const px = (d) => PAD.l + d * hScale;
  const py = (z) => PAD.t + (zHi - z) * vScale;
  const path = prof.pts.map((p, i) => `${i ? 'L' : 'M'}${px(p.d).toFixed(1)},${py(p.z).toFixed(1)}`).join('');
  const area = `${path}L${px(prof.len)},${PAD.t + plotH}L${PAD.l},${PAD.t + plotH}Z`;
  const zStep = [50, 100, 200, 250, 500, 1000, 2000].find((s) => (zHi - zLo) / s <= 6) || 5000;
  const zTicks = [];
  for (let z = Math.ceil(zLo / zStep) * zStep; z <= zHi; z += zStep) zTicks.push(z);
  const dStep = [250, 500, 1000, 2000, 5000].find((s) => prof.len / s <= 8) || 10000;
  const dTicks = [];
  for (let d = 0; d <= prof.len; d += dStep) dTicks.push(d);
  const hoverPt = hoverD != null ? prof.pts.reduce((best, p) => (Math.abs(p.d - hoverD) < Math.abs(best.d - hoverD) ? p : best)) : null;

  const moveEnd = (x, y) => {
    if (Math.hypot(x - a[0], y - a[1]) <= Math.hypot(x - b[0], y - b[1])) setA([x, y]);
    else setB([x, y]);
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Contours">
            <div className="text-xs text-stone-600">Contour interval</div>
            <Segmented options={[50, 100, 200, 500].map((x) => ({ value: x, label: `${x} m` }))} value={interval} onChange={setContourStep} />
            <div className="text-xs text-stone-600">Background</div>
            <Segmented options={[{ value: 'elevation', label: 'Tint' }, { value: 'hillshade', label: 'Shaded' }, { value: 'paper', label: 'None' }]} value={base} onChange={setBase} />
            <Toggle label="Label the index contours" checked={labels} onChange={setLabels} hint={`every ${indexEvery.toLocaleString()} m, drawn thicker`} />
          </Panel>
          <Panel title="Profile line">
            <div className="text-xs text-stone-600">Click the map to move the nearer end of the line, or pick one:</div>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <Button
                  key={p.key}
                  onClick={() => {
                    setA(p.a);
                    setB(p.key === 'peak' ? peak : p.b);
                  }}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </Panel>
          {hoverCell && (
            <Panel title={`Cell (${hoverCell[0]}, ${hoverCell[1]})`}>
              <div className="text-sm font-mono">{fmt(v.dem.data[hoverCell[1] * N + hoverCell[0]], 1)} m</div>
              <div className="text-xs text-stone-500">Between the {Math.floor(v.dem.data[hoverCell[1] * N + hoverCell[0]] / interval) * interval} m and {Math.floor(v.dem.data[hoverCell[1] * N + hoverCell[0]] / interval) * interval + interval} m contours.</div>
            </Panel>
          )}
        </>
      }
    >
      <Figure caption="The Sarwan Valley DEM with contour lines. A and B are the ends of the profile drawn below.">
        <ValleyMap base={base} onCell={(c, r, e, x, y) => moveEnd(x, y)} onHover={(c, r) => setHoverCell(c == null ? null : [c, r])}>
          <g pointerEvents="none">
            {lines.map((L) => (
              <path key={L.z} d={linesPath(L.lines)} fill="none" stroke={base === 'paper' ? '#92400e' : '#3f2a14'} strokeOpacity={base === 'paper' ? 0.85 : 0.6} strokeWidth={L.z % indexEvery === 0 ? 1.4 : 0.6} vectorEffect="non-scaling-stroke" />
            ))}
            {labels &&
              lines
                .filter((L) => L.z % indexEvery === 0)
                .map((L) => {
                  const s = labelSpot(L.lines);
                  return (
                    s && (
                      <text key={L.z} x={s.x} y={s.y} transform={`rotate(${s.angle} ${s.x} ${s.y})`} fontSize={2.8} textAnchor="middle" dominantBaseline="middle" fill="#3f2a14" stroke="white" strokeWidth={0.7} paintOrder="stroke">
                        {L.z}
                      </text>
                    )
                  );
                })}
            <Places labels={false} />
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#111827" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            {[
              ['A', a],
              ['B', b],
            ].map(([t, p]) => (
              <g key={t}>
                <circle cx={p[0]} cy={p[1]} r={1.6} fill="#f59e0b" stroke="#111827" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                <text x={p[0] + 2.2} y={p[1] - 2} fontSize={4} fontWeight={700} fill="#111827" stroke="white" strokeWidth={0.8} paintOrder="stroke">
                  {t}
                </text>
              </g>
            ))}
            {hoverPt && <circle cx={hoverPt.x} cy={hoverPt.y} r={1.3} fill="#2563eb" stroke="white" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />}
          </g>
        </ValleyMap>
      </Figure>

      <Figure caption={`Profile from A to B. Dots mark where the line crosses a contour. Vertical exaggeration ${fmt(veActual, 1)}×.`}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * W;
          const d = (x - PAD.l) / hScale;
          setHoverD(d >= 0 && d <= prof.len ? d : null);
        }} onPointerLeave={() => setHoverD(null)}>
          <defs>
            <clipPath id="dem-prof-clip">
              <rect x={PAD.l} y={PAD.t} width={plotW} height={plotH} />
            </clipPath>
          </defs>
          {zTicks.map((z) => (
            <g key={z}>
              <line x1={PAD.l} x2={PAD.l + plotW} y1={py(z)} y2={py(z)} stroke="#e7e5e4" />
              <text x={PAD.l - 6} y={py(z)} fontSize={11} textAnchor="end" dominantBaseline="middle" fill="#78716c">
                {z.toLocaleString()}
              </text>
            </g>
          ))}
          {dTicks.map((d) => (
            <text key={d} x={px(d)} y={H - 10} fontSize={11} textAnchor="middle" fill="#78716c">
              {d >= 1000 ? `${d / 1000} km` : `${d} m`}
            </text>
          ))}
          <g clipPath="url(#dem-prof-clip)">
            <path d={area} fill="#d6c7a8" fillOpacity={0.7} />
            <path d={path} fill="none" stroke="#3f2a14" strokeWidth={1.8} />
            {prof.crossings.map((c, i) => (
              <circle key={i} cx={px(c.d)} cy={py(c.z)} r={2.2} fill={c.z % indexEvery === 0 ? '#3f2a14' : '#a8a29e'} />
            ))}
          </g>
          <text x={PAD.l + 4} y={PAD.t + 12} fontSize={12} fontWeight={700} fill="#111827">A</text>
          <text x={PAD.l + plotW - 4} y={PAD.t + 12} fontSize={12} fontWeight={700} fill="#111827" textAnchor="end">B</text>
          {hoverPt && (
            <g>
              <line x1={px(hoverPt.d)} x2={px(hoverPt.d)} y1={PAD.t} y2={PAD.t + plotH} stroke="#2563eb" strokeDasharray="3 3" />
              <text x={Math.min(px(hoverPt.d) + 6, W - 120)} y={PAD.t + 28} fontSize={11} fill="#1e3a8a">
                {fmt(hoverPt.d / 1000, 2)} km, {fmt(hoverPt.z, 0)} m
              </text>
            </g>
          )}
        </svg>
      </Figure>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-stone-600">Vertical exaggeration</span>
        <Segmented options={[{ value: 'auto', label: 'Fit' }, { value: '1', label: '1× (true)' }, { value: '2', label: '2×' }, { value: '5', label: '5×' }]} value={ve} onChange={setVe} />
      </div>
      {!fits && <Callout tone="warn">At this exaggeration the profile is taller than the box, so its top or bottom is cut off.</Callout>}
      <StatGrid cols={3}>
        <Stat label="Length" value={`${fmt(prof.len / 1000, 2)} km`} />
        <Stat label="Lowest / highest" value={`${fmt(prof.lo, 0)} / ${fmt(prof.hi, 0)} m`} />
        <Stat label="Steepest" value={`${fmt(prof.steep * 100, 0)}%`} hint={`${fmt((Math.atan(prof.steep) * 180) / Math.PI, 0)}° over 100 m`} />
        <Stat label="Total climb" value={`${fmt(prof.up, 0)} m`} tone="accent" />
        <Stat label="Total descent" value={`${fmt(prof.down, 0)} m`} />
        <Stat label="Contours crossed" value={prof.crossings.length} hint={`at a ${interval} m interval`} />
      </StatGrid>
    </Lab>
  );
}
