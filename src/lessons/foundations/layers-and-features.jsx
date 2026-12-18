import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react';
import { Lab, Figure, Panel, Segmented, MiniTable, Callout } from '../../course/kit/ui';
import { getValley, toEN, N } from '../../course/studyArea';
import { Rivers, Roads, Places, Facilities } from '../../course/valley/ValleyMap';
import { baseColor, FACILITY_COLORS } from '../../course/valley/colors';
import { rasterUrl } from '../../course/valley/rasterUrl';
import { distToPolyline, fmt } from '../../course/kit/geom';

const LAYERS = [
  { id: 'places', name: 'Places', kind: 'Points', note: '7 settlements' },
  { id: 'facilities', name: 'Facilities', kind: 'Points', note: '6 schools and clinics' },
  { id: 'roads', name: 'Roads', kind: 'Lines', note: '2 roads' },
  { id: 'rivers', name: 'Rivers', kind: 'Lines', note: '2 rivers' },
  { id: 'landcover', name: 'Land cover', kind: 'Grid', note: '14 400 cells' },
  { id: 'elevation', name: 'Elevation', kind: 'Grid', note: '14 400 cells' },
];

const KIND_STYLE = { Points: 'bg-amber-100 text-amber-800', Lines: 'bg-sky-100 text-sky-800', Grid: 'bg-emerald-100 text-emerald-800' };

const FAC_LABEL = { hospital: 'Hospital', health: 'Health post', school: 'School' };

