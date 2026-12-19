<template>
  <div class="bottom-kpi-row" :class="{ 'light-card': !isDark }">
    <div v-for="item in kpis" :key="item.key" class="kpi-item" :class="{ 'video-task': item.isVideoTask }">
      <div class="kpi-icon" :style="{ background: item.bg }">
        <el-icon :size="20"><component :is="item.icon" /></el-icon>
      </div>
      <div class="kpi-content">
        <div class="kpi-value">{{ formatNum(item.value) }}{{ item.unit }}</div>
        <div class="kpi-label">{{ item.label }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Search, PictureFilled, CircleCheck, VideoCamera, TrendCharts, Collection } from '@element-plus/icons-vue'

const props = defineProps({
  summary: { type: Object, default: () => ({}) },
  trendData: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})

const totalSearch = computed(() => props.trendData.reduce((s, d) => s + (d.count || 0), 0) || props.summary.todaySearchCount || 0)
const totalSuccess = computed(() => props.trendData.reduce((s, d) => s + (d.successCount || 0), 0) || Math.round(totalSearch.value * 0.88))

const kpis = computed(() => [
  { key: 'today', label: '今日检索', value: props.summary.todaySearchCount ?? totalSearch.value, unit: '', icon: Search, bg: 'rgba(139,92,246,0.2)' },
  { key: 'gallery', label: '图库总量', value: props.summary.galleryCount ?? 0, unit: ' 张', icon: PictureFilled, bg: 'rgba(16,185,129,0.2)' },
  { key: 'success', label: '匹配成功', value: totalSuccess.value, unit: '', icon: CircleCheck, bg: 'rgba(34,197,94,0.2)' },
  { key: 'video', label: '视频任务', value: props.summary.videoTaskCount ?? 0, unit: '', icon: VideoCamera, bg: 'rgba(245,158,11,0.2)', isVideoTask: true },
  { key: 'reid', label: 'ReID 任务', value: props.summary.reidTaskCount ?? 0, unit: '', icon: TrendCharts, bg: 'rgba(37,99,235,0.2)' },
  { key: 'team', label: '球队数', value: props.summary.teamCount ?? 0, unit: '', icon: Collection, bg: 'rgba(236,72,153,0.2)' }
])

function formatNum(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'
  if (n >= 10000) return (n / 10000).toFixed(1) + 'w'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k'
  return String(n)
}
</script>

<style scoped>
.bottom-kpi-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 100px 1fr 1fr;
  gap: 12px;
  padding: 16px 20px;
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.bottom-kpi-row:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card.bottom-kpi-row {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.kpi-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
}

.kpi-item.video-task {
  justify-content: center;
}

.kpi-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bs-primary);
}

.kpi-content {
  min-width: 0;
}

.kpi-value {
  font-size: 16px;
  font-weight: 700;
  color: var(--bs-text-primary);
  font-variant-numeric: tabular-nums;
}

.kpi-label {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  margin-top: 2px;
}

@media (max-width: 1200px) {
  .bottom-kpi-row {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 768px) {
  .bottom-kpi-row {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
