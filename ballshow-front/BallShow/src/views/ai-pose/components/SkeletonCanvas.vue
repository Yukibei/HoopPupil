<template>
  <div class="skeleton-canvas-wrap">
    <canvas ref="canvasRef" class="skeleton-canvas"></canvas>
  </div>
</template>

<script setup>
import { computed, ref, watch, onMounted } from 'vue'
import useSettingsStore from '@/store/modules/settings'
import { resolveSkeletonCanvasDarkMode, resolveSkeletonCanvasPalette } from './skeletonCanvasTheme.js'

const props = defineProps({
  imageUrl: { type: String, default: '' },
  keypoints: { type: Array, default: () => [] },
  keypoints3d: { type: Array, default: () => [] },
  width: { type: Number, default: 480 },
  height: { type: Number, default: 480 },
  showLabels: { type: Boolean, default: false },
  fallbackTitle: { type: String, default: '' },
  renderMode: { type: String, default: '2d' }
})

const canvasRef = ref(null)
const settingsStore = useSettingsStore()
const isDark = computed(() => resolveSkeletonCanvasDarkMode(settingsStore))

const SKELETON_EDGES = [
  ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_elbow'], ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'], ['right_elbow', 'right_wrist'],
  ['left_shoulder', 'left_hip'], ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'],
  ['left_hip', 'left_knee'], ['left_knee', 'left_ankle'],
  ['right_hip', 'right_knee'], ['right_knee', 'right_ankle'],
  ['nose', 'left_eye'], ['nose', 'right_eye'],
  ['left_eye', 'left_ear'], ['right_eye', 'right_ear']
]

function getConfColor(confidence) {
  if (confidence >= 0.8) return '#10b981'
  if (confidence >= 0.5) return '#f59e0b'
  return '#ef4444'
}

function formatLabel(name) {
  if (!name) return ''
  return String(name)
    .replace('left_', 'L-')
    .replace('right_', 'R-')
}

function getInitials(title) {
  const parts = String(title || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)

  if (!parts.length) {
    return 'NBA'
  }

  return parts.map((part) => part[0]?.toUpperCase() || '').join('')
}

function clearCanvas(canvas, ctx) {
  canvas.width = props.width
  canvas.height = props.height
  ctx.clearRect(0, 0, canvas.width, canvas.height)
}

