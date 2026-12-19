<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { createGlassMap, supportsGlassRefraction } from './glassMap'
import './GlassSurface.css'

// 导航使用圆角曲面，不采样整页快照，保证滚动内容和交互保持实时。
const props = withDefaults(defineProps<{
  width?: number | string
  height?: number | string
  borderRadius?: number
  borderWidth?: number
  brightness?: number
  opacity?: number
  blur?: number
  displace?: number
  backgroundOpacity?: number
  saturation?: number
  distortionScale?: number
  redOffset?: number
  greenOffset?: number
  blueOffset?: number
  xChannel?: 'R' | 'G' | 'B'
  yChannel?: 'R' | 'G' | 'B'
  mixBlendMode?: 'difference' | 'screen' | 'multiply' | 'normal'
  refraction?: boolean
}>(), {
  width: 200, height: 80, borderRadius: 20, borderWidth: 0.07,
  brightness: 50, opacity: 0.93, blur: 11, displace: 0,
  backgroundOpacity: 0, saturation: 1, distortionScale: -180,
  redOffset: 0, greenOffset: 10, blueOffset: 20,
  xChannel: 'R', yChannel: 'G', mixBlendMode: 'difference', refraction: true
})

const element = ref<HTMLElement | null>(null)
const filterId = `glass-${useId().replace(/:/g, '-')}`
const map = ref('')
const supported = ref(false)
const refractive = computed(() => supported.value && props.refraction)
const channels = computed(() => [
  { name: 'red', offset: props.redOffset, matrix: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0' },
  { name: 'green', offset: props.greenOffset, matrix: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0' },
  { name: 'blue', offset: props.blueOffset, matrix: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0' }
])
const surfaceStyle = computed(() => ({
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
  borderRadius: `${props.borderRadius}px`,
  '--glass-frost': props.backgroundOpacity,
  '--glass-saturation': props.saturation,
  '--glass-filter': `url(#${filterId})`
}))

let observer: ResizeObserver | undefined
let frame = 0
function updateMap() {
  if (!element.value || !supported.value) return
  const { offsetWidth: width, offsetHeight: height } = element.value
  if (!width || !height) return
  map.value = createGlassMap({
    width, height, radius: props.borderRadius, borderWidth: props.borderWidth,
    brightness: props.brightness, opacity: props.opacity, blur: props.blur,
    mixBlendMode: props.mixBlendMode
  })
}
function scheduleMap() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(updateMap)
}
watch(() => [props.borderRadius, props.borderWidth, props.brightness, props.opacity, props.blur, props.mixBlendMode], scheduleMap)
onMounted(() => {
  supported.value = supportsGlassRefraction()
  observer = new ResizeObserver(scheduleMap)
  if (element.value) observer.observe(element.value)
  updateMap()
})
onUnmounted(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div ref="element" class="glass-surface" :class="refractive ? 'glass-surface--svg' : 'glass-surface--frosted'" :style="surfaceStyle">
    <svg class="glass-surface__filter" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter :id="filterId" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%">
          <feImage :href="map" width="100%" height="100%" preserveAspectRatio="none" result="map" />
          <template v-for="channel in channels" :key="channel.name">
            <feDisplacementMap in="SourceGraphic" in2="map" :scale="distortionScale + channel.offset" :xChannelSelector="xChannel" :yChannelSelector="yChannel" :result="`disp-${channel.name}`" />
            <feColorMatrix :in="`disp-${channel.name}`" type="matrix" :values="channel.matrix" :result="channel.name" />
          </template>
          <feBlend in="red" in2="green" mode="screen" result="rg" />
          <feBlend in="rg" in2="blue" mode="screen" result="output" />
          <feGaussianBlur in="output" :stdDeviation="displace" />
        </filter>
      </defs>
    </svg>
    <span class="glass-surface__rim" aria-hidden="true" />
    <div class="glass-surface__content"><slot /></div>
  </div>
</template>
