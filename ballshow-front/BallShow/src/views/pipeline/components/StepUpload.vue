<template>
  <div class="pipeline-desk" :class="file ? 'upload-layout' : 'upload-welcome'">
    <template v-if="!file">
      <div class="welcome-photo" :class="{ 'is-dragging': dragging }"
        @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="dropFile">
        <img :src="coverUrl" alt="" width="1259" height="708" draggable="false" />
        <span v-if="dragging" class="welcome-drop-label">松开鼠标导入视频</span>
      </div>
      <section class="welcome-intake" aria-labelledby="welcome-title">
        <h2 id="welcome-title">导入比赛视频</h2>
        <p>从一段比赛原片开始。导入后可预览画面，再识别球员。</p>
        <button type="button" class="upload-start welcome-pick" aria-describedby="welcome-formats" @click="fileInput?.click()">
          <el-icon aria-hidden="true"><UploadFilled /></el-icon>选择视频
        </button>
        <p id="welcome-formats" class="welcome-formats">{{ formatLabel }}<br />最大 500 MB · 也可拖到照片上</p>
        <p v-if="fileError" class="upload-error" role="alert">{{ fileError }}</p>
      </section>
    </template>

    <section v-if="file" class="upload-source" aria-labelledby="upload-source-title">
      <header class="upload-heading">
        <div>
          <h2 id="upload-source-title" ref="sourceTitle" tabindex="-1">比赛原片</h2>
          <p :title="file.name" class="upload-filename">{{ file.name }}</p>
        </div>
        <button type="button" class="upload-replace" :disabled="uploading" @click="fileInput?.click()">更换视频</button>
      </header>
      <div class="upload-preview">
        <video v-if="state.previewUrl && !previewError" ref="sourceVideo" :key="state.previewUrl" :src="state.previewUrl" controls playsinline preload="metadata"
          aria-label="比赛原片预览" @loadedmetadata="readMetadata" @error="previewError = true" />
        <div v-else>
          <template v-if="previewError || state.previewError">
            <p role="alert">{{ state.previewError || '视频播放失败，可重新生成预览。' }}</p>
            <button type="button" class="upload-replace" @click="emit('retry-preview')">重试预览</button>
          </template>
          <p v-else role="status">{{ state.previewStatus === 'converting' ? '正在生成兼容预览…' : '正在读取视频画面…' }}</p>
        </div>
      </div>
      <dl class="upload-file">
        <div><dt>格式</dt><dd>{{ fileExtension }}</dd></div>
        <div><dt>大小</dt><dd>{{ sizeLabel }}</dd></div>
        <div v-if="durationLabel"><dt>时长</dt><dd>{{ durationLabel }}</dd></div>
        <div v-if="resolution"><dt>分辨率</dt><dd>{{ resolution }}</dd></div>
      </dl>
      <p v-if="fileError" class="upload-error" role="alert">{{ fileError }}</p>
    </section>

    <section v-if="file" class="upload-settings" aria-labelledby="upload-settings-title">
      <header class="upload-heading"><h2 id="upload-settings-title">球员识别</h2></header>
      <p class="sampling-caption">识别采样</p>
      <div class="upload-options" role="group" aria-label="识别采样">
        <button v-for="option in intervals" :key="option.frames" type="button" :aria-pressed="state.frameInterval === option.frames"
          :disabled="settingsLocked" @click="changeInterval(option.frames)">
          <span class="sampling-dot" aria-hidden="true"></span>
          <strong>{{ option.label }}</strong><small>每 {{ option.frames }} 帧</small>
        </button>
      </div>
      <p class="sampling-note">{{ hasPlayers ? '更改采样后需要重新识别。' : '采样间隔越短，检查的画面越多。' }}</p>
      <p v-if="submitError" class="upload-error" role="alert">{{ submitError }}</p>
      <div v-if="!hasPlayers && state.detectStatus !== 'polling'" class="upload-actions">
        <button type="button" class="upload-start" :disabled="!canUpload" @click="upload">
          <el-icon aria-hidden="true"><Search /></el-icon>{{ uploadLabel }}
        </button>
      </div>
      <slot name="status" />
    </section>

    <div v-if="file" class="upload-takes">
      <slot name="candidates" />
    </div>

    <section v-if="file" class="upload-decision" aria-labelledby="upload-decision-title">
      <p id="upload-decision-title">剪辑对象</p>
      <strong v-if="state.selectedPlayer" class="decision-player" aria-live="polite">{{ state.selectedPlayer.playerName }}</strong>
      <p v-else class="decision-empty">从识别结果中选择球员。</p>
      <div v-if="state.selectedPlayer" class="decision-action"><slot name="continue" /></div>
    </section>

    <input ref="fileInput" type="file" :accept="formats.map(format => `.${format}`).join(',')" hidden @change="pickFile" />
  </div>
