import { animate, motionValue, type AnimationPlaybackControls } from "motion";
import { createSlingEffects } from "./effects";
import { clamp, rubberband, type SlingSettings } from "./types";

interface Grip {
  id: number;
  startX: number;
  startY: number;
  scale: number;
  moved: boolean;
  originX: number;
  originY: number;
  slop: number;
  history: { x: number; y: number; t: number }[];
}

export function bindSling(root: HTMLElement, pad: HTMLButtonElement, settings: () => SlingSettings, send: () => void) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const effects = createSlingEffects(root, settings, reduce);
  const px = motionValue(0), py = motionValue(0);
  let grip: Grip | null = null, ux = 0, uy = -1, armed = false, power = 0;
  let animX: AnimationPlaybackControls | null = null, animY: AnimationPlaybackControls | null = null;
  let paintFrame = 0, dotTimer = 0, sentTimer = 0, dotPending = false, skipUntil = 0;
  let sending = false, disposed = false, launchId = 0;
  let finishBurst: (() => void) | null = null;
  const burst = () => {
    dotPending = false;
    clearTimeout(dotTimer);
    const complete = finishBurst;
    finishBurst = null;
    effects.burst(ux, uy, power).then(() => complete?.());
  };
  const paint = () => {
    paintFrame = 0;
    effects.paint(px.get(), py.get(), ux, uy, Boolean(grip));
    if (dotPending && px.get() * ux + py.get() * uy <= settings().size / 4) burst();
  };
  const queuePaint = () => { if (!paintFrame) paintFrame = requestAnimationFrame(paint); };
  const unsubscribeX = px.on("change", queuePaint), unsubscribeY = py.on("change", queuePaint);
  const setArmed = (value: boolean) => {
    armed = value;
    root.toggleAttribute("data-armed", value);
    pad.toggleAttribute("data-armed", value);
  };
  const stop = () => { animX?.stop(); animY?.stop(); };
  const settle = (vx: number, vy: number) => {
    if (reduce) { px.jump(0); py.jump(0); return Promise.resolve(); }
    const s = settings();
    animX = animate(px, 0, { type: "spring", duration: 0.58, bounce: s.recoil, velocity: vx });
    animY = animate(py, 0, { type: "spring", duration: 0.58, bounce: s.recoil, velocity: vy });
    return Promise.all([animX, animY]).then(() => undefined);
  };
  const cancelSend = () => {
    launchId++;
    sending = dotPending = false;
    clearTimeout(dotTimer); clearTimeout(sentTimer);
    finishBurst?.();
    finishBurst = null;
    root.removeAttribute("data-sending");
    root.removeAttribute("data-sent");
    pad.removeAttribute("aria-busy");
  };
  const launch = (vx: number, vy: number, ratio: number) => {
    if (sending || disposed || settings().disabled) return;
    const id = ++launchId;
    sending = true;
    root.setAttribute("data-sending", "");
    pad.setAttribute("aria-busy", "true");
    const burstDone = new Promise<void>(resolve => { finishBurst = resolve; });
    if (reduce) {
      root.setAttribute("data-sent", "");
      sentTimer = window.setTimeout(() => { finishBurst?.(); finishBurst = null; }, 180);
    } else {
      power = clamp((Math.min(ratio, 1.5) - 1) / 0.5, 0, 1);
      dotPending = true;
      dotTimer = window.setTimeout(burst, 150);
    }
    Promise.all([settle(vx, vy), burstDone]).then(() => {
      if (disposed || id !== launchId || settings().disabled) return;
      sending = false;
      root.removeAttribute("data-sending");
      root.removeAttribute("data-sent");
      pad.removeAttribute("aria-busy");
      send();
    });
  };
  const activate = () => {
    if (sending || disposed || grip || settings().disabled) return;
    stop();
    ux = 0; uy = 1;
    px.jump(0); py.jump(settings().size * 0.8);
    paint();
    launch(0, -settings().launchSpeed, 1);
  };
  const down = (event: PointerEvent) => {
    const s = settings();
    if (s.disabled || sending || grip || event.button !== 0) return;
    stop();
    const rect = root.getBoundingClientRect(), scale = rect.width / (root.offsetWidth || rect.width) || 1;
    const x = px.get(), y = py.get(), distance = Math.hypot(x, y), d = Math.min(distance, 0.95 * s.maxPull);
    const raw = distance > 0.5 ? s.maxPull * d / (s.maxPull - d) : 0;
    grip = { id: event.pointerId, startX: event.clientX, startY: event.clientY, scale, moved: false,
      originX: distance > 0.5 ? raw * x / distance : 0, originY: distance > 0.5 ? raw * y / distance : 0,
      slop: event.pointerType === "touch" ? 8 : 4, history: [] };
    pad.setPointerCapture(event.pointerId);
    pad.setAttribute("data-held", "");
  };
  const move = (event: PointerEvent) => {
    const g = grip;
    if (!g || g.id !== event.pointerId) return;
    const s = settings(), dx = (event.clientX - g.startX) / g.scale, dy = (event.clientY - g.startY) / g.scale;
    let rx = g.originX + dx, ry = g.originY + dy;
    if (s.axis === "horizontal") ry = rubberband(ry, s.size / 4);
    else if (s.axis === "vertical") rx = rubberband(rx, s.size / 4);
    if (Math.hypot(dx, dy) > g.slop) g.moved = true;
    const raw = Math.hypot(rx, ry);
    if (raw < 0.01) { px.set(0); py.set(0); setArmed(false); return; }
    const distance = s.maxPull * raw / (s.maxPull + raw);
    ux = rx / raw; uy = ry / raw;
    px.set(distance * ux); py.set(distance * uy);
    const t = performance.now();
    g.history.push({ x: distance * ux, y: distance * uy, t });
    while (g.history.length > 4 || t - g.history[0].t > 80) g.history.shift();
    setArmed(distance >= Math.min(s.armAt, 0.8 * s.maxPull));
  };
  const release = (id: number, cancelled: boolean) => {
    const g = grip;
    if (!g || g.id !== id) return;
    grip = null;
    skipUntil = performance.now() + 500;
    if (pad.hasPointerCapture(id)) pad.releasePointerCapture(id);
    const s = settings(), ratio = Math.hypot(px.get(), py.get()) / Math.min(s.armAt, 0.8 * s.maxPull);
    let vx = 0, vy = 0;
    if (!cancelled && g.history.length > 1) {
      const a = g.history[0], b = g.history[g.history.length - 1], dt = b.t - a.t;
      if (dt > 0 && performance.now() - b.t < 50) { vx = (b.x - a.x) / dt * 1000; vy = (b.y - a.y) / dt * 1000; }
    }
    const finger = Math.hypot(vx, vy);
    if (finger > 3000) { vx *= 3000 / finger; vy *= 3000 / finger; }
    if (!g.moved) {
      effects.relax();
      if (s.tapSends && !cancelled && !s.disabled) activate();
      else settle(0, 0);
    } else {
      const fire = armed && !cancelled && !s.disabled;
      const impulse = (fire ? 1 : 0.5) * s.launchSpeed * Math.min(ratio, fire ? 1.5 : 1);
      let v0x = vx - ux * impulse, v0y = vy - uy * impulse;
      const speed = Math.hypot(v0x, v0y);
      if (speed > 6000) { v0x *= 6000 / speed; v0y *= 6000 / speed; }
      if (fire) launch(v0x, v0y, ratio);
      else { effects.relax(); settle(v0x, v0y); }
    }
    pad.removeAttribute("data-held");
    setArmed(false);
  };
  const up = (e: PointerEvent) => release(e.pointerId, false);
  const cancel = (e: PointerEvent) => release(e.pointerId, true);
  const key = (e: KeyboardEvent) => { if (e.key === "Escape" && grip) release(grip.id, true); };
  const click = (e: MouseEvent) => {
    if (e.detail > 0 && performance.now() < skipUntil) return;
    if (!settings().disabled) activate();
  };
  const blur = () => { if (grip) release(grip.id, true); };
  pad.addEventListener("pointerdown", down);
  pad.addEventListener("pointermove", move);
  pad.addEventListener("pointerup", up);
  pad.addEventListener("pointercancel", cancel);
  pad.addEventListener("lostpointercapture", cancel);
  pad.addEventListener("keydown", key);
  pad.addEventListener("click", click);
  window.addEventListener("blur", blur);
  return {
    activate,
    reset() { blur(); stop(); cancelSend(); px.jump(0); py.jump(0); queuePaint(); },
    dispose() {
      disposed = true;
      blur(); stop(); cancelSend(); unsubscribeX(); unsubscribeY();
      clearTimeout(dotTimer); clearTimeout(sentTimer); cancelAnimationFrame(paintFrame);
      effects.dispose(); px.destroy(); py.destroy();
      pad.removeEventListener("pointerdown", down);
      pad.removeEventListener("pointermove", move);
      pad.removeEventListener("pointerup", up);
      pad.removeEventListener("pointercancel", cancel);
      pad.removeEventListener("lostpointercapture", cancel);
      pad.removeEventListener("keydown", key);
      pad.removeEventListener("click", click);
      window.removeEventListener("blur", blur);
    },
  };
}
