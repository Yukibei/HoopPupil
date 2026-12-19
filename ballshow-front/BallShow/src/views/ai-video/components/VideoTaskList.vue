<template>
  <div class="right-panel">
    <el-card class="preview-card" shadow="never" data-agent-key="result-area">
      <template #header>
        <h2 class="preview-heading">视频预览</h2>
      </template>
      <div v-if="latestReady" class="preview-content">
        <div class="preview-meta-panel">
          <h3>{{ latestReady.title || '未命名视频' }}</h3>
          <span class="preview-side-label">{{ previewBadgeText }}</span>
          <div class="preview-meta">
            <el-tag :type="statusTag(latestReady)" size="small">{{ statusLabel(latestReady) }}</el-tag>
            <span v-if="latestReady.duration">{{ latestReady.duration }} 秒</span>
          </div>
          <VideoSaveButton class="preview-download" @download="download(latestReady)" />
        </div>
        <div>
          <div class="preview-stage">
            <video :key="previewUrl" ref="previewVideo" :src="previewUrl" :poster="previewPoster" controls playsinline
              controlslist="nodownload" preload="metadata" :aria-label="latestReady.title || '视频预览'"
              @play="isPreviewPlaying = true" @pause="isPreviewPlaying = false" @ended="isPreviewPlaying = false" @error="previewError = true" />
            <button v-if="!previewError" type="button" class="preview-play-toggle" :aria-label="isPreviewPlaying ? '暂停预览' : '播放预览'"
              @click="togglePreview">
              <svg v-if="isPreviewPlaying" aria-hidden="true" viewBox="0 0 320 512" height="1em" fill="currentColor">
                <path d="M48 64C21.5 64 0 85.5 0 112V400c0 26.5 21.5 48 48 48H80c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48H48zm192 0c-26.5 0-48 21.5-48 48V400c0 26.5 21.5 48 48 48h32c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48H240z" />
              </svg>
              <svg v-else aria-hidden="true" viewBox="0 0 384 512" height="1em" fill="currentColor">
                <path d="M73 39c-14.8-9.1-33.4-9.4-48.5-.9S0 62.6 0 80V432c0 17.4 9.4 33.4 24.5 41.9s33.7 8.1 48.5-.9L361 297c14.3-8.7 23-24.2 23-41s-8.7-32.2-23-41L73 39z" />
              </svg>
            </button>
          </div>
          <p v-if="previewError" class="task-error" role="alert">视频加载失败，可以尝试下载。</p>
        </div>
      </div>
      <el-empty v-else description="暂无生成的视频" />
      <p v-if="submitted" class="task-summary" role="status">本次任务 #{{ submitted.videoId }} · {{ statusLabel(submitted) }}</p>
    </el-card>

    <el-card shadow="never" data-agent-key="task-list">
      <template #header>
        <div class="task-header">
          <h2 class="video-card-title"><el-icon><Tickets /></el-icon>我的视频任务</h2>
          <div class="task-controls">
            <el-select :model-value="statusFilter" placeholder="全部状态" aria-label="按状态筛选视频任务" @change="changeStatus">
              <el-option label="全部状态" value="" />
              <el-option v-for="(label, status) in statusLabels" :key="status" :label="label" :value="status" />
            </el-select>
            <el-button :icon="Refresh" circle aria-label="刷新视频任务" :disabled="loading" @click="refresh()" />
          </div>
        </div>
      </template>

      <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
      <el-table v-loading="loading" :data="rows" row-key="videoId" max-height="356" empty-text="暂无视频任务">
        <el-table-column label="标题" min-width="132">
          <template #default="{ row }">
            <span>{{ row.title || '未命名视频' }}</span>
            <p v-if="String(row.status) === '3' && row.errorMsg" class="task-error">{{ row.errorMsg }}</p>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="92">
          <template #default="{ row }">{{ typeLabel(row) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTag(row)" size="small">{{ statusLabel(row) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="122">
          <template #default="{ row }">
            <div class="task-row-actions">
              <template v-if="String(row.status) === '2' && row.videoUrl">
                <el-button link :icon="VideoPlay" aria-label="播放视频" @click="currentVideo = row" />
                <el-button link :icon="Download" aria-label="下载视频" @click="download(row)" />
              </template>
              <el-button link :icon="Delete" aria-label="删除任务" @click="remove(row)" />
            </div>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-if="pageCount > 1" class="task-pagination" :current-page="page" :page-count="pageCount"
        :disabled="loading" layout="prev, pager, next" :pager-count="5" @current-change="changePage" />
    </el-card>

    <VideoPlayer v-if="currentVideo" :title="currentVideo.title || '视频预览'" :video-url="resolveVideoMedia(currentVideo.videoUrl)"
      :poster-url="resolveVideoMedia(currentVideo.coverUrl || currentVideo.thumbnailUrl)" @close="currentVideo = null"
      @download="download(currentVideo)" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { Delete, Download, Refresh, Tickets, VideoPlay } from '@element-plus/icons-vue'
import { getProviderConfig } from '@/utils/ai-providers'
import VideoPlayer from './VideoPlayer.vue'
import VideoSaveButton from './VideoSaveButton.vue'
import { useVideoTasks } from '../composables/useVideoTasks'
import { resolveVideoMedia } from '../video-media'

const { rows, loading, error, total, page, pageCount, latestReady, submitted, statusFilter,
  refresh, changePage, changeStatus, taskCreated, download, remove } = useVideoTasks()
const currentVideo = ref(null)
const previewVideo = ref(null)
const previewError = ref(false)
const isPreviewPlaying = ref(false)
const previewUrl = computed(() => resolveVideoMedia(latestReady.value?.videoUrl))
const previewPoster = computed(() => resolveVideoMedia(latestReady.value?.coverUrl || latestReady.value?.thumbnailUrl))
const previewBadgeText = computed(() => {
  const video = latestReady.value
  return video ? [getProviderConfig(video.aiProvider)?.name, typeLabel(video)].filter(Boolean).join(' ') : ''
})
watch(previewUrl, () => {
  previewError.value = false
  isPreviewPlaying.value = false
})

async function togglePreview() {
  const video = previewVideo.value
  if (!video) return
  if (!video.paused) {
    video.pause()
    return
  }
  try {
    await video.play()
  } catch {
    if (previewVideo.value === video && video.error) previewError.value = true
  }
}

const statusLabels = { 0: '排队中', 1: '生成中', 2: '已完成', 3: '失败' }

function statusLabel(task) {
  if (String(task.status) === '2' && !task.videoUrl) return '成片缺失'
  return statusLabels[task.status] || '待确认'
}

function statusTag(task) {
  if (String(task.status) === '2') return task.videoUrl ? 'success' : 'danger'
  return { 0: 'info', 1: 'warning', 3: 'danger' }[task.status] || 'info'
}

function typeLabel(task) {
  const inputLabel = { text: '文字生成', image: '图片生成', video: '视频合成' }[task.inputType]
  if (task.playerId) return '球员视频'
  return inputLabel || { creative: 'AI 创意', highlight: '高光集锦', star_compare: '球星对比', custom: '自定义' }[task.videoType] || '视频任务'
}

function getSummary() {
  const task = submitted.value || rows.value[0]
  const status = String(task?.status ?? '')
  if (status === '2' && !task.videoUrl) return { taskCount: total.value, taskId: task.videoId, status: '3' }
  return { taskCount: total.value, taskId: task?.videoId, status, videoUrl: task?.videoUrl }
}

defineExpose({ taskCreated, getSummary })
</script>

<style scoped lang="scss" src="../styles/video-task-list.scss"></style>
