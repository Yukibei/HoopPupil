import { blurField, distanceField, inflateField, nearestLabels } from "./fields";
import type { Field, MeshSettings } from "./types";

function labelParts(binary: Float32Array, width: number, height: number, scale: number) {
  const labels = new Int32Array(binary.length), queue = new Int32Array(binary.length);
  const parts: { x: number; y: number; left: number; delay: number }[] = [];
  for (let start = 0; start < binary.length; start++) {
    if (!binary[start] || labels[start]) continue;
    const id = parts.length + 1;
    let head = 0, tail = 0, sumX = 0, sumY = 0, minX = Infinity;
    queue[tail++] = start;
    labels[start] = id;
    while (head < tail) {
      const i = queue[head++], x = i % width, y = (i - x) / width;
      sumX += x;
      sumY += y;
      minX = Math.min(minX, x);
      const adjacent = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1,
        y > 0 ? i - width : -1, y < height - 1 ? i + width : -1];
      for (const next of adjacent) {
        if (next < 0 || !binary[next] || labels[next]) continue;
        labels[next] = id;
        queue[tail++] = next;
      }
    }
    parts.push({ x: sumX / tail / scale, y: sumY / tail / scale, left: minX, delay: 0 });
  }
  const order = [...parts].sort((a, b) => a.left - b.left);
  const gap = order.length > 1 ? Math.min(0.07, 0.5 / (order.length - 1)) : 0;
  order.forEach((part, i) => { part.delay = gap * i; });
  return { labels, parts };
}

export async function rasterize(settings: MeshSettings, width: number, height: number): Promise<Field | null> {
  const scale = Math.min(1, 720 / Math.max(width, height));
  const fw = Math.max(8, Math.round(width * scale)), fh = Math.max(8, Math.round(height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = fw;
  canvas.height = fh;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const font = `${settings.fontWeight} 100px ${settings.fontFamily}`;
  await document.fonts.load(font);
  const lines = settings.text.split("\n");
  ctx.font = font;
  let widest = 1, ascent = 0, descent = 0;
  for (const line of lines) {
    const m = ctx.measureText(line || " ");
    widest = Math.max(widest, m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
    ascent = Math.max(ascent, m.actualBoundingBoxAscent);
    descent = Math.max(descent, m.actualBoundingBoxDescent);
  }
  const lineHeight = 102, blockHeight = Math.max(1, ascent + descent + lineHeight * (lines.length - 1));
  const contain = Math.min(fw * 0.88 / widest, fh * 0.66 / blockHeight);
  const scaleX = settings.fit === "stretch" ? fw * 0.96 / widest : contain;
  const scaleY = settings.fit === "stretch" ? fh * 0.84 / blockHeight : contain;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.save();
  ctx.translate(fw / 2, (fh - blockHeight * scaleY) / 2);
  ctx.scale(scaleX, scaleY);
  lines.forEach((line, i) => {
    const m = ctx.measureText(line || " ");
    ctx.fillText(line, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, ascent + i * lineHeight);
  });
  ctx.restore();
  const pixels = ctx.getImageData(0, 0, fw, fh).data, count = fw * fh;
  const mask = new Float32Array(count), inside = new Float64Array(count), outside = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const a = pixels[i * 4 + 3] / 255;
    mask[i] = a;
    inside[i] = a > 0.5 ? 1e10 : 0;
    outside[i] = a > 0.5 ? 0 : 1e10;
  }
  distanceField(inside, fw, fh);
  distanceField(outside, fw, fh);
  const binary = new Float32Array(count), signed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    binary[i] = mask[i] > 0.5 ? 1 : 0;
    signed[i] = mask[i] > 0.02 && mask[i] < 0.98 ? mask[i] - 0.5 : inside[i] > 0 ? inside[i] - 0.5 : 0.5 - outside[i];
  }
  const { labels, parts } = labelParts(binary, fw, fh, scale);
  const owners = parts.length <= 64 ? nearestLabels(labels, fw, fh) : new Float32Array(count);
  const solution = blurField(inflateField(binary, fw, fh), fw, fh, 2);
  const edges = blurField(signed, fw, fh, 2);
  const shadows = blurField(binary, fw, fh, Math.max(4, Math.min(fw, fh) * 0.045));
  const surface = new Float32Array(count * 4), sdf = new Float32Array(count), heights = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    sdf[i] = edges[i] / scale;
    heights[i] = Math.sqrt(Math.max(0, 2 * solution[i])) / scale;
    surface[i * 4] = heights[i];
    surface[i * 4 + 1] = sdf[i];
    surface[i * 4 + 2] = shadows[i];
    surface[i * 4 + 3] = owners[i];
  }
  const slopes = new Float32Array(count * 2);
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      const i = y * fw + x;
      let gx = (heights[y * fw + Math.min(fw - 1, x + 1)] - heights[y * fw + Math.max(0, x - 1)]) * 0.5 * scale;
      let gy = (heights[Math.min(fh - 1, y + 1) * fw + x] - heights[Math.max(0, y - 1) * fw + x]) * 0.5 * scale;
      const steep = Math.hypot(gx, gy);
      if (steep > 7) { gx *= 7 / steep; gy *= 7 / steep; }
      slopes[i * 2] = gx;
      slopes[i * 2 + 1] = gy;
    }
  }
  const partData = new Float32Array(256);
  parts.slice(0, 64).forEach((part, i) => {
    partData[i * 4] = part.x / width;
    partData[i * 4 + 1] = part.y / height;
    partData[i * 4 + 2] = part.delay;
  });
  return { width: fw, height: fh, scale, sdf, surface, slopes, parts: partData };
}
