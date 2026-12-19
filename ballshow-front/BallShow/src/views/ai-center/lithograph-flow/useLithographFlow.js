import { computed, onBeforeUnmount, onMounted, ref, unref, watch } from 'vue'
import { createMeasureText, layoutTextFlow } from './utils/flowLayout'
import { buildCarvedShape, createPresetStroke, createTapStroke } from './utils/shapePath'

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function createEmptyLayout() {
  return {
    columns: [],
    fragments: [],
  }
}

function createEmptyShape() {
  return {
    beadCircles: [],
    circles: [],
    facetPaths: [],
    foldPathData: '',
    haloPathData: '',
    innerPathData: '',
    pathData: '',
    points: [],
    sparkPaths: [],
    wakePathData: '',
    windowPathData: '',
  }
}

function tryCapturePointer(element, pointerId) {
  if (!element?.setPointerCapture) {
    return
  }

  try {
    element.setPointerCapture(pointerId)
  } catch {}
}

function tryReleasePointer(element, pointerId) {
  if (!element?.releasePointerCapture) {
    return
  }

  try {
    element.releasePointerCapture(pointerId)
  } catch {}
}

export function useLithographFlow(surfaceRef, paragraphsSource, options = {}) {
  const maxColumns = Math.max(1, Number(options.maxColumns) || 4)
  const presetOnInit = options.presetOnInit !== false
  const surfaceSize = ref({ width: 0, height: 0 })
  const rawPoints = ref([])
  const mode = ref(presetOnInit ? 'preset' : 'empty')
  const layout = ref(createEmptyLayout())
  const shape = ref(createEmptyShape())
  const pointer = ref({
    active: false,
    angle: 0,
    visible: false,
    x: 0,
    y: 0,
  })

  const columnCount = computed(() => {
    let responsiveColumns = 4

    if (surfaceSize.value.width < 720) {
      responsiveColumns = 1
    } else if (surfaceSize.value.width < 1100) {
      responsiveColumns = 2
    }

    return Math.min(responsiveColumns, maxColumns)
  })
  const fontSize = computed(() => (surfaceSize.value.width < 720 ? 16 : 18))
  const lineHeight = computed(() => (surfaceSize.value.width < 720 ? 24 : 26))
  const layoutFont = computed(
    () => `${fontSize.value}px "Iowan Old Style", "Palatino Linotype", "Times New Roman", serif`
  )
  const voidRatio = computed(() => {
    const area = surfaceSize.value.width * surfaceSize.value.height

    if (!area || !shape.value.circles.length) {
      return 0
    }

    const occupied = shape.value.circles.reduce(
      (total, circle) => total + Math.PI * circle.radius * circle.radius,
      0
    )

    return Math.min(100, Math.round((occupied / area) * 100))
  })
  const nodeCount = computed(() => shape.value.circles.length)
  const modeLabel = computed(() => {
    if (pointer.value.active) {
      return 'DRAWING'
    }

    if (mode.value === 'empty') {
      return 'CLEAR CANVAS'
    }

    if (mode.value === 'user') {
      return 'CUSTOM FLOW'
    }

    return 'PRESET FLOW'
  })

  let resizeObserver = null
  let frameId = 0
  let timeoutId = 0

  function measureTextFactory() {
    return createMeasureText(layoutFont.value)
  }

  function getParagraphs() {
    const paragraphs = unref(paragraphsSource)
    return Array.isArray(paragraphs) ? paragraphs : []
  }

  function performLayout() {
    const { width, height } = surfaceSize.value

    if (!width || !height) {
      return
    }

    const nextShape = rawPoints.value.length
      ? buildCarvedShape(rawPoints.value, width, height)
      : createEmptyShape()

    shape.value = nextShape
    layout.value = layoutTextFlow(getParagraphs(), {
      width,
      height,
      circles: nextShape.circles,
      font: layoutFont.value,
      lineHeight: lineHeight.value,
      columnCount: columnCount.value,
      columnGap: width < 960 ? 18 : 24,
      paddingTop: width < 720 ? 34 : 42,
      paddingRight: width < 720 ? 20 : 38,
      paddingBottom: width < 720 ? 34 : 42,
      paddingLeft: width < 720 ? 20 : 38,
      paragraphSpacing: width < 720 ? 12 : 10,
      obstructionPadding: width < 720 ? 8 : 10,
      measureText: measureTextFactory(),
    })
  }

  function scheduleLayout() {
    if (frameId) {
      cancelAnimationFrame(frameId)
      frameId = 0
    }

    if (timeoutId) {
      clearTimeout(timeoutId)
      timeoutId = 0
    }

    const runLayout = () => {
      performLayout()
    }

    if (typeof window !== 'undefined' && !document.hidden && typeof requestAnimationFrame === 'function') {
      frameId = requestAnimationFrame(() => {
        frameId = 0
        runLayout()
      })
      return
    }

    timeoutId = window.setTimeout(() => {
      timeoutId = 0
      runLayout()
    }, 16)
  }

  function applyPreset() {
    const { width, height } = surfaceSize.value

    if (!width || !height) {
      return
    }

    rawPoints.value = createPresetStroke(width, height)
    mode.value = 'preset'
    scheduleLayout()
  }

  function clearSurface() {
    rawPoints.value = []
    mode.value = 'empty'
    scheduleLayout()
  }

  function updateSurfaceSize() {
    const element = surfaceRef.value

    if (!element) {
      return
    }

    const rect = element.getBoundingClientRect()
    const nextSize = {
      width: Math.max(320, Math.round(rect.width)),
      height: Math.max(240, Math.round(rect.height)),
    }
    const hasChanged =
      nextSize.width !== surfaceSize.value.width ||
      nextSize.height !== surfaceSize.value.height

    if (!hasChanged) {
      return
    }

    surfaceSize.value = nextSize

    if (mode.value === 'preset' && presetOnInit) {
      applyPreset()
      return
    }

    if (!rawPoints.value.length) {
      scheduleLayout()
      return
    }

    scheduleLayout()
  }

  function toLocalPoint(event) {
    const element = surfaceRef.value
    const rect = element?.getBoundingClientRect()

    if (!rect) {
      return { x: 0, y: 0 }
    }

    return {
      x: clamp(event.clientX - rect.left, 0, rect.width),
      y: clamp(event.clientY - rect.top, 0, rect.height),
    }
  }

  function updatePointer(point, active = pointer.value.active, angle = pointer.value.angle) {
    pointer.value = {
      active,
      angle,
      visible: true,
      x: point.x,
      y: point.y,
    }
  }

  function handlePointerDown(event) {
    const point = toLocalPoint(event)
    rawPoints.value = [point]
    mode.value = 'user'
    updatePointer(point, true, pointer.value.angle)
    tryCapturePointer(surfaceRef.value, event.pointerId)
    scheduleLayout()
  }

  function handlePointerMove(event) {
    const point = toLocalPoint(event)

    if (!pointer.value.active) {
      updatePointer(point, false, pointer.value.angle)
      return
    }

    const lastPoint = rawPoints.value[rawPoints.value.length - 1]
    const nextAngle = lastPoint
      ? (Math.atan2(point.y - lastPoint.y, point.x - lastPoint.x) * 180) / Math.PI
      : pointer.value.angle

    if (!lastPoint || distance(lastPoint, point) < 4) {
      updatePointer(point, true, nextAngle)
      return
    }

    rawPoints.value = [...rawPoints.value, point]
    updatePointer(point, true, nextAngle)
    scheduleLayout()
  }

  function handlePointerUp(event) {
    const point = toLocalPoint(event)

    if (!pointer.value.active) {
      pointer.value = {
        ...pointer.value,
        active: false,
      }
      return
    }

    if (rawPoints.value.length < 2) {
      rawPoints.value = createTapStroke(point, surfaceSize.value.width, surfaceSize.value.height)
    }

    pointer.value = {
      active: false,
      angle: pointer.value.angle,
      visible: true,
      x: point.x,
      y: point.y,
    }
    tryReleasePointer(surfaceRef.value, event.pointerId)
    scheduleLayout()
  }

  function handlePointerLeave() {
    if (pointer.value.active) {
      return
    }

    pointer.value = {
      ...pointer.value,
      visible: false,
    }
  }

  watch([columnCount, fontSize, lineHeight], () => {
    scheduleLayout()
  })
  watch(
    () => getParagraphs().join('\n\n'),
    () => {
      if (surfaceSize.value.width && surfaceSize.value.height) {
        scheduleLayout()
      }
    }
  )

  onMounted(() => {
    updateSurfaceSize()

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        updateSurfaceSize()
      })
      resizeObserver.observe(surfaceRef.value)
    }
  })

  onBeforeUnmount(() => {
    if (resizeObserver) {
      resizeObserver.disconnect()
    }

    if (frameId) {
      cancelAnimationFrame(frameId)
    }

    if (timeoutId) {
      clearTimeout(timeoutId)
    }
  })

  return {
    clearSurface,
    columnCount,
    fontSize,
    handlePointerDown,
    handlePointerLeave,
    handlePointerMove,
    handlePointerUp,
    layout,
    lineHeight,
    modeLabel,
    nodeCount,
    pointer,
    shape,
    surfaceSize,
    voidRatio,
    applyPreset,
  }
}
