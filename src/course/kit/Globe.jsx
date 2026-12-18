// A draggable orthographic globe. Drag to spin it; click to pick a point.
// `children(projection, path)` draws extra layers on top.
import { useMemo, useRef } from 'react';
import { geoOrthographic, geoPath, geoGraticule10 } from 'd3-geo';
import { land, borders } from './world';

const graticule = geoGraticule10();

export default function Globe({ rotate, onRotate, onPick, size = 360, children, showBorders = true, className = '', tilt = true }) {
  const projection = useMemo(
    () =>
      geoOrthographic()
        .scale(size / 2 - 4)
        .translate([size / 2, size / 2])
        .rotate(rotate)
        .clipAngle(90),
    [rotate, size],
  );
  const path = useMemo(() => geoPath(projection), [projection]);
  const start = useRef(null);

  const local = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * size, ((e.clientY - b.top) / b.height) * size];
  };

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={`w-full block select-none ${className}`}
      style={{ touchAction: 'none', cursor: onRotate ? 'grab' : undefined }}
      onPointerDown={(e) => {
        start.current = { p: local(e), rot: rotate, moved: false };
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s || !onRotate) return;
        const [x, y] = local(e);
        const dx = x - s.p[0];
        const dy = y - s.p[1];
        if (Math.abs(dx) + Math.abs(dy) > 3) s.moved = true;
        const k = 180 / (Math.PI * (size / 2));
        const lat = tilt ? Math.max(-90, Math.min(90, s.rot[1] - dy * k)) : s.rot[1];
        onRotate([s.rot[0] + dx * k, lat, s.rot[2] || 0]);
      }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s || s.moved || !onPick) return;
        const ll = projection.invert(local(e));
        if (!ll) return;
        const [x, y] = local(e);
        if (Math.hypot(x - size / 2, y - size / 2) > size / 2 - 4) return;
        onPick(ll);
      }}
    >
      <defs>
        <radialGradient id="globe-shade" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.25" />
        </radialGradient>
      </defs>
      <path d={path({ type: 'Sphere' })} fill="#dbeafe" />
      <path d={path(graticule)} fill="none" stroke="#93c5fd" strokeWidth={0.6} />
      <path d={path(land)} fill="#e7e2d3" stroke="#a8a29e" strokeWidth={0.5} />
      {showBorders && <path d={path(borders)} fill="none" stroke="#c4bfb2" strokeWidth={0.4} />}
      {children?.(projection, path)}
      <path d={path({ type: 'Sphere' })} fill="url(#globe-shade)" stroke="#475569" strokeWidth={1} pointerEvents="none" />
    </svg>
  );
}
