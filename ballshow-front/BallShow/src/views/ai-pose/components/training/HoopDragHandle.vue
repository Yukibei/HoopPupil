<template>
  <div v-if="visible" ref="overlayRef" class="hoop-drag-overlay">
    <div
      class="hoop-drag-zone"
      :style="zoneStyle"
      @pointerdown.prevent="onDragStart"
    >
      <div class="hoop-drag-handle" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  hoopBox: { type: Object, default: null },
  mirror: { type: Boolean, default: true },
})

const emit = defineEmits(['update-hoop'])

const overlayRef = ref(null)

const zoneStyle = computed(() => {
  const b = props.hoopBox
  if (!b) return { display: 'none' }
  const x = b.x || 0
  const y = b.y || 0
  const w = b.w || 0.12
  const h = b.h || 0.08
  // 镜像模式下水平翻转（与 canvas projectRect 一致）
  const left = props.mirror ? (1 - x - w) : x
  return {
    left: `${left * 100}%`,
    top: `${y * 100}%`,
    width: `${w * 100}%`,
    height: `${h * 100}%`,
  }
})

let dragOffset = { dx: 0, dy: 0 }
let currentBox = null

function onDragStart(e) {
  const rect = overlayRef.value?.getBoundingClientRect()
  if (!rect) return
  const b = props.hoopBox
  if (!b) return
  currentBox = { x: b.x || 0, y: b.y || 0, w: b.w || 0.12, h: b.h || 0.08 }
  // 鼠标在 overlay 中的归一化坐标
  const px = (e.clientX - rect.left) / rect.width
  const py = (e.clientY - rect.top) / rect.height
  // 镜像模式：鼠标位置需要翻转回逻辑坐标
  const logicalX = props.mirror ? (1 - px) : px
  dragOffset = { dx: logicalX - currentBox.x, dy: py - currentBox.y }
  document.addEventListener('pointermove', onDragMove)
  document.addEventListener('pointerup', onDragEnd)
}

function onDragMove(e) {
  const rect = overlayRef.value?.getBoundingClientRect()
  if (!rect || !currentBox) return
  const px = (e.clientX - rect.left) / rect.width
  const py = (e.clientY - rect.top) / rect.height
  const logicalX = props.mirror ? (1 - px) : px
  currentBox.x = Math.max(0, Math.min(1 - currentBox.w, logicalX - dragOffset.dx))
  currentBox.y = Math.max(0, Math.min(1 - currentBox.h, py - dragOffset.dy))
  emit('update-hoop', { ...currentBox, source: 'manual' })
}

function onDragEnd() {
  document.removeEventListener('pointermove', onDragMove)
  document.removeEventListener('pointerup', onDragEnd)
  if (currentBox) {
    emit('update-hoop', { ...currentBox, source: 'manual' })
  }
  currentBox = null
}
</script>

<style scoped>
.hoop-drag-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 10;
}

.hoop-drag-zone {
  position: absolute;
  pointer-events: auto;
  cursor: grab;
  border: 2px dashed rgba(59, 130, 246, 0.45);
  border-radius: 6px;
  transition: border-color 0.15s ease;
}

.hoop-drag-zone:hover {
  border-color: rgba(59, 130, 246, 0.8);
}

.hoop-drag-zone:active {
  cursor: grabbing;
  border-color: rgba(59, 130, 246, 1);
}

.hoop-drag-handle {
  position: absolute;
  right: -6px;
  bottom: -6px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: rgba(59, 130, 246, 0.6);
  border: 2px solid #fff;
  pointer-events: none;
  transition: transform 0.15s ease;
}

.hoop-drag-zone:hover .hoop-drag-handle {
  transform: scale(1.3);
  background: rgba(59, 130, 246, 0.9);
}
</style>
