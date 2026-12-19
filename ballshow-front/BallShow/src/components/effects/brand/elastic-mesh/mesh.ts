import { clamp, sampleSdf, type Field, type Hover, type Mesh, type MeshSettings } from "./types";

export function buildMesh(field: Field, width: number, height: number): Mesh {
  const spacing = Math.max(7, Math.sqrt(width * height / 5200));
  const cols = Math.ceil(width / spacing) + 1, rows = Math.ceil(height / spacing) + 1, count = cols * rows;
  const sx = width / (cols - 1), sy = height / (rows - 1);
  const arrays = () => new Float32Array(count);
  const mesh: Mesh = {
    cols, rows, width, height, count, spacing: (sx + sy) / 2, activeCount: 0,
    restX: arrays(), restY: arrays(), x: arrays(), y: arrays(), vx: arrays(), vy: arrays(),
    dent: arrays(), dentV: arrays(), grip: arrays(), gripX: arrays(), gripY: arrays(),
    anchorX: arrays(), anchorY: arrays(), active: new Uint8Array(count), neighbors: new Int32Array(count * 8).fill(-1),
    dynamic: new Float32Array(count * 9), rest: new Float32Array(count * 2), indices: new Uint16Array(0),
  };
  const near = new Uint8Array(count), margin = -(Math.min(width, height) * 0.14 + mesh.spacing * 3);
  const offsets = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i, x = i * sx, y = j * sy;
      mesh.x[k] = mesh.restX[k] = x;
      mesh.y[k] = mesh.restY[k] = y;
      mesh.rest[k * 2] = x / width;
      mesh.rest[k * 2 + 1] = y / height;
      const distance = sampleSdf(field, x, y);
      mesh.active[k] = distance > -2.5 * mesh.spacing ? 1 : 0;
      near[k] = distance > margin ? 1 : 0;
      mesh.activeCount += mesh.active[k];
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (!mesh.active[k]) continue;
      offsets.forEach(([di, dj], n) => {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) return;
        const nk = nj * cols + ni;
        if (mesh.active[nk]) mesh.neighbors[k * 8 + n] = nk;
      });
    }
  }
  const quads: number[] = [];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
      if (near[a] || near[b] || near[c] || near[d]) quads.push(a, c, b, b, c, d);
    }
  }
  mesh.indices = count > 65535 ? new Uint32Array(quads) : new Uint16Array(quads);
  writeDynamic(mesh);
  return mesh;
}

export function writeDynamic(mesh: Mesh) {
  const { cols, rows, x, y, dent, dynamic, spacing } = mesh;
  const sx = mesh.width / (cols - 1), sy = mesh.height / (rows - 1);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i, l = i > 0 ? k - 1 : k, r = i < cols - 1 ? k + 1 : k;
      const u = j > 0 ? k - cols : k, d = j < rows - 1 ? k + cols : k;
      const spanX = (r - l) * sx || spacing, spanY = (d - u) / cols * sy || spacing, o = k * 9;
      dynamic[o] = x[k]; dynamic[o + 1] = y[k];
      dynamic[o + 2] = (x[r] - x[l]) / spanX; dynamic[o + 3] = (y[r] - y[l]) / spanX;
      dynamic[o + 4] = (x[d] - x[u]) / spanY; dynamic[o + 5] = (y[d] - y[u]) / spanY;
      dynamic[o + 6] = dent[k]; dynamic[o + 7] = (dent[r] - dent[l]) / spanX; dynamic[o + 8] = (dent[d] - dent[u]) / spanY;
    }
  }
}

export function solve(mesh: Mesh, dt: number, s: MeshSettings, hover: Hover, dragging: boolean, reduce: boolean) {
  const { count, x, y, vx, vy, restX, restY, dent, dentV, active, neighbors, grip, gripX, gripY, spacing } = mesh;
  const firm = 0.4 + s.stiffness * 1.2, anchor = 350 * firm * firm;
  const couple = anchor * (52 / Math.sqrt(firm) / spacing) ** 2;
  const ratio = reduce ? 0.8 : 0.5 - s.wobble * 0.42, damping = 2 * ratio * Math.sqrt(anchor);
  const dentAnchor = anchor * 1.4, dentCouple = dentAnchor * (18 / spacing) ** 2;
  const dentDamping = 2 * (ratio + 0.06) * Math.sqrt(dentAnchor);
  const gripStiffness = anchor * 30, gripDamping = 1.2 * Math.sqrt(gripStiffness);
  const pressInv = 1 / (2 * (s.grabRadius * 0.32) ** 2), pressPower = hover.power * s.press;
  let energy = 0;
  for (let k = 0; k < count; k++) {
    if (!active[k]) continue;
    const ux = x[k] - restX[k], uy = y[k] - restY[k];
    let ax = -anchor * ux - damping * vx[k], ay = -anchor * uy - damping * vy[k];
    let ad = -dentAnchor * dent[k] - dentDamping * dentV[k];
    for (let n = 0; n < 8; n++) {
      const m = neighbors[k * 8 + n];
      if (m < 0) continue;
      const weight = n < 4 ? 1 : 0.5;
      ax += couple * weight * (x[m] - restX[m] - ux);
      ay += couple * weight * (y[m] - restY[m] - uy);
      ad += dentCouple * weight * (dent[m] - dent[k]);
    }
    if (pressPower > 0.001) {
      const dx = x[k] - hover.x, dy = y[k] - hover.y, falloff = Math.exp(-(dx * dx + dy * dy) * pressInv);
      ad += dentAnchor * 2.6 * (dragging ? 1.6 : 1) * pressPower * falloff;
      ax += (anchor * 0.3 * dx + (dragging ? 0 : 10) * hover.vx) * pressPower * falloff;
      ay += (anchor * 0.3 * dy + (dragging ? 0 : 10) * hover.vy) * pressPower * falloff;
    }
    if (grip[k] > 0) {
      ax += grip[k] * (gripStiffness * (gripX[k] - x[k]) - gripDamping * vx[k]);
      ay += grip[k] * (gripStiffness * (gripY[k] - y[k]) - gripDamping * vy[k]);
    }
    vx[k] += ax * dt; vy[k] += ay * dt; dentV[k] += ad * dt;
    energy += Math.abs(vx[k]) + Math.abs(vy[k]) + Math.abs(dentV[k]) * spacing;
  }
  for (let k = 0; k < count; k++) {
    if (!active[k]) continue;
    x[k] += vx[k] * dt; y[k] += vy[k] * dt;
    dent[k] = clamp(dent[k] + dentV[k] * dt, -0.6, 0.85);
  }
  return energy;
}
