import { useState } from 'react';
import { Lab, Figure, Panel, Slider, Stat, StatGrid, Button, Callout } from '../../course/kit/ui';
import Globe from '../../course/kit/Globe';
import { toDMS, WGS84 } from '../../course/kit/utm';
import { fmt } from '../../course/kit/geom';

const PLACES = [
  { name: 'Sarwan Valley', lat: 34.8014, lon: 73.5351 },
  { name: 'Greenwich', lat: 51.4779, lon: -0.0015 },
  { name: 'Quito', lat: -0.1807, lon: -78.4678 },
  { name: 'Cape Town', lat: -33.9249, lon: 18.4241 },
  { name: 'Reykjavík', lat: 64.1466, lon: -21.9426 },
  { name: 'Null Island', lat: 0, lon: 0 },
];

const rad = Math.PI / 180;
const e2 = WGS84.f * (2 - WGS84.f);
// Length of one degree on the WGS 84 ellipsoid, in km.
const degLonKm = (lat) => ((Math.PI / 180) * WGS84.a * Math.cos(lat * rad)) / Math.sqrt(1 - e2 * Math.sin(lat * rad) ** 2) / 1000;
const degLatKm = (lat) => ((Math.PI / 180) * WGS84.a * (1 - e2)) / Math.pow(1 - e2 * Math.sin(lat * rad) ** 2, 1.5) / 1000;

export default function LatitudeLongitude() {
  const [pt, setPt] = useState({ lat: PLACES[0].lat, lon: PLACES[0].lon });
  const [rot, setRot] = useState([-PLACES[0].lon, -PLACES[0].lat * 0.6, 0]);

  const go = (p) => {
    setPt({ lat: p.lat, lon: p.lon });
    setRot([-p.lon, -p.lat * 0.6, 0]);
  };

  const { lat, lon } = pt;
  const swapped = Math.abs(lon) <= 90 ? { lat: lon, lon: lat } : null;

  return (
    <Lab
      aside={
        <>
          <Panel title="Pin position">
            <Slider label="Latitude" value={lat} min={-90} max={90} step={0.01} onChange={(v) => setPt({ ...pt, lat: v })} format={(v) => `${fmt(v, 2)}°`} />
            <Slider label="Longitude" value={lon} min={-180} max={180} step={0.01} onChange={(v) => setPt({ ...pt, lon: v })} format={(v) => `${fmt(v, 2)}°`} />
            <div className="flex flex-wrap gap-1.5">
              {PLACES.map((p) => (
                <Button key={p.name} onClick={() => go(p)}>
                  {p.name}
                </Button>
              ))}
            </div>
          </Panel>
          <Panel title="The same point, written three ways">
            <div className="space-y-2 text-sm">
              <Row label="Decimal degrees" value={`${fmt(lat, 4)}, ${fmt(lon, 4)}`} />
              <Row label="DMS" value={`${toDMS(lat, 'N', 'S', 0)}  ${toDMS(lon, 'E', 'W', 0)}`} />
              <Row label="As a file stores it (x, y)" value={`${fmt(lon, 4)}, ${fmt(lat, 4)}`} />
            </div>
          </Panel>
          <Panel title="How big is a degree here?">
            <StatGrid>
              <Stat label="1° of latitude" value={`${fmt(degLatKm(lat), 1)} km`} />
              <Stat label="1° of longitude" value={`${fmt(degLonKm(lat), 1)} km`} tone="accent" hint={`${fmt((100 * degLonKm(lat)) / degLonKm(0), 0)} % of equator`} />
              <Stat label="0.0001° of latitude" value={`${fmt(degLatKm(lat) * 100, 1)} m`} hint="4 decimal places" />
              <Stat label="0.00001°" value={`${fmt(degLatKm(lat) * 1000 * 0.00001, 2)} m`} hint="5 decimal places" />
            </StatGrid>
          </Panel>
          {swapped && (
            <Callout tone="warn" title="Mixed up the order?">
              If someone typed this pair the wrong way round, the pin would land at {fmt(swapped.lat, 2)}°, {fmt(swapped.lon, 2)}°.{' '}
              <button className="underline font-medium" onClick={() => go(swapped)}>
                Go there
              </button>
            </Callout>
          )}
        </>
      }
    >
      <div className="grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-4 items-start">
        <Figure caption="Drag to spin the globe. Click to move the pin. Equator in red, prime meridian in orange.">
          <Globe rotate={rot} onRotate={setRot} onPick={([lo, la]) => setPt({ lat: la, lon: lo })} size={380}>
            {(proj, path) => {
              const p = proj([lon, lat]);
              const visible = path({ type: 'Point', coordinates: [lon, lat] });
              return (
                <g pointerEvents="none">
                  <path d={path({ type: 'LineString', coordinates: Array.from({ length: 73 }, (_, k) => [-180 + k * 5, 0]) })} fill="none" stroke="#dc2626" strokeWidth={1.8} />
                  <path d={path({ type: 'LineString', coordinates: Array.from({ length: 37 }, (_, k) => [0, -90 + k * 5]) })} fill="none" stroke="#ea580c" strokeWidth={1.8} />
                  <path d={path({ type: 'LineString', coordinates: Array.from({ length: 73 }, (_, k) => [-180 + k * 5, lat]) })} fill="none" stroke="#0f766e" strokeWidth={1.4} strokeDasharray="4 3" />
                  <path d={path({ type: 'LineString', coordinates: Array.from({ length: 37 }, (_, k) => [lon, -90 + k * 5]) })} fill="none" stroke="#0f766e" strokeWidth={1.4} strokeDasharray="4 3" />
                  {visible && p && (
                    <g transform={`translate(${p[0]} ${p[1]})`}>
                      <circle r={7} fill="#0f766e" fillOpacity={0.2} />
                      <circle r={3.8} fill="#0f766e" stroke="#fff" strokeWidth={1.5} />
                    </g>
                  )}
                </g>
              );
            }}
          </Globe>
        </Figure>
        <div className="space-y-4">
          <Figure caption="Side view: latitude is the angle up from the equatorial plane.">
            <LatitudeDiagram lat={lat} />
          </Figure>
          <Figure caption="From above the North Pole: longitude is the angle east or west of the prime meridian.">
            <LongitudeDiagram lon={lon} />
          </Figure>
        </div>
      </div>
    </Lab>
  );
}

