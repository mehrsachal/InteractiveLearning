// A small DE-9IM engine for one polygon (A) against a polygon, line or point
// (B). Built for lessons: coordinates are expected on a whole-number grid so
// that "on the boundary" tests are exact.
import polygonClipping from 'polygon-clipping';
import { area } from './geom';

const EPS = 1e-9;
const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

export function onSegment(p, a, b) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  if (Math.abs(cross(a, b, p)) / len > EPS) return false;
  return p[0] >= Math.min(a[0], b[0]) - EPS && p[0] <= Math.max(a[0], b[0]) + EPS && p[1] >= Math.min(a[1], b[1]) - EPS && p[1] <= Math.max(a[1], b[1]) + EPS;
}

// 'I' (interior), 'B' (boundary) or 'E' (exterior) of a simple polygon ring.
export function locate(p, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    if (onSegment(p, ring[j], ring[i])) return 'B';
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1]) {
      const x = xj + ((p[1] - yj) * (xi - xj)) / (yi - yj);
      if (x > p[0]) inside = !inside;
    }
  }
  return inside ? 'I' : 'E';
}

// Split segment a-b wherever it meets the ring's boundary, and classify each
// piece by its midpoint. Returns pieces and the split points.
export function splitSegment(a, b, ring) {
  const ts = new Set([0, 1]);
  const d = [b[0] - a[0], b[1] - a[1]];
  const len2 = d[0] * d[0] + d[1] * d[1];
  const tOf = (p) => ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / len2;
  for (let i = 0; i < ring.length; i++) {
    const c = ring[i];
    const e = ring[(i + 1) % ring.length];
    if (onSegment(c, a, b)) ts.add(tOf(c));
    if (onSegment(a, c, e)) ts.add(0);
    if (onSegment(b, c, e)) ts.add(1);
    const den = d[0] * (e[1] - c[1]) - d[1] * (e[0] - c[0]);
    if (Math.abs(den) > EPS) {
      const t = ((c[0] - a[0]) * (e[1] - c[1]) - (c[1] - a[1]) * (e[0] - c[0])) / den;
      const u = ((c[0] - a[0]) * d[1] - (c[1] - a[1]) * d[0]) / den;
      if (t > -EPS && t < 1 + EPS && u > -EPS && u < 1 + EPS) ts.add(Math.min(1, Math.max(0, t)));
    }
  }
  const sorted = [...ts].sort((x, y) => x - y).filter((t, k, arr) => k === 0 || t - arr[k - 1] > 1e-12);
  const at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t];
  const pieces = [];
  for (let k = 0; k < sorted.length - 1; k++) {
    const t0 = sorted[k];
    const t1 = sorted[k + 1];
    pieces.push({ p0: at(t0), p1: at(t1), cls: locate(at((t0 + t1) / 2), ring) });
  }
  const points = sorted.map((t) => ({ t, p: at(t), cls: locate(at(t), ring) }));
  return { pieces, points };
}

function splitPath(pts, closed, ring) {
  const pieces = [];
  const points = [];
  const m = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < m; i++) {
    const s = splitSegment(pts[i], pts[(i + 1) % pts.length], ring);
    pieces.push(...s.pieces);
    for (const q of s.points) {
      const isEnd = !closed && ((i === 0 && q.t === 0) || (i === m - 1 && q.t === 1));
      points.push({ ...q, isEnd });
    }
  }
  return { pieces, points };
}

const close = (r) => [...r, r[0]];
const dim = (cond, d) => (cond ? d : 'F');

// Returns { matrix: 9 chars, II..EE in row-major order, plus extras for drawing }.
export function relate(A, B) {
  const m = Array(9).fill('F');
  // index helpers: rows A (I,B,E), cols B (I,B,E)
  const set = (r, c, v) => (m[r * 3 + c] = v);
  m[8] = '2';
  const extras = {};
  if (B.type === 'point') {
    const cls = locate(B.coords, A);
    set(0, 0, dim(cls === 'I', '0'));
    set(1, 0, dim(cls === 'B', '0'));
    set(2, 0, dim(cls === 'E', '0'));
    set(0, 2, '2');
    set(1, 2, '1');
    extras.point = cls;
  } else if (B.type === 'line') {
    const { pieces, points } = splitPath(B.coords, false, A);
    const has = (c) => pieces.some((p) => p.cls === c);
    set(0, 0, dim(has('I'), '1'));
    set(1, 0, has('B') ? '1' : dim(points.some((q) => !q.isEnd && q.cls === 'B'), '0'));
    set(2, 0, dim(has('E'), '1'));
    const ends = [B.coords[0], B.coords[B.coords.length - 1]].map((p) => locate(p, A));
    set(0, 1, dim(ends.includes('I'), '0'));
    set(1, 1, dim(ends.includes('B'), '0'));
    set(2, 1, dim(ends.includes('E'), '0'));
    set(0, 2, '2');
    set(1, 2, '1');
    extras.pieces = pieces;
  } else {
    const aA = area(A);
    const aB = area(B.coords);
    const inter = polygonClipping.intersection([close(A)], [close(B.coords)]);
    let ai = 0;
    for (const poly of inter) poly.forEach((r, k) => (ai += (k ? -1 : 1) * area(r)));
    set(0, 0, dim(ai > 1e-6, '2'));
    set(0, 2, dim(aA - ai > 1e-6, '2'));
    set(2, 0, dim(aB - ai > 1e-6, '2'));
    const sb = splitPath(B.coords, true, A);
    const sa = splitPath(A, true, B.coords);
    const hasB = (c) => sb.pieces.some((p) => p.cls === c);
    const hasA = (c) => sa.pieces.some((p) => p.cls === c);
    set(0, 1, dim(hasB('I'), '1'));
    set(2, 1, dim(hasB('E'), '1'));
    set(1, 0, dim(hasA('I'), '1'));
    set(1, 2, dim(hasA('E'), '1'));
    set(1, 1, hasB('B') ? '1' : dim(sb.points.some((q) => q.cls === 'B'), '0'));
    extras.inter = inter;
    extras.interArea = ai;
    extras.pieces = sb.pieces;
  }
  return { matrix: m.join(''), ...extras };
}

export function matches(matrix, pattern) {
  for (let i = 0; i < 9; i++) {
    const p = pattern[i];
    const v = matrix[i];
    if (p === '*') continue;
    if (p === 'T' && v === 'F') return false;
    if (p === 'F' && v !== 'F') return false;
    if ('012'.includes(p) && v !== p) return false;
  }
  return true;
}

// Named predicates for A (an area) against B of the given type. Each entry
// lists the patterns that make it true; null means not defined for that pair.
export function predicates(btype) {
  return [
    { name: 'Equals', patterns: ['T*F**FFF*'] },
    { name: 'Disjoint', patterns: ['FF*FF****'] },
    { name: 'Intersects', patterns: ['T********', '*T*******', '***T*****', '****T****'] },
    { name: 'Touches', patterns: ['FT*******', 'F**T*****', 'F***T****'] },
    { name: 'Contains', patterns: ['T*****FF*'] },
    { name: 'Within', patterns: ['T*F**F***'] },
    { name: 'Covers', patterns: ['T*****FF*', '*T****FF*', '***T**FF*', '****T*FF*'] },
    { name: 'Crosses', patterns: btype === 'line' ? ['T*****T**'] : null },
    { name: 'Overlaps', patterns: btype === 'polygon' ? ['T*T***T**'] : null },
  ];
}
