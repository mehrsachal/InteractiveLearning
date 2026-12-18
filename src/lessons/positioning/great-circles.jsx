import { useMemo, useState } from 'react';
import { geoMercator, geoEquirectangular, geoPath, geoGraticule10, geoInterpolate } from 'd3-geo';
import { Lab, Figure, Panel, Segmented, Stat, StatGrid, Button, CategoryLegend } from '../../course/kit/ui';
import Globe from '../../course/kit/Globe';
import { land } from '../../course/kit/world';
import { haversine, vincenty, rhumb, rhumbPoints, initialBearing, compass } from '../../course/kit/geodesy';
import { fmt } from '../../course/kit/geom';

const GC = '#0f766e';
const RH = '#d97706';

const PAIRS = [
  { name: 'Islamabad → New York', a: { name: 'Islamabad', p: [73.0479, 33.6844] }, b: { name: 'New York', p: [-74.006, 40.7128] } },
  { name: 'London → Tokyo', a: { name: 'London', p: [-0.1278, 51.5074] }, b: { name: 'Tokyo', p: [139.6503, 35.6762] } },
  { name: 'Karachi → Sydney', a: { name: 'Karachi', p: [67.0011, 24.8607] }, b: { name: 'Sydney', p: [151.2093, -33.8688] } },
  { name: 'Lisbon → Rio', a: { name: 'Lisbon', p: [-9.1393, 38.7223] }, b: { name: 'Rio de Janeiro', p: [-43.1729, -22.9068] } },
  { name: 'Quito → Nairobi', a: { name: 'Quito', p: [-78.4678, -0.1807] }, b: { name: 'Nairobi', p: [36.8219, -1.2921] } },
];

const graticule = geoGraticule10();

function midView(a, b) {
  const m = geoInterpolate(a, b)(0.5);
  return [-m[0], -m[1] * 0.8, 0];
}

export default function GreatCircles() {
  const [A, setA] = useState(PAIRS[0].a);
  const [B, setB] = useState(PAIRS[0].b);
  const [rot, setRot] = useState(midView(PAIRS[0].a.p, PAIRS[0].b.p));
  const [next, setNext] = useState('B');
  const [flat, setFlat] = useState('mercator');

  const r = useMemo(() => {
    const gcLine = { type: 'LineString', coordinates: [A.p, B.p] };
    const rh = rhumb(A.p, B.p);
    const rhLine = { type: 'LineString', coordinates: rhumbPoints(A.p, B.p, 240) };
    const hav = haversine(A.p, B.p);
    const vin = vincenty(A.p, B.p);
    const brg = initialBearing(A.p, B.p);
    // Highest latitude reached along the great-circle arc (sampled).
    const interp = geoInterpolate(A.p, B.p);
    let maxLat = -90;
    let minLat = 90;
    for (let i = 0; i <= 200; i++) {
      const [, la] = interp(i / 200);
      maxLat = Math.max(maxLat, la);
      minLat = Math.min(minLat, la);
    }
    return { gcLine, rhLine, rh, hav, vin, brg, maxLat, minLat };
  }, [A, B]);

  const pick = (p) => {
    const pt = { name: `${fmt(p[1], 2)}°, ${fmt(p[0], 2)}°`, p };
    if (next === 'A') {
      setA(pt);
      setNext('B');
    } else {
      setB(pt);
      setNext('A');
    }
  };

  const choose = (pair) => {
    setA(pair.a);
    setB(pair.b);
    setRot(midView(pair.a.p, pair.b.p));
    setNext('B');
  };

  const extra = r.rh.distance - r.hav;
  const extraPct = r.hav > 0 ? (100 * extra) / r.hav : 0;
  const poleward = Math.abs(r.maxLat) > Math.abs(r.minLat) ? r.maxLat : r.minLat;

  return (
    <Lab
      aside={
        <>
          <Panel title="Pick a route">
            <div className="flex flex-wrap gap-1.5">
              {PAIRS.map((p) => (
                <Button key={p.name} onClick={() => choose(p)}>
                  {p.name}
                </Button>
              ))}
            </div>
            <div className="text-sm text-stone-600 pt-1">Or click the globe to move a point. Next click moves:</div>
            <Segmented options={[{ value: 'A', label: `A: ${A.name}` }, { value: 'B', label: `B: ${B.name}` }]} value={next} onChange={setNext} wrap />
          </Panel>
          <Panel title="Distance">
            <StatGrid>
              <Stat label="Great circle (sphere)" value={`${fmt(r.hav / 1000, 0)} km`} tone="accent" />
              <Stat label="Rhumb line" value={`${fmt(r.rh.distance / 1000, 0)} km`} tone="warn" hint={extra > 500 ? `+${fmt(extraPct, 1)} %` : `+${fmt(extra / 1000, 0)} km`} />
              <Stat label="Geodesic (WGS 84 ellipsoid)" value={r.vin ? `${fmt(r.vin.distance / 1000, 0)} km` : 'n/a'} hint={r.vin ? `sphere is off by ${fmt(Math.abs(r.vin.distance - r.hav) / 1000, 1)} km` : 'points nearly opposite'} />
              <Stat label="Furthest from equator" value={`${fmt(Math.abs(poleward), 1)}° ${poleward >= 0 ? 'N' : 'S'}`} hint="on the great circle" />
            </StatGrid>
          </Panel>
          <Panel title="Which way to set off">
            <StatGrid>
              <Stat label="Great circle start" value={`${fmt(r.brg, 0)}°`} hint={`${compass(r.brg)}, then keeps changing`} tone="accent" />
              <Stat label="Rhumb line" value={`${fmt(r.rh.bearing, 0)}°`} hint={`${compass(r.rh.bearing)} the whole way`} tone="warn" />
            </StatGrid>
          </Panel>
          <CategoryLegend
            items={[
              { color: GC, label: 'Great circle: shortest, changing bearing' },
              { color: RH, label: 'Rhumb line: constant bearing, longer' },
            ]}
          />
        </>
      }
    >
      <div className="grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-4 items-start">
        <Figure caption="Drag to spin. Click to move the next point.">
          <Globe rotate={rot} onRotate={setRot} onPick={pick} size={360}>
            {(proj, path) => <Routes proj={proj} path={path} r={r} A={A} B={B} />}
          </Globe>
        </Figure>
        <Figure caption={flat === 'mercator' ? 'Mercator: the rhumb line is straight, the shortest route is curved.' : 'Plate carrée: neither route is straight, and neither map shows true distance.'}>
          <div className="px-3 pt-3">
            <Segmented options={[{ value: 'mercator', label: 'Mercator' }, { value: 'plate', label: 'Plate carrée' }]} value={flat} onChange={setFlat} />
          </div>
          <FlatMap kind={flat} r={r} A={A} B={B} />
        </Figure>
      </div>
    </Lab>
  );
}

