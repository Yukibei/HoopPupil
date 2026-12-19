<template>
  <div ref="pageRootRef" class="video-search-page" :class="{ 'is-embedded': embedded }">
    <!-- 页面标题 -->
    <div v-if="!embedded" class="page-header">
      <h1 class="page-title">视频检索</h1>
      <p class="page-desc">上传比赛视频，AI 自动识别球场上的球员，支持抽帧间隔调节与时间线预览</p>
    </div>

    <!-- 上传区域 -->
    <div class="upload-panel bs-card">
      <div class="panel-header">
        <div class="panel-icon">
          <el-icon :size="20"><VideoCamera /></el-icon>
        </div>
        <span class="panel-title">视频上传</span>
      </div>
      <el-row :gutter="24">
        <el-col :span="14">
          <div data-agent-key="upload-dropzone">
            <el-upload
            ref="uploadRef"
            class="video-uploader"
            :auto-upload="false"
            :limit="1"
            :on-change="handleFileChange"
            :on-exceed="handleExceed"
            :on-remove="handleRemove"
            accept="video/mp4,video/avi,video/x-msvideo"
            drag
          >
            <div class="upload-content" data-agent-role="upload-hit">
              <div class="upload-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17,8 12,3 7,8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
              </div>
              <div class="upload-text">
                <span class="main-text">拖拽视频到此处</span>
                <span class="sub-text">或点击选择文件</span>
              </div>
              <div class="upload-tip">支持 mp4/avi/mov/mkv 格式，文件大小不超过 100MB</div>
            </div>
            </el-upload>
          </div>
        </el-col>
        <el-col :span="10">
          <div class="upload-form">
            <div class="form-item">
              <label class="form-label">抽帧间隔</label>
              <div data-agent-key="frame-interval-select">
              <el-select v-model="frameInterval" style="width: 100%" :popper-class="embedded ? 'reid-search-select' : ''" data-agent-role="control-hit">
                <el-option :value="15" label="每15帧抽1帧 (高精度)" />
                <el-option :value="30" label="每30帧抽1帧 (标准)" />
                <el-option :value="60" label="每60帧抽1帧 (快速)" />
              </el-select>
              </div>
              <p class="form-tip">间隔越小，识别越精确但处理时间越长</p>
            </div>
            <div class="form-actions">
              <el-button data-agent-key="submit-button" type="primary" :loading="submitting" :disabled="!videoFile" @click="handleSubmit" class="submit-btn reid-press-btn reid-press-btn--primary reid-press-btn--wide">
                <el-icon v-if="!submitting"><VideoPlay /></el-icon>
                {{ submitting ? '提交中...' : '开始检索' }}
              </el-button>
              <el-button data-agent-key="reset-button" @click="handleReset" class="reset-btn reid-press-btn reid-press-btn--neutral reid-press-btn--mid">
                <el-icon><RefreshLeft /></el-icon> 重置
              </el-button>
            </div>
          </div>
        </el-col>
      </el-row>
    </div>

    <!-- 进度条 -->
    <div v-if="taskId" class="progress-panel bs-card">
      <div class="panel-header">
        <div class="panel-icon panel-icon--progress">
          <el-icon :size="20"><Loading /></el-icon>
        </div>
        <div class="header-content">
          <div class="panel-copy">
            <span class="panel-title">任务进度</span>
            <span class="panel-subtitle">当前视频任务的处理状态、帧进度与识别节奏</span>
          </div>
          <span class="progress-status-chip" :class="`progress-status-chip--${statusTone}`">{{ statusText }}</span>
        </div>
      </div>
      <div class="progress-content">
        <div class="progress-stats">
          <div class="progress-stat">
            <span class="progress-stat__label">已处理</span>
            <strong class="progress-stat__value">{{ taskInfo.processedFrames || 0 }} 帧</strong>
          </div>
          <div class="progress-stat">
            <span class="progress-stat__label">总帧数</span>
            <strong class="progress-stat__value">{{ taskInfo.totalFrames || 0 }} 帧</strong>
          </div>
          <div class="progress-stat">
            <span class="progress-stat__label">抽帧间隔</span>
            <strong class="progress-stat__value">{{ frameIntervalText }}</strong>
          </div>
        </div>

        <div class="progress-track-card">
          <div class="progress-track-copy">
            <span class="progress-track-title">识别进度</span>
            <strong class="progress-percent">{{ progress }}%</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill" :style="{ width: `${progress}%` }"></div>
          </div>
          <div class="progress-track-meta">
            <span>{{ frameProgressText }}</span>
            <span>{{ progressSummary }}</span>
          </div>
        </div>

        <div class="progress-tip">
          <el-icon class="loading-icon"><Loading /></el-icon>
          <span>{{ statusHint }}</span>
        </div>
      </div>
    </div>

    <!-- 视频播放器 + 时间线 -->
    <div v-if="timelineLoaded" class="result-layout">
      <div class="video-panel bs-card">
        <div class="panel-header">
          <div class="panel-icon panel-icon--result">
            <el-icon :size="20"><VideoCamera /></el-icon>
          </div>
          <span class="panel-title">视频预览</span>
        </div>
        <video
            ref="videoRef"
            :src="videoUrl"
            controls
            class="video-player"
            @loadedmetadata="onVideoLoaded"
          />
      </div>
      <div data-agent-key="timeline-panel" class="timeline-panel bs-card">
        <div class="panel-header">
          <div class="panel-icon panel-icon--result">
            <el-icon :size="20"><List /></el-icon>
          </div>
          <span class="panel-title">识别时间线</span>
        </div>
        <el-empty v-if="!segments.length" :description="loadError || '未检测到球员出现片段'" />
          <div v-else class="timeline-list" data-agent-role="result-focus">
            <div
              v-for="(seg, idx) in segments"
              :key="idx"
              class="timeline-item"
              @click="jumpTo(seg.startSec)"
            >
              <div class="timeline-bar" :style="{ background: getSegmentColor(idx) }"></div>
              <div class="timeline-content">
                <div class="timeline-info">
                  <span class="time-range">{{ fmtSec(seg.startSec) }} - {{ fmtSec(seg.endSec) }}</span>
                  <el-tag size="small" :type="seg.avgScore > 0.9 ? 'success' : 'warning'">{{ ((seg.avgScore || 0) * 100).toFixed(0) }}%</el-tag>
                </div>
                <div class="player-info">
                  <el-icon><User /></el-icon>
                  <span class="player-name">{{ seg.playerName || '未知球员' }}</span>
                  <span class="frame-count">{{ seg.frameCount }}帧</span>
                </div>
              </div>
            </div>
          </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage } from '@/utils/element-message'
