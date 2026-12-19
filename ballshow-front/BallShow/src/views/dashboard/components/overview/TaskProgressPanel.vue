<template>
  <div class="task-progress-panel" :class="{ 'light-card': !isDark }">
    <div class="panel-header">
      <div class="panel-icon">
        <el-icon><CircleCheck /></el-icon>
      </div>
      <span class="panel-title">任务完成率</span>
      <span class="panel-value">{{ progressPercent }}%</span>
    </div>
    <div class="progress-wrap">
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
      </div>
    </div>
    <div class="progress-legend">
      <span>已完成 {{ successCount }}</span>
      <span>总计 {{ totalCount }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { CircleCheck } from '@element-plus/icons-vue'

const props = defineProps({
  trendData: { type: Array, default: () => [] },
  summary: { type: Object, default: () => ({}) },
  isDark: { type: Boolean, default: true }
})

const totalCount = computed(() => {
  const fromTrend = props.trendData.reduce((s, d) => s + (d.count || 0), 0)
  return fromTrend || props.summary.reidTaskCount || 0
})

const successCount = computed(() => {
  const fromTrend = props.trendData.reduce((s, d) => s + (d.successCount || 0), 0)
  return fromTrend || Math.round((props.summary.reidTaskCount || 0) * 0.85)
})

const progressPercent = computed(() => {
  const total = totalCount.value
  if (!total) return 0
  return Math.min(100, Math.round((successCount.value / total) * 100))
})
</script>

<style scoped>
.task-progress-panel {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 16px 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.task-progress-panel:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card.task-progress-panel {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.panel-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(239,68,68,0.22), rgba(248,113,113,0.1));
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fecaca;
}

.panel-icon :deep(svg) {
  width: 18px;
  height: 18px;
}

.light-card .panel-icon {
  background: linear-gradient(135deg, rgba(37,99,235,0.18), rgba(59,130,246,0.08));
  color: var(--bs-primary);
}

.panel-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--bs-text-primary);
  flex: 1;
}

.panel-value {
  font-size: 18px;
  font-weight: 700;
  color: var(--bs-primary);
}

.progress-wrap {
  margin-bottom: 8px;
}

.progress-bar {
  height: 12px;
  background: var(--bs-bg-dark-hover);
  border-radius: 6px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--bs-primary), var(--bs-accent-gold));
  border-radius: 6px;
  transition: width 0.5s ease;
}

.progress-legend {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--bs-text-tertiary);
}
</style>