function Row({ label, value }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-stone-500">{label}</div>
      <div className="font-mono text-stone-900">{value}</div>
    </div>
  );
}

const T = { fontFamily: 'Inter, sans-serif' };

function arcPath(cx, cy, r, a0, a1) {
  // angles in degrees, counter-clockwise from +x axis (screen y up)
  const p = (a) => [cx + r * Math.cos(a * rad), cy - r * Math.sin(a * rad)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 0 : 1;
  return `M${x0},${y0}A${r},${r} 0 ${large} ${sweep} ${x1},${y1}`;
}

function LatitudeDiagram({ lat }) {
  const cx = 120;
  const cy = 90;
  const r = 70;
  const px = cx + r * Math.cos(lat * rad);
  const py = cy - r * Math.sin(lat * rad);
  return (
    <svg viewBox="0 0 240 180" className="w-full block">
      <circle cx={cx} cy={cy} r={r} fill="#eff6ff" stroke="#64748b" strokeWidth={1.2} />
      <line x1={cx - r - 10} y1={cy} x2={cx + r + 10} y2={cy} stroke="#dc2626" strokeWidth={1.2} />
      <line x1={cx} y1={cy - r - 8} x2={cx} y2={cy + r + 8} stroke="#94a3b8" strokeDasharray="3 3" />
      <line x1={cx - Math.sqrt(r * r - (py - cy) ** 2)} y1={py} x2={cx + Math.sqrt(r * r - (py - cy) ** 2)} y2={py} stroke="#0f766e" strokeDasharray="4 3" />
      <line x1={cx} y1={cy} x2={px} y2={py} stroke="#0f766e" strokeWidth={1.6} />
      {Math.abs(lat) > 0.5 && <path d={arcPath(cx, cy, 26, 0, lat)} fill="none" stroke="#0f766e" strokeWidth={1.6} />}
      <circle cx={px} cy={py} r={4} fill="#0f766e" stroke="#fff" strokeWidth={1.2} />
      <text x={cx + 30} y={cy - Math.sign(lat || 1) * 8 + 3} fontSize={10} fill="#0f766e" fontWeight={700} style={T}>
        φ = {fmt(lat, 1)}°
      </text>
      <text x={cx + r + 2} y={cy + 13} fontSize={9} fill="#dc2626" style={T}>
        equator
      </text>
      <text x={cx + 4} y={cy - r - 10} fontSize={9} fill="#475569" style={T}>
        N pole
      </text>
      <text x={cx + 4} y={cy + r + 17} fontSize={9} fill="#475569" style={T}>
        S pole
      </text>
    </svg>
  );
}

function LongitudeDiagram({ lon }) {
  const cx = 120;
  const cy = 90;
  const r = 70;
  // Seen from above the North Pole, east is anticlockwise. The prime meridian points down.
  const px = cx + r * Math.sin(lon * rad);
  const py = cy + r * Math.cos(lon * rad);
  const a0 = -90; // prime meridian direction in our arc convention
  return (
    <svg viewBox="0 0 240 180" className="w-full block">
      <circle cx={cx} cy={cy} r={r} fill="#eff6ff" stroke="#64748b" strokeWidth={1.2} />
      <line x1={cx} y1={cy} x2={cx} y2={cy + r + 8} stroke="#ea580c" strokeWidth={1.4} />
      <line x1={cx} y1={cy} x2={px} y2={py} stroke="#0f766e" strokeWidth={1.6} />
      {Math.abs(lon) > 0.5 && <path d={arcPath(cx, cy, 26, a0, a0 + lon)} fill="none" stroke="#0f766e" strokeWidth={1.6} />}
      <circle cx={cx} cy={cy} r={3} fill="#475569" />
      <circle cx={px} cy={py} r={4} fill="#0f766e" stroke="#fff" strokeWidth={1.2} />
      <text x={cx + 6} y={cy + r + 17} fontSize={9} fill="#ea580c" style={T}>
        prime meridian (0°)
      </text>
      <text x={cx - 36} y={cy - 6} fontSize={10} fill="#0f766e" fontWeight={700} style={T}>
        λ = {fmt(lon, 1)}°
      </text>
      <text x={cx + r + 4} y={cy + 3} fontSize={9} fill="#475569" style={T}>
        90° E
      </text>
      <text x={cx - r - 30} y={cy + 3} fontSize={9} fill="#475569" style={T}>
        90° W
      </text>
      <text x={cx - 9} y={cy - r - 5} fontSize={9} fill="#475569" style={T}>
        180°
      </text>
    </svg>
  );
}
