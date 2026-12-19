<template>
  <canvas ref="canvasRef" :width="width" :height="height" class="training-canvas"></canvas>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { supportsManualPoseOverlay } from '../../training/trainingModeConfig.js'
import { getTrainingSkeletonTheme, isActionTrainingMode } from '../../training/trainingLiveVisualConfig.js'
import {
  drawModeTargets,
  drawModeTrackingPoint,
  drawTrainingGlassHud,
} from './trainingCanvasModes.js'
import {
  BODY_POINT_NAMES,
  BONE_CONNECTIONS,
  getBoneWidth,
  drawPersonDetectionBounds,
  getPointColor,
  getPointRadius,
} from './trainingCanvasSkeleton.js'

const props = defineProps({
  width: { type: Number, default: 640 },
  height: { type: Number, default: 480 },
  videoFrame: { type: Object, default: null },
  keypoints: { type: Array, default: () => [] },
  targets: { type: Array, default: () => [] },
  trackingPoint: { type: Object, default: null },
  ballBox: { type: Object, default: null },
  handBoxes: { type: Array, default: () => [] },
  hitTargetId: { type: Number, default: null },
  state: { type: Object, default: () => ({}) },
  fps: { type: Number, default: 0 },
  sourceTs: { type: Number, default: 0 },
  mirror: { type: Boolean, default: true },
  isDark: { type: Boolean, default: false },
})

const canvasRef = ref(null)

const MIN_DRAW_CONFIDENCE = 0.18
const STATIONARY_DEADZONE = 0.004
const SOFT_MOVE_THRESHOLD = 0.024
const SNAP_MOVE_THRESHOLD = 0.09
const STABLE_CONFIDENCE_DECAY = 0.9

let rafId = 0
let hitFlashUntil = 0
let flashTargetId = null

const poseHistory = {
  stableMap: {},
}

function hexToRgba(hex, alpha) {
  const normalized = hex.replace('#', '')
  const expanded = normalized.length === 3
    ? normalized.split('').map((char) => char + char).join('')
    : normalized
  const parsed = Number.parseInt(expanded, 16)
  const red = (parsed >> 16) & 255
  const green = (parsed >> 8) & 255
  const blue = parsed & 255
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}

function buildKeypointMap(keypoints) {
  const map = {}
  keypoints.forEach((keypoint) => {
    map[keypoint.name] = {
      x: Number(keypoint.x || 0),
      y: Number(keypoint.y || 0),
      conf: Number(keypoint.confidence || 0),
    }
  })
  return map
}

function midpoint(left, right) {
  if (!left || !right) {
    return null
  }
  return {
    x: (left.x + right.x) / 2,
    y: (left.y + right.y) / 2,
    conf: Math.min(left.conf ?? 1, right.conf ?? 1),
  }
}

function projectPoint(point) {
  return {
    x: props.mirror ? (1 - point.x) * props.width : point.x * props.width,
    y: point.y * props.height,
  }
}

function projectRect(rect) {
  const x = Number(rect?.x || 0)
  const y = Number(rect?.y || 0)
  const width = Number(rect?.w || 0)
  const height = Number(rect?.h || 0)
  return {
    x: props.mirror ? (1 - x - width) * props.width : x * props.width,
    y: y * props.height,
    w: width * props.width,
    h: height * props.height,
  }
}

function getSmoothingAlpha(distance) {
  if (distance <= STATIONARY_DEADZONE) return 0
  if (distance >= SNAP_MOVE_THRESHOLD) return 0.68
  if (distance >= SOFT_MOVE_THRESHOLD) return 0.34
  return 0.18
}

function smoothKeypointMap(nextMap) {
  const stableMap = {}

  Object.entries(nextMap).forEach(([name, current]) => {
    const previous = poseHistory.stableMap[name]
    if (!previous) {
      stableMap[name] = current
      return
    }
    if (current.conf <= MIN_DRAW_CONFIDENCE) {
      stableMap[name] = {
        ...previous,
        conf: Math.max(current.conf, previous.conf * STABLE_CONFIDENCE_DECAY),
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
        conf: Math.max(current.conf, previous.conf * 0.96),
      }
      return
    }
    stableMap[name] = {
      x: previous.x + dx * alpha,
      y: previous.y + dy * alpha,
      conf: current.conf,
    }
  })

  Object.entries(poseHistory.stableMap).forEach(([name, previous]) => {
    if (!stableMap[name] && previous.conf > MIN_DRAW_CONFIDENCE) {
      stableMap[name] = {
        ...previous,
        conf: previous.conf * STABLE_CONFIDENCE_DECAY,
      }
    }
  })

  poseHistory.stableMap = stableMap
}

function getStableKeypointMap() {
  const map = {}
  Object.entries(poseHistory.stableMap).forEach(([name, point]) => {
    map[name] = { ...projectPoint(point), conf: point.conf }
  })
  const neck = midpoint(map.left_shoulder, map.right_shoulder)
  const pelvis = midpoint(map.left_hip, map.right_hip)
  if (neck) {
    map.neck = neck
  }
  if (pelvis) {
    map.pelvis = pelvis
  }
  return map
}

