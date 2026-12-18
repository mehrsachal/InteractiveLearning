import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Select, Toggle, Callout, RampLegend } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { getValley, N } from '../../course/studyArea';
import { rampRgb } from '../../course/kit/ramps';
import { mulberry32 } from '../../course/kit/rng';
import { fmt } from '../../course/kit/geom';

const outer = (a) => a.flatMap((x) => a.map((y) => x * y));

const KERNELS = [
  { value: 'mean3', label: 'Mean 3 × 3', group: 'Smooth', w: Array(9).fill(1), div: 9, kind: 'smooth' },
  { value: 'gauss3', label: 'Gaussian 3 × 3', group: 'Smooth', w: outer([1, 2, 1]), div: 16, kind: 'smooth' },
  { value: 'gauss5', label: 'Gaussian 5 × 5', group: 'Smooth', w: outer([1, 4, 6, 4, 1]), div: 256, kind: 'smooth' },
  { value: 'median3', label: 'Median 3 × 3', group: 'Smooth', rank: 3, kind: 'smooth' },
  { value: 'median5', label: 'Median 5 × 5', group: 'Smooth', rank: 5, kind: 'smooth' },
  { value: 'sharpen', label: 'Sharpen', group: 'Enhance', w: [0, -1, 0, -1, 5, -1, 0, -1, 0], div: 1, kind: 'smooth' },
  { value: 'emboss', label: 'Emboss', group: 'Enhance', w: [-2, -1, 0, -1, 1, 1, 0, 1, 2], div: 1, kind: 'stretch' },
  { value: 'laplacian', label: 'Laplacian', group: 'Edges', w: [0, 1, 0, 1, -4, 1, 0, 1, 0], div: 1, kind: 'diverging' },
  { value: 'sobelx', label: 'Sobel x (west–east change)', group: 'Edges', w: [-1, 0, 1, -2, 0, 2, -1, 0, 1], div: 1, kind: 'diverging' },
  { value: 'sobely', label: 'Sobel y (north–south change)', group: 'Edges', w: [-1, -2, -1, 0, 0, 0, 1, 2, 1], div: 1, kind: 'diverging' },
  { value: 'edges', label: 'Edge strength √(x² + y²)', group: 'Edges', kind: 'magnitude' },
  { value: 'custom', label: 'Your own 3 × 3', group: 'Custom', kind: 'stretch' },
];

const SOBX = KERNELS.find((k) => k.value === 'sobelx').w;
const SOBY = KERNELS.find((k) => k.value === 'sobely').w;

const INPUTS = [
  { value: 'dem', label: 'Elevation', unit: ' m', d: 0, get: (v) => v.dem.data },
  { value: 'nir', label: 'Near-infrared band', unit: '', d: 3, get: (v) => v.bands[3].data },
];

function windowValues(src, c, r, size) {
  const k = (size - 1) / 2;
  const out = [];
  for (let dr = -k; dr <= k; dr++)
    for (let dc = -k; dc <= k; dc++) {
      const cc = Math.min(N - 1, Math.max(0, c + dc));
      const rr = Math.min(N - 1, Math.max(0, r + dr));
      out.push(src[rr * N + cc]);
    }
  return out;
}

function convolveAt(vals, w, div) {
  let s = 0;
  for (let j = 0; j < w.length; j++) s += vals[j] * w[j];
  return s / div;
}

function median(vals) {
  const s = [...vals].sort((a, b) => a - b);
  return s[(s.length - 1) / 2];
}

function percentile(arr, p) {
  const s = Float32Array.from(arr).sort();
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
}

function runFilter(src, def, w, div) {
  const out = new Float32Array(N * N);
  const size = def.rank || (w ? Math.round(Math.sqrt(w.length)) : 3);
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const vals = windowValues(src, c, r, size);
      let x;
      if (def.rank) x = median(vals);
      else if (def.kind === 'magnitude') x = Math.hypot(convolveAt(vals, SOBX, 1), convolveAt(vals, SOBY, 1));
      else x = convolveAt(vals, w, div);
      out[r * N + c] = x;
    }
  return out;
}

