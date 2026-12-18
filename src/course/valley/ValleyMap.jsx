// The Sarwan Valley as a ready-made map: a raster base plus optional vector
// layers drawn on top, in cell units (0..120 across, 0..120 down).
import { useMemo } from 'react';
import RasterCanvas from '../kit/RasterCanvas';
import { getValley, N } from '../studyArea';
import { baseColor, FACILITY_COLORS as FAC } from './colors';

export default function ValleyMap({
  base = 'relief',
  color, // optional (i, c, r) => rgb, overrides base
  deps = [],
  rivers = false,
  roads = false,
  places = false,
  facilities = false,
  labels = true,
  children,
  onCell,
  onHover,
  maxWidth = 640,
  className = '',
}) {
  const v = getValley();
  const colorFn = color || ((i) => baseColor(v, base, i));
  return (
    <RasterCanvas
      w={N}
      h={N}
      color={colorFn}
      deps={[base, ...deps]}
      onCell={onCell}
      onHover={onHover}
      maxWidth={maxWidth}
      className={className}
    >
      {rivers && <Rivers />}
      {roads && <Roads />}
      {facilities && <Facilities />}
      {places && <Places labels={labels} />}
      {children}
    </RasterCanvas>
  );
}

export function Line({ pts, stroke, width = 2, dash, opacity = 1 }) {
  const d = useMemo(() => pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(''), [pts]);
  return (
    <path
      d={d}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
      vectorEffect="non-scaling-stroke"
    />
  );
}

export function Rivers({ width = 2.5 }) {
  const v = getValley();
  return (
    <g pointerEvents="none">
      <Line pts={v.river} stroke="#1d4ed8" width={width} />
      <Line pts={v.tributary} stroke="#1d4ed8" width={width * 0.7} />
    </g>
  );
}

export function Roads() {
  const v = getValley();
  return (
    <g pointerEvents="none">
      <Line pts={v.roadMain} stroke="#3f3f46" width={3.2} />
      <Line pts={v.roadMain} stroke="#fde68a" width={1.6} />
      <Line pts={v.roadSpur} stroke="#3f3f46" width={2.2} />
      <Line pts={v.roadSpur} stroke="#fef3c7" width={1} />
    </g>
  );
}

export function Places({ labels = true, highlight, onPick }) {
  const v = getValley();
  return (
    <g>
      {v.villages.map((p) => {
        const r = p.type === 'Town' ? 1.6 : p.type === 'Village' ? 1.15 : 0.85;
        const on = highlight === p.id;
        return (
          <g key={p.id} onClick={onPick ? (e) => (e.stopPropagation(), onPick(p)) : undefined} style={{ cursor: onPick ? 'pointer' : undefined }}>
            <circle cx={p.c} cy={p.r} r={r + (on ? 0.8 : 0)} fill={on ? '#f59e0b' : '#fff'} stroke="#111827" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
            {labels && (
              <text
                x={p.c + r + 0.8}
                y={p.r + 1}
                fontSize={p.type === 'Town' ? 3.6 : 2.9}
                fontWeight={p.type === 'Town' ? 700 : 600}
                fill="#111827"
                stroke="#fff"
                strokeWidth={0.7}
                paintOrder="stroke"
                style={{ fontFamily: 'Inter, sans-serif' }}
                pointerEvents="none"
              >
                {p.name}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

export function Facilities({ highlight, onPick }) {
  const v = getValley();
  return (
    <g>
      {v.facilities.map((f) => (
        <rect
          key={f.id}
          x={f.c - 0.9}
          y={f.r - 0.9}
          width={1.8}
          height={1.8}
          fill={FAC[f.kind]}
          stroke={highlight === f.id ? '#f59e0b' : '#fff'}
          strokeWidth={highlight === f.id ? 2.5 : 1.2}
          vectorEffect="non-scaling-stroke"
          transform={f.kind === 'school' ? `rotate(45 ${f.c} ${f.r})` : undefined}
          onClick={onPick ? (e) => (e.stopPropagation(), onPick(f)) : undefined}
          style={{ cursor: onPick ? 'pointer' : undefined }}
        />
      ))}
    </g>
  );
}
