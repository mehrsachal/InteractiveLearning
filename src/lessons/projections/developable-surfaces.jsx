import { useMemo, useState } from 'react';
import { geoMercator, geoTransverseMercator, geoConicConformal, geoStereographic, geoPath, geoGraticule10 } from 'd3-geo';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid } from '../../course/kit/ui';
import RasterCanvas from '../../course/kit/RasterCanvas';
import { land } from '../../course/kit/world';
import { tissot } from '../../course/kit/distortion';
import { fmt } from '../../course/kit/geom';

const GW = 300;
const GH = 210;
const CM = 73.5; // central meridian through the Sarwan Valley
const VALLEY = [73.535, 34.8];
const graticule = geoGraticule10();
const rad = Math.PI / 180;

function sampleDomain(d) {
  const pts = [];
  for (let i = 0; i <= 24; i++)
    for (let j = 0; j <= 24; j++) pts.push([d.lon0 + ((d.lon1 - d.lon0) * i) / 24, d.lat0 + ((d.lat1 - d.lat0) * j) / 24]);
  return { type: 'MultiPoint', coordinates: pts };
}

function build(surface, contact, p1, p2, offKm) {
  let proj;
  let dom;
  let std = [];
  let ref;
  if (surface === 'cylinder') {
    proj = geoMercator();
    dom = { lon0: -180, lon1: 180, lat0: -80, lat1: 80 };
    const s = contact === 'tangent' ? 0 : p1;
    ref = [0, s];
    std = s === 0 ? [[0]] : [[s], [-s]];
    std = std.map(([lat]) => ({ type: 'LineString', coordinates: Array.from({ length: 73 }, (_, k) => [-180 + k * 5, lat]) }));
  } else if (surface === 'transverse') {
    proj = geoTransverseMercator().rotate([-CM, 0]);
    dom = { lon0: CM - 40, lon1: CM + 40, lat0: -80, lat1: 80 };
    const off = contact === 'tangent' ? 0 : offKm / 111.32;
    ref = [CM + off, 0];
    if (off === 0) std = [{ type: 'LineString', coordinates: Array.from({ length: 33 }, (_, k) => [CM, -80 + k * 5]) }];
    else {
      const s = Math.sin(off * rad);
      for (const sign of [1, -1]) {
        const coords = [];
        for (let lat = -85; lat <= 85; lat += 1) {
          const v = s / Math.cos(lat * rad);
          if (v <= 1) coords.push([CM + sign * Math.asin(v) / rad, lat]);
        }
        std.push({ type: 'LineString', coordinates: coords });
      }
    }
  } else if (surface === 'cone') {
    const a = contact === 'tangent' ? p1 : Math.min(p1, p2);
    const b = contact === 'tangent' ? p1 : Math.max(p1, p2);
    proj = geoConicConformal().rotate([-CM, 0]).parallels([a, b === a ? a + 1e-6 : b]);
    dom = { lon0: CM - 80, lon1: CM + 80, lat0: 0, lat1: 80 };
    ref = [CM, a];
    std = [...new Set([a, b])].map((lat) => ({ type: 'LineString', coordinates: Array.from({ length: 33 }, (_, k) => [CM - 80 + k * 5, lat]) }));
  } else {
    proj = geoStereographic().rotate([-CM, -90]).clipAngle(62);
    dom = { lon0: -180, lon1: 180, lat0: 30, lat1: 90 };
    const s = contact === 'tangent' ? 89.999 : p1;
    ref = [0, s];
    std = contact === 'tangent' ? [{ type: 'Point', coordinates: [0, 90] }] : [{ type: 'LineString', coordinates: Array.from({ length: 73 }, (_, k) => [-180 + k * 5, s]) }];
  }
  proj.fitExtent(
    [
      [4, 4],
      [GW - 4, GH - 4],
    ],
    sampleDomain(dom),
  );
  const S0 = tissot(proj, ref[0], ref[1]).a;
  const inDom = (lon, lat) => {
    if (lat < dom.lat0 || lat > dom.lat1) return false;
    if (dom.lon1 - dom.lon0 < 360) {
      const d = ((((lon - (dom.lon0 + dom.lon1) / 2) + 540) % 360) + 360) % 360 - 180;
      if (Math.abs(d) > (dom.lon1 - dom.lon0) / 2) return false;
    }
    return true;
  };
  const k = new Float32Array(GW * GH).fill(NaN);
  let inside = 0;
  let near = 0;
  let kmin = Infinity;
  let kmax = -Infinity;
  for (let r = 0; r < GH; r++)
    for (let c = 0; c < GW; c++) {
      const ll = proj.invert([c + 0.5, r + 0.5]);
      if (!ll || !inDom(ll[0], ll[1])) continue;
      const t = tissot(proj, ll[0], ll[1]);
      if (!t) continue;
      const v = t.a / S0;
      k[r * GW + c] = v;
      inside++;
      if (Math.abs(v - 1) < 0.01) near++;
      kmin = Math.min(kmin, v);
      kmax = Math.max(kmax, v);
    }
  const kValley = inDom(VALLEY[0], VALLEY[1]) ? tissot(proj, VALLEY[0], VALLEY[1]).a / S0 : null;
  return { proj, path: geoPath(proj), k, std, share: inside ? near / inside : 0, kmin, kmax, kValley, S0 };
}

