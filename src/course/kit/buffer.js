// Vector buffers built the way most GIS software builds them: each arc is
// approximated by straight segments (q per quarter circle), every segment of
// a line becomes a capsule, and the pieces are dissolved with a union.
import polygonClipping from 'polygon-clipping';

function arc(c, r, a0, a1, q) {
  const steps = Math.max(1, Math.round(((a1 - a0) / (Math.PI / 2)) * q));
  const out = [];
  for (let k = 0; k <= steps; k++) {
    const a = a0 + ((a1 - a0) * k) / steps;
    out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
  }
  return out;
}

const closeRing = (r) => [...r, r[0]];

export function circlePoly(c, r, q) {
  const pts = arc(c, r, 0, 2 * Math.PI, q).slice(0, -1);
  return [closeRing(pts)];
}

// One segment's buffer. roundA / roundB choose a round or flat end.
function capsule(a, b, r, q, roundA = true, roundB = true) {
  const th = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const n = [-Math.sin(th) * r, Math.cos(th) * r];
  const ring = [];
  if (roundB) ring.push(...arc(b, r, th - Math.PI / 2, th + Math.PI / 2, q));
  else ring.push([b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]);
  if (roundA) ring.push(...arc(a, r, th + Math.PI / 2, th + (3 * Math.PI) / 2, q));
  else ring.push([a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]]);
  return [closeRing(ring)];
}

export function bufferPoints(points, r, q) {
  return points.map((p) => [circlePoly(p, r, q)]);
}

export function dissolve(multis) {
  if (!multis.length) return [];
  return polygonClipping.union(...multis);
}

export function bufferLines(lines, r, q, cap = 'round') {
  const parts = [];
  for (const line of lines) {
    for (let i = 0; i < line.length - 1; i++) {
      const first = i === 0;
      const last = i === line.length - 2;
      parts.push(capsule(line[i], line[i + 1], r, q, cap === 'round' || !first, cap === 'round' || !last));
    }
  }
  return polygonClipping.union(...parts);
}

// Positive r grows the polygon, negative r shrinks it.
export function bufferPolygon(ring, r, q) {
  const poly = [closeRing(ring)];
  if (r === 0) return [poly];
  const rr = Math.abs(r);
  const parts = ring.map((p, i) => capsule(p, ring[(i + 1) % ring.length], rr, q));
  const band = polygonClipping.union(...parts);
  return r > 0 ? polygonClipping.union(poly, band) : polygonClipping.difference(poly, band);
}

export function vertexCount(mp) {
  let n = 0;
  for (const poly of mp) for (const ring of poly) n += ring.length - 1;
  return n;
}

// Even-odd test against every ring of a MultiPolygon.
export function inMulti(p, mp) {
  let inside = false;
  for (const poly of mp)
    for (const ring of poly)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > p[1] !== yj > p[1] && xj + ((p[1] - yj) * (xi - xj)) / (yi - yj) > p[0]) inside = !inside;
      }
  return inside;
}
