import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function useLandingMotion(root: Ref<HTMLElement | null>) {
  const lightNavigation = ref(false);
  let media: ReturnType<typeof gsap.matchMedia> | undefined;
  let videoObserver: IntersectionObserver | undefined;
  let syncPlayback = () => {};

  onMounted(() => {
    const screen = root.value;
    if (!screen) return;

    const track = screen.querySelector<HTMLElement>(".landing-hero-track");
    const hero = screen.querySelector<HTMLElement>(".landing-hero");
    const transition = screen.querySelector<HTMLElement>(".landing-transition");
    const videos = [...screen.querySelectorAll<HTMLVideoElement>(".landing-hero-video")];
    if (!track || !hero || !transition) return;

    let heroVisible = true;
    let progress = 0;
    let reduceMotion = false;
    syncPlayback = () => {
      videos.forEach((video, index) => {
        const active = index === 0 ? progress < 0.52 : progress > 0.22 && !reduceMotion;
        if (heroVisible && !document.hidden && active && !reduceMotion) {
          if (video.paused) video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      });
    };

    videoObserver = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      syncPlayback();
    });
    videoObserver.observe(hero);
    document.addEventListener("visibilitychange", syncPlayback);

    media = gsap.matchMedia();
    media.add({
      animate: "(prefers-reduced-motion: no-preference)",
      reduce: "(prefers-reduced-motion: reduce)",
    }, (context) => {
      reduceMotion = Boolean(context.conditions?.reduce);
      progress = 0;
      syncPlayback();

      ScrollTrigger.create({
        trigger: transition,
        start: reduceMotion ? "top 80px" : "top -12%",
        end: "max",
        onUpdate: (self) => { lightNavigation.value = self.scroll() >= self.start; },
        onRefresh: (self) => { lightNavigation.value = self.scroll() >= self.start; },
      });
      if (reduceMotion) return;

      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: track,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
          onUpdate: (self) => { progress = self.progress; syncPlayback(); },
        },
      });
      timeline
        .to(".landing-hero-copy.is-primary", { autoAlpha: 0, y: -36, duration: 0.22 }, 0)
        .to(".landing-hero-video.is-secondary", { opacity: 1, duration: 0.3 }, 0.2)
        .to(".landing-hero-video.is-primary", { opacity: 0, duration: 0.3 }, 0.22)
        .fromTo(".landing-hero-copy.is-secondary", { autoAlpha: 0, y: 30 },
          { autoAlpha: 1, y: 0, duration: 0.24 }, 0.3)
        .to(".landing-hero-bottom", { autoAlpha: 0, duration: 0.15 }, 0)
        .to(".landing-hero-copy.is-secondary", { autoAlpha: 0, y: -28, duration: 0.22 }, 0.76)
        .to(".landing-hero-films", { scale: 1.04, opacity: 0.35, duration: 0.5 }, 0.5);

      const transitionTimeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: transition, start: "top 75%", end: "bottom bottom",
          scrub: 0.35, invalidateOnRefresh: true,
        },
      });
      transitionTimeline
        .fromTo(".landing-transition-light",
          { yPercent: 100, scaleX: 0.65, borderRadius: "50% 50% 0 0" },
          { yPercent: 0, scaleX: 1, borderRadius: "0% 0% 0 0", duration: 0.7 }, 0)
        .fromTo(".landing-transition-copy > p, .landing-transition-copy h2",
          { autoAlpha: 0, y: 40 },
          { autoAlpha: 1, y: 0, stagger: 0.09, duration: 0.35 }, 0.45);

      screen.querySelectorAll<HTMLElement>(".preview-story").forEach((card, index) => {
        gsap.from(card, {
          y: index === 0 ? 70 : 110, autoAlpha: 0, duration: 0.8, delay: index * 0.08,
          ease: "power2.out", scrollTrigger: { trigger: ".preview-showcase", start: "top 85%", once: true },
        });
      });

      screen.querySelectorAll<HTMLElement>(".preview-feature-row").forEach((row, index) => {
        const card = row.querySelector<HTMLElement>(".preview-feature")!;
        const direction = index % 2 === 0 ? -1 : 1;
        const distance = () => (window.innerWidth + card.offsetWidth) * 0.65;
        gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: row, start: "top 95%", end: "bottom 10%",
            scrub: 0.4, invalidateOnRefresh: true,
          },
        })
          .fromTo(card, { x: () => direction * distance(), autoAlpha: 0 },
            { x: direction * 20, autoAlpha: 1, duration: 0.34, ease: "power1.out" })
          .to(card, { x: -direction * 20, duration: 0.32 })
          .to(card, { x: () => -direction * distance(), autoAlpha: 0, duration: 0.34, ease: "power1.in" });
      });

      screen.querySelectorAll<HTMLElement>("[data-landing-reveal]").forEach((section) => {
        gsap.from(section, {
          autoAlpha: 0,
          y: 32,
          duration: 0.85,
          ease: "power2.out",
          scrollTrigger: { trigger: section, start: "top 90%", once: true },
        });
      });
    }, screen);

    // 页面字体可能晚于挂载完成，届时重算文字换行带来的触发位置。
    document.fonts.ready.then(() => { if (root.value) ScrollTrigger.refresh(); });
  });

  onBeforeUnmount(() => {
    media?.revert();
    videoObserver?.disconnect();
    document.removeEventListener("visibilitychange", syncPlayback);
    root.value?.querySelectorAll("video").forEach((video) => video.pause());
  });

  return { lightNavigation };
}
