<template>
  <div class="shot-player">
    <video v-if="src" ref="player" :key="src" :src="src" controls playsinline preload="metadata"
      aria-label="投篮原始视频" @loadedmetadata="onReady" @error="failed = true" />
    <p v-else>这条记录没有关联原视频。</p>
    <p v-if="failed" role="alert">视频无法播放，请检查文件是否仍可访问，或使用浏览器支持的 MP4 视频。</p>
  </div>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import { shotTime } from './shotReview'

const props = defineProps({ src: { type: String, default: '' } })
const player = ref(null)
const failed = ref(false)
let pending = null

watch(() => props.src, () => { pending = null; failed.value = false })

function onReady() {
  if (pending == null || !player.value || player.value.readyState === 0) return
  const target = Math.max(0, pending - 2)
  const duration = player.value.duration
  player.value.currentTime = Number.isFinite(duration) ? Math.min(target, duration) : target
  pending = null
  player.value.play().catch(() => {})
}

async function playShot(value) {
  pending = shotTime(value)
  await nextTick()
  onReady()
}

defineExpose({ playShot })
</script>

<style scoped>
.shot-player video { display: block; width: 100%; aspect-ratio: 16 / 9; background: #102333; border-radius: 16px; }
.shot-player p { margin: 8px 0; color: #516674; line-height: 1.5; }
</style>
