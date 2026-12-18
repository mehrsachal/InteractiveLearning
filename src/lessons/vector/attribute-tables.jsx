import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Select, Toggle, Button, Stat, StatGrid, MiniTable, Callout, CategoryLegend } from '../../course/kit/ui';
import { PARCELS } from '../../course/studyArea';
import { signedArea, centroid, fmt } from '../../course/kit/geom';

const USE_COLORS = {
  Residential: '#f4a261',
  School: '#4ea8de',
  Commercial: '#e76f51',
  Agricultural: '#a7c957',
  Mosque: '#9d8df1',
  Health: '#ef476f',
  Park: '#2a9d8f',
};

const YEARS = [1998, 2004, 1987, 2011, 1975, 1962, 1991, 2008, 1983, 2016, 1979, 1995];

// The parcel layer's own table. Area is calculated from the geometry (units are metres).
const BASE = PARCELS.map((p, i) => ({
  parcel_id: p.id,
  owner: p.owner,
  use: p.use,
  registered: YEARS[i],
  area_m2: Math.round(Math.abs(signedArea(p.ring))),
  ring: p.ring,
}));

// A tax roll from another office. Two keys are typed differently on purpose.
const TAX = [
  ['P-101', 18500],
  ['P-102', 21000],
  ['P-103', 0],
  ['P-104', 96000],
  ['P-105', 7200],
  ['P-106', 0],
  ['P107', 9100],
  ['P-108', 0],
  ['P-109', 6900],
  ['p-110 ', 19800],
  ['P-111', 0],
  ['P-112', 8300],
];

const FIELDS = [
  { key: 'parcel_id', label: 'parcel_id', type: 'text' },
  { key: 'owner', label: 'owner', type: 'text' },
  { key: 'use', label: 'use', type: 'text' },
  { key: 'registered', label: 'registered', type: 'integer' },
  { key: 'area_m2', label: 'area_m2', type: 'real' },
];
const OPS = {
  text: ['=', '≠'],
  integer: ['=', '>', '<'],
  real: ['>', '<'],
};
const DEFAULT_VALUE = { owner: 'Private', use: 'Agricultural', registered: 1990, area_m2: 20000, parcel_id: 'P-101' };

function test(row, c) {
  const v = row[c.field];
  const t = FIELDS.find((f) => f.key === c.field).type;
  const w = t === 'text' ? c.value : Number(c.value);
  if (c.op === '=') return v === w;
  if (c.op === '≠') return v !== w;
  if (v == null) return false;
  if (c.op === '>') return v > w;
  return v < w;
}

const quote = (c) => (FIELDS.find((f) => f.key === c.field).type === 'text' ? `'${c.value}'` : c.value);

