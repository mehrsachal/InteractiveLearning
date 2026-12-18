// Local distortion of a d3 projection, from finite differences.
// All results are in projected units per radian of arc on a unit sphere;
// divide by a nominal scale to get scale factors.

const rad = Math.PI / 180;

/** Columns of the Jacobian: images of one radian east and one radian north. */
function jacobian(projection, lon, lat, eps = 1e-4) {
  const d = eps / rad; // eps radians, in degrees
  const lat0 = Math.max(-89.99, Math.min(89.99, lat));
  const c = Math.cos(lat0 * rad);
  const pe = projection([lon + d / 2, lat0]);
  const pw = projection([lon - d / 2, lat0]);
  const pn = projection([lon, lat0 + d / 2]);
  const ps = projection([lon, lat0 - d / 2]);
  if (!pe || !pw || !pn || !ps) return null;
  // Screen y points down; flip it so north is +y.
  const ex = (pe[0] - pw[0]) / (eps * c);
  const ey = -(pe[1] - pw[1]) / (eps * c);
  const nx = (pn[0] - ps[0]) / eps;
  const ny = -(pn[1] - ps[1]) / eps;
  return [ex, ey, nx, ny];
}

/**
 * Tissot indicatrix at a point. Returns
 *  h: scale along the meridian, k: along the parallel,
 *  a, b: semi-axes (max and min scale), angle: direction of a (radians, from +x, counter-clockwise),
 *  areaScale: a·b, maxAngle: maximum angular distortion in degrees.
 */
export function tissot(projection, lon, lat) {
  const J = jacobian(projection, lon, lat);
  if (!J) return null;
  const [m00, m10, m01, m11] = J; // M = [[ex, nx], [ey, ny]]
  const h = Math.hypot(m01, m11);
  const k = Math.hypot(m00, m10);
  const E = (m00 + m11) / 2;
  const F = (m00 - m11) / 2;
  const G = (m10 + m01) / 2;
  const H = (m10 - m01) / 2;
  const Q = Math.hypot(E, H);
  const R = Math.hypot(F, G);
  const a = Q + R;
  const b = Math.abs(Q - R);
  const a1 = Math.atan2(G, F);
  const a2 = Math.atan2(H, E);
  const angle = (a2 + a1) / 2;
  const maxAngle = a + b > 0 ? 2 * Math.asin((a - b) / (a + b)) / rad : 0;
  return { h, k, a, b, angle, areaScale: Math.abs(m00 * m11 - m01 * m10), maxAngle };
}
