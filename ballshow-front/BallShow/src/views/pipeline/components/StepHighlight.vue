<template>
  <div class="pipeline-desk highlight-workbench">
    <section class="preview-card" aria-labelledby="highlight-preview-title">
      <div class="workbench-heading">
        <div>
          <h2 id="highlight-preview-title">{{ showingResult ? '成片预览' : '原片预览' }}</h2>
          <p>{{ state.uploadFileName }}</p>
        </div>
        <div v-if="resultUrl" class="preview-tabs" role="group" aria-label="选择预览素材">
          <button type="button" :aria-pressed="!showingResult" @click="showingResult = false">原片</button>
          <button type="button" :aria-pressed="showingResult" @click="showingResult = true">成片</button>
        </div>
      </div>

      <div class="preview-surface">
        <video v-if="state.previewUrl" v-show="!showingResult" ref="video" :src="state.previewUrl" playsinline controls
          preload="metadata" aria-label="比赛原片" @loadedmetadata="readDuration" @error="sourceError = true"
          @timeupdate="stopAtBoundary" />
        <video v-if="resultUrl" v-show="showingResult" ref="resultVideo" :src="resultUrl" controls playsinline
          aria-label="导出后的高光集锦" preload="metadata" @error="resultError = true" />
        <div v-if="!showingResult && (!state.previewUrl || sourceError)" class="preview-message">
          <template v-if="sourceError || state.previewError">
            <span role="alert">{{ state.previewError || '视频播放失败，可重新生成预览。' }}</span>
            <button type="button" class="workbench-button" @click="emit('retry-preview')">重试预览</button>
          </template>
          <span v-else role="status">{{ state.previewStatus === 'converting' ? '正在生成兼容预览…' : '正在读取视频画面…' }}</span>
        </div>
        <p v-if="showingResult && resultError" class="preview-message" role="alert">成片预览加载失败，可使用下方的下载按钮。</p>
      </div>

      <div v-if="activeClip && !showingResult && state.highlightStatus === 'reviewing'" class="trim-controls">
        <label>开始（秒）
          <input type="number" min="0" :max="activeClip.time" step="any" :value="Number(activeClip.start.toFixed(2))"
            @change="changeBoundary(activeClip, 'start', $event)" />
        </label>
        <label>结束（秒）
          <input type="number" :min="activeClip.time" :max="duration" step="any" :value="Number(activeClip.end.toFixed(2))"
            @change="changeBoundary(activeClip, 'end', $event)" />
        </label>
        <button type="button" class="workbench-button" @click="playClip(activeClip)">
          <el-icon><VideoPlay /></el-icon>播放选段
        </button>
      </div>
    </section>

    <section class="candidate-card" aria-labelledby="highlight-candidates-title">
      <div class="workbench-heading">
        <div>
          <h2 id="highlight-candidates-title">可选片段</h2>
          <p>{{ playerName }}</p>
        </div>
        <span v-if="clips.length" class="candidate-count">{{ clips.length }} 段</span>
      </div>

      <div v-if="busy" class="workbench-status" role="status">
        <p>{{ phaseLabel }} · {{ state.highlightProgress }}%</p>
        <progress :value="state.highlightProgress" max="100" :aria-label="phaseLabel" />
        <button v-if="pollingError" type="button" class="workbench-button" @click="resume">恢复状态查询</button>
        <p v-if="pollingError">{{ pollingError }}</p>
      </div>
      <p v-if="state.highlightError" class="workbench-error" role="alert">{{ state.highlightError }}</p>

      <ol v-if="clips.length" class="candidate-list">
        <li v-for="clip in clips" :key="clip.key" :class="{ 'is-selected': clip.selected }">
          <button type="button" class="candidate-preview" :aria-pressed="activeKey === clip.key && !showingResult"
            :disabled="!sourceReady || busy" @click="playClip(clip)">
            <span class="candidate-frame" aria-hidden="true">
              <img v-if="frames.has(clip.time)" :src="frames.get(clip.time)" alt="" />
              <el-icon v-else><VideoPlay /></el-icon>
            </span>
            <span>
              <strong>{{ formatClipTime(clip.start) }} – {{ formatClipTime(clip.end) }}</strong>
              <small>进球 {{ formatClipTime(clip.time) }} · {{ clip.level === 'strong' ? '强证据' : '中等证据' }}</small>
            </span>
          </button>
          <label class="candidate-select">
            <input type="checkbox" :checked="clip.selected" :disabled="state.highlightStatus !== 'reviewing' || !sourceReady"
              :aria-label="`选入 ${formatClipTime(clip.time)} 的进球片段`" @change="updateClip(clip, { selected: $event.target.checked })" />
          </label>
        </li>
      </ol>
      <div v-else-if="!busy" class="workbench-empty">
        <el-icon><Film /></el-icon>
        <p>{{ emptyMessage }}</p>
      </div>

      <div v-if="!busy" class="candidate-actions">
        <template v-if="state.highlightStatus === 'reviewing' && clips.length">
          <p aria-live="polite">已选 {{ selectedCount }} 段<span v-if="selectedCount"> · 约 {{ formatClipTime(selectedDuration) }}</span></p>
          <button type="button" class="workbench-button workbench-button--primary" :disabled="!selectedCount || !sourceReady"
            @click="exportClips"><el-icon><Upload /></el-icon>导出高光</button>
        </template>
        <button v-else-if="state.highlightStatus === 'done'" type="button" class="workbench-button workbench-button--primary"
          :disabled="downloading" @click="downloadResult"><el-icon><Download /></el-icon>{{ downloading ? '下载中' : '下载集锦' }}</button>
        <button v-else-if="state.highlightStatus !== 'reviewing'" type="button" class="workbench-button workbench-button--primary"
          :disabled="!canAnalyze" @click="startAnalysis"><el-icon><Search /></el-icon>{{ state.highlightStatus === 'failed' ? '重新识别片段' : '识别进球片段' }}</button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { Download, Film, Search, Upload, VideoPlay } from '@element-plus/icons-vue'
