import type { HoopContact } from "./arcadeFlight";

export interface HoopNodes {
  board: SVGGElement | null;
  rim: SVGPathElement | null;
  net: SVGGElement | null;
}

export function stopHoopMotion(hoop: HoopNodes) {
  for (const node of Object.values(hoop)) {
    node?.getAnimations().forEach((animation) => animation.cancel());
  }
}

function swing(node: SVGElement | null, transforms: string[], duration: number) {
  if (!node) return;
  node.getAnimations().forEach((animation) => animation.cancel());
  node.animate(["none", ...transforms, "none"].map((transform) => ({ transform })), {
    duration,
    easing: "cubic-bezier(.15, .55, .4, 1)",
  });
}

export function playHoopContact(hoop: HoopNodes, contact: HoopContact) {
  if (contact.speed < 30 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const impact = Math.min(1, 0.22 + contact.speed / 420) * contact.direction;
  if (contact.kind === "board") {
    swing(hoop.board, [`rotate(${impact * 3}deg)`, `rotate(${-impact}deg)`], 270);
  }
  swing(hoop.rim, [`rotate(${impact * 4}deg)`, `rotate(${-impact * 1.4}deg)`], 260);
  swing(hoop.net, [`skewX(${impact * 9}deg)`, `skewX(${-impact * 4}deg)`], 360);
}

export function playNetSwish(hoop: HoopNodes, horizontalSpeed: number) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const direction = horizontalSpeed < -10 ? -1 : 1;
  swing(hoop.net, [
    `scale(.72, 1.24) skewX(${-direction * 11}deg)`,
    `scale(1.08, .9) skewX(${direction * 6}deg)`,
    "scale(.97, 1.04)",
  ], 540);
}
