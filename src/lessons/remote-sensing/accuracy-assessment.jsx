import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout, Button, CategoryLegend, Formula } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { N, LANDCOVER } from '../../course/studyArea';
import { fmt } from '../../course/kit/geom';
import { hexToRgb } from '../../course/kit/ramps';
import { mulberry32 } from '../../course/kit/rng';
import { getScene, defaultTraining, trainStats, classifyImage } from '../../course/imagery';

const K = LANDCOVER.length;
const LC_HEX = LANDCOVER.map((c) => (c.code === 6 ? '#bae6fd' : c.color));
const LC_RGB = LC_HEX.map(hexToRgb);
const ALL = [0, 1, 2, 3, 4, 5];
const SHORT = ['Water', 'Settl.', 'Crop', 'Forest', 'Grass', 'Rock', 'Snow'];

function drawSample(pred, design, n, seed) {
  const rand = mulberry32(seed);
  const pick = (pool, m) => {
    const a = pool.slice();
    const out = [];
    for (let j = 0; j < Math.min(m, a.length); j++) {
      const t = j + Math.floor(rand() * (a.length - j));
      [a[j], a[t]] = [a[t], a[j]];
      out.push(a[j]);
    }
    return out;
  };
  if (design === 'random') return pick(Array.from({ length: N * N }, (_, i) => i), n);
  const strata = LANDCOVER.map(() => []);
  for (let i = 0; i < N * N; i++) if (pred[i] >= 0) strata[pred[i]].push(i);
  const live = strata.filter((s) => s.length);
  const per = Math.max(1, Math.round(n / live.length));
  return strata.flatMap((s) => pick(s, per));
}

// Error matrix and estimates. Rows: map class; columns: reference class.
// Area-weighted (Olofsson et al. 2014) so stratified samples give unbiased estimates.
function assess(pred, ref, idx, W) {
  const m = Array.from({ length: K }, () => new Array(K).fill(0));
  for (const i of idx) m[pred[i]][ref[i]]++;
  const nRow = m.map((r) => r.reduce((a, b) => a + b, 0));
  const p = m.map((r, i) => r.map((x) => (nRow[i] ? (W[i] * x) / nRow[i] : 0)));
  let oa = 0;
  let varOa = 0;
  for (let i = 0; i < K; i++) {
    oa += p[i][i];
    if (nRow[i] > 1) {
      const ui = m[i][i] / nRow[i];
      varOa += (W[i] ** 2 * ui * (1 - ui)) / (nRow[i] - 1);
    }
  }
  const colP = p[0].map((_, j) => p.reduce((s, r) => s + r[j], 0));
  const rowP = p.map((r) => r.reduce((a, b) => a + b, 0));
  const pe = rowP.reduce((s, r, k) => s + r * colP[k], 0);
  return {
    m,
    nRow,
    nCol: m[0].map((_, j) => m.reduce((s, r) => s + r[j], 0)),
    oa,
    ci: 1.96 * Math.sqrt(varOa),
    kappa: (oa - pe) / (1 - pe),
    users: m.map((r, i) => (nRow[i] ? r[i] / nRow[i] : null)),
    producers: p.map((r, j) => (colP[j] > 0 ? p[j][j] / colP[j] : null)),
  };
}

const HW = 360;
const HH = 120;

