import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createContentAvoidance } from "./avoidance";
import { createFlowText } from "./textFlow";
import { createFooterBallPlay } from "./footerPlay";
import type { BallFrame } from "./types";

gsap.registerPlugin(ScrollTrigger);

interface Waypoint {
  scroll: number;
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

export function createBasketballStory(
  root: HTMLElement,
  stage: HTMLElement,
  orb: HTMLElement,
  render: (turn: number, tilt: number) => void,
) {
  const transition = root.querySelector<HTMLElement>(".landing-transition");
  const footer = root.querySelector<HTMLElement>(".footer-section");
  const footerBallStop = footer?.querySelector<HTMLElement>(".footer-ball-stop");
  if (!transition || !footer || !footerBallStop) return () => {};
  const avoidance = createContentAvoidance(root);
  const flow = [...root.querySelectorAll<HTMLElement>("[data-ball-flow]")].map(createFlowText);
  const media = gsap.matchMedia();
  let disposed = false;

  media.add({
    desktop: "(min-width: 761px)",
    mobile: "(max-width: 760px)",
    reduce: "(prefers-reduced-motion: reduce)",
  }, (context) => {
    const reduced = Boolean(context.conditions?.reduce);
    const mobile = Boolean(context.conditions?.mobile);
    const state = { x: 0.5, y: 0.53, scale: 0.6, opacity: 0, turn: 0, tilt: -0.22 };
    const displayed = { ...state };
    let initialized = false;
    let timeline: gsap.core.Timeline | undefined;
    let trigger: ScrollTrigger | undefined;
    let start = 0;
    let end = 1;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let diameter = 0;
    let idleTurn = 0;
    let wasVisible = false;
    const dock = { x: 0, top: 0, size: 0 };
    const play = createFooterBallPlay(root, stage, reduced);
    const canvas = orb.querySelector<HTMLCanvasElement>("canvas")!;
    const shadow = orb.querySelector<HTMLElement>(".landing-basketball-shadow")!;
    const docTop = (element: HTMLElement) => element.getBoundingClientRect().top + window.scrollY;

    function rebuild() {
      trigger?.kill();
      timeline?.kill();
      width = window.innerWidth;
      height = window.innerHeight;
      diameter = Math.min(height * 0.48, width * (mobile ? 0.65 : 0.36), 460);
      flow.forEach((text) => text.measure());
      const top = docTop(transition!);
      start = top - height * 0.2;
      end = Math.max(start + height, document.documentElement.scrollHeight - height);
      const stopBox = footerBallStop!.getBoundingClientRect();
      dock.x = stopBox.left + stopBox.width / 2;
      dock.top = stopBox.top + window.scrollY + stopBox.height / 2;
      dock.size = stopBox.width * 1.08;
      if (!reduced) {
        const points: Waypoint[] = [];
        const add = (scroll: number, x: number, y: number, scale: number, opacity = 1) => {
          points.push({ scroll, x, y, scale: mobile ? scale * 0.8 : scale, opacity });
        };
        const at = (selector: string, fraction: number, x: number, y: number, scale: number) => {
          const element = root.querySelector<HTMLElement>(selector);
          if (element) add(docTop(element) - height * fraction, x, y, scale);
        };
        add(start, 0.5, 0.72, 0.48, 0);
        add(top + height * 0.16, 0.5, 0.52, 1.08);
        add(top + height * 0.65, 0.5, 0.51, 0.86);
        at(".landing-ball-story", 0.1, 0.5, 0.5, 0.72);
        const chapters = root.querySelectorAll<HTMLElement>(".landing-story-chapter");
        chapters.forEach((chapter, index) => {
          add(docTop(chapter) - height * 0.45, index % 2 ? 0.64 : 0.34, 0.5, 0.65);
        });
        at("#landing-products", 0.25, 0.7, 0.48, 0.64);
        const showcase = root.querySelector<HTMLElement>(".preview-showcase");
        if (showcase) add(docTop(showcase) + showcase.offsetHeight - height * 0.6, 0.3, 0.51, 0.62);
        at(".preview-feature-heading", 0.35, 0.36, 0.48, 0.62);
        const featureList = root.querySelector<HTMLElement>(".preview-feature-list");
        if (featureList) add(docTop(featureList) + featureList.offsetHeight - height * 0.35, 0.7, 0.5, 0.58);
        at("#landing-archive", 0.25, 0.7, 0.5, 0.58);
        at(".preview-flex-gallery", -0.05, 0.5, 0.44, 0.6);
        at(".community-title", 0.4, 0.42, 0.5, 0.66);
        at(".community-manifesto", 0.35, 0.5, 0.5, 0.65);
        at(".community-stories", 0.2, 0.66, 0.5, 0.6);
        const stories = root.querySelector<HTMLElement>(".community-stories");
        if (stories) add(docTop(stories) + stories.offsetHeight - height * 0.4, 0.34, 0.5, 0.58);
        at(".community-closing", 0.42, 0.5, 0.5, 0.62);
        at(".footer-section", 0.3, 0.7, 0.5, 0.5);
        const stopX = dock.x / width;
        const stopY = (dock.top - end) / height;
        const stopScale = dock.size / diameter / (mobile ? 0.8 : 1);
        add(end, stopX, stopY, stopScale);
        points.sort((a, b) => a.scroll - b.scroll);
        const route = points.filter((point) => point.scroll >= start && point.scroll <= end);
        Object.assign(state, route[0], { turn: 0, tilt: -0.22 });
        timeline = gsap.timeline({ paused: true });
        route.slice(1).forEach((point, index) => {
          const previous = route[index];
          const duration = Math.max(1, point.scroll - previous.scroll);
          const position = previous.scroll - start;
          timeline!.to(state, {
            x: point.x, scale: point.scale, opacity: point.opacity,
            turn: (point.scroll - start) / height * Math.PI * 0.65,
            tilt: (point.x - previous.x) * -0.8 - 0.15,
            duration, ease: "sine.inOut",
          }, position);
          const peak = (point.y + previous.y) / 2 - Math.min(0.055, duration / height * 0.055);
          timeline!.to(state, { y: peak, duration: duration / 2, ease: "sine.out" }, position)
            .to(state, { y: point.y, duration: duration / 2, ease: "sine.in" }, position + duration / 2);
        });
        trigger = ScrollTrigger.create({
          trigger: transition, start, end, animation: timeline, scrub: 1.2,
        });
        timeline.progress(gsap.utils.clamp(0, 1, (window.scrollY - start) / (end - start)));
      }
      if (!initialized) {
        Object.assign(displayed, state);
        initialized = true;
      }
      avoidance.measure();
      play.measure();
    }

    function tick(_time: number, delta: number) {
      if (document.hidden) return;
      const scroll = window.scrollY;
      const step = Math.min(delta / 1000, 0.05);
      const blend = 1 - Math.exp(-step * 3);
      // 限制屏幕位移速度，快速滚动时仍让篮球从容跟随内容。
      displayed.x = gsap.utils.clamp(displayed.x - step * 0.18, displayed.x + step * 0.18,
        gsap.utils.interpolate(displayed.x, state.x, blend));
      displayed.y = gsap.utils.clamp(displayed.y - step * 0.15, displayed.y + step * 0.15,
        gsap.utils.interpolate(displayed.y, state.y, blend));
      displayed.scale += (state.scale - displayed.scale) * blend;
      displayed.turn += (state.turn - displayed.turn) * blend;
      displayed.tilt += (state.tilt - displayed.tilt) * blend;
      const footerInView = scroll + height > docTop(footer);
      const arrival = reduced ? Number(footerInView) : gsap.utils.clamp(0, 1, (scroll - end + height * 0.65) / (height * 0.65));
      const docking = arrival * arrival * (3 - 2 * arrival);
      const storyY = reduced ? docTop(transition!) + height * 0.52 - scroll : height * displayed.y;
      let centerY = gsap.utils.interpolate(storyY, dock.top - scroll, docking);
      const opacity = reduced ? 1 : state.opacity;
      const onArcade = footerInView && footer.hasAttribute("data-arcade-open");
      const visible = !onArcade && (reduced
        ? centerY > -diameter && centerY < height + diameter
        : scroll >= start && opacity > 0.005);
      if (!visible) {
        play.update(false, 0, 0, step);
        if (wasVisible) {
          stage.style.visibility = "hidden";
          flow.forEach((text) => text.update(null));
          avoidance.update(null, 1000);
        }
        wasVisible = false;
        return;
      }
      wasVisible = true;
      avoidance.measure();
      stage.style.visibility = "visible";
      const size = gsap.utils.interpolate(diameter * (reduced ? 0.8 : displayed.scale), dock.size, docking);
      let centerX = gsap.utils.interpolate(width * (reduced ? 0.5 : displayed.x), dock.x, docking);
      const interaction = play.update(!reduced && docking > 0.995, centerX, centerY, step);
      centerX += interaction.x;
      centerY += interaction.y;
      canvas.style.transform = `scale(${1 + interaction.squash},${1 - interaction.squash})`;
      const lift = Math.max(0, -interaction.y);
      shadow.style.transform = `translateY(${lift * 480 / size}px) scale(${Math.max(0.45, 1 - lift / 240)},.6)`;
      shadow.style.opacity = String(Math.max(0.25, 1 - lift / 200));
      const frame: BallFrame = { x: centerX, y: centerY, radius: size / 2.16, opacity };
      orb.style.transform = `translate3d(${centerX - 240}px,${centerY - 240}px,0) scale(${size / 480})`;
      orb.style.opacity = String(opacity);
      if (!reduced) idleTurn += Math.min(delta, 64) * 0.00009;
      render(displayed.turn + idleTurn + interaction.turn, displayed.tilt - interaction.turn * 0.2);
      flow.forEach((text) => text.update(frame));
      avoidance.update(frame, delta);
    }

    rebuild();
    gsap.ticker.add(tick);
    ScrollTrigger.addEventListener("refresh", rebuild);
    return () => {
      gsap.ticker.remove(tick);
      play.dispose();
      canvas.style.transform = "";
      shadow.style.transform = "";
      shadow.style.opacity = "";
      ScrollTrigger.removeEventListener("refresh", rebuild);
      trigger?.kill();
      timeline?.kill();
      stage.style.visibility = "hidden";
      avoidance.update(null, 1000);
    };
  }, root);

  let refreshFrame = 0;
  const refresh = () => {
    if (disposed || refreshFrame) return;
    refreshFrame = requestAnimationFrame(() => {
      refreshFrame = 0;
      if (!disposed) ScrollTrigger.refresh();
    });
  };
  const arcadeObserver = new MutationObserver(refresh);
  arcadeObserver.observe(footer, { attributeFilter: ["data-arcade-open"] });
  document.fonts.ready.then(refresh);
  root.addEventListener("load", refresh, true);
  return () => {
    disposed = true;
    arcadeObserver.disconnect();
    cancelAnimationFrame(refreshFrame);
    root.removeEventListener("load", refresh, true);
    media.revert();
    avoidance.dispose();
    flow.forEach((text) => text.dispose());
  };
}
