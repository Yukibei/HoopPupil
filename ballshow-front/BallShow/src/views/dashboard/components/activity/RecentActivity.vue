<template>
  <div class="panel-card" :class="{ 'light-card': !isDark }">
    <div class="panel-header">
      <div class="panel-icon activity">
        <Bell />
      </div>
      <span class="panel-title">最近动态</span>
      <div class="live-badge">
        <span class="live-dot"></span>
        LIVE
      </div>
    </div>
    
    <div v-if="!activities.length" class="empty-tip">
      <el-icon class="empty-icon"><Warning /></el-icon>
      <span>暂无动态</span>
    </div>
    
    <div v-else class="activity-list" ref="listRef">
      <div v-for="(act, idx) in activities" :key="idx" class="activity-item" :style="{ '--delay': idx * 0.05 + 's' }">
        <div class="act-timeline">
          <span :class="['act-dot', act.type]"></span>
          <span class="act-line"></span>
        </div>
        <div class="act-content-wrap">
          <div class="act-icon" :class="act.type">
            <el-icon><component :is="getIcon(act.type)" /></el-icon>
          </div>
          <div class="act-content">
            <span class="act-text">{{ act.content }}</span>
            <span class="act-time">{{ formatTime(act.time) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Bell, Warning, Search, ChatDotRound, Star, User } from '@element-plus/icons-vue'

defineProps({
  activities: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})

function getIcon(type) {
  const icons = { reid: Search, post: ChatDotRound, comment: ChatDotRound, user: User }
  return icons[type] || Star
}

function formatTime(t) {
  if (!t) return ''
  const parts = t.split(' ')
  return parts[1] ? parts[1].slice(0, 5) : t.slice(11, 16)
}
</script>

<style scoped>
.panel-card {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.panel-card:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card.panel-card:hover {
  box-shadow: 0 4px 16px rgba(0,0,0,0.06), 0 0 10px -6px var(--bs-primary);
}

.light-card {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.panel-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.panel-icon :deep(svg) {
  width: 18px;
  height: 18px;
}

.panel-icon.activity {
  background: linear-gradient(135deg, rgba(139,92,246,0.2), rgba(167,139,250,0.1));
  color: #a78bfa;
}

.light-card .panel-icon.activity {
  background: linear-gradient(135deg, rgba(37,99,235,0.15), rgba(59,130,246,0.1));
  color: var(--bs-primary);
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.live-badge {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  background: rgba(239,68,68,0.15);
  border-radius: 12px;
  font-size: 10px;
  font-weight: 700;
  color: #ef4444;
  letter-spacing: 0.5px;
}

.live-dot {
  width: 6px;
  height: 6px;
  background: #ef4444;
  border-radius: 50%;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.empty-tip {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--bs-text-tertiary);
  font-size: 13px;
  padding: 30px 0;
}

.empty-icon {
  font-size: 32px;
  opacity: 0.5;
}

.activity-list {
  max-height: 340px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.activity-list::-webkit-scrollbar {
  width: 4px;
}

.activity-list::-webkit-scrollbar-thumb {
  background: rgba(255,255,255,0.1);
  border-radius: 2px;
}

.light-card .activity-list::-webkit-scrollbar-thumb {
  background: var(--bs-border);
}

.activity-item {
  display: flex;
  gap: 12px;
  padding: 8px 0;
  animation: slideIn 0.4s ease backwards;
  animation-delay: var(--delay);
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateX(-10px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.act-timeline {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 16px;
  flex-shrink: 0;
}

.act-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
  background: var(--bs-text-tertiary);
  z-index: 1;
}

.act-dot.reid { background: #ff4d4d; box-shadow: 0 0 8px rgba(255,77,77,0.5); }
.light-card .act-dot.reid { background: var(--bs-primary); box-shadow: 0 0 8px var(--bs-primary-light); }
.act-dot.post { background: #10b981; box-shadow: 0 0 8px rgba(16,185,129,0.5); }
.act-dot.comment { background: #f59e0b; box-shadow: 0 0 8px rgba(245,158,11,0.5); }

.act-line {
  flex: 1;
  width: 2px;
  background: linear-gradient(180deg, rgba(255,255,255,0.1), transparent);
  margin-top: 4px;
}

.light-card .act-line {
  background: linear-gradient(180deg, var(--bs-border), transparent);
}

.activity-item:last-child .act-line {
  display: none;
}

.act-content-wrap {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1;
  min-width: 0;
  padding-bottom: 12px;
}

.act-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: rgba(255,255,255,0.05);
  color: var(--bs-text-secondary);
}

.light-card .act-icon {
  background: var(--bs-bg-dark-hover);
}

.act-icon.reid { background: rgba(255,77,77,0.15); color: #ff6b6b; }
.light-card .act-icon.reid { background: rgba(37,99,235,0.1); color: var(--bs-primary); }
.act-icon.post { background: rgba(16,185,129,0.15); color: #34d399; }
.act-icon.comment { background: rgba(245,158,11,0.15); color: #fbbf24; }
.act-icon.user { background: rgba(236,72,153,0.15); color: #f472b6; }

.act-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.act-text {
  font-size: 13px;
  color: var(--bs-text-primary);
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.act-time {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}
</style>
