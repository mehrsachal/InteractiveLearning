import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout, CategoryLegend } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { N, LANDCOVER } from '../../course/studyArea';
import { fmt } from '../../course/kit/geom';
import {
  SPECTRA,
  spectrumAt,
  transmission,
  planck,
  wienPeak,
  ABSORBERS,
  REGIONS,
  wavelengthRgb,
  LANDSAT_BANDS,
  IMAGE_BANDS,
  getScene,
  trueColour,
} from '../../course/imagery';

const W = 640;
const H = 250;
const PAD = { l: 44, r: 12, t: 28, b: 52 };
const LMIN = 0.3;
const LMAX = 15;
const lx = (l) => PAD.l + ((Math.log(l) - Math.log(LMIN)) / (Math.log(LMAX) - Math.log(LMIN))) * (W - PAD.l - PAD.r);
const ty = (t) => PAD.t + (1 - t) * (H - PAD.t - PAD.b);
const SLIDER = (k) => LMIN * (LMAX / LMIN) ** (k / 200);
const RS2 = (6.957e8 / 1.496e11) ** 2; // (solar radius / 1 AU)²

const sunAtGround = (l) => (0.3 * planck(l, 5778) * RS2 * transmission(l)); // reflected by a surface of albedo 0.3
const earthGlow = (l) => planck(l, 288);

const TICKS = [0.3, 0.4, 0.5, 0.7, 1, 1.5, 2, 3, 5, 7, 10, 15];
const LC_HEX = LANDCOVER.map((c) => (c.code === 6 ? '#7dd3fc' : c.color));

function SpectrumChart({ k, showSun, showBands }) {
  const lam = SLIDER(k);
  const pts = useMemo(() => Array.from({ length: 401 }, (_, j) => LMIN * (LMAX / LMIN) ** (j / 400)), []);
  const area = `M${lx(LMIN)},${ty(0)}` + pts.map((l) => `L${lx(l).toFixed(1)},${ty(transmission(l)).toFixed(1)}`).join('') + `L${lx(LMAX)},${ty(0)}Z`;
  const sunMax = Math.max(...pts.map((l) => planck(l, 5778)));
  const earthMax = Math.max(...pts.map(earthGlow));
  const curve = (f, max) => pts.map((l, j) => `${j ? 'L' : 'M'}${lx(l).toFixed(1)},${ty(f(l) / max).toFixed(1)}`).join('');
  const vis = pts.filter((l) => l >= 0.38 && l <= 0.7);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {REGIONS.map((rg) => (
        <g key={rg.name}>
          <rect x={lx(rg.from)} y={PAD.t - 18} width={lx(rg.to) - lx(rg.from)} height={8} fill={rg.color || 'none'} opacity={0.7} />
          <text x={(lx(rg.from) + lx(rg.to)) / 2} y={PAD.t - 21} fontSize={9.5} textAnchor="middle" fill="#57534e">
            {rg.name === 'Shortwave infrared' ? 'Shortwave IR' : rg.name === 'Mid-wave infrared' ? 'Mid-wave IR' : rg.name === 'Thermal infrared' ? 'Thermal IR' : rg.name === 'Near infrared' ? 'Near IR' : rg.name}
          </text>
        </g>
      ))}
      {vis.map((l, j) => j < vis.length - 1 && <rect key={l} x={lx(l)} y={PAD.t - 18} width={lx(vis[j + 1]) - lx(l) + 0.5} height={8} fill={`rgb(${wavelengthRgb(l).join(',')})`} />)}
      <path d={area} fill="#bae6fd" stroke="#0284c7" strokeWidth={1} />
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={PAD.l} x2={W - PAD.r} y1={ty(t)} y2={ty(t)} stroke="#e7e5e4" />
          <text x={PAD.l - 6} y={ty(t) + 3} fontSize={10} textAnchor="end" fill="#78716c">
            {t * 100}%
          </text>
        </g>
      ))}
      {showSun && (
        <>
          <path d={curve((l) => planck(l, 5778), sunMax)} fill="none" stroke="#f59e0b" strokeWidth={2} />
          <path d={curve(earthGlow, earthMax)} fill="none" stroke="#dc2626" strokeWidth={2} />
          <text x={lx(wienPeak(5778)) + 4} y={ty(1) + 12} fontSize={10} fill="#b45309">
            Sun, 5,778 K
          </text>
          <text x={lx(wienPeak(288)) - 4} y={ty(1) + 12} fontSize={10} fill="#b91c1c" textAnchor="end">
            Earth, 288 K
          </text>
        </>
      )}
      {showBands &&
        LANDSAT_BANDS.filter((b) => b.n !== 8).map((b) => (
          <g key={b.n}>
            <rect x={lx(b.lo)} y={ty(0) + 4} width={Math.max(2, lx(b.hi) - lx(b.lo))} height={10} fill={b.n >= 10 ? '#dc2626' : b.n === 9 ? '#a8a29e' : '#4f46e5'} />
            {(b.n <= 2 ? b.n === 2 : true) && (
              <text x={(lx(b.lo) + lx(b.hi)) / 2} y={ty(0) + 24} fontSize={8.5} textAnchor="middle" fill="#44403c">
                {b.n === 2 ? '1–2' : b.n}
              </text>
            )}
          </g>
        ))}
      {TICKS.map((t) => (
        <text key={t} x={lx(t)} y={H - 8} fontSize={10} textAnchor="middle" fill="#78716c">
          {t}
        </text>
      ))}
      <text x={W - PAD.r} y={H - 20} fontSize={9.5} textAnchor="end" fill="#78716c">
        wavelength, µm (log scale)
      </text>
      <line x1={lx(lam)} x2={lx(lam)} y1={PAD.t - 10} y2={ty(0)} stroke="#1c1917" strokeDasharray="3 2" />
      <circle cx={lx(lam)} cy={ty(transmission(lam))} r={3.5} fill="#1c1917" />
    </svg>
  );
}

