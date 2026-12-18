import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Callout, Formula } from '../../course/kit/ui';
import DragSvg from '../../course/kit/DragSvg';
import { ringPath, multiPolygonPath } from '../../course/kit/geom';
import { relate, matches, predicates } from '../../course/kit/de9im';

const W = 24;
const H = 16;
const COMMON = [[4, 3], [14, 3], [14, 9], [10, 9], [10, 13], [4, 13]];

const PRESETS = {
  polygon: [
    { id: 'apart', label: 'Apart', coords: [[17, 4], [22, 4], [22, 8], [17, 8]] },
    { id: 'corner', label: 'Meet at a corner', coords: [[14, 9], [18, 9], [18, 12], [14, 12]] },
    { id: 'edge', label: 'Share an edge', coords: [[14, 4], [19, 4], [19, 8], [14, 8]] },
    { id: 'overlap', label: 'Overlap', coords: [[11, 6], [17, 6], [17, 11], [11, 11]] },
    { id: 'inside', label: 'Inside', coords: [[5, 4], [9, 4], [9, 8], [5, 8]] },
    { id: 'insideEdge', label: 'Inside, on the edge', coords: [[4, 10], [8, 10], [8, 13], [4, 13]] },
    { id: 'around', label: 'Around it', coords: [[2, 1], [17, 1], [17, 15], [2, 15]] },
    { id: 'same', label: 'Identical', coords: COMMON.map((p) => [...p]) },
  ],
  line: [
    { id: 'cross', label: 'Right across', coords: [[2, 6], [18, 6]] },
    { id: 'half', label: 'Half in, half out', coords: [[7, 7], [19, 12]] },
    { id: 'inside', label: 'Inside', coords: [[5, 5], [12, 7]] },
    { id: 'along', label: 'Along the boundary', coords: [[4, 13], [10, 13]] },
    { id: 'end', label: 'Ends on the boundary', coords: [[18, 1], [14, 5]] },
    { id: 'apart', label: 'Apart', coords: [[16, 11], [22, 14]] },
  ],
  point: [
    { id: 'in', label: 'Inside', coords: [7, 6] },
    { id: 'edge', label: 'On the edge', coords: [14, 6] },
    { id: 'corner', label: 'On a corner', coords: [10, 9] },
    { id: 'out', label: 'Outside', coords: [19, 6] },
  ],
};

const NAMES = { polygon: 'grazing lease', line: 'pipeline', point: 'well' };
const ROWS = ['Interior', 'Boundary', 'Exterior'];
const PIECE = { I: '#15803d', B: '#ea580c', E: '#78716c' };

const snap = ([x, y]) => [Math.max(0, Math.min(W, Math.round(x))), Math.max(0, Math.min(H, Math.round(y)))];

function DimCell({ v, state }) {
  const ring = state === 'ok' ? 'ring-2 ring-emerald-500 bg-emerald-50' : state === 'bad' ? 'ring-2 ring-red-500 bg-red-50' : 'bg-white';
  return (
    <td className="p-1">
      <div className={`rounded-lg border border-stone-200 h-11 flex items-center justify-center font-mono text-lg ${ring} ${v === 'F' ? 'text-stone-400' : 'text-stone-900 font-semibold'}`}>{v}</div>
    </td>
  );
}

function patternState(pattern, v) {
  if (!pattern || pattern === '*') return null;
  if (pattern === 'T') return v !== 'F' ? 'ok' : 'bad';
  if (pattern === 'F') return v === 'F' ? 'ok' : 'bad';
  return v === pattern ? 'ok' : 'bad';
}

