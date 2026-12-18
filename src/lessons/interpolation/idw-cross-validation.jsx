import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout, RampLegend, MiniTable, Formula } from '../../course/kit/ui';
import ValleyMap, { Places, Rivers } from '../../course/valley/ValleyMap';
import { getValley, N, CELL } from '../../course/studyArea';
import { getRainfall } from '../../course/sampleFields';
import { idwAt, leaveOneOut, linearFit, errorStats } from '../../course/kit/interp';
import { isolines, linesPath } from '../../course/kit/contour';
import { rampRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const RMIN = 550;
const RMAX = 1750;
const POWERS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6];
const km = (cells) => (cells * CELL) / 1000;

// Settings -> IDW options in cell units.
const idwOpts = (s, exclude = -1) => ({
  power: s.power,
  k: s.hood === 'k' ? s.k : 0,
  radius: s.hood === 'radius' ? (s.radiusKm * 1000) / CELL : 0,
  exclude,
});

// A predictor for one point, either plain IDW or "elevation trend + IDW of the residuals".
// The trend is refitted without the left-out gauge so cross-validation stays honest.
function makePredictor(s, dem) {
  return (pts, x, y, exclude = -1) => {
    if (s.method === 'idw') return idwAt(pts, x, y, idwOpts(s, exclude)).value;
    const train = pts.filter((_, i) => i !== exclude);
    const f = linearFit(train.map((p) => p.z), train.map((p) => p.v));
    const resid = train.map((p) => ({ ...p, v: p.v - (f.a + f.b * p.z) }));
    const z = dem.data[Math.min(N - 1, Math.floor(y)) * N + Math.min(N - 1, Math.floor(x))];
    return f.a + f.b * z + idwAt(resid, x, y, { ...idwOpts(s), exclude: -1 }).value;
  };
}

function useSurface(s, points, dem) {
  return useMemo(() => {
    const predict = makePredictor(s, dem);
    const out = new Float32Array(N * N);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) out[r * N + c] = predict(points, c + 0.5, r + 0.5);
    return out;
  }, [s, points, dem]);
}

function truthRmse(surface, truth) {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < N * N; i++) {
    if (!Number.isFinite(surface[i])) continue;
    sum += (surface[i] - truth[i]) ** 2;
    n++;
  }
  return Math.sqrt(sum / Math.max(1, n));
}

function Settings({ s, set }) {
  return (
    <Panel title="Interpolation settings">
      <Segmented
        options={[
          { value: 'idw', label: 'IDW' },
          { value: 'trend', label: 'Elevation trend + IDW' },
        ]}
        value={s.method}
        onChange={(method) => set({ ...s, method })}
      />
      <Slider label="Power (p)" value={s.power} min={0.5} max={6} step={0.5} onChange={(power) => set({ ...s, power })} />
      <div className="text-xs text-stone-500">Search neighbourhood</div>
      <Segmented
        options={[
          { value: 'all', label: 'All gauges' },
          { value: 'k', label: 'Nearest k' },
          { value: 'radius', label: 'Radius' },
        ]}
        value={s.hood}
        onChange={(hood) => set({ ...s, hood })}
      />
      {s.hood === 'k' && <Slider label="Gauges used (k)" value={s.k} min={2} max={16} onChange={(k) => set({ ...s, k: Math.round(k) })} />}
      {s.hood === 'radius' && <Slider label="Search radius" value={s.radiusKm} min={1} max={6} step={0.5} unit=" km" onChange={(radiusKm) => set({ ...s, radiusKm })} />}
    </Panel>
  );
}

