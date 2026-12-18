import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Callout, Button, Formula } from '../../course/kit/ui';
import ValleyMap, { Places } from '../../course/valley/ValleyMap';
import { getValley, N, CELL } from '../../course/studyArea';
import { getValleyLayers } from '../../course/valleyLayers';
import { mulberry32, gaussian } from '../../course/kit/rng';
import { rampRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const AREA = N * N; // study area in square cells (12 km x 12 km)
const km = (cells) => (cells * CELL) / 1000;

const PATTERNS = [
  { value: 'random', label: 'Random' },
  { value: 'clustered', label: 'Clustered' },
  { value: 'regular', label: 'Dispersed' },
  { value: 'water', label: 'Water points' },
  { value: 'houses', label: 'Household clusters' },
];

function generate(kind, n, seed) {
  const rand = mulberry32(seed * 7919 + n);
  if (kind === 'random') return Array.from({ length: n }, () => [rand() * N, rand() * N]);
  if (kind === 'clustered') {
    // Thomas process: parents at random, offspring scattered around them.
    const parents = Array.from({ length: Math.max(2, Math.round(n / 12)) }, () => [rand() * N, rand() * N]);
    const pts = [];
    while (pts.length < n) {
      const p = parents[Math.floor(rand() * parents.length)];
      const x = p[0] + gaussian(rand) * 3;
      const y = p[1] + gaussian(rand) * 3;
      if (x >= 0 && y >= 0 && x < N && y < N) pts.push([x, y]);
    }
    return pts;
  }
  if (kind === 'regular') {
    // Simple sequential inhibition: reject points closer than dmin to an existing one.
    const dmin = 0.75 * Math.sqrt(AREA / n);
    const pts = [];
    for (let tries = 0; pts.length < n && tries < 60000; tries++) {
      const x = rand() * N;
      const y = rand() * N;
      if (pts.every((q) => (q[0] - x) ** 2 + (q[1] - y) ** 2 >= dmin * dmin)) pts.push([x, y]);
    }
    return pts;
  }
  const L = getValleyLayers();
  if (kind === 'water') return L.waterPoints.map((w) => [w.c, w.r]);
  return L.households.map((h) => [h.c, h.r]);
}

function nearest(pts) {
  return pts.map((p, i) => {
    let bd = Infinity;
    let bj = -1;
    pts.forEach((q, j) => {
      if (j === i) return;
      const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
      if (d < bd) {
        bd = d;
        bj = j;
      }
    });
    return { j: bj, d: Math.sqrt(bd) };
  });
}

function clarkEvans(pts) {
  const n = pts.length;
  const nn = nearest(pts);
  const dObs = nn.reduce((s, x) => s + x.d, 0) / n;
  const dExp = 0.5 / Math.sqrt(n / AREA);
  const se = 0.26136 / Math.sqrt((n * n) / AREA);
  return { nn, dObs, dExp, R: dObs / dExp, z: (dObs - dExp) / se };
}

// Ripley's L(d) - d without edge correction; the simulation envelope carries the same bias.
const DS = Array.from({ length: 31 }, (_, k) => k); // 0..30 cells = 0..3 km
function lFunction(pts) {
  const n = pts.length;
  const counts = new Float64Array(DS.length);
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
      const k = Math.ceil(d);
      if (k < DS.length) counts[k] += 2;
    }
  let cum = 0;
  return DS.map((d, k) => {
    cum += counts[k];
    const K = (AREA * cum) / (n * (n - 1));
    return Math.sqrt(K / Math.PI) - d;
  });
}

function interpret(z) {
  if (z <= -1.96) return { text: 'clustered (p < 0.05)', tone: 'bad' };
  if (z >= 1.96) return { text: 'dispersed (p < 0.05)', tone: 'good' };
  return { text: 'not different from random', tone: 'neutral' };
}

