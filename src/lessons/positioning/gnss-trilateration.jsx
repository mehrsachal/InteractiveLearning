import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Slider, Toggle, Stat, StatGrid, Button, Callout, CategoryLegend } from '../../course/kit/ui';
import DragSvg from '../../course/kit/DragSvg';
import { mulberry32, gaussian } from '../../course/kit/rng';
import { fmt } from '../../course/kit/geom';

const W = 800;
const H = 500;
const C_M_PER_NS = 0.299792458;
const SAT_COLORS = ['#2563eb', '#db2777', '#d97706', '#7c3aed', '#059669', '#0891b2'];

const SPREAD = [
  [90, 80],
  [710, 70],
  [400, 20],
  [230, 30],
  [600, 25],
  [30, 220],
];
const BUNCHED = [
  [360, 40],
  [440, 30],
  [400, 70],
  [330, 60],
  [470, 65],
  [400, 10],
];

// Gauss–Newton least squares for (x, y) or (x, y, bias) from pseudoranges.
function solve(sats, ranges, withBias, start) {
  const n = withBias ? 3 : 2;
  if (sats.length < n) return null;
  let x = start[0];
  let y = start[1];
  let b = 0;
  for (let it = 0; it < 30; it++) {
    const A = [];
    const r = [];
    for (let i = 0; i < sats.length; i++) {
      const dx = x - sats[i][0];
      const dy = y - sats[i][1];
      const d = Math.hypot(dx, dy) || 1e-9;
      A.push(withBias ? [dx / d, dy / d, 1] : [dx / d, dy / d]);
      r.push(ranges[i] - (d + b));
    }
    const N = Array.from({ length: n }, () => new Array(n).fill(0));
    const u = new Array(n).fill(0);
    for (let i = 0; i < A.length; i++) {
      for (let j = 0; j < n; j++) {
        u[j] += A[i][j] * r[i];
        for (let k = 0; k < n; k++) N[j][k] += A[i][j] * A[i][k];
      }
    }
    const step = linsolve(N, u);
    if (!step) return null;
    x += step[0];
    y += step[1];
    if (withBias) b += step[2];
    if (Math.hypot(step[0], step[1]) < 1e-6) break;
  }
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y, b };
}

function linsolve(M, v) {
  const n = v.length;
  const a = M.map((row, i) => [...row, v[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (Math.abs(a[p][c]) < 1e-10) return null;
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = a[r][c] / a[c][c];
      for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k];
    }
  }
  return a.map((row, i) => row[n] / row[i]);
}

function inverse(M) {
  const n = M.length;
  const cols = [];
  for (let j = 0; j < n; j++) {
    const e = new Array(n).fill(0);
    e[j] = 1;
    const c = linsolve(M, e);
    if (!c) return null;
    cols.push(c);
  }
  return cols;
}

function hdop(sats, p, withBias) {
  const n = withBias ? 3 : 2;
  if (sats.length < n) return null;
  const N = Array.from({ length: n }, () => new Array(n).fill(0));
  for (const s of sats) {
    const dx = p[0] - s[0];
    const dy = p[1] - s[1];
    const d = Math.hypot(dx, dy) || 1e-9;
    const g = withBias ? [dx / d, dy / d, 1] : [dx / d, dy / d];
    for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) N[j][k] += g[j] * g[k];
  }
  const Q = inverse(N);
  if (!Q) return Infinity;
  return Math.sqrt(Q[0][0] + Q[1][1]);
}

