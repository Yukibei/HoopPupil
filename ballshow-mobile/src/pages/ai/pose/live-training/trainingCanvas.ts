import {
  getLiveTrainingDrawerKey,
  type LiveTrainingDecoratedTarget,
  type LiveTrainingModeKey,
  type TrainingBox,
  type TrainingPoint
} from './liveTrainingModes'
import { fitVisualBallBox } from './ballBoxGeometry'
import type { NormalizedKeypoint } from './trainingPoseDetection'

const SKELETON_LINES = [
  ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'],
  ['right_elbow', 'right_wrist'],
  ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'],
  ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'],
  ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle']
] as const

const MIN_DRAW_CONFIDENCE = 0.24
const FLICKER_HOLD_MS = 250
const FLICKER_MIN_KEYPOINTS = 8
const FLICKER_SUMMARY_MS = 30_000
const STABLE_CONFIDENCE_DECAY = 0.96
const STATIONARY_DEADZONE = 0.003
const SOFT_MOVE_THRESHOLD = 0.018
const SNAP_MOVE_THRESHOLD = 0.06
// App-Plus snapshot 节奏约 6.7 FPS（约 150ms 一帧），加上 WebView 抖动，
// 实际帧间隔偶尔会摸到 250-300ms。HOLD 必须覆盖这个窗口，不然骨架/球框
// 会在相邻两次 snapshot 之间断开。H5 30 FPS 下 320ms 观感无损。
const TRACKING_HOLD_MS = 360
const BALL_HOLD_MS = 360
const BALL_BOX_MIN_SIZE = 0.07
const BALL_BOX_MAX_SIZE = 0.34

type StableOverlayState = {
  stableMap: Record<string, NormalizedKeypoint>
  lastPoseKeypoints: NormalizedKeypoint[]
  lastPoseAt: number
  lastTrackingPoint: TrainingPoint | null
  lastTrackingAt: number
  lastBallBox: TrainingBox | null
  lastBallAt: number
  flickerWindowStartedAt: number
  flickerTotalFrames: number
  flickerReuseFrames: number
  flickerClearFrames: number
}

const overlayState: StableOverlayState = {
  stableMap: {},
  lastPoseKeypoints: [],
  lastPoseAt: 0,
  lastTrackingPoint: null,
  lastTrackingAt: 0,
  lastBallBox: null,
  lastBallAt: 0,
  flickerWindowStartedAt: 0,
  flickerTotalFrames: 0,
  flickerReuseFrames: 0,
  flickerClearFrames: 0
}

export const resetTrainingOverlayState = () => {
  overlayState.stableMap = {}
  overlayState.lastPoseKeypoints = []
  overlayState.lastPoseAt = 0
  overlayState.lastTrackingPoint = null
  overlayState.lastTrackingAt = 0
  overlayState.lastBallBox = null
  overlayState.lastBallAt = 0
  overlayState.flickerWindowStartedAt = 0
  overlayState.flickerTotalFrames = 0
  overlayState.flickerReuseFrames = 0
  overlayState.flickerClearFrames = 0
}

export type TrainingFrameElement = HTMLVideoElement | HTMLImageElement

const resolveDevicePixelRatio = () => (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1)

const resolveCanvasContext = (canvas: HTMLCanvasElement, frame: TrainingFrameElement) => {
  const width = Math.max(Math.round(canvas.clientWidth || frame.clientWidth || 0), 1)
  const height = Math.max(Math.round(canvas.clientHeight || frame.clientHeight || 0), 1)
  const ratio = resolveDevicePixelRatio()

  if (canvas.width !== width * ratio || canvas.height !== height * ratio) {
    canvas.width = width * ratio
    canvas.height = height * ratio
  }

  const context = canvas.getContext('2d')
  if (!context) {
    return null
  }

  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  context.clearRect(0, 0, width, height)
  return { context, width, height }
}

const resolveVideoProjection = (_frame: TrainingFrameElement, width: number, height: number) => ({
  drawWidth: width,
  drawHeight: height,
  offsetX: 0,
  offsetY: 0
})

