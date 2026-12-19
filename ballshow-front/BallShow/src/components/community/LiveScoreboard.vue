<template>
  <div class="sidebar-card live-scoreboard">
    <div class="scoreboard-header">
      <div class="scoreboard-icon">
        <Trophy />
      </div>
      <span class="scoreboard-title">实时计分板</span>
      <span v-if="hasLive" class="live-badge">
        <span class="live-badge-dot" />
        LIVE
      </span>
      <span v-if="matches.length" class="match-count">{{ matches.length }} 场</span>
    </div>

    <!-- 有比赛时：轮播容器（支持鼠标滚轮控制） -->
    <div
      class="scroll-viewport"
      v-if="matches.length"
      :style="viewportStyle"
      @wheel.prevent="onWheel"
      @mouseenter="onHover(true)"
      @mouseleave="onHover(false)"
    >
      <div
        ref="trackRef"
        class="scroll-track"
        :style="scrollTrackStyle"
      >
        <div
          v-for="(match, idx) in displayList"
          :key="`${match.id}-${idx}`"
          class="match-item"
          :class="match.status"
          @click="goGameDetail(match.id)"
        >
          <div class="match-teams">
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
              <span class="match-discuss-link" @click.stop="goGameDiscussion(match.id)">讨论</span>
            </div>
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

    <el-skeleton v-else-if="loading" :rows="3" animated />
    <div v-else class="empty-state">
      <div class="empty-icon">&#127936;</div>
      <p class="empty-text">今日暂无 NBA 赛事</p>
    </div>
  </div>
</template>

<script setup name="LiveScoreboard">
import { Trophy } from '@element-plus/icons-vue'
import { getNbaSchedule } from '@/api/dashboard'
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

function goGameDetail(gameId) {
  if (gameId) router.push({ name: 'CommunityGameDetail', params: { gameId: String(gameId) } })
}

function goGameDiscussion(gameId) {
  if (gameId) router.push({ name: 'CommunityGameDetail', params: { gameId: String(gameId) }, query: { tab: 'discussion' } })
}

const ITEM_HEIGHT = 72
const ITEM_GAP = 10
const VISIBLE_COUNT = 3
const STEP = ITEM_HEIGHT + ITEM_GAP // 每项步进距离

const loading = ref(false)
const rawGames = ref([])
const trackRef = ref(null)

/* ---- 滚轮 & 悬停控制状态 ---- */
const scrollOffset = ref(0)       // 当前偏移 px
const isHovering = ref(false)     // 鼠标是否悬停
let autoTimer = null              // 自动滚动定时器
let resumeTimer = null            // 恢复自动滚动延迟

const matches = computed(() =>
  rawGames.value.map((m) => ({
    id: m.gameId || m.id || Math.random(),
    homeTeam: m.homeTeamName || m.homeTeam || '主队',
    awayTeam: m.awayTeamName || m.awayTeam || '客队',
    homeScore: m.homeScore,
    awayScore: m.awayScore,
    time: m.gameTime || m.startTime || '',
    status: String(m.status || 'scheduled').toLowerCase()
  }))
)

const hasLive = computed(() => matches.value.some((m) => m.status === 'live'))
const needScroll = computed(() => matches.value.length > VISIBLE_COUNT)

const displayList = computed(() =>
  needScroll.value ? [...matches.value, ...matches.value] : matches.value
)

const viewportStyle = computed(() => {
  const count = Math.min(matches.value.length, VISIBLE_COUNT)
  const h = count * ITEM_HEIGHT + (count - 1) * ITEM_GAP
  return { height: `${h}px` }
})

// JS 控制的 transform 样式（替代纯 CSS 动画）
const scrollTrackStyle = computed(() => ({
  transform: `translateY(-${scrollOffset.value}px)`,
  transition: isHovering.value ? 'transform 0.3s ease' : 'transform 0.6s ease'
}))

// 单组总高度（用于循环重置）
const singleGroupHeight = computed(() => matches.value.length * STEP)

/** 偏移量归一化：超出一组时回绕 */
function normalizeOffset() {
  if (!needScroll.value) return
  const total = singleGroupHeight.value
  if (total <= 0) return
  if (scrollOffset.value >= total) scrollOffset.value -= total
  if (scrollOffset.value < 0) scrollOffset.value += total
}

/** 鼠标滚轮：每次滚动一项 */
function onWheel(e) {
  if (!needScroll.value) return
  stopAutoScroll()
  scrollOffset.value += e.deltaY > 0 ? STEP : -STEP
  normalizeOffset()
}

/** 鼠标悬停/离开 */
function onHover(enter) {
  isHovering.value = enter
  if (enter) {
    stopAutoScroll()
    clearTimeout(resumeTimer)
  } else {
    // 离开后 1.5 秒恢复自动滚动
    resumeTimer = setTimeout(startAutoScroll, 1500)
  }
}

