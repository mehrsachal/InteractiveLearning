import { useMemo, useState } from 'react';
import { geoMercator, geoEquirectangular, geoEqualEarth, geoNaturalEarth1, geoAzimuthalEquidistant, geoOrthographic, geoPath, geoGraticule10, geoCircle } from 'd3-geo';
import { Lab, Figure, Panel, Segmented, Stat, StatGrid, Toggle, MiniTable } from '../../course/kit/ui';
import { land } from '../../course/kit/world';
import { tissot } from '../../course/kit/distortion';
import { fmt } from '../../course/kit/geom';
import { svgPoint } from '../../course/kit/interact';

const W = 640;
const H = 360;
const VALLEY = [73.535, 34.8];
const graticule = geoGraticule10();
const rad = Math.PI / 180;

const PROJECTIONS = [
  { id: 'mercator', label: 'Mercator', keeps: 'Shape (conformal)', make: () => geoMercator(), clipLat: 80 },
  { id: 'equalearth', label: 'Equal Earth', keeps: 'Area (equal-area)', make: () => geoEqualEarth() },
  { id: 'plate', label: 'Plate carrée', keeps: 'Distance along meridians', make: () => geoEquirectangular() },
  { id: 'natural', label: 'Natural Earth', keeps: 'Nothing exactly (compromise)', make: () => geoNaturalEarth1() },
  { id: 'aeqd', label: 'Azimuthal equidistant', keeps: 'Distance and direction from the centre', make: () => geoAzimuthalEquidistant().rotate([-VALLEY[0], -VALLEY[1]]).clipAngle(179.9) },
  { id: 'ortho', label: 'Orthographic', keeps: 'Nothing; a view from space', make: () => geoOrthographic().rotate([-VALLEY[0], -VALLEY[1] * 0.5]) },
];

function setup(id) {
  const def = PROJECTIONS.find((p) => p.id === id);
  const proj = def.make();
  const target = def.clipLat
    ? { type: 'MultiPoint', coordinates: [[-180, -def.clipLat], [180, def.clipLat], [0, 0]] }
    : { type: 'Sphere' };
  proj.fitExtent(
    [
      [8, 8],
      [W - 8, H - 8],
    ],
    target,
  );
  if (def.clipLat) proj.clipExtent([[8, 8], [W - 8, H - 8]]);
  const s = proj.scale();
  const pts = [];
  for (let lat = -60; lat <= 60; lat += 30)
    for (let lon = -150; lon <= 180; lon += 30) {
      const xy = proj([lon, lat]);
      if (!xy) continue;
      // skip points on the far side of an azimuthal map
      const back = proj.invert?.(xy);
      if (!back || Math.abs(back[1] - lat) > 0.5) continue;
      const t = tissot(proj, lon, lat);
      if (t) pts.push({ lon, lat, xy, t });
    }
  return { def, proj, path: geoPath(proj), s, pts };
}

function describe(t, s) {
  const a = t.a / s;
  const b = t.b / s;
  return { a, b, area: t.areaScale / (s * s), angle: t.maxAngle, h: t.h / s, k: t.k / s };
}

