import type { BallFrame } from "./types";

interface AvoidTarget {
  element: HTMLElement;
  left: number;
  top: number;
  width: number;
  height: number;
  x: number;
  y: number;
}

export function createContentAvoidance(root: HTMLElement) {
  const targets: AvoidTarget[] = [...root.querySelectorAll<HTMLElement>("[data-ball-avoid]")]
    .map((element) => ({ element, left: 0, top: 0, width: 0, height: 0, x: 0, y: 0 }));

  const measure = () => {
    targets.forEach((target) => {
      const box = target.element.getBoundingClientRect();
      target.left = box.left - target.x;
      target.top = box.top + window.scrollY - target.y;
      target.width = box.width;
      target.height = box.height;
    });
  };

  const update = (ball: BallFrame | null, delta: number) => {
    const factor = Math.min(1, delta / 110);
    targets.forEach((target) => {
      let x = 0;
      let y = 0;
      if (ball) {
        const cy = ball.y + window.scrollY;
        const nearestX = Math.max(target.left, Math.min(ball.x, target.left + target.width));
        const nearestY = Math.max(target.top, Math.min(cy, target.top + target.height));
        const distance = Math.hypot(ball.x - nearestX, cy - nearestY);
        const radius = ball.radius + 30;
        if (distance < radius) {
          const direction = target.left + target.width / 2 < ball.x ? -1 : 1;
          const chord = Math.sqrt(Math.max(0, radius ** 2 - (cy - nearestY) ** 2));
          const desired = direction < 0
            ? Math.min(0, ball.x - chord - target.left - target.width)
            : Math.max(0, ball.x + chord - target.left);
          const available = direction < 0
            ? Math.max(0, target.left - 20)
            : Math.max(0, window.innerWidth - target.left - target.width - 20);
          x = direction * Math.min(Math.abs(desired), available, window.innerWidth * 0.2);
          // 宽幅内容横向空间不足时，向远离球心的纵向方向让出余量。
          if (Math.abs(x) + 1 < Math.abs(desired)) {
            y = (target.top + target.height / 2 < cy ? -1 : 1) * Math.min(60, radius - distance);
          }
        }
      }
      target.x += (x - target.x) * factor;
      target.y += (y - target.y) * factor;
      target.element.style.setProperty("--ball-shift-x", `${target.x.toFixed(2)}px`);
      target.element.style.setProperty("--ball-shift-y", `${target.y.toFixed(2)}px`);
    });
  };

  return {
    measure, update,
    dispose() {
      targets.forEach(({ element }) => {
        element.style.removeProperty("--ball-shift-x");
        element.style.removeProperty("--ball-shift-y");
      });
    },
  };
}