function Routes({ proj, path, r, A, B }) {
  return (
    <g pointerEvents="none">
      <path d={path(r.rhLine)} fill="none" stroke={RH} strokeWidth={2.2} strokeDasharray="6 4" />
      <path d={path(r.gcLine)} fill="none" stroke={GC} strokeWidth={2.6} />
      {[A, B].map((pt, i) => {
        const vis = path({ type: 'Point', coordinates: pt.p });
        const xy = proj(pt.p);
        if (!vis || !xy) return null;
        return (
          <g key={i} transform={`translate(${xy[0]} ${xy[1]})`}>
            <circle r={4.5} fill="#1c2a33" stroke="#fff" strokeWidth={1.5} />
            <text x={7} y={-6} fontSize={11} fontWeight={700} fill="#1c2a33" stroke="#fff" strokeWidth={3} paintOrder="stroke" style={{ fontFamily: 'Inter, sans-serif' }}>
              {i === 0 ? 'A' : 'B'}
            </text>
          </g>
        );
      })}
    </g>
  );
}

const FW = 560;
const FH = 400;

function FlatMap({ kind, r, A, B }) {
  const { proj, path } = useMemo(() => {
    const p =
      kind === 'mercator'
        ? geoMercator().scale(FW / (2 * Math.PI)).translate([FW / 2, FH / 2 + 30]).clipExtent([[0, 0], [FW, FH]])
        : geoEquirectangular().scale(FW / (2 * Math.PI)).translate([FW / 2, FH / 2]).clipExtent([[0, 0], [FW, FH]]);
    return { proj: p, path: geoPath(p) };
  }, [kind]);
  const h = kind === 'mercator' ? FH : FW / 2 + 20;
  return (
    <svg viewBox={`0 0 ${FW} ${h}`} className="w-full block">
      <rect width={FW} height={h} fill="#e0f2fe" />
      <path d={path(graticule)} fill="none" stroke="#bae6fd" strokeWidth={0.7} />
      <path d={path(land)} fill="#f5f0e1" stroke="#c9bfa5" strokeWidth={0.5} />
      <Routes proj={proj} path={path} r={r} A={A} B={B} />
    </svg>
  );
}
