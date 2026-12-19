<template>
  <div ref="pageRootRef" class="feature-page pose-match-page analysis-theme-page">
    <div class="feature-page-header">
      <h1 class="page-title">姿态匹配</h1>
      <p class="page-subtitle">上传图片或视频后，快速匹配最接近的球星动作与姿态结果。</p>
    </div>
    <AnalysisWorkflowIntro page="match" />

    <div class="feature-content">
      <el-row :gutter="24" class="top-panels">
        <!-- 左侧：上传区 -->
        <el-col :span="8" class="top-panel-col">
          <el-card shadow="never" class="upload-card top-upload-card">
            <template #header>
              <div class="card-title">
                <el-icon><UploadFilled /></el-icon>
                <span>上传你的篮球动作</span>
              </div>
            </template>

            <!-- 输入模式切换 -->
            <div data-agent-key="mode-toggle" class="glass-radio-group" style="margin-bottom: 12px">
              <input type="radio" name="input-mode" id="mode-image" value="image" :checked="inputMode === 'image'" @change="inputMode = 'image'" />
              <label for="mode-image" data-agent-role="mode-image">图片</label>
              <input type="radio" name="input-mode" id="mode-video" value="video" :checked="inputMode === 'video'" @change="inputMode = 'video'" />
              <label for="mode-video" data-agent-role="mode-video">视频</label>
            </div>

            <!-- 图片上传 -->
            <div data-agent-key="upload-dropzone">
            <el-upload v-if="inputMode === 'image'"
              class="pose-upload pose-upload-custom" drag :auto-upload="false" accept=".jpg,.jpeg,.png" :limit="1"
              :on-change="handleFileChange" :on-exceed="handleExceed" :file-list="fileList">
              <div class="upload-card" data-agent-role="upload-hit">
                <div class="upload-card-header">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M7 10V9C7 6.23858 9.23858 4 12 4C14.7614 4 17 6.23858 17 9V10C19.2091 10 21 11.7909 21 14C21 15.4806 20.1956 16.8084 19 17.5M7 10C4.79086 10 3 11.7909 3 14C3 15.4806 3.8044 16.8084 5 17.5M7 10C7.43285 10 7.84965 10.0688 8.24006 10.1959M12 12V21M12 12L15 15M12 12L9 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <p>拖拽或点击上传图片</p>
                </div>
                <div class="upload-card-footer">
                  <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M15.331 6H8.5v20h15V14.154h-8.169z"></path>
                    <path d="M18.153 6h-.009v5.342H23.5v-.002z"></path>
                  </svg>
                  <p>{{ fileList.length ? fileList[0].name : 'Not selected file' }}</p>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M5.16565 10.1534C5.07629 8.99181 5.99473 8 7.15975 8H16.8402C18.0053 8 18.9237 8.9918 18.8344 10.1534L18.142 19.1534C18.0619 20.1954 17.193 21 16.1479 21H7.85206C6.80699 21 5.93811 20.1954 5.85795 19.1534L5.16565 10.1534Z" stroke="currentColor" stroke-width="2"></path>
                    <path d="M19.5 5H4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
                    <path d="M10 3C10 2.44772 10.4477 2 11 2H13C13.5523 2 14 2.44772 14 3V5H10V3Z" stroke="currentColor" stroke-width="2"></path>
                  </svg>
                </div>
              </div>
              <template #tip><div class="el-upload__tip">支持 JPG/PNG，不超过 10MB</div></template>
            </el-upload>

            <!-- 视频上传 -->
            <el-upload v-else
              class="pose-upload pose-upload-custom" drag :auto-upload="false" accept=".mp4,.avi,.mov" :limit="1"
              :on-change="handleVideoChange" :on-exceed="handleExceed" :file-list="videoFileList">
              <div class="upload-card" data-agent-role="upload-hit">
                <div class="upload-card-header">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M7 10V9C7 6.23858 9.23858 4 12 4C14.7614 4 17 6.23858 17 9V10C19.2091 10 21 11.7909 21 14C21 15.4806 20.1956 16.8084 19 17.5M7 10C4.79086 10 3 11.7909 3 14C3 15.4806 3.8044 16.8084 5 17.5M7 10C7.43285 10 7.84965 10.0688 8.24006 10.1959M12 12V21M12 12L15 15M12 12L9 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <p>拖拽或点击上传视频</p>
                </div>
                <div class="upload-card-footer">
                  <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M15.331 6H8.5v20h15V14.154h-8.169z"></path>
                    <path d="M18.153 6h-.009v5.342H23.5v-.002z"></path>
                  </svg>
                  <p>{{ videoFileList.length ? videoFileList[0].name : 'Not selected file' }}</p>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M5.16565 10.1534C5.07629 8.99181 5.99473 8 7.15975 8H16.8402C18.0053 8 18.9237 8.9918 18.8344 10.1534L18.142 19.1534C18.0619 20.1954 17.193 21 16.1479 21H7.85206C6.80699 21 5.93811 20.1954 5.85795 19.1534L5.16565 10.1534Z" stroke="currentColor" stroke-width="2"></path>
                    <path d="M19.5 5H4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
                    <path d="M10 3C10 2.44772 10.4477 2 11 2H13C13.5523 2 14 2.44772 14 3V5H10V3Z" stroke="currentColor" stroke-width="2"></path>
                  </svg>
                </div>
              </div>
              <template #tip><div class="el-upload__tip">支持 MP4/AVI/MOV，不超过 100MB</div></template>
            </el-upload>
            </div>

            <!-- 预览缩略图 -->
            <div v-if="inputMode === 'image' && previewUrl" class="preview-thumb">
              <img :src="previewUrl" alt="预览" class="thumb-img" />
            </div>
            <div v-if="inputMode === 'video' && videoPreviewUrl" class="preview-thumb">
              <video :src="videoPreviewUrl" controls class="thumb-video"></video>
            </div>

            <div class="action-bar">
              <div class="btn-wrapper">
                <button
                  type="button"
                  class="btn btn-analyze"
                  :class="{ 'is-loading': matching }"
                  :disabled="matching || (inputMode === 'video' ? !selectedVideo : !selectedFile)"
                  data-agent-key="submit-button"
                  @click="handleMatchSubmitV2"
                >
                  <svg class="btn-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"
                    ></path>
                  </svg>
                  <div class="txt-wrapper">
                    <div class="txt-1">
                      <span class="btn-letter">开</span>
                      <span class="btn-letter">始</span>
                      <span class="btn-letter">匹</span>
                      <span class="btn-letter">配</span>
                    </div>
                    <div class="txt-2">
                      <span class="btn-letter">匹</span>
                      <span class="btn-letter">配</span>
                      <span class="btn-letter">中</span>
                    </div>
                  </div>
                </button>
              </div>

              <button
                type="button"
                class="clear-icon-btn"
                :disabled="matching"
                data-agent-key="clear-button"
                @click="handleClear"
                aria-label="清除"
                title="清除"
              >
                <el-icon><Delete /></el-icon>
              </button>
            </div>

            <!-- 动作类型提示 -->
            <div v-if="result" class="match-action-hint">
              <span>识别动作:</span>
              <el-tag effect="dark" size="small">{{ result.actionType || '--' }}</el-tag>
            </div>
          </el-card>
        </el-col>

        <!-- 右侧：匹配结果 -->
        <el-col :span="16" class="top-panel-col">
          <el-card
            data-agent-key="result-panel"
            shadow="never"
            class="result-card"
            :class="{ 'result-card--filled': !!result, 'result-card--empty': !result }"
          >
            <div v-if="result" class="result-panel" data-agent-role="result-focus">
              <MatchResult
                :matches="result.topMatches || []"
                :result-data="result"
                :user-image-url="previewUrl"
                :user-keypoints="result.userKeypoints || []"
              />
            </div>
            <el-empty v-else class="result-empty" description="上传动作图片后点击匹配，查看你最像哪位球星" :image-size="120" />
          </el-card>
        </el-col>
      </el-row>

      <!-- 历史记录 -->
      <el-card shadow="never" class="history-card">
        <template #header>
          <div class="history-header">
            <div class="history-header__title">
              <span class="history-header__icon">
                <el-icon><Clock /></el-icon>
              </span>
              <span class="history-header__label">匹配历史</span>
            </div>
            <div class="history-header__actions">
              <div class="refresh-wrap" @click="loadHistory" role="button" aria-label="Refresh">
                <button type="button" class="icon-btn" data-social="refresh" aria-label="Refresh">
                  <span class="filled"></span>
                  <el-icon><Refresh /></el-icon>
                </button>
              </div>
            </div>
          </div>
        </template>
        <el-table v-loading="histLoading" :data="historyList" size="small" class="history-table">
          <el-table-column label="ID" prop="taskId" width="50" align="center" />
          <el-table-column label="动作" width="80" align="center">
            <template #default="scope">
              <el-tag size="small" type="primary">{{ scope.row.actionType || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="Top1 球星" width="100" align="center">
            <template #default="scope">{{ parseTop1(scope.row.matchResult) }}</template>
          </el-table-column>
          <el-table-column label="相似度" width="70" align="center">
            <template #default="scope">{{ parseTop1Sim(scope.row.matchResult) }}</template>
          </el-table-column>
          <el-table-column label="状态" width="70" align="center">
            <template #default="scope">
              <el-tag :type="scope.row.status === '1' ? 'success' : scope.row.status === '2' ? 'danger' : 'warning'" size="small">
                {{ { '0': '处理中', '1': '成功', '2': '失败' }[scope.row.status] || '未知' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" prop="createTime" width="130" align="center" />
          <el-table-column label="操作" width="70" fixed="right" align="center">
            <template #default="scope">
              <ul class="action-orbs" @click.stop>
                <li class="icon-content">
                  <button type="button" class="icon-btn" data-social="clean" aria-label="Delete" @click.stop="handleDelete(scope.row)">
                    <span class="filled"></span>
                    <el-icon><Delete /></el-icon>
                  </button>
                  <div class="tooltip">删除</div>
                </li>
              </ul>
            </template>
          </el-table-column>
        </el-table>
        <pagination v-show="histTotal > 0" :total="histTotal" v-model:page="histParams.pageNum" v-model:limit="histParams.pageSize" @pagination="loadHistory" />
      </el-card>
    </div>
  </div>
</template>

<script setup name="PoseMatch">
import AnalysisWorkflowIntro from '@/workspace/analysis/AnalysisWorkflowIntro.vue'
import { getCurrentInstance, ref, reactive, onMounted, onUnmounted } from 'vue'
import { UploadFilled, Clock, Refresh, Delete } from '@element-plus/icons-vue'
import { analyzeVideo, matchStar, listPoseHistory, delPoseTask, getPoseTask } from '@/api/pose'
import { createPoseMatchPageContext } from '@/components/ai-agent/page-contexts/poseMatchPageContext'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'
import MatchResult from '@/views/ai-pose/components/match/PoseMatchResult.vue'
import { isCompletedMatchResult, resolveMatchSubmitResponse } from '@/views/ai-pose/match-response'
import { extractTopMatchSummary, formatSimilarityPercent } from '@/views/ai-pose/match-result-utils'
import { normalizeVideoResultPayload } from '@/views/ai-pose/composables/poseResultNormalizer'
import { captureFrameBlob, generateKeyFrameThumbnails, pickRepresentativeFrame } from '@/views/ai-pose/composables/video-frame-utils'

const { proxy } = getCurrentInstance()

const pageRootRef = ref(null)
const inputMode = ref('image')
const matching = ref(false)
const selectedFile = ref(null)
const selectedVideo = ref(null)
const previewUrl = ref('')
const videoPreviewUrl = ref('')
const result = ref(null)
const fileList = ref([])
const videoFileList = ref([])
const pageContext = createPoseMatchPageContext({
  rootRef: pageRootRef,
  inputMode,
  selectedFile,
  selectedVideo,
  previewUrl,
  videoPreviewUrl,
  matching,
  result,
  fileList,
  videoFileList,
  handleMatchSubmitV2,
  handleClear
})

const histLoading = ref(false)
const histTotal = ref(0)
const historyList = ref([])
const histParams = reactive({ pageNum: 1, pageSize: 10, taskType: 'match' })

function handleFileChange(file) {
  if (file.raw.size > 10 * 1024 * 1024) {
    proxy.$modal.msgError('图片不能超过 10MB')
    fileList.value = []
    return
  }
  selectedFile.value = file.raw
  previewUrl.value = URL.createObjectURL(file.raw)
  result.value = null
}

function handleExceed() {
  proxy.$modal.msgWarning('每次只能上传一张图片，请先清除')
}

function handleClear() {
  selectedFile.value = null
  selectedVideo.value = null
  previewUrl.value = ''
  videoPreviewUrl.value = ''
  result.value = null
  fileList.value = []
  videoFileList.value = []
}

function handleVideoChange(file) {
  if (file.raw.size > 100 * 1024 * 1024) {
    proxy.$modal.msgError('视频不能超过 100MB')
    videoFileList.value = []
    return
  }
  selectedVideo.value = file.raw
  videoPreviewUrl.value = URL.createObjectURL(file.raw)
  result.value = null
}

function handleMatch() {
  const file = inputMode.value === 'video' ? selectedVideo.value : selectedFile.value
  if (!file) return

  // 匹配暂不支持视频
  if (inputMode.value === 'video') {
    proxy.$modal.msgWarning('视频匹配功能开发中，请选择图片模式')
    return
  }

  matching.value = true
  const formData = new FormData()
  formData.append('image', file)

  // 先提交任务获取 taskId
  matchStar(formData).then((res) => {
    const taskId = res.data
    if (!taskId) {
      throw new Error('获取任务ID失败')
    }
    // 轮询获取结果
    pollMatchResult(taskId)
  }).catch(() => {
    proxy.$modal.msgError('姿态匹配失败，请稍后重试')
    matching.value = false
  })
}

function pollMatchResult(taskId) {
  getPoseTask(taskId).then((res) => {
    const data = res.data
    // 任务处理中，继续轮询
    if (data.status === '0') {
      setTimeout(() => pollMatchResult(taskId), 1500)
      return
    }
    // 任务完成
    if (data.status === '1') {
      result.value = data
      proxy.$modal.msgSuccess('匹配完成')
      loadHistory()
    } else {
      proxy.$modal.msgError('匹配失败，请重试')
    }
    matching.value = false
  }).catch(() => {
    proxy.$modal.msgError('获取结果失败，请稍后重试')
    matching.value = false
  })
}

function handleMatchSubmit() {
  const file = inputMode.value === 'video' ? selectedVideo.value : selectedFile.value
  if (!file) return

  if (inputMode.value === 'video') {
    proxy.$modal.msgWarning('视频匹配功能开发中，请选择图片模式')
    return
  }

  matching.value = true
  const formData = new FormData()
  formData.append('image', file)

  matchStar(formData).then((res) => {
    const resolved = resolveMatchSubmitResponse(res.data)

    if (resolved.mode === 'direct') {
      finishMatchResult(resolved.result)
      return
    }

    pollMatchResultCompat(resolved.taskId)
  }).catch(() => {
    proxy.$modal.msgError('姿态匹配失败，请稍后重试')
    matching.value = false
  })
}

function pollMatchResultCompat(taskId) {
  getPoseTask(taskId).then((res) => {
    const data = res.data

    if (isCompletedMatchResult(data)) {
      finishMatchResult(data)
      return
    }

    if (data?.status === '0') {
      setTimeout(() => pollMatchResultCompat(taskId), 1500)
      return
    }

    if (data?.status === '1') {
      finishMatchResult(data)
      return
    }

    proxy.$modal.msgError('匹配失败，请重试')
    matching.value = false
  }).catch(() => {
    proxy.$modal.msgError('获取结果失败，请稍后重试')
    matching.value = false
  })
}

function finishMatchResult(data) {
  result.value = data
  proxy.$modal.msgSuccess('匹配完成')
  loadHistory()
  matching.value = false
}

function handleMatchSubmitV2() {
  const file = inputMode.value === 'video' ? selectedVideo.value : selectedFile.value
  if (!file) return

  matching.value = true

  if (inputMode.value === 'video') {
    doVideoMatch()
    return
  }

  const formData = new FormData()
  formData.append('image', file)
  submitMatchFormDataV2(formData)
}

function submitMatchFormDataV2(formData) {
  matchStar(formData).then((res) => {
    const resolved = resolveMatchSubmitResponse(res.data)

    if (resolved.mode === 'direct') {
      finishMatchResult(resolved.result)
      return
    }

    pollMatchResultCompat(resolved.taskId)
  }).catch(() => {
    proxy.$modal.msgError('姿态匹配失败，请稍后重试')
    matching.value = false
  })
}

async function doVideoMatch() {
  if (!selectedVideo.value || !videoPreviewUrl.value) {
    matching.value = false
    return
  }

  try {
    const analyzeFormData = new FormData()
    analyzeFormData.append('video', selectedVideo.value)
    const analyzeRes = await analyzeVideo(analyzeFormData)
    const normalized = normalizeVideoResultPayload(analyzeRes.data)
    const frames = (normalized.keyFrames || []).map((frame) => ({
      ...frame,
      thumbnailUrl: frame.thumbnailUrl || ''
    }))

    if (!frames.length && !(normalized.keypoints || []).length) {
      throw new Error('未检测到可用的视频关键帧')
    }

    if (frames.length) {
      await generateKeyFrameThumbnails(videoPreviewUrl.value, frames)
    }

    const representativeFrame = pickRepresentativeFrame(frames)
    const frameBlob = await captureFrameBlob(
      videoPreviewUrl.value,
      representativeFrame?.timestampSec ?? 0
    )

    previewUrl.value = representativeFrame?.thumbnailUrl || URL.createObjectURL(frameBlob)

    const frameFormData = new FormData()
    frameFormData.append('image', frameBlob, buildVideoMatchFrameName(selectedVideo.value?.name))
    submitMatchFormDataV2(frameFormData)
  } catch (error) {
    const backendMsg = error?.response?.data?.msg || error?.response?.data?.message
    const message = backendMsg || error?.message || '视频匹配失败'
    proxy.$modal.msgError(message)
    matching.value = false
  }
}

function buildVideoMatchFrameName(fileName) {
  const raw = String(fileName || 'pose-video').replace(/\.[^.]+$/, '').trim()
  return `${raw || 'pose-video'}-match-frame.jpg`
}

function parseTop1(matchResultStr) {
  try {
    return extractTopMatchSummary(matchResultStr).topMatchName || '-'
  } catch { return '-' }
}

function parseTop1Sim(matchResultStr) {
  try {
    const similarity = extractTopMatchSummary(matchResultStr).topSimilarity
    return similarity > 0 ? `${formatSimilarityPercent(similarity).toFixed(1)}%` : '-'
  } catch { return '-' }
}

function loadHistory() {
  histLoading.value = true
  listPoseHistory(histParams).then((res) => {
    historyList.value = res.rows || []
    histTotal.value = res.total || 0
  }).finally(() => { histLoading.value = false })
}

function handleDelete(row) {
  proxy.$modal.confirm(`确认删除记录 #${row.taskId} 吗？`).then(() => delPoseTask(row.taskId)).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    loadHistory()
  }).catch(() => {})
}

onMounted(() => {
  loadHistory()
  registerAgentPageContext('pose-match', pageContext)
})

onUnmounted(() => {
  unregisterAgentPageContext('pose-match')
})
</script>

<style lang="scss" scoped>
@use '../../pose-analyze.scss';
@use '../../pose-common.scss' as *;

.pose-match-page {
  padding: 20px;
  --pose-surface: var(--bs-bg-dark, #ffffff);
  --pose-surface-soft: var(--bs-bg-dark-hover, #f8fafc);
  --pose-border: var(--bs-border, #e2e8f0);
  --pose-text-main: var(--bs-text-primary, #0f172a);
  --pose-text-sub: var(--bs-text-secondary, #64748b);
  --pose-accent: var(--bs-primary, #2563eb);
  --pose-accent-soft: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.08);
  --pose-header-bg: linear-gradient(180deg, #f8fbff, #f1f5f9);
  --pose-row-alt: rgba(148, 163, 184, 0.05);
  --pose-row-hover: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.1);
  --pose-page-btn-bg: var(--bs-bg-dark, #ffffff);
  --pose-page-btn-hover: var(--bs-bg-dark-hover, #eff6ff);
  --pose-page-btn-border: var(--bs-border, #d7dee8);
  --pose-page-btn-text: var(--bs-text-secondary, #475569);
  --pose-hover-border: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.35);
  --pose-hover-shadow: 0 14px 34px rgba(var(--bs-primary-rgb, 37, 99, 235), 0.16);
  --pose-upload-bg: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.08);
  --pose-upload-border: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.32);
  --pose-upload-dashed: var(--bs-primary, #00a6ff);
  --pose-upload-text: var(--bs-text-primary, #0f172a);
  --pose-upload-footer-bg: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.12);
  --pose-upload-file-text: var(--bs-text-secondary, #334155);
  --pose-upload-icon-bg: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.16);
  --pose-history-icon-border: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.3);
  --pose-history-icon-bg: linear-gradient(135deg,
    rgba(var(--bs-primary-rgb, 37, 99, 235), 0.18),
    rgba(var(--bs-primary-rgb, 37, 99, 235), 0.06));
  --pose-history-icon-color: var(--bs-primary, #0ea5e9);
  --pose-history-icon-shadow: 0 0 0 3px rgba(var(--bs-primary-rgb, 37, 99, 235), 0.08);
}

@include pose-shared-layout();
@include pose-shared-orb-buttons();
@include pose-shared-table();
@include pose-shared-history-card();
@include pose-shared-dark-vars('.pose-match-page');

.feature-page-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 24px;
  text-align: left;
}

.page-title {
  --stats-title-color: #0f172a;
  --stats-title-shine: rgba(255, 255, 255, 0.98);
  display: inline-block;
  margin: 0;
  padding-left: 0 !important;
  font-size: 2.52rem;
  font-weight: 800;
  line-height: 1.14;
  letter-spacing: 0.015em;
  color: transparent;
  background-image: linear-gradient(
    115deg,
    var(--stats-title-color) 0%,
    var(--stats-title-color) 35%,
    var(--stats-title-shine) 50%,
    var(--stats-title-color) 65%,
    var(--stats-title-color) 100%
  );
  background-size: 200% auto;
  background-position: 150% center;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: pose-match-title-shine 2.4s linear infinite;
}

.page-title::before {
  display: none !important;
  content: none !important;
}

.page-subtitle {
  margin: 0;
  max-width: 760px;
  font-size: 14px;
  line-height: 1.75;
  font-weight: 500;
  letter-spacing: 0.01em;
  color: #64748b;
}

@keyframes pose-match-title-shine {
  0% {
    background-position: 150% center;
  }

  100% {
    background-position: -50% center;
  }
}

// 历史记录卡片样式
.upload-card {
  margin-bottom: 20px;
}

.top-panels {
  align-items: stretch;
}

.top-panel-col {
  display: flex;
}

.top-upload-card,
.result-card {
  width: 100%;

  :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
  }
}

.top-upload-card :deep(.el-card__body) {
  overflow: hidden;
}

.glass-radio-group {
  border: 1px solid var(--pose-border);
  border-radius: 12px;
  overflow: hidden;

  label {
    position: relative;
  }

  label + input + label::before {
    content: '';
    position: absolute;
    left: 0;
    top: 8px;
    bottom: 8px;
    width: 1px;
    background: var(--pose-border);
  }
}

.preview-thumb {
  margin-top: 14px;
  text-align: center;
  padding: 10px;
  border-radius: 12px;
  position: relative;
  overflow: hidden;
  border: 1px solid var(--pose-border);
  background: linear-gradient(180deg, color-mix(in srgb, var(--pose-surface, #ffffff) 92%, transparent), color-mix(in srgb, var(--pose-surface-soft, #eff6ff) 88%, transparent));
}

.preview-thumb::before,
.preview-thumb::after {
  content: '';
  position: absolute;
  border-radius: 999px;
  pointer-events: none;
}

.preview-thumb::before {
  width: 120px;
  height: 120px;
  top: -38px;
  left: -22px;
  background: radial-gradient(circle, rgba(59, 130, 246, 0.14), transparent 72%);
}

.preview-thumb::after {
  width: 140px;
  height: 140px;
  right: -34px;
  bottom: -52px;
  background: radial-gradient(circle, rgba(249, 115, 22, 0.13), transparent 72%);
}

.thumb-img,
.thumb-video {
  position: relative;
  z-index: 1;
  max-width: 100%;
  max-height: 200px;
  border-radius: 10px;
  border: 1px solid var(--pose-border);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
}

.action-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
  padding-top: 6px;
  margin-left: 0;
  justify-content: flex-start;
  flex-wrap: wrap;
}

.action-bar .btn-wrapper {
  margin-left: 0;
}

@media (max-width: 768px) {
  .action-bar {
    margin-left: 0;
  }
}

.match-action-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  font-size: 13px;
  color: var(--pose-text-sub);
}

.result-panel {
  padding: 14px;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  box-sizing: border-box;
  border-radius: 16px;
  border: 1px solid var(--pose-border);
  background: linear-gradient(165deg, var(--pose-surface), var(--pose-surface-soft));
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.result-panel::-webkit-scrollbar {
  width: 0;
  height: 0;
  display: none;
}

.result-card {
  border-radius: 16px;
  border: 1px solid var(--pose-border);
  background: linear-gradient(165deg, var(--pose-surface), var(--pose-surface-soft));
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
  transition: all 0.28s ease;
  margin-bottom: 20px;

  &:hover {
    box-shadow: 0 14px 34px rgba(15, 23, 42, 0.12);
  }

  :deep(.el-card__body) {
    padding: 14px;
    min-height: 0;
  }
}

.result-card--filled {
  min-height: 760px;
  height: 760px;

  :deep(.el-card__body) {
    height: 100%;
    overflow: hidden;
  }
}

.result-card--empty {
  min-height: 470px;
  height: auto;
}

.result-empty {
  width: 100%;
  height: 100%;
  min-height: 0;
  border-radius: 16px;
  border: 1px solid var(--pose-border);
  background: linear-gradient(165deg, var(--pose-surface), var(--pose-surface-soft));
  padding: 24px 0;
}

.history-card {
  .history-header__icon {
    border: 1px solid var(--pose-history-icon-border);
    background: var(--pose-history-icon-bg);
    color: var(--pose-history-icon-color);
    box-shadow: var(--pose-history-icon-shadow);
  }
}
</style>

<!-- 不 scoped，确保深色主题能命中 .dark -->
<style lang="scss">
.dark,
.theme-dark,
html.dark,
html.theme-dark,
body.dark,
body.theme-dark {
  .pose-match-page .page-title {
    --stats-title-color: #ffffff;
    --stats-title-shine: rgba(17, 24, 39, 0.92);
  }
  .pose-match-page .page-subtitle {
    color: rgba(226, 232, 240, 0.72);
  }
  .pose-match-page {
    background: var(--bs-bg-darkest) !important;
  }
  .pose-match-page .top-upload-card,
  .pose-match-page .top-upload-card.el-card {
    background: linear-gradient(155deg, var(--bs-bg-dark), var(--bs-bg-dark-hover)) !important;
    border-color: var(--bs-border) !important;
  }
  .pose-match-page .top-upload-card .el-card__body {
    background: transparent !important;
  }
  .pose-match-page .result-card,
  .pose-match-page .result-card.el-card {
    background: linear-gradient(155deg, var(--bs-bg-dark), var(--bs-bg-dark-hover)) !important;
    border-color: var(--bs-border) !important;
  }
  .pose-match-page .result-card .el-card__body {
    background: transparent !important;
  }
  .pose-match-page .result-empty {
    background: linear-gradient(155deg, var(--bs-bg-dark), var(--bs-bg-dark-hover)) !important;
    border-color: var(--bs-border) !important;
  }
  .pose-match-page .glass-radio-group {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
  }
  .pose-match-page .glass-radio-group label {
    color: var(--bs-text-primary) !important;
  }
  .pose-match-page .glass-radio-group label + input + label::before {
    background: var(--bs-border) !important;
  }
  .pose-match-page .result-panel,
  .pose-match-page .result-empty {
    background: linear-gradient(165deg, var(--bs-bg-dark), var(--bs-bg-dark-hover)) !important;
    border-color: var(--bs-border) !important;
  }

  .pose-match-page .preview-thumb {
    background: linear-gradient(180deg,
      color-mix(in srgb, var(--bs-bg-dark) 92%, transparent),
      color-mix(in srgb, var(--bs-bg-dark-hover) 88%, transparent)) !important;
    border: 1px solid var(--bs-border) !important;
  }

  .pose-match-page .preview-thumb::before {
    background: radial-gradient(circle, rgba(96, 165, 250, 0.24), transparent 72%) !important;
  }

  .pose-match-page .preview-thumb::after {
    background: radial-gradient(circle, rgba(251, 146, 60, 0.2), transparent 72%) !important;
  }

  .pose-match-page .thumb-img,
  .pose-match-page .thumb-video {
    border-color: var(--bs-border) !important;
    box-shadow: 0 6px 18px rgba(2, 6, 23, 0.24) !important;
  }
  .pose-match-page .el-empty {
    --el-empty-fill-color-0: var(--bs-bg-dark);
    --el-empty-fill-color-1: var(--bs-bg-dark-hover);
    --el-empty-fill-color-2: var(--bs-border);
  }
  .pose-match-page .el-empty__description {
    color: var(--bs-text-secondary) !important;
  }
  .pose-match-page .action-bar .el-button:not(.el-button--primary) {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
    color: var(--bs-text-primary) !important;
  }
  .pose-match-page .pose-upload .el-upload-dragger {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
  }
  .pose-match-page .pose-upload .el-upload-dragger:hover {
    border-color: var(--bs-primary) !important;
  }
  .pose-match-page .pose-upload .el-upload-dragger.is-dragover {
    background: var(--bs-bg-dark) !important;
    border-color: var(--bs-primary) !important;
  }
  /* 上传素材区域：参考动作拆解，红底白字深色风格 */
  .pose-match-page .pose-upload.pose-upload-custom .upload-card {
    background:
      linear-gradient(180deg, rgba(20, 24, 33, 0.98), rgba(13, 17, 24, 0.96)) !important;
    border-color: rgba(239, 68, 68, 0.45) !important;
    box-shadow:
      0 18px 34px rgba(0, 0, 0, 0.32),
      inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
  }
  .pose-match-page .pose-upload.pose-upload-custom .upload-card-header {
    background: linear-gradient(180deg, rgba(255, 77, 77, 0.08), rgba(255, 77, 77, 0.02)) !important;
    border-color: rgba(239, 68, 68, 0.6) !important;
    color: var(--bs-text-primary) !important;
  }
  .pose-match-page .pose-upload.pose-upload-custom .upload-card-header svg,
  .pose-match-page .pose-upload.pose-upload-custom .upload-card-header p {
    color: var(--bs-text-primary) !important;
    stroke: var(--bs-text-primary) !important;
  }
  .pose-match-page .pose-upload.pose-upload-custom .upload-card-footer {
    background: linear-gradient(135deg, rgba(239, 68, 68, 0.14), rgba(249, 115, 22, 0.08)) !important;
    color: var(--bs-text-primary) !important;
  }
  .pose-match-page .pose-upload.pose-upload-custom .upload-card-footer svg {
    color: var(--bs-text-primary) !important;
    background-color: rgba(239, 68, 68, 0.25) !important;
    stroke: var(--bs-text-primary) !important;
  }
  .pose-match-page .pose-upload.pose-upload-custom .upload-card-footer p {
    color: var(--bs-text-secondary) !important;
  }
  .pose-match-page .el-upload__tip {
    color: var(--bs-text-tertiary) !important;
  }
  .pose-match-page .action-bar .btn.btn-analyze {
    --button-color: #171c25;
    --highlight-color-hue: 8deg;
    background: linear-gradient(160deg, rgba(120, 28, 28, 0.96), rgba(63, 15, 20, 0.98)) !important;
    border: 1px solid rgba(255, 119, 92, 0.4) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.12),
      inset 0 -10px 22px rgba(35, 8, 12, 0.42),
      0 10px 24px rgba(0, 0, 0, 0.3),
      0 14px 30px rgba(127, 29, 29, 0.22) !important;
  }
  .pose-match-page .action-bar .btn.btn-analyze::before {
    background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.02)) !important;
    box-shadow:
      0 -8px 8px -6px rgba(255, 255, 255, 0.08) inset,
      1px 1px 1px rgba(255, 255, 255, 0.08),
      -1px -1px 1px rgba(0, 0, 0, 0.26) !important;
  }
  .pose-match-page .action-bar .btn.btn-analyze::after {
    background-image: linear-gradient(
      0deg,
      rgba(255, 255, 255, 0.18),
      rgba(255, 129, 92, 0.28),
      rgba(255, 94, 94, 0.16) 18%,
      transparent
    ) !important;
  }
  .pose-match-page .action-bar .btn.btn-analyze .btn-letter {
    color: rgba(255, 244, 238, 0.92) !important;
    text-shadow: 0 0 6px rgba(255, 112, 72, 0.18) !important;
  }
  .pose-match-page .action-bar .btn.btn-analyze .btn-svg {
    stroke: rgba(255, 235, 228, 0.88) !important;
    filter: drop-shadow(0 0 3px rgba(255, 112, 72, 0.22)) !important;
  }
  .pose-match-page .action-bar .btn.btn-analyze:hover {
    border-color: rgba(255, 154, 121, 0.54) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.14),
      inset 0 -10px 22px rgba(35, 8, 12, 0.36),
      0 12px 28px rgba(0, 0, 0, 0.34),
      0 18px 34px rgba(127, 29, 29, 0.26) !important;
  }
  .pose-match-page .action-bar .btn.btn-analyze.is-loading {
    background: linear-gradient(160deg, rgba(132, 52, 39, 0.94), rgba(72, 25, 29, 0.98)) !important;
    border-color: rgba(255, 145, 120, 0.34) !important;
  }
  .pose-match-page .action-bar .btn.btn-analyze:disabled:not(.is-loading) {
    background: linear-gradient(160deg, rgba(48, 55, 68, 0.94), rgba(30, 36, 48, 0.98)) !important;
    border-color: rgba(107, 114, 128, 0.32) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.08),
      0 10px 22px rgba(0, 0, 0, 0.24) !important;
  }
  .pose-match-page .action-bar .btn.btn-analyze:disabled:not(.is-loading) .btn-letter {
    color: rgba(226, 232, 240, 0.76) !important;
    text-shadow: none !important;
  }
  .pose-match-page .action-bar .btn.btn-analyze:disabled:not(.is-loading) .btn-svg {
    stroke: rgba(203, 213, 225, 0.72) !important;
    filter: none !important;
  }
  .pose-match-page .action-bar .el-button--primary {
    background: linear-gradient(135deg, var(--bs-primary, #ff4d4d), var(--bs-primary-dark, #cc0000)) !important;
    border: 1px solid var(--bs-primary, #ff4d4d) !important;
  }
  .pose-match-page .action-bar .el-button--primary:hover {
    box-shadow: 0 4px 15px rgba(255, 77, 77, 0.42) !important;
  }
  .pose-match-page .refresh-wrap .icon-btn {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
    color: var(--bs-text-secondary) !important;
  }
  .pose-match-page .refresh-wrap .icon-btn[data-social='refresh'] .filled {
    background: var(--bs-primary, #2563eb) !important;
  }
  .pose-match-page .action-orbs .icon-btn {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
    color: var(--bs-text-secondary) !important;
  }
  .pose-match-page .action-orbs .icon-btn[data-social='clean'] .filled {
    background: var(--bs-error, #ef4444) !important;
  }
  .pose-match-page .action-orbs .tooltip {
    background: #1f2937 !important;
    color: #f9fafb !important;
  }
  .pose-match-page .card-title {
    color: var(--bs-text-primary) !important;
  }
  .pose-match-page .card-title .el-icon {
    color: var(--bs-primary) !important;
  }
  /* 历史记录表头暗色覆盖 */
  .pose-match-page .history-table th.el-table__cell {
    color: var(--bs-text-primary) !important;
    background: var(--bs-bg-dark-hover) !important;
    border-bottom-color: var(--bs-border) !important;
  }
  .pose-match-page .history-table td.el-table__cell {
    color: var(--bs-text-secondary) !important;
    border-bottom-color: var(--bs-border) !important;
  }
  .pose-match-page .history-table .el-table__row:nth-child(2n) > td.el-table__cell {
    background: rgba(255, 255, 255, 0.03) !important;
  }
  .pose-match-page .history-table .el-table__row:hover > td.el-table__cell {
    background: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.12) !important;
  }
  .pose-match-page .history-card .el-card__header {
    background: transparent !important;
    border-color: var(--bs-border) !important;
  }
  .pose-match-page .history-header {
    border-bottom-color: var(--bs-border) !important;
  }
  .pose-match-page .history-header__title,
  .pose-match-page .history-header__label {
    color: var(--bs-text-primary) !important;
  }
}
</style>
