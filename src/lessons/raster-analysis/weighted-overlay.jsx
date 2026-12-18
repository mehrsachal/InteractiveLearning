import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout, RampLegend, CategoryLegend, MiniTable, Button } from '../../course/kit/ui';
import ValleyMap, { Places, Facilities, Line } from '../../course/valley/ValleyMap';
import { getValley, LANDCOVER, N, CELL } from '../../course/studyArea';
import { getValleyLayers } from '../../course/valleyLayers';
import { rampRgb } from '../../course/kit/ramps';
import { distToPolyline, fmt } from '../../course/kit/geom';

// ------------------------------------------------------------ the factors
const brk = (x, edges) => {
  // edges: [[upper, score], ...] tested in order; last is the fallback
  for (const [upper, s] of edges) if (x < upper) return s;
  return edges[edges.length - 1][1];
};

const FACTORS = [
  {
    key: 'slope',
    label: 'Slope',
    why: 'Gentle ground is cheaper to build on and easier to reach on foot.',
    unit: '°',
    table: [
      ['under 5°', 5],
      ['5–10°', 4],
      ['10–15°', 3],
      ['15–20°', 2],
      ['20–30°', 1],
    ],
    score: (x) => brk(x, [[5, 5], [10, 4], [15, 3], [20, 2], [Infinity, 1]]),
    d: 1,
  },
  {
    key: 'road',
    label: 'Distance to a road',
    why: 'Supplies and ambulances come by road.',
    unit: ' m',
    table: [
      ['under 250 m', 5],
      ['250–500 m', 4],
      ['500–1,000 m', 3],
      ['1–2 km', 2],
      ['over 2 km', 1],
    ],
    score: (x) => brk(x, [[250, 5], [500, 4], [1000, 3], [2000, 2], [Infinity, 1]]),
    d: 0,
  },
  {
    key: 'flood',
    label: 'Distance from the river',
    why: 'Low ground beside the river floods in the monsoon.',
    unit: ' m',
    table: [
      ['100–200 m', 1],
      ['200–400 m', 3],
      ['over 400 m', 5],
    ],
    score: (x) => brk(x, [[200, 1], [400, 3], [Infinity, 5]]),
    d: 0,
  },
  {
    key: 'cover',
    label: 'Land cover',
    why: 'Build on grazing land or in a village, not on cropland or in forest.',
    table: [
      ['Grassland', 5],
      ['Settlement', 4],
      ['Cropland', 3],
      ['Forest', 2],
      ['Bare rock', 1],
    ],
    score: (x) => [0, 4, 3, 2, 5, 1, 0][x],
    d: 0,
  },
  {
    key: 'gap',
    label: 'Distance to existing care',
    why: 'A new post helps most where the nearest hospital or health post is far away.',
    unit: ' m',
    table: [
      ['under 1 km', 1],
      ['1–2 km', 2],
      ['2–3 km', 3],
      ['3–4 km', 4],
      ['over 4 km', 5],
    ],
    score: (x) => brk(x, [[1000, 1], [2000, 2], [3000, 3], [4000, 4], [Infinity, 5]]),
    d: 0,
  },
  {
    key: 'people',
    label: 'People within 2 km',
    why: 'A health post is only useful where people live within walking distance.',
    unit: ' people',
    table: [
      ['under 100', 1],
      ['100–500', 2],
      ['500–1,000', 3],
      ['1,000–2,000', 4],
      ['2,000 or more', 5],
    ],
    score: (x) => brk(x, [[100, 1], [500, 2], [1000, 3], [2000, 4], [Infinity, 5]]),
    d: 0,
  },
];

const DEFAULT_W = { slope: 15, road: 20, flood: 15, cover: 10, gap: 20, people: 20 };
const EQUAL_W = { slope: 20, road: 20, flood: 20, cover: 20, gap: 20, people: 20 };
const NEED_W = { slope: 5, road: 10, flood: 10, cover: 5, gap: 35, people: 35 };

let cache = null;
function getInputs() {
  if (cache) return cache;
  const v = getValley();
  const roads = [v.roadMain, v.roadSpur];
  const rivers = [v.river, v.tributary];
  const care = v.facilities.filter((f) => f.kind !== 'school');
  const { households } = getValleyLayers();
  const raw = { slope: v.slope.data, cover: v.landcover.data, road: new Float32Array(N * N), flood: new Float32Array(N * N), gap: new Float32Array(N * N), people: new Float32Array(N * N) };
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const i = r * N + c;
      const p = [c + 0.5, r + 0.5];
      raw.road[i] = Math.min(...roads.map((l) => distToPolyline(p, l).d)) * CELL;
      raw.flood[i] = Math.min(...rivers.map((l) => distToPolyline(p, l).d)) * CELL;
      raw.gap[i] = Math.min(...care.map((f) => Math.hypot(f.c - p[0], f.r - p[1]))) * CELL;
      raw.people[i] = households.reduce((s, h) => s + (Math.hypot(h.c - p[0], h.r - p[1]) * CELL <= 2000 ? h.pop : 0), 0);
    }
  const scores = {};
  for (const f of FACTORS) scores[f.key] = Uint8Array.from(raw[f.key], (x) => f.score(x));
  cache = { raw, scores };
  return cache;
}

