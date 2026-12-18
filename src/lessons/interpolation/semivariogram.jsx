import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout, RampLegend, MiniTable, Button } from '../../course/kit/ui';
import ValleyMap, { Places } from '../../course/valley/ValleyMap';
import { getValley, N, CELL } from '../../course/studyArea';
import { getSoilSurvey, getRainfall } from '../../course/sampleFields';
import { variogramCloud, empiricalVariogram, fitVariogram, variogramModel, ordinaryKriging, leaveOneOut, idwAt, errorStats } from '../../course/kit/interp';
import { rampRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const km = (cells) => (cells * CELL) / 1000;
const G = 60; // kriging grid: 60 x 60 blocks of 2 x 2 cells
const B = N / G;

const DATASETS = {
  soil: {
    label: 'Soil moisture (150 samples)',
    unit: '%',
    short: 'moisture',
    get: () => getSoilSurvey(),
    lo: 16,
    hi: 38,
    ramp: 'blues',
    dec: 1,
  },
  rain: {
    label: 'Rainfall (28 gauges)',
    unit: 'mm',
    short: 'rainfall',
    get: () => getRainfall(),
    lo: 550,
    hi: 1750,
    ramp: 'blues',
    dec: 0,
  },
};

const MODELS = [
  { value: 'spherical', label: 'Spherical' },
  { value: 'exponential', label: 'Exponential' },
  { value: 'gaussian', label: 'Gaussian' },
];

function dependence(ratio) {
  if (ratio < 0.25) return 'strong spatial dependence';
  if (ratio <= 0.75) return 'moderate spatial dependence';
  return 'weak spatial dependence';
}

function VariogramChart({ bins, cloud, showCloud, gamma, params, maxLag, selected, onSelect, unit }) {
  const W = 520;
  const H = 300;
  const L = 52;
  const R = 14;
  const T = 14;
  const Bm = 40;
  const gmax = Math.max(...bins.filter((b) => b.n).map((b) => b.g), params.nugget + params.psill, 1e-9) * 1.25;
  const sx = (h) => L + (h / maxLag) * (W - L - R);
  const sy = (g) => H - Bm - (Math.min(g, gmax) / gmax) * (H - Bm - T);
  const nMax = Math.max(...bins.map((b) => b.n), 1);
  const curve = Array.from({ length: 121 }, (_, k) => {
    const h = (k / 120) * maxLag;
    return `${k ? 'L' : 'M'}${sx(h)},${sy(gamma(h))}`;
  }).join('');
  const sill = params.nugget + params.psill;
  const xTicks = [];
  const stepKm = maxLag > 50 ? 2 : 1;
  for (let t = 0; t <= km(maxLag) + 1e-9; t += stepKm) xTicks.push(t);
  const yTicks = [0, gmax / 4, gmax / 2, (3 * gmax) / 4];
  const cloudShown = useMemo(() => {
    if (!showCloud) return [];
    const step = Math.max(1, Math.floor(cloud.length / 2500));
    return cloud.filter((p, i) => i % step === 0 && p.h <= maxLag);
  }, [cloud, showCloud, maxLag]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <rect x={L} y={T} width={W - L - R} height={H - Bm - T} fill="#fafaf9" stroke="#e7e5e4" />
      {xTicks.map((t) => (
        <g key={t}>
          <line x1={sx((t * 1000) / CELL)} x2={sx((t * 1000) / CELL)} y1={T} y2={H - Bm} stroke="#eeeceb" />
          <text x={sx((t * 1000) / CELL)} y={H - Bm + 14} fontSize={10} textAnchor="middle" fill="#57534e">
            {t}
          </text>
        </g>
      ))}
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke="#eeeceb" />
          <text x={L - 5} y={sy(t) + 3} fontSize={10} textAnchor="end" fill="#57534e">
            {fmt(t, t < 10 ? 1 : 0)}
          </text>
        </g>
      ))}
      <text x={(W + L) / 2} y={H - 8} fontSize={11} textAnchor="middle" fill="#44403c">
        Lag: distance between the two points of a pair (km)
      </text>
      <text x={12} y={(H - Bm + T) / 2} fontSize={11} textAnchor="middle" fill="#44403c" transform={`rotate(-90 12 ${(H - Bm + T) / 2})`}>
        Semivariance ({unit}²)
      </text>
      {cloudShown.map((p, i) => (
        <circle key={i} cx={sx(p.h)} cy={sy(p.g)} r={1.2} fill="#78716c" fillOpacity={0.25} />
      ))}
      {/* sill, nugget and range guides */}
      <line x1={L} x2={W - R} y1={sy(sill)} y2={sy(sill)} stroke="#7c3aed" strokeDasharray="5 4" />
      <text x={W - R - 4} y={sy(sill) - 4} fontSize={10} textAnchor="end" fill="#7c3aed">
        sill
      </text>
      {params.nugget > 0 && (
        <>
          <line x1={L} x2={L + 40} y1={sy(params.nugget)} y2={sy(params.nugget)} stroke="#b45309" strokeWidth={2} />
          <text x={L + 44} y={sy(params.nugget) + 3} fontSize={10} fill="#b45309">
            nugget
          </text>
        </>
      )}
      {params.range <= maxLag && (
        <>
          <line x1={sx(params.range)} x2={sx(params.range)} y1={T} y2={H - Bm} stroke="#0f766e" strokeDasharray="5 4" />
          <text x={sx(params.range) + 4} y={T + 12} fontSize={10} fill="#0f766e">
            range {fmt(km(params.range), 1)} km
          </text>
        </>
      )}
      <path d={curve} fill="none" stroke="#7c3aed" strokeWidth={2.2} />
      {bins.map((b) =>
        b.n ? (
          <circle
            key={b.k}
            cx={sx(b.h)}
            cy={sy(b.g)}
            r={3 + 5 * Math.sqrt(b.n / nMax)}
            fill={b.k === selected ? '#f59e0b' : '#0f172a'}
            stroke="white"
            strokeWidth={1.5}
            className="cursor-pointer"
            onClick={() => onSelect(b.k === selected ? -1 : b.k)}
          />
        ) : null,
      )}
    </svg>
  );
}

