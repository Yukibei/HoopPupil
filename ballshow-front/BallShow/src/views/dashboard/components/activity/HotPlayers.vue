<template>
  <div class="panel-card" :class="{ 'light-card': !isDark }">
    <div class="panel-header">
      <div class="panel-icon trophy">
        <Trophy />
      </div>
      <span class="panel-title">热门球员 TOP 10</span>
    </div>
    
    <div v-if="!players.length" class="empty-tip">
      <el-icon class="empty-icon"><Warning /></el-icon>
      <span>暂无数据</span>
    </div>
    
    <div v-else class="rank-list">
      <div
        v-for="(p, idx) in players"
        :key="p.playerId"
        class="rank-item"
        :class="{ 'top-three': idx < 3 }"
      >
        <!-- 排名徽章 -->
        <div class="rank-badge" :class="['rank-' + (idx + 1)]">
          <span v-if="idx < 3" class="medal">🏆</span>
          <span v-else>{{ idx + 1 }}</span>
        </div>
        
        <!-- 球员信息 -->
        <div class="player-info">
          <div class="player-details">
            <span class="player-name">{{ p.playerName || '未知球员' }}</span>
            <span class="player-team">搜索 {{ p.searchCount || 0 }} 次</span>
          </div>
        </div>
        
        <!-- 匹配分数 -->
        <div class="match-score">
          <span class="score-value">{{ p.teamName || '球队待同步' }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Trophy, Warning } from '@element-plus/icons-vue'

defineProps({
  players: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})
</script>

<style scoped>
.panel-card {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
  display: flex;
  flex-direction: column;
  min-height: 260px;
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

.panel-icon.trophy {
  background: linear-gradient(135deg, rgba(245,158,11,0.2), rgba(251,191,36,0.1));
  color: #fbbf24;
}

.light-card .panel-icon.trophy {
  background: linear-gradient(135deg, rgba(37,99,235,0.15), rgba(59,130,246,0.1));
  color: var(--bs-primary);
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--bs-text-primary);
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

.rank-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  min-height: 0;
  max-height: 320px;
  overflow-y: auto;
  padding-right: 6px;
  scrollbar-gutter: stable;
}

.rank-list::-webkit-scrollbar {
  width: 6px;
}

.rank-list::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.45);
  border-radius: 999px;
}

.rank-list::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.06);
  border-radius: 999px;
}

.light-card .rank-list::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.7);
}

.light-card .rank-list::-webkit-scrollbar-track {
  background: rgba(15, 23, 42, 0.08);
}

.rank-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 12px;
  transition: all 0.25s;
  background: rgba(255,255,255,0.018);
  border: 1px solid rgba(255,255,255,0.04);
}

.light-card .rank-item {
  background: var(--bs-bg-dark-hover);
  border-color: var(--bs-border);
}

.rank-item:hover {
  background: rgba(255,255,255,0.05);
  transform: translateX(4px);
}

.light-card .rank-item:hover {
  background: var(--bs-border);
}

.rank-item.top-three {
  background: linear-gradient(90deg, rgba(248,113,113,0.12), transparent);
  border-color: rgba(248,113,113,0.35);
}

.rank-badge {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
  background: rgba(255,255,255,0.06);
  color: #94a3b8;
}

.light-card .rank-badge {
  background: var(--bs-bg-dark-hover);
  color: var(--bs-text-secondary);
}

.rank-badge.rank-1 {
  background: linear-gradient(135deg, #fbbf24, #f59e0b);
  color: #1a1a20;
}

.rank-badge.rank-2 {
  background: linear-gradient(135deg, #94a3b8, #64748b);
  color: #1a1a20;
}

.rank-badge.rank-3 {
  background: linear-gradient(135deg, #cd7f32, #a0522d);
  color: #fff;
}

.rank-badge .medal {
  font-size: 16px;
}

.player-info {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
}

.player-avatar {
  display: none;
}

.player-details {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.player-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--bs-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.player-team {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.match-score {
  margin-left: auto;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.score-value {
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(37, 99, 235, 0.1);
  color: var(--bs-primary);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
</style>
