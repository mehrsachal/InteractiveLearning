import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Stat, StatGrid, Button, Callout } from '../../course/kit/ui';
import DragSvg from '../../course/kit/DragSvg';
import { getValley, toEN, N, CELL } from '../../course/studyArea';
import { baseColor } from '../../course/valley/colors';
import { rasterUrl } from '../../course/valley/rasterUrl';
import { fromUTM } from '../../course/kit/utm';
import { lineLength, signedArea, segmentIntersection, pointInPolygon, fmt } from '../../course/kit/geom';

const START = [
  { id: 1, name: 'Well', type: 'Point', coords: [64, 30] },
  { id: 2, name: 'Shepherds\u2019 track', type: 'LineString', coords: [[72, 22], [78, 28], [80, 37], [88, 42], [95, 41]] },
  {
    id: 3,
    name: 'Field with a pond',
    type: 'Polygon',
    coords: [
      [[30, 44], [44, 42], [47, 54], [35, 58], [28, 52]],
      [[36, 48], [40, 48], [40, 52], [36, 52]],
    ],
  },
];

const COLORS = { Point: '#dc2626', LineString: '#2563eb', Polygon: '#0f766e' };

const r1 = (v) => Math.round(v);
const en = (p) => toEN(p).map(r1);
const ll = (p) => {
  const [e, n] = toEN(p);
  const g = fromUTM(e, n, 43, 'N');
  return [Number(g.lon.toFixed(6)), Number(g.lat.toFixed(6))];
};
const close = (ring) => [...ring, ring[0]];
// Orientation in a y-up system (eastings, northings).
const ccw = (ring) => signedArea(ring.map((p) => toEN(p))) > 0;

function wkt(f) {
  const pt = (p) => en(p).join(' ');
  if (f.type === 'Point') return `POINT (${pt(f.coords)})`;
  if (f.type === 'LineString') return `LINESTRING (${f.coords.map(pt).join(', ')})`;
  return `POLYGON (${f.coords.map((r) => `(${close(r).map(pt).join(', ')})`).join(', ')})`;
}

function geojson(f) {
  let coordinates;
  if (f.type === 'Point') coordinates = ll(f.coords);
  else if (f.type === 'LineString') coordinates = f.coords.map(ll);
  else
    coordinates = f.coords.map((r, i) => {
      // Right-hand rule: exterior anticlockwise, holes clockwise.
      const want = i === 0;
      const ring = ccw(r) === want ? r : [...r].reverse();
      return close(ring).map(ll);
    });
  return JSON.stringify({ type: 'Feature', properties: { name: f.name }, geometry: { type: f.type, coordinates } });
}

function selfCrossings(ring) {
  const n = ring.length;
  let count = 0;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (segmentIntersection(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n])) count++;
    }
  return count;
}

function checks(f) {
  const out = [];
  if (f.type === 'LineString') {
    if (f.coords.length < 2) out.push({ ok: false, text: 'A line needs at least 2 vertices.' });
    else out.push({ ok: true, text: `${f.coords.length} vertices, ${f.coords.length - 1} segments.` });
  }
  if (f.type === 'Polygon') {
    const [shell, ...holes] = f.coords;
    const x = selfCrossings(shell);
    out.push(x ? { ok: false, text: `Exterior ring crosses itself (${x} crossing${x > 1 ? 's' : ''}). Invalid.` } : { ok: true, text: 'Exterior ring does not cross itself.' });
    holes.forEach((h, i) => {
      const inside = h.every((p) => pointInPolygon(p, shell).inside);
      out.push(inside ? { ok: true, text: `Hole ${i + 1} lies inside the shell.` } : { ok: false, text: `Hole ${i + 1} pokes outside the shell. Invalid.` });
      if (selfCrossings(h)) out.push({ ok: false, text: `Hole ${i + 1} crosses itself. Invalid.` });
    });
    out.push({ ok: true, text: `As drawn, the exterior runs ${ccw(shell) ? 'anticlockwise' : 'clockwise'}. GeoJSON output is rewound to anticlockwise.` });
  }
  return out;
}

