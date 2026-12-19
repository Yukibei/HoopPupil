<template>
  <div ref="pageRootRef" class="feature-page avatar-page" data-agent-key="ai-avatar-root">
    <div class="feature-page-header avatar-header">
      <div class="avatar-header__title">
        <div class="avatar-header__copy">
          <ReidAnimatedTitle text="头像生成" tag="h1" size="2.5rem" tracking="0.04em" />
          <p class="page-desc avatar-header__desc">上传照片，选择篮球风格模板，系统异步生成头像结果，完成后可直接下载或设为当前账号头像。</p>
        </div>
      </div>
    </div>

    <div class="feature-content">
      <el-row :gutter="20" class="top-panels top-panels--triple">
        <el-col :xl="7" :lg="8" :md="24" class="panel-col">
          <el-card shadow="never" class="style-card" data-agent-key="style-selector">
            <template #header>
              <div class="card-title">
                <el-icon><MagicStick /></el-icon>
                <span>风格模板</span>
              </div>
            </template>
            <StyleSelector v-model="selectedStyle" />

            <div class="style-help">
              <div class="style-help__title">当前模板提示</div>
              <p>{{ activeStyle.promptHint }}</p>
            </div>

            <div class="generate-bar">
              <button
                type="button"
                class="generate-avatar-btn"
                data-agent-key="generate-btn"
                :class="{ 'is-shooting': shootAnimating }"
                :disabled="!fileList.length || generating"
                @click="handleGenerateWithShot"
              >
                <span class="btn-icon-stage" aria-hidden="true">
                  <img class="btn-icon" :src="avatarGuyIcon" alt="" />
                </span>
                <span class="btn-now">{{ generating ? '生成中...' : 'now!' }}</span>
                <span class="btn-play">{{ generating ? '请稍候' : '生成头像' }}</span>
              </button>
              <ul class="guide-list">
                <li>提交后自动轮询任务状态，完成结果会同步进入历史记录。</li>
                <li>推荐先使用“灌篮高手”或“NBA 2K”风格，出图更稳定。</li>
              </ul>
            </div>
          </el-card>
        </el-col>

        <el-col :xl="7" :lg="8" :md="24" class="panel-col">
          <el-card shadow="never" class="upload-card top-upload-card" data-agent-key="upload-area">
            <template #header>
              <div class="card-title">
                <el-icon><UploadFilled /></el-icon>
                <span>上传素材</span>
              </div>
            </template>

            <div class="upload-block-shift">
              <el-upload
                ref="uploadRef"
                class="avatar-upload"
                drag
                :auto-upload="false"
                :limit="1"
                accept=".jpg,.jpeg,.png,.webp"
                :show-file-list="false"
                :on-change="handleFileChange"
                :on-exceed="handleExceed"
              >
                <UploadCardShell
                  :preview-url="previewUrl"
                  :file-name="uploadedFileName"
                  empty-file-label="Not selected file"
                  @remove="clearFile"
                />
              </el-upload>

              <div class="upload-note" role="note" aria-label="上传建议">
                <span class="upload-note__dot"></span>
                <p>建议使用背景干净、人物主体清晰的照片，生成完成后可直接设为账号头像。</p>
              </div>
            </div>
          </el-card>
        </el-col>

        <el-col :xl="10" :lg="8" :md="24" class="panel-col">
          <el-card shadow="never" class="result-card result-card--top" data-agent-key="result-area">
            <template #header>
              <div class="card-title card-title--between">
                <span class="card-title__main">
                  <el-icon><PictureFilled /></el-icon>
                  <span>生成结果</span>
                </span>
                <span class="card-title__sub">
                  {{ currentTask ? `当前风格：${styleMeta(currentTask.style).label}` : '提交任务后在这里查看生成结果' }}
                </span>
              </div>
            </template>

            <AvatarResult :task="currentTask" @apply="handleApply" />
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="24" class="bottom-panels">
        <el-col :xl="8" :lg="9" :md="24" class="panel-col">
          <el-card shadow="never" class="jersey-card">
            <template #header>
              <div class="card-title">
                <el-icon><MagicStick /></el-icon>
                <span>AI 球衣生成</span>
              </div>
            </template>

            <JerseyCustomizer
              ref="jerseyRef"
              :source-avatar-id="jerseySourceId"
              @submitted="handleJerseySubmit"
            />
          </el-card>
        </el-col>

        <el-col :xl="16" :lg="15" :md="24" class="panel-col">
          <el-card shadow="never" class="history-card">
            <template #header>
              <div class="history-header">
                <div class="history-header__title">
                  <span class="history-header__icon">
                    <el-icon><Clock /></el-icon>
                  </span>
                  <span class="history-header__label">历史生成记录</span>
                </div>
                <div class="history-header__actions">
                  <div class="refresh-wrap" @click="fetchHistory" role="button" aria-label="刷新历史记录">
                    <button type="button" class="icon-btn" data-social="refresh" aria-label="刷新历史记录">
                      <span class="filled"></span>
                      <el-icon><Refresh /></el-icon>
                    </button>
                  </div>
                </div>
              </div>
            </template>

            <el-table
              v-loading="historyLoading"
              :data="historyList"
              size="small"
              class="history-table"
              :row-class-name="historyRowClassName"
              @row-click="selectHistoryTask"
            >
              <el-table-column label="ID" width="72" align="center">
                <template #default="scope">
                  <span class="history-id">{{ scope.row.avatarId }}</span>
                </template>
              </el-table-column>

              <el-table-column label="风格" min-width="110" align="center">
                <template #default="scope">
                  <span class="style-name">{{ styleMeta(scope.row.style).label }}</span>
                </template>
              </el-table-column>

              <el-table-column label="状态" width="88" align="center">
                <template #default="scope">
                  <el-tag :type="statusMeta(scope.row.status).type" effect="dark" round size="small">
                    {{ statusMeta(scope.row.status).label }}
                  </el-tag>
                </template>
              </el-table-column>

              <el-table-column label="预览" min-width="160" align="center">
                <template #default="scope">
                  <div class="history-preview">
                    <div class="history-thumb">
                      <el-image :src="resolveAsset(scope.row.sourceImg)" fit="cover" class="history-thumb__image" />
                    </div>
                    <div class="history-thumb history-thumb--result">
                      <el-image
                        v-if="scope.row.resultImg"
                        :src="resolveAsset(scope.row.resultImg)"
                        fit="cover"
                        class="history-thumb__image"
                        :preview-src-list="[resolveAsset(scope.row.resultImg)]"
                        preview-teleported
                      />
                      <div v-else class="history-thumb__placeholder">{{ statusMeta(scope.row.status).label }}</div>
                    </div>
                  </div>
                </template>
              </el-table-column>

              <el-table-column label="耗时" width="84" align="center">
                <template #default="scope">
                  {{ scope.row.costMs ? `${(scope.row.costMs / 1000).toFixed(1)}s` : '-' }}
                </template>
              </el-table-column>

              <el-table-column
                label="创建时间"
                prop="createTime"
                width="158"
                align="center"
                class-name="history-col-time"
              />

              <el-table-column label="操作" width="140" align="center" class-name="history-col-actions">
                <template #default="scope">
                  <ul class="action-orbs" @click.stop>
                    <li v-if="scope.row.status === '1'" class="icon-content">
                      <button type="button" class="icon-btn" data-social="download" aria-label="下载" @click.stop="handleDownload(scope.row)">
                        <span class="filled"></span>
                        <el-icon><Download /></el-icon>
                      </button>
                      <div class="tooltip">下载</div>
                    </li>
                    <li v-if="scope.row.status === '1'" class="icon-content">
                      <button type="button" class="icon-btn" data-social="apply" aria-label="设为头像" @click.stop="handleApply(scope.row)">
                        <span class="filled"></span>
                        <el-icon><UserFilled /></el-icon>
                      </button>
                      <div class="tooltip">设为头像</div>
                    </li>
                    <li class="icon-content">
                      <button type="button" class="icon-btn" data-social="clean" aria-label="删除" @click.stop="handleDelete(scope.row)">
                        <span class="filled"></span>
                        <el-icon><Delete /></el-icon>
                      </button>
                      <div class="tooltip">删除</div>
                    </li>
                  </ul>
                </template>
              </el-table-column>
            </el-table>

            <pagination
              v-show="historyTotal > 0"
              :total="historyTotal"
              v-model:page="historyQuery.pageNum"
              v-model:limit="historyQuery.pageSize"
              @pagination="fetchHistory"
            />
          </el-card>
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script setup name="AiAvatar">
import { computed, getCurrentInstance, onMounted, onUnmounted, reactive, ref } from 'vue'
import {
  Clock,
  Delete,
  Download,
  MagicStick,
  PictureFilled,
  Refresh,
  UploadFilled,
  UserFilled
} from '@element-plus/icons-vue'
import useUserStore from '@/store/modules/user'
import { getResourceUrl } from '@/utils/common'
import { isHttp } from '@/utils/validate'
import { applyAvatar, delAvatar, generateAvatar, generateJersey, getAvatarTask, listAvatar } from '@/api/ai/avatar'
import AvatarResult from './components/AvatarResult.vue'
import JerseyCustomizer from './components/JerseyCustomizer.vue'
import StyleSelector from './components/StyleSelector.vue'
import ReidAnimatedTitle from '@/views/reid/components/ReidAnimatedTitle.vue'
import { AVATAR_STATUS_MAP, AVATAR_STYLE_MAP, AVATAR_STYLE_OPTIONS, getStyleLabel } from './styleMeta'
import { normalizeAvatarUploadFile } from './avatarUploadNormalizer'
import UploadCardShell from '@/components/ballshow/UploadCardShell.vue'
import avatarGuyIcon from '@/assets/images/button-icons/avatar-guy.svg'
import { usePageAgent } from '@/components/ai-agent/manifest/usePageAgent.js'
import aiAvatarManifest from '@/components/ai-agent/manifests/aiAvatarManifest.js'

