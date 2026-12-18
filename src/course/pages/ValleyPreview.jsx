// A small shaded-relief picture of the Sarwan Valley for the home page.
import { useEffect, useRef } from 'react';
import { getValley, LANDCOVER, N } from '../studyArea';
import { hexToRgb } from '../kit/ramps';

export default function ValleyPreview({ className }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = getValley();
    const cv = ref.current;
    cv.width = N;
    cv.height = N;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(N, N);
    const pal = LANDCOVER.map((c) => hexToRgb(c.color));
    for (let i = 0; i < N * N; i++) {
      const base = pal[v.landcover.data[i]];
      const h = v.hill.data[i];
      const s = 0.45 + 0.75 * h;
      img.data[i * 4] = Math.min(255, base[0] * s);
      img.data[i * 4 + 1] = Math.min(255, base[1] * s);
      img.data[i * 4 + 2] = Math.min(255, base[2] * s);
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, []);
  return <canvas ref={ref} className={className} style={{ imageRendering: 'auto' }} aria-label="Shaded relief map of the fictional Sarwan Valley" />;
}
