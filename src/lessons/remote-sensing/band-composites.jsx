import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Callout, MiniTable } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { N, LANDCOVER } from '../../course/studyArea';
import { fmt } from '../../course/kit/geom';
import { getScene, IMAGE_BANDS, stretchLimits, compositeColor } from '../../course/imagery';

// Band indices in the scene: 0 blue (L2), 1 green (L3), 2 red (L4), 3 NIR (L5), 4 SWIR1 (L6), 5 SWIR2 (L7).
const PRESETS = [
  {
    value: 'natural',
    label: 'Natural colour 4-3-2',
    rgb: [2, 1, 0],
    note: 'Red, green and blue bands in the red, green and blue channels: what your eyes would see. Forest is dark green, water dark blue, snow white. Vegetation types are hard to tell apart.',
  },
  {
    value: 'cir',
    label: 'Colour infrared 5-4-3',
    rgb: [3, 2, 1],
    note: 'Near infrared goes into the red channel. Healthy plants reflect near infrared strongly, so they show red; the more vigorous, the brighter. Water absorbs near infrared and turns black. This is the classic false-colour of aerial photography.',
  },
  {
    value: 'swir',
    label: 'Shortwave infrared 7-6-4',
    rgb: [5, 4, 2],
    note: 'Two shortwave infrared bands and red. Vegetation shows green, bare rock yellow to brown and water black. Snow turns deep blue because it absorbs shortwave infrared while cloud does not, which makes this composite good for telling snow from cloud.',
  },
  {
    value: 'agri',
    label: 'Agriculture 6-5-2',
    rgb: [4, 3, 0],
    note: 'Shortwave infrared 1, near infrared and blue. Crops and forest show green, in shades that follow vigour and moisture; bare rock and dry grass show orange to red, water black and snow cyan.',
  },
  { value: 'custom', label: 'Your own', rgb: null, note: 'Pick any band for each channel. Bands with different spectral behaviour give the most colourful, most informative composites.' },
];
const CH = [
  { name: 'Red', color: '#dc2626' },
  { name: 'Green', color: '#16a34a' },
  { name: 'Blue', color: '#2563eb' },
];
const BAND_OPTS = IMAGE_BANDS.map((b) => ({ value: b.k, label: String(b.landsat) }));

function Histogram({ data, lim, color }) {
  const BINS = 60;
  const HW = 280;
  const HH = 46;
  const max = 0.6;
  const counts = new Array(BINS).fill(0);
  for (const x of data) counts[Math.min(BINS - 1, Math.floor((Math.min(x, max - 1e-6) / max) * BINS))]++;
  const peak = Math.max(...counts);
  const bx = (x) => (Math.min(x, max) / max) * HW;
  return (
    <svg viewBox={`0 0 ${HW} ${HH + 12}`} className="w-full">
      {counts.map((c, k) => (
        <rect key={k} x={(k / BINS) * HW} y={HH - (Math.sqrt(c) / Math.sqrt(peak)) * HH} width={HW / BINS - 0.5} height={(Math.sqrt(c) / Math.sqrt(peak)) * HH} fill={color} opacity={0.55} />
      ))}
      <rect x={bx(lim[0])} y={0} width={Math.max(1, bx(lim[1]) - bx(lim[0]))} height={HH} fill={color} opacity={0.08} />
      <line x1={bx(lim[0])} x2={bx(lim[0])} y1={0} y2={HH} stroke="#1c1917" strokeWidth={1.5} />
      <line x1={bx(lim[1])} x2={bx(lim[1])} y1={0} y2={HH} stroke="#1c1917" strokeWidth={1.5} />
      {[0, 0.2, 0.4, 0.6].map((t) => (
        <text key={t} x={bx(t)} y={HH + 10} fontSize={8} textAnchor={t === 0 ? 'start' : t === 0.6 ? 'end' : 'middle'} fill="#78716c">
          {t === 0.6 ? '0.6+' : t}
        </text>
      ))}
    </svg>
  );
}

