// Base-map colours for the Sarwan Valley.
import { LANDCOVER } from '../studyArea';
import { hexToRgb, rampRgb } from '../kit/ramps';

export const FACILITY_COLORS = { hospital: '#dc2626', health: '#f97316', school: '#7c3aed' };

const LC_RGB = LANDCOVER.map((c) => hexToRgb(c.color));

// Colour for one cell of a named base map.
export function baseColor(v, base, i) {
  const h = v.hill.data[i];
  switch (base) {
    case 'hillshade': {
      const g = 255 * (0.12 + 0.88 * h);
      return [g, g, g];
    }
    case 'landcover':
      return LC_RGB[v.landcover.data[i]];
    case 'elevation': {
      const t = (v.dem.data[i] - 1150) / 3100;
      const c = rampRgb(t, 'elevation');
      const s = 0.55 + 0.6 * h;
      return [c[0] * s, c[1] * s, c[2] * s];
    }
    case 'satellite': {
      const st = (x) => 255 * Math.min(1, Math.pow(Math.max(0, x) / 0.32, 0.8));
      return [st(v.bands[2].data[i]), st(v.bands[1].data[i]), st(v.bands[0].data[i])];
    }
    case 'paper':
      return [246, 244, 238];
    case 'relief':
    default: {
      const c = LC_RGB[v.landcover.data[i]];
      const s = 0.5 + 0.7 * h;
      return [Math.min(255, c[0] * s), Math.min(255, c[1] * s), Math.min(255, c[2] * s)];
    }
  }
}

