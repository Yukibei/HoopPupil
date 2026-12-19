<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  clampLobsterFloatingPoint,
  dockLobsterFloatingPoint,
  lobsterRpxToPx,
  persistLobsterFloatingDockState,
  resolveLobsterFloatingDockState,
  resolveLobsterFloatingLeftPx,
  resolveLobsterFloatingViewport,
  syncLobsterFloatingDockPlacement,
  type LobsterFloatingDockState,
  type LobsterFloatingPoint
} from '../../../utils/ai/mobile-agent'
import type { LobsterFloatingPlacement, MobileAgentStatus } from '../../../utils/ai/mobile-agent'

const props = withDefaults(defineProps<{
  status: MobileAgentStatus
  label?: string
  disabled?: boolean
  placement?: LobsterFloatingPlacement
}>(), {
  label: '',
  disabled: false,
  placement: () => ({
    side: 'right',
    bottomRpx: 176,
    edgeRpx: 28
  })
})

const emit = defineEmits<{
  (event: 'open'): void
}>()

const TAP_DISTANCE_PX = 8
const IDLE_WIDTH_RPX = 104
const EXPANDED_WIDTH_RPX = 360
const EXPANDED_MARGIN_RPX = 56
const dockState = ref<LobsterFloatingDockState>(
  resolveLobsterFloatingDockState(props.placement)
)
const dragPoint = ref<LobsterFloatingPoint | null>(null)
const dragging = ref(false)
const touchStart = ref({
  x: 0,
  y: 0,
  leftPx: 0,
  topPx: 0,
  moved: false
})

const viewport = computed(() => resolveLobsterFloatingViewport())
const isCollapsed = computed(() => !dragging.value && dockState.value.collapsed)
const shouldShowLabel = computed(() =>
  !isCollapsed.value && props.status !== 'idle' && Boolean(props.label)
)
const entryWidthPx = computed(() => {
  if (!shouldShowLabel.value) {
    return lobsterRpxToPx(IDLE_WIDTH_RPX, viewport.value)
  }
  return Math.min(
    lobsterRpxToPx(EXPANDED_WIDTH_RPX, viewport.value),
    viewport.value.widthPx - lobsterRpxToPx(EXPANDED_MARGIN_RPX, viewport.value)
  )
})

const handleTap = () => {
  if (touchStart.value.moved) {
    touchStart.value.moved = false
    return
  }
  if (dockState.value.collapsed) {
    dockState.value = { ...dockState.value, collapsed: false }
    persistLobsterFloatingDockState(dockState.value)
    return
  }
  if (!props.disabled) {
    emit('open')
  }
}

const readTouch = (event: TouchEvent) =>
  event.touches?.[0] || event.changedTouches?.[0] || null

const readTouchPoint = (touch: Touch) => ({
  x: Number(touch.clientX ?? touch.pageX ?? 0),
  y: Number(touch.clientY ?? touch.pageY ?? 0)
})

const createFloatingPoint = () => ({
  leftPx: resolveLobsterFloatingLeftPx(dockState.value, viewport.value, entryWidthPx.value),
  topPx: dockState.value.topPx
})

const handleTouchStart = (event: TouchEvent) => {
  const touch = readTouch(event)
  if (!touch) {
    return
  }
  const point = readTouchPoint(touch)
  const floatingPoint = createFloatingPoint()
  dragging.value = false
  touchStart.value = {
    x: point.x,
    y: point.y,
    leftPx: floatingPoint.leftPx,
    topPx: floatingPoint.topPx,
    moved: false
  }
}

const handleTouchMove = (event: TouchEvent) => {
  const touch = readTouch(event)
  if (!touch) {
    return
  }
  const point = readTouchPoint(touch)
  const deltaX = point.x - touchStart.value.x
  const deltaY = point.y - touchStart.value.y
  if (!dragging.value && Math.hypot(deltaX, deltaY) < TAP_DISTANCE_PX) {
    return
  }

  event.preventDefault?.()
  event.stopPropagation?.()
  dragging.value = true
  touchStart.value.moved = true
  dragPoint.value = clampLobsterFloatingPoint({
    leftPx: touchStart.value.leftPx + deltaX,
    topPx: touchStart.value.topPx + deltaY
  }, viewport.value, entryWidthPx.value)
}

const handleTouchEnd = () => {
  if (!dragging.value || !dragPoint.value) {
    dragging.value = false
    dragPoint.value = null
    return
  }

  dockState.value = dockLobsterFloatingPoint(dragPoint.value, props.placement, viewport.value)
  persistLobsterFloatingDockState(dockState.value)
  dragging.value = false
  dragPoint.value = null
}

const toggleCollapsed = () => {
  dockState.value = {
    ...dockState.value,
    collapsed: !dockState.value.collapsed
  }
  persistLobsterFloatingDockState(dockState.value)
}

const createPlacementStyle = () => {
  const point = dragPoint.value || createFloatingPoint()
  return {
    left: `${Math.round(point.leftPx)}px`,
    top: `${Math.round(point.topPx)}px`
  }
}

watch(() => props.placement, (placement) => {
  dockState.value = syncLobsterFloatingDockPlacement(dockState.value, placement)
}, { deep: true })
</script>

<template>
  <view
    class="lobster-entry"
    :class="[
      `lobster-entry--${props.status}`,
      `lobster-entry--${dockState.side}`,
      {
        'lobster-entry--expanded': shouldShowLabel,
        'lobster-entry--dragging': dragging,
        'lobster-entry--collapsed': isCollapsed
      }
    ]"
    :style="createPlacementStyle()"
    @touchstart="handleTouchStart"
    @touchmove="handleTouchMove"
    @touchend="handleTouchEnd"
    @touchcancel="handleTouchEnd"
    @tap="handleTap"
  >
    <view class="lobster-entry__halo" />
    <view class="lobster-entry__sweep" />
    <view class="lobster-entry__voice-ring lobster-entry__voice-ring--a" />
    <view class="lobster-entry__voice-ring lobster-entry__voice-ring--b" />
    <view class="lobster-entry__orb">
      <view class="lobster-entry__core" />
      <view class="lobster-entry__shine" />
      <view class="lobster-entry__dot lobster-entry__dot--a" />
      <view class="lobster-entry__dot lobster-entry__dot--b" />
      <view class="lobster-entry__spark lobster-entry__spark--a" />
      <view class="lobster-entry__spark lobster-entry__spark--b" />
    </view>
    <view v-if="props.status !== 'idle'" class="lobster-entry__control">
      <view class="lobster-entry__control-bar lobster-entry__control-bar--a" />
      <view class="lobster-entry__control-bar lobster-entry__control-bar--b" />
      <view class="lobster-entry__control-bar lobster-entry__control-bar--c" />
    </view>
    <text v-if="shouldShowLabel" class="lobster-entry__label">
      {{ props.label }}
    </text>
    <view class="lobster-entry__dock-toggle" @tap.stop="toggleCollapsed">
      <text class="lobster-entry__dock-icon">{{ isCollapsed ? '>' : '<' }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss" src="./LobsterFloatingEntry.scss"></style>
<style scoped lang="scss" src="./LobsterFloatingEntryDock.scss"></style>