const { proxy } = getCurrentInstance()
const userStore = useUserStore()

const uploadRef = ref(null)
const jerseyRef = ref(null)
const fileList = ref([])
const previewUrl = ref('')
const generating = ref(false)
const shootAnimating = ref(false)
const selectedStyle = ref('slam_dunk')
const currentTask = ref(null)
const historyLoading = ref(false)
const historyList = ref([])
const historyTotal = ref(0)
const historyQuery = reactive({ pageNum: 1, pageSize: 8 })

const pageRootRef = ref(null)
usePageAgent(aiAvatarManifest, {
  rootRef: pageRootRef,
  getResultSummary: () => ({
    status: generating.value ? 'generating' : (currentTask.value?.status || null),
    styleName: selectedStyle.value,
    historyCount: historyList.value.length
  }),
  onSetField: (key, value) => {
    if (key === 'style') selectedStyle.value = value
  },
  onUpload: (file) => {
    // AI agent 上传用户聊天附件到头像页
    revokePreviewUrl()
    previewUrl.value = URL.createObjectURL(file)
    fileList.value = [{ raw: file, name: file.name, status: 'ready' }]
  },
  onTriggerButton: (buttonKey) => {
    if (buttonKey === 'generate-btn') {
      handleGenerateWithShot()
    }
  }
})