export default function GnssTrilateration() {
  const [sats, setSats] = useState(SPREAD.slice(0, 4));
  const [rx, setRx] = useState([420, 400]);
  const [clockNs, setClockNs] = useState(0);
  const [noise, setNoise] = useState(0);
  const [withBias, setWithBias] = useState(false);
  const [seed, setSeed] = useState(7);
  const [showCloud, setShowCloud] = useState(true);

  const sim = useMemo(() => {
    const rand = mulberry32(seed);
    const bias = clockNs * C_M_PER_NS;
    const truth = sats.map((s) => Math.hypot(rx[0] - s[0], rx[1] - s[1]));
    const measured = truth.map((d) => d + bias + noise * gaussian(rand));
    const start = [W / 2, H - 60];
    const fix = solve(sats, measured, withBias, start);
    const cloud = [];
    if (noise > 0 && showCloud) {
      for (let k = 0; k < 150; k++) {
        const m = truth.map((d) => d + bias + noise * gaussian(rand));
        const f = solve(sats, m, withBias, start);
        if (f && f.x > -W && f.x < 2 * W && f.y > -H && f.y < 2 * H) cloud.push([f.x, f.y]);
      }
    }
    let rms = null;
    if (cloud.length) rms = Math.sqrt(cloud.reduce((s, [x, y]) => s + (x - rx[0]) ** 2 + (y - rx[1]) ** 2, 0) / cloud.length);
    return { bias, measured, fix, cloud, rms, dop: hdop(sats, rx, withBias) };
  }, [sats, rx, clockNs, noise, withBias, seed, showCloud]);

  const need = withBias ? 3 : 2;
  const err = sim.fix ? Math.hypot(sim.fix.x - rx[0], sim.fix.y - rx[1]) : null;

  const onDrag = (id, [x, y]) => {
    const cx = Math.max(5, Math.min(W - 5, x));
    const cy = Math.max(5, Math.min(H - 5, y));
    if (id === 'rx') setRx([cx, cy]);
    else {
      const i = Number(id);
      setSats((s) => s.map((p, k) => (k === i ? [cx, cy] : p)));
    }
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Satellites">
            <div className="flex items-center gap-2">
              <Button onClick={() => setSats((s) => s.slice(0, -1))} disabled={sats.length <= 1}>
                Remove one
              </Button>
              <span className="font-mono text-sm">{sats.length}</span>
              <Button onClick={() => setSats((s) => [...s, SPREAD[s.length]])} disabled={sats.length >= 6}>
                Add one
              </Button>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              <Button onClick={() => setSats(SPREAD.slice(0, sats.length))}>Spread sky</Button>
              <Button onClick={() => setSats(BUNCHED.slice(0, sats.length))}>Bunched sky</Button>
            </div>
          </Panel>
          <Panel title="Errors">
            <Slider label="Receiver clock error" value={clockNs} min={-200} max={200} step={1} onChange={setClockNs} format={(v) => `${v} ns = ${fmt(v * C_M_PER_NS, 1)} m`} />
            <Slider label="Range noise (1 σ)" value={noise} min={0} max={30} step={0.5} onChange={setNoise} format={(v) => `${fmt(v, 1)} m`} />
            <div className="flex items-center gap-2">
              <Toggle label="Show cloud of 150 fixes" checked={showCloud} onChange={setShowCloud} />
            </div>
            <Button onClick={() => setSeed((s) => s + 1)} disabled={noise === 0}>
              New noise draw
            </Button>
          </Panel>
          <Panel title="Solver">
            <Toggle label="Solve for clock error" hint={`Unknowns: x, y${withBias ? ', clock' : ''}. Needs ${need} satellites.`} checked={withBias} onChange={setWithBias} />
            <StatGrid>
              <Stat label="Fix error" value={err == null ? 'no fix' : `${fmt(err, 1)} m`} tone={err == null ? 'bad' : err < 5 ? 'good' : err < 25 ? 'warn' : 'bad'} />
              <Stat label="DOP" value={sim.dop == null ? 'n/a' : Number.isFinite(sim.dop) ? fmt(sim.dop, 2) : '∞'} hint={sim.dop != null && Number.isFinite(sim.dop) && noise > 0 ? `expect ≈ ${fmt(sim.dop * noise, 1)} m` : 'lower is better'} />
              {withBias && sim.fix && <Stat label="Clock found" value={`${fmt(sim.fix.b / C_M_PER_NS, 0)} ns`} hint={`true ${clockNs} ns`} tone="accent" />}
              {sim.rms != null && <Stat label="RMS of cloud" value={`${fmt(sim.rms, 1)} m`} />}
            </StatGrid>
            {sats.length < need && (
              <Callout tone="warn">
                {need} unknowns need at least {need} satellites. With {sats.length}, there is no unique answer.
              </Callout>
            )}
            {sats.length === need && !withBias && need === 2 && (
              <Callout tone="info">Two circles cross at two points. The solver picks the one nearer the ground, as a real receiver rejects the answer out in space.</Callout>
            )}
          </Panel>
          <CategoryLegend
            items={[
              { color: '#0f172a', label: 'True receiver position (drag it)' },
              { color: '#dc2626', label: 'Computed fix' },
              { color: '#f97316', label: 'Fixes from repeated noisy ranges' },
            ]}
          />
        </>
      }
    >
      <Figure caption="A flat model of the sky. Each dashed circle is a measured range: where the receiver could be, according to that satellite. Drag the satellites and the receiver.">
        <DragSvg viewBox={`0 0 ${W} ${H}`} className="w-full block select-none" onDrag={onDrag}>
          <defs>
            <linearGradient id="gnss-sky" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#0b1d33" />
              <stop offset="0.75" stopColor="#1e3a5f" />
            </linearGradient>
            <clipPath id="gnss-clip">
              <rect width={W} height={H} />
            </clipPath>
          </defs>
          <rect width={W} height={H} fill="url(#gnss-sky)" />
          <path d={`M0,${H - 90} C200,${H - 120} 330,${H - 70} 500,${H - 100} S720,${H - 110} ${W},${H - 95} L${W},${H} L0,${H} Z`} fill="#3f5b3a" />
          <g clipPath="url(#gnss-clip)">
            {sats.map((s, i) => (
              <circle key={`c${i}`} cx={s[0]} cy={s[1]} r={Math.max(0, sim.measured[i])} fill="none" stroke={SAT_COLORS[i]} strokeWidth={1.6} strokeDasharray="6 4" opacity={0.9} />
            ))}
            {sim.cloud.map(([x, y], k) => (
              <circle key={`m${k}`} cx={x} cy={y} r={2} fill="#f97316" opacity={0.55} />
            ))}
            {sim.fix && <line x1={rx[0]} y1={rx[1]} x2={sim.fix.x} y2={sim.fix.y} stroke="#fca5a5" strokeWidth={1.2} />}
          </g>
          {sats.map((s, i) => (
            <g key={`s${i}`} transform={`translate(${s[0]} ${s[1]})`} data-handle={String(i)} style={{ cursor: 'grab' }}>
              <circle r={16} fill="transparent" />
              <rect x={-11} y={-3} width={22} height={6} fill={SAT_COLORS[i]} rx={1} />
              <rect x={-4} y={-6} width={8} height={12} fill="#e2e8f0" rx={1.5} />
              <text y={-10} textAnchor="middle" fontSize={11} fill="#e2e8f0" style={{ fontFamily: 'Inter, sans-serif' }}>
                S{i + 1}
              </text>
            </g>
          ))}
          <g transform={`translate(${rx[0]} ${rx[1]})`} data-handle="rx" style={{ cursor: 'grab' }}>
            <circle r={14} fill="transparent" />
            <circle r={6} fill="#f8fafc" stroke="#0f172a" strokeWidth={2.5} />
          </g>
          {sim.fix && (
            <g transform={`translate(${sim.fix.x} ${sim.fix.y})`} pointerEvents="none">
              <path d="M-6,-6L6,6M-6,6L6,-6" stroke="#dc2626" strokeWidth={3} />
            </g>
          )}
        </DragSvg>
      </Figure>
    </Lab>
  );
}
