<template>
  <div class="reid-feedback-page" :class="{ 'is-embedded': embedded }">
    <!-- 页面标题 -->
    <div v-if="!embedded" class="page-header">
      <h1 class="page-title">人工纠偏</h1>
      <p class="page-desc">当 ReID 检索返回匹配结果后，用户可标记「正确」或「纠正」提交反馈。纠偏记录用于模型优化与准确率统计。本表展示纠偏历史及关联图片。</p>
    </div>

    <!-- 顶部统计卡片 -->
    <div v-if="showStats" class="stat-row">
      <div class="stat-card">
        <div class="stat-icon stat-icon--total">
          <el-icon :size="24"><Edit /></el-icon>
        </div>
        <div class="stat-num">{{ stats.totalFeedback || 0 }}</div>
        <div class="stat-label">总纠偏数</div>
      </div>
      <div class="stat-card stat-card--correct">
        <div class="stat-icon stat-icon--correct">
          <el-icon :size="24"><Select /></el-icon>
        </div>
        <div class="stat-num">{{ Number(stats.correctCount) || 0 }}</div>
        <div class="stat-label">正确数</div>
      </div>
      <div class="stat-card stat-card--wrong">
        <div class="stat-icon stat-icon--wrong">
          <el-icon :size="24"><Close /></el-icon>
        </div>
        <div class="stat-num">{{ Number(stats.incorrectCount) || 0 }}</div>
        <div class="stat-label">错误数</div>
      </div>
      <div class="stat-card stat-card--rate">
        <div class="stat-icon stat-icon--rate">
          <el-icon :size="24"><DataAnalysis /></el-icon>
        </div>
        <div class="stat-num">{{ ((Number(stats.accuracyRate) || 0) * 100).toFixed(1) }}%</div>
        <div class="stat-label">准确率</div>
      </div>
    </div>

    <!-- 筛选与表格 -->
    <div class="content-panel bs-card">
      <ReidTablePanelHeader
        :icon="List"
        :eyebrow="copy.panelEyebrow"
        :title="copy.panelTitle"
        :subtitle="copy.panelSubtitle"
      />
      <el-form :inline="true" :model="queryParams" class="query-form">
        <el-form-item label="任务ID">
          <el-input v-model="queryParams.taskId" placeholder="请输入任务ID" clearable class="query-input" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="结果">
          <el-select v-model="queryParams.isCorrect" placeholder="全部" clearable class="query-select">
            <el-option label="正确" value="1" />
            <el-option label="错误" value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <ReidTableQueryActions @query="handleQuery" @reset="resetQuery" />
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="feedbackList" class="feedback-table-inner" style="width: 100%">
      <el-table-column label="纠偏ID" prop="feedbackId" min-width="100" />
      <el-table-column label="任务ID" prop="taskId" min-width="100" />
      <el-table-column label="结果序号" prop="resultIndex" min-width="100" />
      <el-table-column label="图片" min-width="140" align="center">
        <template #default="scope">
          <div class="img-cell">
            <el-image
              v-if="getFeedbackImgUrl(scope.row)"
              :src="getFeedbackImgUrl(scope.row)"
              fit="cover"
              class="feedback-thumb"
              :preview-src-list="[getFeedbackImgUrl(scope.row)]"
              preview-teleported
            >
              <template #error>
                <div class="feedback-thumb feedback-thumb--placeholder">
                  <el-icon :size="20"><Picture /></el-icon>
                </div>
              </template>
            </el-image>
            <div v-else class="feedback-thumb feedback-thumb--placeholder">
              <el-icon :size="20"><Picture /></el-icon>
            </div>
            <span class="img-id-text">{{ getFeedbackImgId(scope.row) }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="原始分数" min-width="110">
        <template #default="scope">
          {{ scope.row.originalScore ? (scope.row.originalScore * 100).toFixed(1) + '%' : '-' }}
        </template>
      </el-table-column>
      <el-table-column label="判定" min-width="126" align="center">
        <template #default="scope">
          <div class="feedback-status-cell">
            <ReidStatusPill
              :label="getFeedbackStatusText(scope.row.isCorrect)"
              :tone="scope.row.isCorrect === '1' ? 'success' : 'danger'"
            />
          </div>
        </template>
      </el-table-column>
      <el-table-column label="纠正球员ID" prop="correctPlayerId" min-width="128" align="center">
        <template #default="scope">
          <div class="feedback-correct-player-cell">
            {{ scope.row.correctPlayerId || '-' }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="操作人ID" prop="feedbackUserId" min-width="110" />
      <el-table-column label="纠偏时间" prop="createTime" min-width="200" show-overflow-tooltip />
    </el-table>

      <div class="pagination-wrap">
        <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
      </div>
    </div>
  </div>
</template>

<script setup name="ReidFeedback">
import { ref, reactive, onMounted } from 'vue'
import { Edit, Select, Close, DataAnalysis, List, Picture } from '@element-plus/icons-vue'
import { listFeedback, getFeedbackStats } from '@/api/reid/feedback'
import { getReidTask } from '@/api/reid'
import ReidStatusPill from '@/views/reid/components/table/ReidStatusPill.vue'
import ReidTablePanelHeader from '@/views/reid/components/table/ReidTablePanelHeader.vue'
import ReidTableQueryActions from '@/views/reid/components/table/ReidTableQueryActions.vue'
import { getResultImgUrl, resolveImgUrl } from '@/utils/reid-image'

defineProps({
  embedded: { type: Boolean, default: false },
  showStats: { type: Boolean, default: true }
})

const loading = ref(false)
const total = ref(0)
const feedbackList = ref([])
const stats = ref({})
const feedbackPreviewMap = ref({})
const copy = {
  panelEyebrow: '\u95ED\u73AF\u6807\u6CE8',
  panelTitle: '\u7EA0\u504F\u6837\u672C',
  panelSubtitle: '\u628A\u7EA0\u504F\u8BB0\u5F55\u3001\u5019\u9009\u56FE\u7247\u548C\u6807\u6CE8\u7ED3\u8BBA\u6536\u7F29\u5728\u4E00\u5F20\u8868\u91CC\uFF0C\u65B9\u4FBF\u8BC4\u59D4\u76F4\u63A5\u611F\u77E5\u6A21\u578B\u95ED\u73AF\u80FD\u529B\u3002',
  correct: '\u6B63\u786E\u53CD\u9988',
  incorrect: '\u7EA0\u504F\u6837\u672C'
}

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  taskId: undefined,
  isCorrect: undefined
})

