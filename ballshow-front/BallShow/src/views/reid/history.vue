<template>
  <div class="reid-history-page" :class="{ 'is-embedded': embedded }">
    <!-- 页面标题 -->
    <div v-if="!embedded" class="page-header">
      <h1 class="page-title">检索历史</h1>
      <p class="page-desc">查看图片检索任务记录，支持筛选、查看详情与批量删除</p>
    </div>

    <!-- 搜索与表格 -->
    <div class="content-panel bs-card">
      <ReidTablePanelHeader
        :icon="Clock"
        :eyebrow="copy.panelEyebrow"
        :title="copy.panelTitle"
        :subtitle="copy.panelSubtitle"
      />
      <el-form :model="queryParams" :inline="true" class="query-form">
        <el-form-item label="任务ID">
          <el-input v-model="queryParams.taskId" placeholder="请输入任务ID" clearable class="query-input" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" placeholder="全部" clearable class="query-select">
            <el-option label="处理中" value="0" />
            <el-option label="已完成" value="1" />
            <el-option label="失败" value="2" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <ReidTableQueryActions @query="handleQuery" @reset="handleReset" />
        </el-form-item>
      </el-form>

      <div class="toolbar-row">
        <el-button
          :disabled="!selectedTaskIds.length"
          class="batch-delete-btn reid-surface-btn reid-surface-btn--small reid-surface-btn--danger"
          @click="handleBatchDeleteRows"
        >
          <el-icon><Delete /></el-icon>
          批量删除
        </el-button>
      </div>

      <el-table v-loading="loading" :data="historyList" stripe class="history-table-inner" @selection-change="handleSelectionChange" style="width: 100%">
      <el-table-column type="selection" width="52" />
      <el-table-column label="任务ID" prop="taskId" min-width="110" />
      <el-table-column label="查询图片" min-width="110" align="center">
        <template #default="scope">
          <el-image
            v-if="scope.row.queryImgUrl"
            :src="resolveImgUrl(scope.row.queryImgUrl)"
            fit="cover"
            class="thumb-img"
            :preview-src-list="[resolveImgUrl(scope.row.queryImgUrl)]"
            preview-teleported
          >
            <template #error>
              <div class="image-placeholder">无</div>
            </template>
          </el-image>
          <span v-else class="no-data">-</span>
        </template>
      </el-table-column>
      <el-table-column label="匹配结果" min-width="420" class-name="result-column">
        <template #default="scope">
          <div v-if="scope.row.resultJson && scope.row.status === '1'" class="result-preview">
            <div v-for="(item, idx) in parseResultList(scope.row.resultJson).slice(0, 6)" :key="idx" class="preview-item">
              <el-image
                v-if="getResultImgUrl(item)"
                :src="getResultImgUrl(item)"
                fit="cover"
                class="preview-thumb"
                :preview-src-list="parseResultList(scope.row.resultJson).map(r => getResultImgUrl(r)).filter(Boolean)"
                preview-teleported
              >
                <template #error>
                  <div class="preview-thumb preview-thumb--placeholder"><el-icon :size="20"><Picture /></el-icon></div>
                </template>
              </el-image>
              <div v-else class="preview-thumb preview-thumb--placeholder"><el-icon :size="20"><Picture /></el-icon></div>
              <div class="preview-meta">
                <span class="preview-name">{{ item.playerName || item.playerId || '未知' }}</span>
                <el-tag size="small" :type="item.score >= 0.8 ? 'success' : (item.score >= 0.6 ? 'warning' : 'info')" class="preview-score">
                  {{ (item.score * 100).toFixed(1) }}%
                </el-tag>
              </div>
            </div>
            <span v-if="parseResultList(scope.row.resultJson).length > 6" class="more-text">
              +{{ parseResultList(scope.row.resultJson).length - 6 }}
            </span>
          </div>
          <span v-else-if="scope.row.status === '1'" class="no-result">无匹配结果</span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" min-width="100">
        <template #default="scope">
          <ReidStatusPill :label="getStatusLabel(scope.row.status)" :tone="getStatusTone(scope.row.status)" />
        </template>
      </el-table-column>
      <el-table-column label="提交时间" prop="createTime" min-width="175" show-overflow-tooltip />
      <el-table-column label="操作" width="184" align="center" fixed="right">
        <template #default="scope">
          <div class="history-op-btns">
            <el-button class="op-btn reid-surface-btn reid-surface-btn--small" @click="handleView(scope.row)">
              <el-icon><View /></el-icon> 查看
            </el-button>
              <el-button class="op-btn reid-surface-btn reid-surface-btn--small reid-surface-btn--danger" @click="handleDeleteRow(scope.row)">
              <el-icon><Delete /></el-icon> 删除
            </el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-wrap">
      <pagination
        v-show="total > 0"
        :total="total"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        @pagination="getList"
      />
    </div>
    </div>

    <!-- 结果详情对话框 -->
    <el-dialog v-model="detailDialogVisible" width="880px" class="detail-dialog" destroy-on-close>
      <template #header>
        <div class="dialog-header">
          <el-icon :size="20"><View /></el-icon>
          <span>检索结果详情</span>
        </div>
      </template>
      <div v-if="currentTask" class="detail-content">
        <div class="detail-top">
          <div class="detail-query-section">
            <div class="detail-query-img-wrap">
              <span class="detail-label">查询图片</span>
              <el-image
                v-if="currentTask.queryImgUrl"
                :src="resolveImgUrl(currentTask.queryImgUrl)"
                :preview-src-list="[resolveImgUrl(currentTask.queryImgUrl)]"
                fit="cover"
                class="detail-query-img"
                preview-teleported
              />
              <div v-else class="detail-query-placeholder">
                <el-icon :size="32"><Picture /></el-icon>
                <span>无查询图</span>
              </div>
            </div>
          </div>
          <div class="detail-meta-section">
            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="任务ID">{{ currentTask.taskId }}</el-descriptions-item>
              <el-descriptions-item label="状态">
                <ReidStatusPill :label="getStatusLabel(currentTask.status)" :tone="getStatusTone(currentTask.status)" />
              </el-descriptions-item>
              <el-descriptions-item label="提交时间">{{ currentTask.createTime }}</el-descriptions-item>
              <el-descriptions-item label="topK">{{ currentTask.topK }}</el-descriptions-item>
            </el-descriptions>
          </div>
        </div>

        <div v-if="currentTask.status === '1' && currentTask.resultJson" class="detail-results">
          <h4 class="detail-results-title">
            <el-icon><Picture /></el-icon>
            匹配结果
          </h4>
          <div class="results-grid">
            <div v-for="(item, idx) in parseResultList(currentTask.resultJson)" :key="idx" class="result-card">
              <div class="result-card-img-wrap">
                <el-image
                  :src="getResultImgUrl(item)"
                  :preview-src-list="parseResultList(currentTask.resultJson).map(r => getResultImgUrl(r)).filter(Boolean)"
                  fit="cover"
                  class="result-card-img"
                  preview-teleported
                >
                  <template #error>
                    <div class="image-error-placeholder"><el-icon :size="24"><Picture /></el-icon></div>
                  </template>
                </el-image>
                <span class="result-rank">{{ idx + 1 }}</span>
              </div>
              <div class="result-info">
                <div class="player-name">{{ item.playerName || '未知' }}</div>
                <div class="player-id">ID: {{ item.playerId }}</div>
                <el-tag :type="item.score >= 0.8 ? 'success' : (item.score >= 0.6 ? 'warning' : 'info')" size="small" class="result-score-tag">
                  {{ (item.score * 100).toFixed(1) }}%
                </el-tag>
              </div>
            </div>
          </div>
        </div>

        <div v-if="currentTask.status === '2'" class="error-info">
          <el-alert type="error" :title="currentTask.errorMsg || '检索失败'" show-icon />
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup name="ReidHistory">
defineProps({
  embedded: { type: Boolean, default: false }
})

