<template>
  <view class="pose-stage-overlay">
    <view
      v-if="hudStyle && overlayState"
      class="pose-stage-overlay__hud"
      :style="hudStyle"
    >
      <text class="pose-stage-overlay__hud-title">{{ overlayState.phaseLabel || '待开始' }}</text>
      <text class="pose-stage-overlay__hud-text">{{ overlayState.statusLabel || '等待动作反馈' }}</text>
      <text class="pose-stage-overlay__hud-hint">{{ overlayState.targetHint || '' }}</text>
    </view>

    <text
      v-if="fpsStyle && overlayState"
      class="pose-stage-overlay__fps"
      :style="fpsStyle"
    >
      {{ Math.max(0, Number(overlayState.fps || 0)) }} FPS
    </text>

    <view
      v-for="line in skeletonLines"
      :key="line.key"
      class="pose-stage-overlay__line"
      :style="line.style"
    />

    <view
      v-for="point in visiblePoints"
      :key="point.name"
      class="pose-stage-overlay__point"
      :style="point.style"
    />

    <view
      v-if="trackingPointStyle && !ballBoxStyle"
      class="pose-stage-overlay__tracking-point"
      :style="trackingPointStyle"
    />

    <view
      v-if="ballBoxStyle"
      class="pose-stage-overlay__ball-box"
      :style="ballBoxStyle"
    />

    <view
      v-if="handBoxStyle && !ballBoxStyle"
      class="pose-stage-overlay__hand-box"
      :style="handBoxStyle"
    />

    <view
      v-for="target in projectedTargets"
      :key="target.id"
      class="pose-stage-overlay__target"
      :style="target.badgeStyle"
    >
      <text class="pose-stage-overlay__target-text">{{ target.id }}</text>
    </view>

    <view
      v-for="target in projectedTargets"
      :key="`${target.id}-label`"
      v-show="target.showLabel"
      class="pose-stage-overlay__label"
      :style="target.labelStyle"
    >
      <text class="pose-stage-overlay__label-text">{{ target.label }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { fitVisualBallBox } from '../ballBoxGeometry'

interface PoseKeypoint {
  name: string
  x: number
  y: number
  confidence: number
}

interface PosePayload {
  keypoints: PoseKeypoint[]
  frameWidth: number
  frameHeight: number
}

interface OverlayPoint {
  x: number
  y: number
}

interface OverlayBox {
  x: number
  y: number
  w: number
  h: number
}

interface OverlayTarget {
  id: number
  x: number
  y: number
  label: string
  status: 'pending' | 'active' | 'completed' | 'hit'
  height?: 'low' | 'high'
}

interface OverlayStatePayload {
  mode: string
  targets: OverlayTarget[]
  trackingPoint: OverlayPoint | null
  ballBox: OverlayBox | null
  handBox: OverlayBox | null
  phaseLabel: string
  statusLabel: string
  targetHint: string
  fps: number
  ballDetected: boolean
}

interface ViewportSize {
  width: number
  height: number
}

interface SkeletonLineViewModel {
  key: string
  style: {
    left: string
    top: string
    width: string
    transform: string
  }
}

const BALL_BOX_MIN_SIZE = 0.07
const BALL_BOX_MAX_SIZE = 0.34
const props = withDefaults(defineProps<{
  posePayload: PosePayload | null
  overlayStateJson: string
  mirrored?: boolean
  frameWidth?: number
  frameHeight?: number
  isExpanded?: boolean
}>(), {
  mirrored: true,
  frameWidth: 0,
  frameHeight: 0,
  isExpanded: false
})

const MIN_DRAW_CONFIDENCE = 0.24
const SKELETON_LINES: Array<[string, string]> = [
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
]

const instance = getCurrentInstance()
const viewportSize = ref<ViewportSize>({ width: 1, height: 1 })
let resizeTimer: ReturnType<typeof setTimeout> | null = null

const overlayState = computed<OverlayStatePayload | null>(() => {
  const raw = String(props.overlayStateJson || '').trim()
  if (!raw) return null
  try {
    return JSON.parse(raw) as OverlayStatePayload
  } catch {
    return null
  }
})

const resolveSourceSize = () => {
  const poseWidth = Math.max(Number(props.posePayload?.frameWidth || 0), 0)
  const poseHeight = Math.max(Number(props.posePayload?.frameHeight || 0), 0)
  if (poseWidth > 0 && poseHeight > 0) {
    return { width: poseWidth, height: poseHeight }
  }
  const rawWidth = Math.max(Number(props.frameWidth || 0), 0)
  const rawHeight = Math.max(Number(props.frameHeight || 0), 0)
  if (rawWidth > 0 && rawHeight > 0) {
    return rawWidth > rawHeight
      ? { width: rawHeight, height: rawWidth }
      : { width: rawWidth, height: rawHeight }
  }
  return { width: 3, height: 4 }
}

const projection = computed(() => {
  const viewportWidth = Math.max(Number(viewportSize.value.width || 0), 1)
  const viewportHeight = Math.max(Number(viewportSize.value.height || 0), 1)
  const source = resolveSourceSize()
  const scale = Math.max(viewportWidth / source.width, viewportHeight / source.height)
  const drawWidth = Math.max(source.width * scale, 1)
  const drawHeight = Math.max(source.height * scale, 1)
  return {
    drawWidth,
    drawHeight,
    offsetX: (viewportWidth - drawWidth) / 2,
    offsetY: (viewportHeight - drawHeight) / 2
  }
})

const projectX = (value: number) => projection.value.offsetX + (props.mirrored ? 1 - value : value) * projection.value.drawWidth
const projectY = (value: number) => projection.value.offsetY + value * projection.value.drawHeight

const visiblePoints = computed(() =>
  (props.posePayload?.keypoints || [])
    .filter((point) => Number(point.confidence || 0) >= MIN_DRAW_CONFIDENCE)
    .map((point) => ({
      name: point.name,
      style: {
        left: `${projectX(point.x) - 5}px`,
        top: `${projectY(point.y) - 5}px`
      }
    }))
)

const skeletonLines = computed<SkeletonLineViewModel[]>(() => {
  const keypointMap = (props.posePayload?.keypoints || []).reduce<Record<string, PoseKeypoint>>((result, point) => {
    if (Number(point.confidence || 0) >= MIN_DRAW_CONFIDENCE) {
      result[point.name] = point
    }
    return result
  }, {})
  return SKELETON_LINES.map(([from, to]): SkeletonLineViewModel | null => {
    const start = keypointMap[from]
    const end = keypointMap[to]
    if (!start || !end) return null
    const x1 = projectX(start.x)
    const y1 = projectY(start.y)
    const x2 = projectX(end.x)
    const y2 = projectY(end.y)
    const dx = x2 - x1
    const dy = y2 - y1
    return {
      key: `${from}-${to}`,
      style: {
        left: `${x1}px`,
        top: `${y1 - 1.5}px`,
        width: `${Math.sqrt(dx * dx + dy * dy)}px`,
        transform: `rotate(${Math.atan2(dy, dx)}rad)`
      }
    }
  }).filter((item): item is SkeletonLineViewModel => item !== null)
})

const trackingPointStyle = computed(() => {
  const point = overlayState.value?.trackingPoint
  if (!point) return null
  return {
    left: `${projectX(point.x) - 11}px`,
    top: `${projectY(point.y) - 11}px`
  }
})

const ballBoxStyle = computed(() => {
  const box = overlayState.value?.ballBox
  if (!box) return null
  const fittedBox = fitVisualBallBox(box, {
    minSize: BALL_BOX_MIN_SIZE,
    maxSize: BALL_BOX_MAX_SIZE
  })
  if (!fittedBox) return null
  const left = props.mirrored
    ? projection.value.offsetX + (1 - fittedBox.x - fittedBox.w) * projection.value.drawWidth
    : projection.value.offsetX + fittedBox.x * projection.value.drawWidth
  return {
    left: `${left}px`,
    top: `${projection.value.offsetY + fittedBox.y * projection.value.drawHeight}px`,
    width: `${fittedBox.w * projection.value.drawWidth}px`,
    height: `${fittedBox.h * projection.value.drawHeight}px`
  }
})

const handBoxStyle = computed(() => {
  const box = overlayState.value?.handBox
  if (!box) return null
  const left = props.mirrored
    ? projection.value.offsetX + (1 - box.x - box.w) * projection.value.drawWidth
    : projection.value.offsetX + box.x * projection.value.drawWidth
  return {
    left: `${left}px`,
    top: `${projection.value.offsetY + box.y * projection.value.drawHeight}px`,
    width: `${box.w * projection.value.drawWidth}px`,
    height: `${box.h * projection.value.drawHeight}px`
  }
})

const projectedTargets = computed(() =>
  (overlayState.value?.targets || [])
    .filter((target) => target.status === 'active' || target.status === 'pending')
    .sort((a, b) => (a.status === 'active' ? 1 : 0) - (b.status === 'active' ? 1 : 0))
    .map((target) => {
    const x = projectX(target.x)
    const y = projectY(target.y)
    const isActive = target.status === 'active'
    const isDone = target.status === 'completed' || target.status === 'hit'
    const size = isActive ? 70 : 60
    return {
      id: target.id,
      label: target.label,
      showLabel: false,
      badgeStyle: {
        left: `${x - size / 2}px`,
        top: `${y - size / 2}px`,
        width: `${size}px`,
        height: `${size}px`,
        background: isDone ? 'rgba(100, 116, 139, 0.62)' : isActive ? 'rgba(249, 115, 22, 0.96)' : 'rgba(250, 204, 21, 0.74)'
      },
      labelStyle: {
        left: `${x - 68}px`,
        top: `${y + 30}px`
      }
    }
  })
)

const hudStyle = computed(() => ({
  left: `${projection.value.offsetX + 12}px`,
  top: `${projection.value.offsetY + 12}px`,
  maxWidth: `${Math.max(projection.value.drawWidth - 24, 120)}px`
}))

const fpsStyle = computed(() => ({
  right: `${projection.value.offsetX + 14}px`,
  top: `${projection.value.offsetY + 14}px`
}))

const updateViewportSize = () => {
  if (!instance?.proxy) return
  nextTick(() => {
    uni.createSelectorQuery().in(instance.proxy).select('.pose-stage-overlay').boundingClientRect((rect) => {
      const size = rect as { width?: number; height?: number } | null
      viewportSize.value = {
        width: Math.max(Number(size?.width) || viewportSize.value.width || 1, 1),
        height: Math.max(Number(size?.height) || viewportSize.value.height || 1, 1)
      }
    }).exec()
  })
}

onMounted(() => {
  updateViewportSize()
  resizeTimer = setInterval(updateViewportSize, 1000)
})

onBeforeUnmount(() => {
  if (resizeTimer) {
    clearInterval(resizeTimer)
    resizeTimer = null
  }
})

watch(
  () => [props.isExpanded, props.frameWidth, props.frameHeight, props.posePayload?.frameWidth, props.posePayload?.frameHeight, props.overlayStateJson],
  () => updateViewportSize()
)
</script>

<style scoped lang="scss">
.pose-stage-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.pose-stage-overlay__hud,
.pose-stage-overlay__label {
  position: absolute;
  padding: 10rpx 16rpx;
  border-radius: 16rpx;
  background: rgba(15, 23, 42, 0.72);
}

.pose-stage-overlay__hud {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.pose-stage-overlay__hud-title,
.pose-stage-overlay__hud-text,
.pose-stage-overlay__hud-hint,
.pose-stage-overlay__fps,
.pose-stage-overlay__label-text,
.pose-stage-overlay__target-text {
  color: #f8fafc;
}

.pose-stage-overlay__hud-title {
  font-size: 22rpx;
  font-weight: 800;
}

.pose-stage-overlay__hud-text,
.pose-stage-overlay__hud-hint,
.pose-stage-overlay__fps,
.pose-stage-overlay__label-text {
  font-size: 18rpx;
}

.pose-stage-overlay__fps,
.pose-stage-overlay__line,
.pose-stage-overlay__point,
.pose-stage-overlay__tracking-point,
.pose-stage-overlay__hand-box,
.pose-stage-overlay__ball-box,
.pose-stage-overlay__target {
  position: absolute;
}

.pose-stage-overlay__fps {
  font-weight: 800;
}

.pose-stage-overlay__line {
  height: 3px;
  background: rgba(37, 99, 235, 0.42);
  transform-origin: 0 50%;
  border-radius: 999px;
}

.pose-stage-overlay__point {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: rgba(250, 204, 21, 0.74);
  border: 1px solid rgba(255, 255, 255, 0.66);
}

.pose-stage-overlay__tracking-point {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: #f97316;
  border: 4px solid rgba(255, 237, 213, 0.94);
}

.pose-stage-overlay__ball-box {
  border: 2px solid rgba(249, 115, 22, 0.82);
  border-radius: 999px;
  box-sizing: border-box;
  background: transparent;
}

.pose-stage-overlay__hand-box {
  border: 5px solid #38bdf8;
  box-sizing: border-box;
}

.pose-stage-overlay__target {
  border-radius: 999px;
  border: 2px solid rgba(255, 255, 255, 0.62);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 6;
}

.pose-stage-overlay__target-text {
  font-size: 12px;
  font-weight: 800;
}
</style>