import { VideoPlay, Loading, VideoCamera, List, User, RefreshLeft } from '@element-plus/icons-vue'
import { submitVideoSearch, getVideoTask, getVideoTimeline } from '@/api/reid/video'
import { createReidVideoSearchPageContext } from '@/components/ai-agent/page-contexts/reidVideoSearchPageContext'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'

defineProps({
  embedded: { type: Boolean, default: false }
})

const MAX_SIZE = 100 * 1024 * 1024
const POLL_INTERVAL = 3000
const MAX_POLL = 200

const pageRootRef = ref(null)
const uploadRef = ref(null)
const videoRef = ref(null)
const videoFile = ref(null)
const videoUrl = ref('')
const frameInterval = ref(30)
const submitting = ref(false)
const taskId = ref(null)
const taskInfo = ref({})
const segments = ref([])
const timelineLoaded = ref(false)
const loadError = ref('')  // 检索失败或加载时间线失败时的提示
let pollTimer = null
let pollCount = 0
const pageContext = createReidVideoSearchPageContext({
  rootRef: pageRootRef,
  videoFile,
  videoUrl,
  frameInterval,
  submitting,
  taskId,
  timelineLoaded,
  loadError,
  resetState,
  handleSubmit,
  handleReset
})

const progress = computed(() => {
  const t = taskInfo.value
  if (!t.totalFrames) return 0
  return Math.min(Math.round((t.processedFrames / t.totalFrames) * 100), 100)
})

