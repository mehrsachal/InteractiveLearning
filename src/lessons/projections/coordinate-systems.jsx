import { useMemo, useState } from 'react';
import { geoEquirectangular, geoPath, geoGraticule10 } from 'd3-geo';
import { Lab, Figure, Panel, Segmented, Stat, StatGrid, MiniTable, Callout } from '../../course/kit/ui';
import ValleyMap, { Rivers, Roads, Places } from '../../course/valley/ValleyMap';
import { getValley, toEN } from '../../course/studyArea';
import { land } from '../../course/kit/world';
import { fromUTM, toUTM } from '../../course/kit/utm';
import { haversine, vincenty } from '../../course/kit/geodesy';
import { fmt } from '../../course/kit/geom';

const R_WM = 6378137;
const rad = Math.PI / 180;
const webMerc = (lon, lat) => [R_WM * lon * rad, R_WM * Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2))];
const webMercInv = (x, y) => [x / R_WM / rad, (2 * Math.atan(Math.exp(y / R_WM)) - Math.PI / 2) / rad];
const grp = (v, d = 0) => Number(v).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });

const WW = 640;
const WH = 320;
const world = geoEquirectangular().fitExtent([[4, 4], [WW - 4, WH - 4]], { type: 'Sphere' });
const worldPath = geoPath(world);
const graticule = geoGraticule10();

function villagesLL() {
  return getValley().villages.map((v) => {
    const [e, n] = toEN([v.c, v.r]);
    const { lat, lon } = fromUTM(e, n, 43, 'N');
    return { ...v, e, n, lat, lon };
  });
}

const READS = {
  ll: [
    { value: 'right', label: 'EPSG:4326 (correct)' },
    { value: 'swap', label: 'Latitude and longitude swapped' },
    { value: 'asutm', label: 'No CRS: guessed UTM 43N metres' },
    { value: 'as3857', label: 'No CRS: guessed Web Mercator metres' },
  ],
  utm: [
    { value: 'right', label: 'EPSG:32643, UTM 43N (correct)' },
    { value: 'zone42', label: 'UTM zone 42N' },
    { value: 'south', label: 'UTM zone 43S' },
    { value: 'asdeg', label: 'No CRS: guessed degrees' },
  ],
};

function interpret(v, stored, read) {
  if (stored === 'll') {
    const x = v.lon;
    const y = v.lat;
    if (read === 'right') return [x, y];
    if (read === 'swap') return [y, x];
    if (read === 'asutm') {
      const p = fromUTM(x, y, 43, 'N');
      return [p.lon, p.lat];
    }
    return webMercInv(x, y);
  }
  if (read === 'right') return [v.lon, v.lat];
  if (read === 'zone42') {
    const p = fromUTM(v.e, v.n, 42, 'N');
    return [p.lon, p.lat];
  }
  if (read === 'south') {
    const p = fromUTM(v.e, v.n, 43, 'S');
    return [p.lon, p.lat];
  }
  return null; // millions of degrees: rejected
}

