import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from "vue";
import { gsap } from "gsap";
import type { AuthStep } from "../auth.types";

export function useAuthMotion(
  content: Ref<HTMLElement | null>,
  step: Ref<AuthStep>,
  isRegister: () => boolean,
  focusCurrent: () => void,
) {
  let context: gsap.Context | undefined;
  let disposed = false;

  function reveal(previousTop?: number) {
    if (disposed || !content.value) return;
    context?.revert();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      focusCurrent();
      return;
    }
    const root = content.value;
    const targets = Array.from(root.querySelectorAll<HTMLElement>(
      ".auth-heading h1, .auth-heading p, .auth-start-options, .el-form-item, .auth-actions",
    )).filter(element => element.getClientRects().length > 0);
    context = gsap.context(() => {
      if (previousTop !== undefined) {
        gsap.fromTo(root, { y: previousTop - root.getBoundingClientRect().top }, {
          y: 0, duration: 0.55, ease: "power2.out", clearProps: "transform",
        });
      }
      gsap.fromTo(targets, { autoAlpha: 0, y: 12, filter: "blur(6px)" }, {
        autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.55,
        stagger: 0.1, ease: "power2.out",
        clearProps: "opacity,visibility,transform,filter", onComplete: focusCurrent,
      });
    }, root);
  }

  watch([step, isRegister], async () => {
    const previousTop = content.value?.getBoundingClientRect().top;
    await nextTick();
    reveal(previousTop);
  });
  onMounted(() => reveal());
  onBeforeUnmount(() => {
    disposed = true;
    context?.revert();
  });
}
