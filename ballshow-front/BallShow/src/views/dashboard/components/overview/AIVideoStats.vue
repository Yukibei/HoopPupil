<template>
  <div class="ai-video-stats" :class="{ 'light-card': !isDark }">
    <div class="stats-header">
      <div class="stats-icon">
        <VideoCamera />
      </div>
      <span class="stats-title">AI 视频生成</span>
    </div>
    
    <div class="stats-grid">
      <div class="stat-item">
        <div class="stat-value primary">{{ generatedCount }}</div>
        <div class="stat-label">今日生成</div>
      </div>
      <div class="stat-item">
        <div class="stat-value success">{{ successRate }}%</div>
        <div class="stat-label">成功率</div>
      </div>
      <div class="stat-item">
        <div class="stat-value warning">{{ pendingCount }}</div>
        <div class="stat-label">排队中</div>
      </div>
    </div>
    
    <div class="progress-section">
      <div class="progress-header">
        <span>今日任务进度</span>
        <span class="progress-value">{{ completed }}/{{ total }}</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { VideoCamera } from '@element-plus/icons-vue'

const props = defineProps({
  isDark: { type: Boolean, default: true }
})

const generatedCount = ref(0)
const pendingCount = ref(0)
const completed = ref(0)
const total = ref(20)

const successRate = computed(() => {
  if (completed.value === 0) return 0
  return Math.round((completed.value / total.value) * 100)
})

const progressPercent = computed(() => {
  if (total.value === 0) return 0
  return Math.round((completed.value / total.value) * 100)
})

let timer = null

onMounted(() => {
  // 模拟数据更新
  generatedCount.value = 15
  pendingCount.value = 3
  completed.value = 12
  total.value = 20
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.ai-video-stats {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.ai-video-stats:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card.ai-video-stats:hover {
  box-shadow: 0 4px 16px rgba(0,0,0,0.06), 0 0 10px -6px var(--bs-primary);
}

.light-card {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
}

.stats-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.stats-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(139,92,246,0.2), rgba(167,139,250,0.1));
  display: flex;
  align-items: center;
  justify-content: center;
  color: #a78bfa;
}

.light-card .stats-icon {
  background: linear-gradient(135deg, rgba(14,165,233,0.15), rgba(59,130,246,0.1));
  color: var(--bs-primary);
}

.stats-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.stat-item {
  text-align: center;
  padding: 12px 8px;
  background: rgba(255,255,255,0.02);
  border-radius: 12px;
}

.light-card .stat-item {
  background: var(--bs-bg-dark-hover);
}

.stat-value {
  font-size: 24px;
  font-weight: 800;
  line-height: 1.2;
}

.stat-value.primary {
  color: #a78bfa;
}

.light-card .stat-value.primary {
  color: var(--bs-primary);
}

.stat-value.success {
  color: #10b981;
}

.stat-value.warning {
  color: #f59e0b;
}

.stat-label {
  font-size: 11px;
  color: var(--bs-text-tertiary);
  margin-top: 4px;
}

.progress-section {
  padding-top: 12px;
  border-top: 1px solid rgba(255,255,255,0.06);
}

.light-card .progress-section {
  border-top-color: var(--bs-border);
}

.progress-header {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--bs-text-secondary);
  margin-bottom: 8px;
}

.progress-value {
  font-weight: 600;
  color: var(--bs-primary);
}

.progress-bar {
  height: 8px;
  background: rgba(255,255,255,0.08);
  border-radius: 4px;
  overflow: hidden;
}

.light-card .progress-bar {
  background: var(--bs-bg-dark-hover);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #a78bfa, #6366f1);
  border-radius: 4px;
  transition: width 0.5s ease;
}

.light-card .progress-fill {
  background: linear-gradient(90deg, var(--bs-primary), var(--bs-accent-gold));
}
</style>