function getList() {
  loading.value = true
  listFeedback(queryParams).then(res => {
    feedbackList.value = res.rows || []
    total.value = res.total || 0
    hydrateFeedbackPreview(feedbackList.value)
    loadStats()
  }).finally(() => { loading.value = false })
}

function loadStats() {
  getFeedbackStats().then(res => {
    const raw = res?.data ?? res ?? {}
    stats.value = {
      totalFeedback: raw.totalFeedback ?? raw.totalfeedback ?? raw.total_feedback ?? 0,
      correctCount: raw.correctCount ?? raw.correctcount ?? raw.correct_count ?? 0,
      incorrectCount: raw.incorrectCount ?? raw.incorrectcount ?? raw.incorrect_count ?? 0,
      accuracyRate: raw.accuracyRate ?? raw.accuracyrate ?? raw.accuracy_rate ?? 0
    }
  }).catch(() => {})
}

function handleQuery() {
  queryParams.pageNum = 1
  getList()
}

function resetQuery() {
  queryParams.taskId = undefined
  queryParams.isCorrect = undefined
  queryParams.pageNum = 1
  getList()
}

function getFeedbackImgId(row) {
  return row?.imgId || row?.img_id || row?.imageId || row?.image_id || row?.resultImgId || row?.result_img_id || '-'
}

function getFeedbackStatusText(isCorrect) {
  return isCorrect === '1' ? copy.correct : copy.incorrect
}

function buildPreviewKey(taskId, resultIndex) {
  return `${taskId || ''}:${resultIndex ?? ''}`
}

function parseTaskResults(resultJson) {
  try {
    const parsed = typeof resultJson === 'string' ? JSON.parse(resultJson) : resultJson
    return parsed?.results || parsed?.topK || parsed?.Results || []
  } catch {
    return []
  }
}