export default function AttributeTables() {
  const [conds, setConds] = useState([{ field: 'use', op: '=', value: 'Agricultural' }]);
  const [combine, setCombine] = useState('AND');
  const [sort, setSort] = useState({ key: 'parcel_id', dir: 1 });
  const [picked, setPicked] = useState(null);
  const [join, setJoin] = useState(false);
  const [clean, setClean] = useState(false);
  const [group, setGroup] = useState('use');

  const rows = useMemo(() => {
    const roll = new Map(TAX.map(([k, v]) => [clean ? k.trim().toUpperCase().replace(/^P(\d)/, 'P-$1') : k, v]));
    return BASE.map((r) => (join ? { ...r, tax_pkr: roll.has(r.parcel_id) ? roll.get(r.parcel_id) : null } : r));
  }, [join, clean]);

  const selected = useMemo(() => {
    if (!conds.length) return new Set();
    return new Set(rows.filter((r) => (combine === 'AND' ? conds.every((c) => test(r, c)) : conds.some((c) => test(r, c)))).map((r) => r.parcel_id));
  }, [rows, conds, combine]);

  const sorted = [...rows].sort((a, b) => {
    const x = a[sort.key];
    const y = b[sort.key];
    if (x == null) return 1;
    if (y == null) return -1;
    return (x > y ? 1 : x < y ? -1 : 0) * sort.dir;
  });

  const nulls = join ? rows.filter((r) => r.tax_pkr == null).length : 0;
  const expr = conds.map((c) => `${c.field} ${c.op === '≠' ? '<>' : c.op} ${quote(c)}`).join(` ${combine} `);

  const groups = useMemo(() => {
    const m = new Map();
    for (const r of rows) {
      const g = m.get(r[group]) || { n: 0, area: 0 };
      g.n++;
      g.area += r.area_m2;
      m.set(r[group], g);
    }
    const total = rows.reduce((s, r) => s + r.area_m2, 0);
    return [...m].map(([k, g]) => ({ k, n: g.n, area: g.area, share: g.area / total })).sort((a, b) => b.area - a.area);
  }, [rows, group]);

  const setCond = (i, patch) =>
    setConds((cs) =>
      cs.map((c, k) => {
        if (k !== i) return c;
        const n = { ...c, ...patch };
        if (patch.field) {
          const t = FIELDS.find((f) => f.key === patch.field).type;
          n.op = OPS[t][0];
          n.value = String(DEFAULT_VALUE[patch.field]);
        }
        return n;
      }),
    );

  const columns = [...FIELDS, ...(join ? [{ key: 'tax_pkr', label: 'tax_pkr', type: 'integer' }] : [])].map((f) => ({
    key: f.key,
    label: (
      <button className="hover:underline" onClick={() => setSort((s) => ({ key: f.key, dir: s.key === f.key ? -s.dir : 1 }))}>
        {f.label}
        {sort.key === f.key ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}
        <span className="block text-[10px] font-normal text-stone-400">{f.type}</span>
      </button>
    ),
    align: f.type === 'text' ? 'left' : 'right',
  }));

  return (
    <Lab
      asideWidth="lg:w-96"
      aside={
        <>
          <Panel title="Select by attribute">
            {conds.map((c, i) => {
              const t = FIELDS.find((f) => f.key === c.field).type;
              const values = t === 'text' ? [...new Set(BASE.map((r) => r[c.field]))] : null;
              return (
                <div key={i} className="grid grid-cols-[1fr_auto_1fr_auto] gap-1.5 items-center">
                  <Select value={c.field} onChange={(v) => setCond(i, { field: v })} options={FIELDS.map((f) => ({ value: f.key, label: f.label }))} />
                  <Select value={c.op} onChange={(v) => setCond(i, { op: v })} options={OPS[t].map((o) => ({ value: o, label: o }))} />
                  {values ? (
                    <Select value={c.value} onChange={(v) => setCond(i, { value: v })} options={values.map((v) => ({ value: v, label: v }))} />
                  ) : (
                    <input type="number" value={c.value} onChange={(e) => setCond(i, { value: e.target.value })} className="w-full text-sm border border-stone-300 rounded-lg px-2 py-1.5" />
                  )}
                  <button className="text-stone-400 hover:text-rose-600 px-1" onClick={() => setConds((cs) => cs.filter((_, k) => k !== i))} aria-label="Remove condition">
                    ×
                  </button>
                </div>
              );
            })}
            <div className="flex gap-2 items-center flex-wrap">
              <Button onClick={() => setConds((cs) => [...cs, { field: 'area_m2', op: '>', value: '20000' }])} disabled={conds.length >= 3}>
                Add condition
              </Button>
              {conds.length > 1 && <Segmented options={[{ value: 'AND', label: 'AND' }, { value: 'OR', label: 'OR' }]} value={combine} onChange={setCombine} />}
            </div>
            <pre className="font-mono text-[12px] bg-stone-900 text-stone-100 rounded-lg p-2 whitespace-pre-wrap">{conds.length ? `SELECT * FROM parcels\nWHERE ${expr}` : 'SELECT * FROM parcels'}</pre>
            <div className="text-sm text-stone-700">
              <b>{selected.size}</b> of {rows.length} parcels selected
            </div>
          </Panel>
          <Panel title="Join the tax roll">
            <Toggle label="Join tax_roll on parcel_id" checked={join} onChange={setJoin} />
            {join && (
              <>
                <Toggle label="Tidy the keys first (trim, upper case, add hyphen)" checked={clean} onChange={setClean} />
                {nulls > 0 ? (
                  <Callout tone="warn">
                    {nulls} parcels did not join. The tax roll writes their keys as {TAX.filter(([k]) => !BASE.some((b) => b.parcel_id === k)).map(([k]) => `"${k}"`).join(' and ')}.
                  </Callout>
                ) : (
                  <Callout tone="tip">All 12 parcels joined.</Callout>
                )}
              </>
            )}
          </Panel>
          <Panel title="Summarise">
            <Segmented options={[{ value: 'use', label: 'By use' }, { value: 'owner', label: 'By owner' }]} value={group} onChange={setGroup} />
            <MiniTable
              columns={[
                { key: 'k', label: group },
                { key: 'n', label: 'count', align: 'right' },
                { key: 'a', label: 'area (ha)', align: 'right' },
                { key: 's', label: 'share', align: 'right' },
              ]}
              rows={groups.map((g) => ({ k: g.k, n: g.n, a: fmt(g.area / 10000, 2), s: `${fmt(g.share * 100, 0)} %` }))}
            />
          </Panel>
        </>
      }
    >
      <div className="space-y-4">
        <Figure caption="Sarwan town parcels, 600 m × 400 m. Selected parcels are outlined in red. Click a parcel to find its row.">
          <svg viewBox="-10 -10 620 420" className="w-full block">
            {BASE.map((r) => {
              const on = selected.has(r.parcel_id);
              const c = centroid(r.ring);
              return (
                <g key={r.parcel_id} onClick={() => setPicked(r.parcel_id)} style={{ cursor: 'pointer' }}>
                  <path d={`M${r.ring.map((p) => p.join(',')).join('L')}Z`} fill={USE_COLORS[r.use]} fillOpacity={on ? 0.95 : 0.45} stroke={on ? '#b91c1c' : '#fff'} strokeWidth={on ? 4 : 2} />
                  <text x={c[0]} y={c[1]} textAnchor="middle" fontSize={15} fontWeight={600} fill="#1c2a33" style={{ fontFamily: 'Inter, sans-serif' }} pointerEvents="none">
                    {r.parcel_id}
                  </text>
                  <text x={c[0]} y={c[1] + 17} textAnchor="middle" fontSize={11} fill="#334155" style={{ fontFamily: 'Inter, sans-serif' }} pointerEvents="none">
                    {r.use}
                  </text>
                  {picked === r.parcel_id && <path d={`M${r.ring.map((p) => p.join(',')).join('L')}Z`} fill="none" stroke="#1c2a33" strokeWidth={3} strokeDasharray="8 5" pointerEvents="none" />}
                </g>
              );
            })}
          </svg>
          <div className="px-4 pb-3">
            <CategoryLegend items={Object.entries(USE_COLORS).map(([label, color]) => ({ label, color }))} columns={2} />
          </div>
        </Figure>
        <Figure caption="Click a column heading to sort. Selected rows are shaded; the dashed parcel on the map is the row you clicked.">
          <MiniTable
            columns={columns}
            rows={sorted.map((r) => ({
              ...r,
              area_m2: fmt(r.area_m2, 0),
              tax_pkr: join ? (r.tax_pkr == null ? <span className="text-rose-600 italic">null</span> : fmt(r.tax_pkr, 0)) : undefined,
              _id: r.parcel_id,
            }))}
            highlight={(r) => selected.has(r._id) || picked === r._id}
            onRowClick={(r) => setPicked(r._id)}
          />
        </Figure>
        <StatGrid cols={3}>
          <Stat label="Selected area" value={`${fmt(rows.filter((r) => selected.has(r.parcel_id)).reduce((s, r) => s + r.area_m2, 0) / 10000, 2)} ha`} tone="accent" />
          <Stat label="All parcels" value={`${fmt(rows.reduce((s, r) => s + r.area_m2, 0) / 10000, 2)} ha`} />
          {join && <Stat label="Tax due (joined)" value={`PKR ${fmt(rows.reduce((s, r) => s + (r.tax_pkr || 0), 0), 0)}`} hint={nulls ? `${nulls} parcels missing` : 'all parcels'} tone={nulls ? 'warn' : 'good'} />}
        </StatGrid>
      </div>
    </Lab>
  );
}
