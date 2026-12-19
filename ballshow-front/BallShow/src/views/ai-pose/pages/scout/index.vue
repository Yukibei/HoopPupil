<template>
  <div ref="pageRootRef" class="feature-page scout-page analysis-theme-page" data-agent-key="scout-root">
    <div class="feature-page-header">
      <h1 class="page-title">球探对标</h1>
      <p class="page-subtitle">上传你的篮球动作图片或视频，AI 球探为你匹配最相似的 NBA 球星。</p>
    </div>

    <AnalysisWorkflowIntro page="scout" />

    <div class="feature-content">
      <!-- 顶部面板：左侧上传 + 右侧结果 -->
      <el-row :gutter="24" class="top-panels">
        <!-- 左侧：上传区域 -->
        <el-col :span="8" class="top-panel-col">
          <el-card shadow="never" class="upload-card top-upload-card" data-agent-key="upload-area">
            <template #header>
              <div class="card-title">
                <el-icon><UploadFilled /></el-icon>
                <span>上传分析素材</span>
              </div>
            </template>

            <!-- 模式切换 - 使用玻璃风格单选按钮 -->
            <div class="glass-radio-group" data-agent-key="mode-switch" style="margin-bottom: 12px">
              <input type="radio" name="scout-mode" id="mode-image" value="image" :checked="inputMode === 'image'" @change="inputMode = 'image'" />
              <label for="mode-image">图片分析</label>
              <input type="radio" name="scout-mode" id="mode-video" value="video" :checked="inputMode === 'video'" @change="inputMode = 'video'" />
              <label for="mode-video">视频分析</label>
            </div>

            <!-- 上传组件 -->
            <VideoUploader v-model="uploadFile" v-model:mode="inputMode" :disabled="loading" :show-mode-switch="false" @submit="handleSubmit" data-agent-key="submit-btn" />
          </el-card>
        </el-col>

        <!-- 右侧：结果展示 -->
        <el-col :span="16" class="top-panel-col">
          <el-card
            shadow="never"
            class="result-card"
            data-agent-key="result-dashboard"
            :class="{
              'result-card--empty': !loading && !scoutReport && !uploadFile,
              'result-card--pending': !loading && !scoutReport && !!uploadFile
            }"
          >
            <!-- 分析中状态 -->
            <div v-if="loading" class="loading-section">
              <el-skeleton animated :rows="6" />
              <div class="loading-hint">AI 球探正在分析中，请稍候...</div>
            </div>

            <!-- 结果展示 -->
            <template v-else-if="scoutReport">
              <div class="result-scroll">
                <ScoutDashboard :report="scoutReport" data-agent-key="star-cards" />

                <!-- Top 球星匹配 -->
                <el-divider content-position="left">
                  <el-icon><Star /></el-icon> 最相似球星 Top3
                </el-divider>
                <el-row :gutter="16" class="scout-stars">
                  <el-col v-for="star in topStars" :key="star.rank" :span="8">
                    <StarProfileCard
                      :star="star"
                      :rank="star.rank"
                      :similarity="star.overallSimilarity"
                      :dimensions="star.dimensions"
                    />
                  </el-col>
                </el-row>

                <!-- LLM 球探评价 -->
                <ScoutEvaluation
                  :evaluation="scoutReport.llmEvaluation"
                  :model="scoutReport.llmModel"
                  :loading="evalLoading"
                />

                <!-- 跳转报告 -->
                <div class="report-bar">
                  <el-button type="primary" size="large" @click="goReport">
                    <el-icon><Document /></el-icon> 查看完整报告 / PDF导出
                  </el-button>
                </div>
              </div>
            </template>

            <!-- 空状态 -->
            <el-empty v-else class="result-empty" description="上传图片或视频，让 AI 球探为你匹配最相似的 NBA 球星" :image-size="120" />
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
              <span class="history-header__label">历史报告</span>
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
          <el-table-column label="ID" prop="reportId" width="50" align="center" />
          <el-table-column label="综合评分" width="80" align="center">
            <template #default="scope">{{ scope.row.overallScore?.toFixed(1) || '-' }}</template>
          </el-table-column>
          <el-table-column label="Top1 球星" width="100" align="center">
            <template #default="scope">{{ scope.row.topStarName || '-' }}</template>
          </el-table-column>
          <el-table-column label="相似度" width="70" align="center">
            <template #default="scope">{{ scope.row.topSimilarity ? (scope.row.topSimilarity * 100).toFixed(1) + '%' : '-' }}</template>
          </el-table-column>
          <el-table-column label="创建时间" prop="createTime" width="130" align="center" />
          <el-table-column label="操作" width="90" fixed="right" align="center">
            <template #default="scope">
              <ul class="action-orbs" @click.stop>
                <li class="icon-content">
                  <button type="button" class="icon-btn" data-social="play" aria-label="View" @click.stop="viewReport(scope.row)">
                    <span class="filled"></span>
                    <el-icon><View /></el-icon>
                  </button>
                  <div class="tooltip">查看</div>
                </li>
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

