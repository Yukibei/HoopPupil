import { clamp } from "./types";

function distance1d(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k]));
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k]));
    }
    v[++k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
}

export function distanceField(grid: Float64Array, width: number, height: number) {
  const n = Math.max(width, height);
  const f = new Float64Array(n), d = new Float64Array(n);
  const v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) f[y] = grid[y * width + x];
    distance1d(f, height, d, v, z);
    for (let y = 0; y < height; y++) grid[y * width + x] = d[y];
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) f[x] = grid[y * width + x];
    distance1d(f, width, d, v, z);
    for (let x = 0; x < width; x++) grid[y * width + x] = Math.sqrt(d[x]);
  }
  return grid;
}

export function nearestLabels(labels: Int32Array, width: number, height: number) {
  const column = new Float64Array(width * height);
  const site = new Int32Array(width * height);
  for (let x = 0; x < width; x++) {
    let last = -1;
    for (let y = 0; y < height; y++) {
      const i = y * width + x;
      if (labels[i]) last = y;
      site[i] = last;
      column[i] = last >= 0 ? (y - last) ** 2 : 1e20;
    }
    last = -1;
    for (let y = height - 1; y >= 0; y--) {
      const i = y * width + x;
      if (labels[i]) last = y;
      if (last >= 0 && (last - y) ** 2 < column[i]) {
        column[i] = (last - y) ** 2;
        site[i] = last;
      }
    }
  }
  const out = new Float32Array(width * height);
  const f = new Float64Array(width), v = new Int32Array(width), z = new Float64Array(width + 1);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) f[x] = column[y * width + x];
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < width; q++) {
      let cut = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k]));
      while (cut <= z[k]) {
        k--;
        cut = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k]));
      }
      v[++k] = q;
      z[k] = cut;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let x = 0; x < width; x++) {
      while (z[k + 1] < x) k++;
      const sx = v[k], sy = site[y * width + sx];
      out[y * width + x] = sy >= 0 ? labels[sy * width + sx] : 0;
    }
  }
  return out;
}

export function inflateField(mask: Float32Array, width: number, height: number) {
  const levels = [{ width, height, mask }];
  while (Math.max(levels.at(-1)!.width, levels.at(-1)!.height) > 48) {
    const prev = levels.at(-1)!;
    const w = Math.ceil(prev.width / 2), h = Math.ceil(prev.height / 2);
    const next = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0, count = 0;
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            const sx = x * 2 + dx, sy = y * 2 + dy;
            if (sx < prev.width && sy < prev.height) {
              sum += prev.mask[sy * prev.width + sx];
              count++;
            }
          }
        }
        next[y * w + x] = sum / count;
      }
    }
    levels.push({ width: w, height: h, mask: next });
  }
  let solution: Float32Array | null = null;
  for (let level = levels.length - 1; level >= 0; level--) {
    const { width: w, height: h, mask: m } = levels[level];
    const current = new Float32Array(w * h);
    if (solution) {
      const { width: pw, height: ph } = levels[level + 1];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const fx = clamp((x + 0.5) / 2 - 0.5, 0, pw - 1), fy = clamp((y + 0.5) / 2 - 0.5, 0, ph - 1);
          const x0 = Math.floor(fx), y0 = Math.floor(fy);
          const x1 = Math.min(pw - 1, x0 + 1), y1 = Math.min(ph - 1, y0 + 1);
          const tx = fx - x0, ty = fy - y0;
          const top = solution[y0 * pw + x0] * (1 - tx) + solution[y0 * pw + x1] * tx;
          const bottom = solution[y1 * pw + x0] * (1 - tx) + solution[y1 * pw + x1] * tx;
          current[y * w + x] = top * (1 - ty) + bottom * ty;
        }
      }
    }
    const source = 4 ** level;
    for (let iteration = 0; iteration < (level === levels.length - 1 ? 300 : 60); iteration++) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (m[i] < 0.5) { current[i] = 0; continue; }
          const l = x > 0 ? current[i - 1] : 0, r = x < w - 1 ? current[i + 1] : 0;
          const u = y > 0 ? current[i - w] : 0, d = y < h - 1 ? current[i + w] : 0;
          current[i] += ((l + r + u + d + source) * 0.25 - current[i]) * 1.85;
        }
      }
    }
    solution = current;
  }
  return solution!;
}

export function blurField(source: Float32Array, width: number, height: number, radius: number) {
  const r = Math.max(1, Math.round(radius)), sigma = r / 2.5;
  const kernel: number[] = [];
  let total = 0;
  for (let i = -r; i <= r; i++) {
    const weight = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel.push(weight);
    total += weight;
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= total;
  const temp = new Float32Array(width * height), out = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += source[y * width + clamp(x + i, 0, width - 1)] * kernel[i + r];
      temp[y * width + x] = sum;
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += temp[clamp(y + i, 0, height - 1) * width + x] * kernel[i + r];
      out[y * width + x] = sum;
    }
  }
  return out;
}
