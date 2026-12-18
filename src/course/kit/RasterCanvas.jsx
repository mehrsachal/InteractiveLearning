// Draws a grid of cells onto a canvas (one pixel per cell, scaled up crisply)
// with an SVG overlay that shares the same coordinate system: (0,0) is the
// top-left corner of the top-left cell and each cell is 1 unit wide.
import { useEffect, useRef } from 'react';
import { svgPoint } from './interact';

export default function RasterCanvas({
  w,
  h,
  color, // (i, c, r) => [r, g, b] or [r, g, b, a]
  deps = [],
  onCell, // (c, r, evt) on click
  onHover, // (c, r | null)
  children,
  grid = false,
  className = '',
  maxWidth,
  aspect,
}) {
  const canvasRef = useRef(null);
  const svgRef = useRef(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(w, h);
    for (let r = 0; r < h; r++)
      for (let c = 0; c < w; c++) {
        const i = r * w + c;
        const col = color(i, c, r);
        const o = i * 4;
        img.data[o] = col[0];
        img.data[o + 1] = col[1];
        img.data[o + 2] = col[2];
        img.data[o + 3] = col.length > 3 ? col[3] : 255;
      }
    ctx.putImageData(img, 0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, ...deps]);

  const toCell = (e) => {
    const [x, y] = svgPoint(svgRef.current, e);
    const c = Math.floor(x);
    const r = Math.floor(y);
    if (c < 0 || r < 0 || c >= w || r >= h) return null;
    return [c, r, x, y];
  };

  return (
    <div className={`relative w-full mx-auto ${className}`} style={{ maxWidth, aspectRatio: aspect ?? `${w} / ${h}` }}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full rounded-lg" style={{ imageRendering: 'pixelated' }} />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        onClick={(e) => {
          if (!onCell) return;
          const p = toCell(e);
          if (p) onCell(p[0], p[1], e, p[2], p[3]);
        }}
        onPointerMove={(e) => {
          if (!onHover) return;
          const p = toCell(e);
          onHover(p ? p[0] : null, p ? p[1] : null, p ? p[2] : null, p ? p[3] : null);
        }}
        onPointerLeave={() => onHover && onHover(null, null)}
        style={{ cursor: onCell ? 'crosshair' : undefined }}
      >
        {grid && (
          <g stroke="rgba(0,0,0,0.18)" strokeWidth={0.04} vectorEffect="non-scaling-stroke">
            {Array.from({ length: w + 1 }, (_, i) => (
              <line key={`v${i}`} x1={i} y1={0} x2={i} y2={h} vectorEffect="non-scaling-stroke" strokeWidth={0.6} />
            ))}
            {Array.from({ length: h + 1 }, (_, i) => (
              <line key={`h${i}`} x1={0} y1={i} x2={w} y2={i} vectorEffect="non-scaling-stroke" strokeWidth={0.6} />
            ))}
          </g>
        )}
        {children}
      </svg>
    </div>
  );
}