function getDirectFeedbackImgUrl(row) {
  if (!row) return ''
  const directUrl =
    row.imgUrl ||
    row.img_url ||
    row.imageUrl ||
    row.image_url ||
    row.coverUrl ||
    row.cover_url ||
    row.queryImgUrl ||
    row.query_img_url ||
    row.thumbnailUrl ||
    row.thumbnail_url ||
    row.thumbUrl ||
    row.thumb_url ||
    row.url ||
    row.path
  if (directUrl) return resolveImgUrl(directUrl)
  return getResultImgUrl({
    imgUrl: row.imgUrl || row.imageUrl || row.resultImgUrl || row.result_img_url,
    img_url: row.img_url || row.image_url || row.result_img_url,
    imgId: row.imgId || row.imageId || row.resultImgId,
    img_id: row.img_id || row.image_id || row.result_img_id
  })
}

function hydrateFeedbackPreview(rows) {
  const candidates = rows.filter((row) => !getDirectFeedbackImgUrl(row) && row?.taskId != null && row?.resultIndex != null)
  const taskIds = [...new Set(candidates.map((row) => row.taskId).filter(Boolean))]
  if (!taskIds.length) return

  Promise.allSettled(taskIds.map((taskId) => getReidTask(taskId, { silentError: true }))).then((responses) => {
    const nextMap = { ...feedbackPreviewMap.value }
    responses.forEach((response, index) => {
      if (response.status !== 'fulfilled') return
      const taskId = taskIds[index]
      const task = response.value?.data || {}
      parseTaskResults(task.resultJson).forEach((item, resultIndex) => {
        const previewUrl = getResultImgUrl(item)
        if (previewUrl) {
          nextMap[buildPreviewKey(taskId, resultIndex)] = previewUrl
        }
      })
    })
    feedbackPreviewMap.value = nextMap
  }).catch(() => {})
}

function getFeedbackImgUrl(row) {
  const directUrl = getDirectFeedbackImgUrl(row)
  if (directUrl) return directUrl
  return feedbackPreviewMap.value[buildPreviewKey(row?.taskId, row?.resultIndex)] || ''
}

onMounted(() => {
  getList()
})
</script>

<style scoped>
.reid-feedback-page {
  width: 100%;
  padding: var(--bs-spacing-lg);
  min-height: calc(100vh - 84px);
  box-sizing: border-box;
}

.reid-feedback-page.is-embedded {
  padding: 0;
  min-height: auto;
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

.stat-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--bs-spacing-md);
  margin-bottom: var(--bs-spacing-lg);
}

@media (max-width: 992px) {
  .stat-row {
    grid-template-columns: repeat(2, 1fr);
  }
}

.stat-card {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card);
  padding: var(--bs-spacing-lg);
  text-align: center;
  transition: all var(--bs-transition-base);
}

.stat-card:hover {
  border-color: color-mix(in srgb, var(--bs-primary) 30%, transparent);
  box-shadow: var(--bs-shadow-md);
}

.stat-icon {
  width: 48px;
  height: 48px;
  margin: 0 auto var(--bs-spacing-md);
  border-radius: var(--bs-radius-button);
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon--total {
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 25%, transparent), color-mix(in srgb, var(--bs-primary) 10%, transparent));
  color: var(--bs-primary);
}

.stat-icon--correct {
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-success) 25%, transparent), color-mix(in srgb, var(--bs-success) 10%, transparent));
  color: var(--bs-success);
}

.stat-icon--wrong {
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-error) 25%, transparent), color-mix(in srgb, var(--bs-error) 10%, transparent));
  color: var(--bs-error);
}

.stat-icon--rate {
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 25%, transparent), color-mix(in srgb, var(--bs-primary) 10%, transparent));
  color: var(--bs-primary);
}

.stat-num {
  font-size: var(--bs-font-2xl);
  font-weight: 700;
  color: var(--bs-text-primary);
  font-family: var(--bs-font-mono);
}

.stat-card--correct .stat-num { color: var(--bs-success); }
.stat-card--wrong .stat-num { color: var(--bs-error); }
.stat-card--rate .stat-num { color: var(--bs-primary); }

.stat-label {
  font-size: var(--bs-font-sm);
  color: var(--bs-text-secondary);
  margin-top: var(--bs-spacing-xs);
}

