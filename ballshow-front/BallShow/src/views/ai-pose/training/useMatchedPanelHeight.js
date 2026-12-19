import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'

const COMPACT_BREAKPOINT = 960

export function useMatchedPanelHeight(sourceRef, enabledRef) {
  const matchedHeight = ref(0)
  const isCompactViewport = ref(false)
  let resizeObserver = null
  let rafId = 0

  function updateViewportMode() {
    if (typeof window === 'undefined') {
      isCompactViewport.value = false
      return
    }
    isCompactViewport.value = window.innerWidth <= COMPACT_BREAKPOINT
  }

  function measureHeight() {
    if (!enabledRef.value || isCompactViewport.value) {
      matchedHeight.value = 0
      return
    }
    const sourceEl = sourceRef.value
    matchedHeight.value = sourceEl ? Math.ceil(sourceEl.getBoundingClientRect().height) : 0
  }

  function scheduleMeasure() {
    if (typeof window === 'undefined') {
      measureHeight()
      return
    }
    if (rafId) {
      window.cancelAnimationFrame(rafId)
    }
    rafId = window.requestAnimationFrame(() => {
      rafId = 0
      measureHeight()
    })
  }

  function teardownObserver() {
    if (!resizeObserver) {
      return
    }
    resizeObserver.disconnect()
    resizeObserver = null
  }

  function bindObserver() {
    teardownObserver()
    if (typeof window === 'undefined' || typeof ResizeObserver === 'undefined') {
      scheduleMeasure()
      return
    }
    if (!enabledRef.value || isCompactViewport.value || !sourceRef.value) {
      scheduleMeasure()
      return
    }

    resizeObserver = new ResizeObserver(() => {
      scheduleMeasure()
    })
    resizeObserver.observe(sourceRef.value)
    scheduleMeasure()
  }

  function handleWindowResize() {
    updateViewportMode()
    bindObserver()
  }

  onMounted(() => {
    updateViewportMode()
    bindObserver()
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleWindowResize, { passive: true })
    }
  })

  watch(
    () => [enabledRef.value, sourceRef.value, isCompactViewport.value],
    async () => {
      await nextTick()
      bindObserver()
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    teardownObserver()
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', handleWindowResize)
      if (rafId) {
        window.cancelAnimationFrame(rafId)
      }
    }
  })

  const panelWrapStyle = computed(() => {
    if (!enabledRef.value || isCompactViewport.value || !matchedHeight.value) {
      return null
    }
    return {
      height: `${matchedHeight.value}px`,
    }
  })

  return {
    panelWrapStyle,
  }
}