export default function SpatialPredicates() {
  const [type, setType] = useState('polygon');
  const [shapes, setShapes] = useState({
    polygon: PRESETS.polygon[3].coords,
    line: PRESETS.line[0].coords,
    point: PRESETS.point[0].coords,
  });
  const [focus, setFocus] = useState('Touches');

  const coords = shapes[type];
  const B = useMemo(() => ({ type, coords }), [type, coords]);
  const rel = useMemo(() => relate(COMMON, B), [B]);
  const preds = useMemo(
    () =>
      predicates(type).map((p) => {
        if (!p.patterns) return { ...p, value: null, used: null };
        const hit = p.patterns.find((x) => matches(rel.matrix, x));
        return { ...p, value: !!hit, used: hit || p.patterns[0] };
      }),
    [type, rel],
  );
  const focusPred = preds.find((p) => p.name === focus);
  const pattern = focusPred?.used;

  const move = type === 'point' ? coords : snap([coords.reduce((s, p) => s + p[0], 0) / coords.length, coords.reduce((s, p) => s + p[1], 0) / coords.length]);

  const onDrag = (id, p) => {
    const q = snap(p);
    setShapes((s) => {
      const cur = s[type];
      if (type === 'point') return { ...s, point: q };
      if (id === 'move') {
        const dx = q[0] - move[0];
        const dy = q[1] - move[1];
        if (!dx && !dy) return s;
        const moved = cur.map(([x, y]) => [x + dx, y + dy]);
        if (moved.some(([x, y]) => x < 0 || y < 0 || x > W || y > H)) return s;
        return { ...s, [type]: moved };
      }
      const k = Number(id);
      const next = cur.map((v, i) => (i === k ? q : v));
      return { ...s, [type]: next };
    });
  };

  const fnName = (n) => `ST_${n}`;
  const bName = NAMES[type];

  return (
    <Lab
      asideWidth="lg:w-96"
      aside={
        <>
          <Panel title="Second geometry (B)">
            <Segmented
              options={[
                { value: 'polygon', label: 'Polygon' },
                { value: 'line', label: 'Line' },
                { value: 'point', label: 'Point' },
              ]}
              value={type}
              onChange={setType}
            />
            <div className="text-xs text-stone-600">Classic cases</div>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS[type].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setShapes((s) => ({ ...s, [type]: type === 'point' ? [...p.coords] : p.coords.map((c) => [...c]) }))}
                  className="text-xs px-2 py-1 rounded-md border border-stone-300 bg-white hover:bg-stone-50"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="text-xs text-stone-500">Or drag the corners. The square handle moves the whole shape. Everything snaps to the grid so shapes can touch exactly.</div>
          </Panel>
          <Panel title={`Predicates: common (A) against the ${bName}`}>
            <div className="text-xs text-stone-500 -mt-1">Click one to see which cells of the matrix decide it.</div>
            <div className="grid grid-cols-1 gap-1">
              {preds.map((p) => (
                <button
                  key={p.name}
                  onClick={() => setFocus(p.name)}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm border ${focus === p.name ? 'border-stone-800 bg-stone-50' : 'border-stone-200 bg-white hover:bg-stone-50'}`}
                >
                  <span className="font-mono text-[13px]">{fnName(p.name)}(A, B)</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${p.value == null ? 'bg-stone-100 text-stone-400' : p.value ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-500'}`}>
                    {p.value == null ? 'not defined' : p.value ? 'true' : 'false'}
                  </span>
                </button>
              ))}
            </div>
          </Panel>
        </>
      }
    >
      <Figure caption={`A is a grazing common. B is a ${bName}. Green parts of B lie inside A, orange parts on its boundary, grey parts outside.`}>
        <DragSvg viewBox={`-0.6 -0.6 ${W + 1.2} ${H + 1.2}`} className="w-full block select-none bg-stone-50 rounded-xl" onDrag={onDrag}>
          {Array.from({ length: (W + 1) * (H + 1) }, (_, i) => (
            <circle key={i} cx={i % (W + 1)} cy={Math.floor(i / (W + 1))} r={0.06} fill="#d6d3d1" />
          ))}
          <path d={ringPath(COMMON)} fill="#bfdbfe" fillOpacity={0.7} stroke="#1d4ed8" strokeWidth={0.12} />
          <text x={4.4} y={3.9} fontSize={0.6} fill="#1e3a8a" fontWeight={600}>
            A: grazing common
          </text>
          {type === 'polygon' && (
            <>
              <path d={ringPath(coords)} fill="#fdba74" fillOpacity={0.35} stroke="none" />
              {rel.inter && rel.inter.length > 0 && <path d={multiPolygonPath(rel.inter)} fill="#7c3aed" fillOpacity={0.35} fillRule="evenodd" />}
            </>
          )}
          {rel.pieces &&
            rel.pieces.map((p, i) => (
              <line key={i} x1={p.p0[0]} y1={p.p0[1]} x2={p.p1[0]} y2={p.p1[1]} stroke={PIECE[p.cls]} strokeWidth={p.cls === 'B' ? 0.32 : 0.2} strokeLinecap="round" />
            ))}
          {type === 'point' && <circle cx={coords[0]} cy={coords[1]} r={0.38} fill={PIECE[rel.point]} stroke="#fff" strokeWidth={0.1} data-handle="pt" style={{ cursor: 'grab' }} />}
          {type !== 'point' && (
            <>
              {coords.map((p, i) => (
                <circle key={i} cx={p[0]} cy={p[1]} r={0.3} fill="#fff" stroke="#9a3412" strokeWidth={0.1} data-handle={String(i)} style={{ cursor: 'grab' }} />
              ))}
              <rect x={move[0] - 0.32} y={move[1] - 0.32} width={0.64} height={0.64} fill="#1c1917" rx={0.08} data-handle="move" style={{ cursor: 'move' }} />
            </>
          )}
        </DragSvg>
      </Figure>
      <div className="grid md:grid-cols-2 gap-4 items-start">
        <div>
          <div className="text-sm font-semibold text-stone-700 mb-1">DE-9IM matrix of A against B</div>
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th />
                {ROWS.map((c) => (
                  <th key={c} className="font-semibold text-stone-600 pb-1">
                    B {c.toLowerCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r, ri) => (
                <tr key={r}>
                  <th className="text-right pr-2 font-semibold text-stone-600 whitespace-nowrap">A {r.toLowerCase()}</th>
                  {[0, 1, 2].map((ci) => (
                    <DimCell key={ci} v={rel.matrix[ri * 3 + ci]} state={pattern ? patternState(pattern[ri * 3 + ci], rel.matrix[ri * 3 + ci]) : null} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-xs text-stone-500 mt-1">2 = the parts meet in an area, 1 = along a line, 0 = at points, F = they do not meet.</div>
        </div>
        <div className="space-y-2">
          <Formula>{`ST_Relate(A, B) = '${rel.matrix}'\n${focusPred?.patterns ? `${fnName(focus)}: '${pattern}'` : `${fnName(focus)}: not defined for\na polygon and a ${type}`}`}</Formula>
          {focusPred?.patterns ? (
            <div className="text-sm text-stone-700">
              {fnName(focus)} is true when the matrix fits{focusPred.patterns.length > 1 ? ' any of these patterns' : ' this pattern'}: {focusPred.patterns.map((x) => <code key={x} className="mx-0.5 text-xs bg-stone-100 rounded px-1">{x}</code>)}. T means any of 0, 1 or 2; * means it does not matter. Ringed cells are the ones that decide it: green where the matrix fits, red where it does not.
            </div>
          ) : (
            <div className="text-sm text-stone-700">
              {focus === 'Overlaps' ? 'Overlaps only compares geometries of the same dimension, such as two polygons.' : 'Crosses compares a line with an area or another line. Two polygons, or a polygon and a point, cannot cross.'}
            </div>
          )}
        </div>
      </div>
      {type === 'line' && rel.matrix[0] === 'F' && rel.matrix[3] === '1' && (
        <Callout tone="tip">The pipeline runs exactly along the common’s edge. It touches the common, and the common covers it, but the common does not contain it: Contains needs some of B to reach A’s interior.</Callout>
      )}
      {type === 'polygon' && rel.matrix[0] === 'F' && rel.matrix[4] !== 'F' && (
        <Callout tone="tip">The lease and the common meet only along their boundaries, so the interiors stay apart. This is the case that a "share a boundary with" query looks for, and it only works if the two layers really do share their coordinates, as in the topology lesson.</Callout>
      )}
    </Lab>
  );
}
