// Transverse Mercator / UTM on the WGS 84 ellipsoid, using Krüger's series
// (accurate to well under a millimetre within a zone).

export const WGS84 = { a: 6378137, f: 1 / 298.257223563 };
const K0 = 0.9996;
const FALSE_E = 500000;
const FALSE_N_SOUTH = 10000000;

const { a, f } = WGS84;
const n = f / (2 - f);
const A = (a / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64 + n ** 6 / 256);
const alpha = [
  n / 2 - (2 / 3) * n ** 2 + (5 / 16) * n ** 3 + (41 / 180) * n ** 4,
  (13 / 48) * n ** 2 - (3 / 5) * n ** 3 + (557 / 1440) * n ** 4,
  (61 / 240) * n ** 3 - (103 / 140) * n ** 4,
  (49561 / 161280) * n ** 4,
];
const beta = [
  n / 2 - (2 / 3) * n ** 2 + (37 / 96) * n ** 3 - (1 / 360) * n ** 4,
  (1 / 48) * n ** 2 + (1 / 15) * n ** 3 - (437 / 1440) * n ** 4,
  (17 / 480) * n ** 3 - (37 / 840) * n ** 4,
  (4397 / 161280) * n ** 4,
];
const e = Math.sqrt(f * (2 - f));
const rad = Math.PI / 180;

export const utmZone = (lon) => Math.min(60, Math.max(1, Math.floor((lon + 180) / 6) + 1));
export const centralMeridian = (zone) => zone * 6 - 183;

// Transverse Mercator with a chosen central meridian and scale factor.
// Returns easting/northing before false origins, plus point scale factor k.
export function tmForward(latDeg, lonDeg, lon0Deg, k0 = K0) {
  const phi = latDeg * rad;
  const lam = (lonDeg - lon0Deg) * rad;
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - e * Math.atanh(e * Math.sin(phi)));
  const xiP = Math.atan2(t, Math.cos(lam));
  const etaP = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
  let xi = xiP;
  let eta = etaP;
  let p = 1;
  let q = 0;
  for (let j = 1; j <= 4; j++) {
    xi += alpha[j - 1] * Math.sin(2 * j * xiP) * Math.cosh(2 * j * etaP);
    eta += alpha[j - 1] * Math.cos(2 * j * xiP) * Math.sinh(2 * j * etaP);
    p += 2 * j * alpha[j - 1] * Math.cos(2 * j * xiP) * Math.cosh(2 * j * etaP);
    q += 2 * j * alpha[j - 1] * Math.sin(2 * j * xiP) * Math.sinh(2 * j * etaP);
  }
  const x = k0 * A * eta;
  const y = k0 * A * xi;
  // Point scale factor.
  const sinPhi = Math.sin(phi);
  const k =
    ((k0 * A) / a) *
    Math.sqrt(1 - e * e * sinPhi * sinPhi) *
    Math.sqrt(1 + Math.tan(phi) ** 2) /
    Math.sqrt(t * t + Math.cos(lam) ** 2) *
    Math.sqrt(p * p + q * q);
  return { x, y, k };
}

export function tmInverse(x, y, lon0Deg, k0 = K0) {
  const xi = y / (k0 * A);
  const eta = x / (k0 * A);
  let xiP = xi;
  let etaP = eta;
  for (let j = 1; j <= 4; j++) {
    xiP -= beta[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
    etaP -= beta[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
  }
  const tauP = Math.sin(xiP) / Math.sqrt(Math.sinh(etaP) ** 2 + Math.cos(xiP) ** 2);
  let tau = tauP;
  for (let it = 0; it < 6; it++) {
    const sigma = Math.sinh(e * Math.atanh((e * tau) / Math.sqrt(1 + tau * tau)));
    const tauPi = tau * Math.sqrt(1 + sigma * sigma) - sigma * Math.sqrt(1 + tau * tau);
    const dTau = ((tauP - tauPi) / Math.sqrt(1 + tauPi * tauPi)) * ((1 + (1 - e * e) * tau * tau) / ((1 - e * e) * Math.sqrt(1 + tau * tau)));
    tau += dTau;
    if (Math.abs(dTau) < 1e-12) break;
  }
  const lat = Math.atan(tau) / rad;
  const lon = lon0Deg + Math.atan2(Math.sinh(etaP), Math.cos(xiP)) / rad;
  return { lat, lon };
}

export function toUTM(lat, lon, forceZone) {
  const zone = forceZone || utmZone(lon);
  const { x, y, k } = tmForward(lat, lon, centralMeridian(zone));
  return { zone, hemisphere: lat >= 0 ? 'N' : 'S', easting: x + FALSE_E, northing: lat >= 0 ? y : y + FALSE_N_SOUTH, k };
}

export function fromUTM(easting, northing, zone, hemisphere = 'N') {
  return tmInverse(easting - FALSE_E, hemisphere === 'S' ? northing - FALSE_N_SOUTH : northing, centralMeridian(zone));
}

// Degrees to degrees, minutes, seconds text.
export function toDMS(deg, posLetter, negLetter, secDecimals = 1) {
  const sign = deg < 0 ? negLetter : posLetter;
  let x = Math.abs(deg);
  let d = Math.floor(x);
  let m = Math.floor((x - d) * 60);
  let s = ((x - d) * 60 - m) * 60;
  if (Number(s.toFixed(secDecimals)) >= 60) {
    s = 0;
    m += 1;
  }
  if (m >= 60) {
    m = 0;
    d += 1;
  }
  return `${d}° ${String(m).padStart(2, '0')}′ ${s.toFixed(secDecimals).padStart(secDecimals ? 3 + secDecimals : 2, '0')}″ ${sign}`;
}
