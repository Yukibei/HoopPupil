import { gsap } from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";

gsap.registerPlugin(Draggable, InertiaPlugin);

export function createFooterBallPlay(root: HTMLElement, stage: HTMLElement, reduced: boolean) {
  const area = root.querySelector<HTMLElement>(".footer-ball-dock")!;
  const anchor = root.querySelector<HTMLElement>(".footer-ball-stop")!;
  const hit = document.createElement("button");
  hit.type = "button";
  hit.className = "landing-basketball-grip";
  hit.setAttribute("aria-label", "抓起篮球并拖动，松手弹跳；方向键抛球，空格弹起");
  hit.tabIndex = -1;
  stage.append(hit);

  const offset = { x: 0, y: 0, turn: 0, squash: 0 };
  const bounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  let enabled = false;
  let held = false;
  let dragged = false;
  let moving = false;
  let baseX = 0;
  let baseY = 0;
  let radius = 0;
  let vx = 0;
  let vy = 0;
  let direction = 1;
  const setX = gsap.quickSetter(hit, "x", "px");
  const setY = gsap.quickSetter(hit, "y", "px");
  const clamp = gsap.utils.clamp;

  const squash = (amount: number) => {
    gsap.killTweensOf(offset);
    offset.squash = reduced ? 0 : amount;
    gsap.to(offset, { squash: 0, duration: 0.48, ease: "elastic.out(1,0.45)" });
  };
  const syncHit = () => {
    setX(baseX + offset.x - radius);
    setY(baseY + offset.y - radius);
  };
  const launch = (x: number, y: number) => {
    vx = reduced ? x * 0.35 : x;
    vy = reduced ? y * 0.45 : y;
    moving = true;
    squash(0.12);
  };
  const drag = Draggable.create(hit, {
    type: "x,y", cursor: "grab", activeCursor: "grabbing", zIndexBoost: false,
    edgeResistance: 1, minimumMovement: 3, allowContextMenu: false,
    onPressInit() {
      moving = false;
      dragged = false;
      vx = vy = 0;
      syncHit();
      this.update();
    },
    onPress() {
      held = true;
      hit.dataset.held = "";
      squash(-0.06);
    },
    onDrag() {
      dragged = true;
      const nextX = this.x + radius - baseX;
      offset.turn += (nextX - offset.x) / Math.max(radius, 1);
      offset.x = nextX;
      offset.y = this.y + radius - baseY;
    },
    onRelease() {
      held = false;
      delete hit.dataset.held;
      if (!enabled) return;
      const eventType = this.pointerEvent?.type ?? "";
      if (eventType.includes("cancel")) {
        launch(0, 0);
      } else if (dragged) {
        launch(clamp(-1500, 1500, InertiaPlugin.getVelocity(hit, "x")),
          clamp(-1200, 1200, InertiaPlugin.getVelocity(hit, "y")));
      } else {
        launch(direction * 380, -520);
        direction *= -1;
      }
    },
  })[0];
  drag.disable();
  InertiaPlugin.track(hit, "x,y");

  const onKey = (event: KeyboardEvent) => {
    if (!enabled || !["ArrowLeft", "ArrowRight", "ArrowUp", " ", "Enter"].includes(event.key)) return;
    event.preventDefault();
    const horizontal = event.key === "ArrowLeft" ? -500 : event.key === "ArrowRight" ? 500 : direction * 220;
    launch(horizontal, -520);
    direction *= -1;
  };
  hit.addEventListener("keydown", onKey);

  function measure() {
    const box = area.getBoundingClientRect();
    const stop = anchor.getBoundingClientRect();
    const logo = root.querySelector<HTMLElement>(".footer-lucky-graphic")!.getBoundingClientRect();
    radius = stop.width / 2;
    const cx = stop.left + radius;
    const cy = stop.top + radius;
    bounds.minX = Math.min(0, box.left + radius + 6 - cx);
    const rightEdge = logo.bottom > cy - radius && logo.top < cy + radius
      ? Math.min(box.right, logo.left - 14) : box.right;
    bounds.maxX = Math.max(0, rightEdge - radius - 6 - cx);
    bounds.minY = Math.min(0, box.top + radius + 6 - cy);
    bounds.maxY = Math.max(0, box.bottom - radius - 6 - cy);
    offset.x = clamp(bounds.minX, bounds.maxX, offset.x);
    offset.y = clamp(bounds.minY, bounds.maxY, offset.y);
    hit.style.width = hit.style.height = `${radius * 2}px`;
    if (enabled) setBounds();
  }

  function setBounds() {
    drag.applyBounds({
      minX: baseX - radius + bounds.minX, maxX: baseX - radius + bounds.maxX,
      minY: baseY - radius + bounds.minY, maxY: baseY - radius + bounds.maxY,
    });
  }

  function update(active: boolean, x: number, y: number, dt: number) {
    baseX = x;
    baseY = y;
    if (active !== enabled) {
      enabled = active;
      hit.tabIndex = active ? 0 : -1;
      hit.style.pointerEvents = active ? "auto" : "none";
      hit.style.visibility = active ? "visible" : "hidden";
      if (active) {
        syncHit();
        drag.enable();
        drag.update();
        setBounds();
      } else {
        drag.disable();
        held = moving = false;
        vx = vy = 0;
        delete hit.dataset.held;
        gsap.killTweensOf(offset);
        Object.assign(offset, { x: 0, y: 0, turn: 0, squash: 0 });
      }
    }
    if (!enabled) return offset;
    if (!held && moving) {
      const previousX = offset.x;
      vy += 1700 * dt;
      offset.x += vx * dt;
      offset.y += vy * dt;
      if (offset.x < bounds.minX || offset.x > bounds.maxX) {
        offset.x = clamp(bounds.minX, bounds.maxX, offset.x);
        vx *= -0.78;
        squash(-0.1);
      }
      if (offset.y < bounds.minY) {
        offset.y = bounds.minY;
        vy = Math.abs(vy) * 0.65;
      }
      if (offset.y >= bounds.maxY) {
        offset.y = bounds.maxY;
        const impact = vy;
        vy = impact > 85 ? -impact * 0.68 : 0;
        if (impact > 85) squash(Math.min(0.2, impact / 4500));
        vx *= Math.exp(-3 * dt);
        if (vy === 0 && Math.abs(vx) < 8) { vx = 0; moving = false; }
      }
      vx *= Math.exp(-0.55 * dt);
      offset.turn += (offset.x - previousX) / Math.max(radius, 1);
    }
    if (!held) syncHit();
    return offset;
  }

  return {
    measure, update,
    dispose() {
      drag.kill();
      InertiaPlugin.untrack(hit);
      gsap.killTweensOf(offset);
      hit.removeEventListener("keydown", onKey);
      hit.remove();
    },
  };
}
