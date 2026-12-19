<template>
  <div :class="['court-hero-card', { 'is-plain': plain }]">
    <div class="court-hero-head">
      <div>
        <p class="court-hero-kicker">{{ plain ? 'VENUE PREVIEW' : 'ROOF COURT' }}</p>
        <h3 class="court-hero-title">{{ plain ? '球场立体示意' : '场地立体预览' }}</h3>
      </div>
      <button type="button" class="court-hero-reset" @click="resetView">
        {{ plain ? '重置' : '复位视角' }}
      </button>
    </div>

    <div ref="stageRef" class="court-hero-stage" :style="{ height: `${canvasHeight}px` }">
      <canvas
        ref="canvasRef"
        class="court-hero-canvas"
        @pointerdown="handlePointerDown"
        @pointermove="handlePointerMove"
        @pointerup="handlePointerUp"
        @pointerleave="handlePointerUp"
        @pointercancel="handlePointerUp"
      />
      <div class="court-hero-badge">{{ plain ? '拖动查看' : '拖动旋转' }}</div>
    </div>

    <div v-if="!plain" class="court-hero-meta">
      <span class="court-hero-dot" />
      <span>把顶部筛选和球场状态区拆开后，这里直接作为预约前的空间预览入口。</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { renderBasketballCourt3D, type RotationState } from './court3dRenderer'

const props = withDefaults(defineProps<{ plain?: boolean }>(), {
  plain: false
})

const plain = props.plain
const canvasRef = ref<HTMLCanvasElement | null>(null)
const stageRef = ref<HTMLDivElement | null>(null)
const canvasHeight = ref(plain ? 272 : 308)
const rotation = ref<RotationState>({ x: 0.42, y: 0.74 })

let dragging = false
let resizeFrame = 0
let lastPointer = { x: 0, y: 0 }
let resizeObserver: ResizeObserver | null = null

function drawCourt() {
  const canvas = canvasRef.value
  const stage = stageRef.value
  if (!canvas || !stage) return

  const dpr = window.devicePixelRatio || 1
  const width = stage.clientWidth
  const height = canvasHeight.value
  if (width <= 0 || height <= 0) return

  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  renderBasketballCourt3D(canvas, { width, height, dpr, rotation: rotation.value })
}

function resizeCanvas() {
  const stage = stageRef.value
  if (!stage) return

  const width = stage.clientWidth
  const maxHeight = plain ? 286 : 330
  const minHeight = plain ? 244 : 248
  canvasHeight.value = Math.max(minHeight, Math.min(width * 0.66, maxHeight))
  drawCourt()
}

function scheduleResize() {
  cancelAnimationFrame(resizeFrame)
  resizeFrame = requestAnimationFrame(resizeCanvas)
}

function resetView() {
  rotation.value = { x: 0.42, y: 0.74 }
  drawCourt()
}

function handlePointerDown(event: PointerEvent) {
  dragging = true
  lastPointer = { x: event.clientX, y: event.clientY }
  canvasRef.value?.setPointerCapture(event.pointerId)
}

function handlePointerMove(event: PointerEvent) {
  if (!dragging) return

  const deltaX = event.clientX - lastPointer.x
  const deltaY = event.clientY - lastPointer.y
  rotation.value = {
    x: Math.min(1.18, Math.max(0.08, rotation.value.x + deltaY * 0.008)),
    y: rotation.value.y + deltaX * 0.01
  }
  lastPointer = { x: event.clientX, y: event.clientY }
  drawCourt()
}

function handlePointerUp() {
  dragging = false
}

onMounted(() => {
  scheduleResize()
  if (stageRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      scheduleResize()
    })
    resizeObserver.observe(stageRef.value)
  }
  window.addEventListener('resize', scheduleResize)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(resizeFrame)
  resizeObserver?.disconnect()
  window.removeEventListener('resize', scheduleResize)
})
</script>

<style scoped src="./BasketballCourtHero3D.css"></style>