function SurfaceTab({ s, set, points, truth, v }) {
  const surface = useSurface(s, points, v.dem);
  const [probe, setProbe] = useState([92, 30]);
  const [showTruth, setShowTruth] = useState(false);
  const [contours, setContours] = useState(true);
  const shown = showTruth ? truth : surface;
  const lines = useMemo(() => (contours ? isolines(Array.from(shown, (x) => (Number.isFinite(x) ? x : -9999)), N, N, Array.from({ length: 12 }, (_, i) => 600 + i * 100)) : []), [shown, contours]);
  const holes = useMemo(() => surface.reduce((n, x) => n + (Number.isFinite(x) ? 0 : 1), 0), [surface]);

  const x = probe[0] + 0.5;
  const y = probe[1] + 0.5;
  const detail = useMemo(() => {
    if (s.method === 'idw') return { ...idwAt(points, x, y, idwOpts(s)), trend: null, pts: points };
    const f = linearFit(points.map((p) => p.z), points.map((p) => p.v));
    const resid = points.map((p) => ({ ...p, v: p.v - (f.a + f.b * p.z) }));
    const z = v.dem.data[probe[1] * N + probe[0]];
    const res = idwAt(resid, x, y, idwOpts(s));
    return { ...res, value: f.a + f.b * z + res.value, trend: { a: f.a, b: f.b, z, base: f.a + f.b * z, resid: res.value }, pts: resid };
  }, [s, points, x, y, probe, v]);
  const rows = detail.used
    .slice()
    .sort((a, b) => b.w - a.w)
    .slice(0, 8)
    .map((u) => ({ key: u.i, id: points[u.i].id, d: km(u.d), v: detail.pts[u.i].v, w: u.w }));
  const maxW = Math.max(...detail.used.map((u) => u.w), 1e-9);

  const color = (i) => {
    const val = shown[i];
    if (!Number.isFinite(val)) return [235, 232, 226];
    const rgb = rampRgb(Math.max(0, Math.min(1, (val - RMIN) / (RMAX - RMIN))), 'blues');
    const h = 0.75 + 0.25 * v.hill.data[i];
    return rgb.map((k) => k * h);
  };

  return (
    <Lab
      aside={
        <>
          <Settings s={s} set={set} />
          <Panel title="At the probe">
            <StatGrid cols={2}>
              <Stat label={s.method === 'idw' ? 'IDW estimate' : 'Trend + IDW estimate'} value={Number.isFinite(detail.value) ? `${fmt(detail.value, 0)} mm` : 'no gauges'} tone="accent" />
              <Stat label="True surface" value={`${fmt(truth[probe[1] * N + probe[0]], 0)} mm`} hint={`ground at ${fmt(v.dem.data[probe[1] * N + probe[0]], 0)} m`} />
            </StatGrid>
            {detail.trend && (
              <div className="text-xs text-stone-600">
                Trend {fmt(detail.trend.a, 0)} + {fmt(detail.trend.b, 3)} × {fmt(detail.trend.z, 0)} m = {fmt(detail.trend.base, 0)} mm, plus the interpolated residual {detail.trend.resid >= 0 ? '+' : '−'}
                {fmt(Math.abs(detail.trend.resid), 0)} mm.
              </div>
            )}
            <MiniTable
              columns={[
                { key: 'id', label: 'Gauge' },
                { key: 'd', label: 'Distance', align: 'right', render: (r) => `${fmt(r.d, 2)} km` },
                { key: 'v', label: s.method === 'idw' ? 'Rain' : 'Residual', align: 'right', render: (r) => fmt(r.v, 0) },
                { key: 'w', label: 'Weight', align: 'right', render: (r) => `${fmt(r.w * 100, 1)}%` },
              ]}
              rows={rows}
              maxHeight={220}
            />
            {detail.used.length > 8 && <div className="text-[11px] text-stone-500">Showing the 8 largest of {detail.used.length} weights.</div>}
          </Panel>
          <Panel title="Display">
            <Toggle label="Show the true surface instead" checked={showTruth} onChange={setShowTruth} hint="In real life you never have this. Here the rain was made from a known pattern, so you can check." />
            <Toggle label="100 mm contours" checked={contours} onChange={setContours} />
            <RampLegend ramp="blues" min={RMIN} max={RMAX} label="Annual rainfall" format={(t) => `${t} mm`} />
          </Panel>
          <StatGrid cols={1}>
            <Stat label="Error against the true surface (RMSE)" value={`${fmt(truthRmse(surface, truth), 0)} mm`} hint="over every cell of the valley" />
          </StatGrid>
        </>
      }
    >
      <Figure caption="Annual rainfall interpolated from 28 rain gauges (circles). Click anywhere to move the probe and see which gauges it borrows from: the thicker the line, the larger the weight.">
        <ValleyMap color={color} deps={[shown]} onCell={(c, r) => setProbe([c, r])}>
          <g pointerEvents="none">
            {lines.map((L) => (
              <path key={L.z} d={linesPath(L.lines)} fill="none" stroke="#0f172a" strokeOpacity={0.45} strokeWidth={L.z % 500 === 0 ? 1.3 : 0.6} vectorEffect="non-scaling-stroke" />
            ))}
            {!showTruth &&
              detail.used.map((u) => (
                <line key={u.i} x1={x} y1={y} x2={points[u.i].x} y2={points[u.i].y} stroke="#b45309" strokeOpacity={0.25 + 0.75 * (u.w / maxW)} strokeWidth={0.5 + 4 * (u.w / maxW)} vectorEffect="non-scaling-stroke" />
              ))}
            {s.hood === 'radius' && <circle cx={x} cy={y} r={(s.radiusKm * 1000) / CELL} fill="none" stroke="#b45309" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />}
            {points.map((p) => (
              <g key={p.id}>
                <circle cx={p.x} cy={p.y} r={1.5} fill={`rgb(${rampRgb((p.v - RMIN) / (RMAX - RMIN), 'blues').join(',')})`} stroke="#111827" strokeWidth={1} vectorEffect="non-scaling-stroke" />
                <text x={p.x + 2} y={p.y + 1} fontSize={3} fill="#111827" stroke="white" strokeWidth={0.6} paintOrder="stroke">
                  {p.v}
                </text>
              </g>
            ))}
            <circle cx={x} cy={y} r={1.6} fill="#f59e0b" stroke="#111827" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            <Places />
          </g>
        </ValleyMap>
      </Figure>
      {s.hood !== 'all' && holes > 0 && (
        <Callout tone="warn">
          {holes.toLocaleString()} cells have no gauge inside the search {s.hood === 'radius' ? 'radius' : 'neighbourhood'}, so they get no value (grey). Widen the search, or accept gaps.
        </Callout>
      )}
      {s.method === 'idw' && s.power >= 4 && (
        <Callout tone="info" title="Bull's-eyes">
          With a high power each gauge dominates its own patch, so the surface turns into flat plateaus with rings around every gauge. With a low power the surface flattens towards the average of all gauges.
        </Callout>
      )}
    </Lab>
  );
}

