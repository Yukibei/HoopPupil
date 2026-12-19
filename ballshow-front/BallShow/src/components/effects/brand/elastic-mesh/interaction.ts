import { clamp, sampleSdf, type Field, type Mesh, type MeshPointer, type MeshSettings } from "./types";

export function onSurface(mesh: Mesh, field: Field, px: number, py: number) {
  const { cols, rows, x, y, active, spacing } = mesh;
  let best = Infinity, bestK = -1;
  const range = Math.ceil(80 / spacing);
  const ci = clamp(Math.round(px / (mesh.width / (cols - 1))), 0, cols - 1);
  const cj = clamp(Math.round(py / (mesh.height / (rows - 1))), 0, rows - 1);
  for (let j = Math.max(0, cj - range); j <= Math.min(rows - 1, cj + range); j++) {
    for (let i = Math.max(0, ci - range); i <= Math.min(cols - 1, ci + range); i++) {
      const k = j * cols + i;
      if (!active[k]) continue;
      const d = Math.hypot(x[k] - px, y[k] - py);
      if (d < best) { best = d; bestK = k; }
    }
  }
  return bestK >= 0 && sampleSdf(field, mesh.restX[bestK] + px - x[bestK], mesh.restY[bestK] + py - y[bestK]) > -4;
}

export function updateGrip(mesh: Mesh, pointer: MeshPointer, settings: MeshSettings) {
  if (!pointer.dragging) return;
  const limit = Math.max(20, Math.min(mesh.width, mesh.height) * (0.08 + settings.stretch * 0.32));
  const dx = pointer.x - pointer.startX, dy = pointer.y - pointer.startY, length = Math.hypot(dx, dy);
  const eased = length > 0 ? limit * Math.tanh(length / limit) / length : 0;
  for (let k = 0; k < mesh.count; k++) {
    if (mesh.grip[k] <= 0) continue;
    mesh.gripX[k] = mesh.anchorX[k] + dx * eased;
    mesh.gripY[k] = mesh.anchorY[k] + dy * eased;
  }
}

export function bindInteraction(container: HTMLElement, getMesh: () => Mesh | null, getField: () => Field | null,
  settings: () => MeshSettings, wake: () => void, reduce: boolean) {
  const pointer: MeshPointer = { id: null, x: 0, y: 0, inside: false, down: false, startX: 0, startY: 0, startTime: 0, dragging: false };
  const locate = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.inside = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= rect.width && pointer.y <= rect.height;
  };
  const release = () => {
    getMesh()?.grip.fill(0);
    const id = pointer.id;
    pointer.id = null;
    pointer.down = pointer.dragging = false;
    if (id !== null && container.hasPointerCapture(id)) container.releasePointerCapture(id);
    container.style.cursor = "";
  };
  const move = (event: PointerEvent) => {
    if (pointer.id !== null && pointer.id !== event.pointerId) return;
    locate(event);
    if (pointer.inside || pointer.down) wake();
  };
  const down = (event: PointerEvent) => {
    if (event.button !== 0 || pointer.down || reduce) return;
    locate(event);
    const mesh = getMesh(), field = getField();
    if (!mesh || !field || !onSurface(mesh, field, pointer.x, pointer.y)) return;
    pointer.id = event.pointerId;
    pointer.down = true;
    pointer.startX = pointer.x;
    pointer.startY = pointer.y;
    pointer.startTime = performance.now();
    const inv = 1 / (2 * (settings().grabRadius * 0.3) ** 2);
    for (let k = 0; k < mesh.count; k++) {
      if (!mesh.active[k]) continue;
      const weight = Math.exp(-((mesh.x[k] - pointer.x) ** 2 + (mesh.y[k] - pointer.y) ** 2) * inv);
      mesh.grip[k] = weight > 0.03 ? weight : 0;
      mesh.anchorX[k] = mesh.x[k]; mesh.anchorY[k] = mesh.y[k];
      mesh.gripX[k] = mesh.x[k]; mesh.gripY[k] = mesh.y[k];
    }
    pointer.dragging = true;
    container.setPointerCapture(event.pointerId);
    container.style.cursor = "grabbing";
    wake();
  };
  const up = (event: PointerEvent) => {
    if (pointer.id !== event.pointerId) return;
    locate(event);
    const mesh = getMesh(), s = settings();
    const quick = performance.now() - pointer.startTime < 260;
    const moved = Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY);
    if (event.type === "pointerup" && mesh && moved < 8 && quick) {
      const inv = 1 / (2 * s.grabRadius ** 2), strength = 0.4 + s.press;
      for (let k = 0; k < mesh.count; k++) {
        if (!mesh.active[k]) continue;
        const dx = mesh.x[k] - pointer.x, dy = mesh.y[k] - pointer.y;
        const force = 9 * strength * Math.exp(-(dx * dx + dy * dy) * inv);
        mesh.dentV[k] += force; mesh.vx[k] += dx * force; mesh.vy[k] += dy * force;
      }
    }
    release();
    wake();
  };
  const leave = () => { pointer.inside = false; wake(); };
  const blur = () => { release(); pointer.inside = false; wake(); };
  container.addEventListener("pointerdown", down);
  container.addEventListener("pointerleave", leave);
  container.addEventListener("lostpointercapture", up);
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  window.addEventListener("blur", blur);
  return {
    pointer,
    dispose() {
      release();
      container.removeEventListener("pointerdown", down);
      container.removeEventListener("pointerleave", leave);
      container.removeEventListener("lostpointercapture", up);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", blur);
    },
  };
}