function restricted(raw, i, rules) {
  const lc = raw.cover[i];
  if (rules.water && (lc === 0 || lc === 6)) return 'water or ice';
  if (rules.steep && raw.slope[i] > 30) return 'slope over 30°';
  if (rules.river && raw.flood[i] < 100) return 'within 100 m of the river';
  return null;
}

export default function WeightedOverlay() {
  const v = getValley();
  const { raw, scores } = getInputs();
  const [w, setW] = useState(DEFAULT_W);
  const [view, setView] = useState('score');
  const [rules, setRules] = useState({ water: true, steep: true, river: true });
  const [boolMin, setBoolMin] = useState(4);
  const [hover, setHover] = useState(null);

  const total = FACTORS.reduce((s, f) => s + w[f.key], 0) || 1;
  const share = (k) => w[k] / total;

  const score = useMemo(() => {
    const out = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) {
      if (restricted(raw, i, rules)) {
        out[i] = NaN;
        continue;
      }
      let s = 0;
      for (const f of FACTORS) s += (w[f.key] / total) * scores[f.key][i];
      out[i] = s;
    }
    return out;
  }, [w, total, rules, raw, scores]);

  const boolMask = useMemo(() => {
    const m = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) if (Number.isFinite(score[i]) && FACTORS.every((f) => w[f.key] === 0 || scores[f.key][i] >= boolMin)) m[i] = 1;
    return m;
  }, [score, scores, boolMin, w]);
  const boolCount = boolMask.reduce((s, x) => s + x, 0);

  const sites = useMemo(() => {
    const order = [];
    for (let i = 0; i < N * N; i++) if (Number.isFinite(score[i])) order.push(i);
    order.sort((a, b) => score[b] - score[a]);
    const picked = [];
    for (const i of order) {
      const c = i % N;
      const r = Math.floor(i / N);
      if (picked.some((p) => Math.hypot(p.c - c, p.r - r) < 15)) continue;
      const near = v.villages.reduce((b, p) => (Math.hypot(p.c - c - 0.5, p.r - r - 0.5) < Math.hypot(b.c - c - 0.5, b.r - r - 0.5) ? p : b));
      picked.push({ key: i, i, c, r, score: score[i], near: near.name, nearKm: (Math.hypot(near.c - c - 0.5, near.r - r - 0.5) * CELL) / 1000, people: raw.people[i], gap: raw.gap[i] / 1000 });
      if (picked.length === 5) break;
    }
    return picked;
  }, [score, v, raw]);

  const allowed = score.reduce((s, x) => s + (Number.isFinite(x) ? 1 : 0), 0);

  const color = (i) => {
    if (view === 'bool') return boolMask[i] ? [21, 128, 61] : Number.isFinite(score[i]) ? [231, 229, 228] : [120, 113, 108];
    if (view === 'score') {
      if (!Number.isFinite(score[i])) return [120, 113, 108];
      return rampRgb((score[i] - 1) / 4, 'viridis');
    }
    const s = scores[view][i];
    if (view === 'cover' && s === 0) return [120, 113, 108];
    return rampRgb((s - 1) / 4, 'viridis');
  };

  const hi = hover != null ? hover[1] * N + hover[0] : null;
  const why = hi != null ? restricted(raw, hi, rules) : null;
  const fact = FACTORS.find((f) => f.key === view);

  return (
    <Lab
      aside={
        <>
          <Panel title="Weights">
            {FACTORS.map((f) => (
              <Slider key={f.key} label={f.label} value={w[f.key]} min={0} max={100} step={5} onChange={(x) => setW((o) => ({ ...o, [f.key]: x }))} format={() => `${Math.round(share(f.key) * 100)}%`} />
            ))}
            <div className="flex flex-wrap gap-1.5">
              <Button onClick={() => setW(DEFAULT_W)}>Balanced</Button>
              <Button onClick={() => setW(EQUAL_W)}>Equal</Button>
              <Button onClick={() => setW(NEED_W)}>Need first</Button>
            </div>
            <div className="text-xs text-stone-500">Sliders are rescaled so the weights always add up to 100%.</div>
          </Panel>
          <Panel title="Constraints (excluded outright)">
            <Toggle label="Water, snow and ice" checked={rules.water} onChange={(x) => setRules((o) => ({ ...o, water: x }))} />
            <Toggle label="Slope over 30°" checked={rules.steep} onChange={(x) => setRules((o) => ({ ...o, steep: x }))} />
            <Toggle label="Within 100 m of the river" checked={rules.river} onChange={(x) => setRules((o) => ({ ...o, river: x }))} />
          </Panel>
          <Panel title={hover ? `Cell (${hover[0]}, ${hover[1]})` : 'Hover over the map'}>
            {hi == null ? (
              <div className="text-xs text-stone-500">See how each factor scores a cell and adds to its total.</div>
            ) : why ? (
              <div className="text-sm text-stone-700">Excluded: {why}.</div>
            ) : (
              <>
                {FACTORS.map((f) => (
                  <div key={f.key} className="flex justify-between text-xs gap-2">
                    <span className="text-stone-600">{f.label}</span>
                    <span className="font-mono whitespace-nowrap">
                      {f.key === 'cover' ? LANDCOVER[raw.cover[hi]].name : `${fmt(raw[f.key][hi], f.d)}${f.unit}`} → {scores[f.key][hi]} × {Math.round(share(f.key) * 100)}%
                    </span>
                  </div>
                ))}
                <div className="flex justify-between text-sm border-t border-stone-200 pt-1">
                  <span>Suitability</span>
                  <b className="font-mono">{fmt(score[hi], 2)}</b>
                </div>
              </>
            )}
          </Panel>
        </>
      }
    >
      <Segmented
        wrap
        value={view}
        onChange={setView}
        options={[{ value: 'score', label: 'Weighted result' }, ...FACTORS.map((f) => ({ value: f.key, label: f.label })), { value: 'bool', label: 'Boolean AND' }]}
      />
      <Figure caption={view === 'score' ? 'Suitability for a new health post, from 1 (poor) to 5 (best). Grey cells are excluded by a constraint. Numbered rings are the five best sites at least 1.5 km apart.' : view === 'bool' ? 'Boolean overlay: a cell passes only if it scores at least the threshold on every factor with a weight.' : `${fact.label}, reclassified to a common 1 to 5 scale. ${fact.why}`}>
        <ValleyMap color={color} deps={[view, score, boolMask]} onHover={(c, r) => setHover(c == null ? null : [c, r])}>
          <Line pts={v.roadMain} stroke="#1f2937" width={1.2} opacity={0.6} />
          <Line pts={v.roadSpur} stroke="#1f2937" width={1.2} opacity={0.6} dash="3 2" />
          <Facilities />
          <Places labels />
          {view === 'score' &&
            sites.map((s, k) => (
              <g key={s.i} pointerEvents="none">
                <circle cx={s.c + 0.5} cy={s.r + 0.5} r={3} fill="none" stroke="#111827" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                <text x={s.c + 4} y={s.r + 2} fontSize={4} fontWeight={700} fill="#111827" stroke="white" strokeWidth={0.8} paintOrder="stroke">
                  {k + 1}
                </text>
              </g>
            ))}
        </ValleyMap>
      </Figure>
      {view === 'score' && <RampLegend ramp="viridis" min={1} max={5} label="Suitability score" format={(x) => fmt(x, 0)} />}
      {view !== 'score' && view !== 'bool' && (
        <>
          <RampLegend ramp="viridis" min={1} max={5} label="Factor score" format={(x) => fmt(x, 0)} />
          <MiniTable columns={[{ key: 'k', label: fact.label }, { key: 's', label: 'score', align: 'right', mono: true }]} rows={fact.table.map(([k, s]) => ({ key: k, k, s }))} />
        </>
      )}
      {view === 'bool' && (
        <>
          <Slider label="Pass mark on every factor" value={boolMin} min={2} max={5} onChange={setBoolMin} format={(x) => `${x} or better`} />
          <CategoryLegend columns={3} items={[{ color: '#15803d', label: 'Passes every test' }, { color: '#e7e5e4', label: 'Fails at least one' }, { color: '#78716c', label: 'Excluded' }]} />
          <StatGrid cols={2}>
            <Stat label="Cells that pass" value={boolCount.toLocaleString()} hint={`${fmt((boolCount * CELL * CELL) / 1e6, 2)} km² of ${fmt((allowed * CELL * CELL) / 1e6, 1)} km² allowed`} tone={boolCount === 0 ? 'bad' : 'neutral'} />
          </StatGrid>
          <Callout tone="info">A Boolean overlay is all or nothing. A site that is perfect on four factors and one step short on the fifth is thrown out, and nothing ranks the sites that remain. The weighted overlay lets a strength on one factor make up for a weakness on another.</Callout>
        </>
      )}
      {view === 'score' && (
        <MiniTable
          rows={sites}
          columns={[
            { key: 'n', label: '#', render: (s) => sites.indexOf(s) + 1 },
            { key: 'score', label: 'score', align: 'right', render: (s) => fmt(s.score, 2), mono: true },
            { key: 'near', label: 'nearest village', render: (s) => `${s.near} (${fmt(s.nearKm, 1)} km)` },
            { key: 'people', label: 'people within 2 km', align: 'right', render: (s) => s.people.toLocaleString(), mono: true },
            { key: 'gap', label: 'km to care now', align: 'right', render: (s) => fmt(s.gap, 1), mono: true },
          ]}
        />
      )}
    </Lab>
  );
}