export default function LayersAndFeatures() {
  const v = getValley();
  const [order, setOrder] = useState(LAYERS.map((l) => l.id));
  const [hidden, setHidden] = useState(() => new Set());
  const [view, setView] = useState('map');
  const [table, setTable] = useState('places');
  const [sort, setSort] = useState('name');
  const [sel, setSel] = useState({ layer: 'places', id: 1 });

  const urls = useMemo(
    () => ({
      landcover: rasterUrl(N, N, (i) => baseColor(v, 'landcover', i)),
      elevation: rasterUrl(N, N, (i) => baseColor(v, 'elevation', i)),
    }),
    [v],
  );

  const placeRows = useMemo(() => {
    const rows = v.villages.map((p) => {
      const [e, n] = toEN([p.c, p.r]);
      return { key: p.id, id: p.id, name: p.name, type: p.type, pop: p.pop, e, n, river: distToPolyline([p.c, p.r], v.river) * 100 };
    });
    return rows.sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : b.pop - a.pop));
  }, [v, sort]);

  const facRows = useMemo(
    () =>
      v.facilities.map((f) => {
        const [e, n] = toEN([f.c, f.r]);
        return { key: f.id, id: f.id, name: f.name, kind: FAC_LABEL[f.kind], e, n };
      }),
    [v],
  );

  const move = (id, d) => {
    const k = order.indexOf(id);
    const j = k + d;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[k], next[j]] = [next[j], next[k]];
    setOrder(next);
  };
  const toggle = (id) => {
    const s = new Set(hidden);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    setHidden(s);
  };

  const pickPlace = (p) => {
    setSel({ layer: 'places', id: p.id });
    setTable('places');
  };
  const pickFac = (f) => {
    setSel({ layer: 'facilities', id: f.id });
    setTable('facilities');
  };

  const drawLayer = (id, inStack = false) => {
    switch (id) {
      case 'landcover':
      case 'elevation':
        return <image href={urls[id]} x={0} y={0} width={N} height={N} preserveAspectRatio="none" style={{ imageRendering: 'pixelated' }} />;
      case 'rivers':
        return <Rivers />;
      case 'roads':
        return <Roads />;
      case 'places':
        return <Places labels={!inStack} highlight={sel.layer === 'places' ? sel.id : null} onPick={inStack ? undefined : pickPlace} />;
      case 'facilities':
        return <Facilities highlight={sel.layer === 'facilities' ? sel.id : null} onPick={inStack ? undefined : pickFac} />;
      default:
        return null;
    }
  };

  const visibleBottomUp = [...order].reverse().filter((id) => !hidden.has(id));
  const topRaster = order.find((id) => !hidden.has(id) && (id === 'landcover' || id === 'elevation'));
  const hiddenUnder = topRaster ? order.slice(order.indexOf(topRaster) + 1).filter((id) => !hidden.has(id)) : [];

  const selected =
    sel.layer === 'places' ? placeRows.find((r) => r.id === sel.id) : facRows.find((r) => r.id === sel.id);

  return (
    <Lab
      aside={
        <>
          <Panel title="Layers (top is drawn last)">
            <ul className="space-y-1">
              {order.map((id, k) => {
                const L = LAYERS.find((l) => l.id === id);
                const off = hidden.has(id);
                return (
                  <li key={id} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${off ? 'opacity-50' : ''} ${hiddenUnder.includes(id) ? 'bg-rose-50' : 'bg-stone-50'}`}>
                    <button onClick={() => toggle(id)} className="text-stone-500 hover:text-stone-900" title={off ? 'Show' : 'Hide'}>
                      {off ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <span className="flex-1 text-sm text-stone-800">{L.name}</span>
                    <span className={`text-[10px] font-semibold rounded px-1.5 py-0.5 ${KIND_STYLE[L.kind]}`}>{L.kind}</span>
                    <button disabled={k === 0} onClick={() => move(id, -1)} className="text-stone-400 hover:text-stone-900 disabled:opacity-20" title="Move up">
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button disabled={k === order.length - 1} onClick={() => move(id, 1)} className="text-stone-400 hover:text-stone-900 disabled:opacity-20" title="Move down">
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
            {hiddenUnder.length > 0 && (
              <Callout tone="warn">
                {LAYERS.find((l) => l.id === topRaster).name} is a grid with no gaps, so it hides {hiddenUnder.length === 1 ? 'the layer' : 'the layers'} below it.
              </Callout>
            )}
          </Panel>
          <Panel title="Selected feature">
            {selected ? (
              <div className="text-sm">
                <div className="font-semibold text-stone-900">{selected.name}</div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 mt-1.5 text-stone-700">
                  <dt className="text-stone-500">Layer</dt>
                  <dd>{sel.layer === 'places' ? 'Places' : 'Facilities'}</dd>
                  <dt className="text-stone-500">Geometry</dt>
                  <dd>Point</dd>
                  <dt className="text-stone-500">Easting</dt>
                  <dd className="font-mono">{fmt(selected.e, 0)} m</dd>
                  <dt className="text-stone-500">Northing</dt>
                  <dd className="font-mono">{fmt(selected.n, 0)} m</dd>
                  {selected.pop != null && (
                    <>
                      <dt className="text-stone-500">Population</dt>
                      <dd className="font-mono">{fmt(selected.pop, 0)}</dd>
                    </>
                  )}
                  {selected.kind && (
                    <>
                      <dt className="text-stone-500">Kind</dt>
                      <dd>{selected.kind}</dd>
                    </>
                  )}
                </dl>
              </div>
            ) : (
              <p className="text-sm text-stone-500">Click a point on the map.</p>
            )}
          </Panel>
        </>
      }
    >
      <div className="flex items-center justify-between gap-3">
        <Segmented
          size="md"
          value={view}
          onChange={setView}
          options={[
            { value: 'map', label: 'Map' },
            { value: 'stack', label: 'Stack' },
          ]}
        />
        <span className="text-xs text-stone-500">Click a village or facility to see its attributes.</span>
      </div>
      <Figure caption={view === 'map' ? 'The layers drawn in order, bottom of the list first. 12 km across.' : 'The same layers pulled apart. Every layer covers the same 12 km square, so they line up.'}>
        {view === 'map' ? (
          <svg viewBox={`0 0 ${N} ${N}`} className="w-full max-w-[640px] mx-auto block rounded-lg bg-stone-100" style={{ aspectRatio: '1 / 1' }}>
            {visibleBottomUp.map((id) => (
              <g key={id}>{drawLayer(id)}</g>
            ))}
          </svg>
        ) : (
          <StackView order={order} hidden={hidden} drawLayer={drawLayer} />
        )}
      </Figure>
      <Panel title="Attribute table">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented
            value={table}
            onChange={setTable}
            options={[
              { value: 'places', label: 'Places' },
              { value: 'facilities', label: 'Facilities' },
            ]}
          />
          {table === 'places' && (
            <Segmented
              value={sort}
              onChange={setSort}
              options={[
                { value: 'name', label: 'Sort by name' },
                { value: 'pop', label: 'Sort by population' },
              ]}
            />
          )}
        </div>
        {table === 'places' ? (
          <MiniTable
            columns={[
              { key: 'name', label: 'Name' },
              { key: 'type', label: 'Type' },
              { key: 'pop', label: 'Population', align: 'right', render: (r) => fmt(r.pop, 0) },
              { key: 'river', label: 'To river (m)', align: 'right', render: (r) => fmt(r.river, 0) },
              { key: 'e', label: 'Easting', align: 'right', render: (r) => fmt(r.e, 0) },
              { key: 'n', label: 'Northing', align: 'right', render: (r) => fmt(r.n, 0) },
            ]}
            rows={placeRows}
            highlight={(r) => sel.layer === 'places' && r.id === sel.id}
            onRowClick={(r) => setSel({ layer: 'places', id: r.id })}
          />
        ) : (
          <MiniTable
            columns={[
              { key: 'name', label: 'Name' },
              {
                key: 'kind',
                label: 'Kind',
                render: (r) => (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-sm" style={{ background: FACILITY_COLORS[v.facilities.find((f) => f.id === r.id).kind] }} />
                    {r.kind}
                  </span>
                ),
              },
              { key: 'e', label: 'Easting', align: 'right', render: (r) => fmt(r.e, 0) },
              { key: 'n', label: 'Northing', align: 'right', render: (r) => fmt(r.n, 0) },
            ]}
            rows={facRows}
            highlight={(r) => sel.layer === 'facilities' && r.id === sel.id}
            onRowClick={(r) => setSel({ layer: 'facilities', id: r.id })}
          />
        )}
        <p className="text-xs text-stone-500">Each row is one feature. The easting and northing are its geometry; the other columns are attributes.</p>
      </Panel>
    </Lab>
  );
}

// Isometric "exploded" view of the layer stack.
function StackView({ order, hidden, drawLayer }) {
  const gap = 44;
  const shown = order.filter((id) => !hidden.has(id));
  const height = 130 + gap * Math.max(0, shown.length - 1);
  return (
    <svg viewBox={`-112 -6 300 ${height}`} className="w-full max-w-[720px] mx-auto block">
      {[...shown].reverse().map((id) => {
        const k = shown.indexOf(id);
        const L = LAYERS.find((l) => l.id === id);
        const isGrid = L.kind === 'Grid';
        return (
          <g key={id} transform={`translate(0 ${k * gap})`}>
            <g transform="matrix(0.866 0.5 -0.866 0.5 0 0)">
              <rect x={0} y={0} width={N} height={N} fill={isGrid ? '#fff' : 'rgba(255,255,255,0.55)'} stroke="#78716c" strokeWidth={0.8} />
              {drawLayer(id, true)}
            </g>
            <line x1={104} y1={60} x2={118} y2={60} stroke="#a8a29e" strokeWidth={0.6} />
            <text x={121} y={59} fontSize={7.5} fontWeight={600} fill="#1c1917" style={{ fontFamily: 'Inter, sans-serif' }}>
              {L.name}
            </text>
            <text x={121} y={68} fontSize={5.5} fill="#78716c" style={{ fontFamily: 'Inter, sans-serif' }}>
              {L.kind.toLowerCase()}, {L.note}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
