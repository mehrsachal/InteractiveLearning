import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Callout, MiniTable, Button, CategoryLegend } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { N, CELL, LANDCOVER } from '../../course/studyArea';
import { fmt } from '../../course/kit/geom';
import { mulberry32 } from '../../course/kit/rng';
import { getScene, trueColourOf, SPECTRA, spectrumAt, bandMean, LANDSAT_BANDS, SENTINEL2_BANDS } from '../../course/imagery';

const TABS = [
  { value: 'spatial', label: 'Spatial' },
  { value: 'spectral', label: 'Spectral' },
  { value: 'radiometric', label: 'Radiometric' },
  { value: 'temporal', label: 'Temporal' },
];
const SENSORS = [
  { key: 'wv', name: 'WorldView-3', pixel: '0.31 m pan, 1.24 m colour', swath: '13 km', revisit: 'under 1 day*', bands: '8 visible and NIR, 8 SWIR' },
  { key: 's2', name: 'Sentinel-2', pixel: '10, 20 and 60 m', swath: '290 km', revisit: '5 days (2 satellites)', bands: '13' },
  { key: 'ls', name: 'Landsat 8 and 9', pixel: '15 m pan, 30 m, 100 m thermal', swath: '185 km', revisit: '16 days each, 8 together', bands: '11' },
  { key: 'mod', name: 'MODIS', pixel: '250, 500 and 1,000 m', swath: '2,330 km', revisit: '1 to 2 days', bands: '36' },
];
const FACTORS = [1, 2, 3, 5, 10];
const LC_HEX = LANDCOVER.map((c) => (c.code === 6 ? '#bae6fd' : c.color));

// ---------------------------------------------------------------- spatial
function aggregate(bands, ref, f) {
  const nb = Math.ceil(N / f);
  const id = new Int32Array(N * N);
  const blocks = [];
  for (let br = 0; br < nb; br++)
    for (let bc = 0; bc < nb; bc++) {
      const mix = new Array(LANDCOVER.length).fill(0);
      const sum = [0, 0, 0, 0, 0, 0];
      let n = 0;
      for (let r = br * f; r < Math.min(N, br * f + f); r++)
        for (let c = bc * f; c < Math.min(N, bc * f + f); c++) {
          const i = r * N + c;
          id[i] = blocks.length;
          mix[ref[i]]++;
          for (let b = 0; b < 6; b++) sum[b] += bands[b][i];
          n++;
        }
      const mean = sum.map((s) => s / n);
      blocks.push({ mix: mix.map((m) => m / n), mean, rgb: trueColourOf(mean[2], mean[1], mean[0]) });
    }
  const pure = blocks.filter((b) => Math.max(...b.mix) === 1).length;
  const mostly = blocks.filter((b) => Math.max(...b.mix) >= 0.75).length;
  const waterSeen = blocks.filter((b) => b.mix[0] >= 0.5).length * f * f;
  return { id, blocks, pure: pure / blocks.length, mostly: mostly / blocks.length, waterSeen };
}

// ---------------------------------------------------------------- spectral
const SPECTRAL = [
  { value: 'pan', label: 'Panchromatic', bands: [{ n: 'P', lo: 0.503, hi: 0.676 }] },
  { value: 'ls', label: 'Landsat 8', bands: LANDSAT_BANDS.filter((b) => b.n <= 7 || b.n === 9) },
  { value: 's2', label: 'Sentinel-2', bands: SENTINEL2_BANDS },
  { value: 'hyper', label: 'Hyperspectral', bands: Array.from({ length: 210 }, (_, j) => ({ n: j + 1, lo: 0.4 + j * 0.01, hi: 0.41 + j * 0.01 })) },
];
const SW = 640;
const SHt = 230;
const sx = (l) => 36 + ((l - 0.4) / 2.1) * (SW - 48);
const sy = (r) => 10 + (1 - r / 0.5) * (SHt - 40);

