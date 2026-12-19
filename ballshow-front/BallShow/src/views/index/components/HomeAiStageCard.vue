<template>
  <div class="ai-stage-wrap" :class="{ 'is-dark': settingsStore.isDark }" data-agent-key="home-demo-card">
    <div
      class="ai-stage-trigger"
      data-agent-key="home-demo-trigger"
      data-agent-role="trigger-hit"
      role="button"
      tabindex="0"
      @click="handleStageActivate"
      @keydown.enter.prevent="handleStageActivate"
      @keydown.space.prevent="handleStageActivate"
    >
      <div class="ai-stage-screen" :class="{ 'is-video-mode': isVideoMode }">
        <div class="ai-stage-animation" :class="{ 'is-hidden': isVideoMode }" aria-hidden="true">
          <div class="ai-stage-grid"></div>
          <div class="ai-stage-glow ai-stage-glow--left"></div>
          <div class="ai-stage-glow ai-stage-glow--right"></div>

          <svg viewBox="0 0 614 390" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g class="ai-stage-frame">
              <g class="ai-stage-text-group">
                <text x="307" y="108" class="ai-stage-text">BALLSHOW</text>
                <text x="307" y="170" class="ai-stage-text">SPORTS AI</text>
                <text x="307" y="232" class="ai-stage-text">INTELLIGENCE</text>
              </g>

              <g class="ai-stage-box">
                <rect x="50" y="40" width="514" height="280" rx="8" class="ai-stage-box-main" />
                <rect x="44" y="34" width="12" height="12" class="ai-stage-handle" />
                <rect x="558" y="34" width="12" height="12" class="ai-stage-handle" />
                <rect x="44" y="314" width="12" height="12" class="ai-stage-handle" />
                <rect x="558" y="314" width="12" height="12" class="ai-stage-handle" />
              </g>

              <g class="ai-stage-cursor">
                <path d="M453.383 343L448 317L471 331L459.745 333.5L453.383 343Z" class="ai-stage-pointer" />
                <rect x="470" y="343" width="122" height="33" rx="6" class="ai-stage-tag-box" />
                <text x="531" y="364" class="ai-stage-tag-text" text-anchor="middle">PLAY DEMO</text>
              </g>
            </g>
          </svg>
        </div>

        <div
          class="ai-stage-video-layer"
          :class="{ 'is-active': isVideoMode }"
          @mouseenter="isVideoHovered = true"
          @mouseleave="isVideoHovered = false"
        >
          <video
            v-if="resolvedVideo"
            ref="videoRef"
            class="ai-stage-video"
            :src="resolvedVideo.videoUrl"
            :poster="resolvedVideo.coverUrl"
            preload="metadata"
            playsinline
            @play="handleVideoPlay"
            @pause="handleVideoPause"
            @ended="handleVideoEnded"
            @error="handleVideoError"
          >
            您的浏览器不支持视频播放。
          </video>

          <button
            v-if="resolvedVideo && showVideoControl"
            type="button"
            class="ai-stage-video-control"
            :aria-label="isPlaying ? '暂停演示视频' : '播放演示视频'"
            @click.stop="toggleVideoPlayback"
          >
            <svg
              v-if="!isPlaying"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 384 512"
              aria-hidden="true"
            >
              <path
                d="M73 39c-14.8-9.1-33.4-9.4-48.5-.9S0 62.6 0 80V432c0 17.4 9.4 33.4 24.5 41.9s33.7 8.1 48.5-.9L361 297c14.3-8.7 23-24.2 23-41s-8.7-32.2-23-41L73 39z"
              />
            </svg>
            <svg
              v-else
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 320 512"
              aria-hidden="true"
            >
              <path
                d="M48 64C21.5 64 0 85.5 0 112V400c0 26.5 21.5 48 48 48H80c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48H48zm192 0c-26.5 0-48 21.5-48 48V400c0 26.5 21.5 48 48 48h32c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48H240z"
              />
            </svg>
          </button>

          <div v-if="videoLoadError" class="home-demo-error">视频加载失败，请稍后重试。</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { listMyAiVideo } from '@/api/ai/video'
import type { HomeQuickLink } from './homeQuickShowcase.types'
import useSettingsStore from '@/store/modules/settings'

interface DemoVideo {
  title: string
  videoUrl: string
  coverUrl?: string
}

const props = defineProps<{
  fallbackEntry?: HomeQuickLink | null
  demoVideoUrl?: string
  demoPosterUrl?: string
}>()

const settingsStore = useSettingsStore()
const emit = defineEmits<{
  select: [link: HomeQuickLink]
}>()

const latestVideo = ref<DemoVideo | null>(null)
const isVideoMode = ref(false)
const isPlaying = ref(false)
const isVideoHovered = ref(false)
const videoLoadError = ref(false)
const videoRef = ref<HTMLVideoElement | null>(null)

const configuredVideo = computed<DemoVideo | null>(() => {
  if (!props.demoVideoUrl) {
    return null
  }
  return {
    title: '项目演示视频',
    videoUrl: props.demoVideoUrl,
    coverUrl: props.demoPosterUrl,
  }
})

const resolvedVideo = computed<DemoVideo | null>(() => configuredVideo.value || latestVideo.value)
const showVideoControl = computed(() => isVideoMode.value && (isVideoHovered.value || !isPlaying.value))

onMounted(() => {
  if (!configuredVideo.value) {
    loadLatestVideo()
  }
})

onBeforeUnmount(() => {
  resetToAnimation()
})

async function loadLatestVideo() {
  try {
    const res = await listMyAiVideo({ pageNum: 1, pageSize: 8 })
    const rows = Array.isArray(res?.rows) ? res.rows : []
    const playable = rows.find((item) => item?.status === '2' && item?.videoUrl)
    latestVideo.value = playable
      ? {
          title: playable.title || 'AI 视频成片',
          videoUrl: playable.videoUrl,
          coverUrl: playable.coverUrl || playable.thumbnailUrl || props.demoPosterUrl,
        }
      : null
  } catch {
    latestVideo.value = null
  }
}

async function handleStageActivate() {
  if (isVideoMode.value) {
    return
  }

  if (resolvedVideo.value?.videoUrl) {
    isVideoMode.value = true
    isVideoHovered.value = false
    await playVideo()
    return
  }
  handleFallback()
}

async function playVideo() {
  if (!videoRef.value) {
    return
  }

  videoLoadError.value = false
  try {
    await videoRef.value.play()
  } catch (error) {
    if (!isVideoMode.value) return
    console.warn('首页项目展示视频播放失败', error)
    handleVideoError()
  }
}

async function toggleVideoPlayback() {
  if (!videoRef.value) {
    return
  }

  if (videoRef.value.paused) {
    await playVideo()
    return
  }

  videoRef.value.pause()
}

function handleFallback() {
  resetToAnimation()
  if (props.fallbackEntry) {
    emit('select', props.fallbackEntry)
  }
}

function handleVideoPlay() {
  isPlaying.value = true
}

function handleVideoPause() {
  isPlaying.value = false
}

function handleVideoEnded() {
  resetToAnimation()
}

function handleVideoError() {
  videoLoadError.value = true
  isPlaying.value = false
}

function resetToAnimation() {
  if (videoRef.value) {
    videoRef.value.pause()
    videoRef.value.currentTime = 0
  }
  isVideoMode.value = false
  isPlaying.value = false
  isVideoHovered.value = false
  videoLoadError.value = false
}
</script>
<style scoped lang="scss" src="./homeAiStageCard.scss"></style>
