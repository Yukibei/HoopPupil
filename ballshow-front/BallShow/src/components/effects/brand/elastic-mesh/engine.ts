import { createRenderer } from "./renderer";
import { rasterize } from "./rasterize";
import { buildMesh, solve, writeDynamic } from "./mesh";
import { bindInteraction, onSurface, updateGrip } from "./interaction";
import type { Field, Hover, Mesh, MeshSettings } from "./types";

export function createElasticMesh(container: HTMLElement, canvas: HTMLCanvasElement,
  settings: () => MeshSettings, ready: (value: boolean) => void) {
  const renderer = createRenderer(canvas);
  if (!renderer) return null;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let field: Field | null = null, mesh: Mesh | null = null;
  let width = 0, height = 0, alive = true, visible = false, buildToken = 0;
  let raf = 0, last = 0, resizeTimer = 0, accumulator = 0, pendingBuild = 0;
  let clock = settings().intro && !reduce ? 0 : 10;
  const hover: Hover = { x: 0, y: 0, vx: 0, vy: 0, power: 0 };
  const turn = { x: 0, y: 0, vx: 0, vy: 0 };
  const wake = () => {
    if (!raf && alive && visible && !document.hidden && mesh) raf = requestAnimationFrame(frame);
  };
  const interaction = bindInteraction(container, () => mesh, () => field, settings, wake, reduce);
  const rebuild = async () => {
    if (!width || !height || !alive) return;
    const token = ++buildToken;
    pendingBuild = token;
    const buildWidth = width, buildHeight = height;
    const next = await rasterize(settings(), buildWidth, buildHeight).catch(() => null);
    if (pendingBuild === token) pendingBuild = 0;
    if (!alive || token !== buildToken || !next) return;
    field = next;
    mesh = buildMesh(field, buildWidth, buildHeight);
    renderer.upload(field, mesh);
    clock = settings().intro && !reduce ? 0 : 10;
    accumulator = 0;
    last = 0;
    ready(true);
    wake();
  };
  const resize = () => {
    if (!alive) return;
    const s = settings(), w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(s.dpr || window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    if (w !== width || h !== height) {
      width = w; height = h;
      ++buildToken;
      clearTimeout(resizeTimer);
      if (!mesh && visible) void rebuild();
      else if (visible) resizeTimer = window.setTimeout(rebuild, 160);
    }
    wake();
  };
  function frame(now: number) {
    raf = 0;
    if (!alive || !visible || document.hidden || !mesh || !field) { last = 0; return; }
    const s = settings(), pointer = interaction.pointer;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (reduce || !s.intro) clock = 10;
    else if (clock < 10) clock = clock + dt > 1.8 ? 10 : clock + dt;
    const pressing = !reduce && (pointer.dragging || (pointer.inside && !pointer.down && onSurface(mesh, field, pointer.x, pointer.y)));
    const follow = 1 - Math.exp(-dt / 0.05), blend = 1 - Math.exp(-dt / 0.04);
    const nextX = hover.x + (pointer.x - hover.x) * follow, nextY = hover.y + (pointer.y - hover.y) * follow;
    hover.vx += ((nextX - hover.x) / Math.max(dt, 0.001) - hover.vx) * blend;
    hover.vy += ((nextY - hover.y) / Math.max(dt, 0.001) - hover.vy) * blend;
    hover.x = nextX; hover.y = nextY;
    const goal = pressing ? 1 : 0;
    hover.power += (goal - hover.power) * (1 - Math.exp(-dt / (pressing ? 0.12 : 0.25)));
    const aimX = pointer.inside && !reduce ? (pointer.x / mesh.width - 0.5) * 0.7 : 0;
    const aimY = pointer.inside && !reduce ? (pointer.y / mesh.height - 0.5) * 0.4 : 0;
    turn.vx += (28 * (aimX - turn.x) - 10 * turn.vx) * dt;
    turn.vy += (28 * (aimY - turn.y) - 10 * turn.vy) * dt;
    turn.x += turn.vx * dt; turn.y += turn.vy * dt;
    const turning = Math.abs(aimX - turn.x) + Math.abs(aimY - turn.y) > 0.001 || Math.hypot(turn.vx, turn.vy) > 0.001;
    updateGrip(mesh, pointer, s);
    accumulator += dt;
    let steps = 0, energy = 0;
    while (accumulator >= 1 / 480 && steps < 40) {
      energy = solve(mesh, 1 / 480, s, hover, pointer.dragging, reduce);
      accumulator -= 1 / 480;
      steps++;
    }
    if (steps === 40) accumulator = 0;
    writeDynamic(mesh);
    renderer.render(field, mesh, s, clock, turn.x, turn.y);
    const settling = clock < 10 || Math.abs(goal - hover.power) > 0.002 || turning ||
      Math.hypot(pointer.x - hover.x, pointer.y - hover.y) > 0.1 || pointer.dragging || energy > 0.05 * Math.max(1, mesh.activeCount);
    if (settling) wake();
    else last = 0;
  }
  const resizeObserver = new ResizeObserver(resize);
  const intersection = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    last = 0;
    if (visible) {
      resize();
      if ((!mesh || mesh.width !== width || mesh.height !== height) && !pendingBuild) {
        clearTimeout(resizeTimer);
        void rebuild();
      }
      wake();
    } else { cancelAnimationFrame(raf); raf = 0; }
  }, { threshold: 0.05 });
  const visibility = () => { last = 0; wake(); };
  const contextLost = (event: Event) => { event.preventDefault(); cancelAnimationFrame(raf); raf = 0; ready(false); };
  resizeObserver.observe(container);
  intersection.observe(container);
  document.addEventListener("visibilitychange", visibility);
  canvas.addEventListener("webglcontextlost", contextLost);
  return {
    update(contentChanged: boolean) {
      if (contentChanged) void rebuild();
      else wake();
    },
    dispose() {
      alive = false;
      ++buildToken;
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      interaction.dispose();
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      canvas.removeEventListener("webglcontextlost", contextLost);
      renderer.dispose();
    },
  };
}
