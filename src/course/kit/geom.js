// Planar geometry helpers. Points are [x, y]; rings are arrays of points
// (first point not repeated unless stated).

export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function lineLength(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]);
  return s;
}

// Shoelace formula. Positive when the ring runs counter-clockwise in a y-up
// system (clockwise on screen, where y points down).
export function signedArea(ring) {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

export const area = (ring) => Math.abs(signedArea(ring));

export function perimeter(ring) {
  return lineLength([...ring, ring[0]]);
}

export function centroid(ring) {
  let cx = 0;
  let cy = 0;
  const a = signedArea(ring);
  if (Math.abs(a) < 1e-12) {
    const n = ring.length || 1;
    return [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n];
  }
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    const f = x1 * y2 - x2 * y1;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  return [cx / (6 * a), cy / (6 * a)];
}

export function bbox(pts) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}

// Ray casting (crossing number). Casts a ray from p towards +x and counts edge
// crossings; also returns the crossing points so a lesson can draw them.
export function pointInPolygon(p, ring) {
  const [px, py] = p;
  const crossings = [];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    // Half-open rule: an edge counts if it straddles the ray's y.
    if (yi > py !== yj > py) {
      const x = xj + ((py - yj) * (xi - xj)) / (yi - yj);
      if (x > px) crossings.push([x, py]);
    }
  }
  return { inside: crossings.length % 2 === 1, crossings };
}

export function distToSegment(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const q = [a[0] + t * dx, a[1] + t * dy];
  return { d: dist(p, q), q, t };
}

export function distToPolyline(p, pts) {
  let best = { d: Infinity, q: null };
  for (let i = 1; i < pts.length; i++) {
    const r = distToSegment(p, pts[i - 1], pts[i]);
    if (r.d < best.d) best = r;
  }
  return best;
}

// Proper segment intersection; returns the point or null.
export function segmentIntersection(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]];
  const s = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [a[0] + t * r[0], a[1] + t * r[1]];
}

// Douglas–Peucker. Returns the kept indices and, if `trace` is passed, pushes
// each step ({ from, to, far, d, kept }) so a lesson can replay the algorithm.
export function douglasPeucker(pts, tolerance, trace) {
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [from, to] = stack.pop();
    let far = -1;
    let dmax = -1;
    for (let i = from + 1; i < to; i++) {
      const { d } = distToSegment(pts[i], pts[from], pts[to]);
      if (d > dmax) {
        dmax = d;
        far = i;
      }
    }
    const kept = far >= 0 && dmax > tolerance;
    if (trace && far >= 0) trace.push({ from, to, far, d: dmax, kept });
    if (kept) {
      keep[far] = 1;
      stack.push([far, to]);
      stack.push([from, far]);
    }
  }
  return pts.map((_, i) => i).filter((i) => keep[i]);
}

export function circleRing(cx, cy, r, n = 48) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

export function ringPath(ring, close = true) {
  if (!ring.length) return '';
  return ring.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join('') + (close ? 'Z' : '');
}

// Path for a polygon-clipping MultiPolygon ([[[x,y],...], ...] per polygon).
export function multiPolygonPath(mp) {
  return mp
    .map((poly) => poly.map((ring) => ringPath(ring.slice(0, -1).length ? ring.slice(0, -1) : ring)).join(''))
    .join('');
}

export function multiPolygonArea(mp) {
  let s = 0;
  for (const poly of mp)
    poly.forEach((ring, k) => {
      const a = area(ring);
      s += k === 0 ? a : -a;
    });
  return s;
}

export function convexHull(points) {
  const pts = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

export const fmt = (v, d = 1) =>
  Number.isFinite(v) ? v.toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–';
