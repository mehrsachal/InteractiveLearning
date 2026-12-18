import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout, Button, CategoryLegend, MiniTable } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { N, LANDCOVER } from '../../course/studyArea';
import { fmt } from '../../course/kit/geom';
import { hexToRgb } from '../../course/kit/ramps';
import { mulberry32 } from '../../course/kit/rng';
import { getScene, trueColour, IMAGE_BANDS, defaultTraining, trainStats, classifyImage, kmeans, clusterMajority } from '../../course/imagery';

const LC_HEX = LANDCOVER.map((c) => (c.code === 6 ? '#bae6fd' : c.color));
const LC_RGB = LC_HEX.map(hexToRgb);
const CLUSTER_HEX = ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b', '#e377c2', '#7f7f7f', '#bcbd22', '#17becf', '#393b79', '#f7b6d2'];
const CLUSTER_RGB = CLUSTER_HEX.map(hexToRgb);
const AXMAX = [0.25, 0.3, 0.3, 0.6, 0.45, 0.35];
const BAND_OPTS = IMAGE_BANDS.map((b) => ({ value: b.k, label: `${b.landsat}` }));
const FW = 360;
const FH = 300;
const fx = (v, b) => 34 + (Math.min(v, AXMAX[b]) / AXMAX[b]) * (FW - 44);
const fy = (v, b) => FH - 26 - (Math.min(v, AXMAX[b]) / AXMAX[b]) * (FH - 40);

function ellipse(cov, k = 2.45) {
  const [a, b, c] = [cov[0][0], cov[0][1], cov[1][1]];
  const tr = (a + c) / 2;
  const d = Math.sqrt(((a - c) / 2) ** 2 + b * b);
  return { r1: k * Math.sqrt(Math.max(0, tr + d)), r2: k * Math.sqrt(Math.max(0, tr - d)), angle: 0.5 * Math.atan2(2 * b, a - c) };
}

