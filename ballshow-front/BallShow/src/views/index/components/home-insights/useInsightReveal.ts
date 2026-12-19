import { nextTick, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { gsap } from 'gsap'

export const INSIGHT_STRIPE_COUNT = 16

export function useInsightReveal(root: Ref<HTMLElement | null>) {
  const transitioning = ref(false)
  let context: gsap.Context | undefined
  let alive = true

  onMounted(() => { context = gsap.context(() => {}, root.value!) })
  onBeforeUnmount(() => { alive = false; context?.revert() })

  function reveal(commit: () => void, complete: () => void = () => {}) {
    if (transitioning.value || !root.value || !context) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      commit()
      nextTick(complete)
      return
    }

    transitioning.value = true
    const element = root.value
    const wipe = element.querySelector('.insight-wipe')
    const stripes = element.querySelectorAll('.insight-wipe__stripe')

    function finish() {
      context?.revert()
      transitioning.value = false
      nextTick(() => { if (alive) complete() })
    }

    function uncover() {
      if (!alive) return
      context?.add(() => {
        const content = element.querySelectorAll('.insight-spotlight__top, .insight-spotlight__media, .insight-spotlight__copy > *')
        const timeline = gsap.timeline({ onComplete: finish })
        timeline.to(stripes, { x: 0, xPercent: 105, duration: .34, stagger: .012, ease: 'power3.inOut' })
        timeline.set(wipe, { visibility: 'hidden' })
        if (content.length) {
          timeline.fromTo(content, { opacity: 0 }, { opacity: 1, duration: .42, stagger: .035, ease: 'power2.out' }, .12)
        }
      })
    }

    context.add(() => {
      gsap.set(stripes, { x: 0, xPercent: -105 })
      gsap.set(wipe, { visibility: 'visible' })
      gsap.timeline({
        onComplete: () => {
          commit()
          nextTick(uncover)
        }
      }).to(stripes, { x: 0, xPercent: 0, duration: .3, stagger: .012, ease: 'power3.inOut' })
    })
  }

  return { transitioning, reveal }
}