const statusText = computed(() => {
  const s = taskInfo.value.status
  if (s === '0') return '排队中'
  if (s === '1') return '处理中'
  if (s === '2') return '已完成'
  if (s === '3') return '失败'
  return '未知'
})

const statusTone = computed(() => {
  const s = taskInfo.value.status
  if (s === '2') return 'success'
  if (s === '3') return 'danger'
  return 'warning'
})


const frameIntervalText = computed(() => `${frameInterval.value || 30} 帧 / 次`)
const frameProgressText = computed(() => `${taskInfo.value.processedFrames || 0} / ${taskInfo.value.totalFrames || 0} 帧`)
const progressSummary = computed(() => {
  if (taskInfo.value.status === '2') return '识别完成，可回看时间线结果'
  if (taskInfo.value.status === '3') return '任务失败，请重新提交视频'
  if (taskInfo.value.status === '1') return '逐帧识别进行中'
  return '等待进入处理队列'
})
const statusHint = computed(() => {
  if (taskInfo.value.status === '2') return '任务已完成，下面可以直接查看视频片段与识别时间线。'
  if (taskInfo.value.status === '3') return loadError.value || '处理失败，请调整视频内容后重新提交。'
  if (taskInfo.value.status === '1') return 'AI 正在逐帧识别球员，请稍候，进度会实时刷新。'
  return '任务已进入队列，系统正在等待资源并准备开始处理。'
})

function getSegmentColor(idx) {
  const colors = ['var(--bs-primary)', 'var(--bs-success)', 'var(--bs-warning)', 'var(--bs-error)', '#ec4899', '#3b82f6']
  return colors[idx % colors.length]
}

function handleFileChange(file) {
  if (file.size > MAX_SIZE) {
    ElMessage.error('视频文件不能超过 100MB')
    uploadRef.value?.clearFiles()
    return
  }
  videoFile.value = file.raw
  videoUrl.value = URL.createObjectURL(file.raw)
}

function handleExceed() {
  ElMessage.warning('只能上传一个视频文件')
}

function handleRemove() {
  videoFile.value = null
  videoUrl.value = ''
  resetState()
}

function handleReset() {
  uploadRef.value?.clearFiles()
  videoFile.value = null
  videoUrl.value = ''
  resetState()
}

function resetState() {
  taskId.value = null
  taskInfo.value = {}
  segments.value = []
  timelineLoaded.value = false
  loadError.value = ''
  stopPolling()
}

function stopPolling() {
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null }
  pollCount = 0
}

async function handleSubmit() {
  if (!videoFile.value) return
  submitting.value = true
  try {
    const res = await submitVideoSearch(videoFile.value, frameInterval.value)
    taskId.value = res.data
    ElMessage.success('视频检索任务已提交')
    startPolling()
  } catch (e) {
    ElMessage.error(e.msg || '提交失败')
  } finally {
    submitting.value = false
  }
}

function startPolling() {
  stopPolling()
  pollTimer = setInterval(pollTask, POLL_INTERVAL)
}

function pollTask() {
  if (!taskId.value) { stopPolling(); return }
  pollCount++
  getVideoTask(taskId.value).then(res => {
    taskInfo.value = res.data || {}
    if (taskInfo.value.status === '2') {
      stopPolling()
      loadTimeline()
    } else if (taskInfo.value.status === '3') {
      stopPolling()
      loadError.value = taskInfo.value.errorMsg || '检索失败，未生成时间线'
      timelineLoaded.value = true
      segments.value = []
      ElMessage.error(loadError.value)
    } else if (pollCount >= MAX_POLL) {
      stopPolling()
      ElMessage.warning('轮询超时，请稍后刷新')
    }
  }).catch((e) => {
    stopPolling()
    ElMessage.error(e?.message || '查询任务状态失败')
  })
}

function loadTimeline() {
  loadError.value = ''
  getVideoTimeline(taskId.value).then(res => {
    segments.value = res.data?.segments || []
    timelineLoaded.value = true
  }).catch((e) => {
    loadError.value = '加载时间线失败，请重试'
    segments.value = []
    timelineLoaded.value = true
    ElMessage.error(loadError.value)
  })
}