const projectX = (x: number, width: number, mirrored: boolean, _projection: ReturnType<typeof resolveVideoProjection>) =>
  mirrored ? (1 - x) * width : x * width

const projectY = (y: number, _projection: ReturnType<typeof resolveVideoProjection>) => y * _projection.drawHeight

const clampRange = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const traceRoundedRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) => {
  const safeRadius = Math.min(radius, width / 2, height / 2)
  context.moveTo(x + safeRadius, y)
  context.lineTo(x + width - safeRadius, y)
  context.quadraticCurveTo(x + width, y, x + width, y + safeRadius)
  context.lineTo(x + width, y + height - safeRadius)
  context.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height)
  context.lineTo(x + safeRadius, y + height)
  context.quadraticCurveTo(x, y + height, x, y + height - safeRadius)
  context.lineTo(x, y + safeRadius)
  context.quadraticCurveTo(x, y, x + safeRadius, y)
}

const resolveScaledLength = (base: number, width: number, height: number, min: number, max: number) => {
  const stageScale = Math.min(width / 390, height / 320)
  return clampRange(base * stageScale, min, max)
}

const resolveVisibleTargetPoint = (
  target: LiveTrainingDecoratedTarget,
  width: number,
  height: number,
  mirrored: boolean,
  projection: ReturnType<typeof resolveVideoProjection>
) => ({
  x: clampRange(projectX(target.x, width, mirrored, projection), 26, width - 26),
  y: clampRange(projectY(target.y, projection), 34, height - 34)
})

const drawVideoFrame = (
  context: CanvasRenderingContext2D,
  frame: TrainingFrameElement,
  width: number,
  height: number,
  mirrored: boolean
) => {
  context.save()
  if (mirrored) {
    context.translate(width, 0)
    context.scale(-1, 1)
  }
  try {
    context.drawImage(frame, 0, 0, width, height)
  } catch {
    // HTMLImageElement 在未加载完成或部分机型跨协议访问 file:// 资源时 drawImage 可能抛错。
    // 这里吞掉异常，保留其他骨架/目标/HUD 绘制，避免整帧渲染被一次 drawImage 失败拖垮。
  }
  context.restore()
}

const getSmoothingAlpha = (distance: number) => {
  if (distance <= STATIONARY_DEADZONE) return 0
  if (distance >= SNAP_MOVE_THRESHOLD) return 0.68
  if (distance >= SOFT_MOVE_THRESHOLD) return 0.34
  return 0.18
}

const cloneKeypoints = (keypoints: NormalizedKeypoint[]) =>
  keypoints.map((item) => ({ ...item }))

const countVisibleKeypoints = (keypoints: NormalizedKeypoint[]) =>
  keypoints.filter((item) => item.confidence >= MIN_DRAW_CONFIDENCE).length

const averageConfidence = (keypoints: NormalizedKeypoint[]) =>
  keypoints.length ? keypoints.reduce((sum, item) => sum + item.confidence, 0) / keypoints.length : 0

const recordFlickerFrame = (kind: 'normal' | 'reuse' | 'clear') => {
  const now = typeof performance === 'undefined' ? Date.now() : performance.now()
  if (!overlayState.flickerWindowStartedAt) overlayState.flickerWindowStartedAt = now
  overlayState.flickerTotalFrames += 1
  if (kind === 'reuse') overlayState.flickerReuseFrames += 1
  if (kind === 'clear') overlayState.flickerClearFrames += 1
  if (now - overlayState.flickerWindowStartedAt < FLICKER_SUMMARY_MS) return
  console.log('[FLICKER] summary', {
    source: 'training-canvas',
    totalFrames: overlayState.flickerTotalFrames,
    reuseFrames: overlayState.flickerReuseFrames,
    clearFrames: overlayState.flickerClearFrames,
    reuseRatio: overlayState.flickerTotalFrames
      ? Number((overlayState.flickerReuseFrames / overlayState.flickerTotalFrames).toFixed(3))
      : 0
  })
  overlayState.flickerWindowStartedAt = now
  overlayState.flickerTotalFrames = 0
  overlayState.flickerReuseFrames = 0
  overlayState.flickerClearFrames = 0
}

