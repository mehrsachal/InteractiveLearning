// Interpolation helpers: IDW, cross-validation, semivariograms and ordinary kriging.
// Points are { x, y, v } in any consistent unit (the lessons use cells).

// Inverse distance weighting at (x, y).
// opts: { power, k (nearest k, 0 = all), radius (0 = none), exclude (index to leave out) }
// Returns { value, used: [{ i, d, w }] } with weights summing to 1.
export function idwAt(points, x, y, { power = 2, k = 0, radius = 0, exclude = -1 } = {}) {
  let cand = [];
  for (let i = 0; i < points.length; i++) {
    if (i === exclude) continue;
    const d = Math.hypot(points[i].x - x, points[i].y - y);
    if (d < 1e-9) return { value: points[i].v, used: [{ i, d: 0, w: 1 }] };
    if (radius > 0 && d > radius) continue;
    cand.push({ i, d });
  }
  if (k > 0 && cand.length > k) {
    cand.sort((a, b) => a.d - b.d);
    cand = cand.slice(0, k);
  }
  if (!cand.length) return { value: NaN, used: [] };
  let sw = 0;
  for (const c of cand) {
    c.w = 1 / Math.pow(c.d, power);
    sw += c.w;
  }
  let value = 0;
  for (const c of cand) {
    c.w /= sw;
    value += c.w * points[c.i].v;
  }
  return { value, used: cand };
}

// Leave-one-out cross-validation with any predictor(points, x, y, exclude) -> number.
export function leaveOneOut(points, predict) {
  const rows = points.map((p, i) => {
    const pred = predict(points, p.x, p.y, i);
    return { i, obs: p.v, pred, err: pred - p.v };
  });
  return { rows, ...errorStats(rows) };
}

export function errorStats(rows) {
  const ok = rows.filter((r) => Number.isFinite(r.err));
  const n = ok.length || 1;
  const me = ok.reduce((s, r) => s + r.err, 0) / n;
  const mae = ok.reduce((s, r) => s + Math.abs(r.err), 0) / n;
  const rmse = Math.sqrt(ok.reduce((s, r) => s + r.err * r.err, 0) / n);
  return { me, mae, rmse, n: ok.length };
}

// Ordinary least squares y = a + b x.
export function linearFit(xs, ys) {
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  const b = sxx ? sxy / sxx : 0;
  return { a: my - b * mx, b, r2: sxx && syy ? (sxy * sxy) / (sxx * syy) : 0 };
}

// ---------- Semivariograms ----------

// Model semivariance at lag h. nugget + partial sill = sill.
// `range` is the practical range (where the model reaches about 95% of the
// partial sill for the exponential and Gaussian models).
export const VARIOGRAM_MODELS = {
  spherical: (h, r) => (h >= r ? 1 : 1.5 * (h / r) - 0.5 * (h / r) ** 3),
  exponential: (h, r) => 1 - Math.exp((-3 * h) / r),
  gaussian: (h, r) => 1 - Math.exp((-3 * h * h) / (r * r)),
};

export function variogramModel(model, { nugget, psill, range }) {
  const f = VARIOGRAM_MODELS[model];
  return (h) => (h <= 0 ? 0 : nugget + psill * f(h, range));
}

// All point pairs: [{ a, b, h, g }] with g = half the squared difference.
export function variogramCloud(points) {
  const pairs = [];
  for (let a = 0; a < points.length; a++)
    for (let b = a + 1; b < points.length; b++) {
      const h = Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
      pairs.push({ a, b, h, g: 0.5 * (points[a].v - points[b].v) ** 2 });
    }
  return pairs;
}

// Bin the cloud into lags of width `lag` up to `maxLag`.
export function empiricalVariogram(pairs, lag, maxLag) {
  const nb = Math.max(1, Math.floor(maxLag / lag));
  const bins = Array.from({ length: nb }, (_, k) => ({ k, from: k * lag, to: (k + 1) * lag, n: 0, sumH: 0, sumG: 0 }));
  for (const p of pairs) {
    const k = Math.floor(p.h / lag);
    if (k >= nb) continue;
    bins[k].n++;
    bins[k].sumH += p.h;
    bins[k].sumG += p.g;
  }
  return bins.map((b) => ({ ...b, h: b.n ? b.sumH / b.n : (b.from + b.to) / 2, g: b.n ? b.sumG / b.n : NaN }));
}