function Scatter({ rows, selected, onPick }) {
  const W = 300;
  const H = 300;
  const pad = 36;
  const lo = 500;
  const hi = 1700;
  const sx = (v) => pad + ((v - lo) / (hi - lo)) * (W - pad - 10);
  const sy = (v) => H - pad - ((v - lo) / (hi - lo)) * (H - pad - 10);
  const ticks = [600, 900, 1200, 1500];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm">
      <rect x={pad} y={10} width={W - pad - 10} height={H - pad - 10} fill="#fafaf9" stroke="#e7e5e4" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={sx(t)} x2={sx(t)} y1={10} y2={H - pad} stroke="#e7e5e4" />
          <line x1={pad} x2={W - 10} y1={sy(t)} y2={sy(t)} stroke="#e7e5e4" />
          <text x={sx(t)} y={H - pad + 13} fontSize={10} textAnchor="middle" fill="#57534e">
            {t}
          </text>
          <text x={pad - 4} y={sy(t) + 3} fontSize={10} textAnchor="end" fill="#57534e">
            {t}
          </text>
        </g>
      ))}
      <line x1={sx(lo)} y1={sy(lo)} x2={sx(hi)} y2={sy(hi)} stroke="#a8a29e" strokeDasharray="4 3" />
      <text x={W / 2 + 10} y={H - 4} fontSize={11} textAnchor="middle" fill="#44403c">
        Measured (mm)
      </text>
      <text x={10} y={H / 2} fontSize={11} textAnchor="middle" fill="#44403c" transform={`rotate(-90 10 ${H / 2})`}>
        Predicted without it (mm)
      </text>
      {rows.map((r) => (
        <circle
          key={r.i}
          cx={sx(r.obs)}
          cy={sy(r.pred)}
          r={r.i === selected ? 6 : 4}
          fill={r.err > 0 ? '#2563eb' : '#dc2626'}
          fillOpacity={0.75}
          stroke={r.i === selected ? '#111827' : 'white'}
          strokeWidth={r.i === selected ? 2 : 1}
          onClick={() => onPick(r.i)}
          className="cursor-pointer"
        />
      ))}
    </svg>
  );
}