.content-panel {
  width: 100%;
  max-width: 100%;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card);
  padding: var(--bs-spacing-lg);
  transition: all var(--bs-transition-base);
}

.content-panel:hover {
  border-color: color-mix(in srgb, var(--bs-primary) 30%, transparent);
  box-shadow: var(--bs-shadow-md);
}

.query-form {
  margin-bottom: 10px;
}

.query-form :deep(.el-form-item) {
  margin-right: 14px;
  margin-bottom: 12px;
}

.query-form :deep(.el-form-item__label) {
  color: var(--bs-text-secondary);
  font-size: 12px;
  font-weight: 600;
}

.query-input {
  width: 160px;
}

.query-select {
  width: 140px;
}

.query-form .el-button {
  display: inline-flex;
  align-items: center;
}

.feedback-table-inner {
  width: 100%;
}

.feedback-table-inner :deep(.el-table) {
  --el-table-border-color: var(--bs-border);
  --el-table-bg-color: transparent;
  border-radius: 24px;
  overflow: hidden;
  width: 100% !important;
}

.feedback-table-inner :deep(.el-table::before) {
  display: none;
}

.feedback-table-inner :deep(.el-table__body),
.feedback-table-inner :deep(.el-table__header-wrapper table) {
  width: 100% !important;
}

.feedback-table-inner :deep(.el-table th.el-table__cell) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 88%, transparent);
  color: var(--bs-text-secondary);
  font-weight: 600;
  font-size: 13px;
  padding: 14px 18px !important;
  border-bottom: 1px solid color-mix(in srgb, var(--bs-border) 88%, transparent);
}

.feedback-table-inner :deep(.el-table__header-wrapper th.el-table__cell) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 92%, transparent) !important;
}

.feedback-table-inner :deep(.el-table td.el-table__cell) {
  padding: 14px 18px !important;
  border-bottom: 1px solid color-mix(in srgb, var(--bs-border) 78%, transparent);
}

.feedback-table-inner :deep(.el-table tbody tr:nth-child(2n) > td) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 54%, transparent);
}

.feedback-table-inner :deep(.el-table__body tr:nth-child(2n) > td.el-table__cell) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 54%, transparent) !important;
}

.feedback-table-inner :deep(.el-table tbody tr:hover > td) {
  background: color-mix(in srgb, var(--bs-primary) 7%, var(--bs-bg-dark)) !important;
}

.feedback-table-inner :deep(.el-table__body tr:hover > td.el-table__cell) {
  background: color-mix(in srgb, var(--bs-primary) 7%, var(--bs-bg-dark)) !important;
}

.img-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.feedback-thumb {
  width: 60px;
  height: 60px;
  border-radius: 16px;
  border: 1px solid var(--bs-border, #30363d);
  box-sizing: border-box;
  overflow: hidden;
  cursor: pointer;
  flex-shrink: 0;
  background: color-mix(in srgb, var(--bs-bg-dark) 86%, transparent);
  box-shadow: inset 0 1px 0 color-mix(in srgb, white 28%, transparent);
}

.feedback-thumb :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.feedback-thumb--placeholder {
  background: var(--bs-bg-dark-hover);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bs-text-tertiary);
}

.feedback-status-cell,
.feedback-correct-player-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.feedback-status-cell {
  white-space: nowrap;
}

.img-id-text {
  font-size: 11px;
  color: var(--bs-text-secondary);
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}

.pagination-wrap {
  margin-top: var(--bs-spacing-lg);
  padding-top: var(--bs-spacing-md);
  border-top: 1px solid var(--bs-border);
}

.pagination-wrap :deep(.el-pagination .btn-prev),
.pagination-wrap :deep(.el-pagination .btn-next),
.pagination-wrap :deep(.el-pagination .el-pager li) {
  min-width: 32px;
  height: 32px;
  border-radius: 10px;
  border: 1px solid var(--bs-border);
  background: var(--bs-bg-dark);
  color: var(--bs-text-secondary);
  transition: all var(--bs-transition-base);
}

.pagination-wrap :deep(.el-pagination .el-pager li.is-active) {
  color: #fff;
  border-color: transparent;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  box-shadow: var(--bs-shadow-glow-primary);
}
</style>
<style scoped src="./reid-table-surface-buttons.css"></style>
