<template>
  <div class="match-schedule" :class="{ 'light-card': !isDark }">
    <div class="schedule-header">
      <div class="schedule-icon">
        <Calendar />
      </div>
      <span class="schedule-title">NBA 今日赛程</span>
      <span class="match-count" v-if="matches.length">{{ matches.length }} 场</span>
    </div>

    <!-- 有比赛时：轮播容器 -->
    <div class="scroll-viewport" v-if="matches.length" :style="viewportStyle">
      <div
        class="scroll-track"
        :class="{ 'is-scrolling': needScroll }"
        :style="trackStyle"
      >
        <div
          v-for="(match, idx) in displayList"
          :key="`${match.id}-${idx}`"
          class="match-item"
          :class="match.status"
        >
          <div class="match-teams">
            <!-- 主队 -->
            <div class="team home">
              <div class="team-avatar">
                <img
                  v-if="match.homeTeam"
                  :src="logoUrl(match.homeTeam)"
                  class="team-logo"
                  loading="lazy"
                  @error="onLogoError"
                  alt=""
                />
              </div>
              <span class="team-name">{{ match.homeTeam }}</span>
            </div>
            <!-- 中间比分/状态 -->
            <div class="match-center">
              <template v-if="match.status === 'live'">
                <span class="score-highlight live-score">
                  {{ match.homeScore ?? 0 }} - {{ match.awayScore ?? 0 }}
                </span>
                <span class="match-live-badge">LIVE</span>
              </template>
              <template v-else-if="match.status === 'finished'">
                <span class="score-highlight">{{ match.homeScore }} - {{ match.awayScore }}</span>
                <span class="match-final">已结束</span>
              </template>
              <template v-else>
                <span class="match-vs">VS</span>
                <span class="match-time">{{ match.time }}</span>
              </template>
            </div>
            <!-- 客队 -->
            <div class="team away">
              <div class="team-avatar">
                <img
                  v-if="match.awayTeam"
                  :src="logoUrl(match.awayTeam)"
                  class="team-logo"
                  loading="lazy"
                  @error="onLogoError"
                  alt=""
                />
              </div>
              <span class="team-name">{{ match.awayTeam }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 无比赛时 -->
    <div class="empty-state" v-else>
      <div class="empty-icon">&#127936;</div>
      <p class="empty-text">今日暂无 NBA 赛事</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Calendar } from '@element-plus/icons-vue'

const ITEM_HEIGHT = 80
const ITEM_GAP = 12
const VISIBLE_COUNT = 3

const props = defineProps({
  matches: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})

const needScroll = computed(() => props.matches.length > VISIBLE_COUNT)

const displayList = computed(() =>
  needScroll.value ? [...props.matches, ...props.matches] : props.matches
)

const viewportStyle = computed(() => {
  const count = Math.min(props.matches.length, VISIBLE_COUNT)
  const h = count * ITEM_HEIGHT + (count - 1) * ITEM_GAP
  return { height: `${h}px` }
})

const trackStyle = computed(() => {
  if (!needScroll.value) return {}
  return { animationDuration: `${props.matches.length * 3}s` }
})

function logoUrl(teamName) {
  return `/images/nba-logos/${teamName}.png`
}

function onLogoError(e) {
  e.target.style.display = 'none'
}
</script>

<style scoped>
.match-schedule {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 20px;
  margin-left: -12px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.match-schedule:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card { background: var(--bs-bg-dark); border: 1px solid var(--bs-border); }
.light-card.match-schedule:hover {
  box-shadow: 0 4px 16px rgba(0,0,0,0.06), 0 0 10px -6px var(--bs-primary);
}

.schedule-header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }

.schedule-icon {
  width: 32px; height: 32px; border-radius: 10px;
  background: linear-gradient(135deg, rgba(245,158,11,0.2), rgba(251,191,36,0.1));
  display: flex; align-items: center; justify-content: center; color: #fbbf24;
}
.schedule-icon :deep(svg) {
  width: 18px;
  height: 18px;
}
.light-card .schedule-icon {
  background: linear-gradient(135deg, rgba(37,99,235,0.15), rgba(59,130,246,0.1));
  color: var(--bs-primary);
}

.schedule-title { font-size: 16px; font-weight: 600; color: var(--bs-text-primary); }

.match-count {
  margin-left: auto; font-size: 12px; color: var(--bs-text-tertiary);
  padding: 2px 8px; background: rgba(255,255,255,0.05); border-radius: 10px;
}
.light-card .match-count { background: rgba(0,0,0,0.04); }

/* --- 轮播容器 --- */
.scroll-viewport {
  overflow: hidden;
  mask-image: linear-gradient(to bottom, transparent, black 4%, black 96%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 4%, black 96%, transparent);
}

.scroll-track { display: flex; flex-direction: column; gap: 10px; }

.scroll-track.is-scrolling { animation: nba-scroll linear infinite; }

@keyframes nba-scroll {
  0%   { transform: translateY(0); }
  100% { transform: translateY(-50%); }
}

/* --- 单场比赛 --- */
.match-item {
  height: 80px; box-sizing: border-box;
  padding: 0 32px 0 12px; border-radius: 16px;
  background: transparent;
  border: none;
  display: flex; align-items: center;
  transition: all 0.25s;
}
.light-card .match-item { background: transparent; }
.match-item:hover {
  transform: translateX(4px);
  background: rgba(255,255,255,0.04);
}
.match-item.live {
  background: rgba(239,68,68,0.12);
}
.match-item.finished { opacity: 0.85; }

.match-teams {
  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 16px;
}

.team { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.team.home { justify-content: flex-end; }
.team.away { justify-content: flex-start; }

.team-avatar {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.team-logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 10px;
  border: none;
  background: transparent;
}

.team-name { font-size: 14px; font-weight: 600; color: var(--bs-text-primary); text-align: center; }

.match-center {
  flex-shrink: 0; min-width: 130px;
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  margin: 0 12px;
}

.match-vs { font-size: 13px; color: var(--bs-text-tertiary); font-weight: 600; }

.score-highlight {
  font-size: 22px; font-weight: 800; color: var(--bs-text-primary);
  font-family: 'JetBrains Mono', 'Courier New', monospace; letter-spacing: 1px;
}
.score-highlight.live-score { color: #ef4444; animation: score-pulse 2s ease-in-out infinite; }

@keyframes score-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }

.match-live-badge {
  font-size: 10px; font-weight: 700; color: #ef4444;
  padding: 1px 6px; background: rgba(239,68,68,0.15); border-radius: 4px; letter-spacing: 1px;
}
.match-final { font-size: 10px; color: var(--bs-text-tertiary); }
.match-time { font-size: 12px; color: var(--bs-text-secondary); }

/* 空状态 */
.empty-state {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; padding: 32px 0; gap: 8px;
}
.empty-icon { font-size: 36px; opacity: 0.6; }
.empty-text { font-size: 13px; color: var(--bs-text-tertiary); margin: 0; }
</style>