import { ElMessage } from '@/utils/element-message'
import { ElMessageBox } from 'element-plus'
import { Clock, Delete, Picture, View } from '@element-plus/icons-vue'
import { listReidHistory, delReidTask, getReidTask } from '@/api/reid'
import { ref, reactive, onMounted } from 'vue'
import ReidStatusPill from '@/views/reid/components/table/ReidStatusPill.vue'
import ReidTablePanelHeader from '@/views/reid/components/table/ReidTablePanelHeader.vue'
import ReidTableQueryActions from '@/views/reid/components/table/ReidTableQueryActions.vue'
import { resolveImgUrl, getResultImgUrl } from '@/utils/reid-image'

const loading = ref(false)
const historyList = ref([])
const total = ref(0)
const selectedTaskIds = ref([])
const detailDialogVisible = ref(false)
const currentTask = ref(null)
const copy = {
  panelEyebrow: '\u56FE\u7247\u4EFB\u52A1',
  panelTitle: '\u68C0\u7D22\u8BB0\u5F55',
  panelSubtitle: '\u4FDD\u7559\u67E5\u8BE2\u56FE\u3001\u547D\u4E2D\u7F29\u7565\u56FE\u4E0E\u4EFB\u52A1\u72B6\u6001\uFF0C\u65B9\u4FBF\u73B0\u573A\u6F14\u793A\u65F6\u5FEB\u901F\u56DE\u770B\u3002',
  confirmDelete: '\u786E\u8BA4\u5220\u9664\u8BE5\u68C0\u7D22\u8BB0\u5F55\u5417\uFF1F',
  confirmBatchDelete: '\u786E\u8BA4\u5220\u9664\u9009\u4E2D\u7684\u68C0\u7D22\u8BB0\u5F55\u5417\uFF1F',
  confirmButton: '\u786E\u5B9A',
  cancelButton: '\u53D6\u6D88',
  dialogTitle: '\u63D0\u793A',
  deleteSuccess: '\u5220\u9664\u6210\u529F',
  batchDeleteSuccess: '\u6279\u91CF\u5220\u9664\u6210\u529F',
  statusDone: '\u5DF2\u5B8C\u6210',
  statusFailed: '\u5DF2\u5931\u8D25',
  statusProcessing: '\u5904\u7406\u4E2D'
}

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  taskId: undefined,
  status: undefined
})