function useFit(pairs, lag, maxLag, model) {
  return useMemo(() => {
    const bins = empiricalVariogram(pairs, lag, maxLag);
    return fitVariogram(bins, model, maxLag);
  }, [pairs, lag, maxLag, model]);
}

function VariogramTab({ ds, data, pairs, st, set, v }) {
  const bins = useMemo(() => empiricalVariogram(pairs, st.lag, st.maxLag), [pairs, st.lag, st.maxLag]);
  const gamma = useMemo(() => variogramModel(st.model, st.params), [st.model, st.params]);
  const auto = useFit(pairs, st.lag, st.maxLag, st.model);
  const [selected, setSelected] = useState(-1);
  const [showCloud, setShowCloud] = useState(false);
  const bin = bins[selected];
  const binPairs = useMemo(() => {
    if (!bin) return [];
    const list = pairs.filter((p) => p.h >= bin.from && p.h < bin.to);
    const step = Math.max(1, Math.floor(list.length / 300));
    return list.filter((_, i) => i % step === 0);
  }, [pairs, bin]);
  const sill = st.params.nugget + st.params.psill;
  const ratio = st.params.nugget / Math.max(sill, 1e-9);
  const gmax = Math.max(...bins.filter((b) => b.n).map((b) => b.g), 1e-9);
  const sliderMax = Math.ceil(gmax * 1.5);
  const step = sliderMax / 200;
  const vals = data.points.map((p) => p.v);
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / (vals.length - 1);
  const extent = Math.hypot(N, N);

  const color = (i) => {
    const h = 170 + v.hill.data[i] * 75;
    return [h, h, h * 0.97];
  };
  const setP = (k, val) => set({ ...st, params: { ...st.params, [k]: val } });

  return (
    <Lab
      aside={
        <>
          <Panel title="Empirical semivariogram">
            <Slider label="Lag width" value={st.lag} min={2} max={10} onChange={(lag) => set({ ...st, lag: Math.round(lag) })} format={(c) => `${fmt(km(Math.round(c)), 1)} km`} />
            <Slider label="Maximum lag" value={st.maxLag} min={20} max={80} step={5} onChange={(maxLag) => set({ ...st, maxLag: Math.round(maxLag) })} format={(c) => `${fmt(km(c), 1)} km`} />
            <Toggle label="Show the variogram cloud" checked={showCloud} onChange={setShowCloud} hint={`all ${pairs.length.toLocaleString()} pairs, thinned for display`} />
          </Panel>
          <Panel title="Model">
            <Segmented options={MODELS} value={st.model} onChange={(model) => set({ ...st, model })} />
            <Slider label="Nugget" value={Math.min(st.params.nugget, sliderMax)} min={0} max={sliderMax} step={step} onChange={(x) => setP('nugget', x)} format={(x) => fmt(x, x < 10 ? 2 : 0)} />
            <Slider label="Partial sill" value={Math.min(st.params.psill, sliderMax)} min={step} max={sliderMax} step={step} onChange={(x) => setP('psill', x)} format={(x) => fmt(x, x < 10 ? 2 : 0)} />
            <Slider label="Range" value={st.params.range} min={2} max={100} step={1} onChange={(x) => setP('range', Math.round(x))} format={(c) => `${fmt(km(c), 1)} km`} />
            <Button onClick={() => set({ ...st, params: { nugget: auto.nugget, psill: auto.psill, range: Math.round(auto.range) } })}>Fit automatically</Button>
          </Panel>
          <StatGrid cols={2}>
            <Stat label="Sill" value={fmt(sill, sill < 10 ? 2 : 0)} hint={`sample variance ${fmt(variance, variance < 10 ? 2 : 0)}`} />
            <Stat label="Nugget ÷ sill" value={`${fmt(ratio * 100, 0)}%`} hint={dependence(ratio)} tone="accent" />
          </StatGrid>
        </>
      }
    >
      <Figure caption={bin ? `The ${bin.n.toLocaleString()} pairs ${fmt(km(bin.from), 1)} to ${fmt(km(bin.to), 1)} km apart${binPairs.length < bin.n ? ` (${binPairs.length} drawn)` : ''}. Their average half squared difference is the orange point.` : 'Samples, shaded by value. Click a point on the chart to draw the pairs that make it up.'}>
        <ValleyMap color={color} deps={[]} maxWidth={420}>
          <g pointerEvents="none">
            {binPairs.map((p, i) => (
              <line key={i} x1={data.points[p.a].x} y1={data.points[p.a].y} x2={data.points[p.b].x} y2={data.points[p.b].y} stroke="#f59e0b" strokeOpacity={0.45} strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
            ))}
            {data.points.map((p) => (
              <circle key={p.id} cx={p.x} cy={p.y} r={1.3} fill={`rgb(${rampRgb((p.v - ds.lo) / (ds.hi - ds.lo), ds.ramp).join(',')})`} stroke="#111827" strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
            ))}
            <Places />
          </g>
        </ValleyMap>
        <RampLegend ramp={ds.ramp} min={ds.lo} max={ds.hi} label={`Sampled ${ds.short}`} format={(t) => `${t} ${ds.unit}`} />
      </Figure>
      <VariogramChart bins={bins} cloud={pairs} showCloud={showCloud} gamma={gamma} params={st.params} maxLag={st.maxLag} selected={selected} onSelect={setSelected} unit={ds.unit} />
      {st.maxLag > extent / 2 && (
        <Callout tone="info">
          Lags beyond about half the width of the study area ({fmt(km(extent / 2), 1)} km here) rest on pairs near the edges only, so the far end of the semivariogram is less reliable.
        </Callout>
      )}
      {ds === DATASETS.rain && (
        <Callout tone="warn" title="Few pairs, and a trend">
          With only 28 gauges there are a few dozen pairs in each lag, so the points jump about. Worse, rainfall here follows elevation, so the semivariance mostly measures how different in height two gauges are. Kriging assumes the mean is the same everywhere. Remove a trend like this first (as in the IDW lesson) and model what is left over.
        </Callout>
      )}
    </Lab>
  );
}