// ---------------------------------------------------------------- temporal
const DAYS = 365;
const g = (t, mu, sd) => Math.exp(-0.5 * ((t - mu) / sd) ** 2);
const ndviAt = (t) => 0.16 + 0.62 * g(t, 68, 24) + 0.56 * g(t, 232, 26) + 0.62 * g(t - 365, 68, 24);
const CLOUD = [0.35, 0.4, 0.4, 0.3, 0.2, 0.25, 0.6, 0.6, 0.3, 0.1, 0.15, 0.3];
const monthOf = (t) => Math.min(11, Math.floor(t / 30.42));
const REVISITS = [
  { value: 1, label: 'Daily (MODIS)' },
  { value: 5, label: '5 days (Sentinel-2)' },
  { value: 8, label: '8 days (Landsat 8 + 9)' },
  { value: 16, label: '16 days (one Landsat)' },
];
const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

function observe(revisit, seed) {
  const rand = mulberry32(seed);
  const offset = Math.floor(rand() * revisit);
  const obs = [];
  for (let t = offset; t < DAYS; t += revisit) {
    const clear = rand() > CLOUD[monthOf(t)];
    obs.push({ t, clear, v: ndviAt(t) + 0.015 * (rand() - 0.5) });
  }
  const clear = obs.filter((o) => o.clear);
  // straight-line reconstruction between clear views
  const recon = (t) => {
    if (!clear.length) return 0.16;
    if (t <= clear[0].t) return clear[0].v;
    if (t >= clear[clear.length - 1].t) return clear[clear.length - 1].v;
    let j = 1;
    while (clear[j].t < t) j++;
    const a = clear[j - 1];
    const b = clear[j];
    return a.v + ((t - a.t) / (b.t - a.t)) * (b.v - a.v);
  };
  let se = 0;
  for (let t = 0; t < DAYS; t++) se += (recon(t) - ndviAt(t)) ** 2;
  let gap = clear.length ? clear[0].t + (DAYS - clear[clear.length - 1].t) : DAYS;
  for (let j = 1; j < clear.length; j++) gap = Math.max(gap, clear[j].t - clear[j - 1].t);
  const peakSeen = (mu) => {
    const near = clear.filter((o) => Math.abs(o.t - mu) <= 12);
    return near.length > 0;
  };
  return { obs, clear, recon, rmse: Math.sqrt(se / DAYS), gap, wheat: peakSeen(68), maize: peakSeen(232) };
}

