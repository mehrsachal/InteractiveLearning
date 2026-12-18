import { useMemo, useState } from 'react';
import { geoEquirectangular, geoPath, geoGraticule10 } from 'd3-geo';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Button } from '../../course/kit/ui';
import RasterCanvas from '../../course/kit/RasterCanvas';
import { land } from '../../course/kit/world';
import { toUTM, tmForward, tmInverse, centralMeridian, utmZone } from '../../course/kit/utm';
import { fmt } from '../../course/kit/geom';
import { svgPoint } from '../../course/kit/interact';

const PLACES = [
  { name: 'Sarwan Valley', lat: 34.8, lon: 73.535 },
  { name: 'Islamabad', lat: 33.6844, lon: 73.0479 },
  { name: 'Karachi', lat: 24.8607, lon: 67.0011 },
  { name: 'Cape Town', lat: -33.9249, lon: 18.4241 },
  { name: 'New York', lat: 40.7128, lon: -74.006 },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
];
const BANDS = 'CDEFGHJKLMNPQRSTUVWX';
const band = (lat) => (lat < -80 || lat > 84 ? '–' : BANDS[Math.min(19, Math.floor((lat + 80) / 8))]);
const grp = (v) => Math.round(v).toLocaleString('en-GB').replace(/,/g, ' ');

const WW = 640;
const WH = 330;
const world = geoEquirectangular().fitExtent([[4, 4], [WW - 4, WH - 4]], { type: 'Sphere' });
const worldPath = geoPath(world);
const graticule = geoGraticule10();

// Zone close-up: a window in grid metres around the point.
const GN = 200;
const CELL = 4500; // metres per cell
const E0 = 500000 - (GN / 2) * CELL;

function closeUp(zone, ySigned) {
  const cm = centralMeridian(zone);
  const yTop = ySigned + (GN / 2) * CELL;
  const k = new Float64Array(GN * GN);
  for (let r = 0; r < GN; r++)
    for (let c = 0; c < GN; c++) {
      const x = E0 + (c + 0.5) * CELL - 500000;
      const y = yTop - (r + 0.5) * CELL;
      const { lat, lon } = tmInverse(x, y, cm);
      k[r * GN + c] = Math.abs(lat) < 89 ? tmForward(lat, lon, cm).k : NaN;
    }
  const toCell = (lat, lon) => {
    const { x, y } = tmForward(lat, lon, cm);
    return [(x + 500000 - E0) / CELL, (yTop - y) / CELL];
  };
  const latTop = tmInverse(0, yTop, cm).lat;
  const latBot = tmInverse(0, yTop - GN * CELL, cm).lat;
  const lines = [];
  for (let d = -6; d <= 6; d++) {
    const lon = cm + d;
    const pts = [];
    for (let lat = latBot - 1; lat <= latTop + 1; lat += 0.25) pts.push(toCell(lat, lon));
    lines.push({ kind: Math.abs(d) === 3 ? 'edge' : d === 0 ? 'cm' : 'grat', pts, d });
  }
  for (let lat = Math.ceil(latBot - 1); lat <= Math.floor(latTop + 1); lat++) {
    const pts = [];
    for (let lon = cm - 6; lon <= cm + 6; lon += 0.25) pts.push(toCell(lat, lon));
    lines.push({ kind: 'grat', pts });
  }
  // Lines of true scale: where k crosses 1 along each row.
  const left = [];
  const right = [];
  for (let r = 0; r < GN; r++)
    for (let c = 0; c < GN - 1; c++) {
      const a = k[r * GN + c];
      const b = k[r * GN + c + 1];
      if (Number.isNaN(a) || Number.isNaN(b) || (a - 1) * (b - 1) > 0 || a === b) continue;
      const x = c + 0.5 + (1 - a) / (b - a);
      (x < GN / 2 ? left : right).push([x, r + 0.5]);
    }
  return { k, cm, yTop, lines, one: [left, right] };
}

const ringD = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join('');