export default function ImageClassification() {
  const S = getScene();
  const [mode, setMode] = useState('supervised');
  const [method, setMethod] = useState('distance');
  const [bandsOn, setBandsOn] = useState([true, true, true, true, true, true]);
  const [samples, setSamples] = useState(() => defaultTraining());
  const [active, setActive] = useState(2);
  const [view, setView] = useState('result');
  const [axes, setAxes] = useState([2, 3]);
  const [k, setK] = useState(7);
  const [labelled, setLabelled] = useState(false);

  const useBands = bandsOn.map((on, b) => (on ? b : -1)).filter((b) => b >= 0);
  const bandKey = useBands.join(',');
  const stats = useMemo(() => trainStats(samples, bandKey.split(',').map(Number)), [samples, bandKey]);
  const pred = useMemo(() => (mode === 'supervised' ? classifyImage(stats, bandKey.split(',').map(Number), method) : null), [mode, stats, bandKey, method]);
  const km = useMemo(() => (mode === 'unsupervised' ? kmeans(bandKey.split(',').map(Number), k) : null), [mode, bandKey, k]);
  const major = useMemo(() => (km ? clusterMajority(km.label, k) : null), [km, k]);
  const stats2 = useMemo(() => trainStats(samples, axes), [samples, axes]);

  const result = mode === 'supervised' ? pred : major ? Int8Array.from(km.label, (c) => major[c].cls) : null;
  let agree = 0;
  for (let i = 0; i < N * N; i++) if (result[i] === S.ref[i]) agree++;
  const counts = LANDCOVER.map(({ code }) => {
    let a = 0;
    let b = 0;
    for (let i = 0; i < N * N; i++) {
      if (result[i] === code) a++;
      if (S.ref[i] === code) b++;
    }
    return { code, mapped: a, ref: b };
  });

  const color = (i) => {
    if (view === 'image') return trueColour(i);
    if (mode === 'unsupervised' && !labelled) return CLUSTER_RGB[km.label[i] % CLUSTER_RGB.length];
    if (mode === 'unsupervised') return LC_RGB[major[km.label[i]].cls];
    return result[i] >= 0 ? LC_RGB[result[i]] : [255, 255, 255];
  };
  const sample = useMemo(() => {
    const rand = mulberry32(8);
    return Array.from({ length: 1800 }, () => Math.floor(rand() * N * N));
  }, []);
  const ptColor = (i) => (mode === 'unsupervised' && !labelled ? CLUSTER_HEX[km.label[i] % CLUSTER_HEX.length] : LC_HEX[result[i] >= 0 ? result[i] : 0]);
  const nTrain = samples.reduce((s, b) => s + b.length, 0);

  const addBlock = (c, r) => {
    if (mode !== 'supervised') return;
    const next = samples.map((b) => b.slice());
    const hit = next[active].findIndex(([bc, br]) => Math.abs(bc - c) <= 1 && Math.abs(br - r) <= 1);
    if (hit >= 0) next[active].splice(hit, 1);
    else next[active].push([Math.max(1, Math.min(N - 2, c)), Math.max(1, Math.min(N - 2, r))]);
    setSamples(next);
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Approach">
            <Segmented
              options={[
                { value: 'supervised', label: 'Supervised' },
                { value: 'unsupervised', label: 'Unsupervised (k-means)' },
              ]}
              value={mode}
              onChange={setMode}
            />
            {mode === 'supervised' ? (
              <Segmented
                options={[
                  { value: 'distance', label: 'Minimum distance' },
                  { value: 'likelihood', label: 'Maximum likelihood' },
                ]}
                value={method}
                onChange={setMethod}
              />
            ) : (
              <>
                <Slider label="Number of clusters" value={k} min={3} max={12} step={1} onChange={(x) => setK(Math.round(x))} format={(x) => `${Math.round(x)}`} />
                <Toggle label="Name each cluster after its main land cover" checked={labelled} onChange={setLabelled} hint="done by an analyst after clustering" />
              </>
            )}
            <div className="text-xs text-stone-500">Bands used</div>
            <div className="flex flex-wrap gap-x-3">
              {IMAGE_BANDS.map((b) => (
                <Toggle
                  key={b.id}
                  label={`${b.landsat} ${b.name.replace('Shortwave IR', 'SWIR').replace('Near infrared', 'NIR')}`}
                  checked={bandsOn[b.k]}
                  onChange={(on) => {
                    const next = bandsOn.slice();
                    next[b.k] = on;
                    if (next.some(Boolean)) setBandsOn(next);
                  }}
                />
              ))}
            </div>
          </Panel>
          {mode === 'supervised' && (
            <Panel title="Training samples">
              <div className="text-xs text-stone-500">Click the map to add a 3 × 3 block of this class, or click a block to remove it.</div>
              <Segmented options={LANDCOVER.map((c) => ({ value: c.code, label: `${c.name} (${samples[c.code].length})` }))} value={active} onChange={setActive} wrap />
              <div className="flex gap-2">
                <Button onClick={() => setSamples(defaultTraining())}>Starting samples</Button>
                <Button
                  onClick={() => {
                    const next = samples.map((b) => b.slice());
                    next[active] = [];
                    setSamples(next);
                  }}
                >
                  Clear this class
                </Button>
              </div>
            </Panel>
          )}
          <StatGrid>
            <Stat label="Agreement with the reference map" value={`${fmt((agree / (N * N)) * 100, 1)}%`} tone="accent" hint="all 14,400 pixels" />
            <Stat label={mode === 'supervised' ? 'Training pixels' : 'Clusters'} value={mode === 'supervised' ? nTrain * 9 : k} />
          </StatGrid>
        </>
      }
    >
      <Segmented
        options={[
          { value: 'result', label: 'Classified map' },
          { value: 'image', label: 'Image (true colour)' },
        ]}
        value={view}
        onChange={setView}
      />
      <div className="grid md:grid-cols-[3fr_2fr] gap-3">
        <Figure caption={mode === 'supervised' ? 'Squares: training blocks, coloured by class. The map is the classifier\u2019s answer for every pixel.' : labelled ? 'Each cluster named after the reference land cover most of its pixels belong to.' : 'Clusters found by k-means. The numbers mean nothing until someone names them.'}>
          <ValleyMap color={color} deps={[result, view, labelled, km]} onCell={addBlock}>
            {mode === 'supervised' &&
              samples.flatMap((blocks, cls) =>
                blocks.map(([c, r]) => <rect key={`${cls}-${c}-${r}`} x={c - 1.5} y={r - 1.5} width={4} height={4} fill="none" stroke="#111" strokeWidth={3} vectorEffect="non-scaling-stroke" />),
              )}
            {mode === 'supervised' &&
              samples.flatMap((blocks, cls) =>
                blocks.map(([c, r]) => <rect key={`i${cls}-${c}-${r}`} x={c - 1.5} y={r - 1.5} width={4} height={4} fill="none" stroke={LC_HEX[cls]} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />),
              )}
          </ValleyMap>
          <CategoryLegend items={mode === 'unsupervised' && !labelled ? Array.from({ length: k }, (_, j) => ({ label: `Cluster ${j + 1}`, color: CLUSTER_HEX[j % 12] })) : LANDCOVER.map((c) => ({ label: c.name, color: LC_HEX[c.code] }))} columns={3} />
        </Figure>
        <Figure caption={`Feature space: band ${IMAGE_BANDS[axes[0]].landsat} against band ${IMAGE_BANDS[axes[1]].landsat}. Points are pixels, coloured by the result.${mode === 'supervised' ? ' Crosses are class means; ellipses cover about 95% of each class\u2019s training pixels.' : ''}`}>
          <div className="flex gap-3 text-xs text-stone-500 items-center">
            <span>Across</span>
            <Segmented options={BAND_OPTS} value={axes[0]} onChange={(b) => setAxes([b, axes[1]])} />
          </div>
          <div className="flex gap-3 text-xs text-stone-500 items-center">
            <span>Up</span>
            <Segmented options={BAND_OPTS} value={axes[1]} onChange={(b) => setAxes([axes[0], b])} />
          </div>
          <svg viewBox={`0 0 ${FW} ${FH}`} className="w-full">
            <line x1={fx(0, axes[0])} x2={FW - 10} y1={fy(0, axes[1])} y2={fy(0, axes[1])} stroke="#a8a29e" />
            <line x1={fx(0, axes[0])} x2={fx(0, axes[0])} y1={fy(0, axes[1])} y2={10} stroke="#a8a29e" />
            <text x={FW - 10} y={FH - 8} fontSize={10} textAnchor="end" fill="#57534e">
              band {IMAGE_BANDS[axes[0]].landsat}, 0 to {AXMAX[axes[0]]}
            </text>
            <text x={fx(0, axes[0]) + 4} y={18} fontSize={10} fill="#57534e">
              band {IMAGE_BANDS[axes[1]].landsat}, 0 to {AXMAX[axes[1]]}
            </text>
            {sample.map((i, j) => (
              <circle key={j} cx={fx(S.bands[axes[0]][i], axes[0])} cy={fy(S.bands[axes[1]][i], axes[1])} r={1.6} fill={ptColor(i)} opacity={0.7} />
            ))}
            {mode === 'supervised' &&
              stats2.map((s) => {
                if (!s) return null;
                const sxk = (FW - 44) / AXMAX[axes[0]];
                const syk = (FH - 40) / AXMAX[axes[1]];
                // covariance in screen units (y runs downwards)
                const e = ellipse([
                  [s.cov[0][0] * sxk * sxk, -s.cov[0][1] * sxk * syk],
                  [-s.cov[0][1] * sxk * syk, s.cov[1][1] * syk * syk],
                ]);
                const cxp = fx(s.mean[0], axes[0]);
                const cyp = fy(s.mean[1], axes[1]);
                return (
                  <g key={s.cls}>
                    <ellipse cx={cxp} cy={cyp} rx={e.r1} ry={e.r2} transform={`rotate(${(e.angle * 180) / Math.PI} ${cxp} ${cyp})`} fill="none" stroke="#1c1917" strokeWidth={1} strokeDasharray="3 2" />
                    <path d={`M${cxp - 5},${cyp}H${cxp + 5}M${cxp},${cyp - 5}V${cyp + 5}`} stroke="#1c1917" strokeWidth={2.5} />
                    <path d={`M${cxp - 4},${cyp}H${cxp + 4}M${cxp},${cyp - 4}V${cyp + 4}`} stroke={LC_HEX[s.cls]} strokeWidth={1.5} />
                  </g>
                );
              })}
          </svg>
        </Figure>
      </div>
      <MiniTable
        columns={[
          { key: 'name', label: 'Land cover' },
          { key: 'mapped', label: 'Pixels mapped', align: 'right' },
          { key: 'ref', label: 'Pixels in the reference', align: 'right' },
        ]}
        rows={counts.map((c) => ({ key: c.code, name: LANDCOVER[c.code].name, mapped: c.mapped.toLocaleString(), ref: c.ref.toLocaleString() }))}
      />
      <Callout tone="info" title={mode === 'supervised' ? (method === 'distance' ? 'Minimum distance' : 'Maximum likelihood') : 'k-means'}>
        {mode === 'supervised'
          ? method === 'distance'
            ? 'Each pixel goes to the class whose mean is nearest in feature space. It is fast and needs few samples, but it ignores how spread out each class is. Shading stretches every class into a long cloud pointing at the origin, and the nearest mean is often the wrong one.'
            : 'Each class is described by its mean and its covariance, an ellipse that follows the shape of its cloud. A pixel goes to the class under whose bell curve it is most likely. It handles stretched and overlapping classes far better, but needs enough training pixels per class: more than the number of bands, and ideally many more.'
          : 'k-means places k centres, gives each pixel to its nearest centre, moves each centre to the mean of its pixels and repeats until nothing changes. It needs no training data, but the clusters are spectral groups, not land covers: one land cover can split into several clusters (sunny and shaded forest) and two can merge into one.'}
      </Callout>
    </Lab>
  );
}