export default function ProjectionDistortion() {
  const [id, setId] = useState('mercator');
  const [cursor, setCursor] = useState([10, 50]);
  const [showCircle, setShowCircle] = useState(true);
  const m = useMemo(() => setup(id), [id]);

  const t = tissot(m.proj, cursor[0], cursor[1]);
  const d = t ? describe(t, m.s) : null;
  const R0 = 2.6 * rad * m.s; // drawn radius of a "unit" indicatrix

  const circle = useMemo(() => geoCircle().center(cursor).radius(1000 / 111.195)(), [cursor]);

  const onMove = (e) => {
    const p = svgPoint(e.currentTarget, e);
    const ll = m.proj.invert(p);
    if (ll && Number.isFinite(ll[0]) && Number.isFinite(ll[1])) {
      const back = m.proj(ll);
      if (back && Math.hypot(back[0] - p[0], back[1] - p[1]) < 1) setCursor([ll[0], Math.max(-85, Math.min(85, ll[1]))]);
    }
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Projection">
            <Segmented options={PROJECTIONS.map((p) => ({ value: p.id, label: p.label }))} value={id} onChange={setId} wrap />
            <div className="text-sm text-stone-600">
              Keeps: <span className="font-medium text-stone-900">{m.def.keeps}</span>
            </div>
            <Toggle label="Show a 1,000 km circle at the cursor" checked={showCircle} onChange={setShowCircle} />
          </Panel>
          <Panel title={`At ${fmt(cursor[1], 1)}°, ${fmt(cursor[0], 1)}°`}>
            {d ? (
              <StatGrid>
                <Stat label="Area" value={`× ${fmt(d.area, 2)}`} tone={Math.abs(d.area - 1) < 0.02 ? 'good' : 'warn'} />
                <Stat label="Angles bent by up to" value={`${fmt(d.angle, 1)}°`} tone={d.angle < 0.5 ? 'good' : 'warn'} />
                <Stat label="Scale along meridian (h)" value={fmt(d.h, 3)} />
                <Stat label="Scale along parallel (k)" value={fmt(d.k, 3)} />
              </StatGrid>
            ) : (
              <div className="text-sm text-stone-500">Move the pointer over the map.</div>
            )}
          </Panel>
          <Panel title="Compare all six here">
            <MiniTable
              columns={[
                { key: 'name', label: 'Projection' },
                { key: 'area', label: 'Area', align: 'right' },
                { key: 'angle', label: 'Angle', align: 'right' },
              ]}
              rows={PROJECTIONS.map((p) => {
                const pr = p.make();
                const q = tissot(pr, cursor[0], cursor[1]);
                const back = pr.invert?.(pr(cursor) || [NaN, NaN]);
                const ok = q && back && Math.abs(back[1] - cursor[1]) < 0.5;
                const dd = ok ? describe(q, pr.scale()) : null;
                return {
                  key: p.id,
                  name: p.label,
                  area: dd ? `× ${fmt(dd.area, 2)}` : 'hidden',
                  angle: dd ? `${fmt(dd.angle, 1)}°` : '',
                };
              })}
              highlight={(r) => r.key === id}
            />
          </Panel>
        </>
      }
    >
      <Figure caption="Every ellipse is the image of the same small circle on the globe. Move the pointer to inspect any point.">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full block select-none" onPointerMove={onMove} style={{ touchAction: 'none' }}>
          <path d={m.path({ type: 'Sphere' })} fill="#e0f2fe" stroke="#94a3b8" />
          <path d={m.path(graticule)} fill="none" stroke="#bae6fd" strokeWidth={0.7} />
          <path d={m.path(land)} fill="#f5f0e1" stroke="#c9bfa5" strokeWidth={0.5} />
          {m.pts.map(({ lon, lat, xy, t: q }) => (
            <ellipse
              key={`${lon},${lat}`}
              cx={xy[0]}
              cy={xy[1]}
              rx={Math.min(80, (q.a / m.s) * R0)}
              ry={Math.min(80, (q.b / m.s) * R0)}
              transform={`rotate(${(-q.angle * 180) / Math.PI} ${xy[0]} ${xy[1]})`}
              fill="rgba(220,38,38,0.35)"
              stroke="#b91c1c"
              strokeWidth={0.8}
            />
          ))}
          {showCircle && <path d={m.path(circle)} fill="rgba(15,118,110,0.18)" stroke="#0f766e" strokeWidth={1.6} pointerEvents="none" />}
          {(() => {
            const p = m.proj(cursor);
            return p ? <circle cx={p[0]} cy={p[1]} r={3} fill="#0f766e" stroke="#fff" strokeWidth={1.2} pointerEvents="none" /> : null;
          })()}
        </svg>
      </Figure>
    </Lab>
  );
}
