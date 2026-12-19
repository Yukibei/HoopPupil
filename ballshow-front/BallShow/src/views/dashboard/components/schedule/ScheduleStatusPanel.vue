<template>
  <div class="schedule-status-panel" :class="{ 'light-card': !isDark }">
    <div class="panel-head">
      <div>
        <div class="panel-title">赛程落库状态</div>
        <div class="panel-subtitle">{{ status?.scheduleDate || '今日' }} 持久化快照</div>
      </div>
      <div class="panel-head-right">
        <el-tag :type="status?.allFinished ? 'success' : 'warning'" effect="dark" round>
          {{ status?.allFinished ? '已全部完赛' : '仍有进行中 / 未开始' }}
        </el-tag>
        <div class="panel-actions">
          <el-button
            class="action-btn action-btn--refresh"
            size="small"
            type="primary"
            :loading="actionLoading.refresh"
            @click="emit('refresh')"
          >
            刷新
          </el-button>
          <el-button
            class="action-btn action-btn--preheat"
            size="small"
            type="success"
            :loading="actionLoading.preheat"
            @click="emit('preheat')"
          >
            预热
          </el-button>
        </div>
      </div>
    </div>

    <div class="panel-grid">
      <div class="metric-card">
        <span class="metric-label">总场次</span>
        <strong class="metric-value">{{ status?.totalMatches ?? 0 }}</strong>
      </div>
      <div class="metric-card">
        <span class="metric-label">未开始</span>
        <strong class="metric-value">{{ status?.scheduledCount ?? 0 }}</strong>
      </div>
      <div class="metric-card">
        <span class="metric-label">进行中</span>
        <strong class="metric-value metric-value--live">{{ status?.liveCount ?? 0 }}</strong>
      </div>
      <div class="metric-card">
        <span class="metric-label">已结束</span>
        <strong class="metric-value">{{ status?.finishedCount ?? 0 }}</strong>
      </div>
    </div>

    <div class="panel-foot">
      <span class="foot-label">最近比赛时间</span>
      <span class="foot-value">{{ status?.latestMatchTime || '暂无' }}</span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  status: {
    type: Object,
    default: () => ({})
  },
  isDark: {
    type: Boolean,
    default: true
  },
  actionLoading: {
    type: Object,
    default: () => ({
      refresh: false,
      preheat: false
    })
  }
})
const emit = defineEmits(['refresh', 'preheat'])
</script>

<style scoped>
.schedule-status-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
  margin-left: -12px;
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 18px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.schedule-status-panel:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card {
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.08), rgba(255, 255, 255, 0.96));
  border-color: rgba(37, 99, 235, 0.12);
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.panel-head-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.panel-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.action-btn {
  min-width: 74px;
  height: 30px;
  border-radius: 999px;
  font-weight: 600;
  letter-spacing: 0.2px;
  border: 1px solid transparent;
  transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
}

.action-btn:hover:not(.is-disabled):not(.is-loading) {
  transform: translateY(-1px);
}

.action-btn:active:not(.is-disabled):not(.is-loading) {
  transform: translateY(0);
}

.action-btn.is-loading,
.action-btn.is-disabled {
  opacity: 0.72;
}

.action-btn--refresh {
  box-shadow: 0 6px 14px rgba(37, 99, 235, 0.22);
}

.action-btn--refresh:hover:not(.is-disabled):not(.is-loading) {
  box-shadow: 0 8px 18px rgba(37, 99, 235, 0.3);
}

.action-btn--preheat {
  box-shadow: 0 6px 14px rgba(16, 185, 129, 0.2);
}

.action-btn--preheat:hover:not(.is-disabled):not(.is-loading) {
  box-shadow: 0 8px 18px rgba(16, 185, 129, 0.28);
}

.light-card .action-btn {
  border-color: rgba(15, 23, 42, 0.12);
}

.light-card .action-btn--refresh {
  box-shadow: 0 6px 14px rgba(37, 99, 235, 0.18);
}

.light-card .action-btn--preheat {
  box-shadow: 0 6px 14px rgba(16, 185, 129, 0.16);
}

.panel-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.panel-subtitle {
  margin-top: 4px;
  font-size: 12px;
  color: var(--bs-text-secondary);
}

.panel-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.metric-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border-radius: 14px;
  background: rgba(255,255,255,0.018);
  border: 1px solid rgba(255,255,255,0.06);
}

.light-card .metric-card {
  background: rgba(255, 255, 255, 0.72);
}

.metric-label {
  font-size: 12px;
  color: var(--bs-text-secondary);
}

.metric-value {
  font-size: 22px;
  font-weight: 800;
  color: var(--bs-text-primary);
  line-height: 1.1;
}

.metric-value--live {
  color: #ef4444;
}

.panel-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 2px;
}

.foot-label {
  font-size: 12px;
  color: var(--bs-text-secondary);
}

.foot-value {
  font-size: 13px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

@media (max-width: 900px) {
  .panel-head {
    flex-direction: column;
  }

  .panel-head-right {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