function getList() {
  loading.value = true
  listReidHistory(queryParams).then(res => {
    historyList.value = res.rows || []
    total.value = res.total || 0
  }).finally(() => {
    loading.value = false
  })
}

function handleQuery() {
  queryParams.pageNum = 1
  getList()
}

function handleReset() {
  queryParams.taskId = undefined
  queryParams.status = undefined
  handleQuery()
}

function handleSelectionChange(selection) {
  selectedTaskIds.value = selection.map(item => item.taskId)
}

function handleView(row) {
  getReidTask(row.taskId).then(res => {
    currentTask.value = res.data
    detailDialogVisible.value = true
  })
}

function handleDelete(row) {
  ElMessageBox.confirm('确认删除该检索记录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    delReidTask([row.taskId]).then(() => {
      ElMessage.success('删除成功')
      getList()
    })
  })
}

function handleBatchDelete() {
  ElMessageBox.confirm('确认删除选中的检索记录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    delReidTask(selectedTaskIds.value).then(() => {
      ElMessage.success('批量删除成功')
      getList()
    })
  })
}

function handleDeleteRow(row) {
  ElMessageBox.confirm(copy.confirmDelete, copy.dialogTitle, {
    confirmButtonText: copy.confirmButton,
    cancelButtonText: copy.cancelButton,
    type: 'warning'
  }).then(() => {
    delReidTask([row.taskId]).then(() => {
      ElMessage.success(copy.deleteSuccess)
      getList()
    })
  })
}

