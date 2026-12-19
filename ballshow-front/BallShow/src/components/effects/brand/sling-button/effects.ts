import { clamp, type SlingSettings } from "./types";

export function createSlingEffects(root: HTMLElement, settings: () => SlingSettings, reduce: boolean) {
  const band = root.querySelector<SVGPathElement>(".sling-button__band");
  const hot = root.querySelector<SVGPathElement>(".sling-button__band--hot");
  const arc = root.querySelector<SVGCircleElement>(".sling-button__arc");
  const tension = root.querySelector<SVGGElement>(".sling-button__tension");
  const icon = root.querySelector<HTMLElement>(".sling-button__icon");
  const move = root.querySelector<HTMLElement>(".sling-button__move");
  const animations = new Set<Animation>();
  const relax = () => {
    if (!icon) return;
    icon.style.transition = reduce ? "none" : "transform 360ms cubic-bezier(.23,1,.32,1)";
    icon.style.transform = "rotate(0deg)";
  };
  return {
    relax,
    paint(x: number, y: number, ux: number, uy: number, held: boolean) {
      const s = settings(), wellR = s.size / 2 + 4 + s.strokeWidth, padR = s.size / 2 - s.strokeWidth / 2;
      const projection = x * ux + y * uy, power = clamp(projection / Math.min(s.armAt, 0.8 * s.maxPull), 0, 1);
      const distance = Math.hypot(x, y);
      if (move) move.style.transform = `translate(${x}px,${y}px)`;
      let path = "";
      if (distance > 0.5) {
        const angle = Math.atan2(y, x), offset = Math.acos(clamp((wellR - padR) / distance, -1, 1));
        path = [angle + offset, angle - offset].map(t => {
          const cx = Math.cos(t), cy = Math.sin(t);
          return `M${wellR * cx},${wellR * cy}L${x + padR * cx},${y + padR * cy}`;
        }).join("");
      }
      band?.setAttribute("d", path);
      hot?.setAttribute("d", path);
      if (hot) hot.style.opacity = String(power);
      if (tension) tension.style.opacity = String(clamp(projection / 6, 0, 1));
      arc?.setAttribute("stroke-dasharray", `${power} ${1 - power}`);
      arc?.setAttribute("stroke-dashoffset", String(power / 2));
      arc?.setAttribute("transform", `rotate(${Math.atan2(-uy, -ux) * 180 / Math.PI})`);
      if (arc) arc.style.opacity = power > 0.01 ? "1" : "0";
      if (icon && held) {
        const angle = Math.atan2(-uy, -ux) * 180 / Math.PI + 90;
        icon.style.transition = "none";
        icon.style.transform = `rotate(${angle * clamp(distance / 12, 0, 1)}deg)`;
      }
    },
    burst(ux: number, uy: number, power: number) {
      relax();
      if (reduce) return Promise.resolve();
      const finished: Promise<Animation>[] = [];
      const s = settings(), wellR = s.size / 2 + 4 + s.strokeWidth;
      const base = Math.atan2(-uy, -ux), cone = s.spread * Math.PI / 180, push = 0.85 + 0.35 * power;
      root.querySelectorAll<HTMLElement>(".sling-button__dot").forEach((dot, i) => {
        const lead = i === 0, angle = base + (lead ? 0 : (Math.random() + Math.random() - 1) * cone / 2);
        const cx = Math.cos(angle), cy = Math.sin(angle), reach = (lead ? s.flight : s.flight * (0.3 + Math.random())) * push;
        const drift = lead ? 0 : (Math.random() - 0.5) * s.flight * 0.4, scale = lead ? 1 : 0.3 + Math.random() * 0.6;
        const shrink = lead ? 0.6 : scale * (0.2 + Math.random() * 0.4), duration = lead ? 300 : 300 * (0.7 + Math.random());
        const delay = lead ? 0 : Math.random() * 70, to = wellR + reach;
        const travel = dot.animate([
          { transform: `translate(${cx * wellR}px,${cy * wellR}px) scale(${scale})` },
          { transform: `translate(${cx * to - cy * drift}px,${cy * to + cx * drift}px) scale(${shrink})` },
        ], { duration, delay, easing: "cubic-bezier(.23,1,.32,1)" });
        const fade = dot.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration, delay });
        for (const animation of [travel, fade]) {
          animations.add(animation);
          finished.push(animation.finished.catch(() => animation));
          animation.onfinish = () => { animations.delete(animation); };
        }
      });
      return Promise.all(finished).then(() => undefined);
    },
    dispose() { animations.forEach(animation => animation.cancel()); animations.clear(); },
  };
}