function drawBackdrop(ctx, canvas) {
  const theme = resolveSkeletonCanvasPalette(canvas, isDark.value)
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  gradient.addColorStop(0, theme.backdropStart)
  gradient.addColorStop(1, theme.backdropEnd)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = theme.glowPrimary
  ctx.beginPath()
  ctx.arc(canvas.width * 0.18, canvas.height * 0.18, canvas.width * 0.2, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = theme.glowSecondary
  ctx.beginPath()
  ctx.arc(canvas.width * 0.84, canvas.height * 0.76, canvas.width * 0.22, 0, Math.PI * 2)
  ctx.fill()
}

function drawPlaceholderPoster(ctx, canvas) {
  const theme = resolveSkeletonCanvasPalette(canvas, isDark.value)
  drawBackdrop(ctx, canvas)

  const panelX = 18
  const panelY = 18
  const panelW = canvas.width - 36
  const panelH = canvas.height - 36

  ctx.fillStyle = theme.frameFill
  ctx.fillRect(panelX, panelY, panelW, panelH)

  ctx.strokeStyle = theme.frameStroke
  ctx.lineWidth = 1.2
  ctx.strokeRect(panelX, panelY, panelW, panelH)

  ctx.fillStyle = theme.gridLine
  for (let i = 0; i < 6; i++) {
    const y = panelY + 28 + i * 24
    ctx.fillRect(panelX + 16, y, panelW - 32, 1)
  }

  ctx.fillStyle = theme.badgeFill
  ctx.beginPath()
  ctx.arc(canvas.width / 2, canvas.height / 2 - 18, Math.min(canvas.width, canvas.height) * 0.18, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = theme.titleText
  ctx.font = '700 28px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(getInitials(props.fallbackTitle), canvas.width / 2, canvas.height / 2 - 20)

  if (props.fallbackTitle) {
    ctx.fillStyle = theme.copyText
    ctx.font = '600 13px sans-serif'
    ctx.fillText(
      String(props.fallbackTitle).slice(0, 26),
      canvas.width / 2,
      canvas.height - 40
    )
  }
}

function getImageRect(canvas, image) {
  if (image) {
    const scale = Math.min(canvas.width / image.width, canvas.height / image.height)
    const width = image.width * scale
    const height = image.height * scale
    return {
      x: (canvas.width - width) / 2,
      y: (canvas.height - height) / 2,
      width,
      height
    }
  }

  return {
    x: 24,
    y: 24,
    width: canvas.width - 48,
    height: canvas.height - 48
  }
}

function drawPose(ctx, rect) {
  if (!props.keypoints.length) {
    return
  }
  const theme = resolveSkeletonCanvasPalette(ctx.canvas, isDark.value)

  const keypointMap = {}
  props.keypoints.forEach((keypoint) => {
    keypointMap[keypoint.name] = {
      x: rect.x + keypoint.x * rect.width,
      y: rect.y + keypoint.y * rect.height,
      confidence: keypoint.confidence
    }
  })

  ctx.lineWidth = 2.5
  SKELETON_EDGES.forEach(([from, to]) => {
    const start = keypointMap[from]
    const end = keypointMap[to]
    if (!start || !end) return

    const minConfidence = Math.min(start.confidence, end.confidence)
    ctx.strokeStyle = getConfColor(minConfidence)
    ctx.globalAlpha = Math.max(0.4, minConfidence)
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
  })

  ctx.globalAlpha = 1
  props.keypoints.forEach((keypoint) => {
    const pointX = rect.x + keypoint.x * rect.width
    const pointY = rect.y + keypoint.y * rect.height
    const radius = keypoint.confidence >= 0.8 ? 5 : 4

    ctx.beginPath()
    ctx.arc(pointX, pointY, radius, 0, Math.PI * 2)
    ctx.fillStyle = getConfColor(keypoint.confidence)
    ctx.fill()
    ctx.strokeStyle = theme.pointStroke
    ctx.lineWidth = 1.5
    ctx.stroke()

    if (props.showLabels) {
      const label = formatLabel(keypoint.name)
      const labelX = pointX + 8
      const labelY = pointY - 10
      ctx.font = '11px sans-serif'
      ctx.textBaseline = 'middle'
      const textWidth = ctx.measureText(label).width
      ctx.fillStyle = theme.labelBg
      ctx.fillRect(labelX - 4, labelY - 7, textWidth + 8, 14)
      ctx.fillStyle = theme.labelText
      ctx.fillText(label, labelX, labelY)
    }
  })
}

function getDepthColor(depth) {
  const normalized = Math.max(-1, Math.min(1, Number(depth || 0) * 4))
  if (normalized >= 0.15) return '#38bdf8'
  if (normalized <= -0.15) return '#f97316'
  return '#10b981'
}

function project3dPoints(canvas) {
  const validPoints = props.keypoints3d.filter((point) => Number.isFinite(point?.x) && Number.isFinite(point?.y))
  if (!validPoints.length) return []

  const projected = validPoints.map((point) => ({
    ...point,
    px: point.x + point.z * 0.18,
    py: point.y - point.z * 0.15
  }))

  const xs = projected.map((point) => point.px)
  const ys = projected.map((point) => point.py)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const spanX = Math.max(0.2, maxX - minX)
  const spanY = Math.max(0.2, maxY - minY)
  const padding = 36
  const usableWidth = canvas.width - padding * 2
  const usableHeight = canvas.height - padding * 2

  return projected.map((point) => ({
    ...point,
    x: padding + ((point.px - minX) / spanX) * usableWidth,
    y: padding + ((point.py - minY) / spanY) * usableHeight
  }))
}

function drawPose3D(ctx, canvas) {
  const points = project3dPoints(canvas)
  if (!points.length) {
    drawPlaceholderPoster(ctx, canvas)
    return
  }
  const theme = resolveSkeletonCanvasPalette(canvas, isDark.value)

  ctx.save()
  ctx.fillStyle = theme.depthPanel
  ctx.fillRect(24, 24, canvas.width - 48, canvas.height - 48)

  ctx.strokeStyle = theme.depthGrid
  for (let index = 0; index < 5; index += 1) {
    const y = 36 + index * ((canvas.height - 72) / 4)
    ctx.beginPath()
    ctx.moveTo(32, y)
    ctx.lineTo(canvas.width - 32, y)
    ctx.stroke()
  }

  const pointMap = Object.fromEntries(points.map((point) => [point.name, point]))

  ctx.lineWidth = 2.5
  SKELETON_EDGES.forEach(([from, to]) => {
    const start = pointMap[from]
    const end = pointMap[to]
    if (!start || !end) return
    ctx.strokeStyle = getDepthColor((start.z + end.z) / 2)
    ctx.globalAlpha = Math.max(0.35, Math.min(start.confidence, end.confidence))
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
  })

  ctx.globalAlpha = 1
  points.forEach((point) => {
    const radius = 4 + Math.max(-1, Math.min(1, point.z * 3))
    ctx.beginPath()
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
    ctx.fillStyle = getDepthColor(point.z)
    ctx.fill()
    ctx.strokeStyle = theme.pointStroke
    ctx.lineWidth = 1.4
    ctx.stroke()

    if (props.showLabels) {
      const label = formatLabel(point.name)
      const labelX = point.x + 8
      const labelY = point.y - 10
      ctx.font = '11px sans-serif'
      ctx.textBaseline = 'middle'
      const textWidth = ctx.measureText(label).width
      ctx.fillStyle = theme.labelBg
      ctx.fillRect(labelX - 4, labelY - 7, textWidth + 8, 14)
      ctx.fillStyle = theme.labelText
      ctx.fillText(label, labelX, labelY)
    }
  })
  ctx.restore()
}

function renderCanvas(image) {
  const canvas = canvasRef.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return
  clearCanvas(canvas, ctx)
  if (props.renderMode === '3d') {
    drawBackdrop(ctx, canvas)
    drawPose3D(ctx, canvas)
    return
  }
  const rect = getImageRect(canvas, image)

  if (image) {
    drawBackdrop(ctx, canvas)
    ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height)
  } else {
    drawPlaceholderPoster(ctx, canvas)
  }

  drawPose(ctx, rect)
}

function drawSkeleton() {
  const canvas = canvasRef.value
  if (!canvas) return

  if (props.renderMode === '3d') {
    renderCanvas(null)
    return
  }

  if (!props.imageUrl) {
    renderCanvas(null)
    return
  }

  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.onload = () => renderCanvas(image)
  image.onerror = () => renderCanvas(null)
  image.src = props.imageUrl
}

watch(
  [() => props.imageUrl, () => props.keypoints, () => props.keypoints3d, () => props.showLabels, () => props.fallbackTitle, () => props.renderMode, () => isDark.value],
  () => {
    drawSkeleton()
  },
  { deep: true }
)

onMounted(() => {
  drawSkeleton()
})
</script>

<style scoped>
.skeleton-canvas-wrap {
  display: flex;
  justify-content: center;
  padding: 12px;
  overflow: hidden;
  border-radius: 16px;
  border: 1px solid var(--pose-border, rgba(191, 219, 254, 0.8));
  background: var(--pose-canvas-shell-bg, linear-gradient(180deg, color-mix(in srgb, var(--pose-surface, #ffffff) 92%, transparent), color-mix(in srgb, var(--pose-surface-soft, #eff6ff) 88%, transparent)));
  box-shadow: var(--pose-canvas-shell-shadow, inset 0 1px 0 rgba(255, 255, 255, 0.92));
}

.skeleton-canvas {
  display: block;
  max-width: 100%;
  border-radius: 12px;
}
</style>