function Histogram({ values, observed, label }) {
  const W = 320;
  const H = 130;
  const lo = Math.min(...values, observed);
  const hi = Math.max(...values, observed);
  const nb = 20;
  const span = hi - lo || 1;
  const bins = new Array(nb).fill(0);
  for (const v of values) bins[Math.min(nb - 1, Math.floor(((v - lo) / span) * nb))]++;
  const top = Math.max(...bins);
  const sx = (v) => 10 + ((v - lo) / span) * (W - 20);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {bins.map((b, k) => (
        <rect key={k} x={10 + (k / nb) * (W - 20) + 1} y={H - 24 - (b / top) * (H - 40)} width={(W - 20) / nb - 2} height={(b / top) * (H - 40)} fill="#a8a29e" />
      ))}
      <line x1={sx(observed)} x2={sx(observed)} y1={8} y2={H - 24} stroke="#dc2626" strokeWidth={2.5} />
      <text x={sx(observed)} y={H - 8} fontSize={10} textAnchor="middle" fill="#dc2626">
        observed {fmt(observed, 2)}
      </text>
      <text x={W - 10} y={12} fontSize={10} textAnchor="end" fill="#57534e">
        {label}
      </text>
    </svg>
  );
}

function LPlot({ obs, env }) {
  const W = 360;
  const H = 200;
  const L = 40;
  const all = [...obs, ...env.lo, ...env.hi];
  const lo = Math.min(-2, ...all);
  const hi = Math.max(2, ...all);
  const sx = (d) => L + (d / 30) * (W - L - 10);
  const sy = (v) => 10 + ((hi - v) / (hi - lo)) * (H - 40);
  const line = (arr) => arr.map((v, k) => `${k ? 'L' : 'M'}${sx(DS[k])},${sy(v)}`).join('');
  const band = `${env.hi.map((v, k) => `${k ? 'L' : 'M'}${sx(DS[k])},${sy(v)}`).join('')}${env.lo
    .map((v, k) => [k, v])
    .reverse()
    .map(([k, v]) => `L${sx(DS[k])},${sy(v)}`)
    .join('')}Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <path d={band} fill="#d6d3d1" fillOpacity={0.7} />
      <line x1={L} x2={W - 10} y1={sy(0)} y2={sy(0)} stroke="#78716c" strokeDasharray="4 3" />
      <path d={line(obs)} fill="none" stroke="#dc2626" strokeWidth={2.2} />
      {[0, 1, 2, 3].map((t) => (
        <text key={t} x={sx(t * 10)} y={H - 14} fontSize={10} textAnchor="middle" fill="#57534e">
          {t} km
        </text>
      ))}
      {[lo, 0, hi].map((t) => (
        <text key={t} x={L - 4} y={sy(t) + 3} fontSize={10} textAnchor="end" fill="#57534e">
          {fmt(km(t), 2)}
        </text>
      ))}
      <text x={W - 12} y={20} fontSize={10} textAnchor="end" fill="#44403c">
        above the band: clustered at that distance
      </text>
      <text x={W - 12} y={H - 30} fontSize={10} textAnchor="end" fill="#44403c">
        below: dispersed
      </text>
    </svg>
  );
}

export default function PointPatterns() {
  const v = getValley();
  const [kind, setKind] = useState('clustered');
  const [n, setN] = useState(120);
  const [seed, setSeed] = useState(1);
  const [method, setMethod] = useState('nn');
  const [quads, setQuads] = useState(6);
  const real = kind === 'water' || kind === 'houses';
  const pts = useMemo(() => generate(kind, n, seed), [kind, n, seed]);
  const ce = useMemo(() => clarkEvans(pts), [pts]);
  const verdict = interpret(ce.z);

  const sims = useMemo(() => {
    if (method === 'quadrat') return null;
    const rand = mulberry32(99 + pts.length);
    const runs = Array.from({ length: method === 'nn' ? 99 : 39 }, () => Array.from({ length: pts.length }, () => [rand() * N, rand() * N]));
    if (method === 'nn') return { R: runs.map((p) => clarkEvans(p).R) };
    const Ls = runs.map(lFunction);
    return { env: { lo: DS.map((_, k) => Math.min(...Ls.map((l) => l[k]))), hi: DS.map((_, k) => Math.max(...Ls.map((l) => l[k]))) } };
  }, [pts.length, method]);
  const Lobs = useMemo(() => (method === 'ripley' ? lFunction(pts) : null), [pts, method]);

  const quadrat = useMemo(() => {
    const k = quads;
    const size = N / k;
    const counts = new Array(k * k).fill(0);
    for (const [x, y] of pts) counts[Math.min(k - 1, Math.floor(y / size)) * k + Math.min(k - 1, Math.floor(x / size))]++;
    const m = pts.length / (k * k);
    const variance = counts.reduce((s, c) => s + (c - m) ** 2, 0) / (k * k - 1);
    const vmr = variance / m;
    const df = k * k - 1;
    const chi = df * vmr;
    // Wilson-Hilferty normal approximation to the chi-square
    const zc = ((chi / df) ** (1 / 3) - (1 - 2 / (9 * df))) / Math.sqrt(2 / (9 * df));
    return { k, size, counts, m, vmr, chi, df, z: zc, max: Math.max(...counts) };
  }, [pts, quads]);

  let simP = null;
  if (sims?.R) {
    const more = sims.R.filter((r) => (ce.R < 1 ? r <= ce.R : r >= ce.R)).length;
    simP = (more + 1) / (sims.R.length + 1);
  }

  const color = (i, c, r) => {
    if (method === 'quadrat') {
      const q = Math.min(quads - 1, Math.floor(r / quadrat.size)) * quads + Math.min(quads - 1, Math.floor(c / quadrat.size));
      return rampRgb(0.05 + 0.8 * (quadrat.counts[q] / Math.max(1, quadrat.max)), 'oranges');
    }
    if (!real) return [246, 244, 240];
    const h = 175 + v.hill.data[i] * 70;
    return [h, h, h * 0.97];
  };

  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { value: 'nn', label: 'Nearest neighbour' },
          { value: 'quadrat', label: 'Quadrats' },
          { value: 'ripley', label: 'Ripley’s K' },
        ]}
        value={method}
        onChange={setMethod}
      />
      <Lab
        aside={
          <>
            <Panel title="Pattern">
              <Segmented options={PATTERNS} value={kind} onChange={setKind} wrap />
              {!real && (
                <>
                  <Slider label="Number of points" value={n} min={30} max={300} step={10} onChange={(x) => setN(Math.round(x))} />
                  <Button onClick={() => setSeed(seed + 1)}>New pattern</Button>
                </>
              )}
              {real && <div className="text-xs text-stone-500">{pts.length} points from the valley data. The study area is the whole 12 km square, including the empty mountains.</div>}
            </Panel>
            {method === 'nn' && (
              <>
                <StatGrid cols={2}>
                  <Stat label="Observed mean distance" value={`${fmt(km(ce.dObs) * 1000, 0)} m`} />
                  <Stat label="Expected if random" value={`${fmt(km(ce.dExp) * 1000, 0)} m`} />
                  <Stat label="Nearest neighbour index R" value={fmt(ce.R, 2)} hint={verdict.text} tone="accent" />
                  <Stat label="z-score" value={fmt(ce.z, 2)} />
                </StatGrid>
                <Panel title="99 random patterns of the same size">
                  {sims?.R && <Histogram values={sims.R} observed={ce.R} label="R under complete spatial randomness" />}
                  <div className="text-xs text-stone-500">
                    Pseudo p-value {fmt(simP, 2)}: the share of random patterns at least as extreme as this one.
                  </div>
                </Panel>
              </>
            )}
            {method === 'quadrat' && (
              <>
                <Slider label="Quadrats per side" value={quads} min={3} max={12} onChange={(x) => setQuads(Math.round(x))} format={(k) => `${Math.round(k)} × ${Math.round(k)} (${fmt(km(N / Math.round(k)), 1)} km)`} />
                <StatGrid cols={2}>
                  <Stat label="Mean per quadrat" value={fmt(quadrat.m, 2)} />
                  <Stat label="Variance ÷ mean" value={fmt(quadrat.vmr, 2)} hint={quadrat.vmr > 1 ? 'above 1: clumped' : 'below 1: even'} tone="accent" />
                  <Stat label="χ² statistic" value={fmt(quadrat.chi, 1)} hint={`${quadrat.df} degrees of freedom`} />
                  <Stat label="Verdict" value={Math.abs(quadrat.z) < 1.96 ? 'random' : quadrat.z > 0 ? 'clustered' : 'dispersed'} hint="at the 5% level" />
                </StatGrid>
              </>
            )}
            {method === 'ripley' && sims?.env && Lobs && (
              <Panel title="L(d) − d against 39 random patterns">
                <LPlot obs={Lobs} env={sims.env} />
              </Panel>
            )}
          </>
        }
      >
        <Figure
          caption={
            method === 'nn'
              ? 'Each point is joined to its nearest neighbour. The index R compares the average of those distances with the average expected for the same number of points scattered at random.'
              : method === 'quadrat'
                ? 'The area is cut into equal quadrats, shaded by how many points fall in each. Random points give counts whose variance is about equal to their mean.'
                : 'Ripley’s K counts all neighbours within each distance, not just the nearest. The grey band is the range of 39 random patterns, so a red line outside it is unusual at that distance.'
          }
        >
          <ValleyMap color={color} deps={[method, real, quadrat]}>
            <g pointerEvents="none">
              {method === 'nn' && ce.nn.map((x, i) => <line key={i} x1={pts[i][0]} y1={pts[i][1]} x2={pts[x.j][0]} y2={pts[x.j][1]} stroke="#0f766e" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />)}
              {method === 'quadrat' &&
                quadrat.counts.map((cnt, q) => (
                  <g key={q}>
                    <rect x={(q % quads) * quadrat.size} y={Math.floor(q / quads) * quadrat.size} width={quadrat.size} height={quadrat.size} fill="none" stroke="#78350f" strokeOpacity={0.5} vectorEffect="non-scaling-stroke" />
                    {quads <= 8 && (
                      <text x={(q % quads) * quadrat.size + 1.5} y={Math.floor(q / quads) * quadrat.size + 4.5} fontSize={3.6} fill="#431407" fontWeight={700}>
                        {cnt}
                      </text>
                    )}
                  </g>
                ))}
              {method === 'ripley' && pts.length > 0 && <circle cx={pts[0][0]} cy={pts[0][1]} r={20} fill="#dc2626" fillOpacity={0.06} stroke="#dc2626" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />}
              {pts.map((p, i) => (
                <circle key={i} cx={p[0]} cy={p[1]} r={0.9} fill="#111827" />
              ))}
              {real && <Places />}
            </g>
          </ValleyMap>
        </Figure>
        {method === 'nn' && <Formula>R = d̄ observed ÷ d̄ expected, with d̄ expected = 0.5 ÷ √(n ÷ A)</Formula>}
        {method === 'quadrat' && (
          <Callout tone="info" title="The answer depends on the quadrat size">
            Change the number of quadrats on the clustered pattern. With quadrats much bigger than the clusters, each quadrat holds a few clusters and the pattern can look random; with quadrats about the size of a cluster, clumping stands out.
          </Callout>
        )}
        {method === 'ripley' && (
          <Callout tone="info">
            The dashed circle shows a 2 km search around one point. K(d) is the average number of other points within d of each point, divided by the point density. Transformed to L(d) − d it is 0 for a random pattern at every distance, so a single plot can show clustering at short range and regularity at longer range.
          </Callout>
        )}
        {real && method === 'nn' && (
          <Callout tone="warn" title="What is the study area?">
            Water points can only be where people live, so against the whole 12 km square they look strongly clustered. Measured within the valley floor alone they would look much less so. The boundary you choose is part of the answer.
          </Callout>
        )}
      </Lab>
    </div>
  );
}