function drawVideo(ctx) {
  if (!props.videoFrame) {
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, props.width, props.height)
    return
  }

  ctx.save()
  if (props.mirror) {
    ctx.translate(props.width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(props.videoFrame, 0, 0, props.width, props.height)
  ctx.restore()
}

function drawSkeleton(ctx) {
  const keypointMap = getStableKeypointMap()
  const mode = props.state.mode || 'free_practice'
  const skeletonTheme = getTrainingSkeletonTheme(mode, props.isDark)
  if (!Object.keys(keypointMap).length) {
    return
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  BONE_CONNECTIONS.forEach(([from, to, color]) => {
    const start = keypointMap[from]
    const end = keypointMap[to]
    if (!start || !end || start.conf <= MIN_DRAW_CONFIDENCE || end.conf <= MIN_DRAW_CONFIDENCE) {
      return
    }

    const innerWidth = getBoneWidth(from, to)
    const boneColor = skeletonTheme.boneColor || color

    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.strokeStyle = hexToRgba(boneColor, 0.18)
    ctx.lineWidth = innerWidth + 5
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.strokeStyle = boneColor
    ctx.lineWidth = innerWidth
    ctx.stroke()
  })

  BODY_POINT_NAMES.forEach((name) => {
    const keypoint = keypointMap[name]
    if (!keypoint || keypoint.conf <= MIN_DRAW_CONFIDENCE) {
      return
    }
    const radius = getPointRadius(name)
    const color = getPointColor(name)

    ctx.beginPath()
    ctx.arc(keypoint.x, keypoint.y, radius + 4, 0, Math.PI * 2)
    ctx.fillStyle = hexToRgba(color, 0.14)
    ctx.fill()

    ctx.beginPath()
    ctx.arc(keypoint.x, keypoint.y, radius, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  })

  if (isActionTrainingMode(mode)) {
    ;['left_wrist', 'right_wrist'].forEach((name) => {
      const point = keypointMap[name]
      if (!point || point.conf <= MIN_DRAW_CONFIDENCE) {
        return
      }
      ctx.beginPath()
      ctx.arc(point.x, point.y, 18, 0, Math.PI * 2)
      ctx.strokeStyle = skeletonTheme.wristRingColor
      ctx.lineWidth = 4
      ctx.stroke()
    })
  }
  const trackingAge = performance.now() - Number(props.sourceTs || 0)
  if (trackingAge <= 500) drawPersonDetectionBounds(ctx, keypointMap, props.width, props.height)
}

function draw() {
  const canvas = canvasRef.value
  if (!canvas) {
    return
  }

  const ctx = canvas.getContext('2d')
  const mode = props.state.mode || 'free_practice'
  const visualHitTargetId = Date.now() < hitFlashUntil ? flashTargetId : props.hitTargetId
  const recognitionOverlaySeconds = Number(props.state.recognition_overlay_seconds || 0)
  const recognitionOverlayMs = recognitionOverlaySeconds * 1000
  const recognitionElapsedMs = Number(props.sourceTs || 0) - Number(props.state.started_at || 0)
  const showRecognitionOverlay = supportsManualPoseOverlay(mode)
    ? props.state.show_pose_overlay !== false
    : (
        !recognitionOverlaySeconds
        || !props.sourceTs
        || !props.state.started_at
        || recognitionElapsedMs < recognitionOverlayMs
      )

  ctx.clearRect(0, 0, props.width, props.height)
  drawVideo(ctx)
  drawModeTargets(ctx, {
    mode,
    targets: props.targets,
    hitTargetId: visualHitTargetId,
    width: props.width,
    height: props.height,
    projectPoint,
    projectRect,
    state: props.state,
    isDark: props.isDark,
    showRecognitionOverlay,
  })
  if (showRecognitionOverlay) {
    drawSkeleton(ctx)
  }
  drawModeTrackingPoint(ctx, {
    mode,
    trackingPoint: props.trackingPoint,
    projectPoint,
    ballBox: props.ballBox,
    handBoxes: props.handBoxes,
    projectRect,
    state: props.state,
    isDark: props.isDark,
    showRecognitionOverlay,
  })
  drawTrainingGlassHud(ctx, {
    state: props.state,
    targets: props.targets,
    width: props.width,
    isDark: props.isDark,
  })
}

function renderLoop() {
  draw()
  rafId = window.requestAnimationFrame(renderLoop)
}

watch(
  () => [props.keypoints, props.sourceTs],
  () => {
    if (!props.keypoints.length && !props.sourceTs) {
      poseHistory.stableMap = {}
      return
    }
    smoothKeypointMap(buildKeypointMap(props.keypoints))
  },
  { deep: true, immediate: true },
)

watch(
  () => props.hitTargetId,
  (value) => {
    if (value != null) {
      flashTargetId = value
      hitFlashUntil = Date.now() + 350
    }
  },
)

defineExpose({ draw })

onMounted(() => {
  draw()
  rafId = window.requestAnimationFrame(renderLoop)
})

onBeforeUnmount(() => {
  if (rafId) {
    window.cancelAnimationFrame(rafId)
  }
})
</script>

<style scoped>
.training-canvas {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 12px;
  background: #0f172a;
}
</style>