export default function CoordinateSystems() {
  const vs = useMemo(() => villagesLL(), []);
  const [stored, setStored] = useState('ll');
  const [read, setRead] = useState('swap');
  const [pair, setPair] = useState([1, 5]);
  const [next, setNext] = useState(0);

  const town = vs[0];
  const landed = interpret(town, stored, read);
  const offKm = landed ? haversine([town.lon, town.lat], landed) / 1000 : null;
  const truthXY = world([town.lon, town.lat]);

  const A = vs.find((v) => v.id === pair[0]);
  const B = vs.find((v) => v.id === pair[1]);
  const geo = vincenty([A.lon, A.lat], [B.lon, B.lat]).distance;
  const utmD = Math.hypot(A.e - B.e, A.n - B.n);
  const wa = webMerc(A.lon, A.lat);
  const wb = webMerc(B.lon, B.lat);
  const wmD = Math.hypot(wa[0] - wb[0], wa[1] - wb[1]);
  const degD = Math.hypot(A.lon - B.lon, A.lat - B.lat);
  const k = toUTM((A.lat + B.lat) / 2, (A.lon + B.lon) / 2).k;

  const pct = (d) => `${d >= geo ? '+' : ''}${fmt(((d - geo) / geo) * 100, 3)} %`;

  return (
    <Lab
      aside={
        <>
          <Panel title="Sarwan town in three CRSs">
            <MiniTable
              columns={[
                { key: 'crs', label: 'CRS' },
                { key: 'x', label: 'x', align: 'right' },
                { key: 'y', label: 'y', align: 'right' },
              ]}
              rows={[
                { crs: 'EPSG:4326 (°)', x: fmt(town.lon, 5), y: fmt(town.lat, 5) },
                { crs: 'EPSG:32643 (m)', x: grp(town.e), y: grp(town.n) },
                { crs: 'EPSG:3857 (m)', x: grp(webMerc(town.lon, town.lat)[0]), y: grp(webMerc(town.lon, town.lat)[1]) },
              ]}
            />
            <div className="text-xs text-stone-500">x is longitude or easting; y is latitude or northing.</div>
          </Panel>
          <Panel title="The village layer is stored as">
            <Segmented
              options={[
                { value: 'll', label: 'Longitude, latitude' },
                { value: 'utm', label: 'UTM easting, northing' },
              ]}
              value={stored}
              onChange={(v) => {
                setStored(v);
                setRead(v === 'll' ? 'swap' : 'zone42');
              }}
            />
            <div className="text-sm text-stone-600 pt-1">and the software reads it as</div>
            <Segmented options={READS[stored]} value={read} onChange={setRead} wrap />
          </Panel>
          {landed ? (
            <StatGrid>
              <Stat label="Lands at" value={`${fmt(Math.abs(landed[1]), 2)}° ${landed[1] >= 0 ? 'N' : 'S'}`} hint={`${fmt(Math.abs(landed[0]), 2)}° ${landed[0] >= 0 ? 'E' : 'W'}`} />
              <Stat label="Off by" value={offKm < 0.01 ? '0 km' : `${grp(offKm)} km`} tone={offKm < 0.01 ? 'good' : 'bad'} />
            </StatGrid>
          ) : (
            <Callout tone="bad">Rejected: values in the millions are not valid degrees, so the software refuses to draw the layer or puts it nowhere.</Callout>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <Figure caption="Star: where the valley really is. Red: where the layer is drawn with this setting.">
          <svg viewBox={`0 0 ${WW} ${WH}`} className="w-full block">
            <path d={worldPath({ type: 'Sphere' })} fill="#e0f2fe" />
            <path d={worldPath(graticule)} fill="none" stroke="#bae6fd" strokeWidth={0.6} />
            <path d={worldPath(land)} fill="#f5f0e1" stroke="#c9bfa5" strokeWidth={0.5} />
            {landed && offKm > 1 && (
              <path d={worldPath({ type: 'LineString', coordinates: [[town.lon, town.lat], landed] })} fill="none" stroke="#dc2626" strokeWidth={1.4} strokeDasharray="4 3" />
            )}
            <path d={`M${truthXY[0]},${truthXY[1] - 7} l2,5 5,0 -4,3 1.5,5 -4.5,-3 -4.5,3 1.5,-5 -4,-3 5,0z`} fill="#0f766e" stroke="#fff" strokeWidth={0.8} />
            {landed && (
              <g>
                {vs.map((v) => {
                  const p = interpret(v, stored, read);
                  const xy = world(p);
                  return <circle key={v.id} cx={xy[0]} cy={xy[1]} r={3} fill="#dc2626" stroke="#fff" strokeWidth={0.8} />;
                })}
              </g>
            )}
          </svg>
        </Figure>
        <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 items-start">
          <Figure caption="Click two villages to measure between them.">
            <ValleyMap base="relief" maxWidth={420}>
              <Rivers />
              <Roads />
              <line x1={A.c} y1={A.r} x2={B.c} y2={B.r} stroke="#dc2626" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              <Places
                labels
                highlight={pair[next === 0 ? 1 : 0]}
                onPick={(p) => {
                  setPair((pr) => (next === 0 ? [p.id, pr[1]] : [pr[0], p.id]));
                  setNext((n) => 1 - n);
                }}
              />
            </ValleyMap>
          </Figure>
          <Panel title={`${A.name} to ${B.name}`}>
            <MiniTable
              columns={[
                { key: 'how', label: 'Measured in' },
                { key: 'd', label: 'Distance', align: 'right' },
                { key: 'err', label: 'Error', align: 'right' },
              ]}
              rows={[
                { how: 'Ellipsoid (geodesic, true)', d: `${grp(geo, 1)} m`, err: '' },
                { how: 'UTM 43N grid', d: `${grp(utmD, 1)} m`, err: pct(utmD) },
                { how: 'Web Mercator', d: `${grp(wmD, 1)} m`, err: pct(wmD) },
                { how: 'Raw degrees', d: `${fmt(degD, 4)}°`, err: 'not a distance' },
              ]}
            />
            <div className="text-sm text-stone-600 leading-relaxed">
              UTM scale here is {fmt(k, 5)}, so grid distances run {fmt((1 - k) * 1e5 / 1000, 0)} cm per km short. Web Mercator stretches everything at this latitude by 1 / cos {fmt(A.lat, 1)}° ≈ {fmt(1 / Math.cos(A.lat * rad), 3)}.
            </div>
          </Panel>
        </div>
      </div>
    </Lab>
  );
}
