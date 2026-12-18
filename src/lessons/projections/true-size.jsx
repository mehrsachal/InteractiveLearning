import { useMemo, useState } from 'react';
import { geoMercator, geoEqualEarth, geoPath, geoGraticule10, geoCentroid, geoArea, geoRotation } from 'd3-geo';
import { Lab, Figure, Panel, Segmented, Stat, StatGrid, Button } from '../../course/kit/ui';
import { countries } from '../../course/kit/world';
import DragSvg from '../../course/kit/DragSvg';
import { fmt } from '../../course/kit/geom';

const W = 640;
const H = 420;
const R_KM = 6371.0088;
const NAMES = ['Greenland', 'Pakistan', 'Brazil', 'Dem. Rep. Congo', 'India', 'Australia', 'United States of America', 'Russia'];
const COLORS = ['#0f766e', '#dc2626', '#7c3aed', '#d97706', '#2563eb', '#db2777', '#059669', '#475569'];
const graticule = geoGraticule10();
const byName = Object.fromEntries(countries.features.map((f) => [f.properties.name, f]));
const REF = byName.Pakistan;
const REF_AREA = geoArea(REF) * R_KM * R_KM;

function mapCoords(geom, fn) {
  const ring = (r) => r.map(fn);
  if (geom.type === 'Polygon') return { type: 'Polygon', coordinates: geom.coordinates.map(ring) };
  if (geom.type === 'MultiPolygon') return { type: 'MultiPolygon', coordinates: geom.coordinates.map((p) => p.map(ring)) };
  return geom;
}

function moveFeature(f, from, to) {
  const r0 = geoRotation([-from[0], -from[1]]);
  const r1 = geoRotation([-to[0], -to[1]]);
  return { type: 'Feature', properties: f.properties, geometry: mapCoords(f.geometry, (p) => r1.invert(r0(p))) };
}

function makeProjection(kind) {
  if (kind === 'mercator') {
    const p = geoMercator();
    p.fitExtent([[0, 0], [W, H]], { type: 'MultiPoint', coordinates: [[-180, -78], [180, 80]] });
    return p.clipExtent([[0, 0], [W, H]]);
  }
  return geoEqualEarth().fitExtent([[6, 6], [W - 6, H - 6]], { type: 'Sphere' });
}

export default function TrueSize() {
  const [kind, setKind] = useState('mercator');
  const [copies, setCopies] = useState(() => [{ name: 'Greenland', at: [8, 2] }]);
  const [active, setActive] = useState(0);
  const proj = useMemo(() => makeProjection(kind), [kind]);
  const path = useMemo(() => geoPath(proj), [proj]);

  const moved = copies.map((c) => {
    const f = byName[c.name];
    const home = geoCentroid(f);
    const g = moveFeature(f, home, c.at);
    const atEq = moveFeature(f, home, [c.at[0], 0]);
    const homeG = f;
    const apparent = path.area(g);
    const eqArea = path.area(atEq);
    const homeArea = path.area(homeG);
    return { ...c, f, g, home, trueKm2: geoArea(f) * R_KM * R_KM, vsEquator: eqArea > 0 ? apparent / eqArea : 1, vsHome: homeArea > 0 ? apparent / homeArea : 1 };
  });
  const cur = moved[active];

  const onDrag = (id, xy) => {
    const ll = proj.invert(xy);
    if (!ll || !Number.isFinite(ll[1])) return;
    const i = Number(id);
    setActive(i);
    setCopies((cs) => cs.map((c, k) => (k === i ? { ...c, at: [ll[0], Math.max(-75, Math.min(78, ll[1]))] } : c)));
  };

  const add = (name) => {
    const home = geoCentroid(byName[name]);
    setCopies((cs) => [...cs, { name, at: [home[0], home[1]] }]);
    setActive(copies.length);
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Map">
            <Segmented options={[{ value: 'mercator', label: 'Mercator' }, { value: 'equal', label: 'Equal Earth (equal-area)' }]} value={kind} onChange={setKind} wrap />
          </Panel>
          <Panel title="Add a country to drag">
            <div className="flex flex-wrap gap-1.5">
              {NAMES.map((n) => (
                <Button key={n} onClick={() => add(n)} disabled={copies.length >= 6}>
                  {n === 'United States of America' ? 'USA' : n === 'Dem. Rep. Congo' ? 'DR Congo' : n}
                </Button>
              ))}
            </div>
            <Button onClick={() => (setCopies([]), setActive(0))} disabled={!copies.length}>
              Clear all
            </Button>
          </Panel>
          {cur && (
            <Panel title={`${cur.name}, moved to ${fmt(Math.abs(cur.at[1]), 0)}° ${cur.at[1] >= 0 ? 'N' : 'S'}`}>
              <StatGrid>
                <Stat label="True area" value={`${fmt(cur.trueKm2 / 1e6, 2)} M km²`} hint={`${fmt(cur.trueKm2 / REF_AREA, 1)} × Pakistan`} />
                <Stat label="Looks, vs at the equator" value={`× ${fmt(cur.vsEquator, 2)}`} tone={Math.abs(cur.vsEquator - 1) < 0.05 ? 'good' : 'warn'} />
                <Stat label="Looks, vs at home" value={`× ${fmt(cur.vsHome, 2)}`} />
                <Stat label="Mercator rule, 1 / cos² φ" value={`× ${fmt(1 / Math.cos((cur.at[1] * Math.PI) / 180) ** 2, 2)}`} hint="at the centre" />
              </StatGrid>
            </Panel>
          )}
        </>
      }
    >
      <Figure caption="Drag a coloured copy. It is rotated across the globe, so its true area never changes. The grey outline marks where it really is.">
        <DragSvg viewBox={`0 0 ${W} ${H}`} className="w-full block select-none" onDrag={onDrag}>
          <path d={path({ type: 'Sphere' })} fill="#e0f2fe" />
          <path d={path(graticule)} fill="none" stroke="#bae6fd" strokeWidth={0.7} />
          <path d={path(countries)} fill="#f5f0e1" stroke="#d6cfb8" strokeWidth={0.4} />
          {moved.map((c, i) => (
            <path key={`h${i}`} d={path(c.f)} fill="none" stroke="#475569" strokeWidth={1.2} strokeDasharray="3 2" pointerEvents="none" />
          ))}
          {moved.map((c, i) => (
            <path
              key={`m${i}`}
              d={path(c.g)}
              data-handle={String(i)}
              fill={COLORS[NAMES.indexOf(c.name) % COLORS.length]}
              fillOpacity={i === active ? 0.6 : 0.4}
              stroke={COLORS[NAMES.indexOf(c.name) % COLORS.length]}
              strokeWidth={1.5}
              style={{ cursor: 'grab' }}
            />
          ))}
        </DragSvg>
      </Figure>
    </Lab>
  );
}