export default function SensorResolution() {
  const S = getScene();
  const [tab, setTab] = useState('spatial');
  const [f, setF] = useState(3);
  const [pick, setPick] = useState([58, 60]);
  const [sensor, setSensor] = useState('pan');
  const [mats, setMats] = useState([2, 4]);
  const [bits, setBits] = useState(6);
  const [revisit, setRevisit] = useState(16);
  const [year, setYear] = useState(1);

  const agg = useMemo(() => aggregate(S.bands, S.ref, f), [S, f]);
  const aggColor = useMemo(() => (i) => agg.blocks[agg.id[i]].rgb, [agg]);

  const blk = agg.blocks[agg.id[pick[1] * N + pick[0]]];

  // spectral
  const sens = SPECTRAL.find((s) => s.value === sensor);
  const diffs = sens.bands.map((b) => Math.abs(bandMean(mats[0], b.lo, b.hi) - bandMean(mats[1], b.lo, b.hi)));
  const best = Math.max(...diffs);
  const separating = diffs.filter((d) => d > 0.03).length;

  // radiometric
  const levels = 2 ** bits;
  const q = (x) => Math.round(x * (levels - 1)) / (levels - 1);
  const forestVals = useMemo(() => {
    const set = new Set();
    for (let i = 0; i < N * N; i++) if (S.ref[i] === 3) set.add(Math.round(S.bands[2][i] * (levels - 1)));
    return set.size;
  }, [S, levels]);
  const radColor = (i) => {
    const x = q(S.bands[2][i]);
    const t = Math.max(0, Math.min(1, x / 0.12));
    return [255 * t, 255 * t, 255 * t];
  };

  // temporal
  const ts = useMemo(() => observe(revisit, year * 97 + revisit), [revisit, year]);
  const TW = 640;
  const TH = 220;
  const tx = (t) => 36 + (t / DAYS) * (TW - 48);
  const tyy = (v) => 12 + (1 - v / 0.9) * (TH - 44);

  return (
    <Lab
      aside={
        <>
          <Panel title="Resolution">
            <Segmented options={TABS} value={tab} onChange={setTab} />
          </Panel>
          {tab === 'spatial' && (
            <Panel title="Pixel size">
              <Segmented options={FACTORS.map((x) => ({ value: x, label: `${x * CELL} m` }))} value={f} onChange={setF} wrap />
              <StatGrid>
                <Stat label="Pixels across the valley" value={Math.ceil(N / f)} hint={`${Math.ceil(N / f) ** 2} in all`} />
                <Stat label="Pure pixels" value={`${fmt(agg.pure * 100, 0)}%`} hint="one land cover only" tone={agg.pure < 0.5 ? 'bad' : 'neutral'} />
                <Stat label="Mostly one cover" value={`${fmt(agg.mostly * 100, 0)}%`} hint="75% or more" />
                <Stat label="Water area mapped" value={`${fmt((agg.waterSeen / 598) * 100, 0)}%`} hint="of the true water area, counting pixels at least half water" tone={agg.waterSeen / 598 < 0.6 ? 'bad' : 'neutral'} />
              </StatGrid>
            </Panel>
          )}
          {tab === 'spectral' && (
            <Panel title="Sensor and materials">
              <Segmented options={SPECTRAL.map(({ value, label }) => ({ value, label }))} value={sensor} onChange={setSensor} wrap />
              {[0, 1].map((k) => (
                <div key={k} className="space-y-1">
                  <div className="text-xs text-stone-500">Material {k + 1}</div>
                  <Segmented
                    options={[2, 3, 4, 5, 1].map((c) => ({ value: c, label: LANDCOVER[c].name }))}
                    value={mats[k]}
                    onChange={(c) => setMats(k ? [mats[0], c] : [c, mats[1]])}
                    wrap
                  />
                </div>
              ))}
              <StatGrid>
                <Stat label="Bands in this range" value={sens.bands.length} />
                <Stat label="Largest difference" value={fmt(best, 3)} hint="in reflectance, best band" tone={best < 0.03 ? 'bad' : 'good'} />
                <Stat label="Bands that tell them apart" value={separating} hint="differ by more than 0.03" />
              </StatGrid>
            </Panel>
          )}
          {tab === 'radiometric' && (
            <Panel title="Bits per pixel">
              <Slider label="Radiometric resolution" value={bits} min={1} max={12} step={1} onChange={(b) => setBits(Math.round(b))} format={(b) => `${Math.round(b)} bits`} />
              <StatGrid>
                <Stat label="Brightness levels" value={levels.toLocaleString()} />
                <Stat label="Smallest step" value={fmt(1 / (levels - 1), 4)} hint="in reflectance (0 to 1)" />
                <Stat label="Levels used by forest" value={forestVals} hint="in the red band" tone={forestVals < 6 ? 'bad' : 'neutral'} />
              </StatGrid>
              <div className="text-xs text-stone-500">Landsat 1 to 3 MSS: 6 bits. Landsat 5 TM: 8 bits. Landsat 8 OLI and Sentinel-2: 12 bits. Landsat 9 OLI-2: 14 bits.</div>
            </Panel>
          )}
          {tab === 'temporal' && (
            <Panel title="Revisit">
              <Segmented options={REVISITS} value={revisit} onChange={setRevisit} wrap />
              <Button onClick={() => setYear(year + 1)}>Another year of weather</Button>
              <StatGrid>
                <Stat label="Clear views" value={`${ts.clear.length} of ${ts.obs.length}`} />
                <Stat label="Longest gap" value={`${ts.gap} days`} tone={ts.gap > 45 ? 'bad' : 'neutral'} />
                <Stat label="Wheat peak seen" value={ts.wheat ? 'Yes' : 'No'} tone={ts.wheat ? 'good' : 'bad'} hint="a clear view within 12 days" />
                <Stat label="Maize peak seen" value={ts.maize ? 'Yes' : 'No'} tone={ts.maize ? 'good' : 'bad'} hint="in the cloudy monsoon" />
              </StatGrid>
            </Panel>
          )}
        </>
      }
    >
      {tab === 'spatial' && (
        <>
          <Figure caption={`The valley at ${f * CELL} m pixels: each pixel shows the average reflectance of the ground inside it. Click a pixel to see what it contains.`}>
            <ValleyMap color={aggColor} deps={[aggColor]} onCell={(c, r) => setPick([c, r])}>
              <rect x={Math.floor(pick[0] / f) * f} y={Math.floor(pick[1] / f) * f} width={f} height={f} fill="none" stroke="#facc15" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            </ValleyMap>
          </Figure>
          <div className="space-y-1">
            <div className="text-xs text-stone-600">What the outlined pixel contains</div>
            <div className="flex h-5 rounded-md overflow-hidden border border-stone-200">
              {blk.mix.map((m, c) => m > 0 && <div key={c} style={{ width: `${m * 100}%`, background: LC_HEX[c] }} title={`${LANDCOVER[c].name} ${fmt(m * 100, 0)}%`} />)}
            </div>
            <div className="text-xs text-stone-600">
              {blk.mix
                .map((m, c) => [m, c])
                .filter(([m]) => m > 0)
                .sort((a, b) => b[0] - a[0])
                .map(([m, c]) => `${LANDCOVER[c].name} ${fmt(m * 100, 0)}%`)
                .join(', ')}
            </div>
          </div>
          <MiniTable
            columns={[
              { key: 'name', label: 'Sensor' },
              { key: 'pixel', label: 'Pixel size' },
              { key: 'swath', label: 'Swath' },
              { key: 'revisit', label: 'Revisit' },
              { key: 'bands', label: 'Bands' },
            ]}
            rows={SENSORS.map((s) => ({ ...s, key: s.key }))}
          />
          <div className="text-[11px] text-stone-500">* by pointing the satellite sideways. The valley image in this course has 100 m pixels, so 100 m is the finest size here.</div>
          <Callout tone="info" title="Mixed pixels">
            A pixel records one value for everything inside it. Where land covers meet, that value is a mixture that matches none of them. Narrow features such as rivers and roads disappear first. Finer pixels need narrower swaths, more storage and usually a longer wait between images.
          </Callout>
        </>
      )}
      {tab === 'spectral' && (
        <>
          <Figure caption={`Thin lines: the two materials' spectra. Steps: what ${sens.label.toLowerCase()} records, one value per band (the average across the band).`}>
            <svg viewBox={`0 0 ${SW} ${SHt}`} className="w-full">
              {[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((r) => (
                <g key={r}>
                  <line x1={36} x2={SW - 12} y1={sy(r)} y2={sy(r)} stroke="#e7e5e4" />
                  <text x={30} y={sy(r) + 3} fontSize={10} textAnchor="end" fill="#78716c">
                    {r}
                  </text>
                </g>
              ))}
              {[0.5, 1, 1.5, 2, 2.5].map((l) => (
                <text key={l} x={sx(l)} y={SHt - 12} fontSize={10} textAnchor="middle" fill="#78716c">
                  {l} µm
                </text>
              ))}
              {mats.map((m, k) => {
                const pts = Array.from({ length: 211 }, (_, j) => 0.4 + j * 0.01);
                const col = k ? '#2563eb' : '#c2410c';
                return (
                  <g key={k}>
                    <path d={pts.map((l, j) => `${j ? 'L' : 'M'}${sx(l)},${sy(Math.min(0.5, spectrumAt(m, l)))}`).join('')} fill="none" stroke={col} strokeWidth={1} opacity={0.4} />
                    {sens.bands.map((b) => (
                      <line key={b.n} x1={sx(b.lo)} x2={Math.max(sx(b.hi), sx(b.lo) + 2)} y1={sy(Math.min(0.5, bandMean(m, b.lo, b.hi)))} y2={sy(Math.min(0.5, bandMean(m, b.lo, b.hi)))} stroke={col} strokeWidth={sens.value === 'hyper' ? 2 : 3.5} />
                    ))}
                  </g>
                );
              })}
            </svg>
            <CategoryLegend items={mats.map((m, k) => ({ label: LANDCOVER[m].name, color: k ? '#2563eb' : '#c2410c' }))} columns={2} />
          </Figure>
          <Callout tone="info" title="Spectral resolution">
            Spectral resolution is the number and width of the bands. A single wide panchromatic band averages away the differences between materials. Narrow bands placed at the red edge or in the shortwave infrared pick out differences in plant type, moisture and minerals. Hyperspectral sensors record hundreds of narrow bands, at the cost of much larger files.
          </Callout>
          {SPECTRA[mats[0]] && mats[0] === mats[1] && <Callout tone="warn">Pick two different materials to compare.</Callout>}
        </>
      )}
      {tab === 'radiometric' && (
        <>
          <Figure caption={`Red band stored with ${bits} bits (${levels.toLocaleString()} levels from 0 to 1), then stretched so that reflectance 0 to 0.12 fills black to white. Forest and water are dark in red light, so they suffer first.`}>
            <ValleyMap color={radColor} deps={[bits]} />
          </Figure>
          <Callout tone="info" title="Radiometric resolution">
            Each pixel is stored as a whole number. With n bits there are 2ⁿ possible values, so the step between them is 1 ÷ (2ⁿ − 1) of the full range. Dark surfaces use only the bottom few steps: at 6 bits, the whole forest in red light fits into a handful of grey levels and its detail turns into flat patches.
          </Callout>
        </>
      )}
      {tab === 'temporal' && (
        <>
          <Figure caption="A field with two crops a year: wheat peaking in early March and maize peaking in late August. Grey line: true greenness (NDVI). Dots: satellite passes, filled when clear, hollow when cloudy. Dashed line: the curve you would rebuild from the clear views.">
            <svg viewBox={`0 0 ${TW} ${TH}`} className="w-full">
              {CLOUD.map((p, m) => (
                <g key={m}>
                  <rect x={tx(m * 30.42)} y={12} width={tx(30.42) - tx(0)} height={TH - 44} fill="#94a3b8" opacity={p * 0.35} />
                  <text x={tx(m * 30.42 + 15)} y={TH - 16} fontSize={10} textAnchor="middle" fill="#78716c">
                    {MONTHS[m]}
                  </text>
                </g>
              ))}
              {[0, 0.2, 0.4, 0.6, 0.8].map((v) => (
                <text key={v} x={30} y={tyy(v) + 3} fontSize={10} textAnchor="end" fill="#78716c">
                  {v}
                </text>
              ))}
              <path d={Array.from({ length: DAYS }, (_, t) => `${t ? 'L' : 'M'}${tx(t)},${tyy(ndviAt(t))}`).join('')} fill="none" stroke="#a8a29e" strokeWidth={3} />
              <path d={Array.from({ length: DAYS }, (_, t) => `${t ? 'L' : 'M'}${tx(t)},${tyy(ts.recon(t))}`).join('')} fill="none" stroke="#15803d" strokeWidth={1.8} strokeDasharray="5 3" />
              {ts.obs.map((o) => (
                <circle key={o.t} cx={tx(o.t)} cy={o.clear ? tyy(o.v) : 16} r={revisit === 1 ? 1.6 : 3.2} fill={o.clear ? '#15803d' : '#fff'} stroke={o.clear ? 'none' : '#64748b'} />
              ))}
            </svg>
          </Figure>
          <StatGrid cols={2}>
            <Stat label="Error of the rebuilt curve" value={fmt(ts.rmse, 3)} hint="root mean square, NDVI units" tone={ts.rmse > 0.08 ? 'bad' : 'neutral'} />
            <Stat label="Shading" value="Cloud cover by month" hint="darker is cloudier; July and August are the monsoon" />
          </StatGrid>
          <Callout tone="info" title="Temporal resolution">
            Temporal resolution is how often a sensor images the same place. Crops, floods and snow change within weeks, and clouds hide many passes, so frequent revisits matter. Sensors that revisit daily, such as MODIS, do it with wide swaths and coarse pixels: one 250 m pixel would cover many small fields.
          </Callout>
        </>
      )}
    </Lab>
  );
}