const mergeLowConfidenceKeypoints = (keypoints: NormalizedKeypoint[]) => {
  if (!overlayState.lastPoseKeypoints.length) return keypoints
  const previousMap = Object.fromEntries(
    overlayState.lastPoseKeypoints.map((item) => [item.name, item])
  ) as Record<string, NormalizedKeypoint>
  let reusedCount = 0
  const merged = keypoints.map((item) => {
    const previous = previousMap[item.name]
    if (!previous || item.confidence >= MIN_DRAW_CONFIDENCE) return item
    reusedCount += 1
    return {
      ...previous,
      confidence: Math.max(item.confidence, previous.confidence * 0.94)
    }
  })
  if (reusedCount > 0) {
    console.log('[FLICKER] reuse-low-confidence-keypoints', {
      source: 'training-canvas',
      reason: 'single-keypoint-low-confidence',
      reusedCount
    })
  }
  return merged
}

const resolveFlickerSafeKeypoints = (keypoints: NormalizedKeypoint[], now: number) => {
  const visibleCount = countVisibleKeypoints(keypoints)
  const rejectReason = keypoints.length < FLICKER_MIN_KEYPOINTS
    ? 'keypoint-count-low'
    : visibleCount < FLICKER_MIN_KEYPOINTS
    ? 'visible-keypoint-count-low'
    : averageConfidence(keypoints) < MIN_DRAW_CONFIDENCE
    ? 'average-confidence-low'
    : ''

  if (rejectReason) {
    const ageMs = overlayState.lastPoseAt > 0 ? now - overlayState.lastPoseAt : Number.POSITIVE_INFINITY
    if (overlayState.lastPoseKeypoints.length && ageMs <= FLICKER_HOLD_MS) {
      recordFlickerFrame('reuse')
      console.log('[FLICKER] reuse-last-keypoints', {
        source: 'training-canvas',
        reason: rejectReason,
        ageMs: Math.max(0, Math.round(ageMs)),
        visibleKeypointCount: visibleCount,
        keypointCount: keypoints.length
      })
      return cloneKeypoints(overlayState.lastPoseKeypoints)
    }
    recordFlickerFrame('clear')
    overlayState.lastPoseKeypoints = []
    overlayState.lastPoseAt = 0
    return []
  }

  const safeKeypoints = mergeLowConfidenceKeypoints(keypoints)
  overlayState.lastPoseKeypoints = cloneKeypoints(safeKeypoints)
  overlayState.lastPoseAt = now
  recordFlickerFrame('normal')
  return safeKeypoints
}

const smoothKeypointMap = (nextKeypoints: NormalizedKeypoint[]) => {
  const nextMap = Object.fromEntries(nextKeypoints.map((item) => [item.name, item])) as Record<string, NormalizedKeypoint>
  const stableMap: Record<string, NormalizedKeypoint> = {}

  Object.entries(nextMap).forEach(([name, current]) => {
    const previous = overlayState.stableMap[name]
    if (!previous) {
      stableMap[name] = current
      return
    }

    if (current.confidence <= MIN_DRAW_CONFIDENCE) {
      stableMap[name] = {
        ...previous,
        confidence: Math.max(current.confidence, previous.confidence * STABLE_CONFIDENCE_DECAY)
      }
      return
    }

    const dx = current.x - previous.x
    const dy = current.y - previous.y
    const distance = Math.hypot(dx, dy)
    const alpha = getSmoothingAlpha(distance)

    if (alpha === 0) {
      stableMap[name] = {
        ...previous,
        confidence: Math.max(current.confidence, previous.confidence * 0.96)
      }
      return
    }

    stableMap[name] = {
      ...current,
      x: previous.x + dx * alpha,
      y: previous.y + dy * alpha
    }
  })

  Object.entries(overlayState.stableMap).forEach(([name, previous]) => {
    if (!stableMap[name] && previous.confidence > MIN_DRAW_CONFIDENCE) {
      stableMap[name] = {
        ...previous,
        confidence: previous.confidence * STABLE_CONFIDENCE_DECAY
      }
    }
  })

  overlayState.stableMap = stableMap
}