export default function BandComposites() {
  const S = getScene();
  const [preset, setPreset] = useState('cir');
  const [custom, setCustom] = useState([4, 3, 2]);
  const [stretch, setStretch] = useState('clip');
  const [clip, setClip] = useState(2);
  const [pick, setPick] = useState([46, 64]);

  const p = PRESETS.find((x) => x.value === preset);
  const rgb = p.rgb || custom;
  const lims = useMemo(
    () =>
      rgb.map((b) => {
        if (stretch === 'none') return [0, 1];
        if (stretch === 'minmax') return stretchLimits(S.bands[b], 0);
        return stretchLimits(S.bands[b], clip);
      }),
    [S, rgb, stretch, clip],
  );
  const color = useMemo(() => compositeColor(S.bands, rgb, lims), [S, rgb, lims]);

  const i = pick[1] * N + pick[0];
  const shown = color(i);
  const rows = rgb.map((b, k) => ({
    key: k,
    ch: CH[k].name,
    band: `${IMAGE_BANDS[b].landsat}, ${IMAGE_BANDS[b].name.toLowerCase()}`,
    refl: fmt(S.bands[b][i], 3),
    shown: shown[k],
  }));
  const usedRange = lims.map(([lo, hi]) => hi - lo);

  return (
    <Lab
      aside={
        <>
          <Panel title="Composite">
            <Segmented options={PRESETS.map(({ value, label }) => ({ value, label }))} value={preset} onChange={setPreset} wrap />
            {preset === 'custom' &&
              CH.map((ch, k) => (
                <div key={ch.name} className="space-y-1">
                  <div className="text-xs font-semibold" style={{ color: ch.color }}>
                    {ch.name} channel: Landsat band
                  </div>
                  <Segmented
                    options={BAND_OPTS}
                    value={custom[k]}
                    onChange={(b) => {
                      const next = custom.slice();
                      next[k] = b;
                      setCustom(next);
                    }}
                  />
                </div>
              ))}
          </Panel>
          <Panel title="Contrast stretch">
            <Segmented
              options={[
                { value: 'none', label: 'None (0 to 1)' },
                { value: 'minmax', label: 'Minimum to maximum' },
                { value: 'clip', label: 'Percent clip' },
              ]}
              value={stretch}
              onChange={setStretch}
              wrap
            />
            {stretch === 'clip' && <Slider label="Clip at each end" value={clip} min={0.5} max={10} step={0.5} onChange={setClip} format={(x) => `${fmt(x, 1)}%`} />}
            {rgb.map((b, k) => (
              <div key={k}>
                <div className="text-[11px] text-stone-500">
                  {CH[k].name} channel, band {IMAGE_BANDS[b].landsat}: {fmt(lims[k][0], 3)} to {fmt(lims[k][1], 3)} shown as 0 to 255
                </div>
                <Histogram data={S.bands[b]} lim={lims[k]} color={CH[k].color} />
              </div>
            ))}
          </Panel>
        </>
      }
    >
      <Figure caption={`${p.label}. Click a pixel to see how its band values become a screen colour.`}>
        <ValleyMap color={color} deps={[color]} onCell={(c, r) => setPick([c, r])}>
          <rect x={pick[0] - 1} y={pick[1] - 1} width={3} height={3} fill="none" stroke="#facc15" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </ValleyMap>
      </Figure>
      <Callout tone="info" title="Reading this composite">
        {p.note}
      </Callout>
      <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-start">
        <MiniTable
          columns={[
            { key: 'ch', label: 'Channel' },
            { key: 'band', label: 'Band' },
            { key: 'refl', label: 'Reflectance', align: 'right' },
            { key: 'shown', label: 'Screen value', align: 'right' },
          ]}
          rows={rows}
        />
        <StatGrid cols={1}>
          <Stat label="Pixel's land cover" value={LANDCOVER[S.ref[i]].name} hint="from the reference map" />
          <div className="flex items-center gap-2 text-xs text-stone-600">
            <span className="w-8 h-8 rounded-md border border-black/10" style={{ background: `rgb(${shown.join(',')})` }} />
            shown as rgb({shown.join(', ')})
          </div>
        </StatGrid>
      </div>
      {stretch === 'none' && (
        <Callout tone="warn" title="Why the image is so dark">
          Most land reflects less than 30% of the light, so without a stretch almost every value lands in the bottom third of the screen's 0 to 255 range. Only snow comes out bright.
        </Callout>
      )}
      {stretch === 'minmax' && Math.max(...usedRange) > 0.5 && (
        <Callout tone="warn" title="A few bright pixels set the range">
          A minimum to maximum stretch uses the darkest and brightest pixels, so the snow pushes the upper limit high and everything else stays dull. Clipping a few percent at each end spends the screen's colours on the pixels that matter.
        </Callout>
      )}
    </Lab>
  );
}