import { useClipTaskDownload } from '../composables/useClipTaskDownload'
import { useHighlightTaskPolling } from '../composables/useHighlightTaskPolling'
import { useVideoThumbnails } from '../composables/useVideoThumbnails'
import { buildReviewClips, editClipBoundary, formatClipTime, mergeReviewClips, resolveHighlightVideoUrl } from '../utils/highlight-review'
import { resolvePlayerIdentity } from '../utils/player-identity'

const props = defineProps({ state: { type: Object, required: true } })
const emit = defineEmits(['retry-preview'])
const state = props.state
const video = ref(null)
const resultVideo = ref(null)
const showingResult = ref(state.highlightStatus === 'done')
const sourceError = ref(false)
const resultError = ref(false)
const duration = ref(0)
const activeKey = ref('')
const downloading = ref(false)
let playbackEnd = null
const { analyze, compose, busy, phaseLabel, pollingError, resume } = useHighlightTaskPolling(state)
const { downloadTask } = useClipTaskDownload()

const playerName = computed(() => state.selectedPlayer?.playerName || '未选择球员')
const target = computed(() => resolvePlayerIdentity(state.selectedPlayer || {}))
const sourceReady = computed(() => state.previewStatus === 'ready' && !sourceError.value && duration.value >= 0.5)
const canAnalyze = computed(() => Boolean(state.uploadFile && sourceReady.value
  && (Number(target.value.playerId) > 0 || target.value.imgId)))
const clips = computed(() => buildReviewClips(state.highlightEvents, duration.value, state.highlightEdits))
const { frames } = useVideoThumbnails(() => state.previewFile, () => state.highlightEvents
  .filter(event => event.isHighlight === true && event.timeSec >= 0 && event.timeSec <= duration.value)
  .map(event => event.timeSec))
const activeClip = computed(() => clips.value.find((clip) => clip.key === activeKey.value))
const selectedCount = computed(() => clips.value.filter((clip) => clip.selected).length)
const segments = computed(() => mergeReviewClips(clips.value))
const selectedDuration = computed(() => segments.value.reduce((total, segment) => total + segment.end_sec - segment.start_sec, 0))
const resultUrl = computed(() => resolveHighlightVideoUrl(state.highlightVideoUrl))
watch(resultUrl, () => { resultError.value = false })
const emptyMessage = computed(() => {
  if (sourceError.value || state.previewError) return '请重试视频预览后再审核。'
  if (state.highlightStatus === 'reviewing' && !duration.value) return '正在读取原片时长。'
  if (state.highlightStatus === 'reviewing') return '这段视频没有找到证据充分的进球片段。可以更换球员或上传更清晰的原片。'
  if (!target.value.imgId && !(Number(target.value.playerId) > 0)) return '这个球员缺少可核对的身份，请返回选择其他球员。'
  return '识别后可以逐段预览、调整起止时间，再勾选要导出的片段。'
})

function startAnalysis() {
  if (!canAnalyze.value) return
  activeKey.value = ''
  const interval = state.frameInterval
  analyze(state.uploadFile, {
    mode: 'auto',
    personal_highlight_only: true,
    target_player_id: Number(target.value.playerId) || undefined,
    target_img_id: target.value.imgId || undefined,
    target_player_name: playerName.value,
    clip_count: 30,
    score_detect_interval: interval <= 15 ? 2 : 4,
    detect_interval: interval <= 15 ? 6 : 10,
    reid_interval: interval <= 15 ? 4 : 6
  })
}

function readDuration(event) {
  duration.value = event.target.duration
}

function updateClip(clip, edit) {
  state.highlightEdits[clip.key] = { ...state.highlightEdits[clip.key], ...edit }
}

function changeBoundary(clip, edge, event) {
  const value = editClipBoundary(clip, edge, event.target.value, duration.value)
  updateClip(clip, { [edge]: value })
  event.target.value = Number(value.toFixed(2))
}

async function playClip(clip) {
  showingResult.value = false
  activeKey.value = clip.key
  await nextTick()
  if (!video.value || activeKey.value !== clip.key) return
  playbackEnd = clip.end
  video.value.currentTime = clip.start
  video.value.play().catch(() => { playbackEnd = null })
}

function stopAtBoundary(event) {
  if (playbackEnd === null || event.target.seeking || event.target.currentTime < playbackEnd) return
  event.target.pause()
  playbackEnd = null
}

function exportClips() {
  video.value?.pause()
  compose(segments.value, clips.value.filter(clip => clip.selected))
}

async function downloadResult() {
  downloading.value = true
  try {
    await downloadTask({ taskId: state.highlightTaskId, title: `${playerName.value}高光集锦` })
  } catch (error) {
    state.highlightError = error?.message || '下载失败，请重试。'
  } finally {
    downloading.value = false
  }
}

watch(() => state.highlightStatus, (status) => { if (status === 'done') showingResult.value = true })
watch(showingResult, (enabled) => {
  if (enabled) video.value?.pause()
  else resultVideo.value?.pause()
})

watch(() => state.previewUrl, () => {
  duration.value = 0
  sourceError.value = false
  playbackEnd = null
})
onMounted(resume)
</script>

<style scoped lang="scss" src="./styles/step-highlight.scss"></style>