const SW = 640;
const SH = 270;
const SP = { l: 40, r: 12, t: 16, b: 36 };
const sx = (l) => SP.l + ((l - 0.4) / 2.1) * (SW - SP.l - SP.r);
const sy = (r) => SP.t + (1 - r) * (SH - SP.t - SP.b);

function SignatureChart({ shown, pixelVals, pixelClass, showGaps }) {
  const pts = Array.from({ length: 211 }, (_, j) => 0.4 + j * 0.01);
  const gaps = pts.filter((l) => transmission(l) < 0.4);
  return (
    <svg viewBox={`0 0 ${SW} ${SH}`} className="w-full">
      {showGaps && gaps.map((l) => <rect key={l} x={sx(l - 0.005)} y={SP.t} width={sx(0.41) - sx(0.4)} height={SH - SP.t - SP.b} fill="#d6d3d1" opacity={0.6} />)}
      {IMAGE_BANDS.map((b) => {
        const [lo, hi] = b.range.split('–').map(parseFloat);
        return (
          <g key={b.id}>
            <rect x={sx(lo)} y={SP.t} width={Math.max(2, sx(hi) - sx(lo))} height={SH - SP.t - SP.b} fill="#6366f1" opacity={0.1} />
            <text x={(sx(lo) + sx(hi)) / 2} y={SP.t + 10} fontSize={9} textAnchor="middle" fill="#4f46e5">
              {b.landsat}
            </text>
          </g>
        );
      })}
      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((r) => (
        <g key={r}>
          <line x1={SP.l} x2={SW - SP.r} y1={sy(r)} y2={sy(r)} stroke="#e7e5e4" />
          <text x={SP.l - 6} y={sy(r) + 3} fontSize={10} textAnchor="end" fill="#78716c">
            {r}
          </text>
        </g>
      ))}
      {[0.5, 1, 1.5, 2, 2.5].map((l) => (
        <text key={l} x={sx(l)} y={SH - 18} fontSize={10} textAnchor="middle" fill="#78716c">
          {l}
        </text>
      ))}
      <text x={SW - SP.r} y={SH - 4} fontSize={9.5} textAnchor="end" fill="#78716c">
        wavelength, µm
      </text>
      <text x={8} y={SP.t + 4} fontSize={9.5} fill="#78716c" transform={`rotate(-90 8 ${SP.t + 4})`} textAnchor="end">
        reflectance
      </text>
      {Object.keys(SPECTRA)
        .map(Number)
        .filter((c) => shown[c])
        .map((c) => (
          <path key={c} d={pts.map((l, j) => `${j ? 'L' : 'M'}${sx(l).toFixed(1)},${sy(spectrumAt(c, l)).toFixed(1)}`).join('')} fill="none" stroke={LC_HEX[c]} strokeWidth={pixelVals && pixelClass !== c ? 1.5 : 2.5} opacity={pixelVals && pixelClass !== c ? 0.45 : 1} />
        ))}
      {pixelVals && (
        <g>
          <path d={IMAGE_BANDS.map((b, k) => `${k ? 'L' : 'M'}${sx(b.centre)},${sy(pixelVals[k])}`).join('')} fill="none" stroke="#1c1917" strokeWidth={1.5} strokeDasharray="4 3" />
          {IMAGE_BANDS.map((b, k) => (
            <circle key={b.id} cx={sx(b.centre)} cy={sy(pixelVals[k])} r={4.5} fill="#fff" stroke="#1c1917" strokeWidth={2} />
          ))}
        </g>
      )}
    </svg>
  );
}

