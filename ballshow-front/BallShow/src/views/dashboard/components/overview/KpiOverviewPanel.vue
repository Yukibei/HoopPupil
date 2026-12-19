<template>
  <div class="kpi-overview" :class="{ 'light-card': !isDark }">
    <div class="panel-header">
      <div class="panel-icon">
        <el-icon><DataBoard /></el-icon>
      </div>
      <span class="panel-title">核心指标概览</span>
    </div>
    <div class="kpi-list">
      <div v-for="item in items" :key="item.key" class="kpi-row">
        <span class="kpi-label">{{ item.label }}</span>
        <span class="kpi-value">{{ formatValue(item) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { DataBoard } from '@element-plus/icons-vue'

const props = defineProps({
  summary: { type: Object, default: () => ({}) },
  isDark: { type: Boolean, default: true }
})

const items = computed(() => [
  { key: 'team', label: '球队总数', value: props.summary.teamCount ?? 0 },
  { key: 'player', label: '球员总数', value: props.summary.playerCount ?? 0 },
  { key: 'match', label: '比赛场次', value: props.summary.matchCount ?? 0 },
  { key: 'gallery', label: '图库总量', value: props.summary.galleryCount ?? 0 },
  { key: 'trade', label: '总交易数', value: props.summary.tradeCount ?? 0 },
  { key: 'completedTrade', label: '成交笔数', value: props.summary.completedTradeCount ?? 0 },
  { key: 'tradeAmount', label: '成交总额', value: props.summary.totalTradeAmount ?? 0, type: 'currency' },
  { key: 'reid', label: 'ReID 任务总数', value: props.summary.reidTaskCount ?? 0 },
  { key: 'video', label: '视频任务总数', value: props.summary.videoTaskCount ?? 0 },
  { key: 'feedback', label: '人工纠偏总数', value: props.summary.feedbackCount ?? 0 }
])

function formatNum(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'
  if (n >= 10000) return (n / 10000).toFixed(1) + 'w'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k'
  return String(n)
}

function formatCurrency(value) {
  const amount = Number(value || 0)
  return `¥${amount.toFixed(2)}`
}

function formatValue(item) {
  if (item.type === 'currency') {
    return formatCurrency(item.value)
  }
  return formatNum(item.value)
}
</script>

<style scoped>
.kpi-overview {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 16px 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.kpi-overview:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card.kpi-overview {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.panel-header {
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--bs-border);
  display: flex;
  align-items: center;
  gap: 10px;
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
}

.kpi-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.kpi-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  border-bottom: 1px solid var(--bs-border);
}

.kpi-row:last-child {
  border-bottom: none;
}

.kpi-label {
  font-size: 13px;
  color: var(--bs-text-secondary);
}

.kpi-value {
  font-size: 15px;
  font-weight: 700;
  color: var(--bs-primary);
  font-variant-numeric: tabular-nums;
}
</style>