</template>

<script setup>
import { computed, nextTick, onScopeDispose, ref, watch } from 'vue'
import { Search, UploadFilled } from '@element-plus/icons-vue'
import { submitVideoSearch } from '@/api/reid/video'
import { formatPipelineDuration } from '../utils/highlight-summary'

const props = defineProps({ state: { type: Object, required: true } })
const emit = defineEmits(['change-source', 'uploaded', 'retry-preview'])
const intervals = [
  { frames: 15, label: '精细' },
  { frames: 30, label: '均衡' },
  { frames: 60, label: '快速' }
]
const formats = ['mp4', 'mov', 'avi', 'mkv', 'webm']
const formatLabel = formats.join(' / ').toUpperCase()
const coverUrl = `${import.meta.env.BASE_URL}images/highlight-coastal-court.jpg`
const fileInput = ref(null)
const sourceTitle = ref(null)
const sourceVideo = ref(null)
const file = computed(() => props.state.uploadFile)
const dragging = ref(false)
const uploading = ref(false)
const previewError = ref(false)
const fileError = ref('')
const submitError = ref('')
const durationLabel = ref('')
const resolution = ref('')
const fileExtension = computed(() => extensionOf(file.value?.name || '').toUpperCase())
const sizeLabel = computed(() => `${((file.value?.size || 0) / (1024 * 1024)).toFixed(1)} MB`)
const settingsLocked = computed(() => uploading.value || props.state.detectStatus === 'polling')
const hasPlayers = computed(() => props.state.detectedPlayers.length > 0)
const canUpload = computed(() => Boolean(file.value && props.state.previewStatus === 'ready' && !settingsLocked.value && !previewError.value && !hasPlayers.value))
const uploadLabel = computed(() => {
  if (uploading.value) return '正在提交'
  if (['failed', 'done'].includes(props.state.detectStatus)) return '重新识别'
  return '识别球员'
})
let active = true

watch(() => props.state.previewStatus, () => {
  previewError.value = false
  durationLabel.value = ''
  resolution.value = ''
})

function extensionOf(name) {
  return name.includes('.') ? name.split('.').at(-1).toLowerCase() : ''
}

function readMetadata({ currentTarget: video }) {
  if (Number.isFinite(video.duration)) durationLabel.value = formatPipelineDuration(video.duration)
  if (video.videoWidth && video.videoHeight) resolution.value = `${video.videoWidth} × ${video.videoHeight}`
}

function showMoment(timestamp) {
  const video = sourceVideo.value
  if (!video) return
  video.pause()
  video.currentTime = Number.isFinite(video.duration) ? Math.min(timestamp, video.duration) : timestamp
  video.focus({ preventScroll: true })
  video.scrollIntoView({ block: 'center' })
}

defineExpose({ showMoment })

function setFile(selected) {
  if (!selected || uploading.value) return
  fileError.value = ''
  if (!formats.includes(extensionOf(selected.name)) || selected.size === 0 || selected.size > 500 * 1024 * 1024) {
    fileError.value = '请选择受支持的视频文件，大小须在 500 MB 以内。'
    return
  }
  submitError.value = ''
  emit('change-source', selected, props.state.frameInterval)
  nextTick(() => sourceTitle.value?.focus({ preventScroll: true }))
}

function changeInterval(interval) {
  if (settingsLocked.value || interval === props.state.frameInterval) return
  submitError.value = ''
  emit('change-source', file.value, interval)
}

function pickFile(event) {
  setFile(event.target.files?.[0])
  event.target.value = ''
}

function dropFile(event) {
  dragging.value = false
  setFile(event.dataTransfer?.files?.[0])
}

async function upload() {
  if (!canUpload.value) return
  uploading.value = true
  submitError.value = ''
  try {
    const response = await submitVideoSearch(file.value, props.state.frameInterval)
    if (!active) return
    const taskId = response?.data || response?.taskId
    if (!taskId) throw new Error('识别服务没有返回任务编号。')
    emit('uploaded', taskId)
  } catch (error) {
    if (active) submitError.value = error?.message || '视频提交失败，请重试。'
  } finally {
    uploading.value = false
  }
}

onScopeDispose(() => { active = false })
</script>

<style scoped lang="scss" src="./styles/step-upload.scss"></style>