function kColor(v) {
  if (Number.isNaN(v)) return [240, 240, 240];
  const ppm = (v - 1) * 1e6;
  if (Math.abs(ppm) < 25) return [255, 255, 255];
  if (ppm < 0) {
    const t = Math.min(1, -ppm / 400);
    return [255 - 150 * t, 255 - 90 * t, 255 - 10 * t];
  }
  const t = Math.min(1, ppm / 1200);
  return [255 - 15 * t, 255 - 150 * t, 255 - 190 * t];
}

export default function UtmZones() {
  const [pt, setPt] = useState({ lat: PLACES[0].lat, lon: PLACES[0].lon });
  const [offset, setOffset] = useState(0);

  const home = utmZone(pt.lon);
  const zone = Math.min(60, Math.max(1, home + offset));
  const u = toUTM(pt.lat, pt.lon, zone);
  const ySigned = tmForward(pt.lat, pt.lon, centralMeridian(zone)).y;
  const view = useMemo(() => closeUp(zone, Math.round(ySigned / 50000) * 50000), [zone, ySigned]);
  const ptCell = [(u.easting - E0) / CELL, (view.yTop - ySigned) / CELL];
  const ppm = (u.k - 1) * 1e6;

  const pick = (e) => {
    const ll = world.invert(svgPoint(e.currentTarget, e));
    if (ll) {
      setPt({ lat: Math.max(-79.9, Math.min(83.9, ll[1])), lon: ll[0] });
      setOffset(0);
    }
  };

  const zoneStrip = (z) => {
    const w0 = world([centralMeridian(z) - 3, 84]);
    const w1 = world([centralMeridian(z) + 3, -80]);
    return { x: w0[0], y: w0[1], w: w1[0] - w0[0], h: w1[1] - w0[1] };
  };
  const sel = zoneStrip(home);
  const pxy = world([pt.lon, pt.lat]);

  // 100 km grid lines inside the close-up
  const gridE = [];
  for (let e = 100000; e <= 900000; e += 100000) gridE.push(e);
  const yBot = view.yTop - GN * CELL;
  const gridN = [];
  for (let n = Math.ceil(yBot / 100000) * 100000; n <= view.yTop; n += 100000) gridN.push(n);

  return (
    <Lab
      aside={
        <>
          <Panel title="Point">
            <div className="flex flex-wrap gap-1.5">
              {PLACES.map((p) => (
                <Button key={p.name} onClick={() => (setPt({ lat: p.lat, lon: p.lon }), setOffset(0))}>
                  {p.name}
                </Button>
              ))}
            </div>
            <Slider label="Latitude" value={pt.lat} min={-79.9} max={83.9} step={0.01} onChange={(v) => setPt({ ...pt, lat: v })} format={(v) => `${fmt(v, 2)}°`} />
            <Slider label="Longitude" value={pt.lon} min={-180} max={180} step={0.01} onChange={(v) => setPt({ ...pt, lon: v })} format={(v) => `${fmt(v, 2)}°`} />
          </Panel>
          <Panel title="UTM coordinate">
            <div className="font-mono text-[15px] text-stone-900 leading-relaxed">
              Zone {u.zone}
              {band(pt.lat)} ({u.hemisphere === 'N' ? 'north' : 'south'})
              <br />
              {grp(u.easting)} m E
              <br />
              {grp(u.northing)} m N
            </div>
            <StatGrid>
              <Stat label="From central meridian" value={`${fmt((u.easting - 500000) / 1000, 1)} km`} hint={`CM is ${fmt(Math.abs(centralMeridian(zone)), 0)}° ${centralMeridian(zone) >= 0 ? 'E' : 'W'}`} />
              <Stat label="Scale factor" value={fmt(u.k, 6)} hint={`${ppm >= 0 ? '+' : ''}${fmt(ppm / 10, 1)} cm per km`} tone={Math.abs(ppm) < 450 ? 'good' : 'warn'} />
            </StatGrid>
          </Panel>
          <Panel title="Work in a neighbouring zone">
            <Segmented
              options={[
                { value: -1, label: `Zone ${Math.max(1, home - 1)}`, disabled: home === 1 },
                { value: 0, label: `Zone ${home} (its own)` },
                { value: 1, label: `Zone ${Math.min(60, home + 1)}`, disabled: home === 60 },
              ]}
              value={offset}
              onChange={setOffset}
              wrap
            />
            {offset !== 0 && <div className="text-sm text-amber-800">This point is outside zone {zone}. The numbers still work, but the scale error grows quickly away from the zone.</div>}
          </Panel>
        </>
      }
    >
      <div className="space-y-4">
        <Figure caption="60 zones, each 6° wide, from 80° S to 84° N. Click to move the point.">
          <svg viewBox={`0 0 ${WW} ${WH}`} className="w-full block select-none" onClick={pick} style={{ cursor: 'crosshair' }}>
            <path d={worldPath({ type: 'Sphere' })} fill="#e0f2fe" />
            {Array.from({ length: 60 }, (_, i) => {
              const s = zoneStrip(i + 1);
              return <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} fill={i % 2 ? 'rgba(15,118,110,0.07)' : 'rgba(15,118,110,0.0)'} />;
            })}
            <path d={worldPath(land)} fill="#f5f0e1" stroke="#c9bfa5" strokeWidth={0.5} />
            <path d={worldPath(graticule)} fill="none" stroke="rgba(28,42,51,0.08)" strokeWidth={0.5} />
            {Array.from({ length: 61 }, (_, i) => {
              const x = world([-180 + i * 6, 0])[0];
              return <line key={i} x1={x} x2={x} y1={zoneStrip(1).y} y2={zoneStrip(1).y + zoneStrip(1).h} stroke="rgba(15,118,110,0.35)" strokeWidth={0.5} />;
            })}
            <rect x={sel.x} y={sel.y} width={sel.w} height={sel.h} fill="rgba(220,38,38,0.15)" stroke="#dc2626" strokeWidth={1.2} />
            <text x={sel.x + sel.w / 2} y={sel.y - 2} textAnchor="middle" fontSize={10} fontWeight={700} fill="#dc2626" style={{ fontFamily: 'Inter, sans-serif' }}>
              {home}
            </text>
            <circle cx={pxy[0]} cy={pxy[1]} r={3.5} fill="#0f766e" stroke="#fff" strokeWidth={1.2} />
          </svg>
        </Figure>
        <Figure caption={`Close-up of zone ${zone} in grid metres. Straight lines: 100 km grid. Curves: meridians and parallels. Red: zone edges. Dashed: scale exactly 1. Colour: blue slightly small, red slightly large.`}>
          <RasterCanvas w={GN} h={GN} color={(i) => kColor(view.k[i])} deps={[view]} maxWidth={560}>
            <g pointerEvents="none" fill="none">
              {gridE.map((e) => (
                <line key={`e${e}`} x1={(e - E0) / CELL} x2={(e - E0) / CELL} y1={0} y2={GN} stroke="rgba(28,42,51,0.25)" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
              ))}
              {gridN.map((n) => (
                <line key={`n${n}`} y1={(view.yTop - n) / CELL} y2={(view.yTop - n) / CELL} x1={0} x2={GN} stroke="rgba(28,42,51,0.25)" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
              ))}
              {view.lines.map((l, i) => (
                <path
                  key={i}
                  d={ringD(l.pts)}
                  stroke={l.kind === 'edge' ? '#dc2626' : l.kind === 'cm' ? '#1c2a33' : 'rgba(100,116,139,0.6)'}
                  strokeWidth={l.kind === 'grat' ? 0.6 : 1.6}
                  strokeDasharray={l.kind === 'grat' ? '2 2' : undefined}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {view.one.map((line, i) => line.length > 1 && <path key={`one${i}`} d={ringD(line)} stroke="#334155" strokeWidth={1.4} strokeDasharray="5 3" vectorEffect="non-scaling-stroke" />)}
              <circle cx={ptCell[0]} cy={ptCell[1]} r={2.2} fill="#0f766e" stroke="#fff" strokeWidth={0.8} />
            </g>
            <g style={{ fontFamily: 'JetBrains Mono, monospace' }} fontSize={4.2} fill="#334155">
              {gridE.map((e) => (
                <text key={`te${e}`} x={(e - E0) / CELL + 0.8} y={GN - 1.5}>
                  {e / 1000}k
                </text>
              ))}
            </g>
          </RasterCanvas>
        </Figure>
      </div>
    </Lab>
  );
}