<script setup name="PoseScout">
import AnalysisWorkflowIntro from '@/workspace/analysis/AnalysisWorkflowIntro.vue'
import { getCurrentInstance, ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { UploadFilled, Star, Document, Clock, Refresh, Delete, View } from '@element-plus/icons-vue'
import { submitScoutMatch, getScoutReport, listScoutReports, delScoutReport } from '@/api/scout'
import VideoUploader from '@/views/ai-pose/components/common/VideoUploader.vue'
import ScoutDashboard from '@/views/ai-pose/components/scout/ScoutDashboard.vue'
import StarProfileCard from '@/views/ai-pose/components/scout/StarProfileCard.vue'
import ScoutEvaluation from '@/views/ai-pose/components/scout/ScoutEvaluation.vue'
import { captureFrameBlob } from '@/views/ai-pose/composables/video-frame-utils'
import { usePageAgent } from '@/components/ai-agent/manifest/usePageAgent.js'
import scoutManifest from '@/components/ai-agent/manifests/scoutManifest.js'

const { proxy } = getCurrentInstance()
const router = useRouter()

const uploadFile = ref(null)
const inputMode = ref('image')
const loading = ref(false)
const evalLoading = ref(false)
const scoutReport = ref(null)

const pageRootRef = ref(null)
usePageAgent(scoutManifest, {
  rootRef: pageRootRef,
  getResultSummary: () => {
    if (!scoutReport.value) return null
    const top = scoutReport.value.topStars?.[0]
    return {
      reportId: scoutReport.value.reportId,
      topStarName: top?.starName || top?.playerName || '',
      similarity: top?.overallSimilarity || 0,
      evaluation: scoutReport.value.llmEvaluation ? '已生成' : '',
      status: loading.value ? 'analyzing' : 'done'
    }
  },
  onSetField: (key, value) => {
    if (key === 'inputMode' || key === 'mode') inputMode.value = value
  },
  onUpload: (file) => {
    // AI agent 上传用户附件: 设置文件并自动开始分析
    uploadFile.value = file
  },
  onTriggerButton: (buttonKey) => {
    if (buttonKey === 'submit-btn' && uploadFile.value) {
      handleSubmit(uploadFile.value)
    }
  }
})

const topStars = computed(() => scoutReport.value?.topStars || [])

const histLoading = ref(false)
const histTotal = ref(0)
const historyList = ref([])
const histParams = reactive({ pageNum: 1, pageSize: 10 })

function normalizeRatio(value) {
  const num = Number(value ?? 0)
  if (!Number.isFinite(num)) return 0
  if (num <= 0) return 0
  if (num <= 1) return num
  if (num <= 100) return num / 100
  return 1
}

async function handleSubmit(file) {
  loading.value = true
  evalLoading.value = true
  try {
    const formData = new FormData()

    if (inputMode.value === 'video') {
      const videoUrl = URL.createObjectURL(file)
      try {
        // 后端接口要求 image 字段：视频模式先抽取代表帧再提交
        const frameBlob = await captureFrameBlob(videoUrl, 0)
        formData.append('image', frameBlob, buildScoutFrameName(file.name))
      } finally {
        URL.revokeObjectURL(videoUrl)
      }
    } else {
      formData.append('image', file)
    }

    formData.append('mode', inputMode.value)
    const res = await submitScoutMatch(formData)
    const reportId = res.data
    if (!reportId) throw new Error('获取报告ID失败')
    pollScoutReport(reportId)
  } catch (error) {
    proxy.$modal.msgError('球探分析失败，请稍后重试')
    loading.value = false
    evalLoading.value = false
  }
}

function buildScoutFrameName(fileName) {
  const raw = String(fileName || 'scout-video').replace(/\.[^.]+$/, '').trim()
  return `${raw || 'scout-video'}-frame.jpg`
}

function pollScoutReport(reportId) {
  getScoutReport(reportId).then((res) => {
    const data = res.data
    // 任务处理中，继续轮询
    if (data?.status === '0') {
      setTimeout(() => pollScoutReport(reportId), 2000)
      return
    }
    // 任务完成或已有评分数据
    if (data?.status === '1' || data?.finalScore != null || data?.overallScore != null) {
      scoutReport.value = normalizeScoutReport(data)
      proxy.$modal.msgSuccess('球探分析完成')
      loadHistory()
    } else {
      proxy.$modal.msgError('球探分析失败，请重试')
    }
    loading.value = false
    evalLoading.value = false
  }).catch(() => {
    proxy.$modal.msgError('获取分析结果失败，请稍后重试')
    loading.value = false
    evalLoading.value = false
  })
}

/** 将后端扁平字段转换为前端组件期望的嵌套结构 */
function normalizeScoutReport(raw) {
  if (!raw) return raw
  const r = { ...raw }
  // finalScore → overallScore
  if (r.finalScore != null && r.overallScore == null) {
    r.overallScore = r.finalScore
  }
  // 组装 dimensions 对象
  if (!r.dimensions && (r.bodyScore != null || r.techScore != null)) {
    r.dimensions = {
      body: r.bodyScore ?? 0,
      tech: r.techScore ?? 0,
      style: r.styleScore ?? 0,
      court: r.courtScore ?? 0
    }
  }
  // topStarsJson (JSON字符串) → topStars (数组)
  if (typeof r.topStarsJson === 'string' && !Array.isArray(r.topStars)) {
    try { r.topStars = JSON.parse(r.topStarsJson) } catch { r.topStars = [] }
  }
  if (Array.isArray(r.topStars)) {
    r.topStars = r.topStars.map((star, index) => ({
      ...star,
      rank: star.rank || index + 1,
      starName: star.starName || star.star_name || star.name || '',
      starNameZh: star.starNameZh || star.star_name_zh || '',
      avatarUrl: star.avatarUrl || star.avatar_url || star.posterUrl || star.poster_url || '',
      overallSimilarity: normalizeRatio(star.overallSimilarity ?? star.similarity ?? star.score),
      dimensions: Array.isArray(star.dimensions)
        ? star.dimensions.map((dim) => ({
          ...dim,
          name: dim.name || dim.dimension || dim.label || '',
          score: normalizeRatio(dim.score)
        }))
        : Array.isArray(star.dimensionMatches)
          ? star.dimensionMatches.map((dim) => ({
            ...dim,
            name: dim.name || dim.dimension || dim.label || '',
            score: normalizeRatio(dim.score)
          }))
          : Array.isArray(star.dimension_matches)
            ? star.dimension_matches.map((dim) => ({
              ...dim,
              name: dim.name || dim.dimension || dim.label || '',
              score: normalizeRatio(dim.score)
            }))
            : star.dimensions,
      styleTags: Array.isArray(star.styleTags)
        ? star.styleTags
        : Array.isArray(star.style_tags)
          ? star.style_tags
          : []
    }))
  }
  // styleTags (JSON字符串) → styleTags (数组)
  if (typeof r.styleTags === 'string') {
    try { r.styleTags = JSON.parse(r.styleTags) } catch { r.styleTags = [] }
  }
  // 组装 bodyEstimation
  if (!r.bodyEstimation && (r.estHeightCm != null || r.estWingspanCm != null)) {
    r.bodyEstimation = {
      heightCm: r.estHeightCm,
      wingspanCm: r.estWingspanCm,
      bodyType: r.bodyType
    }
  }
  // 历史列表用：从 topStars 提取 topStarName / topSimilarity
  if (r.topStarName == null && Array.isArray(r.topStars) && r.topStars.length) {
    r.topStarName = r.topStars[0].starName || r.topStars[0].name || '-'
    r.topSimilarity = r.topStars[0].overallSimilarity ?? normalizeRatio(r.topStars[0].similarity) ?? null
  }
  return r
}

function goReport() {
  if (!scoutReport.value?.reportId) return
  router.push({ name: 'PoseReport', params: { taskId: scoutReport.value.reportId } })
}

function viewReport(row) {
  router.push({ name: 'PoseReport', params: { taskId: row.reportId } })
}

function loadHistory() {
  histLoading.value = true
  listScoutReports(histParams).then((res) => {
    historyList.value = (res.rows || []).map(normalizeScoutReport)
    histTotal.value = res.total || 0
  }).finally(() => { histLoading.value = false })
}

function handleDelete(row) {
  proxy.$modal.confirm(`确认删除报告 #${row.reportId} 吗？`).then(() => delScoutReport(row.reportId)).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    loadHistory()
  }).catch(() => {})
}