function jumpTo(sec) {
  if (videoRef.value) {
    videoRef.value.currentTime = sec
    videoRef.value.play()
  }
}

function onVideoLoaded() {}

function openTask(nextTaskId) {
  if (!nextTaskId) return
  resetState()
  taskId.value = nextTaskId
  getVideoTask(nextTaskId).then((res) => {
    taskInfo.value = res.data || {}
    videoUrl.value = taskInfo.value.videoUrl || ''
    if (taskInfo.value.status === '2') {
      loadTimeline()
      return
    }
    if (taskInfo.value.status === '3') {
      loadError.value = taskInfo.value.errorMsg || '检索失败，未生成时间线'
      timelineLoaded.value = true
      segments.value = []
      return
    }
    startPolling()
  }).catch((error) => {
    ElMessage.error(error?.msg || error?.message || '加载视频任务失败')
  })
}

function fmtSec(s) {
  const min = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${min}:${String(sec).padStart(2, '0')}`
}

onMounted(() => {
  registerAgentPageContext('reid-video-search', pageContext)
})

onUnmounted(() => {
  stopPolling()
  unregisterAgentPageContext('reid-video-search')
})

defineExpose({
  handleReset,
  openTask
})
</script>

<style scoped>
.video-search-page {
  padding: var(--bs-spacing-lg);
  min-height: calc(100vh - 84px);
}

.video-search-page.is-embedded {
  padding: 0;
  min-height: auto;
}

.video-search-page.is-embedded .upload-panel {
  margin-top: 20px;
}

.page-header {
  margin-bottom: var(--bs-spacing-xl);
}

.page-title {
  font-size: var(--bs-font-2xl);
  font-weight: 700;
  color: var(--bs-text-primary);
  margin: 0 0 var(--bs-spacing-sm);
  position: relative;
  padding-left: var(--bs-spacing-md);
}

.page-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 28px;
  background: linear-gradient(180deg, var(--bs-primary), var(--bs-primary-light));
  border-radius: 2px;
}

.page-desc {
  font-size: var(--bs-font-sm);
  color: var(--bs-text-secondary);
  margin: 0;
  padding-left: var(--bs-spacing-md);
}

.upload-panel,
.progress-panel,
.video-panel,
.timeline-panel {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card);
  padding: var(--bs-spacing-lg);
  margin-bottom: var(--bs-spacing-lg);
  transition: all var(--bs-transition-base);
}

.upload-panel:hover,
.progress-panel:hover,
.video-panel:hover,
.timeline-panel:hover {
  border-color: color-mix(in srgb, var(--bs-primary) 30%, transparent);
  box-shadow: var(--bs-shadow-md);
}

.panel-header {
  display: flex;
  align-items: center;
  gap: var(--bs-spacing-md);
  margin-bottom: var(--bs-spacing-lg);
  padding-bottom: var(--bs-spacing-md);
  border-bottom: 1px solid var(--bs-border);
}

.panel-icon {
  width: 40px;
  height: 40px;
  border-radius: var(--bs-radius-button);
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 25%, transparent), color-mix(in srgb, var(--bs-primary) 10%, transparent));
  color: var(--bs-primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.panel-icon--progress {
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-warning) 25%, transparent), color-mix(in srgb, var(--bs-warning) 10%, transparent));
  color: var(--bs-warning);
}

.panel-icon--result {
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-success) 25%, transparent), color-mix(in srgb, var(--bs-success) 10%, transparent));
  color: var(--bs-success);
}

.panel-title {
  font-size: var(--bs-font-lg);
  font-weight: 600;
  color: var(--bs-text-primary);
}

.panel-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.panel-subtitle {
  color: var(--bs-text-tertiary);
  font-size: 12px;
  line-height: 1.6;
}

.header-content {
  display: flex;
  align-items: center;
  gap: var(--bs-spacing-sm);
  flex: 1;
  justify-content: space-between;
}

.video-uploader {
  width: 100%;
}

.video-uploader :deep(.el-upload-dragger) {
  padding: 36px 24px;
  border-radius: var(--bs-radius-card);
  border: 2px dashed var(--bs-border);
  background: var(--bs-bg-dark-hover);
  transition: all var(--bs-transition-base);
}

.video-uploader :deep(.el-upload-dragger:hover) {
  border-color: var(--bs-primary);
  background: color-mix(in srgb, var(--bs-primary) 8%, transparent);
}

.upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--bs-spacing-md);
}

.upload-icon {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 20%, transparent), color-mix(in srgb, var(--bs-primary) 8%, transparent));
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bs-primary);
}

.upload-icon svg {
  width: 28px;
  height: 28px;
}

.upload-text {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--bs-spacing-xs);
}

.main-text {
  font-size: var(--bs-font-md);
  font-weight: 600;
  color: var(--bs-text-primary);
}

.sub-text {
  font-size: var(--bs-font-sm);
  color: var(--bs-text-secondary);
}

.upload-tip {
  font-size: var(--bs-font-xs);
  color: var(--bs-text-tertiary);
}

.upload-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 20px 0;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  font-size: var(--bs-font-sm);
  font-weight: 600;
  color: var(--bs-text-primary);
}

.form-tip {
  font-size: var(--bs-font-xs);
  color: var(--bs-text-tertiary);
  margin: var(--bs-spacing-xs) 0 0;
}

.form-actions {
  display: flex;
  gap: var(--bs-spacing-md);
}

.submit-btn {
  position: relative;
  overflow: hidden;
  flex: 0 0 168px;
  width: 168px;
  max-width: 100%;
  height: 46px;
  border-radius: 16px !important;
  border: 0 !important;
  background:
    linear-gradient(180deg, color-mix(in srgb, white 34%, transparent), transparent 62%),
    linear-gradient(180deg, color-mix(in srgb, var(--bs-primary) 9%, var(--bs-bg-dark-hover)), color-mix(in srgb, var(--bs-bg-dark-hover) 94%, transparent)) !important;
  color: var(--bs-text-primary) !important;
  font-size: var(--bs-font-md);
  font-weight: 600;
  letter-spacing: 0.01em;
  text-shadow: 0 1px 0 color-mix(in srgb, white 54%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, white 70%, transparent),
    0 1px 0 0 color-mix(in srgb, white 18%, transparent),
    0 2px 0 0 color-mix(in srgb, var(--bs-primary) 10%, var(--bs-border)),
    0 4px 0 0 color-mix(in srgb, var(--bs-primary) 12%, var(--bs-border)),
    0 6px 0 0 color-mix(in srgb, var(--bs-primary) 14%, var(--bs-border)),
    0 8px 0 0 color-mix(in srgb, var(--bs-primary) 18%, var(--bs-border)),
    0 10px 18px 0 color-mix(in srgb, black 14%, transparent),
    0 14px 28px 0 color-mix(in srgb, var(--bs-primary) 12%, transparent);
  transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease, color 0.16s ease;
}

.submit-btn::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(135deg, color-mix(in srgb, white 18%, transparent), transparent 40%, color-mix(in srgb, var(--bs-primary) 6%, transparent));
  opacity: 1;
  pointer-events: none;
}

.submit-btn :deep(.el-icon) {
  color: var(--bs-primary);
}

.submit-btn :deep(.el-button__content) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  background:
    linear-gradient(180deg, color-mix(in srgb, white 42%, transparent), transparent 60%),
    linear-gradient(180deg, color-mix(in srgb, var(--bs-primary) 11%, var(--bs-bg-dark-hover)), color-mix(in srgb, var(--bs-bg-dark-hover) 97%, transparent)) !important;
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, white 76%, transparent),
    0 1px 0 0 color-mix(in srgb, white 24%, transparent),
    0 2px 0 0 color-mix(in srgb, var(--bs-primary) 12%, var(--bs-border)),
    0 4px 0 0 color-mix(in srgb, var(--bs-primary) 14%, var(--bs-border)),
    0 6px 0 0 color-mix(in srgb, var(--bs-primary) 18%, var(--bs-border)),
    0 8px 0 0 color-mix(in srgb, var(--bs-primary) 20%, var(--bs-border)),
    0 12px 22px 0 color-mix(in srgb, black 16%, transparent),
    0 18px 32px 0 color-mix(in srgb, var(--bs-primary) 14%, transparent);
}

.submit-btn:active:not(:disabled) {
  transform: translateY(4px);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, white 56%, transparent),
    0 1px 0 0 color-mix(in srgb, white 14%, transparent),
    0 2px 0 0 color-mix(in srgb, var(--bs-primary) 10%, var(--bs-border)),
    0 3px 0 0 color-mix(in srgb, var(--bs-primary) 12%, var(--bs-border)),
    0 4px 10px 0 color-mix(in srgb, black 12%, transparent),
    0 8px 16px 0 color-mix(in srgb, var(--bs-primary) 10%, transparent);
}

.submit-btn.is-disabled,
.submit-btn.is-loading {
  text-shadow: none;
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, white 24%, transparent),
    0 1px 0 0 color-mix(in srgb, white 10%, transparent),
    0 2px 0 0 color-mix(in srgb, var(--bs-border) 80%, transparent),
    0 4px 12px 0 color-mix(in srgb, black 6%, transparent);
}

.reset-btn {
  position: relative;
  overflow: hidden;
  flex: 0 0 116px;
  width: 116px;
  max-width: 100%;
  height: 46px;
  border-radius: 16px !important;
  border: 0 !important;
  background:
    linear-gradient(180deg, color-mix(in srgb, white 28%, transparent), transparent 62%),
    linear-gradient(180deg, color-mix(in srgb, white 5%, var(--bs-bg-dark-hover)), color-mix(in srgb, var(--bs-bg-dark-hover) 92%, transparent)) !important;
  color: var(--bs-text-secondary) !important;
  text-shadow: 0 1px 0 color-mix(in srgb, white 40%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, white 56%, transparent),
    0 1px 0 0 color-mix(in srgb, white 14%, transparent),
    0 2px 0 0 color-mix(in srgb, var(--bs-border) 90%, transparent),
    0 4px 0 0 color-mix(in srgb, var(--bs-border) 96%, transparent),
    0 6px 0 0 color-mix(in srgb, var(--bs-border) 98%, transparent),
    0 8px 16px 0 color-mix(in srgb, black 10%, transparent);
  transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease, color 0.16s ease;
}

.reset-btn :deep(.el-button__content) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
}

.reset-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  background:
    linear-gradient(180deg, color-mix(in srgb, white 34%, transparent), transparent 62%),
    linear-gradient(180deg, color-mix(in srgb, white 7%, var(--bs-bg-dark-hover)), color-mix(in srgb, var(--bs-bg-dark-hover) 96%, transparent)) !important;
  color: var(--bs-text-primary) !important;
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, white 62%, transparent),
    0 1px 0 0 color-mix(in srgb, white 20%, transparent),
    0 2px 0 0 color-mix(in srgb, var(--bs-border) 94%, transparent),
    0 4px 0 0 color-mix(in srgb, var(--bs-border), transparent),
    0 6px 0 0 color-mix(in srgb, var(--bs-border), transparent),
    0 10px 20px 0 color-mix(in srgb, black 12%, transparent);
}

.reset-btn:active:not(:disabled) {
  transform: translateY(4px);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, white 40%, transparent),
    0 1px 0 0 color-mix(in srgb, white 10%, transparent),
    0 2px 0 0 color-mix(in srgb, var(--bs-border) 90%, transparent),
    0 4px 10px 0 color-mix(in srgb, black 10%, transparent);
}

.progress-content {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.progress-status-chip {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.progress-status-chip--success {
  background: color-mix(in srgb, var(--bs-success) 14%, transparent);
  color: var(--bs-success);
  border: 1px solid color-mix(in srgb, var(--bs-success) 28%, transparent);
}

.progress-status-chip--warning {
  background: color-mix(in srgb, var(--bs-warning) 14%, transparent);
  color: var(--bs-warning);
  border: 1px solid color-mix(in srgb, var(--bs-warning) 28%, transparent);
}

.progress-status-chip--danger {
  background: color-mix(in srgb, var(--bs-error) 14%, transparent);
  color: var(--bs-error);
  border: 1px solid color-mix(in srgb, var(--bs-error) 28%, transparent);
}

.progress-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.progress-stat {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  border-radius: 16px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--bs-primary) 5%, transparent), var(--bs-bg-dark-hover));
  border: 1px solid color-mix(in srgb, var(--bs-primary) 10%, var(--bs-border));
}

.progress-stat__label {
  color: var(--bs-text-tertiary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.progress-stat__value {
  color: var(--bs-text-primary);
  font-size: 15px;
  font-weight: 700;
}

.progress-track-card {
  padding: 16px;
  border-radius: 18px;
  background: linear-gradient(180deg, color-mix(in srgb, white 6%, transparent), color-mix(in srgb, var(--bs-bg-dark-hover) 94%, transparent));
  border: 1px solid color-mix(in srgb, var(--bs-primary) 12%, var(--bs-border));
}

.progress-track-copy,
.progress-track-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.progress-track-title {
  color: var(--bs-text-secondary);
  font-size: 13px;
  font-weight: 600;
}

.progress-percent {
  color: var(--bs-text-primary);
  font-size: 20px;
  font-weight: 800;
}

.progress-track {
  position: relative;
  height: 14px;
  margin: 12px 0 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--bs-bg-dark) 72%, transparent);
  overflow: hidden;
  box-shadow: inset 0 1px 2px color-mix(in srgb, black 18%, transparent);
}

.progress-fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    #8fd3ff 0%,
    #4ca3ff 32%,
    #2f7cff 68%,
    #1c58f2 100%
  );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.42),
    0 8px 18px rgba(47, 124, 255, 0.28);
  transition: width 0.4s ease;
}

.progress-fill::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background:
    repeating-linear-gradient(
      -45deg,
      rgba(255, 255, 255, 0.08) 0 10px,
      rgba(255, 255, 255, 0.32) 10px 20px
    );
  background-size: 28px 28px;
  animation: reid-progress-stripe-flow 0.9s linear infinite;
  mix-blend-mode: screen;
}

.progress-track-meta {
  color: var(--bs-text-tertiary);
  font-size: 12px;
}

.progress-tip {
  display: flex;
  align-items: center;
  gap: var(--bs-spacing-sm);
  font-size: var(--bs-font-sm);
  color: var(--bs-text-secondary);
  padding: 0 2px;
}

.loading-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes reid-progress-stripe-flow {
  from { background-position: 0 0; }
  to { background-position: 28px 0; }
}

.result-layout {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: var(--bs-spacing-lg);
}

@media (max-width: 1200px) {
  .result-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .progress-stats {
    grid-template-columns: 1fr;
  }

  .progress-track-copy,
  .progress-track-meta {
    flex-direction: column;
    align-items: flex-start;
  }
}

.video-player {
  width: 100%;
  max-height: 450px;
  border-radius: var(--bs-radius-button);
  background: #000;
}

.timeline-list {
  max-height: 420px;
  overflow-y: auto;
}

.timeline-item {
  display: flex;
  gap: var(--bs-spacing-md);
  padding: var(--bs-spacing-md);
  border-radius: var(--bs-radius-button);
  cursor: pointer;
  transition: all var(--bs-transition-base);
  margin-bottom: var(--bs-spacing-sm);
  background: var(--bs-bg-dark-hover);
  border: 1px solid transparent;
}

.timeline-item:hover {
  border-color: color-mix(in srgb, var(--bs-primary) 30%, transparent);
  box-shadow: var(--bs-shadow-sm);
}

.timeline-bar {
  width: 4px;
  border-radius: 2px;
  flex-shrink: 0;
}

.timeline-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.timeline-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.time-range {
  font-size: var(--bs-font-sm);
  font-weight: 600;
  color: var(--bs-text-primary);
}

.player-info {
  display: flex;
  align-items: center;
  gap: var(--bs-spacing-xs);
  font-size: var(--bs-font-sm);
  color: var(--bs-text-secondary);
}

.timeline-content .player-name {
  flex: 1;
  color: var(--bs-text-primary);
}

.frame-count {
  font-size: var(--bs-font-xs);
  color: var(--bs-text-tertiary);
}
</style>
<style scoped src="./reid-press-buttons.css"></style>