function KrigingTab({ ds, data, st, v }) {
  const [view, setView] = useState('pred');
  const [probe, setProbe] = useState([60, 60]);
  const gamma = useMemo(() => variogramModel(st.model, st.params), [st.model, st.params]);
  const ok = useMemo(() => ordinaryKriging(data.points, gamma), [data, gamma]);
  const grid = useMemo(() => {
    const pred = new Float32Array(G * G);
    const se = new Float32Array(G * G);
    for (let r = 0; r < G; r++)
      for (let c = 0; c < G; c++) {
        const k = ok.predict((c + 0.5) * B, (r + 0.5) * B);
        pred[r * G + c] = k.value;
        se[r * G + c] = Math.sqrt(k.variance);
      }
    return { pred, se };
  }, [ok]);
  const scores = useMemo(() => {
    const kcv = ok.leaveOneOut();
    const krig = errorStats(kcv.map((p, i) => ({ err: p - data.points[i].v })));
    const idw = leaveOneOut(data.points, (pts, x, y, ex) => idwAt(pts, x, y, { power: 2, exclude: ex }).value);
    let sk = 0;
    let si = 0;
    for (let r = 0; r < G; r++)
      for (let c = 0; c < G; c++) {
        const x = (c + 0.5) * B;
        const y = (r + 0.5) * B;
        const t = data.truth[Math.floor(y) * N + Math.floor(x)];
        sk += (grid.pred[r * G + c] - t) ** 2;
        si += (idwAt(data.points, x, y, { power: 2 }).value - t) ** 2;
      }
    return { krig, idw, truthK: Math.sqrt(sk / (G * G)), truthI: Math.sqrt(si / (G * G)) };
  }, [ok, data, grid]);
  const x = probe[0] + 0.5;
  const y = probe[1] + 0.5;
  const at = useMemo(() => ok.predict(x, y, true), [ok, x, y]);
  const ranked = at.weights
    .map((w, i) => ({ i, w }))
    .sort((a, b) => Math.abs(b.w) - Math.abs(a.w))
    .slice(0, 12);
  const negatives = at.weights.filter((w) => w < -0.005).length;
  const maxW = Math.max(...ranked.map((r) => Math.abs(r.w)), 1e-9);
  const seMax = Math.sqrt(st.params.nugget + st.params.psill) * 1.05;

  const color = (i, c, r) => {
    const gi = Math.floor(r / B) * G + Math.floor(c / B);
    const h = 0.78 + 0.22 * v.hill.data[i];
    const rgb = view === 'pred' ? rampRgb((grid.pred[gi] - ds.lo) / (ds.hi - ds.lo), ds.ramp) : rampRgb(Math.min(1, grid.se[gi] / seMax), 'oranges');
    return rgb.map((k) => k * h);
  };
  const d = ds.dec;

  return (
    <Lab
      aside={
        <>
          <Panel title="Show">
            <Segmented
              options={[
                { value: 'pred', label: 'Prediction' },
                { value: 'se', label: 'Standard error' },
              ]}
              value={view}
              onChange={setView}
            />
            {view === 'pred' ? (
              <RampLegend ramp={ds.ramp} min={ds.lo} max={ds.hi} label={`Kriged ${ds.short}`} format={(t) => `${t} ${ds.unit}`} />
            ) : (
              <RampLegend ramp="oranges" min={0} max={seMax} label="Kriging standard error" format={(t) => `${fmt(t, t < 10 ? 1 : 0)} ${ds.unit}`} />
            )}
          </Panel>
          <Panel title="At the probe">
            <StatGrid cols={2}>
              <Stat label="Estimate" value={`${fmt(at.value, d)} ${ds.unit}`} tone="accent" />
              <Stat label="± standard error" value={`${fmt(Math.sqrt(at.variance), d)} ${ds.unit}`} />
            </StatGrid>
            <div className="text-xs text-stone-600">
              {negatives > 0 ? `${negatives} samples get a negative weight here: they sit behind closer samples, which "screen" them.` : 'No sample gets a negative weight here.'} The weights always add up to 1.
            </div>
            <MiniTable
              columns={[
                { key: 'id', label: 'Sample' },
                { key: 'd', label: 'Distance', align: 'right', render: (r) => `${fmt(r.d, 2)} km` },
                { key: 'v', label: 'Value', align: 'right', render: (r) => fmt(r.v, d) },
                { key: 'w', label: 'Weight', align: 'right', render: (r) => `${fmt(r.w * 100, 1)}%` },
              ]}
              rows={ranked.map((r) => ({ key: r.i, id: data.points[r.i].id, d: km(Math.hypot(data.points[r.i].x - x, data.points[r.i].y - y)), v: data.points[r.i].v, w: r.w }))}
              maxHeight={200}
            />
          </Panel>
          <Panel title="Kriging against IDW (power 2)">
            <MiniTable
              columns={[
                { key: 'm', label: '' },
                { key: 'cv', label: 'Cross-validation RMSE', align: 'right' },
                { key: 't', label: 'Error against truth', align: 'right' },
              ]}
              rows={[
                { key: 'k', m: 'Kriging', cv: fmt(scores.krig.rmse, d + 1), t: fmt(scores.truthK, d + 1) },
                { key: 'i', m: 'IDW', cv: fmt(scores.idw.rmse, d + 1), t: fmt(scores.truthI, d + 1) },
              ]}
            />
          </Panel>
        </>
      }
    >
      <Figure caption="Ordinary kriging with the semivariogram model from the first tab. Click to move the probe: lines show its largest weights, teal for positive and red for negative.">
        <ValleyMap color={color} deps={[grid, view]} onCell={(c, r) => setProbe([c, r])}>
          <g pointerEvents="none">
            {ranked.map((r) => (
              <line key={r.i} x1={x} y1={y} x2={data.points[r.i].x} y2={data.points[r.i].y} stroke={r.w >= 0 ? '#0f766e' : '#dc2626'} strokeOpacity={0.3 + 0.7 * (Math.abs(r.w) / maxW)} strokeWidth={0.5 + 3.5 * (Math.abs(r.w) / maxW)} vectorEffect="non-scaling-stroke" />
            ))}
            {data.points.map((p) => (
              <circle key={p.id} cx={p.x} cy={p.y} r={0.9} fill="#111827" />
            ))}
            <circle cx={x} cy={y} r={1.6} fill="#f59e0b" stroke="#111827" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            <Places />
          </g>
        </ValleyMap>
      </Figure>
      {view === 'se' ? (
        <Callout tone="info" title="Uncertainty comes from the layout">
          The standard error depends on where the samples are and on the semivariogram, not on the values measured. It is lowest beside samples and rises towards the sill in gaps and at the edges. That is why kriging is used to plan where to sample next.
        </Callout>
      ) : (
        <Callout tone="tip">
          Change the model or the range on the first tab and come back. A longer range lets distant samples share weight and smooths the surface; a larger nugget does the same and also pulls the estimate towards the local average.
        </Callout>
      )}
    </Lab>
  );
}

