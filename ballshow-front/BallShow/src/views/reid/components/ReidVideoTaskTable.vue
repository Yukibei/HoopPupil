<template>
  <div class="video-task-panel bs-card" :class="{ compact }">
    <ReidTablePanelHeader
      :eyebrow="copy.panelEyebrow"
      :title="title"
      :subtitle="panelSubtitle"
    >
      <template #actions>
        <el-button
          v-if="compact && viewAllPath"
          class="view-all-btn reid-surface-btn reid-surface-btn--wide reid-surface-btn--ghost"
          @click="$router.push(viewAllPath)"
        >
          {{ copy.viewAll }}
        </el-button>

        <el-button
          v-else
          class="refresh-btn reid-surface-btn reid-surface-btn--wide reid-surface-btn--ghost"
          @click="load"
        >
          {{ copy.refresh }}
        </el-button>
      </template>
    </ReidTablePanelHeader>

    <div v-if="compact" class="compact-list" v-loading="loading">
      <el-empty v-if="!list.length" :description="copy.empty" :image-size="72" />

      <button
        v-for="item in list"
        v-else
        :key="item.taskId"
        type="button"
        class="task-card"
        @click="$emit('openTask', item.taskId)"
      >
        <div class="task-card__head">
          <span class="task-name">{{ item.videoName || copy.unnamedVideo }}</span>
          <el-tag size="small" :type="getStatusTag(item.status)">{{ getStatusText(item.status) }}</el-tag>
        </div>

        <div class="task-card__meta">
          <span class="task-meta-chip">{{ copy.taskPrefix }} {{ item.taskId }}</span>
          <span class="task-meta-chip">{{ formatDuration(item.durationSec) }}</span>
          <span class="task-meta-chip">{{ formatTime(item.createTime) }}</span>
        </div>

        <p class="task-card__hint">{{ copy.cardHint }}</p>
      </button>
    </div>

    <template v-else>
      <el-table v-loading="loading" :data="list" class="task-table" style="width: 100%">
        <el-table-column :label="copy.taskIdLabel" prop="taskId" min-width="100" />
        <el-table-column :label="copy.videoNameLabel" prop="videoName" min-width="220" show-overflow-tooltip />
        <el-table-column :label="copy.statusLabel" min-width="110">
          <template #default="{ row }">
            <ReidStatusPill :label="getStatusText(row.status)" :tone="getStatusTone(row.status)" />
          </template>
        </el-table-column>
        <el-table-column :label="copy.durationLabel" min-width="100">
          <template #default="{ row }">{{ formatDuration(row.durationSec) }}</template>
        </el-table-column>
        <el-table-column :label="copy.frameLabel" min-width="100">
          <template #default="{ row }">{{ row.frameInterval ? `${row.frameInterval} ${copy.frameUnit}` : '--' }}</template>
        </el-table-column>
        <el-table-column :label="copy.progressLabel" min-width="150">
          <template #default="{ row }">
            <div class="progress-rail">
              <div class="progress-rail__track">
                <span class="progress-rail__fill" :style="{ width: `${getProgressPercent(row)}%` }"></span>
              </div>
              <span class="progress-text">{{ row.processedFrames || 0 }} / {{ row.totalFrames || 0 }} {{ copy.frameUnit }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="copy.submitTimeLabel" prop="createTime" min-width="180" show-overflow-tooltip />
        <el-table-column :label="copy.actionLabel" width="126" fixed="right">
          <template #default="{ row }">
            <el-button class="task-op-btn reid-surface-btn reid-surface-btn--small" @click="$emit('openTask', row.taskId)">
              {{ copy.viewTask }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="showPagination && total > pageSize" class="pagination-wrap">
        <pagination
          :total="total"
          v-model:page="query.pageNum"
          v-model:limit="query.pageSize"
          @pagination="load"
        />
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { listVideoHistory } from '@/api/reid/video'
import ReidStatusPill from '@/views/reid/components/table/ReidStatusPill.vue'
import ReidTablePanelHeader from '@/views/reid/components/table/ReidTablePanelHeader.vue'

const props = defineProps({
  title: { type: String, default: '\u89c6\u9891\u4efb\u52a1' },
  pageSize: { type: Number, default: 6 },
  compact: { type: Boolean, default: false },
  showPagination: { type: Boolean, default: true },
  viewAllPath: { type: String, default: '/reid/insights?tab=tasks&mode=video' }
})

defineEmits(['openTask'])

const copy = {
  panelEyebrow: '\u89C6\u9891\u4EFB\u52A1',
  viewAll: '\u67e5\u770b\u5168\u90e8',
  refresh: '\u5237\u65b0\u5217\u8868',
  empty: '\u6682\u65e0\u89c6\u9891\u68c0\u7d22\u8bb0\u5f55',
  unnamedVideo: '\u672a\u547d\u540d\u89c6\u9891',
  taskPrefix: '\u4efb\u52a1',
  cardHint: '\u70b9\u51fb\u7ee7\u7eed\u56de\u770b\u65f6\u95f4\u7ebf\u4e0e\u89c6\u9891\u7ed3\u679c',
  taskIdLabel: '\u4efb\u52a1ID',
  videoNameLabel: '\u89c6\u9891\u540d\u79f0',
  statusLabel: '\u72b6\u6001',
  durationLabel: '\u65f6\u957f',
  frameLabel: '\u62bd\u5e27',
  frameUnit: '\u5e27',
  progressLabel: '\u8fdb\u5ea6',
  submitTimeLabel: '\u63d0\u4ea4\u65f6\u95f4',
  actionLabel: '\u64cd\u4f5c',
  viewTask: '\u67e5\u770b\u4efb\u52a1',
  done: '\u5df2\u5b8c\u6210',
  failed: '\u5931\u8d25',
  processing: '\u5904\u7406\u4e2d',
  queueing: '\u6392\u961f\u4e2d'
}

const loading = ref(false)
const total = ref(0)
const list = ref([])
const query = reactive({
  pageNum: 1,
  pageSize: props.pageSize
})

const panelSubtitle = computed(() => (
  props.compact
    ? '\u6700\u8fd1\u7684\u89c6\u9891\u68c0\u7d22\u4efb\u52a1\uff0c\u53ef\u4e00\u952e\u56de\u5230\u65f6\u95f4\u7ebf\u7ed3\u679c'
    : '\u89c6\u9891\u68c0\u7d22\u4efb\u52a1\u8bb0\u5f55\u4e0e\u5904\u7406\u72b6\u6001\u603b\u89c8'
))

function load() {
  loading.value = true
  listVideoHistory(query).then((res) => {
    list.value = res.rows || []
    total.value = res.total || 0
  }).finally(() => {
    loading.value = false
  })
}

function getStatusText(status) {
  if (status === '2') return '\u5DF2\u5B8C\u6210'
  if (status === '3') return '\u5DF2\u5931\u8D25'
  if (status === '1') return '\u5904\u7406\u4E2D'
  return '\u6392\u961F\u4E2D'
}

function getStatusTag(status) {
  if (status === '2') return 'success'
  if (status === '3') return 'danger'
  return 'warning'
}

function getStatusTone(status) {
  if (status === '2') return 'success'
  if (status === '3') return 'danger'
  if (status === '1') return 'warning'
  return 'queue'
}

function getProgressPercent(row) {
  const totalFrames = Number(row?.totalFrames || 0)
  const processedFrames = Number(row?.processedFrames || 0)
  if (!totalFrames) return 0
  return Math.max(0, Math.min(100, Math.round((processedFrames / totalFrames) * 100)))
}

function formatDuration(value) {
  if (!value && value !== 0) return '--'
  const totalSec = Number(value)
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return `${min}:${String(sec).padStart(2, '0')}`
}

function formatTime(value) {
  if (!value) return '--'
  return String(value).slice(5, 16).replace('T', ' ')
}

watch(
  () => props.pageSize,
  (pageSize) => {
    query.pageSize = pageSize
    load()
  }
)

onMounted(load)
</script>

<style scoped>
.video-task-panel {
  padding: var(--bs-spacing-lg);
}

.view-all-btn,
.refresh-btn {
  flex: 0 0 auto;
  min-width: 102px;
}

.compact-list {
  display: grid;
  gap: 12px;
}

.task-card {
  width: 100%;
  text-align: left;
  border: 1px solid var(--bs-border);
  background: linear-gradient(180deg, color-mix(in srgb, var(--bs-primary) 4%, transparent), var(--bs-bg-dark-hover));
  border-radius: 16px;
  padding: 14px 16px;
  transition: all var(--bs-transition-base);
}

.task-card:hover {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--bs-primary) 28%, transparent);
  box-shadow: var(--bs-shadow-md);
}