// Weighted least squares fit (weights = pair count / model^2, as in Cressie 1985)
// by a coarse-to-fine grid search. Returns { nugget, psill, range, sse }.
export function fitVariogram(bins, model, maxLag) {
  const ok = bins.filter((b) => b.n > 0 && Number.isFinite(b.g));
  if (!ok.length) return { nugget: 0, psill: 1, range: maxLag / 2 };
  const gmax = Math.max(...ok.map((b) => b.g));
  const f = VARIOGRAM_MODELS[model];
  const score = (nug, ps, r) => {
    let s = 0;
    for (const b of ok) {
      const m = nug + ps * f(b.h, r);
      const w = b.n / Math.max(m * m, 1e-9);
      s += w * (b.g - m) ** 2;
    }
    return s;
  };
  let best = { nugget: 0, psill: gmax, range: maxLag / 2, sse: Infinity };
  const search = (nugs, sills, ranges) => {
    for (const nug of nugs)
      for (const sill of sills) {
        if (sill <= nug) continue;
        for (const r of ranges) {
          const s = score(nug, sill - nug, r);
          if (s < best.sse) best = { nugget: nug, psill: sill - nug, range: r, sse: s };
        }
      }
  };
  const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
  search(lin(0, gmax * 0.8, 17), lin(gmax * 0.2, gmax * 1.4, 25), lin(maxLag * 0.05, maxLag * 1.2, 30));
  for (let pass = 0; pass < 2; pass++) {
    const { nugget, psill, range } = best;
    const sill = nugget + psill;
    search(
      lin(Math.max(0, nugget - gmax * 0.08), nugget + gmax * 0.08, 9),
      lin(Math.max(1e-9, sill - gmax * 0.1), sill + gmax * 0.1, 9),
      lin(Math.max(maxLag * 0.02, range - maxLag * 0.08), range + maxLag * 0.08, 9),
    );
  }
  return best;
}

// ---------- Ordinary kriging ----------

// Solve A x = b in place copies (Gaussian elimination with partial pivoting).
export function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c] || 1e-12;
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / piv;
      if (!f) continue;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / (M[r][r] || 1e-12);
  }
  return x;
}

// Gauss-Jordan inverse with partial pivoting, O(n^3).
export function invert(A) {
  const n = A.length;
  const M = A.map((row, i) => {
    const r = new Float64Array(2 * n);
    for (let j = 0; j < n; j++) r[j] = row[j];
    r[n + i] = 1;
    return r;
  });
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c] || 1e-12;
    for (let k = 0; k < 2 * n; k++) M[c][k] /= piv;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c];
      if (!f) continue;
      for (let k = c; k < 2 * n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row) => Array.from(row.subarray(n)));
}

// Ordinary kriging system in semivariance form, built once for a set of points.
// predict(x, y) -> { value, variance, weights } using every point.
export function ordinaryKriging(points, gamma) {
  const n = points.length;
  const A = [];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (let j = 0; j < n; j++) row.push(i === j ? 0 : gamma(Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y)));
    row.push(1);
    A.push(row);
  }
  A.push([...new Array(n).fill(1), 0]);
  const Q = invert(A);
  // Dual weights: the estimate is b . alpha, where b = [gamma(x, xi)..., 1].
  const alpha = Q.map((row) => row.reduce((s, q, k) => s + q * (k < n ? points[k].v : 0), 0));
  const rhs = (x, y) => {
    const b = points.map((p) => gamma(Math.hypot(p.x - x, p.y - y)));
    b.push(1);
    return b;
  };
  return {
    // Estimate only: O(n) per location.
    value(x, y) {
      const b = rhs(x, y);
      let v = 0;
      for (let k = 0; k <= n; k++) v += b[k] * alpha[k];
      return v;
    },
    // Estimate, kriging variance and (optionally) the weights: O(n^2).
    predict(x, y, withWeights = false) {
      const b = rhs(x, y);
      const w = Q.map((row) => row.reduce((s, q, k) => s + q * b[k], 0));
      let value = 0;
      let variance = 0;
      for (let i = 0; i < n; i++) value += w[i] * points[i].v;
      for (let k = 0; k <= n; k++) variance += w[k] * b[k];
      return { value, variance: Math.max(0, variance), weights: withWeights ? w.slice(0, n) : null, mu: w[n] };
    },
    // Leave-one-out predictions without refitting (Dubrule 1983):
    // z_i - zhat_(-i) = alpha_i / Q_ii.
    leaveOneOut() {
      return points.map((p, i) => p.v - alpha[i] / Q[i][i]);
    },
  };
}