let pollingTimer = null
let shootTimer = null

const activeStyle = computed(() => AVATAR_STYLE_MAP[selectedStyle.value] || AVATAR_STYLE_OPTIONS[0])
const uploadedFileName = computed(() => fileList.value[0]?.name || fileList.value[0]?.raw?.name || '已上传图片')
const jerseySourceId = computed(() => {
  if (currentTask.value?.status === '1' && currentTask.value?.avatarId) {
    return currentTask.value.avatarId
  }
  return null
})

function resolveAsset(url) {
  if (!url) return ''
  if (url.startsWith('blob:') || url.startsWith('data:') || isHttp(url)) {
    return url
  }
  return getResourceUrl(url)
}

function styleMeta(style) {
  return getStyleLabel(style)
}

function statusMeta(status) {
  return AVATAR_STATUS_MAP[status] || { label: '未知', type: 'info' }
}

function historyRowClassName({ row }) {
  return currentTask.value?.avatarId === row.avatarId ? 'history-row--active' : ''
}

function revokePreviewUrl() {
  if (previewUrl.value && previewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value)
  }
}

function normalizeTask(task = {}, fallback = {}) {
  return {
    ...task,
    ...fallback,
    sourceImg: task.sourceImg || fallback.sourceImg || '',
    resultImg: task.resultImg || fallback.resultImg || '',
    style: task.style || fallback.style || selectedStyle.value,
    status: task.status || fallback.status || '0'
  }
}

function handleFileChange(file, uploadFiles) {
  const rawFile = file?.raw
  const name = file?.name || rawFile?.name || ''
  const validType = /\.(jpg|jpeg|png|webp)$/i.test(name)

  if (!rawFile || !validType) {
    proxy.$modal.msgError('仅支持 JPG、PNG、WEBP 图片')
    clearFile()
    return
  }

  if (rawFile.size > 5 * 1024 * 1024) {
    proxy.$modal.msgError('图片不能超过 5MB')
    clearFile()
    return
  }

  revokePreviewUrl()
  previewUrl.value = URL.createObjectURL(rawFile)
  fileList.value = uploadFiles.slice(-1)
}

