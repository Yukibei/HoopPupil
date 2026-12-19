<template>
  <div class="system-status" :class="{ 'light-card': !isDark }">
    <div class="status-header">
      <div class="status-icon">
        <el-icon><Monitor /></el-icon>
      </div>
      <div class="status-copy">
        <span class="status-title">系统状态</span>
        <span class="status-subtitle">基于当前数据同步结果</span>
      </div>
      <span class="status-chip" :class="{ 'is-active': isRefreshing }">
        {{ isRefreshing ? '刷新中' : '稳定' }}
      </span>
    </div>

    <div class="status-list">
      <article v-for="item in statusItems" :key="item.key" class="status-item">
        <div class="status-item__left">
          <span class="status-dot" :class="`is-${item.state}`"></span>
          <div class="status-item__copy">
            <span class="status-item__label">{{ item.label }}</span>
            <span class="status-item__note">{{ item.note }}</span>
          </div>
        </div>
        <strong class="status-item__value" :class="`is-${item.state}`">{{ item.text }}</strong>
      </article>
    </div>

  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Monitor } from '@element-plus/icons-vue'

const props = defineProps({
  summary: { type: Object, default: () => ({}) },
  trendData: { type: Array, default: () => [] },
  matches: { type: Array, default: () => [] },
  recentActivities: { type: Array, default: () => [] },
  currentTime: { type: String, default: '' },
  lastRefreshTime: { type: String, default: '' },
  isRefreshing: { type: Boolean, default: false },
  isDark: { type: Boolean, default: true }
})

const statusItems = computed(() => [
  {
    key: 'reid',
    label: 'ReID 检索',
    note: `${props.summary.reidTaskCount || 0} 个任务`,
    state: props.trendData.length ? 'ok' : 'idle',
    text: props.trendData.length ? '正常' : '空闲'
  },
  {
    key: 'schedule',
    label: '赛程同步',
    note: props.matches.length ? `${props.matches.length} 场比赛已载入` : '暂无同步比赛',
    state: props.matches.length ? 'ok' : 'idle',
    text: props.matches.length ? '已同步' : '空闲'
  },
  {
    key: 'activity',
    label: '动态流',
    note: props.recentActivities.length ? `${props.recentActivities.length} 条动态` : '暂无最新动态',
    state: props.recentActivities.length ? 'ok' : 'idle',
    text: props.recentActivities.length ? '活跃' : '空闲'
  },
  {
    key: 'video',
    label: 'AI 视频',
    note: `${props.summary.videoTaskCount || 0} 个任务`,
    state: props.summary.videoTaskCount > 0 ? 'ok' : 'idle',
    text: props.summary.videoTaskCount > 0 ? '运行中' : '待命'
  }
])
</script>

<style scoped>
.system-status {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 18px 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.system-status:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255, 255, 255, 0.12);
}

.light-card.system-status {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.status-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.status-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(34, 197, 94, 0.2), rgba(16, 185, 129, 0.12));
  color: #22c55e;
}

.status-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.status-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.status-subtitle {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.status-chip {
  margin-left: auto;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(34, 197, 94, 0.14);
  color: #22c55e;
  font-size: 10px;
  font-weight: 700;
}

.status-chip.is-active {
  background: rgba(245, 158, 11, 0.14);
  color: #f59e0b;
}

.status-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.status-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.light-card .status-item {
  background: rgba(255, 255, 255, 0.72);
  border-color: rgba(37, 99, 235, 0.08);
}

.status-item__left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot.is-ok {
  background: #22c55e;
  box-shadow: 0 0 10px rgba(34, 197, 94, 0.45);
}

.status-dot.is-idle {
  background: #94a3b8;
  box-shadow: 0 0 10px rgba(148, 163, 184, 0.25);
}

.status-item__copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.status-item__label {
  font-size: 13px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.status-item__note {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.status-item__value {
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.status-item__value.is-ok {
  color: #22c55e;
}

.status-item__value.is-idle {
  color: var(--bs-text-secondary);
}

</style>
