// An <svg> with draggable handles. Mark any child with data-handle="id" and
// it can be dragged; onDrag(id, [x, y]) receives the pointer position in the
// SVG's viewBox units. onTap([x, y]) fires for clicks on empty space.
import { useRef } from 'react';
import { svgPoint } from './interact';

export default function DragSvg({ onDrag, onDragEnd, onTap, children, style, ...rest }) {
  const svg = useRef(null);
  const active = useRef(null);
  return (
    <svg
      ref={svg}
      {...rest}
      style={{ touchAction: 'none', ...style }}
      onPointerDown={(e) => {
        const h = e.target.closest?.('[data-handle]');
        if (!h) return;
        e.preventDefault();
        active.current = h.getAttribute('data-handle');
        svg.current?.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (active.current == null || !svg.current) return;
        onDrag?.(active.current, svgPoint(svg.current, e));
      }}
      onPointerUp={() => {
        if (active.current != null) onDragEnd?.(active.current);
        active.current = null;
      }}
      onPointerCancel={() => {
        active.current = null;
      }}
      onClick={(e) => {
        if (!onTap || e.target.closest?.('[data-handle]') || !svg.current) return;
        onTap(svgPoint(svg.current, e));
      }}
    >
      {children}
    </svg>
  );
}
