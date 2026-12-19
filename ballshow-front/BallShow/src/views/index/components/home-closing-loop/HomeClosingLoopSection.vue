<template>
  <section class="section home-closing-loop">
    <div class="home-closing-loop__head">
      <p class="home-closing-loop__eyebrow">FINAL LOOP</p>
      <h3 class="section-title home-closing-loop__title">{{ title }}</h3>
      <p class="home-closing-loop__subtitle">{{ subtitle }}</p>
    </div>

    <div
      ref="processRef"
      class="home-closing-loop__process"
      @mousemove="handlePointerMove"
    >
      <ol class="home-closing-loop__items">
        <li
          v-for="(item, index) in items"
          :key="item.title"
          class="home-closing-loop__item"
          :class="{ 'is-active': index === activeIndex }"
          tabindex="0"
          @mouseenter="setActive(index)"
          @focus="setActive(index)"
          @click="setActive(index)"
        >
          <span class="home-closing-loop__item-title">{{ item.title }}</span>
          <em class="home-closing-loop__item-caption">{{ item.caption }}</em>
        </li>
      </ol>
      <canvas ref="canvasRef" class="home-closing-loop__canvas"></canvas>
    </div>
  </section>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

type LoopItem = { title: string; caption: string }
type LoopSection = { start: number; end: number; width: number; mid: number }
type Palette = {
  stroke: string
  soft: string
  glow: string
  dot: string
}

const title = '\u8ba9\u5224\u65ad\u95ed\u73af\u843d\u5730'
const subtitle =
  '\u4ece\u7247\u6bb5\u6355\u6349\u3001\u76ee\u6807\u9501\u5b9a\u5230 AI \u89e3\u8bfb\u4e0e\u5185\u5bb9\u843d\u5730\uff0c\u9996\u9875\u5728\u8fd9\u91cc\u6536\u6210\u4e00\u6761\u5b8c\u6574\u7684\u5224\u65ad\u8f68\u8ff9\u3002'
const items: LoopItem[] = [
  {
    title: '\u7247\u6bb5\u5165\u94fe',
    caption: '\u6bd4\u8d5b\u8bc1\u636e\u8fdb\u5165\u5224\u65ad\u94fe'
  },
  {
    title: '\u76ee\u6807\u9501\u5b9a',
    caption: '\u7403\u5458\u52a8\u4f5c\u4e0e\u8bed\u5883\u5bf9\u9f50'
  },
  {
    title: 'AI \u89e3\u8bfb',
    caption: '\u89c2\u5bdf\u88ab\u7ed3\u6784\u5316\u8868\u8fbe'
  },
  {
    title: '\u5185\u5bb9\u843d\u5730',
    caption: '\u5c01\u9762\u3001\u62a5\u544a\u4e0e\u5546\u57ce\u8054\u52a8'
  }
]

const activeIndex = ref(0)
const processRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

let sections: LoopSection[] = []
let progressValues = items.map((_, index) => (index === 0 ? 1 : 0))
let targetValues = [...progressValues]
let frameId = 0
let resizeObserver: ResizeObserver | null = null
let themeObserver: MutationObserver | null = null

const baseHeight = 58
const maxLift = 32

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const easeOut = (value: number) => 1 - Math.pow(1 - value, 2)

function setActive(index: number) {
  const nextIndex = clamp(index, 0, items.length - 1)
  if (nextIndex === activeIndex.value) return
  activeIndex.value = nextIndex
}

function handlePointerMove(event: MouseEvent) {
  const root = processRef.value
  if (!root) return
  const rect = root.getBoundingClientRect()
  if (!rect.width) return
  const cellWidth = rect.width / items.length
  const index = Math.floor((event.clientX - rect.left) / cellWidth)
  setActive(index)
}

function readPalette(): Palette {
  const root = processRef.value
  const fallback = {
    stroke: '#2e63d2',
    soft: 'rgba(46, 99, 210, 0.26)',
    glow: 'rgba(67, 128, 255, 0.2)',
    dot: '#10233f'
  }
  if (!root) return fallback
  const styles = getComputedStyle(root)
  return {
    stroke: styles.getPropertyValue('--closing-stroke').trim() || fallback.stroke,
    soft: styles.getPropertyValue('--closing-stroke-soft').trim() || fallback.soft,
    glow: styles.getPropertyValue('--closing-glow').trim() || fallback.glow,
    dot: styles.getPropertyValue('--closing-dot').trim() || fallback.dot
  }
}