const getStableKeypoints = () =>
  Object.values(overlayState.stableMap).filter((item) => item.confidence > MIN_DRAW_CONFIDENCE * 0.35)

const resolveVisibleTrackingPoint = (trackingPoint: TrainingPoint | null, now: number) => {
  if (trackingPoint) {
    overlayState.lastTrackingPoint = trackingPoint
    overlayState.lastTrackingAt = now
    return trackingPoint
  }

  if (overlayState.lastTrackingPoint && now - overlayState.lastTrackingAt <= TRACKING_HOLD_MS) {
    return overlayState.lastTrackingPoint
  }

  overlayState.lastTrackingPoint = null
  overlayState.lastTrackingAt = 0
  return null
}

const resolveVisibleBallBox = (ballBox: TrainingBox | null, now: number) => {
  if (ballBox) {
    overlayState.lastBallBox = ballBox
    overlayState.lastBallAt = now
    return ballBox
  }

  if (overlayState.lastBallBox && now - overlayState.lastBallAt <= BALL_HOLD_MS) {
    return overlayState.lastBallBox
  }

  overlayState.lastBallBox = null
  overlayState.lastBallAt = 0
  return null
}

const drawTargets = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  targets: LiveTrainingDecoratedTarget[],
  mirrored: boolean,
  projection: ReturnType<typeof resolveVideoProjection>
) => {
  targets
    .filter((target) => target.status === 'active')
    .forEach((target) => {
      const { x, y } = resolveVisibleTargetPoint(target, width, height, mirrored, projection)
      const labelY = y < 72 ? y + 34 : y - 30
      const labelWidth = Math.max(74, target.label.length * 14 + 24)
      const labelX = Math.min(Math.max(x - labelWidth / 2, 16), width - labelWidth - 16)

      context.save()
      context.beginPath()
      context.arc(x, y, 28, 0, Math.PI * 2)
      context.fillStyle = 'rgba(249, 115, 22, 0.22)'
      context.fill()

      context.beginPath()
      context.arc(x, y, 18, 0, Math.PI * 2)
      context.fillStyle = 'rgba(249, 115, 22, 0.98)'
      context.fill()
      context.lineWidth = 4
      context.strokeStyle = 'rgba(255, 255, 255, 0.96)'
      context.stroke()

      context.fillStyle = '#f8fafc'
      context.font = '700 12px sans-serif'
      context.textAlign = 'center'
      context.fillText(String(target.id), x, y + 4)

      context.fillStyle = 'rgba(15, 23, 42, 0.82)'
      context.beginPath()
      traceRoundedRect(context, labelX, labelY - 18, labelWidth, 26, 13)
      context.fill()

      context.fillStyle = '#ffffff'
      context.font = '600 11px sans-serif'
      context.fillText(target.label, labelX + labelWidth / 2, labelY)
      context.restore()
      context.textAlign = 'left'
    })
}

type VideoProjection = ReturnType<typeof resolveVideoProjection>

type TrainingCanvasDrawer = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  targets: LiveTrainingDecoratedTarget[],
  mirrored: boolean,
  projection: VideoProjection
) => void

