import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Stat, StatGrid, Callout, MiniTable, RampLegend } from '../../course/kit/ui';
import RasterCanvas from '../../course/kit/RasterCanvas';
import { getValley, N, CELL } from '../../course/studyArea';
import { makeGrid } from '../../course/kit/raster';
import { hillshadeGrid } from '../../course/kit/terrain';
import { rampRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const TYPES = [
  { id: 'byte', name: 'Byte (UInt8)', bits: 8, min: 0, max: 255, int: true, nodata: '255 or 0' },
  { id: 'int16', name: 'Int16', bits: 16, min: -32768, max: 32767, int: true, nodata: '\u221232,768' },
  { id: 'uint16', name: 'UInt16', bits: 16, min: 0, max: 65535, int: true, nodata: '65,535' },
  { id: 'float32', name: 'Float32', bits: 32, min: -3.4e38, max: 3.4e38, int: false, nodata: '\u22129999 or NaN' },
  { id: 'float64', name: 'Float64', bits: 64, min: -Number.MAX_VALUE, max: Number.MAX_VALUE, int: false, nodata: 'NaN' },
];
const SRTM = 3601 * 3601; // one 1-arc-second SRTM tile

function bytes(n) {
  if (n < 1024) return `${fmt(n, 0)} B`;
  if (n < 1024 ** 2) return `${fmt(n / 1024, 1)} KB`;
  if (n < 1024 ** 3) return `${fmt(n / 1024 ** 2, 1)} MB`;
  return `${fmt(n / 1024 ** 3, 2)} GB`;
}

const f32 = new Float32Array(1);
const toF32 = (v) => ((f32[0] = v), f32[0]);

function quantise(dem, mode, bits, type) {
  let min = Infinity;
  let max = -Infinity;
  for (const v of dem.data) (min = Math.min(min, v)), (max = Math.max(max, v));
  const out = makeGrid(dem.w, dem.h, 0, dem);
  let clipped = 0;
  let maxErr = 0;
  if (mode === 'bits') {
    const levels = 2 ** bits - 1;
    const step = (max - min) / levels;
    for (let i = 0; i < dem.data.length; i++) {
      const q = Math.round((dem.data[i] - min) / step);
      out.data[i] = min + q * step;
      maxErr = Math.max(maxErr, Math.abs(out.data[i] - dem.data[i]));
    }
    return { out, min, max, step, levels: levels + 1, clipped, maxErr };
  }
  const t = TYPES.find((x) => x.id === type);
  for (let i = 0; i < dem.data.length; i++) {
    let v = dem.data[i];
    if (t.int) {
      v = Math.round(v);
      if (v > t.max) (v = t.max), clipped++;
      if (v < t.min) (v = t.min), clipped++;
    } else if (t.bits === 32) v = toF32(v);
    out.data[i] = v;
    maxErr = Math.max(maxErr, Math.abs(v - dem.data[i]));
  }
  return { out, min, max, step: t.int ? 1 : 0, levels: t.int ? t.max - t.min + 1 : Infinity, clipped, maxErr };
}

export default function BitDepth() {
  const v = getValley();
  const [mode, setMode] = useState('bits');
  const [bits, setBits] = useState(6);
  const [type, setType] = useState('int16');
  const [row, setRow] = useState(60);

  const q = useMemo(() => quantise(v.dem, mode, bits, type), [v, mode, bits, type]);
  const hill = useMemo(() => hillshadeGrid(q.out), [q]);
  const t = TYPES.find((x) => x.id === type);
  const cellBits = mode === 'bits' ? bits : t.bits;

  const color = (i) => {
    const e = rampRgb(Math.max(0, Math.min(1, (q.out.data[i] - 1150) / 3100)), 'elevation');
    const s = 0.35 + 0.8 * hill.data[i];
    return [Math.min(255, e[0] * s), Math.min(255, e[1] * s), Math.min(255, e[2] * s)];
  };

  // Profile along one row.
  const PW = 600;
  const PH = 170;
  const zs = Array.from({ length: N }, (_, c) => v.dem.data[row * N + c]);
  const qs = Array.from({ length: N }, (_, c) => q.out.data[row * N + c]);
  const lo = Math.min(...zs, ...qs) - 40;
  const hi = Math.max(...zs, ...qs) + 40;
  const px = (c) => (c / (N - 1)) * PW;
  const py = (z) => PH - ((z - lo) / (hi - lo)) * PH;
  const stepPath = qs.map((z, c) => `${c ? 'L' : 'M'}${px(Math.max(0, c - 0.5))},${py(z)}L${px(Math.min(N - 1, c + 0.5))},${py(z)}`).join('');

  return (
    <Lab
      aside={
        <>
          <Panel title="How the elevations are stored">
            <Segmented
              options={[
                { value: 'bits', label: 'Bits with scale and offset' },
                { value: 'types', label: 'Data types, metres as is' },
              ]}
              value={mode}
              onChange={setMode}
              wrap
            />
            {mode === 'bits' ? (
              <>
                <Slider label="Bits per cell" value={bits} min={1} max={16} step={1} onChange={setBits} format={(b) => `${b} bit${b > 1 ? 's' : ''}`} />
                <div className="text-xs text-stone-500 font-mono">
                  value = {fmt(q.min, 0)} + stored × {fmt(q.step, q.step < 1 ? 3 : 1)}
                </div>
              </>
            ) : (
              <Segmented options={TYPES.map((x) => ({ value: x.id, label: x.name }))} value={type} onChange={setType} wrap />
            )}
            <StatGrid>
              <Stat label="Possible values" value={q.levels === Infinity ? 'about 4 billion+' : q.levels.toLocaleString()} hint={mode === 'bits' ? `2^${bits}` : `${t.bits} bits`} />
              <Stat label="Smallest step" value={mode === 'bits' ? `${fmt(q.step, q.step < 1 ? 3 : 1)} m` : t.int ? '1 m' : 'tiny'} />
              <Stat label="Worst rounding error" value={`${fmt(q.maxErr, q.maxErr < 0.01 ? 5 : q.maxErr < 1 ? 3 : 1)} m`} tone={q.maxErr > 5 ? 'bad' : 'neutral'} />
              <Stat label="Cells clipped" value={q.clipped.toLocaleString()} tone={q.clipped ? 'bad' : 'good'} hint={q.clipped ? `stuck at ${t.max}` : 'all values fit'} />
            </StatGrid>
          </Panel>
          <Panel title="File size, uncompressed">
            <StatGrid>
              <Stat label="This DEM" value={bytes((N * N * cellBits) / 8)} hint={`${N} × ${N} cells`} />
              <Stat label="One SRTM tile" value={bytes((SRTM * cellBits) / 8)} hint="3,601 × 3,601 cells" />
            </StatGrid>
          </Panel>
        </>
      }
    >
      <Figure caption={`Elevation with hillshade, recomputed from the stored values. ${N} × ${N} cells of ${CELL} m. The line marks the profile below.`}>
        <RasterCanvas w={N} h={N} color={color} deps={[q, hill]} maxWidth={560} onCell={(c, r) => setRow(r)}>
          <line x1={0} y1={row + 0.5} x2={N} y2={row + 0.5} stroke="#fff" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeDasharray="4 3" />
        </RasterCanvas>
      </Figure>
      <RampLegend ramp="elevation" min={1150} max={4250} label="Elevation (m)" format={(x) => x.toLocaleString()} />
      <Figure caption="Elevation profile west to east along the dashed line. Grey is the true surface, purple what the stored values say. Click the map to move the line.">
        <svg viewBox={`-40 -10 ${PW + 50} ${PH + 30}`} className="w-full block">
          {[0, 0.5, 1].map((k) => {
            const z = lo + k * (hi - lo);
            return (
              <g key={k}>
                <line x1={0} x2={PW} y1={py(z)} y2={py(z)} stroke="#e7e5e4" />
                <text x={-6} y={py(z) + 4} textAnchor="end" fontSize={11} className="fill-stone-500">
                  {fmt(z, 0)}
                </text>
              </g>
            );
          })}
          <path d={zs.map((z, c) => `${c ? 'L' : 'M'}${px(c)},${py(z)}`).join('')} fill="none" stroke="#a8a29e" strokeWidth={4} />
          <path d={stepPath} fill="none" stroke="#7c3aed" strokeWidth={1.8} />
          <text x={PW / 2} y={PH + 18} textAnchor="middle" fontSize={11} className="fill-stone-500">
            12 km west to east, row {row}
          </text>
        </svg>
      </Figure>
      {mode === 'types' && (
        <MiniTable
          columns={[
            { key: 'name', label: 'Type' },
            { key: 'range', label: 'Range', mono: true },
            { key: 'bytes', label: 'Bytes per cell', align: 'right' },
            { key: 'nodata', label: 'Typical NoData' },
          ]}
          rows={TYPES.map((x) => ({
            key: x.id,
            id: x.id,
            name: x.name,
            range: x.int ? `${x.min.toLocaleString()} to ${x.max.toLocaleString()}` : `±${x.max.toExponential(1)}, decimals`,
            bytes: x.bits / 8,
            nodata: x.nodata,
          }))}
          highlight={(r) => r.id === type}
          onRowClick={(r) => setType(r.id)}
        />
      )}
      {mode === 'types' && q.clipped > 0 && (
        <Callout tone="bad">
          A Byte cannot hold numbers above 255, and every elevation here is over 1,100 m. Each of those cells is clipped to 255 and the terrain is lost. Some tools wrap the value round instead (1,300 becomes 20), which is worse because the result looks like real data.
        </Callout>
      )}
      {mode === 'bits' && q.step > 10 && (
        <Callout tone="warn">Each step is {fmt(q.step, 0)} m, so gentle slopes become flat terraces with sudden drops between them. Slope and hillshade calculated from these values show the steps, not the terrain.</Callout>
      )}
    </Lab>
  );
}