function syncCanvas() {
  const root = processRef.value
  const canvas = canvasRef.value
  if (!root || !canvas) return

  const width = Math.max(root.clientWidth, 320)
  const height = window.innerWidth <= 768 ? 76 : 88
  const dpr = window.devicePixelRatio || 1
  const segmentWidth = width / items.length

  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`

  const ctx = canvas.getContext('2d')
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  sections = items.map((_, index) => ({
    start: index * segmentWidth,
    end: (index + 1) * segmentWidth,
    width: segmentWidth,
    mid: index * segmentWidth + segmentWidth / 2
  }))

  draw()
}

function drawCurve(ctx: CanvasRenderingContext2D, section: LoopSection, lift: number, color: string, width: number, glow: string) {
  const widthMod = section.width * 0.32
  if (lift > 1.2) {
    ctx.beginPath()
    ctx.moveTo(section.start, baseHeight)
    ctx.bezierCurveTo(section.start + widthMod, baseHeight, section.start + widthMod, baseHeight - lift, section.mid, baseHeight - lift)
    ctx.bezierCurveTo(section.end - widthMod, baseHeight - lift, section.end - widthMod, baseHeight, section.end, baseHeight)
    ctx.lineWidth = width + 7
    ctx.strokeStyle = glow
    ctx.shadowColor = glow
    ctx.shadowBlur = 18
    ctx.stroke()
    ctx.shadowBlur = 0
  }

  ctx.beginPath()
  ctx.moveTo(section.start, baseHeight)
  ctx.bezierCurveTo(section.start + widthMod, baseHeight, section.start + widthMod, baseHeight - lift, section.mid, baseHeight - lift)
  ctx.bezierCurveTo(section.end - widthMod, baseHeight - lift, section.end - widthMod, baseHeight, section.end, baseHeight)
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.stroke()
}

function draw() {
  const canvas = canvasRef.value
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return

  const palette = readPalette()
  const width = parseFloat(canvas.style.width || '0')
  const height = parseFloat(canvas.style.height || '0')

  ctx.clearRect(0, 0, width, height)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  sections.forEach((section, index) => {
    const eased = easeOut(progressValues[index])
    const isActive = index === activeIndex.value
    const lift = maxLift * eased
    const lineColor = isActive ? palette.stroke : palette.soft
    const lineWidth = isActive ? 4 : 3
    const dotY = baseHeight - lift
    const dotRadius = 5.6 + eased * 2.8

    drawCurve(ctx, section, lift, lineColor, lineWidth, palette.glow)

    if (eased > 0.04) {
      ctx.beginPath()
      ctx.globalAlpha = 0.15 + eased * 0.12
      ctx.fillStyle = palette.glow
      ctx.arc(section.mid, dotY, dotRadius + 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    ctx.beginPath()
    ctx.fillStyle = isActive ? palette.dot : palette.soft
    ctx.arc(section.mid, dotY, dotRadius, 0, Math.PI * 2)
    ctx.fill()
  })
}

function animateToTargets() {
  window.cancelAnimationFrame(frameId)

  const step = () => {
    let moving = false

    progressValues = progressValues.map((value, index) => {
      const delta = targetValues[index] - value
      if (Math.abs(delta) <= 0.005) return targetValues[index]
      moving = true
      return value + delta * 0.16
    })

    draw()
    if (moving) {
      frameId = window.requestAnimationFrame(step)
    }
  }

  frameId = window.requestAnimationFrame(step)
}

watch(activeIndex, (index) => {
  targetValues = items.map((_, itemIndex) => (itemIndex === index ? 1 : 0))
  animateToTargets()
})

onMounted(async () => {
  await nextTick()
  syncCanvas()

  resizeObserver = new ResizeObserver(syncCanvas)
  if (processRef.value) resizeObserver.observe(processRef.value)

  themeObserver = new MutationObserver(() => {
    syncCanvas()
  })
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] })

  window.addEventListener('resize', syncCanvas)
})

onBeforeUnmount(() => {
  window.cancelAnimationFrame(frameId)
  resizeObserver?.disconnect()
  themeObserver?.disconnect()
  window.removeEventListener('resize', syncCanvas)
})
</script>

<style lang="scss" src="./homeClosingLoopSection.scss"></style>
