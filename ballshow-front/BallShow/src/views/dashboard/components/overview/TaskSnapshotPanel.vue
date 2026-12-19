<template>
  <div class="task-snapshot" :class="{ 'light-card': !isDark }">
    <div class="snapshot-header">
      <div class="snapshot-icon">
        <el-icon><DataAnalysis /></el-icon>
      </div>
      <div class="snapshot-copy">
        <span class="snapshot-title">任务快照</span>
        <span class="snapshot-subtitle">当前大屏关键任务概览</span>
      </div>
      <span class="snapshot-chip">LIVE</span>
    </div>

    <div class="snapshot-grid">
      <article v-for="item in metrics" :key="item.key" class="snapshot-item">
        <span class="snapshot-label">{{ item.label }}</span>
        <strong class="snapshot-value">{{ item.value }}</strong>
        <span class="snapshot-note">{{ item.note }}</span>
      </article>
    </div>

    <div class="snapshot-progress">
      <div class="snapshot-progress__head">
        <span>近 7 天匹配完成度</span>
        <strong>{{ successRate }}%</strong>
      </div>
      <div class="snapshot-progress__bar">
        <div class="snapshot-progress__fill" :style="{ width: `${successRate}%` }"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { DataAnalysis } from '@element-plus/icons-vue'

const props = defineProps({
  summary: { type: Object, default: () => ({}) },
  trendData: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})

const totalSearch = computed(() => {
  const trendTotal = props.trendData.reduce((sum, item) => sum + (item.count || 0), 0)
  return trendTotal || props.summary.todaySearchCount || 0
})

const totalSuccess = computed(() => {
  const trendSuccess = props.trendData.reduce((sum, item) => sum + (item.successCount || 0), 0)
  if (trendSuccess) return trendSuccess
  return Math.round(totalSearch.value * 0.88)
})

const successRate = computed(() => {
  if (!totalSearch.value) return 0
  return Math.min(100, Math.round((totalSuccess.value / totalSearch.value) * 100))
})

const responseAvg = computed(() => {
  if (!props.trendData.length) return 0
  const total = props.trendData.reduce((sum, item) => sum + (item.responseTime || 0), 0)
  return Math.round(total / props.trendData.length)
})

const metrics = computed(() => [
  {
    key: 'today',
    label: '今日检索',
    value: formatValue(totalSearch.value),
    note: '实时查询量'
  },
  {
    key: 'success',
    label: '匹配成功',
    value: `${successRate.value}%`,
    note: `${formatValue(totalSuccess.value)} 次命中`
  },
  {
    key: 'reid',
    label: 'ReID 任务',
    value: formatValue(props.summary.reidTaskCount || 0),
    note: '识别链路总量'
  },
  {
    key: 'video',
    label: 'AI 视频',
    value: formatValue(props.summary.videoTaskCount || 0),
    note: responseAvg.value ? `均值 ${responseAvg.value} ms` : '等待刷新'
  }
])

function formatValue(value) {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`
  if (value >= 10000) return `${(value / 10000).toFixed(1)}w`
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`
  return String(value)
}
</script>

<style scoped>
.task-snapshot {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 18px 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.task-snapshot:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255, 255, 255, 0.12);
}

.light-card.task-snapshot {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.snapshot-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.snapshot-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(14, 165, 233, 0.2), rgba(59, 130, 246, 0.12));
  color: var(--bs-primary);
}

.snapshot-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.snapshot-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.snapshot-subtitle {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.snapshot-chip {
  margin-left: auto;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(239, 68, 68, 0.14);
  color: #ef4444;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.snapshot-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.snapshot-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 12px 12px 11px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.light-card .snapshot-item {
  background: rgba(255, 255, 255, 0.72);
  border-color: rgba(37, 99, 235, 0.08);
}

.snapshot-label {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.snapshot-value {
  font-size: 22px;
  font-weight: 800;
  line-height: 1.1;
  color: var(--bs-text-primary);
}

.snapshot-note {
  font-size: 11px;
  color: var(--bs-text-secondary);
}

.snapshot-progress {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.light-card .snapshot-progress {
  border-top-color: var(--bs-border);
}

.snapshot-progress__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--bs-text-secondary);
}

.snapshot-progress__head strong {
  font-size: 13px;
  color: var(--bs-primary);
}

.snapshot-progress__bar {
  height: 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.light-card .snapshot-progress__bar {
  background: var(--bs-bg-dark-hover);
}

.snapshot-progress__fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--bs-primary), var(--bs-accent-gold));
}
</style>
