<template>
  <div class="history-table bs-card">
    <div class="panel-header">
      <div class="panel-icon">
        <el-icon :size="20"><Clock /></el-icon>
      </div>
      <div class="header-content">
        <div class="panel-copy">
          <span class="panel-title">{{ copy.title }}</span>
          <span class="panel-subtitle">{{ copy.subtitle }}</span>
        </div>
        <el-button class="view-all-btn reid-glass-btn" @click="$router.push(viewAllPath)">
          {{ copy.viewAll }}
          <el-icon><ArrowRight /></el-icon>
        </el-button>
      </div>
    </div>

    <el-table v-loading="loading" :data="list" size="default" class="history-table-inner" style="width: 100%">
      <el-table-column :label="copy.taskIdLabel" prop="taskId" min-width="112" align="left" />

      <el-table-column :label="copy.queryImageLabel" min-width="110" align="center">
        <template #default="{ row }">
          <el-image
            v-if="row.queryImgUrl"
            :src="resolveImgUrl(row.queryImgUrl)"
            fit="cover"
            class="thumb-img"
            :preview-src-list="[resolveImgUrl(row.queryImgUrl)]"
            preview-teleported
          />
          <div v-else class="image-placeholder">{{ copy.emptyCell }}</div>
        </template>
      </el-table-column>

      <el-table-column :label="copy.overviewLabel" min-width="380" align="left" class-name="result-column">
        <template #default="{ row }">
          <div v-if="row.resultJson && row.status === '1'" class="result-preview">
            <div v-for="(item, idx) in parseResults(row.resultJson).slice(0, 6)" :key="idx" class="preview-item">
              <el-image
                v-if="getResultImgUrl(item)"
                :src="getResultImgUrl(item)"
                fit="cover"
                class="preview-thumb"
                :preview-src-list="parseResults(row.resultJson).map(result => getResultImgUrl(result)).filter(Boolean)"
                preview-teleported
              >
                <template #error>
                  <div class="preview-thumb preview-thumb--placeholder">
                    <el-icon :size="20"><Picture /></el-icon>
                  </div>
                </template>
              </el-image>

              <div v-else class="preview-thumb preview-thumb--placeholder">
                <el-icon :size="20"><Picture /></el-icon>
              </div>

              <div class="preview-meta">
                <span class="preview-name">{{ item.playerName || item.player_id || item.playerId || copy.unknownPlayer }}</span>
                <span class="preview-algo-id" :title="item.imgId || item.img_id">{{ item.imgId || item.img_id || '-' }}</span>
                <el-tag
                  v-if="item.score != null"
                  size="small"
                  :type="item.score >= 0.8 ? 'success' : (item.score >= 0.6 ? 'warning' : 'info')"
                  class="preview-score"
                >
                  {{ (item.score * 100).toFixed(1) }}%
                </el-tag>
              </div>
            </div>

            <span v-if="parseResults(row.resultJson).length > 6" class="more-text">
              +{{ parseResults(row.resultJson).length - 6 }}
            </span>
          </div>

          <span v-else-if="row.status === '1'" class="no-result">{{ copy.noMatch }}</span>
          <span v-else class="no-data">-</span>
        </template>
      </el-table-column>

      <el-table-column :label="copy.statusLabel" width="104" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.status === '1'" type="success">{{ copy.done }}</el-tag>
          <el-tag v-else-if="row.status === '2'" type="danger">{{ copy.failed }}</el-tag>
          <el-tag v-else type="warning">{{ copy.processing }}</el-tag>
        </template>
      </el-table-column>

      <el-table-column :label="copy.submitTimeLabel" prop="createTime" min-width="176" align="left" show-overflow-tooltip />

      <el-table-column :label="copy.actionLabel" width="128" align="center" fixed="right">
        <template #default="{ row }">
          <el-button class="history-op-btn reid-glass-btn" @click="$emit('loadResult', row.taskId)">
            <el-icon><View /></el-icon>
            {{ copy.viewResult }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Clock, ArrowRight, View, Picture } from '@element-plus/icons-vue'
import { listReidHistory } from '@/api/reid'
import { resolveImgUrl, getResultImgUrl } from '@/utils/reid-image'

const props = defineProps({
  pageSize: { type: Number, default: 5 },
  viewAllPath: { type: String, default: '/reid/insights?tab=tasks&mode=image' }
})

defineEmits(['loadResult'])

const copy = {
  title: '\u6700\u8fd1\u56fe\u7247\u68c0\u7d22',
  subtitle: '\u6700\u8fd1\u63d0\u4ea4\u7684\u56fe\u7247\u4efb\u52a1\uff0c\u53ef\u76f4\u63a5\u56de\u586b\u5230\u4e0a\u65b9\u5de5\u4f5c\u53f0\u7ee7\u7eed\u6838\u9a8c',
  viewAll: '\u67e5\u770b\u5168\u90e8',
  taskIdLabel: '\u4efb\u52a1ID',
  queryImageLabel: '\u67e5\u8be2\u56fe',
  overviewLabel: '\u547d\u4e2d\u6982\u89c8',
  statusLabel: '\u72b6\u6001',
  submitTimeLabel: '\u63d0\u4ea4\u65f6\u95f4',
  actionLabel: '\u64cd\u4f5c',
  viewResult: '\u67e5\u770b\u7ed3\u679c',
  emptyCell: '\u65e0',
  unknownPlayer: '\u672a\u77e5\u7403\u5458',
  noMatch: '\u6682\u65e0\u5339\u914d\u7ed3\u679c',
  done: '\u5b8c\u6210',
  failed: '\u5931\u8d25',
  processing: '\u5904\u7406\u4e2d'
}