/** 启动自动滚动（每 3 秒一项） */
function startAutoScroll() {
  stopAutoScroll()
  if (!needScroll.value) return
  autoTimer = setInterval(() => {
    if (isHovering.value) return
    scrollOffset.value += STEP
    normalizeOffset()
  }, 3000)
}

function stopAutoScroll() {
  if (autoTimer) { clearInterval(autoTimer); autoTimer = null }
}

function logoUrl(teamName) {
  return `/images/nba-logos/${teamName}.png`
}

function onLogoError(e) {
  e.target.style.display = 'none'
}

function loadSchedule() {
  loading.value = true
  getNbaSchedule()
    .then((res) => {
      const raw = res.data || res.rows || res
      rawGames.value = Array.isArray(raw) ? raw : raw?.games || []
      scrollOffset.value = 0
      startAutoScroll()
    })
    .catch(() => { rawGames.value = [] })
    .finally(() => { loading.value = false })
}

let pollTimer = null

onMounted(() => {
  loadSchedule()
  pollTimer = setInterval(() => {
    if (document.visibilityState === 'visible') loadSchedule()
  }, 30000)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
  stopAutoScroll()
  clearTimeout(resumeTimer)
})
</script>

<style scoped>
.live-scoreboard {
  overflow: hidden;
}

.scoreboard-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}

.scoreboard-icon {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(251, 191, 36, 0.1));
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fbbf24;
}

.scoreboard-icon :deep(svg) {
  width: 16px;
  height: 16px;
}

.scoreboard-title {
  font-size: var(--bs-font-md);
  font-weight: 600;
  color: var(--bs-text-primary);
}

.live-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 10px;
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
  font-size: 11px;
  font-weight: 600;
}

.live-badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ef4444;
  animation: pulse-dot 1.5s infinite;
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.match-count {
  margin-left: auto;
  font-size: 12px;
  color: var(--bs-text-tertiary);
  padding: 2px 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
}

/* --- 轮播容器（JS 控制 + 鼠标滚轮交互）--- */
.scroll-viewport {
  overflow: hidden;
  mask-image: linear-gradient(to bottom, transparent, black 4%, black 96%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 4%, black 96%, transparent);
  cursor: grab;
}

.scroll-viewport:hover {
  cursor: ns-resize;
}

.scroll-track {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* --- 单场比赛 --- */
.match-item {
  height: 72px;
  box-sizing: border-box;
  padding: 0 8px 0 4px;
  border-radius: 12px;
  background: transparent;
  display: flex;
  align-items: center;
  transition: all 0.25s;
  cursor: pointer;
  margin-left: -4px;
}

.match-item:hover {
  transform: translateX(4px);
  background: rgba(255, 255, 255, 0.04);
}

.match-item.live {
  background: rgba(239, 68, 68, 0.12);
}

.match-item.finished {
  opacity: 0.85;
}

.match-teams {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.team {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.team.home { justify-content: flex-end; }
.team.away { justify-content: flex-start; }

.team-avatar {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.team-logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 8px;
  background: transparent;
}

.team-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--bs-text-primary);
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 80px;
}

.match-center {
  flex-shrink: 0;
  min-width: 90px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin: 0 8px;
}

.match-vs {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  font-weight: 600;
}

.score-highlight {
  font-size: 18px;
  font-weight: 800;
  color: var(--bs-text-primary);
  font-family: 'JetBrains Mono', 'Courier New', monospace;
  letter-spacing: 1px;
}

.score-highlight.live-score {
  color: #ef4444;
  animation: score-pulse 2s ease-in-out infinite;
}

@keyframes score-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.match-live-badge {
  font-size: 10px;
  font-weight: 700;
  color: #ef4444;
  padding: 1px 6px;
  background: rgba(239, 68, 68, 0.15);
  border-radius: 4px;
  letter-spacing: 1px;
}

.match-final {
  font-size: 10px;
  color: var(--bs-text-tertiary);
}

.match-time {
  font-size: 11px;
  color: var(--bs-text-secondary);
}

.match-discuss-link {
  font-size: 10px;
  color: var(--bs-primary, #3b82f6);
  cursor: pointer;
  padding: 1px 8px;
  border-radius: 8px;
  background: rgba(59, 130, 246, 0.1);
  transition: all 0.2s;
  margin-top: 2px;
}

.match-discuss-link:hover {
  background: rgba(59, 130, 246, 0.25);
  color: #60a5fa;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 0;
  gap: 8px;
}

.empty-icon {
  font-size: 32px;
  opacity: 0.6;
}

.empty-text {
  font-size: 13px;
  color: var(--bs-text-tertiary);
  margin: 0;
}
</style>
