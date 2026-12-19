<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { NormalizedPoseKeypoint } from '../../../utils/ai'

const props = defineProps<{
  imagePath: string
  keypoints: NormalizedPoseKeypoint[]
}>()

const CONTAINER_HEIGHT_RPX = 560
const containerId = `pose-overlay-${Math.random().toString(36).slice(2, 10)}`
const containerWidthPx = ref(0)
const imageWidthPx = ref(1)
const imageHeightPx = ref(1)

const skeletonConnections = [
  ['left_shoulder', 'right_shoulder'],
  ['left_hip', 'right_hip'],
  ['left_shoulder', 'left_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'],
  ['right_elbow', 'right_wrist'],
  ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'],
  ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'],
  ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle']
] as const

const normalizeName = (name: string) =>
  String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[-\s]/g, '_')

const toPercentValue = (value: string) => {
  const parsed = Number(String(value || '').replace('%', ''))
  return Number.isFinite(parsed) ? parsed : 50
}

const pointMap = computed(() => {
  const map = new Map<string, NormalizedPoseKeypoint>()
  props.keypoints.forEach((item) => {
    map.set(normalizeName(item.name), item)
  })
  return map
})

const containerHeightPx = computed(() => uni.upx2px(CONTAINER_HEIGHT_RPX))
const imageRatio = computed(() => {
  const width = imageWidthPx.value
  const height = imageHeightPx.value
  return width > 0 && height > 0 ? width / height : 1
})

const contentRect = computed(() => {
  const containerWidth = containerWidthPx.value
  const containerHeight = containerHeightPx.value
  if (!containerWidth || !containerHeight) {
    return {
      width: containerWidth,
      height: containerHeight,
      left: 0,
      top: 0
    }
  }

  const containerRatio = containerWidth / containerHeight
  let width = containerWidth
  let height = containerHeight

  if (imageRatio.value > containerRatio) {
    height = width / imageRatio.value
  } else {
    width = height * imageRatio.value
  }

  return {
    width,
    height,
    left: (containerWidth - width) / 2,
    top: (containerHeight - height) / 2
  }
})

const contentBoxStyle = computed(() => ({
  width: `${contentRect.value.width || 0}px`,
  height: `${contentRect.value.height || 0}px`,
  left: `${contentRect.value.left}px`,
  top: `${contentRect.value.top}px`
}))

const skeletonLines = computed(() =>
  skeletonConnections
    .map(([from, to]) => {
      const start = pointMap.value.get(from)
      const end = pointMap.value.get(to)
      if (!start || !end || !contentRect.value.width || !contentRect.value.height) {
        return null
      }

      const x1 = contentRect.value.width * toPercentValue(start.left) / 100
      const y1 = contentRect.value.height * toPercentValue(start.top) / 100
      const x2 = contentRect.value.width * toPercentValue(end.left) / 100
      const y2 = contentRect.value.height * toPercentValue(end.top) / 100
      const dx = x2 - x1
      const dy = y2 - y1
      const length = Math.sqrt(dx * dx + dy * dy)
      const angle = Math.atan2(dy, dx) * 180 / Math.PI

      return {
        key: `${from}-${to}`,
        style: {
          left: `${x1}px`,
          top: `${y1}px`,
          width: `${length}px`,
          transform: `translateY(-50%) rotate(${angle}deg)`
        }
      }
    })
    .filter(Boolean) as Array<{ key: string; style: Record<string, string> }>
)

const measureContainer = () => {
  uni.createSelectorQuery()
    .select(`#${containerId}`)
    .boundingClientRect((rect: any) => {
      if (rect?.width) {
        containerWidthPx.value = rect.width
      }
    })
    .exec()
}

const loadImageInfo = (src: string) => {
  if (!src) {
    imageWidthPx.value = 1
    imageHeightPx.value = 1
    return
  }

  uni.getImageInfo({
    src,
    success: (res) => {
      imageWidthPx.value = res.width || 1
      imageHeightPx.value = res.height || 1
      measureContainer()
    },
    fail: () => {
      imageWidthPx.value = 1
      imageHeightPx.value = 1
    }
  })
}

watch(() => props.imagePath, (value) => {
  loadImageInfo(value)
}, { immediate: true })

onMounted(() => {
  measureContainer()
})
</script>

<template>
  <view :id="containerId" class="overlay-card">
    <view class="overlay-card__content" :style="contentBoxStyle">
      <image class="overlay-card__image" :src="imagePath" mode="scaleToFill" />
      <view class="overlay-card__points">
        <view
          v-for="line in skeletonLines"
          :key="line.key"
          class="overlay-card__line"
          :style="line.style"
        />
        <view
          v-for="(item, index) in keypoints"
          :key="`${item.name}-${index}`"
          class="overlay-card__point"
          :style="{ left: item.left, top: item.top }"
        >
          <view class="overlay-card__dot" />
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.overlay-card {
  position: relative;
  width: 100%;
  min-height: 560rpx;
  height: 560rpx;
  overflow: hidden;
  border-radius: 24rpx;
  background: #0f172a;
}

.overlay-card__content {
  position: absolute;
}

.overlay-card__image,
.overlay-card__points {
  position: absolute;
  inset: 0;
}

.overlay-card__image {
  width: 100%;
  height: 100%;
}

.overlay-card__points {
  z-index: 1;
}

.overlay-card__line {
  position: absolute;
  height: 6rpx;
  border-radius: 999rpx;
  transform-origin: left center;
  background: linear-gradient(90deg, rgba(34, 197, 94, 0.9), rgba(59, 130, 246, 0.9));
  box-shadow: 0 0 0 2rpx rgba(255, 255, 255, 0.18);
}

.overlay-card__point {
  position: absolute;
  width: 0;
  height: 0;
  transform: translate(-50%, -50%);
}

.overlay-card__dot {
  width: 18rpx;
  height: 18rpx;
  border: 4rpx solid rgba(255, 255, 255, 0.85);
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 0 8rpx rgba(34, 197, 94, 0.18);
}
</style>