.task-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.task-name {
  font-size: var(--bs-font-sm);
  font-weight: 700;
  color: var(--bs-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.task-meta-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--bs-bg-dark) 68%, transparent);
  border: 1px solid color-mix(in srgb, var(--bs-primary) 10%, var(--bs-border));
  color: var(--bs-text-secondary);
  font-size: 12px;
  font-weight: 600;
}

.task-card__hint {
  margin: 10px 0 0;
  color: var(--bs-text-tertiary);
  font-size: 12px;
}

.task-table :deep(.el-table) {
  --el-table-border-color: var(--bs-border);
  --el-table-bg-color: transparent;
  border-radius: 24px;
  overflow: hidden;
}

.task-table :deep(.el-table::before) {
  display: none;
}

.task-table :deep(.el-table th.el-table__cell) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 90%, transparent);
  color: var(--bs-text-secondary);
  font-weight: 600;
  font-size: 13px;
  padding: 14px 18px !important;
  border-bottom: 1px solid color-mix(in srgb, var(--bs-border) 78%, transparent);
}

.task-table :deep(.el-table td.el-table__cell) {
  padding: 14px 18px !important;
  color: var(--bs-text-primary);
  border-bottom: 1px solid color-mix(in srgb, var(--bs-border) 78%, transparent);
}

.task-table :deep(.el-table tbody tr:nth-child(2n) > td.el-table__cell) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 54%, transparent) !important;
}

.task-table :deep(.el-table__body tr:hover > td.el-table__cell) {
  background: color-mix(in srgb, var(--bs-primary) 7%, var(--bs-bg-dark)) !important;
}

.progress-rail {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.progress-rail__track {
  position: relative;
  width: 100%;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 76%, transparent);
  border: 1px solid color-mix(in srgb, var(--bs-border) 70%, transparent);
}

.progress-rail__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--bs-primary) 58%, transparent),
    color-mix(in srgb, var(--bs-primary-light) 76%, transparent)
  );
  box-shadow: 0 0 16px color-mix(in srgb, var(--bs-primary) 20%, transparent);
}

.progress-text {
  color: var(--bs-text-secondary);
  font-size: 12px;
  line-height: 1;
}

.task-op-btn {
  min-width: 86px;
}

.pagination-wrap {
  margin-top: 16px;
}

</style>
<style scoped src="../reid-table-surface-buttons.css"></style>
