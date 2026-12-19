import { ref } from 'vue'
import {
  CURSOR_SHOW_DURATION_MS,
  CURSOR_MOVE_DURATION_MS,
  CURSOR_CLICK_DURATION_MS,
  CURSOR_CIRCLE_DURATION_MS,
  CURSOR_PLACE_DURATION_MS,
  CURSOR_ACTION_HOLD_MS,
  CURSOR_EXIT_HOLD_MS
} from './cursorTimings.js'

const CURSOR_VIEWPORT_MARGIN = 28

function getLauncherAnchor() {
  const launcher = document.querySelector('.ai-launcher')
  if (launcher) {
    const rect = launcher.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }

  return { x: window.innerWidth - 60, y: window.innerHeight - 60 }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function waitForCursorFrame() {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve())
      return
    }
    setTimeout(resolve, 16)
  })
}

export function useAgentCursor() {
  const visible = ref(false)
  const position = ref({ x: 0, y: 0 })
  const targetFrame = ref({ width: 30, height: 30, offsetX: -15, offsetY: -15, radius: 14, active: false })
  const state = ref('idle')
  const showRipple = ref(false)
  const showCircle = ref(false)
  const showPlace = ref(false)
  let visibilityToken = 0
  let trackedElement = null
  let trackingTimer = null

  function nextVisibilityToken() {
    visibilityToken += 1
    return visibilityToken
  }

  function isActiveVisibilityToken(token) {
    return visibilityToken === token
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max)
  }

  function getViewportBounds() {
    const viewportWidth = Number(window?.innerWidth || 0)
    const viewportHeight = Number(window?.innerHeight || 0)

    if (viewportWidth <= 0 || viewportHeight <= 0) {
      return {
        minX: 0,
        minY: 0,
        maxX: 0,
        maxY: 0
      }
    }

    return {
      minX: CURSOR_VIEWPORT_MARGIN,
      minY: CURSOR_VIEWPORT_MARGIN,
      maxX: Math.max(CURSOR_VIEWPORT_MARGIN, viewportWidth - CURSOR_VIEWPORT_MARGIN),
      maxY: Math.max(CURSOR_VIEWPORT_MARGIN, viewportHeight - CURSOR_VIEWPORT_MARGIN)
    }
  }

  function clampPosition(nextPosition = {}) {
    const bounds = getViewportBounds()
    return {
      x: clamp(Number(nextPosition.x || 0), bounds.minX, bounds.maxX),
      y: clamp(Number(nextPosition.y || 0), bounds.minY, bounds.maxY)
    }
  }

  function resolveRectAnchorMetrics(rect = {}) {
    const width = Number(rect.width || 0)
    const height = Number(rect.height || 0)
    return {
      insetX: clamp(Math.round(width * 0.26), 14, 26),
      insetY: clamp(Math.round(height * 0.34), 12, 22)
    }
  }

  function resolveRectHotspot(rect = {}) {
    const { insetX, insetY } = resolveRectAnchorMetrics(rect)
    return clampPosition({
      x: Number(rect.left || 0) + insetX,
      y: Number(rect.top || 0) + insetY
    })
  }

  function setIdleFrame() {
    targetFrame.value = { width: 36, height: 36, offsetX: -18, offsetY: -18, radius: 18, active: false }
  }

  function setTargetFrameByRect(rect) {
    const width = Number(rect?.width || 0)
    const height = Number(rect?.height || 0)
    const { insetX, insetY } = resolveRectAnchorMetrics(rect)
    const frameWidth = clamp(Math.round(width + 20), 48, 220)
    const frameHeight = clamp(Math.round(height + 20), 38, 148)
    const paddingX = Math.round((frameWidth - width) / 2)
    const paddingY = Math.round((frameHeight - height) / 2)
    targetFrame.value = {
      width: frameWidth,
      height: frameHeight,
      offsetX: -(insetX + paddingX),
      offsetY: -(insetY + paddingY),
      radius: clamp(Math.round(Math.min(frameWidth, frameHeight) * 0.24), 12, 22),
      active: true
    }
  }

  function clearTrackingTimer() {
    if (trackingTimer) {
      clearTimeout(trackingTimer)
      trackingTimer = null
    }
  }

  function stopTrackingTarget() {
    trackedElement = null
    clearTrackingTimer()
  }

  function syncTrackedElement() {
    if (!trackedElement || !visible.value) {
      trackingTimer = null
      return
    }

    const rect = trackedElement.getBoundingClientRect?.()
    if (rect) {
      position.value = resolveRectHotspot(rect)
      if (targetFrame.value.active) {
        setTargetFrameByRect(rect)
      }
    }

    trackingTimer = setTimeout(syncTrackedElement, 16)
  }

  function startTrackingTarget(element) {
    trackedElement = element
    clearTrackingTimer()
    syncTrackedElement()
  }

  async function ensureVisible() {
    if (visible.value) {
      return
    }
    await show()
  }

  async function show() {
    const token = nextVisibilityToken()
    const anchor = clampPosition(getLauncherAnchor())
    position.value = anchor
    setIdleFrame()
    state.value = 'idle'
    visible.value = true
    showRipple.value = true
    await sleep(Math.min(CURSOR_SHOW_DURATION_MS, 140))
    if (!isActiveVisibilityToken(token)) {
      return
    }
    showRipple.value = false
    await sleep(CURSOR_SHOW_DURATION_MS)
  }

  async function hide() {
    const token = nextVisibilityToken()
    if (visible.value) {
      await sleep(CURSOR_EXIT_HOLD_MS)
    }
    if (!isActiveVisibilityToken(token)) {
      return
    }
    const anchor = clampPosition(getLauncherAnchor())
    state.value = 'moving'
    setIdleFrame()
    stopTrackingTarget()
    await waitForCursorFrame()
    if (!isActiveVisibilityToken(token)) {
      return
    }
    position.value = anchor
    await sleep(CURSOR_MOVE_DURATION_MS)
    if (!isActiveVisibilityToken(token)) {
      return
    }
    visible.value = false
    state.value = 'idle'
  }

  async function moveTo(element) {
    if (!element) {
      return
    }
    await ensureVisible()

    const rect = element.getBoundingClientRect()
    state.value = 'moving'
    setTargetFrameByRect(rect)
    await waitForCursorFrame()
    position.value = resolveRectHotspot(rect)
    startTrackingTarget(element)
    await sleep(CURSOR_MOVE_DURATION_MS)
    state.value = 'idle'
  }

  async function click() {
    await ensureVisible()
    state.value = 'clicking'
    showRipple.value = true
    await sleep(CURSOR_CLICK_DURATION_MS)
    showRipple.value = false
    await sleep(CURSOR_ACTION_HOLD_MS)
    state.value = 'idle'
  }

  async function place() {
    await ensureVisible()
    showPlace.value = true
    await sleep(CURSOR_PLACE_DURATION_MS)
    showPlace.value = false
    await sleep(CURSOR_ACTION_HOLD_MS)
  }

  async function circle() {
    await ensureVisible()
    showCircle.value = true
    await sleep(CURSOR_CIRCLE_DURATION_MS)
    showCircle.value = false
    await sleep(CURSOR_ACTION_HOLD_MS)
  }

  return {
    visible,
    position,
    targetFrame,
    state,
    showRipple,
    showCircle,
    showPlace,
    ensureVisible,
    show,
    hide,
    moveTo,
    click,
    place,
    circle
  }
}
