<template>
  <canvas ref="canvasRef" class="not-found-circles" aria-hidden="true"></canvas>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

type Circle = {
  x: number
  y: number
  size: number
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
const circles: Circle[] = []
let frameId = 0
let timer = 0

function getContext() {
  const canvas = canvasRef.value
  if (!canvas) return null
  return canvas.getContext('2d')
}

function resizeCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return

  const ratio = window.devicePixelRatio || 1
  canvas.width = Math.floor(window.innerWidth * ratio)
  canvas.height = Math.floor(window.innerHeight * ratio)
  canvas.style.width = `${window.innerWidth}px`
  canvas.style.height = `${window.innerHeight}px`

  const context = getContext()
  if (!context) return
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
}

function initCircles() {
  circles.length = 0

  const canvas = canvasRef.value
  if (!canvas) return

  for (let index = 0; index < 300; index += 1) {
    const x = Math.random() * (window.innerWidth * 1.8) + window.innerWidth * 1.2
    const y = Math.random() * (window.innerHeight * 1.2) - window.innerHeight * 0.2
    circles.push({
      x,
      y,
      size: window.innerWidth / 1000
    })
  }
}

function draw() {
  const context = getContext()
  if (!context) return

  timer += 1
  context.clearRect(0, 0, window.innerWidth, window.innerHeight)
  context.fillStyle = '#fff'

  const distanceX = window.innerWidth / 80
  const growthRate = window.innerWidth / 1000

  circles.forEach((circle) => {
    if (timer < 65) {
      circle.x -= distanceX
      circle.size += growthRate
    } else if (timer < 500) {
      circle.x -= distanceX * 0.02
      circle.size += growthRate * 0.2
    }

    context.beginPath()
    context.arc(circle.x, circle.y, circle.size, 0, Math.PI * 2)
    context.fill()
  })

  if (timer >= 500) {
    frameId = 0
    return
  }

  frameId = window.requestAnimationFrame(draw)
}

function startAnimation() {
  if (frameId) {
    window.cancelAnimationFrame(frameId)
  }
  timer = 0
  resizeCanvas()
  initCircles()
  draw()
}

onMounted(() => {
  startAnimation()
  window.addEventListener('resize', startAnimation)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', startAnimation)
  if (frameId) {
    window.cancelAnimationFrame(frameId)
  }
})
</script>

<style scoped lang="scss">
.not-found-circles {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