export default function KernelFilters() {
  const v = getValley();
  const [inputKey, setInputKey] = useState('dem');
  const [kernel, setKernel] = useState('gauss3');
  const [noise, setNoise] = useState(false);
  const [customText, setCustomText] = useState(['0', '0', '0', '0', '1', '0', '0', '0', '0']);
  const custom = useMemo(() => customText.map((t) => Number(t) || 0), [customText]);
  const [cell, setCell] = useState([60, 60]);
  const input = INPUTS.find((x) => x.value === inputKey);
  const def = KERNELS.find((k) => k.value === kernel);
  const weights = def.value === 'custom' ? custom : def.w;
  const customSum = custom.reduce((s, x) => s + x, 0);
  const divisor = def.value === 'custom' ? (customSum === 0 ? 1 : customSum) : def.div;

  const src = useMemo(() => {
    const base = Float32Array.from(input.get(v));
    if (!noise) return base;
    const rand = mulberry32(7);
    const lo = percentile(base, 0.01);
    const hi = percentile(base, 0.99);
    for (let i = 0; i < base.length; i++) {
      const u = rand();
      if (u < 0.03) base[i] = lo;
      else if (u < 0.06) base[i] = hi;
    }
    return base;
  }, [input, noise, v]);

  const inStretch = useMemo(() => [percentile(src, 0.02), percentile(src, 0.98)], [src]);
  const out = useMemo(() => runFilter(src, def, weights, divisor), [src, def, weights, divisor]);
  const outStretch = useMemo(() => {
    if (def.kind === 'smooth') return inStretch;
    if (def.kind === 'diverging') {
      const a = percentile(out.map(Math.abs), 0.98) || 1;
      return [-a, a];
    }
    if (def.kind === 'magnitude') return [0, percentile(out, 0.98) || 1];
    return [percentile(out, 0.02), percentile(out, 0.98)];
  }, [out, def, inStretch]);

  const grey = (x, [lo, hi]) => {
    const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo || 1)));
    return [t * 255, t * 255, t * 255];
  };
  const inColor = (i) => grey(src[i], inStretch);
  const outColor = (i) => {
    const x = out[i];
    const [lo, hi] = outStretch;
    if (def.kind === 'diverging') return rampRgb(Math.max(0, Math.min(1, (x - lo) / (hi - lo))), 'rdbu');
    if (def.kind === 'magnitude') return rampRgb(Math.max(0, Math.min(1, x / hi)), 'magma');
    return grey(x, outStretch);
  };

  const size = def.rank || 3;
  const shown = def.value === 'gauss5' ? 5 : size;
  const vals = windowValues(src, cell[0], cell[1], shown);
  const k = (shown - 1) / 2;
  const marker = <rect x={cell[0] - k} y={cell[1] - k} width={shown} height={shown} fill="none" stroke="#f59e0b" strokeWidth={2} vectorEffect="non-scaling-stroke" pointerEvents="none" />;
  const fv = (x) => fmt(x, input.d);

  let working;
  if (def.rank) {
    const s = [...vals].sort((a, b) => a - b);
    working = (
      <div className="text-xs text-stone-700 leading-relaxed">
        Sorted: <span className="font-mono">{s.map((x, j) => (j === (s.length - 1) / 2 ? `[${fv(x)}]` : fv(x))).join(' ')}</span>
        <div className="mt-1">
          The median is the middle value, <b className="font-mono">{fv(median(vals))}</b>. One extreme value cannot drag it, unlike the mean.
        </div>
      </div>
    );
  } else if (def.kind === 'magnitude') {
    const gx = convolveAt(vals, SOBX, 1);
    const gy = convolveAt(vals, SOBY, 1);
    working = (
      <div className="text-xs font-mono text-stone-700">
        x = {fmt(gx, input.d)}, y = {fmt(gy, input.d)}
        <br />√(x² + y²) = <b>{fmt(Math.hypot(gx, gy), input.d)}</b>
      </div>
    );
  } else if (shown === 3) {
    const terms = vals.map((x, j) => (weights[j] === 0 ? null : `${weights[j]} × ${fv(x)}`)).filter(Boolean);
    const sum = convolveAt(vals, weights, 1);
    working = (
      <div className="text-xs font-mono text-stone-700 leading-relaxed break-words">
        {terms.join(' + ').replace(/\+ -/g, '− ')}
        <br />= {fmt(sum, input.d)}
        {divisor !== 1 && (
          <>
            {' '}
            ÷ {divisor} = <b>{fmt(sum / divisor, input.d)}</b>
          </>
        )}
      </div>
    );
  } else {
    working = (
      <div className="text-xs text-stone-700">
        25 weights from 1 to 36, divided by 256: <b className="font-mono">{fv(convolveAt(vals, weights, divisor))}</b>
      </div>
    );
  }

  return (
    <Lab
      aside={
        <>
          <Panel title="Input">
            <Segmented options={INPUTS.map((x) => ({ value: x.value, label: x.label }))} value={inputKey} onChange={setInputKey} />
            <Toggle label="Add salt-and-pepper noise" checked={noise} onChange={setNoise} hint="6% of cells set to very dark or very bright" />
          </Panel>
          <Panel title="Kernel">
            <Select value={kernel} onChange={setKernel} options={KERNELS.map((x) => ({ value: x.value, label: `${x.group}: ${x.label}` }))} />
            {def.rank ? (
              <div className="text-xs text-stone-600">A median filter is not a weighted sum. It sorts the {size * size} values in the window and takes the middle one.</div>
            ) : def.kind === 'magnitude' ? (
              <div className="text-xs text-stone-600">Runs both Sobel kernels and combines them into one edge strength, whatever the edge’s direction.</div>
            ) : (
              <>
                <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.sqrt(weights.length)}, minmax(0, 1fr))` }}>
                  {weights.map((x, j) =>
                    def.value === 'custom' ? (
                      <input
                        key={j}
                        type="text"
                        inputMode="numeric"
                        value={customText[j]}
                        onChange={(e) => setCustomText((cs) => cs.map((y, m) => (m === j ? e.target.value : y)))}
                        className="w-full text-center font-mono text-sm border border-stone-300 rounded-md py-1"
                      />
                    ) : (
                      <div key={j} className={`text-center font-mono ${weights.length > 9 ? 'text-[10px]' : 'text-sm'} rounded-md py-1 ${x > 0 ? 'bg-sky-50 text-sky-800' : x < 0 ? 'bg-rose-50 text-rose-800' : 'bg-stone-50 text-stone-400'}`}>
                        {x}
                      </div>
                    ),
                  )}
                </div>
                <div className="text-xs text-stone-600">{divisor === 1 ? 'The weighted sum is used as it is.' : `The weighted sum is divided by ${divisor}, the sum of the weights, so the output stays on the same scale.`}</div>
              </>
            )}
          </Panel>
          <Panel title={`At cell (${cell[0]}, ${cell[1]})`}>
            <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${shown}, minmax(0, 1fr))` }}>
              {vals.map((x, j) => (
                <div key={j} className={`text-[10px] font-mono text-center rounded py-1 ${j === (vals.length - 1) / 2 ? 'bg-amber-200 font-bold' : 'bg-amber-50'}`}>
                  {fmt(x, inputKey === 'dem' ? 0 : 2)}
                </div>
              ))}
            </div>
            {working}
          </Panel>
        </>
      }
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <Figure caption="Input">
          <ValleyMap color={inColor} deps={[src]} onHover={(c, r) => c != null && setCell([c, r])} onCell={(c, r) => setCell([c, r])} maxWidth={360}>
            {marker}
          </ValleyMap>
        </Figure>
        <Figure caption={`Output: ${def.label}`}>
          <ValleyMap color={outColor} deps={[out, outStretch, def.kind]} onHover={(c, r) => c != null && setCell([c, r])} onCell={(c, r) => setCell([c, r])} maxWidth={360}>
            {marker}
          </ValleyMap>
        </Figure>
      </div>
      {def.kind === 'diverging' && <RampLegend ramp="rdbu" min={outStretch[0]} max={outStretch[1]} label="Output (red negative, blue positive)" format={(x) => fmt(x, input.d)} />}
      {def.kind === 'magnitude' && <RampLegend ramp="magma" min={0} max={outStretch[1]} label="Edge strength" format={(x) => fmt(x, input.d)} />}
      {noise && (kernel === 'mean3' || kernel === 'gauss3') && <Callout tone="tip">The mean only spreads the noise into grey smudges. Try the median: it throws the extreme values away and keeps the edges sharp.</Callout>}
      {(kernel === 'sobelx' || kernel === 'sobely') && inputKey === 'dem' && (
        <Callout tone="info">On a DEM, the Sobel kernels measure how fast elevation changes across the window. Divide by 8 times the cell size and you have the rise over run in each direction: the same weights that Horn’s method uses to compute slope and aspect in the terrain module.</Callout>
      )}
      {kernel === 'laplacian' && <Callout tone="info">The Laplacian responds to curvature. On a DEM it is positive (blue) in hollows and valley floors and negative (red) on ridges and peaks.</Callout>}
    </Lab>
  );
}