function handleExceed() {
  proxy.$modal.msgWarning('一次只能上传一张图片，请先移除当前图片')
}

function clearFile() {
  revokePreviewUrl()
  previewUrl.value = ''
  fileList.value = []
  if (uploadRef.value) {
    uploadRef.value.clearFiles()
  }
}

async function handleGenerate() {
  const rawFile = fileList.value[0]?.raw
  if (!rawFile) {
    proxy.$modal.msgWarning('请先上传照片')
    return
  }

  generating.value = true
  stopPolling()

  try {
    const uploadFile = await normalizeAvatarUploadFile(rawFile)
    const formData = new FormData()
    formData.append('image', uploadFile, uploadFile.name)
    formData.append('style', selectedStyle.value)

    const res = await generateAvatar(formData)
    const avatarTask = res?.data || res
    if (avatarTask?.avatarId) {
      currentTask.value = avatarTask
      startPolling(avatarTask.avatarId)
    }

    proxy.$modal.msgSuccess('头像生成任务已提交')
    fetchHistory()
  } catch (error) {
    proxy.$modal.msgError(error?.message || '生成任务提交失败')
  } finally {
    generating.value = false
  }
}

function handleGenerateWithShot() {
  if (!fileList.value.length || generating.value) return

  shootAnimating.value = true
  if (shootTimer) {
    clearTimeout(shootTimer)
  }
  shootTimer = setTimeout(() => {
    shootAnimating.value = false
    shootTimer = null
  }, 650)

  handleGenerate()
}

function startPolling(avatarId) {
  stopPolling()
  let attempts = 0

  pollingTimer = setInterval(async () => {
    attempts += 1
    try {
      const res = await getAvatarTask(avatarId)
      const data = res.data
      if (!data) return

      currentTask.value = normalizeTask(data, {
        sourceImg: currentTask.value?.sourceImg || previewUrl.value,
        style: currentTask.value?.style || selectedStyle.value
      })

      if (data.status === '1' || data.status === '2') {
        stopPolling()
        fetchHistory()
      }
    } catch (error) {
      stopPolling()
    }

    if (attempts >= 60) {
      stopPolling()
      proxy.$modal.msgWarning('任务轮询超时，请手动刷新历史记录查看结果')
    }
  }, 2500)
}

function stopPolling() {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
}

async function fetchHistory() {
  historyLoading.value = true
  try {
    const res = await listAvatar(historyQuery)
    historyList.value = (res.rows || []).map((item) => normalizeTask(item))
    historyTotal.value = res.total || 0

    if (currentTask.value?.avatarId) {
      const freshCurrent = historyList.value.find((item) => item.avatarId === currentTask.value.avatarId)
      if (freshCurrent) {
        currentTask.value = freshCurrent
      }
    } else if (!currentTask.value && historyList.value.length) {
      currentTask.value = historyList.value[0]
    }
  } finally {
    historyLoading.value = false
  }
}

function selectHistoryTask(task) {
  currentTask.value = { ...task }
}

async function handleApply(task) {
  if (!task?.avatarId) return

  try {
    await applyAvatar(task.avatarId)
    userStore.setAvatar(task.resultImg)
    proxy.$modal.msgSuccess('已设为当前头像')
  } catch (error) {
    proxy.$modal.msgError(error?.message || '设置头像失败')
  }
}

function handleDownload(task) {
  const target = resolveAsset(task?.resultImg)
  if (!target) return
  const anchor = document.createElement('a')
  anchor.href = target
  anchor.download = `avatar_${task?.avatarId || 'preview'}.png`
  anchor.target = '_blank'
  anchor.click()
}

async function handleJerseySubmit(params) {
  try {
    const res = await generateJersey(params)
    const jerseyTask = res?.data || res
    if (jerseyTask?.avatarId) {
      currentTask.value = jerseyTask
      startPolling(jerseyTask.avatarId)
    }
    proxy.$modal.msgSuccess('球衣生成任务已提交')
    fetchHistory()
  } catch (error) {
    proxy.$modal.msgError(error?.message || '球衣生成提交失败')
  } finally {
    if (jerseyRef.value) {
      jerseyRef.value.stopLoading()
    }
  }
}

