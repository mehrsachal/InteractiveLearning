import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout, MiniTable } from '../../course/kit/ui';
import ValleyMap, { Places, Line } from '../../course/valley/ValleyMap';
import { getValley, N, CELL } from '../../course/studyArea';
import { D8, fillDepressions, flowDirection, flowAccumulation, watershed, downstreamIndex } from '../../course/kit/terrain';
import { rampRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

// ---------------------------------------------------------------- toy grid
const TOY = [
  [78, 72, 69, 71, 74, 79, 85],
  [74, 67, 62, 64, 68, 73, 80],
  [71, 63, 55, 58, 52, 66, 75],
  [69, 60, 50, 54, 57, 63, 70],
  [66, 57, 46, 51, 58, 61, 68],
  [64, 54, 42, 48, 53, 59, 65],
  [63, 52, 38, 45, 50, 57, 62],
];
const TW = 7;
const TOY_CELL = 10;
const ARROW = Object.fromEntries(D8.map((d) => [d.code, d]));

function toyGrid(fill) {
  const g = { w: TW, h: TW, cellSize: TOY_CELL, x0: 0, y0: 0, data: Float32Array.from(TOY.flat()) };
  return fill ? fillDepressions(g, 0.5) : g;
}

function Toy() {
  const [fill, setFill] = useState(false);
  const [mode, setMode] = useState('dir');
  const [sel, setSel] = useState([3, 2]);
  const g = useMemo(() => toyGrid(fill), [fill]);
  const dir = useMemo(() => flowDirection(g), [g]);
  const acc = useMemo(() => flowAccumulation(g, dir), [g, dir]);
  const S = 60;
  const i0 = sel[1] * TW + sel[0];
  const z0 = g.data[i0];
  const drops = D8.map((n) => {
    const c = sel[0] + n.dc;
    const r = sel[1] + n.dr;
    if (c < 0 || r < 0 || c >= TW || r >= TW) return { ...n, key: n.code, off: true };
    const z = g.data[r * TW + c];
    const dist = n.dc && n.dr ? Math.SQRT2 * TOY_CELL : TOY_CELL;
    return { ...n, key: n.code, z, dist, drop: (z0 - z) / dist };
  });
  const sinkCells = [];
  for (let i = 0; i < TW * TW; i++) {
    const c = i % TW;
    const r = Math.floor(i / TW);
    if (!dir[i] && c > 0 && r > 0 && c < TW - 1 && r < TW - 1) sinkCells.push(i);
  }
  return (
    <Lab
      aside={
        <>
          <Panel title="Show">
            <Segmented
              options={[
                { value: 'z', label: 'Elevation' },
                { value: 'dir', label: 'Direction code' },
                { value: 'acc', label: 'Accumulation' },
              ]}
              value={mode}
              onChange={setMode}
            />
            <Toggle label="Fill the sink first" checked={fill} onChange={setFill} hint="raise pits to the height where they would spill over" />
          </Panel>
          <Panel title={`Cell (${sel[0]}, ${sel[1]}), ${fmt(z0, 1)} m`}>
            <MiniTable
              rows={drops}
              highlight={(r) => r.code === dir[i0]}
              columns={[
                { key: 'name', label: 'to' },
                { key: 'code', label: 'code', align: 'right', mono: true },
                { key: 'z', label: 'elev.', align: 'right', mono: true, render: (r) => (r.off ? 'edge' : fmt(r.z, 1)) },
                { key: 'drop', label: 'drop ÷ distance', align: 'right', mono: true, render: (r) => (r.off ? '' : fmt(r.drop, 2)) },
              ]}
            />
            <div className="text-xs text-stone-500">
              {dir[i0] ? `Water goes to the steepest drop: ${ARROW[dir[i0]].name}, code ${dir[i0]}.` : 'No neighbour is lower, so this cell has nowhere to send its water. It is a sink.'} Diagonal neighbours are √2 times farther away.
            </div>
          </Panel>
        </>
      }
    >
      <Figure caption="A 7 × 7 DEM with 10 m cells. Click any cell to see how its flow direction is chosen.">
        <svg viewBox={`0 0 ${TW * S} ${TW * S}`} className="w-full max-w-[460px] mx-auto">
          {Array.from({ length: TW * TW }, (_, i) => {
            const c = i % TW;
            const r = Math.floor(i / TW);
            const t = (g.data[i] - 38) / (85 - 38);
            const [cr, cg, cb] = rampRgb(t, 'elevation');
            const sink = sinkCells.includes(i);
            const isSel = i === i0;
            const a = Math.log10(acc[i] + 1) / Math.log10(TW * TW);
            return (
              <g key={i} onClick={() => setSel([c, r])} style={{ cursor: 'pointer' }}>
                <rect x={c * S} y={r * S} width={S} height={S} fill={mode === 'acc' ? `rgb(${255 - a * 200},${255 - a * 140},255)` : `rgb(${cr},${cg},${cb})`} stroke={isSel ? '#111827' : 'white'} strokeWidth={isSel ? 3 : 1} />
                {sink && <rect x={c * S + 3} y={r * S + 3} width={S - 6} height={S - 6} fill="none" stroke="#dc2626" strokeWidth={2.5} strokeDasharray="5 3" />}
                <text x={c * S + S / 2} y={r * S + (mode === 'dir' ? 15 : S / 2)} textAnchor="middle" dominantBaseline="middle" fontSize={mode === 'dir' ? 12 : 16} fontWeight={600} fill="#1c1917">
                  {mode === 'z' ? fmt(g.data[i], g.data[i] % 1 ? 1 : 0) : mode === 'dir' ? dir[i] === 255 ? 'out' : dir[i] : acc[i]}
                </text>
                {mode === 'dir' && dir[i] && ARROW[dir[i]] && (
                  <line
                    x1={c * S + S / 2 - ARROW[dir[i]].dc * 12}
                    y1={r * S + S / 2 + 6 - ARROW[dir[i]].dr * 12}
                    x2={c * S + S / 2 + ARROW[dir[i]].dc * 16}
                    y2={r * S + S / 2 + 6 + ARROW[dir[i]].dr * 16}
                    stroke="#1c1917"
                    strokeWidth={2.5}
                    markerEnd="url(#d8-arrow)"
                  />
                )}
              </g>
            );
          })}
          <defs>
            <marker id="d8-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,0L10,5L0,10Z" fill="#1c1917" />
            </marker>
          </defs>
        </svg>
      </Figure>
      <div className="grid grid-cols-3 gap-1 max-w-[220px] mx-auto text-center text-xs font-mono">
        {[32, 64, 128, 16, null, 1, 8, 4, 2].map((code, k) => (
          <div key={k} className={`rounded py-1 ${code ? 'bg-stone-100' : ''}`}>
            {code ? `${ARROW[code].name} ${code}` : '·'}
          </div>
        ))}
      </div>
      {mode === 'acc' && <Callout tone="info">Accumulation counts how many cells drain through each cell, not counting itself. Ridge-top cells have 0. The outlet at the bottom of the channel receives water from every cell whose path reaches it: compare its count with and without filling the sink.</Callout>}
      {!fill && sinkCells.length > 0 && <Callout tone="warn">The dashed red cell is a sink: lower than all eight neighbours. Water flowing into it stops, so everything upstream is cut off from the outlet. Real pits this small are usually errors in the DEM. Fill the sink and look again.</Callout>}
    </Lab>
  );
}

// ---------------------------------------------------------------- valley
let valleyCache = null;
function valleyHydro() {
  if (valleyCache) return valleyCache;
  const v = getValley();
  const rawDir = flowDirection(v.dem);
  const rawAcc = flowAccumulation(v.dem, rawDir);
  let sinks = 0;
  for (const d of rawDir) if (!d) sinks++;
  const filled = fillDepressions(v.dem);
  let raised = 0;
  for (let i = 0; i < N * N; i++) if (filled.data[i] - v.dem.data[i] > 0.01) raised++;
  const dir = flowDirection(filled);
  const acc = flowAccumulation(filled, dir);
  valleyCache = { raw: { dir: rawDir, acc: rawAcc }, filled: { dir, acc }, sinks, raised, rawSinkMask: Uint8Array.from(rawDir, (d) => (d ? 0 : 1)) };
  return valleyCache;
}

const THRESHOLDS = [25, 50, 100, 200, 500, 1000];

function Valley() {
  const v = getValley();
  const hydro = valleyHydro();
  const [useFilled, setUseFilled] = useState(true);
  const [tIdx, setTIdx] = useState(3);
  const [snap, setSnap] = useState(true);
  const [click, setClick] = useState([68, 56]);
  const [showRiver, setShowRiver] = useState(false);
  const { dir, acc } = useFilled ? hydro.filled : hydro.raw;
  const T = THRESHOLDS[tIdx];

  const pour = useMemo(() => {
    if (!snap) return click;
    let best = click;
    let bestA = -1;
    for (let dr = -3; dr <= 3; dr++)
      for (let dc = -3; dc <= 3; dc++) {
        const c = click[0] + dc;
        const r = click[1] + dr;
        if (c < 0 || r < 0 || c >= N || r >= N || dc * dc + dr * dr > 9) continue;
        if (acc[r * N + c] > bestA) (bestA = acc[r * N + c]), (best = [c, r]);
      }
    return best;
  }, [click, snap, acc]);
  const ws = useMemo(() => watershed(dir, N, N, pour[1] * N + pour[0]), [dir, pour]);
  const wsCells = ws.reduce((s, x) => s + x, 0);
  const streamCells = useMemo(() => acc.reduce((s, a) => s + (a >= T ? 1 : 0), 0), [acc, T]);

  // downstream path from the pour point to the edge
  const path = useMemo(() => {
    const pts = [];
    let i = pour[1] * N + pour[0];
    for (let k = 0; k < N * 3 && i >= 0; k++) {
      pts.push([(i % N) + 0.5, Math.floor(i / N) + 0.5]);
      i = downstreamIndex(dir, N, N, i);
    }
    return pts;
  }, [dir, pour]);

  const amax = Math.log10(N * N);
  const color = (i) => {
    const h = 150 + v.hill.data[i] * 90;
    let rgb = [h, h, h];
    if (ws[i]) rgb = [h * 0.75 + 40, h * 0.85 + 30, h * 0.5];
    if (acc[i] >= T) {
      const t = Math.min(1, Math.log10(acc[i] + 1) / amax);
      rgb = rampRgb(0.35 + 0.65 * t, 'blues');
    }
    if (!useFilled && hydro.rawSinkMask[i]) rgb = [220, 38, 38];
    return rgb;
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Flow model">
            <Toggle label="Fill sinks before tracing flow" checked={useFilled} onChange={setUseFilled} hint={`${hydro.sinks} sink cells in the raw DEM; filling raises ${hydro.raised}`} />
            <Slider label="Stream threshold" value={tIdx} min={0} max={THRESHOLDS.length - 1} onChange={(k) => setTIdx(Math.round(k))} format={(k) => `${THRESHOLDS[k].toLocaleString()} cells = ${fmt((THRESHOLDS[k] * CELL * CELL) / 1e6, 2)} km²`} />
            <div className="text-xs text-stone-500">A cell becomes part of the stream network once at least this much ground drains through it.</div>
            <Toggle label="Show the mapped river" checked={showRiver} onChange={setShowRiver} />
          </Panel>
          <Panel title="Pour point">
            <div className="text-xs text-stone-500">Click the map to place a pour point. Everything that drains to it is its watershed.</div>
            <Toggle label="Snap to the stream" checked={snap} onChange={setSnap} hint="move to the highest accumulation within 300 m" />
          </Panel>
          <StatGrid cols={1}>
            <Stat label="Watershed area" value={`${fmt((wsCells * CELL * CELL) / 1e6, 2)} km²`} hint={`${wsCells.toLocaleString()} cells drain to the pour point`} tone="accent" />
            <Stat label="Stream cells" value={streamCells.toLocaleString()} hint={`at a ${fmt((T * CELL * CELL) / 1e6, 2)} km² threshold`} />
          </StatGrid>
        </>
      }
    >
      <Figure caption="Blue cells carry more water than the threshold, shaded by flow accumulation on a log scale. The green area is the watershed of the pour point, and the dark line is the path water takes from there to the edge of the map.">
        <ValleyMap color={color} deps={[dir, acc, T, ws, useFilled]} onCell={(c, r) => setClick([c, r])}>
          <g pointerEvents="none">
            {showRiver && (
              <>
                <Line pts={v.river} stroke="#f59e0b" width={2} dash="4 2" />
                <Line pts={v.tributary} stroke="#f59e0b" width={2} dash="4 2" />
              </>
            )}
            <Line pts={path} stroke="#0f172a" width={1.6} />
            <Places labels />
            {snap && (click[0] !== pour[0] || click[1] !== pour[1]) && <line x1={click[0] + 0.5} y1={click[1] + 0.5} x2={pour[0] + 0.5} y2={pour[1] + 0.5} stroke="#111827" strokeDasharray="1 1" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
            <circle cx={pour[0] + 0.5} cy={pour[1] + 0.5} r={1.6} fill="#f59e0b" stroke="#111827" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          </g>
        </ValleyMap>
      </Figure>
      {!useFilled && <Callout tone="warn">Red cells are sinks in the raw DEM. Flow stops at each one, so the network breaks into fragments and watersheds come out far too small. Turn filling back on.</Callout>}
      {showRiver && <Callout tone="info">The orange river was mapped separately from the DEM. The derived channels follow the lowest cells, which on a broad valley floor can lie a few hundred metres from where the river is drawn. With 100 m cells that is only a few cells, but it matters if you snap gauges or join data to the network.</Callout>}
    </Lab>
  );
}

export default function FlowD8() {
  const [tab, setTab] = useState('toy');
  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { value: 'toy', label: 'D8 step by step' },
          { value: 'valley', label: 'The whole valley' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'toy' ? <Toy /> : <Valley />}
    </div>
  );
}
