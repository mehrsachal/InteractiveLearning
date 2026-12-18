// Pointer helpers for SVG figures, and small number utilities.
// Convert a pointer event to SVG viewBox coordinates.
export function svgPoint(svg, evt) {
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX;
  pt.y = evt.clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return [0, 0];
  const p = pt.matrixTransform(ctm.inverse());
  return [p.x, p.y];
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