function initial(key) {
  const ds = DATASETS[key];
  const data = ds.get();
  const pairs = variogramCloud(data.points);
  const lag = key === 'soil' ? 4 : 8;
  const maxLag = 60;
  const bins = empiricalVariogram(pairs, lag, maxLag);
  const f = fitVariogram(bins, 'spherical', maxLag);
  return { dataset: key, lag, maxLag, model: 'spherical', params: { nugget: f.nugget, psill: f.psill, range: Math.round(f.range) } };
}

export default function Semivariogram() {
  const v = getValley();
  const [tab, setTab] = useState('variogram');
  const [st, set] = useState(() => initial('soil'));
  const ds = DATASETS[st.dataset];
  const data = ds.get();
  const pairs = useMemo(() => variogramCloud(data.points), [data]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <Segmented
          options={[
            { value: 'variogram', label: 'Semivariogram' },
            { value: 'kriging', label: 'Kriging with it' },
          ]}
          value={tab}
          onChange={setTab}
        />
        <Segmented
          options={Object.entries(DATASETS).map(([value, d]) => ({ value, label: d.label }))}
          value={st.dataset}
          onChange={(key) => set(initial(key))}
        />
      </div>
      {tab === 'variogram' ? <VariogramTab ds={ds} data={data} pairs={pairs} st={st} set={set} v={v} /> : <KrigingTab ds={ds} data={data} st={st} v={v} />}
    </div>
  );
}