onMounted(() => { loadHistory() })
</script>

<style lang="scss" scoped>
@use '../../pose-analyze.scss';
@use '../../pose-common.scss' as *;

.scout-page {
  padding: 20px;
  min-height: 100%;
  background: var(--bs-bg-darkest);
  position: relative;
  overflow: hidden;
  --pose-surface: var(--bs-bg-dark, #ffffff);
  --pose-surface-soft: var(--bs-bg-dark-hover, #f8fafc);
  --pose-border: var(--bs-border, #e2e8f0);
  --pose-text-main: var(--bs-text-primary, #0f172a);
  --pose-text-sub: var(--bs-text-secondary, #64748b);
  --pose-accent: var(--bs-primary, #2563eb);
  --pose-accent-soft: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.08);
  --pose-hover-border: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.35);
  --pose-hover-shadow: 0 14px 34px rgba(var(--bs-primary-rgb, 37, 99, 235), 0.16);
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
@include pose-shared-dark-vars('.scout-page');

// 历史记录卡片样式
.scout-page .history-card {
  overflow: hidden;

  .history-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 0;
    padding: 12px 20px;
    border-bottom: 1px solid var(--pose-border);
  }

  .history-header__title {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 700;
    font-size: 17px;
    color: var(--pose-text-main, #0f172a);
    letter-spacing: 0.2px;
    flex-wrap: nowrap;
  }

  .history-header__label {
    font-size: 17px;
    color: var(--pose-text-main, #0f172a);
  }

  .history-header__icon {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    border: 1px solid var(--pose-history-icon-border);
    background: var(--pose-history-icon-bg);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--pose-history-icon-color);
    box-shadow: var(--pose-history-icon-shadow);
  }

  .history-header__actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }

  :deep(.history-table) {
    width: 100%;
    table-layout: fixed;
    word-break: break-word;
    border-radius: 14px;
    overflow: hidden;

    th.el-table__cell,
    td.el-table__cell {
      padding: 10px 8px;
      box-sizing: border-box;
      text-align: center;
    }

    th.el-table__cell {
      font-size: 12px;
      font-weight: 700;
      color: var(--pose-text-main);
      background: linear-gradient(180deg, var(--pose-surface-soft), var(--pose-surface));
      border-bottom: 1px solid var(--pose-border);
    }

    td.el-table__cell {
      font-size: 12px;
      color: var(--pose-text-sub);
      border-bottom: 1px solid var(--pose-border);
    }

    .cell {
      padding: 0 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  :deep(.history-table .el-table__row) {
    transition: background-color 0.2s ease;
  }

  :deep(.history-table .el-table__row:nth-child(2n) > td.el-table__cell) {
    background: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.05);
  }

  :deep(.history-table .el-table__row:hover > td.el-table__cell) {
    background: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.12) !important;
  }

  :deep(.history-table .el-tag) {
    border-radius: 999px;
    font-weight: 700;
    padding: 0 10px;
    border: none;
  }

  :deep(.history-table .el-table__header-wrapper) {
    margin-right: 0;
  }

  :deep(.history-table .el-table__body-wrapper) {
    overflow-x: hidden;
  }

  :deep(.history-table .el-table__fixed-right) {
    border-left: 1px solid var(--pose-border);
    right: 0 !important;
    height: 100% !important;
  }

  :deep(.history-table .el-table__fixed-body-wrapper) {
    overflow-x: hidden;
  }

  :deep(.history-table .el-table__header th) {
    text-align: center;
  }

  :deep(.history-table .el-table__header .cell) {
    white-space: nowrap;
  }
}

/* 背景装饰球 */
.scout-page::before {
  content: '';
  position: fixed;
  top: -200px;
  right: -100px;
  width: 500px;
  height: 500px;
  background: var(--bs-primary);
  filter: blur(120px);
  opacity: 0.08;
  pointer-events: none;
  z-index: 0;
}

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
  animation: pose-scout-title-shine 2.4s linear infinite;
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

@keyframes pose-scout-title-shine {
  0% {
    background-position: 150% center;
  }

  100% {
    background-position: -50% center;
  }
}

/* 顶部面板布局 */
.top-panels {
  align-items: stretch;
}

.top-panel-col {
  display: flex;
}

.top-upload-card,
.result-card {
  width: 100%;
  min-height: 500px;
  height: 100%;

  :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
}

.top-upload-card :deep(.el-card__body) {
  overflow: hidden;
}

/* 玻璃风格单选按钮组 */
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

/* 结果卡片样式 */
.result-card {
  border-radius: 16px;
  border: 1px solid var(--pose-border);
  background: linear-gradient(165deg, #ffffff, #f8fbff);
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
  transition: all 0.28s ease;
  height: 100%;
  min-height: 586px;
  max-height: calc(100vh - 94px);

  &:hover {
    box-shadow: 0 14px 34px rgba(15, 23, 42, 0.12);
  }

  :deep(.el-card__body) {
    padding: 14px;
    min-height: 0;
    overflow: hidden;
  }
}

.result-card--empty {
  min-height: 500px;
  max-height: 500px;
}

.result-card--pending {
  min-height: 586px;
  max-height: calc(100vh - 94px);
}

.result-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 4px;
}

.result-scroll::-webkit-scrollbar {
  width: 8px;
}

.result-scroll::-webkit-scrollbar-thumb {
  background: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.25);
  border-radius: 999px;
}

.result-scroll::-webkit-scrollbar-track {
  background: transparent;
}

/* 结果面板容器 */
.result-panel {
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: auto;
  box-sizing: border-box;
}

/* 空状态 */
.result-empty {
  width: 100%;
  height: 100%;
  min-height: 0;
  border-radius: 16px;
  border: 1px solid var(--pose-border);
  background: linear-gradient(165deg, #ffffff, #f8fbff);
  padding: 24px 0;
}

/* 分析中状态 */
.loading-section {
  position: relative;
  text-align: center;
  padding: 28px 0;
  min-height: 300px;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
}

.loading-section :deep(.el-skeleton) {
  width: 100%;
}

.loading-hint {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: max-content;
  max-width: 86%;
  font-size: 14px;
  color: var(--pose-text-sub);
  font-weight: 500;
  text-align: center;
  pointer-events: none;
}

/* 报告跳转按钮 */
.report-bar {
  text-align: center;
  margin: 22px 0 10px;
}

.report-bar .el-button--primary {
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light)) !important;
  border: none !important;
  border-radius: 12px;
  padding: 14px 32px;
  font-weight: 600;
  transition: all 0.3s ease;
}

.report-bar .el-button--primary:hover {
  transform: translateY(-2px);
  box-shadow: var(--bs-shadow-glow-primary);
}

:deep(.report-bar .el-button .el-icon) {
  margin-right: 6px;
}

/* 历史记录卡片 */
.history-card {
  margin-top: 24px;
}

:deep(.history-card .el-pagination) {
  margin-top: 16px;
  justify-content: flex-end;
}

:deep(.history-card .el-pagination .btn-prev),
:deep(.history-card .el-pagination .btn-next),
:deep(.history-card .el-pagination .el-pager li) {
  min-width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid #d7dee8;
  background: #ffffff;
  transition: all 0.2s ease;
}

:deep(.history-card .el-pagination .el-pager li:hover),
:deep(.history-card .el-pagination .btn-prev:hover),
:deep(.history-card .el-pagination .btn-next:hover) {
  border-color: #93c5fd;
  color: #1d4ed8;
  background: #eff6ff;
}

:deep(.history-card .el-pagination .el-pager li.is-active) {
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
  color: #fff;
  border-color: #1d4ed8;
  box-shadow: 0 8px 16px rgba(37, 99, 235, 0.24);
}

/* 分隔线样式 */
:deep(.el-divider__text) {
  background: var(--bs-bg-dark);
  color: var(--bs-text-secondary);
  font-weight: 600;
}

:deep(.el-divider__text .el-icon) {
  color: var(--bs-primary);
}

@media (max-width: 1320px) {
  .top-upload-card,
  .result-card {
    min-height: 460px;
    max-height: calc(100vh - 64px);
  }

  .result-card--empty {
    min-height: 460px;
    max-height: 460px;
  }

  .result-card--pending {
    min-height: 460px;
    max-height: calc(100vh - 64px);
  }

  .history-header__title,
  .history-header__label {
    font-size: 15px !important;
  }
}

@media (max-width: 1100px) {
  .top-panels {
    row-gap: 16px;
  }

  .top-panels > .el-col {
    max-width: 100% !important;
    flex: 0 0 100% !important;
  }

  .top-upload-card,
  .result-card {
    min-height: auto;
    max-height: none;
  }

  .result-card--empty {
    min-height: auto;
    max-height: none;
  }

  .result-card--pending {
    min-height: auto;
    max-height: none;
  }

  .result-empty {
    min-height: 260px;
  }
}

@media (max-width: 768px) {
  .scout-page {
    padding: 14px;
  }

  .feature-page-header {
    margin-bottom: 14px;
  }

  .page-subtitle {
    margin-top: 6px;
    font-size: 13px;
    line-height: 1.55;
  }

  .glass-radio-group {
    width: 100%;
  }

  .glass-radio-group label {
    min-width: 0;
    flex: 1;
  }

  .report-bar .el-button--primary {
    width: 100%;
    padding: 12px 16px;
  }

  :deep(.history-table .el-table__body-wrapper) {
    overflow-x: auto;
  }

  :deep(.history-table .el-table__cell .cell) {
    padding: 0 2px;
  }
}
</style>

<!-- 不 scoped，确保深色主题能命中 .dark -->
<style lang="scss">
.dark,
html.dark,
html.theme-dark,
body.dark,
body.theme-dark {
  .scout-page {
    background: var(--bs-bg-darkest) !important;
  }
  .scout-page .page-title {
    --stats-title-color: #ffffff;
    --stats-title-shine: rgba(17, 24, 39, 0.92);
  }
  .scout-page .page-subtitle {
    color: rgba(226, 232, 240, 0.72);
  }
  .scout-page .top-upload-card,
  .scout-page .top-upload-card.el-card {
    background: linear-gradient(155deg, var(--bs-bg-dark), var(--bs-bg-dark-hover)) !important;
    border-color: var(--bs-border) !important;
  }
  .scout-page .top-upload-card .el-card__body {
    background: transparent !important;
  }
  .scout-page .top-upload-card .el-card__header {
    background: transparent !important;
    border-color: var(--bs-border) !important;
  }
  .scout-page .result-card,
  .scout-page .result-card.el-card {
    background: linear-gradient(155deg, var(--bs-bg-dark), var(--bs-bg-dark-hover)) !important;
    border-color: var(--bs-border) !important;
  }
  .scout-page .result-card .el-card__body {
    background: transparent !important;
  }
  .scout-page .result-card .el-card__header {
    background: transparent !important;
    border-color: var(--bs-border) !important;
  }
  .scout-page .result-empty {
    background: linear-gradient(155deg, var(--bs-bg-dark), var(--bs-bg-dark-hover)) !important;
    border-color: var(--bs-border) !important;
  }
  .scout-page .glass-radio-group {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
  }
  .scout-page .glass-radio-group label {
    color: var(--bs-text-primary) !important;
  }
  .scout-page .glass-radio-group label + input + label::before {
    background: var(--bs-border) !important;
  }
  .scout-page .el-empty {
    --el-empty-fill-color-0: var(--bs-bg-dark);
    --el-empty-fill-color-1: var(--bs-bg-dark-hover);
    --el-empty-fill-color-2: var(--bs-border);
  }
  .scout-page .el-empty__description {
    color: var(--bs-text-secondary) !important;
  }
  .scout-page .pose-upload .el-upload-dragger {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
  }
  .scout-page .pose-upload .el-upload-dragger:hover {
    border-color: var(--bs-primary) !important;
  }
  .scout-page .pose-upload .el-upload-dragger.is-dragover {
    background: var(--bs-bg-dark) !important;
    border-color: var(--bs-primary) !important;
  }
  /* 上传素材区域：参考动作拆解，红底白字深色风格 */
  .scout-page .pose-upload.pose-upload-custom .upload-card {
    background:
      linear-gradient(180deg, rgba(20, 24, 33, 0.98), rgba(13, 17, 24, 0.96)) !important;
    border-color: rgba(239, 68, 68, 0.45) !important;
    box-shadow:
      0 18px 34px rgba(0, 0, 0, 0.32),
      inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
  }
  .scout-page .pose-upload.pose-upload-custom .upload-card-header {
    background: linear-gradient(180deg, rgba(255, 77, 77, 0.08), rgba(255, 77, 77, 0.02)) !important;
    border-color: rgba(239, 68, 68, 0.6) !important;
    color: var(--bs-text-primary) !important;
  }
  .scout-page .pose-upload.pose-upload-custom .upload-card-header svg,
  .scout-page .pose-upload.pose-upload-custom .upload-card-header p {
    color: var(--bs-text-primary) !important;
    stroke: var(--bs-text-primary) !important;
  }
  .scout-page .pose-upload.pose-upload-custom .upload-card-footer {
    background: linear-gradient(135deg, rgba(239, 68, 68, 0.14), rgba(249, 115, 22, 0.08)) !important;
    color: var(--bs-text-primary) !important;
  }
  .scout-page .pose-upload.pose-upload-custom .upload-card-footer svg {
    color: var(--bs-text-primary) !important;
    background-color: rgba(239, 68, 68, 0.25) !important;
    stroke: var(--bs-text-primary) !important;
  }
  .scout-page .pose-upload.pose-upload-custom .upload-card-footer p {
    color: var(--bs-text-secondary) !important;
  }
  .scout-page .el-upload__tip {
    color: var(--bs-text-tertiary) !important;
  }
  .scout-page .upload-area .btn.btn-analyze {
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
  .scout-page .upload-area .btn.btn-analyze::before {
    background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.02)) !important;
    box-shadow:
      0 -8px 8px -6px rgba(255, 255, 255, 0.08) inset,
      1px 1px 1px rgba(255, 255, 255, 0.08),
      -1px -1px 1px rgba(0, 0, 0, 0.26) !important;
  }
  .scout-page .upload-area .btn.btn-analyze::after {
    background-image: linear-gradient(
      0deg,
      rgba(255, 255, 255, 0.18),
      rgba(255, 129, 92, 0.28),
      rgba(255, 94, 94, 0.16) 18%,
      transparent
    ) !important;
  }
  .scout-page .upload-area .btn.btn-analyze .btn-letter {
    color: rgba(255, 244, 238, 0.92) !important;
    text-shadow: 0 0 6px rgba(255, 112, 72, 0.18) !important;
  }
  .scout-page .upload-area .btn.btn-analyze .btn-svg {
    stroke: rgba(255, 235, 228, 0.88) !important;
    filter: drop-shadow(0 0 3px rgba(255, 112, 72, 0.22)) !important;
  }
  .scout-page .upload-area .btn.btn-analyze:hover {
    border-color: rgba(255, 154, 121, 0.54) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.14),
      inset 0 -10px 22px rgba(35, 8, 12, 0.36),
      0 12px 28px rgba(0, 0, 0, 0.34),
      0 18px 34px rgba(127, 29, 29, 0.26) !important;
  }
  .scout-page .upload-area .btn.btn-analyze.is-loading {
    background: linear-gradient(160deg, rgba(132, 52, 39, 0.94), rgba(72, 25, 29, 0.98)) !important;
    border-color: rgba(255, 145, 120, 0.34) !important;
  }
  .scout-page .upload-area .btn.btn-analyze:disabled:not(.is-loading) {
    background: linear-gradient(160deg, rgba(48, 55, 68, 0.94), rgba(30, 36, 48, 0.98)) !important;
    border-color: rgba(107, 114, 128, 0.32) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.08),
      0 10px 22px rgba(0, 0, 0, 0.24) !important;
  }
  .scout-page .upload-area .btn.btn-analyze:disabled:not(.is-loading) .btn-letter {
    color: rgba(226, 232, 240, 0.76) !important;
    text-shadow: none !important;
  }
  .scout-page .upload-area .btn.btn-analyze:disabled:not(.is-loading) .btn-svg {
    stroke: rgba(203, 213, 225, 0.72) !important;
    filter: none !important;
  }
  .scout-page .upload-area .submit-bar .el-button--primary {
    background: linear-gradient(135deg, var(--bs-primary, #ff4d4d), var(--bs-primary-dark, #cc0000)) !important;
    border: none !important;
  }
  .scout-page .upload-area .submit-bar .el-button--primary:hover {
    box-shadow: 0 4px 15px rgba(255, 77, 77, 0.42) !important;
  }
  .scout-page .report-bar .el-button--primary {
    background: linear-gradient(135deg, var(--bs-primary, #ff4d4d), var(--bs-primary-dark, #cc0000)) !important;
    border: none !important;
  }
  .scout-page .report-bar .el-button--primary:hover {
    box-shadow: 0 4px 15px rgba(255, 77, 77, 0.42) !important;
  }
  .scout-page .refresh-wrap .icon-btn {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
    color: var(--bs-text-secondary) !important;
  }
  .scout-page .refresh-wrap .icon-btn[data-social='refresh'] .filled {
    background: var(--bs-primary, #ff4d4d) !important;
  }
  .scout-page .action-orbs .icon-btn {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
    color: var(--bs-text-secondary) !important;
  }
  .scout-page .action-orbs .icon-btn[data-social='clean'] .filled {
    background: var(--bs-error, #ef4444) !important;
  }
  .scout-page .action-orbs .icon-btn[data-social='play'] .filled {
    background: var(--bs-primary, #ff4d4d) !important;
  }
  .scout-page .action-orbs .tooltip {
    background: #1f2937 !important;
    color: #f9fafb !important;
  }
  .scout-page .card-title {
    color: var(--bs-text-primary) !important;
  }
  .scout-page .card-title .el-icon {
    color: var(--bs-primary) !important;
  }
  .scout-page .el-divider__text {
    background: var(--bs-bg-dark) !important;
    color: var(--bs-text-secondary) !important;
  }
  .scout-page .el-divider__text .el-icon {
    color: var(--bs-primary) !important;
  }
  .scout-page .preview-area {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
  }
  /* 历史记录表头暗色覆盖 */
  .scout-page .history-table th.el-table__cell {
    color: var(--bs-text-primary) !important;
    background: var(--bs-bg-dark-hover) !important;
    border-bottom-color: var(--bs-border) !important;
  }
  .scout-page .history-table td.el-table__cell {
    color: var(--bs-text-secondary) !important;
    border-bottom-color: var(--bs-border) !important;
  }
  .scout-page .history-table .el-table__row:nth-child(2n) > td.el-table__cell {
    background: rgba(255, 255, 255, 0.03) !important;
  }
  .scout-page .history-table .el-table__row:hover > td.el-table__cell {
    background: rgba(var(--bs-primary-rgb, 255, 77, 77), 0.12) !important;
  }
  .scout-page .history-card .el-card__header {
    background: transparent !important;
    border-color: var(--bs-border) !important;
  }
  .scout-page .history-header {
    border-bottom-color: var(--bs-border) !important;
  }
  .scout-page .history-header__title,
  .scout-page .history-header__label {
    color: var(--bs-text-primary) !important;
  }
  .scout-page .history-card .el-pagination .btn-prev,
  .scout-page .history-card .el-pagination .btn-next,
  .scout-page .history-card .el-pagination .el-pager li {
    background: var(--bs-bg-dark-hover) !important;
    border-color: var(--bs-border) !important;
    color: var(--bs-text-secondary) !important;
  }
  .scout-page .history-card .el-pagination .el-pager li.is-active {
    background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-dark)) !important;
    color: #fff !important;
    border-color: var(--bs-primary) !important;
  }
}
</style>