function PowerCurve({ curve, power }) {
  const W = 300;
  const H = 150;
  const pad = 34;
  const ys = curve.flatMap((c) => [c.idw, c.trend]);
  const lo = 0;
  const hi = Math.ceil(Math.max(...ys) / 50) * 50;
  const sx = (p) => pad + ((p - 0.5) / 5.5) * (W - pad - 10);
  const sy = (v) => H - 24 - ((v - lo) / (hi - lo)) * (H - 34);
  const path = (key) => curve.map((c, i) => `${i ? 'L' : 'M'}${sx(c.p)},${sy(c[key])}`).join('');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm">
      {[0, hi / 2, hi].map((t) => (
        <g key={t}>
          <line x1={pad} x2={W - 10} y1={sy(t)} y2={sy(t)} stroke="#e7e5e4" />
          <text x={pad - 4} y={sy(t) + 3} fontSize={10} textAnchor="end" fill="#57534e">
            {t}
          </text>
        </g>
      ))}
      {[1, 2, 3, 4, 5, 6].map((p) => (
        <text key={p} x={sx(p)} y={H - 10} fontSize={10} textAnchor="middle" fill="#57534e">
          {p}
        </text>
      ))}
      <text x={W - 10} y={H} fontSize={10} textAnchor="end" fill="#44403c">
        power
      </text>
      <line x1={sx(power)} x2={sx(power)} y1={8} y2={H - 24} stroke="#f59e0b" strokeWidth={2} />
      <path d={path('idw')} fill="none" stroke="#0f766e" strokeWidth={2} />
      <path d={path('trend')} fill="none" stroke="#7c3aed" strokeWidth={2} />
      {curve.map((c) => (
        <g key={c.p}>
          <circle cx={sx(c.p)} cy={sy(c.idw)} r={2.5} fill="#0f766e" />
          <circle cx={sx(c.p)} cy={sy(c.trend)} r={2.5} fill="#7c3aed" />
        </g>
      ))}
      <text x={pad + 6} y={16} fontSize={10} fill="#0f766e">
        IDW
      </text>
      <text x={pad + 36} y={16} fontSize={10} fill="#7c3aed">
        Elevation trend + IDW
      </text>
    </svg>
  );
}