function regionOf(l) {
  return REGIONS.find((r) => l >= r.from && l < r.to)?.name || 'Thermal infrared';
}

export default function EmSpectrum() {
  const S = getScene();
  const [tab, setTab] = useState('spectrum');
  const [k, setK] = useState(57);
  const [showSun, setShowSun] = useState(true);
  const [showBands, setShowBands] = useState(true);
  const [shown, setShown] = useState({ 0: true, 2: true, 3: false, 4: false, 5: true, 6: true, 1: false });
  const [showGaps, setShowGaps] = useState(true);
  const [pick, setPick] = useState([60, 70]);

  const lam = SLIDER(k);
  const t = transmission(lam);
  const absorber = ABSORBERS.filter((a) => a.depth * Math.exp(-(((lam - a.centre) / a.width) ** 2)) > 0.3).map((a) => a.gas)[0];
  const sunVsEarth = sunAtGround(lam) / earthGlow(lam);

  const i = pick[1] * N + pick[0];
  const pv = S.bands.map((b) => b[i]);
  const cls = S.ref[i];
  const illum = 0.55 + 0.6 * S.hill[i];

  return (
    <Lab
      aside={
        tab === 'spectrum' ? (
          <>
            <Panel title="Read the spectrum">
              <Slider label="Wavelength" value={k} min={0} max={200} step={1} onChange={setK} format={() => `${fmt(lam, lam < 1 ? 3 : lam < 3 ? 2 : 1)} µm`} />
              <StatGrid>
                <Stat label="Region" value={regionOf(lam)} />
                <Stat label="Reaches the ground" value={`${fmt(t * 100, 0)}%`} tone={t < 0.2 ? 'bad' : t > 0.7 ? 'good' : 'neutral'} hint={absorber ? `absorbed by ${absorber}` : t > 0.7 ? 'an atmospheric window' : lam < 0.5 ? 'scattered by air and haze' : ''} />
                <Stat label="Main source of the signal" value={sunVsEarth > 3 ? 'Reflected sunlight' : sunVsEarth < 1 / 3 ? 'Heat the ground emits' : 'Both, mixed'} hint={`for a surface reflecting 30% at ${fmt(lam, 2)} µm`} />
              </StatGrid>
            </Panel>
            <Panel title="Layers">
              <Toggle label="Energy from the Sun and the Earth" checked={showSun} onChange={setShowSun} hint="each scaled to its own peak" />
              <Toggle label="Landsat 8 and 9 bands" checked={showBands} onChange={setShowBands} />
            </Panel>
          </>
        ) : (
          <>
            <Panel title="Library spectra">
              {LANDCOVER.map((c) => (
                <Toggle key={c.code} label={c.name} checked={!!shown[c.code]} onChange={(on) => setShown({ ...shown, [c.code]: on })} />
              ))}
              <Toggle label="Shade where the atmosphere blocks" checked={showGaps} onChange={setShowGaps} />
            </Panel>
            <Panel title="Pixel you clicked">
              <StatGrid>
                <Stat label="Land cover (reference)" value={LANDCOVER[cls].name} />
                <Stat label="Sunlight on the slope" value={`${fmt(illum * 100, 0)}%`} hint="of a flat surface's, roughly" />
                <Stat label="Red" value={fmt(pv[2], 3)} />
                <Stat label="Near infrared" value={fmt(pv[3], 3)} />
              </StatGrid>
            </Panel>
          </>
        )
      }
    >
      <Segmented
        options={[
          { value: 'spectrum', label: 'The spectrum and the atmosphere' },
          { value: 'signatures', label: 'Spectral signatures' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'spectrum' ? (
        <>
          <Figure caption="Blue area: the share of energy that passes straight through the atmosphere at each wavelength (approximate, clear sky). Gaps are absorption bands of water vapour, carbon dioxide and ozone. Bars below: the bands Landsat 8 and 9 measure.">
            <SpectrumChart k={k} showSun={showSun} showBands={showBands} />
          </Figure>
          <div className="grid sm:grid-cols-2 gap-3">
            <Callout tone="info" title="Two light sources">
              A body's emission peaks at 2,898 ÷ T µm (Wien's law). The Sun, at about 5,800 K, peaks near {fmt(wienPeak(5778), 2)} µm, in visible light. The Earth, at about 288 K, peaks near {fmt(wienPeak(288), 1)} µm. Beyond about 4 to 5 µm a sensor sees the ground's own heat more than reflected sunlight.
            </Callout>
            <Callout tone="tip" title="Bands sit in windows">
              Sensors measure where the atmosphere lets energy through. Landsat band 9 is the exception: it sits inside the 1.38 µm water vapour band on purpose, so the ground is hidden and only high, thin cirrus cloud shows up.
            </Callout>
          </div>
        </>
      ) : (
        <>
          <Figure caption="Lines: typical reflectance of each land cover. Purple strips: the six bands in this course's image, numbered as Landsat bands. Dots: the pixel you clicked on the map below.">
            <SignatureChart shown={shown} pixelVals={pv} pixelClass={cls} showGaps={showGaps} />
          </Figure>
          <Figure caption="True-colour image of the valley (bands 4, 3, 2). Click any pixel to plot its six band values above.">
            <ValleyMap color={trueColour} deps={[]} onCell={(c, r) => setPick([c, r])} maxWidth={420}>
              <rect x={pick[0] - 1} y={pick[1] - 1} width={3} height={3} fill="none" stroke="#facc15" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            </ValleyMap>
            <CategoryLegend items={LANDCOVER.map((c) => ({ label: c.name, color: LC_HEX[c.code] }))} columns={3} />
          </Figure>
          <Callout tone="info" title="Shape matters more than height">
            Healthy plants absorb red light for photosynthesis and reflect near infrared strongly, so the curve jumps at about 0.7 µm (the red edge). Water absorbs almost all infrared. Snow is bright in visible light and dark in shortwave infrared. A pixel on a shaded slope has the same shape as one in the sun, only lower: try a forest pixel on each side of a ridge.
          </Callout>
        </>
      )}
    </Lab>
  );
}
