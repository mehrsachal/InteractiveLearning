import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Select, Slider, Stat, StatGrid, Button, Callout, CategoryLegend, Formula, MiniTable } from '../../course/kit/ui';
import ValleyMap, { Line } from '../../course/valley/ValleyMap';
import { getValley, LANDCOVER, N, CELL } from '../../course/studyArea';
import { getValleyLayers } from '../../course/valleyLayers';
import { distToPolyline, fmt } from '../../course/kit/geom';

const ATTRS = [
  { value: 'none', label: 'No attribute condition', sql: null, test: () => true },
  { value: 'broken', label: "status = 'Broken'", sql: "status = 'Broken'", test: (w) => w.status === 'Broken' },
  { value: 'working', label: "status = 'Working'", sql: "status = 'Working'", test: (w) => w.status === 'Working' },
  { value: 'pump', label: "type = 'Hand pump'", sql: "type = 'Hand pump'", test: (w) => w.type === 'Hand pump' },
  { value: 'tube', label: "type = 'Tube well'", sql: "type = 'Tube well'", test: (w) => w.type === 'Tube well' },
  { value: 'spring', label: "type = 'Spring'", sql: "type = 'Spring'", test: (w) => w.type === 'Spring' },
  { value: 'nitrate', label: 'nitrate_mg_l > 50', sql: 'nitrate_mg_l > 50', test: (w) => w.nitrate > 50 },
  { value: 'shallow', label: "depth_m < 25 AND type <> 'Spring'", sql: "depth_m < 25 AND type <> 'Spring'", test: (w) => w.type !== 'Spring' && w.depth < 25 },
  { value: 'old', label: 'built < 2000', sql: 'built < 2000', test: (w) => w.built != null && w.built < 2000 },
];

const TARGETS = [
  { value: 'road', label: 'the main road', table: 'roads' },
  { value: 'river', label: 'the river', table: 'rivers' },
  { value: 'v1', label: 'Sarwan town', table: 'villages' },
  { value: 'v5', label: 'Kund', table: 'villages' },
  { value: 'v6', label: 'Gali Bala', table: 'villages' },
  { value: 'f1', label: 'the District hospital', table: 'facilities' },
];

const METHODS = [
  { value: 'new', label: 'New selection' },
  { value: 'add', label: 'Add to' },
  { value: 'remove', label: 'Remove from' },
  { value: 'subset', label: 'Select from current' },
];

const TYPE_SHAPE = { 'Hand pump': 'circle', 'Tube well': 'square', Spring: 'triangle' };

function targetGeom(v, t) {
  if (t === 'road') return { lines: [v.roadMain, v.roadSpur] };
  if (t === 'river') return { lines: [v.river, v.tributary] };
  if (t[0] === 'v') {
    const p = v.villages.find((x) => x.id === Number(t.slice(1)));
    return { point: [p.c, p.r], name: p.name };
  }
  const f = v.facilities.find((x) => x.id === Number(t.slice(1)));
  return { point: [f.c, f.r], name: f.name };
}

function distanceTo(geom, p) {
  if (geom.point) return Math.hypot(p[0] - geom.point[0], p[1] - geom.point[1]) * CELL;
  return Math.min(...geom.lines.map((l) => distToPolyline(p, l).d)) * CELL;
}

function Marker({ w, selected, inQuery, onPick, picked }) {
  const fill = w.status === 'Broken' ? '#dc2626' : '#2563eb';
  const s = 0.95;
  const shape = TYPE_SHAPE[w.type];
  const common = {
    fill,
    stroke: '#fff',
    strokeWidth: 1.1,
    vectorEffect: 'non-scaling-stroke',
    onClick: (e) => (e.stopPropagation(), onPick(w.id)),
    style: { cursor: 'pointer' },
  };
  return (
    <g>
      {selected && <circle cx={w.c} cy={w.r} r={2.1} fill="#facc15" opacity={0.9} pointerEvents="none" />}
      {inQuery && !selected && <circle cx={w.c} cy={w.r} r={2.1} fill="none" stroke="#a16207" strokeWidth={1.4} strokeDasharray="3 2" vectorEffect="non-scaling-stroke" pointerEvents="none" />}
      {picked && <circle cx={w.c} cy={w.r} r={2.8} fill="none" stroke="#111827" strokeWidth={2} vectorEffect="non-scaling-stroke" pointerEvents="none" />}
      {shape === 'circle' && <circle cx={w.c} cy={w.r} r={s} {...common} />}
      {shape === 'square' && <rect x={w.c - s} y={w.r - s} width={2 * s} height={2 * s} {...common} />}
      {shape === 'triangle' && <path d={`M${w.c},${w.r - 1.3}L${w.c + 1.15},${w.r + 0.75}L${w.c - 1.15},${w.r + 0.75}Z`} {...common} />}
    </g>
  );
}