function measures(f) {
  if (f.type === 'Point') return [{ label: 'Easting, northing', value: en(f.coords).join(', ') }];
  if (f.type === 'LineString') return [{ label: 'Length', value: `${fmt(lineLength(f.coords) * CELL, 0)} m` }, { label: 'Vertices', value: f.coords.length }];
  const [shell, ...holes] = f.coords;
  const a = Math.abs(signedArea(shell)) - holes.reduce((s, h) => s + Math.abs(signedArea(h)), 0);
  return [
    { label: 'Area (shoelace)', value: `${fmt((a * CELL * CELL) / 10000, 2)} ha` },
    { label: 'Perimeter', value: `${fmt(lineLength(close(shell)) * CELL, 0)} m` },
    { label: 'Rings', value: `1 exterior, ${holes.length} hole${holes.length === 1 ? '' : 's'}` },
    { label: 'Vertices', value: f.coords.reduce((s, r) => s + r.length, 0) },
  ];
}

export default function GeometryPrimitives() {
  const v = getValley();
  const bg = useMemo(() => rasterUrl(N, N, (i) => baseColor(v, 'relief', i)), [v]);
  const [features, setFeatures] = useState(START);
  const [sel, setSel] = useState(3);
  const [mode, setMode] = useState('edit');
  const [draft, setDraft] = useState([]);
  const [fmtOut, setFmtOut] = useState('wkt');

  const f = features.find((x) => x.id === sel);

  const tap = ([x, y]) => {
    const p = [Math.round(x * 2) / 2, Math.round(y * 2) / 2];
    if (mode === 'point') {
      const id = Math.max(...features.map((q) => q.id), 0) + 1;
      setFeatures((fs) => [...fs, { id, name: `Point ${id}`, type: 'Point', coords: p }]);
      setSel(id);
      setMode('edit');
    } else if (mode === 'line' || mode === 'polygon' || mode === 'hole') setDraft((d) => [...d, p]);
  };

  const finish = () => {
    const id = Math.max(...features.map((q) => q.id), 0) + 1;
    if (mode === 'line' && draft.length >= 2) {
      setFeatures((fs) => [...fs, { id, name: `Line ${id}`, type: 'LineString', coords: draft }]);
      setSel(id);
    } else if (mode === 'polygon' && draft.length >= 3) {
      setFeatures((fs) => [...fs, { id, name: `Polygon ${id}`, type: 'Polygon', coords: [draft] }]);
      setSel(id);
    } else if (mode === 'hole' && draft.length >= 3 && f?.type === 'Polygon') {
      setFeatures((fs) => fs.map((q) => (q.id === sel ? { ...q, coords: [...q.coords, draft] } : q)));
    }
    setDraft([]);
    setMode('edit');
  };

  const onDrag = (id, [x, y]) => {
    const p = [Math.max(0, Math.min(N, Math.round(x * 2) / 2)), Math.max(0, Math.min(N, Math.round(y * 2) / 2))];
    const [fid, ri, vi] = id.split(':').map(Number);
    setSel(fid);
    setFeatures((fs) =>
      fs.map((q) => {
        if (q.id !== fid) return q;
        if (q.type === 'Point') return { ...q, coords: p };
        if (q.type === 'LineString') return { ...q, coords: q.coords.map((c, k) => (k === vi ? p : c)) };
        return { ...q, coords: q.coords.map((r, k) => (k === ri ? r.map((c, j) => (j === vi ? p : c)) : r)) };
      }),
    );
  };

  const needs = mode === 'line' ? 2 : 3;
  const drawing = mode === 'line' || mode === 'polygon' || mode === 'hole';

  return (
    <Lab
      aside={
        <>
          <Panel title="Tool">
            <Segmented
              options={[
                { value: 'edit', label: 'Select and drag' },
                { value: 'point', label: 'Add point' },
                { value: 'line', label: 'Add line' },
                { value: 'polygon', label: 'Add polygon' },
                { value: 'hole', label: 'Add hole', disabled: f?.type !== 'Polygon' },
              ]}
              value={mode}
              onChange={(m) => (setMode(m), setDraft([]))}
              wrap
            />
            {drawing && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-stone-600">
                  {draft.length} vertices. Click the map to add more.
                </span>
                <Button variant="primary" onClick={finish} disabled={draft.length < needs}>
                  Finish
                </Button>
                <Button onClick={() => (setDraft([]), setMode('edit'))}>Cancel</Button>
              </div>
            )}
          </Panel>
          <Panel title="Features">
            <div className="flex flex-wrap gap-1.5">
              {features.map((q) => (
                <Button key={q.id} onClick={() => (setSel(q.id), setMode('edit'))} variant={q.id === sel ? 'primary' : 'default'}>
                  {q.name}
                </Button>
              ))}
            </div>
            {f && (
              <Button onClick={() => (setFeatures((fs) => fs.filter((q) => q.id !== sel)), setSel(features[0]?.id))} disabled={features.length <= 1}>
                Delete {f.name}
              </Button>
            )}
            <Button onClick={() => (setFeatures(START), setSel(3), setMode('edit'), setDraft([]))}>Reset</Button>
          </Panel>
          {f && (
            <Panel title={`${f.name}: ${f.type}`}>
              <StatGrid>
                {measures(f).map((m) => (
                  <Stat key={m.label} label={m.label} value={m.value} />
                ))}
              </StatGrid>
              {checks(f).map((c, i) => (
                <div key={i} className={`text-sm ${c.ok ? 'text-emerald-800' : 'text-rose-700 font-medium'}`}>
                  {c.ok ? '✓' : '✗'} {c.text}
                </div>
              ))}
            </Panel>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <Figure caption={drawing ? 'Click to place vertices, then press Finish.' : 'Drag any vertex. Each map cell is 100 m.'}>
          <DragSvg viewBox={`0 0 ${N} ${N}`} className="w-full block select-none max-w-[640px] mx-auto" onDrag={onDrag} onTap={tap} style={{ cursor: mode === 'edit' ? 'default' : 'crosshair' }}>
            <image href={bg} x={0} y={0} width={N} height={N} preserveAspectRatio="none" style={{ imageRendering: 'pixelated' }} />
            {features.map((q) => {
              const c = COLORS[q.type];
              const on = q.id === sel;
              if (q.type === 'Point')
                return <circle key={q.id} cx={q.coords[0]} cy={q.coords[1]} r={on ? 1.8 : 1.4} fill={c} stroke="#fff" strokeWidth={0.5} data-handle={`${q.id}:0:0`} style={{ cursor: 'grab' }} />;
              const d =
                q.type === 'LineString'
                  ? `M${q.coords.map((p) => p.join(',')).join('L')}`
                  : q.coords.map((r) => `M${r.map((p) => p.join(',')).join('L')}Z`).join('');
              return (
                <g key={q.id} onClick={(e) => (e.stopPropagation(), setSel(q.id))}>
                  <path d={d} fill={q.type === 'Polygon' ? `${c}55` : 'none'} fillRule="evenodd" stroke={c} strokeWidth={on ? 0.9 : 0.6} strokeLinejoin="round" />
                  {on &&
                    (q.type === 'LineString' ? [q.coords] : q.coords).map((r, ri) =>
                      r.map((p, vi) => <rect key={`${ri}-${vi}`} x={p[0] - 0.9} y={p[1] - 0.9} width={1.8} height={1.8} fill="#fff" stroke={c} strokeWidth={0.4} data-handle={`${q.id}:${ri}:${vi}`} style={{ cursor: 'grab' }} />),
                    )}
                </g>
              );
            })}
            {draft.length > 0 && (
              <g pointerEvents="none">
                <path d={`M${draft.map((p) => p.join(',')).join('L')}${mode !== 'line' && draft.length > 2 ? 'Z' : ''}`} fill={mode === 'line' ? 'none' : 'rgba(250,204,21,0.25)'} stroke="#ca8a04" strokeWidth={0.7} strokeDasharray="1.5 1" />
                {draft.map((p, i) => (
                  <circle key={i} cx={p[0]} cy={p[1]} r={0.8} fill="#ca8a04" />
                ))}
              </g>
            )}
          </DragSvg>
        </Figure>
        {f && (
          <Figure caption={fmtOut === 'wkt' ? 'WKT in UTM zone 43N metres (EPSG:32643).' : 'GeoJSON in longitude and latitude, WGS 84, as the standard requires.'}>
            <div className="p-3 space-y-2">
              <Segmented options={[{ value: 'wkt', label: 'WKT' }, { value: 'geojson', label: 'GeoJSON' }]} value={fmtOut} onChange={setFmtOut} />
              <pre className="font-mono text-[12px] leading-relaxed bg-stone-900 text-stone-100 rounded-xl p-3 whitespace-pre-wrap break-all max-h-56 overflow-auto">{fmtOut === 'wkt' ? wkt(f) : geojson(f)}</pre>
            </div>
          </Figure>
        )}
        {f?.type === 'Polygon' && checks(f).some((c) => !c.ok) && <Callout tone="bad">This polygon is invalid. Its area figure can no longer be trusted, and overlay tools may reject it.</Callout>}
      </div>
    </Lab>
  );
}
