import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout, Formula, RampLegend, CategoryLegend } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { N, LANDCOVER } from '../../course/studyArea';
import { fmt } from '../../course/kit/geom';
import { rampRgb } from '../../course/kit/ramps';
import { mulberry32 } from '../../course/kit/rng';
import { getScene, normDiff, pearson, IMAGE_BANDS } from '../../course/imagery';

const INDICES = [
  {
    value: 'ndvi',
    label: 'NDVI',
    name: 'Normalised Difference Vegetation Index',
    a: 3,
    b: 2,
    target: [2, 3, 4],
    targetName: 'vegetation (cropland, forest, grassland)',
    threshold: 0.3,
    note: 'Plants reflect near infrared and absorb red, so vegetation scores high, bare ground near 0.1 to 0.2, and water and snow below zero. Values above about 0.3 usually mean some green cover. Notice the river: its pixels are only partly water, so many score like vegetation.',
  },
  {
    value: 'ndwi',
    label: 'NDWI',
    name: 'Normalised Difference Water Index (McFeeters)',
    a: 1,
    b: 3,
    target: [0],
    targetName: 'water',
    threshold: 0,
    note: 'Water reflects more green than near infrared, so it scores above zero. So does snow, which is very bright in both bands but a little brighter in green: at the usual threshold of zero, every snow pixel is mapped as water.',
  },
  {
    value: 'ndsi',
    label: 'NDSI (MNDWI)',
    name: 'Normalised Difference Snow Index',
    a: 1,
    b: 4,
    target: [6],
    targetName: 'snow and ice',
    threshold: 0.4,
    note: 'Snow is bright in green and dark in shortwave infrared, so it scores high; 0.4 is the threshold used for MODIS snow maps. The same formula is published as the Modified NDWI for mapping water, because water is also dark in shortwave infrared. Here the lake scores high too: brightness in visible light is what separates snow from water.',
  },
  {
    value: 'ndbi',
    label: 'NDBI',
    name: 'Normalised Difference Built-up Index',
    a: 4,
    b: 3,
    target: [1],
    targetName: 'settlement',
    threshold: 0,
    note: 'Roofs and roads reflect more shortwave infrared than near infrared, so built-up land scores above zero. So does bare rock, and in a mountain valley there is far more rock than town. Indices for built-up land work best where bare ground is scarce, or combined with other layers.',
  },
];
const LC_HEX = LANDCOVER.map((c) => (c.code === 6 ? '#7dd3fc' : c.color));

function classRanges(x, ref) {
  return LANDCOVER.map(({ code }) => {
    const v = [];
    for (let i = 0; i < x.length; i++) if (ref[i] === code) v.push(x[i]);
    v.sort((p, q) => p - q);
    const at = (p) => v[Math.min(v.length - 1, Math.floor(p * v.length))];
    return { code, lo: at(0.05), mid: at(0.5), hi: at(0.95), n: v.length };
  });
}

const CW = 420;
const CH = 196;
const cx = (x) => 112 + ((x + 1) / 2) * (CW - 124);

