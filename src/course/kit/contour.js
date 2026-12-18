// Contour lines (isolines) from a grid, built on d3-contour. d3-contour returns
// filled polygons whose rings run along the edge of the grid wherever the
// surface is above the level there; for lines we cut those edge runs out.
// Coordinates are in cell units with sample i at i + 0.5, matching the cells
// drawn by RasterCanvas.
import { contours } from 'd3-contour';

const EPS = 1e-9;

// d3-contour pads the grid, so points exactly on the outer border belong to
// the padding, not to the surface. Segments touching them are dropped.
function onBorder(p, w, h) {
  return Math.abs(p[0]) < EPS || Math.abs(p[1]) < EPS || Math.abs(p[0] - w) < EPS || Math.abs(p[1] - h) < EPS;
}

function onSameEdge(a, b, w, h) {
  return onBorder(a, w, h) || onBorder(b, w, h);
}

// Split one closed ring into polylines, dropping segments that touch the border.
function ringToLines(ring, w, h) {
  const n = ring.length - 1; // last point repeats the first
  const keep = [];
  for (let i = 0; i < n; i++) keep.push(!onSameEdge(ring[i], ring[i + 1], w, h));
  if (keep.every(Boolean)) return [ring.slice()];
  if (!keep.some(Boolean)) return [];
  // start just after a dropped segment so runs do not wrap
  const start = keep.findIndex((k, i) => !k && keep[(i + 1) % n]);
  const lines = [];
  let cur = null;
  for (let s = 1; s <= n; s++) {
    const i = (start + s) % n;
    if (keep[i]) {
      if (!cur) cur = [ring[i]];
      cur.push(ring[i + 1]);
    } else if (cur) {
      lines.push(cur);
      cur = null;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function isolines(values, w, h, levels) {
  return contours()
    .size([w, h])
    .thresholds(levels)(values)
    .map((g) => ({
      z: g.value,
      lines: g.coordinates.flatMap((poly) => poly.flatMap((ring) => ringToLines(ring, w, h))),
    }));
}

export function linesPath(lines) {
  return lines.map((l) => 'M' + l.map((p) => `${+p[0].toFixed(2)},${+p[1].toFixed(2)}`).join('L')).join('');
}

// A point roughly in the middle of the longest line, with the direction there,
// for placing a contour label.
export function labelSpot(lines) {
  let best = null;
  let bestLen = 0;
  for (const l of lines) {
    let len = 0;
    for (let i = 1; i < l.length; i++) len += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
    if (len > bestLen) (bestLen = len), (best = l);
  }
  if (!best || bestLen < 8) return null;
  let half = bestLen / 2;
  for (let i = 1; i < best.length; i++) {
    const a = best[i - 1];
    const b = best[i];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (half <= seg) {
      const t = half / seg;
      let ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      if (ang > 90) ang -= 180;
      if (ang < -90) ang += 180;
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, angle: ang };
    }
    half -= seg;
  }
  return null;
}
