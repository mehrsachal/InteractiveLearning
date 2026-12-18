// Paint a cell grid into a PNG data URL, for use as an SVG <image>.
export function rasterUrl(w, h, color) {
  if (typeof document === 'undefined') return '';
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const c = color(i, i % w, Math.floor(i / w));
    img.data[i * 4] = c[0];
    img.data[i * 4 + 1] = c[1];
    img.data[i * 4 + 2] = c[2];
    img.data[i * 4 + 3] = c.length > 3 ? c[3] : 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv.toDataURL();
}