function handleBatchDeleteRows() {
  ElMessageBox.confirm(copy.confirmBatchDelete, copy.dialogTitle, {
    confirmButtonText: copy.confirmButton,
    cancelButtonText: copy.cancelButton,
    type: 'warning'
  }).then(() => {
    delReidTask(selectedTaskIds.value).then(() => {
      ElMessage.success(copy.batchDeleteSuccess)
      getList()
    })
  })
}

function getStatusLabel(status) {
  if (status === '1') return copy.statusDone
  if (status === '2') return copy.statusFailed
  return copy.statusProcessing
}

function parseResultList(resultJson) {
  try {
    const parsed = JSON.parse(resultJson)
    return parsed.results || []
  } catch (e) {
    return []
  }
}

function getStatusTone(status) {
  if (status === '1') return 'success'
  if (status === '2') return 'danger'
  return 'warning'
}

onMounted(() => {
  getList()
})
</script>

<style scoped>
.reid-history-page {
  padding: var(--bs-spacing-lg);
  min-height: calc(100vh - 84px);
}

.reid-history-page.is-embedded {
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

.content-panel {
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
  width: 140px;
}

.query-select {
  width: 140px;
}

.query-form .el-button {
  display: inline-flex;
  align-items: center;
  gap: var(--bs-spacing-xs);
}

.toolbar-row {
  display: flex;
  justify-content: flex-end;
  margin: 2px 0 14px;
}

.toolbar-row .el-button {
  display: inline-flex;
  align-items: center;
  gap: var(--bs-spacing-xs);
}

.history-op-btns { display: flex; align-items: center; justify-content: center; gap: 8px; background: transparent; }
.history-op-btns .op-btn { display: inline-flex; align-items: center; min-width: 68px; box-shadow: none; }
.history-op-btns .op-btn:hover:not(:disabled),
.history-op-btns .op-btn:active:not(:disabled) { box-shadow: none; }

.thumb-img {
  width: 48px;
  height: 48px;
  border-radius: var(--bs-radius-button);
  border: 1px solid var(--bs-border, #30363d);
  box-sizing: border-box;
  cursor: pointer;
  display: block;
  margin: 0 auto;
}

.thumb-img:hover {
  box-shadow: var(--bs-shadow-glow-primary);
}

.no-data {
  color: var(--bs-text-tertiary);
}

.image-placeholder {
  width: 48px;
  height: 48px;
  margin: 0 auto;
  background: var(--bs-bg-dark-hover);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bs-text-tertiary);
  font-size: var(--bs-font-xs);
  border-radius: var(--bs-radius-button);
}

:deep(td.result-column .cell) {
  padding-inline: 12px;
}

.result-preview {
  display: flex;
  flex-flow: row nowrap;
  gap: 12px;
  align-items: flex-start;
  width: 100%;
  min-width: 0;
  padding-block: 4px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
  scrollbar-color: var(--bs-border) transparent;
}

.preview-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  flex: 0 0 78px;
  width: 78px;
  padding: 8px;
  background: var(--bs-bg-dark-hover);
  border-radius: var(--bs-radius-button);
  transition: all var(--bs-transition-base);
  box-sizing: border-box;
}

.preview-item:hover {
  background: color-mix(in srgb, var(--bs-primary) 12%, var(--bs-bg-dark-hover));
  box-shadow: var(--bs-shadow-glow-primary);
}

.preview-thumb {
  width: 52px;
  height: 52px;
  border-radius: 6px;
  cursor: pointer;
  overflow: hidden;
  flex-shrink: 0;
  border: 1px solid var(--bs-border, #30363d);
  box-sizing: border-box;
}

.preview-thumb :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 0;
  width: 100%;
}

.preview-name {
  font-size: 11px;
  color: var(--bs-text-primary);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}

.preview-score {
  font-size: 10px;
}