const loading = ref(false)
const list = ref([])

function parseResults(resultJson) {
  try {
    const parsed = typeof resultJson === 'string' ? JSON.parse(resultJson) : resultJson
    return parsed.results ?? parsed.topK ?? parsed.Results ?? []
  } catch {
    return []
  }
}

function load() {
  loading.value = true
  listReidHistory({ pageNum: 1, pageSize: props.pageSize }).then((res) => {
    list.value = res.rows || []
  }).finally(() => {
    loading.value = false
  })
}

onMounted(load)
</script>

<style scoped>
.history-table {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card);
  padding: var(--bs-spacing-lg);
  transition: all var(--bs-transition-base);
}

.history-table:hover {
  border-color: color-mix(in srgb, var(--bs-primary) 30%, transparent);
  box-shadow: var(--bs-shadow-md);
}

.panel-header {
  display: flex;
  align-items: center;
  gap: var(--bs-spacing-md);
  margin-bottom: var(--bs-spacing-md);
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

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex: 1;
}

.panel-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.panel-title {
  font-size: var(--bs-font-lg);
  font-weight: 700;
  color: var(--bs-text-primary);
}

.panel-subtitle {
  color: var(--bs-text-tertiary);
  font-size: 12px;
  line-height: 1.6;
}

.view-all-btn {
  flex: 0 0 auto;
  min-width: 126px;
}

.thumb-img {
  width: 48px;
  height: 48px;
  border-radius: var(--bs-radius-button);
  cursor: pointer;
  display: block;
  margin: 0 auto;
  transition: all var(--bs-transition-base);
  border: 1px solid var(--bs-border);
  box-sizing: border-box;
}

.thumb-img:hover {
  box-shadow: var(--bs-shadow-glow-primary);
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
  padding-left: 0;
}

.result-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-start;
  width: 100%;
  min-width: 0;
}

.preview-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  flex: 1 1 72px;
  min-width: 64px;
  max-width: 90px;
  padding: 6px;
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
  border-radius: 8px;
  cursor: pointer;
  overflow: hidden;
  flex-shrink: 0;
  border: 1px solid var(--bs-border);
  box-sizing: border-box;
}

.preview-thumb :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-thumb--placeholder {
  background: var(--bs-bg-dark-hover);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bs-text-tertiary);
}

.preview-meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  min-width: 0;
  width: 100%;
}

.preview-name {
  font-size: 11px;
  font-weight: 600;
  color: var(--bs-text-primary);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}

.preview-algo-id {
  font-size: 10px;
  color: var(--bs-text-tertiary);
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
  padding: 6px 0;
  flex: 0 0 auto;
}

.no-result,
.no-data {
  color: var(--bs-text-tertiary);
  font-size: 13px;
}

.history-table-inner :deep(.el-table) {
  --el-table-border-color: var(--bs-border);
  --el-table-bg-color: transparent;
  width: 100% !important;
  border-radius: var(--bs-radius-card);
  overflow: hidden;
}

.history-table-inner :deep(.el-table::before) {
  display: none;
}

.history-table-inner :deep(.el-table th.el-table__cell),
.history-table-inner :deep(.el-table td.el-table__cell) {
  padding: 14px 20px;
  border-bottom: 1px solid var(--bs-border);
}

.history-table-inner :deep(.el-table th.el-table__cell .cell),
.history-table-inner :deep(.el-table td.el-table__cell .cell) {
  padding: 0;
}

.history-table-inner :deep(.el-table th.el-table__cell) {
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 12%, transparent), color-mix(in srgb, var(--bs-bg-dark-hover) 88%, transparent));
  color: var(--bs-text-secondary);
  font-weight: 600;
  font-size: var(--bs-font-sm);
  letter-spacing: 0.02em;
}

.history-table-inner :deep(.el-table__header-wrapper th.el-table__cell) {
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 14%, transparent), color-mix(in srgb, var(--bs-bg-dark-hover) 86%, transparent)) !important;
}

.history-table-inner :deep(.el-table tbody tr:nth-child(2n) > td.el-table__cell) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 72%, transparent) !important;
}

.history-table-inner :deep(.el-table__body tr:hover > td.el-table__cell) {
  background: color-mix(in srgb, var(--bs-primary) 10%, var(--bs-bg-dark)) !important;
}

.history-table-inner :deep(.el-tag) {
  border-radius: 999px;
  border: none;
  font-weight: 600;
  padding: 0 10px;
}

.history-op-btn {
  min-width: 104px;
}
</style>
<style scoped src="../reid-glass-table-buttons.css"></style>