export default function SpatialQueries() {
  const v = getValley();
  const { waterPoints } = getValleyLayers();
  const [attr, setAttr] = useState('broken');
  const [locMode, setLocMode] = useState('distance');
  const [target, setTarget] = useState('road');
  const [dist, setDist] = useState(1000);
  const [land, setLand] = useState('2');
  const [combine, setCombine] = useState('AND');
  const [method, setMethod] = useState('new');
  const [selection, setSelection] = useState(() => new Set());
  const [picked, setPicked] = useState(null);
  const [lastStep, setLastStep] = useState(null);

  const geom = useMemo(() => targetGeom(v, target), [v, target]);
  const attrDef = ATTRS.find((a) => a.value === attr);

  const rows = useMemo(
    () =>
      waterPoints.map((w) => {
        const d = distanceTo(geom, [w.c, w.r]);
        const lc = v.landcover.data[Math.floor(w.r) * N + Math.floor(w.c)];
        return { ...w, key: w.id, d, lc };
      }),
    [waterPoints, geom, v],
  );

  const query = useMemo(() => {
    const out = new Set();
    for (const w of rows) {
      const a = attrDef.test(w);
      const hasA = attr !== 'none';
      const hasL = locMode !== 'none';
      const l = locMode === 'distance' ? w.d <= dist : locMode === 'land' ? w.lc === Number(land) : true;
      let keep;
      if (hasA && hasL) keep = combine === 'AND' ? a && l : a || l;
      else if (hasA) keep = a;
      else if (hasL) keep = l;
      else keep = true;
      if (keep) out.add(w.id);
    }
    return out;
  }, [rows, attrDef, attr, locMode, dist, land, combine]);

  const apply = () => {
    const before = selection.size;
    let next;
    if (method === 'new') next = new Set(query);
    else if (method === 'add') next = new Set([...selection, ...query]);
    else if (method === 'remove') next = new Set([...selection].filter((id) => !query.has(id)));
    else next = new Set([...selection].filter((id) => query.has(id)));
    setSelection(next);
    setLastStep({ method, before, after: next.size, q: query.size });
  };

  const tgt = TARGETS.find((t) => t.value === target);
  const sql = useMemo(() => {
    const parts = [];
    if (attrDef.sql) parts.push(attrDef.sql.includes(' AND ') && combine === 'OR' ? `(${attrDef.sql})` : attrDef.sql);
    if (locMode === 'distance') {
      const where = tgt.table === 'roads' ? "name = 'Main road'" : tgt.table === 'rivers' ? 'true' : `name = '${geom.name}'`;
      parts.push(`ST_DWithin(w.geom, (SELECT ST_Union(geom) FROM ${tgt.table} WHERE ${where}), ${dist})`);
    } else if (locMode === 'land') {
      parts.push(`ST_Value(lc.rast, w.geom) = ${land}  -- ${LANDCOVER[Number(land)].name}`);
    }
    const from = locMode === 'land' ? 'water_points w\nJOIN landcover lc ON ST_Intersects(lc.rast, w.geom)' : 'water_points w';
    return `SELECT w.id, w.type, w.status\nFROM ${from}${parts.length ? `\nWHERE ${parts.join(`\n  ${combine} `)}` : ''};`;
  }, [attrDef, locMode, tgt, geom, dist, land, combine]);

  const selRows = rows.filter((w) => selection.has(w.id));
  const tableRows = selection.size ? selRows : rows.filter((w) => query.has(w.id));
  const broken = selRows.filter((w) => w.status === 'Broken').length;
  const pickedRow = rows.find((w) => w.id === picked);

  return (
    <Lab
      asideWidth="lg:w-96"
      aside={
        <>
          <Panel title="1. Attribute condition">
            <Select value={attr} onChange={setAttr} options={ATTRS.map((a) => ({ value: a.value, label: a.label }))} />
          </Panel>
          <Panel title="2. Location condition">
            <Segmented
              options={[
                { value: 'none', label: 'None' },
                { value: 'distance', label: 'Within a distance' },
                { value: 'land', label: 'On land cover' },
              ]}
              value={locMode}
              onChange={setLocMode}
              wrap
            />
            {locMode === 'distance' && (
              <>
                <Select value={target} onChange={setTarget} options={TARGETS.map((t) => ({ value: t.value, label: `of ${t.label}` }))} />
                <Slider label="Distance" value={dist} min={100} max={3000} step={100} onChange={setDist} unit=" m" />
              </>
            )}
            {locMode === 'land' && (
              <Select value={land} onChange={setLand} options={LANDCOVER.map((c) => ({ value: String(c.code), label: c.name }))} />
            )}
            {attr !== 'none' && locMode !== 'none' && (
              <>
                <div className="text-xs text-stone-600">Join the two conditions with</div>
                <Segmented options={[{ value: 'AND', label: 'AND' }, { value: 'OR', label: 'OR' }]} value={combine} onChange={setCombine} />
              </>
            )}
            <div className="text-sm text-stone-700">
              This query finds <b>{query.size}</b> of {rows.length} water points (dashed rings).
            </div>
          </Panel>
          <Panel title="3. Apply it to the selection">
            <Segmented options={METHODS} value={method} onChange={setMethod} wrap />
            <div className="flex gap-2">
              <Button variant="primary" onClick={apply}>
                Apply
              </Button>
              <Button onClick={() => (setSelection(new Set(rows.filter((w) => !selection.has(w.id)).map((w) => w.id))), setLastStep({ method: 'switch', before: selection.size, after: rows.length - selection.size }))}>Switch</Button>
              <Button onClick={() => (setSelection(new Set()), setLastStep(null))}>Clear</Button>
            </div>
            {lastStep && (
              <div className="text-xs text-stone-600">
                {lastStep.method === 'switch'
                  ? `Switched: ${lastStep.before} selected became ${lastStep.after}.`
                  : `${METHODS.find((m) => m.value === lastStep.method).label}: ${lastStep.before} selected before, ${lastStep.q} in the query, ${lastStep.after} selected now.`}
              </div>
            )}
            <StatGrid>
              <Stat label="Selected" value={`${selection.size} of ${rows.length}`} tone={selection.size ? 'accent' : 'neutral'} />
              <Stat label="Of those, broken" value={selection.size ? broken : '–'} tone={broken ? 'bad' : 'neutral'} />
            </StatGrid>
          </Panel>
        </>
      }
    >
      <Figure caption="Water points in the Sarwan Valley. Yellow halos are the current selection; dashed rings show what the query you are building would find. Click a point to see its record.">
        <ValleyMap base={locMode === 'land' ? 'landcover' : 'relief'} rivers roads places labels onCell={() => setPicked(null)}>
          {locMode === 'distance' && geom.lines &&
            geom.lines.map((l, k) => (
              <path key={k} d={l.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join('')} fill="none" stroke="#f59e0b" strokeOpacity={0.28} strokeWidth={(2 * dist) / CELL} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
            ))}
          {locMode === 'distance' && geom.point && <circle cx={geom.point[0]} cy={geom.point[1]} r={dist / CELL} fill="#f59e0b" fillOpacity={0.22} stroke="#b45309" strokeWidth={1.2} vectorEffect="non-scaling-stroke" pointerEvents="none" />}
          {locMode === 'distance' && geom.lines && geom.lines.map((l, k) => <Line key={`l${k}`} pts={l} stroke="#b45309" width={1.4} dash="4 3" />)}
          {rows.map((w) => (
            <Marker key={w.id} w={w} selected={selection.has(w.id)} inQuery={query.has(w.id)} picked={picked === w.id} onPick={setPicked} />
          ))}
        </ValleyMap>
      </Figure>
      <CategoryLegend
        columns={3}
        items={[
          { color: '#2563eb', label: 'Working' },
          { color: '#dc2626', label: 'Broken' },
          { color: '#facc15', label: 'Selected' },
          { color: '#78716c', label: '● hand pump  ■ tube well  ▲ spring' },
        ]}
      />
      {pickedRow && (
        <Callout tone="info" title={`${pickedRow.id}: ${pickedRow.type}, ${pickedRow.status.toLowerCase()}`}>
          {pickedRow.type === 'Spring' ? 'A spring' : `${pickedRow.depth} m deep, built in ${pickedRow.built}`}, nitrate {pickedRow.nitrate} mg/L, on {LANDCOVER[pickedRow.lc].name.toLowerCase()} near {pickedRow.village}. It is {fmt(pickedRow.d, 0)} m from {locMode === 'distance' ? tgt.label : 'the selecting feature'}. {query.has(pickedRow.id) ? 'It matches the query.' : 'It does not match the query.'}
        </Callout>
      )}
      <Formula>{sql}</Formula>
      <div className="text-xs text-stone-500">{selection.size ? `The ${selection.size} selected water points` : `Nothing is selected yet, so the table shows the ${query.size} points the query would find`}:</div>
      <MiniTable
        maxHeight={260}
        rows={tableRows}
        highlight={(w) => w.id === picked}
        onRowClick={(w) => setPicked(w.id)}
        columns={[
          { key: 'id', label: 'id', mono: true },
          { key: 'type', label: 'type' },
          { key: 'status', label: 'status', render: (w) => <span className={w.status === 'Broken' ? 'text-red-700 font-semibold' : ''}>{w.status}</span> },
          { key: 'depth', label: 'depth_m', align: 'right', render: (w) => (w.type === 'Spring' ? '–' : w.depth) },
          { key: 'nitrate', label: 'nitrate_mg_l', align: 'right', render: (w) => <span className={w.nitrate > 50 ? 'text-red-700 font-semibold' : ''}>{w.nitrate}</span> },
          { key: 'lc', label: 'land cover', render: (w) => LANDCOVER[w.lc].name },
          { key: 'd', label: locMode === 'distance' ? `m to ${tgt.label.replace('the ', '')}` : 'distance (m)', align: 'right', render: (w) => fmt(w.d, 0) },
        ]}
      />
    </Lab>
  );
}
