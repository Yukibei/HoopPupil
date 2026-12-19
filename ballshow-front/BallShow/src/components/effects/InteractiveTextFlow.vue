<template>
  <section class="interactive-text-flow" :class="{ 'is-dark': isDarkTheme }">
    <div
      ref="surfaceRef"
      class="interactive-text-flow__sheet"
      :style="{ minHeight: `${surfaceHeight}px` }"
      :data-active="pointer.active ? 'true' : 'false'"
      @pointercancel="handlePointerUp"
      @pointerdown="handlePointerDown"
      @pointerleave="handlePointerLeave"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <div v-if="showPrompt" class="interactive-text-flow__prompt">按住拖拽正文，让排版绕开轨迹</div>

      <div v-if="showColumns" class="interactive-text-flow__columns">
        <span
          v-for="columnStyle in columnStyles"
          :key="columnStyle.key"
          class="interactive-text-flow__column"
          :style="columnStyle.style"
        />
      </div>

      <div
        class="interactive-text-flow__copy"
        :style="{
          fontSize: `${fontSize}px`,
          lineHeight: `${lineHeight}px`,
        }"
      >
        <span
          v-for="fragment in layout.fragments"
          :key="`${fragment.columnIndex}-${fragment.x}-${fragment.y}-${fragment.text}`"
          class="interactive-text-flow__fragment"
          :style="fragmentStyle(fragment)"
        >
          {{ fragment.text }}
        </span>
      </div>

      <LithographShapeLayer
        :bead-circles="shape.beadCircles"
        :facet-paths="shape.facetPaths"
        :fold-path-data="shape.foldPathData"
        :guide-active="pointer.active"
        :guide-path-data="shape.pathData"
        :halo-path-data="shape.haloPathData"
        :height="surfaceSize.height"
        :inner-path-data="shape.innerPathData"
        :spark-paths="shape.sparkPaths"
        :wake-path-data="shape.wakePathData"
        :window-path-data="shape.windowPathData"
        :width="surfaceSize.width"
      />

      <span
        v-if="pointer.visible"
        class="interactive-text-flow__cursor"
        :class="{ 'is-active': pointer.active }"
        :style="[
          cursorMaskStyle,
          {
            '--cursor-rotation': `${pointer.angle}deg`,
            left: `${pointer.x}px`,
            top: `${pointer.y}px`,
            opacity: pointer.active ? 1 : 0.76,
          },
        ]"
      >
        <span class="interactive-text-flow__cursor-trail" />
        <span class="interactive-text-flow__cursor-icon" />
      </span>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import useSettingsStore from '@/store/modules/settings'
import cursorCarUrl from '@/views/ai-center/lithograph-flow/assets/lithographCursorCar.svg'
import LithographShapeLayer from '@/views/ai-center/lithograph-flow/components/LithographShapeLayer.vue'
import { useLithographFlow } from '@/views/ai-center/lithograph-flow/useLithographFlow'
import { estimateTextFlowHeight, resolveTextFlowHeight } from './interactiveTextFlowSupport'

const props = defineProps({
  maxColumns: {
    type: Number,
    default: 1,
  },
  paragraphs: {
    type: Array,
    default: () => [],
  },
})

const settingsStore = useSettingsStore()
const surfaceRef = ref(null)
const paragraphsRef = computed(() => props.paragraphs)
const {
  fontSize,
  handlePointerDown,
  handlePointerLeave,
  handlePointerMove,
  handlePointerUp,
  layout,
  lineHeight,
  nodeCount,
  pointer,
  shape,
  surfaceSize,
  voidRatio,
} = useLithographFlow(surfaceRef, paragraphsRef, {
  maxColumns: props.maxColumns,
  presetOnInit: false,
})

const cursorMaskStyle = {
  '--cursor-car-url': `url("${cursorCarUrl}")`,
}
const isDarkTheme = computed(() => settingsStore.isDark || settingsStore.sideTheme === 'theme-dark')
const sampledCircles = computed(() => shape.value.circles.filter((_, index) => index % 3 === 0))
const showPrompt = computed(() => !pointer.value.active && !nodeCount.value)
const baseSurfaceHeight = computed(() =>
  estimateTextFlowHeight(props.paragraphs, surfaceSize.value.width || 700)
)
const contentBottom = computed(() =>
  layout.value.fragments.reduce(
    (max, fragment) => Math.max(max, fragment.y + lineHeight.value),
    0
  )
)
const surfaceHeight = computed(() =>
  resolveTextFlowHeight({
    baseHeight: baseSurfaceHeight.value,
    contentBottom: contentBottom.value,
    currentHeight: surfaceSize.value.height,
    hasObstruction: nodeCount.value > 0,
    lineHeight: lineHeight.value,
    voidRatio: voidRatio.value,
    width: surfaceSize.value.width || 700,
  })
)
const showColumns = computed(() => columnStyles.value.length > 1)
const columnStyles = computed(() =>
  layout.value.columns.map((column) => ({
    key: `${column.index}-${column.x}`,
    style: {
      left: `${column.x}px`,
      top: `${column.top}px`,
      width: `${column.width}px`,
      height: `${column.height}px`,
    },
  }))
)

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function fragmentStyle(fragment) {
  const wave = computeFragmentWave(fragment)

  return {
    '--wave-blur': `${wave.blur}px`,
    '--wave-opacity': String(wave.opacity),
    '--wave-tilt': `${wave.tilt}deg`,
    '--wave-x': `${wave.x}px`,
    '--wave-y': `${wave.y}px`,
    left: `${fragment.x}px`,
    top: `${fragment.y}px`,
    width: `${fragment.width}px`,
  }
}

function computeFragmentWave(fragment) {
  const centerX = fragment.x + fragment.width / 2
  const centerY = fragment.y + lineHeight.value * 0.5
  const pointerDistance = Math.hypot(centerX - pointer.value.x, centerY - pointer.value.y)
  const pointerStrength = pointer.value.active ? clamp(1 - pointerDistance / 188, 0, 1) : 0
  let corridorStrength = 0

  for (const circle of sampledCircles.value) {
    const edgeDistance = Math.hypot(centerX - circle.x, centerY - circle.y) - circle.radius
    corridorStrength = Math.max(corridorStrength, 1 - clamp(edgeDistance / 88, 0, 1))
  }

  const energy = pointerStrength * 1.14 + corridorStrength * (pointer.value.active ? 0.46 : 0.2)
  const phase = centerY * 0.12 + centerX * 0.024 - pointer.value.x * 0.034

  return {
    blur: pointerStrength * 0.45,
    opacity: clamp(0.78 + energy * 0.18, 0.78, 1),
    tilt: Math.sin(phase * 0.56) * energy * 2.8,
    x: Math.sin(phase * 0.92) * energy * 8,
    y: Math.cos(phase * 1.08) * energy * 12,
  }
}
</script>

<style scoped lang="scss" src="./InteractiveTextFlow.scss"></style>
