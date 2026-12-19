<template>
  <div class="stat-cards bento-grid" :class="{ 'light-mode': !isDark }">
    <div v-for="item in cards" :key="item.key" class="stat-card bento-card" :style="{ '--accent': item.accentColor }">
      <!-- 背景光晕 -->
      <div class="card-glow"></div>
      <!-- 顶部装饰线 -->
      <div class="card-accent-line"></div>
      
      <div class="card-main">
        <div class="card-icon-wrap" :style="{ background: item.iconBg }">
          <el-icon :size="24" :color="item.iconColor">
            <component :is="item.icon" />
          </el-icon>
        </div>
        
        <div class="card-content">
          <div class="card-value">
            <span class="value-num">{{ formatNum(item.value) }}</span>
            <span v-if="item.trend" class="value-trend" :class="item.trend > 0 ? 'up' : 'down'">
              <el-icon><CaretTop v-if="item.trend > 0"/><CaretBottom v-else/></el-icon>
              {{ Math.abs(item.trend) }}%
            </span>
          </div>
          <div class="card-label">{{ item.label }}</div>
        </div>
        
        <!-- 动态图标 -->
        <div class="card-decoration">
          <component :is="item.decIcon" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { UserFilled, Collection, Football, PictureFilled, Search, ChatLineRound, CaretTop, CaretBottom } from '@element-plus/icons-vue'

const props = defineProps({
  summary: { type: Object, default: () => ({}) },
  isDark: { type: Boolean, default: true }
})

const cards = computed(() => [
  {
    key: 'player', label: '球员总数', value: props.summary.playerCount || 0, trend: 12,
    icon: UserFilled, iconBg: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.1))', iconColor: '#818cf8',
    accentColor: '#6366f1',
    decIcon: UserFilled
  },
  {
    key: 'team', label: '球队总数', value: props.summary.teamCount || 0, trend: 5,
    icon: Collection, iconBg: 'linear-gradient(135deg, rgba(14,165,233,0.2), rgba(56,189,248,0.1))', iconColor: '#38bdf8',
    accentColor: '#0ea5e9',
    decIcon: Collection
  },
  {
    key: 'match', label: '比赛场次', value: props.summary.matchCount || 0, trend: 8,
    icon: Football, iconBg: 'linear-gradient(135deg, rgba(245,158,11,0.2), rgba(251,191,36,0.1))', iconColor: '#fbbf24',
    accentColor: '#f59e0b',
    decIcon: Football
  },
  {
    key: 'gallery', label: '图库总量', value: props.summary.galleryCount || 0, trend: 23,
    icon: PictureFilled, iconBg: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(52,211,153,0.1))', iconColor: '#34d399',
    accentColor: '#10b981',
    decIcon: PictureFilled
  },
  {
    key: 'search', label: '今日检索', value: props.summary.todaySearchCount || 0, trend: -3,
    icon: Search, iconBg: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(167,139,250,0.1))', iconColor: '#a78bfa',
    accentColor: '#8b5cf6',
    decIcon: Search
  },
  {
    key: 'post', label: '社区帖子', value: props.summary.postCount || 0, trend: 15,
    icon: ChatLineRound, iconBg: 'linear-gradient(135deg, rgba(236,72,153,0.2), rgba(244,114,182,0.1))', iconColor: '#f472b6',
    accentColor: '#ec4899',
    decIcon: ChatLineRound
  }
])

function formatNum(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'
  if (n >= 10000) return (n / 10000).toFixed(1) + 'w'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k'
  return String(n)
}
</script>

<style scoped>
.stat-cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.light-mode .stat-card {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
}

/* Magic Bento 风格：圆角 + 悬停边框发光 */
.stat-card {
  position: relative;
  background: rgba(20, 20, 30, 0.9);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 20px;
  padding: 20px;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.stat-card::after {
  content: '';
  position: absolute;
  inset: 0;
  padding: 2px;
  border-radius: inherit;
  background: radial-gradient(
    280px circle at 50% 20%,
    var(--accent) 0%,
    transparent 60%
  );
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  border-color: rgba(255,255,255,0.12);
  box-shadow: 0 6px 20px rgba(0,0,0,0.15), 0 0 12px -6px var(--accent);
}

.stat-card:hover::after {
  opacity: 0.5;
}

.light-mode .stat-card {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.light-mode .stat-card:hover {
  box-shadow: var(--bs-shadow-md), 0 0 10px -4px var(--accent);
}

.stat-card:hover .card-glow {
  opacity: 1;
}

.stat-card:hover .card-decoration {
  opacity: 0.15;
  transform: scale(1.2) rotate(15deg);
}

.card-glow {
  position: absolute;
  top: -50%;
  right: -30%;
  width: 200px;
  height: 200px;
  background: radial-gradient(circle, var(--accent) 0%, transparent 70%);
  opacity: 0;
  transition: opacity 0.4s;
  pointer-events: none;
}

.card-accent-line {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--accent), transparent);
  border-radius: 16px 16px 0 0;
}

.card-main {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  position: relative;
  z-index: 1;
}

.card-icon-wrap {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 1px solid rgba(255,255,255,0.08);
}

.light-mode .card-icon-wrap {
  border-color: var(--bs-border);
}

.card-content {
  flex: 1;
  min-width: 0;
}

.card-value {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.value-num {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.5px;
  line-height: 1.2;
  color: var(--bs-text-primary);
}

.value-trend {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
}

.value-trend.up {
  color: #22c55e;
  background: rgba(34,197,94,0.15);
}

.value-trend.down {
  color: #ef4444;
  background: rgba(239,68,68,0.15);
}

.card-label {
  font-size: 13px;
  color: var(--bs-text-secondary);
  margin-top: 4px;
  font-weight: 500;
}

.card-decoration {
  position: absolute;
  bottom: -10px;
  right: -10px;
  font-size: 80px;
  color: var(--accent);
  opacity: 0.05;
  transition: all 0.4s;
  pointer-events: none;
}

@media (max-width: 768px) {
  .stat-cards {
    grid-template-columns: 1fr;
  }
}
</style>
