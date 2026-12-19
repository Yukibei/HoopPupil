<template>
  <div class="review-desk">
    <section class="review-monitor" aria-labelledby="review-title">
      <header class="review-heading">
        <div>
          <h2 id="review-title">{{ activeClip ? '原片回看' : '成片复盘' }}</h2>
          <p>{{ activeClip ? clipRange(activeClip) : state.selectedPlayer?.playerName }}</p>
        </div>
        <el-button v-if="activeClip" class="review-action" @click="showFinal">返回成片</el-button>
      </header>
      <div class="review-video">
        <video :key="activeClip?.key ?? finalUrl" ref="video" :src="activeClip ? state.previewUrl : finalUrl"
          playsinline controls preload="metadata" :aria-label="activeClip ? '原片中的已选片段' : '导出的高光集锦'"
          @loadedmetadata="playFromStart($event.currentTarget)" @play="keepInsideClip" @timeupdate="stopAtBoundary"
          @error="videoError = activeClip ? '原片片段暂时无法播放。' : '成片暂时无法播放。'" />
      </div>
      <p v-if="videoError" class="review-error" role="alert">{{ videoError }}</p>
    </section>

    <div class="review-rail">
      <section class="review-panel" aria-labelledby="review-clips-title">
        <header class="review-heading">
          <div>
            <h3 id="review-clips-title">已选片段</h3>
            <p>按原片时间回看</p>
          </div>
          <span class="review-count">{{ clips.length }} 段</span>
        </header>
        <div class="review-scroll review-scroll--clips" role="region" aria-labelledby="review-clips-title" tabindex="0">
          <ol class="review-clips">
            <li v-for="clip in clips" :key="clip.key">
              <button type="button" class="review-clip" :aria-pressed="activeClip?.key === clip.key"
                :disabled="!state.previewUrl" @click="openClip(clip)">
                <span class="review-frame" aria-hidden="true">
                  <img v-if="frames.has(clip.time)" :src="frames.get(clip.time)" alt="" loading="lazy" />
                  <el-icon v-else><VideoPlay /></el-icon>
                </span>
                <span>
                  <strong>{{ clipRange(clip) }}</strong>
                  <small>进球时刻 {{ formatClipTime(clip.time) }}</small>
                </span>
              </button>
            </li>
          </ol>
        </div>
      </section>

      <section class="review-panel review-panel--heatmap" aria-labelledby="review-heatmap-title">
        <header class="review-heading">
          <div>
            <h3 id="review-heatmap-title">单帧识别热区</h3>
            <p>查看识别模型在比赛截图中关注的区域。</p>
          </div>
        </header>
        <template v-if="heatmap.status === 'done'">
          <p class="review-frame-time">原片 {{ formatClipTime(heatmap.timestamp) }}</p>
          <div class="review-scroll review-scroll--heatmap" role="region" aria-labelledby="review-heatmap-title" tabindex="0">
            <PipelineHeatmap :image="heatmap.image" />
          </div>
        </template>
        <template v-else>
          <p v-if="heatmap.status === 'loading'" class="review-message" role="status">正在后台生成，可以继续回看或分享成片。</p>
          <p v-else-if="heatmap.status === 'error'" class="review-error" role="alert">{{ heatmap.message }}</p>
          <p v-else-if="!canGenerate" class="review-message">当前球员没有可用的识别时刻。</p>
          <el-button v-if="canGenerate" class="review-action" type="primary" :loading="heatmap.status === 'loading'"
            @click="emit('generate-heatmap')">
            {{ heatmap.status === 'error' ? '重试热区' : '生成热区' }}
          </el-button>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { VideoPlay } from '@element-plus/icons-vue'
import PipelineHeatmap from './PipelineHeatmap.vue'
import { useVideoThumbnails } from '../composables/useVideoThumbnails'
import { formatClipTime, resolveHighlightVideoUrl } from '../utils/highlight-review'

const props = defineProps({ state: { type: Object, required: true } })
const emit = defineEmits(['generate-heatmap'])
const activeClip = ref(null)
const videoError = ref('')
const video = ref(null)
const clips = computed(() => props.state.reviewedClips)
const heatmap = computed(() => props.state.heatmap)
const finalUrl = computed(() => resolveHighlightVideoUrl(props.state.highlightVideoUrl))
const canGenerate = computed(() => Boolean(props.state.previewFile) && Number.isFinite(props.state.selectedPlayer?.previewTime))
const { frames } = useVideoThumbnails(() => props.state.previewFile, computed(() => clips.value.map(clip => clip.time)))

function clipRange(clip) {
  return `${formatClipTime(clip.start)} – ${formatClipTime(clip.end)}`
}

function openClip(clip) {
  videoError.value = ''
  if (activeClip.value?.key === clip.key) {
    if (video.value?.readyState >= 1) playFromStart(video.value)
    return
  }
  video.value?.pause()
  activeClip.value = clip
}

function showFinal() {
  video.value?.pause()
  activeClip.value = null
  videoError.value = ''
}

function playFromStart(video) {
  if (!activeClip.value) return
  video.currentTime = activeClip.value.start
  video.play().catch(() => {})
}

function keepInsideClip(event) {
  const video = event.currentTarget
  if (activeClip.value && (video.currentTime < activeClip.value.start || video.currentTime >= activeClip.value.end)) {
    video.currentTime = activeClip.value.start
  }
}

function stopAtBoundary(event) {
  const video = event.currentTarget
  if (activeClip.value && !video.seeking && video.currentTime >= activeClip.value.end) video.pause()
}

onBeforeUnmount(() => video.value?.pause())
</script>

<style scoped lang="scss" src="./styles/review-desk.scss"></style>