function CrossValidationTab({ s, set, points, v }) {
  const [selected, setSelected] = useState(-1);
  const cv = useMemo(() => leaveOneOut(points, makePredictor(s, v.dem)), [s, points, v]);
  const curve = useMemo(
    () =>
      POWERS.map((p) => ({
        p,
        idw: leaveOneOut(points, makePredictor({ ...s, power: p, method: 'idw' }, v.dem)).rmse,
        trend: leaveOneOut(points, makePredictor({ ...s, power: p, method: 'trend' }, v.dem)).rmse,
      })),
    [s, points, v],
  );
  const best = curve.reduce((b, c) => (c[s.method] < b[s.method] ? c : b), curve[0]);
  const maxAbs = Math.max(...cv.rows.map((r) => Math.abs(r.err)).filter(Number.isFinite), 1);
  const high = cv.rows.filter((r) => points[r.i].z > 2800);
  const highStats = errorStats(high);
  const sel = cv.rows.find((r) => r.i === selected);

  const color = (i) => {
    const h = 165 + v.hill.data[i] * 80;
    return [h, h, h * 0.97];
  };

  return (
    <Lab
      aside={
        <>
          <Settings s={s} set={set} />
          <StatGrid cols={2}>
            <Stat label="RMSE" value={`${fmt(cv.rmse, 0)} mm`} hint="typical size of an error" tone="accent" />
            <Stat label="Mean error" value={`${cv.me >= 0 ? '+' : '−'}${fmt(Math.abs(cv.me), 1)} mm`} hint="bias: near 0 is good" />
            <Stat label="Mean absolute error" value={`${fmt(cv.mae, 0)} mm`} />
            <Stat label="Gauges above 2,800 m" value={`${highStats.me >= 0 ? '+' : '−'}${fmt(Math.abs(highStats.me), 0)} mm`} hint={`mean error at ${high.length} high gauges`} />
          </StatGrid>
          <Panel title="Cross-validation error against power">
            <PowerCurve curve={curve} power={s.power} />
            <div className="text-xs text-stone-500">
              Lowest RMSE for this method: p = {best.p} ({fmt(best[s.method], 0)} mm).
            </div>
          </Panel>
        </>
      }
    >
      <Figure caption="Leave-one-out cross-validation: each gauge in turn is hidden and predicted from the other 27. Circle size shows the size of the error; blue means the prediction was too wet, red too dry. Click a gauge for its numbers.">
        <ValleyMap color={color} deps={[]}>
          <Rivers />
          <Places />
          {cv.rows.map((r) => (
            <circle
              key={r.i}
              cx={points[r.i].x}
              cy={points[r.i].y}
              r={0.8 + 5 * Math.sqrt(Math.abs(r.err) / maxAbs)}
              fill={r.err > 0 ? '#2563eb' : '#dc2626'}
              fillOpacity={0.55}
              stroke={r.i === selected ? '#111827' : 'white'}
              strokeWidth={r.i === selected ? 2 : 1}
              vectorEffect="non-scaling-stroke"
              onClick={() => setSelected(r.i)}
              className="cursor-pointer"
            />
          ))}
        </ValleyMap>
      </Figure>
      <div className="grid gap-4 sm:grid-cols-2 items-start">
        <Scatter rows={cv.rows} selected={selected} onPick={setSelected} />
        <div className="space-y-2 text-sm text-stone-700">
          {sel ? (
            <p>
              Gauge {points[sel.i].id}, at {fmt(points[sel.i].z, 0)} m, measured <b>{fmt(sel.obs, 0)} mm</b>. Without it, the method predicts <b>{fmt(sel.pred, 0)} mm</b>, an error of {sel.err >= 0 ? '+' : '−'}
              {fmt(Math.abs(sel.err), 0)} mm.
            </p>
          ) : (
            <p>Points on the dashed line were predicted perfectly. Click a point or a circle on the map to see that gauge.</p>
          )}
          {s.method === 'idw' ? (
            <Callout tone="warn" title="Why the high gauges come out too dry">
              IDW is a weighted average, so it can never predict more rain than the wettest gauge or less than the driest. Rain here rises with height, and the high gauges are surrounded by lower ones, so IDW drags them down. Try the elevation trend.
            </Callout>
          ) : (
            <Callout tone="tip" title="Use what you know">
              Rain here climbs about {fmt(linearFit(points.map((p) => p.z), points.map((p) => p.v)).b * 1000, 0)} mm for every 1,000 m of height. Fitting that trend from the gauges and interpolating only what is left over (the residuals) cuts the cross-validation error by more than two thirds. This idea leads to regression kriging.
            </Callout>
          )}
        </div>
      </div>
    </Lab>
  );
}

export default function IdwCrossValidation() {
  const v = getValley();
  const { points, truth } = getRainfall();
  const [tab, setTab] = useState('surface');
  const [s, set] = useState({ method: 'idw', power: 2, hood: 'all', k: 8, radiusKm: 3 });
  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { value: 'surface', label: 'Build the surface' },
          { value: 'cv', label: 'Cross-validate' },
        ]}
        value={tab}
        onChange={setTab}
      />
      <Formula>
        ẑ(x) = Σ wᵢ zᵢ, with wᵢ = (1 / dᵢᵖ) / Σ (1 / dⱼᵖ)
      </Formula>
      {tab === 'surface' ? <SurfaceTab s={s} set={set} points={points} truth={truth} v={v} /> : <CrossValidationTab s={s} set={set} points={points} v={v} />}
    </div>
  );
}