export default function SpectralIndices() {
  const S = getScene();
  const [tab, setTab] = useState('index');
  const [key, setKey] = useState('ndvi');
  const [thr, setThr] = useState(0.3);
  const [view, setView] = useState('index');
  const [layer, setLayer] = useState('nir');
  const [showRay, setShowRay] = useState(true);

  const def = INDICES.find((d) => d.value === key);
  const x = useMemo(() => normDiff(S.bands[def.a], S.bands[def.b]), [S, def]);
  const ranges = useMemo(() => classRanges(x, S.ref), [x, S]);
  const ndvi = useMemo(() => normDiff(S.bands[3], S.bands[2]), [S]);

  let tp = 0;
  let fp = 0;
  let fn = 0;
  for (let i = 0; i < x.length; i++) {
    const above = x[i] > thr;
    const isT = def.target.includes(S.ref[i]);
    if (above && isT) tp++;
    else if (above) fp++;
    else if (isT) fn++;
  }

  const color = (i) => {
    const h = 0.8 + 0.2 * S.hill[i];
    if (view === 'index') {
      const t = (x[i] + 1) / 2;
      return key === 'ndvi' ? rampRgb(t, 'ndvi') : rampRgb(t, 'rdbu').map((c) => c * h);
    }
    if (x[i] > thr) return def.target.includes(S.ref[i]) ? [234, 88, 12] : [190, 18, 60];
    const g = 120 + 100 * S.hill[i];
    return [g, g, g];
  };

  // shading tab
  const forest = useMemo(() => Uint8Array.from(S.ref, (c) => (c === 3 ? 1 : 0)), [S]);
  const rNir = useMemo(() => pearson(S.bands[3], S.hill, forest), [S, forest]);
  const rNdvi = useMemo(() => pearson(ndvi, S.hill, forest), [ndvi, S, forest]);
  const sample = useMemo(() => {
    const rand = mulberry32(5);
    return Array.from({ length: 2200 }, () => Math.floor(rand() * N * N));
  }, []);
  const SW = 360;
  const SH = 300;
  const fx = (r) => 34 + (r / 0.25) * (SW - 44);
  const fy = (n) => SH - 26 - (n / 0.6) * (SH - 40);
  const shadeColor = (i) => {
    if (layer === 'nir') {
      const t = Math.min(1, S.bands[3][i] / 0.55);
      return [255 * t, 255 * t, 255 * t];
    }
    return rampRgb((ndvi[i] + 1) / 2, 'ndvi');
  };
  const rayEnd = (v) => {
    // NDVI = v  <=>  NIR = red (1 + v) / (1 − v)
    const k = (1 + v) / (1 - v);
    const r = Math.min(0.25, 0.6 / k);
    return [fx(r), fy(r * k)];
  };

  return (
    <Lab
      aside={
        tab === 'index' ? (
          <>
            <Panel title="Index">
              <Segmented
                options={INDICES.map(({ value, label }) => ({ value, label }))}
                value={key}
                onChange={(k) => {
                  setKey(k);
                  setThr(INDICES.find((d) => d.value === k).threshold);
                }}
                wrap
              />
              <Slider label="Threshold" value={thr} min={-0.6} max={0.9} step={0.05} onChange={setThr} format={(t) => fmt(t, 2)} />
              <Segmented
                options={[
                  { value: 'index', label: 'Index values' },
                  { value: 'mask', label: 'Above the threshold' },
                ]}
                value={view}
                onChange={setView}
              />
            </Panel>
            <StatGrid>
              <Stat label={`Share of ${def.targetName.split(' (')[0]} found`} value={`${fmt((tp / Math.max(1, tp + fn)) * 100, 0)}%`} tone={tp / Math.max(1, tp + fn) < 0.7 ? 'bad' : 'good'} />
              <Stat label="Mapped pixels that are right" value={`${fmt((tp / Math.max(1, tp + fp)) * 100, 0)}%`} tone={tp / Math.max(1, tp + fp) < 0.7 ? 'bad' : 'good'} hint={`${tp + fp} pixels above ${fmt(thr, 2)}`} />
            </StatGrid>
          </>
        ) : (
          <>
            <Panel title="Map">
              <Segmented
                options={[
                  { value: 'nir', label: 'Near-infrared band' },
                  { value: 'ndvi', label: 'NDVI' },
                ]}
                value={layer}
                onChange={setLayer}
              />
              <Toggle label="NDVI = 0.3 line on the plot" checked={showRay} onChange={setShowRay} />
            </Panel>
            <StatGrid>
              <Stat label="Forest: near infrared vs sunlight" value={`r = ${fmt(rNir, 2)}`} hint="brightness follows the slope's lighting" tone="bad" />
              <Stat label="Forest: NDVI vs sunlight" value={`r = ${fmt(rNdvi, 2)}`} hint="the ratio cancels most of it" tone="good" />
            </StatGrid>
          </>
        )
      }
    >
      <Segmented
        options={[
          { value: 'index', label: 'Indices and thresholds' },
          { value: 'shade', label: 'Why ratios help' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'index' ? (
        <>
          <Formula>
            {`${def.label.split(' ')[0]} = (${IMAGE_BANDS[def.a].name} − ${IMAGE_BANDS[def.b].name}) ÷ (${IMAGE_BANDS[def.a].name} + ${IMAGE_BANDS[def.b].name})\n      = (band ${IMAGE_BANDS[def.a].landsat} − band ${IMAGE_BANDS[def.b].landsat}) ÷ (band ${IMAGE_BANDS[def.a].landsat} + band ${IMAGE_BANDS[def.b].landsat}), from −1 to +1`}
          </Formula>
          <Figure caption={view === 'index' ? `${def.name}.` : `Orange: ${def.targetName} above the threshold. Red: other land covers above the threshold (false alarms).`}>
            <ValleyMap color={color} deps={[x, thr, view]} />
            {view === 'index' ? (
              <RampLegend ramp={key === 'ndvi' ? 'ndvi' : 'rdbu'} min={-1} max={1} label={key === 'ndvi' ? def.label : `${def.label} (blue is high)`} format={(t) => (t > 0 ? `+${t}` : `${t}`)} />
            ) : (
              <CategoryLegend
                items={[
                  { label: `${def.targetName}, found`, color: '#ea580c' },
                  { label: 'other covers, wrongly included', color: '#be123c' },
                ]}
                columns={2}
              />
            )}
          </Figure>
          <Figure caption="Each land cover's spread of index values: the bar runs from the 5th to the 95th percentile, the dot is the median. The dashed line is your threshold.">
            <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full">
              {[-1, -0.5, 0, 0.5, 1].map((t) => (
                <g key={t}>
                  <line x1={cx(t)} x2={cx(t)} y1={6} y2={CH - 18} stroke="#e7e5e4" />
                  <text x={cx(t)} y={CH - 4} fontSize={10} textAnchor="middle" fill="#78716c">
                    {t}
                  </text>
                </g>
              ))}
              {ranges.map((r, k) => (
                <g key={r.code}>
                  <text x={106} y={18 + k * 24} fontSize={10.5} textAnchor="end" fill={def.target.includes(r.code) ? '#9a3412' : '#44403c'} fontWeight={def.target.includes(r.code) ? 600 : 400}>
                    {LANDCOVER[r.code].name}
                  </text>
                  <rect x={cx(r.lo)} y={10 + k * 24} width={Math.max(2, cx(r.hi) - cx(r.lo))} height={11} rx={3} fill={LC_HEX[r.code]} stroke="#57534e" strokeWidth={0.5} />
                  <circle cx={cx(r.mid)} cy={15.5 + k * 24} r={3.5} fill="#1c1917" />
                </g>
              ))}
              <line x1={cx(thr)} x2={cx(thr)} y1={4} y2={CH - 18} stroke="#1c1917" strokeWidth={1.5} strokeDasharray="4 3" />
            </svg>
          </Figure>
          <Callout tone="info" title={def.name}>
            {def.note}
          </Callout>
        </>
      ) : (
        <>
          <div className="grid md:grid-cols-2 gap-3">
            <Figure caption={layer === 'nir' ? 'Near-infrared band: forest on sunny slopes is bright, the same forest in shade is dark.' : 'NDVI: the forest looks much the same on both sides of each ridge.'}>
              <ValleyMap color={shadeColor} deps={[layer]} maxWidth={360} />
            </Figure>
            <Figure caption="Red against near infrared for a sample of pixels. Shading moves a pixel along a line through the origin; NDVI is constant along such lines.">
              <svg viewBox={`0 0 ${SW} ${SH}`} className="w-full">
                <line x1={fx(0)} x2={fx(0.25)} y1={fy(0)} y2={fy(0)} stroke="#a8a29e" />
                <line x1={fx(0)} x2={fx(0)} y1={fy(0)} y2={fy(0.6)} stroke="#a8a29e" />
                {[0.1, 0.2].map((r) => (
                  <text key={r} x={fx(r)} y={SH - 12} fontSize={10} textAnchor="middle" fill="#78716c">
                    {r}
                  </text>
                ))}
                {[0.2, 0.4, 0.6].map((n) => (
                  <text key={n} x={28} y={fy(n) + 3} fontSize={10} textAnchor="end" fill="#78716c">
                    {n}
                  </text>
                ))}
                <text x={fx(0.25)} y={SH - 2} fontSize={10} textAnchor="end" fill="#57534e">
                  red reflectance
                </text>
                <text x={fx(0) + 4} y={fy(0.6) + 4} fontSize={10} fill="#57534e">
                  near infrared
                </text>
                {sample.map((i, k) => (
                  <circle key={k} cx={fx(Math.min(0.25, S.bands[2][i]))} cy={fy(Math.min(0.6, S.bands[3][i]))} r={1.6} fill={LC_HEX[S.ref[i]]} opacity={0.75} />
                ))}
                {showRay &&
                  [0.3].map((v) => {
                    const [ex, ey] = rayEnd(v);
                    return (
                      <g key={v}>
                        <line x1={fx(0)} y1={fy(0)} x2={ex} y2={ey} stroke="#1c1917" strokeWidth={1.5} strokeDasharray="5 3" />
                        <text x={ex - 4} y={ey - 4} fontSize={10} textAnchor="end" fill="#1c1917">
                          NDVI = {v}
                        </text>
                      </g>
                    );
                  })}
              </svg>
              <CategoryLegend items={LANDCOVER.map((c) => ({ label: c.name, color: LC_HEX[c.code] }))} columns={3} />
            </Figure>
          </div>
          <Callout tone="info" title="Ratios cancel shading">
            A slope facing away from the Sun gets less light, so it is darker in every band by roughly the same factor. A normalised difference divides that factor out. That is why indices are more reliable than single bands in mountains. Haze adds light rather than multiplying it, so it is not cancelled, and real images are usually corrected for the atmosphere first.
          </Callout>
        </>
      )}
    </Lab>
  );
}
