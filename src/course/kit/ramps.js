// Colour ramps used across the course. Each ramp is a list of [t, '#hex'] stops.

const RAMPS = {
  elevation: [
    [0, '#2f6b3a'], [0.18, '#5f9b4c'], [0.38, '#b8c47a'], [0.55, '#d9c58c'],
    [0.72, '#b08a5a'], [0.86, '#8a7766'], [1, '#f5f5f2'],
  ],
  viridis: [
    [0, '#440154'], [0.25, '#3b528b'], [0.5, '#21918c'], [0.75, '#5ec962'], [1, '#fde725'],
  ],
  magma: [
    [0, '#000004'], [0.25, '#51127c'], [0.5, '#b73779'], [0.75, '#fc8961'], [1, '#fcfdbf'],
  ],
  blues: [[0, '#f7fbff'], [0.5, '#6baed6'], [1, '#08306b']],
  greens: [[0, '#f7fcf5'], [0.5, '#74c476'], [1, '#00441b']],
  oranges: [[0, '#fff5eb'], [0.5, '#fd8d3c'], [1, '#7f2704']],
  purples: [[0, '#fcfbfd'], [0.5, '#9e9ac8'], [1, '#3f007d']],
  greys: [[0, '#000000'], [1, '#ffffff']],
  rdbu: [
    [0, '#67001f'], [0.25, '#d6604d'], [0.5, '#f7f7f7'], [0.75, '#4393c3'], [1, '#053061'],
  ],
  brbg: [
    [0, '#543005'], [0.25, '#bf812d'], [0.5, '#f5f5f5'], [0.75, '#35978f'], [1, '#003c30'],
  ],
  ndvi: [
    [0, '#2166ac'], [0.35, '#f7f7f7'], [0.45, '#d8b365'], [0.6, '#a6d96a'], [0.8, '#1a9641'], [1, '#00441b'],
  ],
  aspect: [
    [0, '#e41a1c'], [0.125, '#ff7f00'], [0.25, '#ffff33'], [0.375, '#4daf4a'],
    [0.5, '#00bfc4'], [0.625, '#377eb8'], [0.75, '#984ea3'], [0.875, '#f781bf'], [1, '#e41a1c'],
  ],
};

export const rampNames = Object.keys(RAMPS);

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgbToHex([r, g, b]) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

const cache = {};
function stopsFor(name) {
  if (!cache[name]) cache[name] = (RAMPS[name] || RAMPS.viridis).map(([t, hex]) => [t, hexToRgb(hex)]);
  return cache[name];
}

// t in 0..1 -> [r, g, b]
export function rampRgb(t, name = 'viridis') {
  const stops = stopsFor(name);
  if (!Number.isFinite(t)) return [0, 0, 0];
  const x = Math.max(0, Math.min(1, t));
  for (let i = 1; i < stops.length; i++) {
    if (x <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      const f = t1 === t0 ? 0 : (x - t0) / (t1 - t0);
      return [c0[0] + (c1[0] - c0[0]) * f, c0[1] + (c1[1] - c0[1]) * f, c0[2] + (c1[2] - c0[2]) * f];
    }
  }
  return stops[stops.length - 1][1];
}

export function rampHex(t, name) {
  return rgbToHex(rampRgb(t, name));
}

// CSS linear-gradient for a legend bar.
export function rampCss(name = 'viridis', direction = 'to right') {
  const stops = (RAMPS[name] || RAMPS.viridis).map(([t, hex]) => `${hex} ${Math.round(t * 100)}%`);
  return `linear-gradient(${direction}, ${stops.join(', ')})`;
}

// n evenly spaced class colours from a ramp.
export function rampClasses(n, name = 'viridis') {
  if (n <= 1) return [rampHex(0.5, name)];
  return Array.from({ length: n }, (_, i) => rampHex(i / (n - 1), name));
}

// Qualitative palette (ColorBrewer Set2 + Dark2 mix) for categories.
export const qualitative = ['#1b9e77', '#d95f02', '#7570b3', '#e7298a', '#66a61e', '#e6ab02', '#a6761d', '#666666'];