const drawDribbleTargets: TrainingCanvasDrawer = (context, width, height, targets, mirrored, projection) => {
  targets
    .filter((target) => target.status === 'active' || target.status === 'pending')
    .sort((a, b) => (a.status === 'active' ? 1 : 0) - (b.status === 'active' ? 1 : 0))
    .forEach((target) => {
      const point = resolveVisibleTargetPoint(target, width, height, mirrored, projection)
      const isActive = target.status === 'active'
      const coreRadius = resolveScaledLength(isActive ? 21 : 16, width, height, 13, 23)
      const haloRadius = coreRadius + resolveScaledLength(isActive ? 8 : 6, width, height, 4, 9)
      const outerStrokeWidth = resolveScaledLength(isActive ? 3.6 : 2.6, width, height, 2, 4)
      const innerStrokeWidth = resolveScaledLength(isActive ? 2 : 1.5, width, height, 1.2, 2.2)
      const idFontSize = resolveScaledLength(isActive ? 20 : 16, width, height, 13, 22)

      context.save()
      context.textAlign = 'center'
      context.textBaseline = 'middle'

      context.beginPath()
      context.arc(point.x, point.y, haloRadius, 0, Math.PI * 2)
      context.fillStyle = isActive ? 'rgba(249, 115, 22, 0.22)' : 'rgba(250, 204, 21, 0.12)'
      context.fill()
      context.lineWidth = outerStrokeWidth
      context.strokeStyle = isActive ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.78)'
      context.stroke()

      context.beginPath()
      context.arc(point.x, point.y, coreRadius, 0, Math.PI * 2)
      context.fillStyle = isActive ? 'rgba(249, 115, 22, 0.96)' : 'rgba(250, 204, 21, 0.74)'
      context.fill()
      context.strokeStyle = isActive ? 'rgba(124, 45, 18, 0.9)' : 'rgba(120, 53, 15, 0.64)'
      context.lineWidth = innerStrokeWidth
      context.stroke()

      context.beginPath()
      context.arc(point.x, point.y, coreRadius + resolveScaledLength(isActive ? 4 : 3, width, height, 2, 4.5), 0, Math.PI * 2)
      context.strokeStyle = isActive ? 'rgba(255, 255, 255, 0.86)' : 'rgba(255, 255, 255, 0.54)'
      context.lineWidth = innerStrokeWidth
      context.stroke()

      context.fillStyle = '#111827'
      context.font = `900 ${idFontSize}px sans-serif`
      context.fillText(String(target.id), point.x, point.y + 1)

      context.restore()
      context.textAlign = 'left'
    })
}

const drawSpotShootingTargets: TrainingCanvasDrawer = (context, width, height, targets, mirrored, projection) => {
  targets
    .filter((target) => target.status === 'active' || target.status === 'completed' || target.status === 'hit')
    .forEach((target) => {
      const { x, y } = resolveVisibleTargetPoint(target, width, height, mirrored, projection)
      const isSettled = target.status === 'completed' || target.status === 'hit'
      const outerRadius = isSettled ? 32 : 36
      const innerRadius = isSettled ? 14 : 18
      const accentFill = target.status === 'hit' ? 'rgba(52, 211, 153, 0.98)' : isSettled ? 'rgba(148, 163, 184, 0.94)' : 'rgba(249, 115, 22, 0.98)'
      const haloFill = target.status === 'hit' ? 'rgba(52, 211, 153, 0.22)' : isSettled ? 'rgba(148, 163, 184, 0.18)' : 'rgba(249, 115, 22, 0.22)'
      const labelText = target.status === 'hit' ? `命中 · ${target.label}` : target.label
      const labelY = y < 76 ? y + 42 : y - 38
      const labelWidth = Math.max(96, labelText.length * 14 + 28)
      const labelX = Math.min(Math.max(x - labelWidth / 2, 16), width - labelWidth - 16)

      context.save()
      context.beginPath()
      context.arc(x, y, outerRadius, 0, Math.PI * 2)
      context.fillStyle = haloFill
      context.fill()

      context.beginPath()
      context.arc(x, y, innerRadius, 0, Math.PI * 2)
      context.fillStyle = accentFill
      context.fill()
      context.lineWidth = 4
      context.strokeStyle = 'rgba(255, 255, 255, 0.96)'
      context.stroke()

      context.beginPath()
      context.moveTo(x - 12, y)
      context.lineTo(x + 12, y)
      context.moveTo(x, y - 12)
      context.lineTo(x, y + 12)
      context.lineWidth = 2.5
      context.strokeStyle = 'rgba(255, 255, 255, 0.92)'
      context.stroke()

      context.fillStyle = 'rgba(15, 23, 42, 0.82)'
      context.beginPath()
      traceRoundedRect(context, labelX, labelY - 18, labelWidth, 28, 14)
      context.fill()

      context.fillStyle = '#ffffff'
      context.font = '600 11px sans-serif'
      context.textAlign = 'center'
      context.fillText(labelText, labelX + labelWidth / 2, labelY)
      context.restore()
      context.textAlign = 'left'
    })
}