function kColor(v) {
  if (Number.isNaN(v)) return [246, 244, 238];
  const t = Math.max(-1, Math.min(1, Math.log2(v) / 0.6));
  if (Math.abs(v - 1) < 0.01) return [255, 255, 255];
  if (t > 0) return [255 - 25 * t, 245 - 170 * t, 240 - 190 * t];
  return [240 + 190 * t, 245 + 140 * t, 255 + 20 * t];
}

export default function DevelopableSurfaces() {
  const [surface, setSurface] = useState('cylinder');
  const [contact, setContact] = useState('tangent');
  const [cylLat, setCylLat] = useState(30);
  const [coneA, setConeA] = useState(25);
  const [coneB, setConeB] = useState(45);
  const [planeLat, setPlaneLat] = useState(75);
  const [offKm, setOffKm] = useState(180);
  const [hover, setHover] = useState(null);

  const p1 = surface === 'cylinder' ? cylLat : surface === 'cone' ? coneA : planeLat;
  const m = useMemo(() => build(surface, contact, p1, coneB, offKm), [surface, contact, p1, coneB, offKm]);

  const pct = (v) => `${v >= 1 ? '+' : ''}${fmt((v - 1) * 100, v > 1.2 || v < 0.8 ? 0 : 2)} %`;

  return (
    <Lab
      aside={
        <>
          <Panel title="Surface">
            <Segmented
              options={[
                { value: 'cylinder', label: 'Cylinder' },
                { value: 'transverse', label: 'Cylinder on its side' },
                { value: 'cone', label: 'Cone' },
                { value: 'plane', label: 'Plane' },
              ]}
              value={surface}
              onChange={setSurface}
              wrap
            />
            <Segmented options={[{ value: 'tangent', label: 'Tangent (touches)' }, { value: 'secant', label: 'Secant (cuts)' }]} value={contact} onChange={setContact} />
            {surface === 'cylinder' && contact === 'secant' && <Slider label="Standard parallels" value={cylLat} min={5} max={60} step={1} onChange={setCylLat} format={(v) => `${v}° N and S`} />}
            {surface === 'cone' && <Slider label={contact === 'tangent' ? 'Standard parallel' : 'First standard parallel'} value={coneA} min={5} max={70} step={1} onChange={setConeA} format={(v) => `${v}° N`} />}
            {surface === 'cone' && contact === 'secant' && <Slider label="Second standard parallel" value={coneB} min={5} max={75} step={1} onChange={setConeB} format={(v) => `${v}° N`} />}
            {surface === 'plane' && contact === 'secant' && <Slider label="Standard parallel" value={planeLat} min={50} max={89} step={1} onChange={setPlaneLat} format={(v) => `${v}° N`} />}
            {surface === 'transverse' && contact === 'secant' && <Slider label="Lines of true scale from the central meridian" value={offKm} min={20} max={800} step={10} onChange={setOffKm} format={(v) => `${v} km`} />}
          </Panel>
          <Figure caption="Side view. Red marks where the surface meets the globe.">
            <SideView surface={surface} contact={contact} p1={p1} p2={coneB} offKm={offKm} />
          </Figure>
          <Panel title="Scale on this map">
            <StatGrid>
              <Stat label="Sarwan Valley" value={m.kValley == null ? 'off map' : pct(m.kValley)} tone="accent" />
              <Stat label="Within 1 % of true" value={`${fmt(m.share * 100, 0)} %`} hint="of the map shown" />
              <Stat label="Most squeezed" value={pct(m.kmin)} />
              <Stat label="Most stretched" value={pct(m.kmax)} />
            </StatGrid>
            {hover && (
              <div className="text-sm text-stone-700 font-mono">
                {fmt(hover.lat, 1)}°, {fmt(hover.lon, 1)}°: {pct(hover.k)}
              </div>
            )}
          </Panel>
        </>
      }
    >
      <Figure caption="Colour shows the scale factor: white within 1 % of true, blue too small, red too large. Red lines are the standard lines.">
        <RasterCanvas
          w={GW}
          h={GH}
          color={(i) => kColor(m.k[i])}
          deps={[m]}
          onHover={(c, r, x, y) => {
            if (c == null) return setHover(null);
            const v = m.k[r * GW + c];
            const ll = m.proj.invert([x, y]);
            setHover(Number.isNaN(v) || !ll ? null : { lon: ll[0], lat: ll[1], k: v });
          }}
        >
          <g pointerEvents="none">
            <path d={m.path(graticule)} fill="none" stroke="rgba(28,42,51,0.18)" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
            <path d={m.path(land)} fill="rgba(28,42,51,0.08)" stroke="rgba(28,42,51,0.55)" strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
            {m.std.map((g, i) =>
              g.type === 'Point' ? (
                <circle key={i} cx={m.proj(g.coordinates)[0]} cy={m.proj(g.coordinates)[1]} r={2} fill="#dc2626" />
              ) : (
                <path key={i} d={m.path(g)} fill="none" stroke="#dc2626" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              ),
            )}
            {m.kValley != null && <circle cx={m.proj(VALLEY)[0]} cy={m.proj(VALLEY)[1]} r={1.8} fill="#0f766e" stroke="#fff" strokeWidth={0.6} />}
          </g>
        </RasterCanvas>
      </Figure>
    </Lab>
  );
}

