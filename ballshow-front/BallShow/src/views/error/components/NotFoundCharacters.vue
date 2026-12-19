<template>
  <div ref="containerRef" class="not-found-characters" aria-hidden="true">
    <img
      v-for="figure in figures"
      :key="figure.id"
      :ref="(el) => registerImageRef(el, figure.id)"
      class="not-found-characters__item"
      :class="{ 'is-static': figure.staticFigure }"
      :src="figure.src"
      :alt="figure.alt"
      :style="getFigureStyle(figure)"
    />
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

type StickFigure = {
  id: string
  top?: string
  bottom?: string
  src: string
  alt: string
  transform?: string
  speedX: number
  speedRotation?: number
  staticFigure?: boolean
}

const figures: StickFigure[] = [
  { id: 'top-0', top: '0%', src: 'https://raw.githubusercontent.com/RicardoYare/imagenes/9ef29f5bbe075b1d1230a996d87bca313b9b6a63/sticks/stick0.svg', alt: '', transform: 'rotateZ(-90deg)', speedX: 1500 },
  { id: 'top-1', top: '10%', src: 'https://raw.githubusercontent.com/RicardoYare/imagenes/9ef29f5bbe075b1d1230a996d87bca313b9b6a63/sticks/stick1.svg', alt: '', speedX: 3000, speedRotation: 2000 },
  { id: 'top-2', top: '20%', src: 'https://raw.githubusercontent.com/RicardoYare/imagenes/9ef29f5bbe075b1d1230a996d87bca313b9b6a63/sticks/stick2.svg', alt: '', speedX: 5000, speedRotation: 1000 },
  { id: 'top-3', top: '25%', src: 'https://raw.githubusercontent.com/RicardoYare/imagenes/9ef29f5bbe075b1d1230a996d87bca313b9b6a63/sticks/stick0.svg', alt: '', speedX: 2500, speedRotation: 1500 },
  { id: 'top-4', top: '35%', src: 'https://raw.githubusercontent.com/RicardoYare/imagenes/9ef29f5bbe075b1d1230a996d87bca313b9b6a63/sticks/stick0.svg', alt: '', speedX: 2000, speedRotation: 300 },
  { id: 'bottom-0', bottom: '5%', src: 'https://raw.githubusercontent.com/RicardoYare/imagenes/9ef29f5bbe075b1d1230a996d87bca313b9b6a63/sticks/stick3.svg', alt: '', speedX: 0, staticFigure: true }
]

const containerRef = ref<HTMLDivElement | null>(null)
const imageMap = new Map<string, HTMLImageElement>()
const animations: Animation[] = []
let resizeRaf = 0

function registerImageRef(el: Element | null, id: string) {
  if (el instanceof HTMLImageElement) {
    imageMap.set(id, el)
  }
}

function getFigureStyle(figure: StickFigure) {
  return {
    top: figure.top,
    bottom: figure.bottom,
    transform: figure.transform ?? ''
  }
}

function clearAnimations() {
  while (animations.length) {
    animations.pop()?.cancel()
  }
}

function playAnimations() {
  clearAnimations()

  figures.forEach((figure, index) => {
    const image = imageMap.get(figure.id)
    if (!image) return

    image.style.left = figure.staticFigure ? '0%' : '100%'
    image.style.transform = figure.transform ?? ''

    if (figure.staticFigure || index === figures.length - 1) {
      return
    }

    animations.push(
      image.animate([{ left: '100%' }, { left: '-20%' }], {
        duration: figure.speedX,
        easing: 'linear',
        fill: 'forwards'
      })
    )

    if (!figure.speedRotation || index === 0) {
      return
    }

    animations.push(
      image.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-360deg)' }], {
        duration: figure.speedRotation,
        iterations: Infinity,
        easing: 'linear'
      })
    )
  })
}

function handleResize() {
  if (resizeRaf) {
    window.cancelAnimationFrame(resizeRaf)
  }

  resizeRaf = window.requestAnimationFrame(() => {
    playAnimations()
  })
}

onMounted(async () => {
  await nextTick()
  playAnimations()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  clearAnimations()
  if (resizeRaf) {
    window.cancelAnimationFrame(resizeRaf)
  }
  window.removeEventListener('resize', handleResize)
  imageMap.clear()
})
</script>

<style scoped lang="scss">
.not-found-characters {
  position: absolute;
  width: 99%;
  height: 95%;
  inset: 0;
  margin: auto;
  pointer-events: none;

  &__item {
    position: absolute;
    width: clamp(88px, 18vw, 220px);
    height: clamp(88px, 18vw, 220px);
    object-fit: contain;
    user-select: none;
    -webkit-user-drag: none;
    filter: brightness(0);
  }

  &__item.is-static {
    left: 50%;
    width: clamp(120px, 22vw, 280px);
    height: clamp(120px, 22vw, 280px);
    transform: translateX(-50%);
  }
}
</style>