export default function AccuracyAssessment() {
  const S = getScene();
  const [method, setMethod] = useState('likelihood');
  const [design, setDesign] = useState('random');
  const [n, setN] = useState(200);
  const [seed, setSeed] = useState(1);
  const [errors, setErrors] = useState(false);
  const [runs, setRuns] = useState(null);

  const pred = useMemo(() => classifyImage(trainStats(defaultTraining(), ALL), ALL, method), [method]);
  const W = useMemo(() => {
    const w = new Array(K).fill(0);
    for (const c of pred) w[c] += 1 / (N * N);
    return w;
  }, [pred]);
  const truth = useMemo(() => assess(pred, S.ref, Array.from({ length: N * N }, (_, i) => i), W), [pred, S, W]);
  const idx = useMemo(() => drawSample(pred, design, Math.round(n), seed * 7919 + Math.round(n)), [pred, design, n, seed]);
  const est = useMemo(() => assess(pred, S.ref, idx, W), [pred, S, idx, W]);

  const repeat = () => {
    const res = [];
    for (let r = 0; r < 200; r++) {
      const s = drawSample(pred, design, Math.round(n), 100000 + r * 31 + seed);
      const a = assess(pred, S.ref, s, W);
      res.push({ oa: a.oa, hit: Math.abs(a.oa - truth.oa) <= a.ci });
    }
    setRuns({ res, design, n: Math.round(n), method });
  };
  const runsValid = runs && runs.design === design && runs.n === Math.round(n) && runs.method === method;

  const color = (i) => {
    if (errors) return pred[i] === S.ref[i] ? [214, 211, 209] : [225, 29, 72];
    return LC_RGB[pred[i]];
  };

  const pct = (x) => (x == null ? '–' : `${fmt(x * 100, 0)}%`);
  const lo = Math.min(truth.oa - 0.1, ...(runsValid ? runs.res.map((r) => r.oa) : []));
  const hi = Math.max(Math.min(1, truth.oa + 0.06), ...(runsValid ? runs.res.map((r) => r.oa) : []));
  const hx = (x) => 10 + ((x - lo) / (hi - lo)) * (HW - 20);

  return (
    <Lab
      aside={
        <>
          <Panel title="Map to check">
            <Segmented
              options={[
                { value: 'distance', label: 'Minimum distance' },
                { value: 'likelihood', label: 'Maximum likelihood' },
              ]}
              value={method}
              onChange={setMethod}
            />
            <Toggle label="Show every error (only possible here)" checked={errors} onChange={setErrors} hint="in real projects the full truth is unknown" />
          </Panel>
          <Panel title="Reference sample">
            <Segmented
              options={[
                { value: 'random', label: 'Simple random' },
                { value: 'stratified', label: 'Stratified by map class' },
              ]}
              value={design}
              onChange={setDesign}
            />
            <Slider label="Sample points" value={n} min={50} max={700} step={25} onChange={setN} format={(x) => `${Math.round(x)}`} />
            <div className="flex gap-2 flex-wrap">
              <Button onClick={() => setSeed(seed + 1)}>Draw a new sample</Button>
              <Button onClick={repeat}>Repeat 200 times</Button>
            </div>
          </Panel>
          <StatGrid>
            <Stat label="Overall accuracy, estimated" value={`${fmt(est.oa * 100, 1)}%`} hint={`± ${fmt(est.ci * 100, 1)} points (95%)`} tone="accent" />
            <Stat label="True overall accuracy" value={`${fmt(truth.oa * 100, 1)}%`} hint="every pixel checked" />
            <Stat label="Kappa" value={fmt(est.kappa, 2)} hint="estimated from the sample" />
            <Stat label="Estimate covers the truth?" value={Math.abs(est.oa - truth.oa) <= est.ci ? 'Yes' : 'No'} tone={Math.abs(est.oa - truth.oa) <= est.ci ? 'good' : 'bad'} />
          </StatGrid>
        </>
      }
    >
      <Figure caption={errors ? 'Red: every pixel where the map disagrees with the reference.' : 'The classified map with the sample points: white where the map is right, black where it is wrong.'}>
        <ValleyMap color={color} deps={[pred, errors]}>
          {!errors &&
            idx.map((i) => {
              const ok = pred[i] === S.ref[i];
              return <circle key={i} cx={(i % N) + 0.5} cy={Math.floor(i / N) + 0.5} r={ok ? 0.7 : 0.95} fill={ok ? '#fff' : '#111'} stroke={ok ? '#111' : '#fff'} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />;
            })}
        </ValleyMap>
        {!errors && <CategoryLegend items={LANDCOVER.map((c) => ({ label: c.name, color: LC_HEX[c.code] }))} columns={3} />}
      </Figure>
      <Figure caption="Error matrix from the sample. Rows: what the map says. Columns: what the reference says. The diagonal holds the agreements.">
        <div className="overflow-x-auto">
          <table className="text-xs border-collapse">
            <thead>
              <tr>
                <th className="p-1 text-left text-stone-500 font-normal">Map ↓ Reference →</th>
                {SHORT.map((s) => (
                  <th key={s} className="p-1 text-right font-semibold text-stone-600">
                    {s}
                  </th>
                ))}
                <th className="p-1 text-right text-stone-600">Total</th>
                <th className="p-1 text-right text-teal-700">User&apos;s</th>
              </tr>
            </thead>
            <tbody>
              {est.m.map((row, i) => (
                <tr key={i} className="border-t border-stone-100">
                  <td className="p-1 font-semibold text-stone-600">{LANDCOVER[i].name}</td>
                  {row.map((x, j) => (
                    <td key={j} className={`p-1 text-right font-mono ${i === j ? 'bg-teal-50 text-teal-900 font-semibold' : x ? 'text-rose-700' : 'text-stone-300'}`}>
                      {x}
                    </td>
                  ))}
                  <td className="p-1 text-right font-mono text-stone-600">{est.nRow[i]}</td>
                  <td className="p-1 text-right font-mono text-teal-700">{pct(est.users[i])}</td>
                </tr>
              ))}
              <tr className="border-t border-stone-300">
                <td className="p-1 text-stone-600">Total</td>
                {est.nCol.map((x, j) => (
                  <td key={j} className="p-1 text-right font-mono text-stone-600">
                    {x}
                  </td>
                ))}
                <td className="p-1 text-right font-mono font-semibold">{idx.length}</td>
                <td />
              </tr>
              <tr>
                <td className="p-1 text-sky-700">Producer&apos;s</td>
                {est.producers.map((x, j) => (
                  <td key={j} className="p-1 text-right font-mono text-sky-700">
                    {pct(x)}
                  </td>
                ))}
                <td />
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </Figure>
      {runsValid && (
        <Figure caption={`200 samples of ${runs.n} points, ${runs.design === 'random' ? 'simple random' : 'stratified'}. Each bar counts the estimates of overall accuracy; the line is the true value. ${runs.res.filter((r) => r.hit).length} of 200 confidence intervals contain the truth.`}>
          <svg viewBox={`0 0 ${HW} ${HH + 16}`} className="w-full">
            {(() => {
              const B = 30;
              const cnt = new Array(B).fill(0);
              for (const r of runs.res) cnt[Math.min(B - 1, Math.max(0, Math.floor(((r.oa - lo) / (hi - lo)) * B)))]++;
              const peak = Math.max(...cnt);
              return cnt.map((c, k) => <rect key={k} x={10 + (k / B) * (HW - 20)} y={HH - (c / peak) * (HH - 8)} width={(HW - 20) / B - 1} height={(c / peak) * (HH - 8)} fill="#0d9488" opacity={0.6} />);
            })()}
            <line x1={hx(truth.oa)} x2={hx(truth.oa)} y1={0} y2={HH} stroke="#1c1917" strokeWidth={2} />
            {[lo, (lo + hi) / 2, hi].map((t) => (
              <text key={t} x={hx(t)} y={HH + 13} fontSize={10} textAnchor="middle" fill="#78716c">
                {fmt(t * 100, 1)}%
              </text>
            ))}
          </svg>
        </Figure>
      )}
      <Formula>{`Overall accuracy = correct ÷ total            User's accuracy  = diagonal ÷ row total (1 − commission error)\n95% interval ≈ ± 1.96 √( p (1 − p) ÷ n ), random Producer's accuracy = diagonal ÷ column total (1 − omission error)`}</Formula>
      <Callout tone="info" title="Two points of view">
        User&apos;s accuracy answers the map user: if the map says cropland, how often is it cropland? Producer&apos;s accuracy answers the map maker: of all the real cropland, how much did the map find? Rare classes such as settlement get few random points, so their accuracies swing wildly; stratifying by map class gives every class enough points. With stratified samples the counts are weighted by each class&apos;s share of the map before overall and producer&apos;s accuracy are calculated.
      </Callout>
      <Callout tone="warn" title="About kappa">
        Kappa compares the result with chance agreement and was long the standard summary. Many researchers now advise against it because it adds little to overall accuracy and can mislead. Report the error matrix, overall, user&apos;s and producer&apos;s accuracies with their confidence intervals instead.
      </Callout>
    </Lab>
  );
}