const trainingCanvasModes: Record<string, TrainingCanvasDrawer> = {
  dribble: drawDribbleTargets,
  shooting: drawTargets,
  defense: drawTargets,
  'spot-shooting': drawSpotShootingTargets
}

const drawModeTargets = (
  mode: LiveTrainingModeKey,
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  targets: LiveTrainingDecoratedTarget[],
  mirrored: boolean,
  projection: VideoProjection
) => {
  const drawer = trainingCanvasModes[getLiveTrainingDrawerKey(mode)] || drawTargets
  drawer(context, width, height, targets, mirrored, projection)
}

const drawSkeleton = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  keypoints: NormalizedKeypoint[],
  mirrored: boolean,
  projection: ReturnType<typeof resolveVideoProjection>
) => {
  const keypointMap = Object.fromEntries(keypoints.map((item) => [item.name, item])) as Record<string, NormalizedKeypoint>
  if (!Object.keys(keypointMap).length) {
    return
  }

  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.lineWidth = 2.2
  context.strokeStyle = 'rgba(37, 99, 235, 0.42)'

  SKELETON_LINES.forEach(([startKey, endKey]) => {
    const start = keypointMap[startKey]
    const end = keypointMap[endKey]

    if (!start || !end || start.confidence <= MIN_DRAW_CONFIDENCE || end.confidence <= MIN_DRAW_CONFIDENCE) {
      return
    }

    context.beginPath()
    context.moveTo(projectX(start.x, width, mirrored, projection), projectY(start.y, projection))
    context.lineTo(projectX(end.x, width, mirrored, projection), projectY(end.y, projection))
    context.stroke()
  })

  keypoints.forEach((item) => {
    if (item.confidence <= MIN_DRAW_CONFIDENCE) {
      return
    }

    context.beginPath()
    context.arc(projectX(item.x, width, mirrored, projection), projectY(item.y, projection), 4.2, 0, Math.PI * 2)
    context.fillStyle = 'rgba(250, 204, 21, 0.74)'
    context.fill()
  })
}

const drawTrackingPoint = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  trackingPoint: TrainingPoint | null,
  mirrored: boolean,
  projection: ReturnType<typeof resolveVideoProjection>
) => {
  if (!trackingPoint) {
    return
  }

  context.beginPath()
  context.arc(projectX(trackingPoint.x, width, mirrored, projection), projectY(trackingPoint.y, projection), 8, 0, Math.PI * 2)
  context.fillStyle = '#f97316'
  context.fill()
  context.lineWidth = 3
  context.strokeStyle = 'rgba(255, 237, 213, 0.9)'
  context.stroke()
}

const drawBallBox = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  ballBox: TrainingBox | null,
  mirrored: boolean,
  _projection: ReturnType<typeof resolveVideoProjection>
) => {
  if (!ballBox) {
    return
  }

  const fittedBox = fitVisualBallBox(ballBox, {
    minSize: BALL_BOX_MIN_SIZE,
    maxSize: BALL_BOX_MAX_SIZE
  })
  if (!fittedBox) return
  const bx = mirrored ? (1 - fittedBox.x - fittedBox.w) * width : fittedBox.x * width
  const by = fittedBox.y * height
  const bw = fittedBox.w * width
  const bh = fittedBox.h * height
  context.strokeStyle = '#f97316'
  context.lineWidth = 1.8
  context.setLineDash([])
  context.beginPath()
  context.arc(bx + bw / 2, by + bh / 2, Math.max(bw, bh) / 2, 0, Math.PI * 2)
  context.stroke()
}

