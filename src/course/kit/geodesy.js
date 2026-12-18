// Distances and bearings on the sphere and on the WGS 84 ellipsoid.
// Angles in degrees at the interface; distances in metres.
import { WGS84 } from './utm';

export const R_EARTH = 6371008.8; // mean Earth radius, metres
const rad = Math.PI / 180;
const deg = 180 / Math.PI;
const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const wrap360 = (d) => ((d % 360) + 360) % 360;

/** Great-circle distance on a sphere (haversine). */
export function haversine([lon1, lat1], [lon2, lat2], R = R_EARTH) {
  const φ1 = lat1 * rad;
  const φ2 = lat2 * rad;
  const dφ = φ2 - φ1;
  const dλ = (lon2 - lon1) * rad;
  const h = Math.sin(dφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial great-circle bearing from point 1 to point 2, degrees clockwise from north. */
export function initialBearing([lon1, lat1], [lon2, lat2]) {
  const φ1 = lat1 * rad;
  const φ2 = lat2 * rad;
  const dλ = (lon2 - lon1) * rad;
  const y = Math.sin(dλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dλ);
  return wrap360(Math.atan2(y, x) * deg);
}

const psi = (φ) => Math.log(Math.tan(Math.PI / 4 + φ / 2));

/** Rhumb line (loxodrome): constant bearing. Returns { distance, bearing }. */
export function rhumb([lon1, lat1], [lon2, lat2], R = R_EARTH) {
  const φ1 = lat1 * rad;
  const φ2 = lat2 * rad;
  const dφ = φ2 - φ1;
  const dλ = wrap180(lon2 - lon1) * rad;
  const dψ = psi(φ2) - psi(φ1);
  const q = Math.abs(dψ) > 1e-12 ? dφ / dψ : Math.cos(φ1);
  return {
    distance: Math.sqrt(dφ * dφ + q * q * dλ * dλ) * R,
    bearing: wrap360(Math.atan2(dλ, dψ) * deg),
  };
}

/** Points along the rhumb line, as [lon, lat] pairs. Longitudes may run past ±180. */
export function rhumbPoints([lon1, lat1], [lon2, lat2], n = 180) {
  const ψ1 = psi(lat1 * rad);
  const ψ2 = psi(lat2 * rad);
  const dλ = wrap180(lon2 - lon1);
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ψ = ψ1 + t * (ψ2 - ψ1);
    const φ = Math.abs(ψ2 - ψ1) > 1e-12 ? (2 * Math.atan(Math.exp(ψ)) - Math.PI / 2) * deg : lat1;
    out.push([lon1 + t * dλ, φ]);
  }
  return out;
}

/**
 * Vincenty's inverse formula on an ellipsoid. Returns { distance, bearing } or null
 * if it fails to converge (nearly antipodal points).
 */
export function vincenty([lon1, lat1], [lon2, lat2], a = WGS84.a, f = WGS84.f) {
  const b = a * (1 - f);
  const L = wrap180(lon2 - lon1) * rad;
  const U1 = Math.atan((1 - f) * Math.tan(lat1 * rad));
  const U2 = Math.atan((1 - f) * Math.tan(lat2 * rad));
  const sinU1 = Math.sin(U1);
  const cosU1 = Math.cos(U1);
  const sinU2 = Math.sin(U2);
  const cosU2 = Math.cos(U2);
  let λ = L;
  let iter = 0;
  let sinσ, cosσ, σ, sinα, cos2α, cos2σm, sinλ, cosλ;
  do {
    sinλ = Math.sin(λ);
    cosλ = Math.cos(λ);
    sinσ = Math.sqrt((cosU2 * sinλ) ** 2 + (cosU1 * sinU2 - sinU1 * cosU2 * cosλ) ** 2);
    if (sinσ === 0) return { distance: 0, bearing: 0 };
    cosσ = sinU1 * sinU2 + cosU1 * cosU2 * cosλ;
    σ = Math.atan2(sinσ, cosσ);
    sinα = (cosU1 * cosU2 * sinλ) / sinσ;
    cos2α = 1 - sinα * sinα;
    cos2σm = cos2α !== 0 ? cosσ - (2 * sinU1 * sinU2) / cos2α : 0;
    const C = (f / 16) * cos2α * (4 + f * (4 - 3 * cos2α));
    const λp = λ;
    λ = L + (1 - C) * f * sinα * (σ + C * sinσ * (cos2σm + C * cosσ * (-1 + 2 * cos2σm * cos2σm)));
    if (Math.abs(λ - λp) < 1e-12) break;
  } while (++iter < 200);
  if (iter >= 200) return null;
  const u2 = (cos2α * (a * a - b * b)) / (b * b);
  const A = 1 + (u2 / 16384) * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)));
  const B = (u2 / 1024) * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
  const dσ = B * sinσ * (cos2σm + (B / 4) * (cosσ * (-1 + 2 * cos2σm * cos2σm) - (B / 6) * cos2σm * (-3 + 4 * sinσ * sinσ) * (-3 + 4 * cos2σm * cos2σm)));
  const distance = b * A * (σ - dσ);
  const bearing = wrap360(Math.atan2(cosU2 * sinλ, cosU1 * sinU2 - sinU1 * cosU2 * cosλ) * deg);
  return { distance, bearing };
}

/** Compass point name for a bearing, 16-wind. */
export function compass(b) {
  const names = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return names[Math.round(wrap360(b) / 22.5) % 16];
}