function handleDelete(task) {
  proxy.$modal.confirm(`确认删除头像 #${task.avatarId} 吗？`).then(async () => {
    await delAvatar(task.avatarId)
    if (currentTask.value?.avatarId === task.avatarId) {
      currentTask.value = null
    }
    proxy.$modal.msgSuccess('删除成功')
    fetchHistory()
  }).catch(() => {})
}

onMounted(() => {
  fetchHistory()
})

onUnmounted(() => {
  stopPolling()
  revokePreviewUrl()
  if (shootTimer) {
    clearTimeout(shootTimer)
    shootTimer = null
  }
})
</script>

<style scoped lang="scss">
.avatar-page {
  --avatar-surface: linear-gradient(
    165deg,
    color-mix(in srgb, var(--bs-bg-dark, #ffffff) 96%, #ffffff 4%),
    color-mix(in srgb, var(--bs-bg-dark-hover, #f1f5f9) 92%, #ffffff 8%)
  );
  --avatar-surface-soft: color-mix(in srgb, var(--bs-bg-dark-hover, #f1f5f9) 86%, transparent);
  --avatar-border: color-mix(in srgb, var(--bs-border, #e2e8f0) 88%, transparent);
  --avatar-hover-border: color-mix(in srgb, var(--bs-primary, #2563eb) 45%, transparent);
  --avatar-text-main: var(--bs-text-primary, #1f2937);
  --avatar-text-sub: var(--bs-text-secondary, #64748b);
  --avatar-shadow: var(--bs-shadow-md, 0 12px 30px rgba(148, 163, 184, 0.16));
  --avatar-head-bg: linear-gradient(
    180deg,
    color-mix(in srgb, var(--bs-bg-dark-hover, #f1f5f9) 82%, #ffffff 18%),
    color-mix(in srgb, var(--bs-bg-dark, #ffffff) 88%, transparent)
  );
  --avatar-subtle-bg: color-mix(in srgb, var(--bs-bg-dark-hover, #f1f5f9) 78%, transparent);
  --avatar-accent-soft: color-mix(in srgb, var(--bs-primary, #2563eb) 14%, transparent);
  padding-bottom: 36px;
}

.avatar-page .feature-page-header {
  align-items: flex-start;
  justify-content: flex-start;
  margin-bottom: 26px;
}

.avatar-header__title {
  display: flex;
  align-items: flex-start;
}

.avatar-header__copy {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 14px;
}

.avatar-page .page-desc {
  margin: 0;
  max-width: 760px;
  font-size: 14px;
  line-height: 1.75;
  color: var(--avatar-text-sub);
}

.avatar-header__desc {
  max-width: 720px;
}

.feature-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  max-width: 1400px;
  margin-left: auto;
  margin-right: auto;
}

.top-panels,
.bottom-panels {
  align-items: stretch;
}

.top-panels {
  row-gap: 20px;
}

.panel-col {
  display: flex;
  min-height: 100%;
}

.upload-card,
.style-card,
.result-card,
.history-card,
.jersey-card {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 100%;
  border-radius: 16px;
  border: 1px solid var(--avatar-border);
  background: var(--avatar-surface);
  box-shadow: var(--avatar-shadow);
  transition: all 0.28s ease;
}

.upload-card:hover,
.style-card:hover,
.result-card:hover,
.history-card:hover,
.jersey-card:hover {
  border-color: var(--avatar-hover-border);
  box-shadow: 0 16px 34px rgba(96, 165, 250, 0.16);
}

.upload-card :deep(.el-card__header),
.style-card :deep(.el-card__header),
.result-card :deep(.el-card__header),
.history-card :deep(.el-card__header),
.jersey-card :deep(.el-card__header) {
  padding: 16px 20px;
  border-bottom: 1px solid var(--avatar-border);
  background: var(--avatar-head-bg);
}

.upload-card :deep(.el-card__body),
.style-card :deep(.el-card__body),
.result-card :deep(.el-card__body),
.history-card :deep(.el-card__body),
.jersey-card :deep(.el-card__body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 20px;
}

.top-upload-card {
  position: static;
  top: auto;
  align-self: stretch;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  color: var(--avatar-text-main);
}

.card-title--between {
  justify-content: space-between;
  gap: 16px;
}

.card-title__main {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.card-title__sub {
  font-size: 12px;
  color: var(--avatar-text-sub);
  font-weight: 500;
  line-height: 1.6;
}

.top-panels--triple {
  row-gap: 20px;
}

.top-upload-card :deep(.el-card__body),
.style-card :deep(.el-card__body),
.result-card--top :deep(.el-card__body) {
  gap: 16px;
}

.avatar-upload {
  flex: 0 0 auto;
  margin-top: 0;
  margin-bottom: 14px;
}

.upload-block-shift {
  margin-top: 50px;
}

.upload-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 50px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--bs-primary, #2563eb) 28%, transparent);
  background: color-mix(in srgb, var(--bs-primary, #2563eb) 7%, var(--bs-bg-dark, #ffffff));

  p {
    margin: 0;
    font-size: 12px;
    line-height: 1.7;
    color: var(--avatar-text-sub);
  }
}

.upload-note__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  margin-top: 7px;
  flex-shrink: 0;
  background: var(--bs-primary, #2563eb);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--bs-primary, #2563eb) 16%, transparent);
}

:deep(.avatar-upload .el-upload),
:deep(.avatar-upload .el-upload-dragger) {
  width: 100%;
}

:deep(.avatar-upload .el-upload-dragger) {
  border: none;
  padding: 0;
  background: transparent;
}

.style-help {
  margin-top: auto;
  padding: 12px 14px;
  border-left: 3px solid var(--bs-primary, #ff4d4d);
  border-radius: 10px;
  background: var(--avatar-subtle-bg);
}

.style-help__title {
  font-size: 13px;
  font-weight: 700;
  color: var(--avatar-text-main);
  margin-bottom: 4px;
}

.style-help p {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: var(--avatar-text-sub);
}

.generate-bar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid var(--avatar-border);
}

.generate-avatar-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: min(68%, 244px);
  align-self: center;
  min-height: 46px;
  padding: 0 10px;
  color: #fff;
  text-shadow: 1px 1px rgba(0, 0, 0, 0.28);
  cursor: pointer;
  border: solid 2px color-mix(in srgb, var(--bs-primary-dark, #1d4ed8) 85%, #000 15%);
  letter-spacing: 1px;
  font-weight: 600;
  font-size: 16px;
  background: linear-gradient(135deg, var(--bs-primary-light, #3b82f6), var(--bs-primary, #2563eb));
  border-radius: 50px;
  position: relative;
  overflow: hidden;
  transition: all 0.5s ease;
  box-shadow: 0 8px 18px color-mix(in srgb, var(--bs-primary, #2563eb) 30%, transparent);
}

.generate-avatar-btn:disabled {
  opacity: 0.58;
  cursor: not-allowed;
}

.generate-avatar-btn:active:not(:disabled) {
  transform: scale(0.96);
  transition: all 100ms ease;
}

.btn-icon-stage {
  width: 36px;
  height: 36px;
  position: relative;
  z-index: 2;
  flex-shrink: 0;
  transition: transform 0.5s ease;
}

.btn-icon {
  display: block;
  width: 100%;
  height: 100%;
  transition: all 0.5s ease;
}

.btn-play {
  transition: all 0.5s ease;
  transition-delay: 300ms;
}

.generate-avatar-btn:not(:disabled):hover .btn-icon-stage {
  transform: scale(1.8) translate(36%);
}

.generate-avatar-btn.is-shooting .btn-icon-stage {
  transform: translate(10px, -8px) scale(0.86);
}

.btn-now {
  position: absolute;
  left: 0;
  transform: translateX(-100%);
  transition: all 0.5s ease;
  z-index: 2;
}

.generate-avatar-btn:not(:disabled):hover .btn-now {
  transform: translateX(14px);
  transition-delay: 300ms;
}

.generate-avatar-btn:not(:disabled):hover .btn-play {
  transform: translateX(200%);
  transition-delay: 300ms;
}

:global(.dark) .generate-avatar-btn,
:global(html.dark) .generate-avatar-btn,
:global(html.theme-dark) .generate-avatar-btn,
:global(.theme-dark) .generate-avatar-btn {
  border-color: color-mix(in srgb, var(--bs-primary-dark, #cc0000) 85%, #000 15%);
  background: linear-gradient(135deg, var(--bs-primary-light, #ff7070), var(--bs-primary, #ff4d4d));
  box-shadow: 0 8px 20px color-mix(in srgb, var(--bs-primary, #ff4d4d) 30%, rgba(0, 0, 0, 0.2));
}

.generate-btn {
  width: 100%;
}

.guide-list {
  margin: 0;
  padding-left: 18px;
  color: var(--avatar-text-sub);
  font-size: 12px;
  line-height: 1.8;
}

.history-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.history-header__title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.history-header__icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--bs-primary, #2563eb);
  background: var(--avatar-accent-soft);
}

.history-header__label {
  font-size: 16px;
  font-weight: 700;
  color: var(--avatar-text-main);
}

.refresh-wrap {
  position: relative;
  display: inline-flex;
}

.refresh-wrap .icon-btn {
  width: 32px;
  height: 32px;
  min-width: 32px;
  min-height: 32px;
  border-radius: 50%;
  border: 1px solid var(--avatar-border);
  background: color-mix(in srgb, var(--avatar-surface-soft) 85%, transparent);
  color: var(--avatar-text-sub);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  appearance: none;
  cursor: pointer;
  overflow: hidden;
}

.refresh-wrap .icon-btn .el-icon {
  position: relative;
  z-index: 1;
}

.refresh-wrap .filled {
  position: absolute;
  inset: auto 0 0;
  width: 100%;
  height: 0;
  border-radius: 50%;
  transition: all 0.28s ease-in-out;
  background: #0ea5e9;
}

.refresh-wrap .icon-btn:hover {
  color: #fff;
}

.refresh-wrap .icon-btn:hover .filled {
  height: 100%;
}

.history-table {
  flex: 1;
  min-height: 0;
  cursor: pointer;
}

:deep(.history-table) {
  --el-table-bg-color: transparent !important;
  --el-table-tr-bg-color: transparent !important;
  --el-table-header-bg-color: var(--avatar-subtle-bg) !important;
  --el-table-row-hover-bg-color: color-mix(in srgb, var(--bs-primary, #2563eb) 10%, transparent) !important;
  --el-table-border-color: var(--avatar-border) !important;
  --el-table-text-color: var(--avatar-text-sub) !important;
  --el-table-header-text-color: var(--avatar-text-main) !important;
}

:deep(.history-table th.el-table__cell),
:deep(.history-table td.el-table__cell) {
  text-align: center;
}

:deep(.history-table .history-col-time .cell) {
  white-space: nowrap;
}

:deep(.history-table .history-col-actions .cell) {
  white-space: nowrap;
  padding-left: 2px;
  padding-right: 2px;
}

:deep(.history-table th.el-table__cell) {
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 10%, transparent), color-mix(in srgb, var(--avatar-surface-soft) 90%, transparent));
}

:deep(.history-table tbody tr:nth-child(2n) > td) {
  background: color-mix(in srgb, var(--avatar-surface-soft) 72%, transparent);
}

:deep(.history-table .history-row--active > td) {
  background: color-mix(in srgb, var(--bs-primary, #2563eb) 14%, transparent) !important;
}

:deep(.history-table tbody tr:hover > td) {
  background: color-mix(in srgb, var(--bs-primary) 8%, rgba(37, 99, 235, 0.08)) !important;
}

.history-id,
.style-name {
  font-weight: 600;
  color: var(--avatar-text-main);
}

.history-preview {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.history-thumb {
  width: 46px;
  height: 46px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid var(--avatar-border);
  background: var(--avatar-subtle-bg);
}

.history-thumb__image {
  width: 100%;
  height: 100%;
}

.history-thumb__placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: var(--avatar-text-sub);
  background: var(--avatar-subtle-bg);
}

.action-orbs {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.action-orbs .icon-content {
  position: relative;
  display: inline-flex;
}

.action-orbs .icon-btn {
  width: 28px;
  height: 28px;
  min-width: 28px;
  min-height: 28px;
  border-radius: 6px;
  border: 1px solid var(--avatar-border);
  background: color-mix(in srgb, var(--avatar-surface-soft) 90%, transparent);
  color: var(--avatar-text-sub);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  appearance: none;
  cursor: pointer;
  overflow: hidden;
  transition: all 0.2s ease;
}

:deep(.el-pagination .btn-prev),
:deep(.el-pagination .btn-next),
:deep(.el-pagination .el-pager li) {
  min-width: 32px;
  height: 32px;
  border-radius: 10px;
  border: 1px solid var(--avatar-border);
  background: color-mix(in srgb, var(--avatar-surface-soft) 90%, transparent);
  color: var(--avatar-text-sub);
  transition: all 0.2s ease;
}

:deep(.el-pagination .el-pager li.is-active) {
  color: #fff;
  border-color: transparent;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.28);
}

.action-orbs .icon-btn .el-icon {
  position: relative;
  z-index: 1;
  font-size: 13px;
}

.action-orbs .filled {
  position: absolute;
  inset: auto 0 0;
  width: 100%;
  height: 0;
  border-radius: 6px;
  transition: all 0.28s ease-in-out;
}

.action-orbs .icon-btn:hover {
  color: #fff;
  border-color: transparent;
}

.action-orbs .icon-btn:hover .filled {
  height: 100%;
}

.action-orbs .icon-btn[data-social='download'] .filled {
  background: #2563eb;
}

.action-orbs .icon-btn[data-social='apply'] .filled {
  background: #16a34a;
}

.action-orbs .icon-btn[data-social='clean'] .filled {
  background: #ef4444;
}

.action-orbs .tooltip {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 8px;
  border-radius: 4px;
  background: #1f2937;
  color: #f9fafb;
  font-size: 11px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s ease;
  z-index: 10;
}

.action-orbs .icon-content:hover .tooltip {
  opacity: 1;
}

:global(.dark) .avatar-page,
:global(html.dark) .avatar-page,
:global(html.theme-dark) .avatar-page,
:global(body.dark) .avatar-page,
:global(body.theme-dark) .avatar-page {
  --avatar-surface: linear-gradient(165deg, rgba(18, 18, 22, 0.98), rgba(26, 26, 32, 0.94));
  --avatar-surface-soft: rgba(33, 38, 45, 0.94);
  --avatar-border: rgba(48, 54, 61, 0.95);
  --avatar-hover-border: rgba(255, 77, 77, 0.45);
  --avatar-text-main: var(--bs-text-primary, #e6edf3);
  --avatar-text-sub: var(--bs-text-secondary, #8b949e);
  --avatar-shadow: 0 16px 34px rgba(2, 6, 23, 0.32);
  --avatar-head-bg: linear-gradient(180deg, rgba(18, 18, 22, 0.98), rgba(26, 26, 32, 0.9));
  --avatar-subtle-bg: rgba(33, 38, 45, 0.86);
  --avatar-accent-soft: rgba(255, 77, 77, 0.14);
}

:global(.dark) .avatar-page .upload-card :deep(.el-card__header),
:global(.dark) .avatar-page .style-card :deep(.el-card__header),
:global(.dark) .avatar-page .result-card :deep(.el-card__header),
:global(.dark) .avatar-page .history-card :deep(.el-card__header),
:global(.dark) .avatar-page .jersey-card :deep(.el-card__header),
:global(html.dark) .avatar-page .upload-card :deep(.el-card__header),
:global(html.dark) .avatar-page .style-card :deep(.el-card__header),
:global(html.dark) .avatar-page .result-card :deep(.el-card__header),
:global(html.dark) .avatar-page .history-card :deep(.el-card__header),
:global(html.dark) .avatar-page .jersey-card :deep(.el-card__header) {
  background: linear-gradient(180deg, rgba(22, 27, 34, 0.98), rgba(33, 38, 45, 0.9));
  border-bottom-color: var(--avatar-border);
}

:global(.dark) .avatar-page .upload-filebar,
:global(.dark) .avatar-page .style-help,
:global(html.dark) .avatar-page .upload-filebar,
:global(html.dark) .avatar-page .style-help {
  background: rgba(33, 38, 45, 0.86);
  border-color: var(--avatar-border);
}

:global(.dark) .avatar-page .refresh-wrap .icon-btn,
:global(.dark) .avatar-page .action-orbs .icon-btn,
:global(html.dark) .avatar-page .refresh-wrap .icon-btn,
:global(html.dark) .avatar-page .action-orbs .icon-btn {
  background: var(--bs-bg-dark-hover, #21262d);
  border-color: var(--avatar-border);
  color: var(--avatar-text-sub);
}

@media (max-width: 1400px) {
  .top-upload-card {
    position: static;
  }
}

@media (max-width: 1200px) {
  .feature-content {
    width: 100%;
    margin-left: auto;
    margin-right: auto;
  }
}

@media (max-width: 992px) {
  .panel-col {
    margin-bottom: 20px;
  }
}

@media (max-width: 768px) {
  .upload-card :deep(.el-card__body),
  .style-card :deep(.el-card__body),
  .result-card :deep(.el-card__body),
  .history-card :deep(.el-card__body),
  .jersey-card :deep(.el-card__body) {
    padding: 16px;
  }

  .card-title--between {
    flex-direction: column;
    align-items: flex-start;
  }

  .history-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .history-preview {
    gap: 6px;
  }

  .history-thumb {
    width: 40px;
    height: 40px;
  }
}
</style>