const drawOverlayHud = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: {
    phaseLabel: string
    statusLabel: string
    targetHint: string
    fps: number
    ballDetected: boolean
    showBallStatus: boolean
  }
) => {
  const panelWidth = Math.min(width - 28, 248)
  const panelHeight = options.targetHint ? 84 : 64
  const x = 14
  const y = 14

  context.save()
  context.fillStyle = 'rgba(15, 23, 42, 0.68)'
  context.beginPath()
  traceRoundedRect(context, x, y, panelWidth, panelHeight, 16)
  context.closePath()
  context.fill()

  context.fillStyle = '#f8fafc'
  context.font = '600 13px sans-serif'
  context.fillText(options.phaseLabel || '待开始', x + 14, y + 22)

  context.fillStyle = 'rgba(226, 232, 240, 0.96)'
  context.font = '12px sans-serif'
  context.fillText(options.statusLabel || '等待动作反馈', x + 14, y + 42)

  if (options.targetHint) {
    context.fillStyle = 'rgba(148, 163, 184, 0.96)'
    context.font = '11px sans-serif'
    context.fillText(options.targetHint, x + 14, y + 60)
  }

  const fpsText = `${Math.max(0, options.fps)} FPS`
  context.fillStyle = 'rgba(255, 255, 255, 0.92)'
  context.font = '600 11px sans-serif'
  const fpsWidth = context.measureText(fpsText).width
  context.fillText(fpsText, width - fpsWidth - 16, y + 20)

  if (options.showBallStatus) {
    const ballText = options.ballDetected ? '篮球已识别' : '等待篮球入镜'
    context.fillStyle = options.ballDetected ? '#34d399' : '#fbbf24'
    context.font = '600 11px sans-serif'
    const ballWidth = context.measureText(ballText).width
    context.fillText(ballText, width - ballWidth - 16, y + 40)
  }

  context.restore()
}

export const renderTrainingOverlay = (options: {
  canvas: HTMLCanvasElement
  frame: TrainingFrameElement
  mode: LiveTrainingModeKey
  keypoints: NormalizedKeypoint[]
  ballBox: TrainingBox | null
  trackingPoint: TrainingPoint | null
  targets: LiveTrainingDecoratedTarget[]
  phaseLabel: string
  statusLabel: string
  targetHint: string
  fps: number
  ballDetected: boolean
  mirrored: boolean
  /**
   * H5 场景 video 是 opacity:0 的隐藏元素，canvas 必须自己把底图画出来。
   * App-Plus 场景 live-pusher 自己负责底层画面，canvas 只能画骨架/HUD，
   * 否则 snapshot 画面会和实时 live-pusher 画面错位叠加。默认 true 维持旧行为。
   */
  drawBackground?: boolean
}) => {
  const resolved = resolveCanvasContext(options.canvas, options.frame)
  if (!resolved) {
    return
  }

  const now = typeof performance === 'undefined' ? Date.now() : performance.now()
  const flickerSafeKeypoints = resolveFlickerSafeKeypoints(options.keypoints, now)
  smoothKeypointMap(flickerSafeKeypoints)
  const stableKeypoints = getStableKeypoints()
  const visibleTrackingPoint = resolveVisibleTrackingPoint(options.trackingPoint, now)
  const visibleBallBox = resolveVisibleBallBox(options.ballBox, now)
  const { context, width, height } = resolved
  const projection = resolveVideoProjection(options.frame, width, height)

  if (options.drawBackground !== false) {
    drawVideoFrame(context, options.frame, width, height, options.mirrored)
  }
  drawSkeleton(context, width, height, stableKeypoints, options.mirrored, projection)
  drawBallBox(context, width, height, visibleBallBox, options.mirrored, projection)
  drawTrackingPoint(context, width, height, visibleBallBox ? null : visibleTrackingPoint, options.mirrored, projection)
  drawModeTargets(options.mode, context, width, height, options.targets, options.mirrored, projection)
  drawOverlayHud(context, width, height, {
    phaseLabel: options.phaseLabel,
    statusLabel: options.statusLabel,
    targetHint: options.targetHint,
    fps: options.fps,
    ballDetected: options.ballDetected,
    showBallStatus: options.mode === 'dribble_touch' || options.mode === 'crossover_drill' || options.mode === 'spot_shooting' || options.mode === 'free_throw'
  })
}