.more-text {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  align-self: center;
  padding: 4px 0;
  flex: 0 0 auto;
}

.no-result {
  color: var(--bs-text-tertiary);
  font-size: 13px;
}

.detail-content {
  max-height: 70vh;
  overflow-y: auto;
}

.detail-top {
  display: flex;
  gap: 24px;
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--bs-border);
}

.detail-query-section {
  flex-shrink: 0;
}

.detail-query-img-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--bs-text-secondary);
}

.detail-query-img {
  width: 140px;
  height: 140px;
  border-radius: var(--bs-radius-card);
  overflow: hidden;
  border: 1px solid var(--bs-border);
  cursor: pointer;
  transition: box-shadow var(--bs-transition-base);
}

.detail-query-img:hover {
  box-shadow: var(--bs-shadow-glow-primary);
}

.detail-query-placeholder {
  width: 140px;
  height: 140px;
  border-radius: var(--bs-radius-card);
  border: 1px dashed var(--bs-border);
  background: var(--bs-bg-dark-hover);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--bs-text-tertiary);
  font-size: 12px;
}

.detail-meta-section {
  flex: 1;
  min-width: 0;
}

.detail-results {
  margin-top: 0;
}

.detail-results-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  font-size: 15px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.detail-results-title .el-icon {
  color: var(--bs-primary);
}

.results-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 16px;
}

.result-card {
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card);
  overflow: hidden;
  background: var(--bs-bg-dark);
  transition: all var(--bs-transition-base);
}

.result-card:hover {
  border-color: color-mix(in srgb, var(--bs-primary) 50%, var(--bs-border));
  box-shadow: var(--bs-shadow-glow-primary);
}

.result-card-img-wrap {
  position: relative;
  padding-top: 100%;
  background: var(--bs-bg-dark-hover);
}

.result-card-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 1px solid var(--bs-border, #30363d);
  border-radius: var(--bs-radius-button);
  box-sizing: border-box;
}

.result-card-img-wrap .image-error-placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bs-bg-dark-hover);
  color: var(--bs-text-tertiary);
}

.result-rank {
  position: absolute;
  top: 6px;
  left: 6px;
  min-width: 24px;
  height: 24px;
  line-height: 24px;
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
  background: var(--bs-primary);
  border-radius: 4px;
}

.result-info {
  padding: 10px;
  text-align: center;
  background: var(--bs-bg-dark);
}

.player-name {
  font-weight: 500;
  margin-bottom: 2px;
  font-size: 13px;
  color: var(--bs-text-primary);
}

.player-id {
  font-size: 11px;
  color: var(--bs-text-tertiary);
  margin-bottom: 6px;
}

.result-score-tag {
  font-size: 11px;
}

.error-info {
  margin-top: 20px;
}

.dialog-header {
  display: flex;
  align-items: center;
  gap: var(--bs-spacing-sm);
  font-size: var(--bs-font-lg);
  font-weight: 600;
  color: var(--bs-text-primary);
}

.dialog-header .el-icon {
  color: var(--bs-primary);
}

.history-table-inner {
  --el-table-border-color: var(--bs-border);
  --el-table-bg-color: var(--bs-bg-dark);
  --el-table-tr-bg-color: var(--bs-bg-dark);
  --el-table-header-bg-color: var(--bs-bg-dark-hover);
  --el-table-row-hover-bg-color: color-mix(in srgb, var(--bs-primary) 7%, var(--bs-bg-dark));
  --el-fill-color-lighter: var(--bs-bg-dark-hover);
  border-radius: 24px;
  overflow: hidden;
}

.history-table-inner :deep(th.el-table__cell),
.history-table-inner :deep(td.el-table__cell) {
  padding-block: 14px;
  border-bottom: 1px solid var(--bs-border);
}

.history-table-inner :deep(th.el-table__cell) {
  color: var(--bs-text-secondary);
  font-weight: 600;
  font-size: 13px;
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