function SideView({ surface, contact, p1, p2, offKm }) {
  const cx = 120;
  const cy = 115;
  const r = 62;
  const red = '#dc2626';
  const surf = { fill: 'rgba(15,118,110,0.10)', stroke: '#0f766e', strokeWidth: 1.6 };
  let shape;
  let marks;
  if (surface === 'cylinder') {
    const x = contact === 'tangent' ? r : r * Math.cos(p1 * rad);
    shape = <rect x={cx - x} y={20} width={2 * x} height={190} {...surf} />;
    const ys = contact === 'tangent' ? [0] : [p1, -p1];
    marks = ys.map((lat) => <line key={lat} x1={cx - r * Math.cos(lat * rad)} x2={cx + r * Math.cos(lat * rad)} y1={cy - r * Math.sin(lat * rad)} y2={cy - r * Math.sin(lat * rad)} stroke={red} strokeWidth={2} strokeDasharray="3 2" />);
  } else if (surface === 'transverse') {
    const off = contact === 'tangent' ? 0 : Math.min(60, offKm / 111.32);
    const y = r * Math.cos(off * rad);
    shape = <rect x={20} y={cy - y} width={200} height={2 * y} {...surf} />;
    marks = (off === 0 ? [0] : [off, -off]).map((o) => <line key={o} x1={cx + r * Math.sin(o * rad)} x2={cx + r * Math.sin(o * rad)} y1={cy - r * Math.cos(o * rad)} y2={cy + r * Math.cos(o * rad)} stroke={red} strokeWidth={2} strokeDasharray="3 2" />);
  } else if (surface === 'cone') {
    const a = p1;
    const b = contact === 'tangent' ? p1 : p2;
    let apexY;
    let baseHalf;
    if (contact === 'tangent' || Math.abs(a - b) < 0.5) {
      // Tangent line at latitude a meets the axis at cy - r / sin(a)
      apexY = cy - r / Math.sin(Math.max(5, a) * rad);
      const px = r * Math.cos(a * rad);
      const py = cy - r * Math.sin(a * rad);
      baseHalf = px + ((210 - py) * px) / (py - apexY);
    } else {
      const x1 = r * Math.cos(a * rad);
      const y1 = cy - r * Math.sin(a * rad);
      const x2 = r * Math.cos(b * rad);
      const y2 = cy - r * Math.sin(b * rad);
      const slope = (y2 - y1) / (x2 - x1);
      apexY = y1 - slope * x1;
      baseHalf = (210 - apexY) / slope;
    }
    baseHalf = Math.min(115, Math.abs(baseHalf));
    shape = <path d={`M${cx},${Math.max(-400, apexY)} L${cx - baseHalf},210 L${cx + baseHalf},210 Z`} {...surf} />;
    marks = [...new Set([a, b])].map((lat) => <line key={lat} x1={cx - r * Math.cos(lat * rad)} x2={cx + r * Math.cos(lat * rad)} y1={cy - r * Math.sin(lat * rad)} y2={cy - r * Math.sin(lat * rad)} stroke={red} strokeWidth={2} strokeDasharray="3 2" />);
  } else {
    const y = contact === 'tangent' ? cy - r : cy - r * Math.sin(p1 * rad);
    shape = <rect x={20} y={y - 2} width={200} height={4} {...surf} />;
    const half = contact === 'tangent' ? 0 : r * Math.cos(p1 * rad);
    marks = half === 0 ? [<circle key="pt" cx={cx} cy={y} r={3.5} fill={red} />] : [<line key="ln" x1={cx - half} x2={cx + half} y1={y} y2={y} stroke={red} strokeWidth={3} />];
  }
  return (
    <svg viewBox="0 0 240 220" className="w-full block">
      <defs>
        <clipPath id="ds-clip">
          <rect width={240} height={220} />
        </clipPath>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="#eff6ff" stroke="#64748b" strokeWidth={1.2} />
      <line x1={cx - r} x2={cx + r} y1={cy} y2={cy} stroke="#94a3b8" strokeDasharray="2 3" />
      <g clipPath="url(#ds-clip)">{shape}</g>
      {marks}
    </svg>
  );
}
