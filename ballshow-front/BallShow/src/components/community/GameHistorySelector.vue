<template>
  <el-dialog
    v-model="visible"
    title="选择历史比赛"
    width="680px"
    :close-on-click-modal="false"
    class="game-history-dialog"
    append-to-body
    :show-close="false"
  >
    <!-- 自定义关闭按钮 -->
    <template #header>
      <div class="dialog-header">
        <span class="dialog-title">选择历史比赛</span>
        <button type="button" class="dialog-close-btn" aria-label="关闭" @click="visible = false">
          <el-icon><CloseBold /></el-icon>
        </button>
      </div>
    </template>
    <div class="history-selector">
      <!-- 筛选条件 -->
      <div class="filter-bar">
        <el-date-picker
          v-model="filterDate"
          type="date"
          placeholder="选择日期"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          clearable
          size="default"
          class="date-picker"
          @change="handleFilter"
        />
        <el-input
          v-model="filterKeyword"
          placeholder="搜索球队名称"
          clearable
          size="default"
          class="keyword-input"
          @keyup.enter="handleFilter"
          @clear="handleFilter"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button class="filter-btn filter-icon-btn" circle @click="resetFilter" size="default" aria-label="重置" title="重置">
          <el-icon><RefreshRight /></el-icon>
        </el-button>
      </div>

      <!-- 比赛列表 -->
      <div class="game-list" v-loading="loading">
        <el-empty v-if="!loading && !displayList.length" description="暂无历史比赛" />
        <div
          v-else
          v-for="game in displayList"
          :key="game.id"
          class="game-card"
          :class="{ active: game.discussionId === currentDiscussionId }"
          @click="selectGame(game)"
        >
          <div class="game-date">
            <span class="date-text">{{ formatDate(game.gameTime) }}</span>
            <span class="status-tag" :class="game.status">
              {{ getStatusText(game.status) }}
            </span>
          </div>
          <div class="game-teams">
            <div class="team home">
              <img
                v-if="game.homeTeam"
                :src="logoUrl(game.homeTeam)"
                class="team-logo"
                @error="onLogoError($event, 'home')"
                alt=""
              />
              <span class="team-name">{{ game.homeTeam || '主队' }}</span>
            </div>
            <div class="score-center">
              <span class="score" :class="game.status">
                {{ game.homeScore ?? 0 }} - {{ game.awayScore ?? 0 }}
              </span>
              <span v-if="game.status === 'live'" class="live-tag">LIVE</span>
            </div>
            <div class="team away">
              <img
                v-if="game.awayTeam"
                :src="logoUrl(game.awayTeam)"
                class="team-logo"
                @error="onLogoError($event, 'away')"
                alt=""
              />
              <span class="team-name">{{ game.awayTeam || '客队' }}</span>
            </div>
          </div>
          <div class="game-actions">
            <el-button type="primary" size="small" @click.stop="goDiscussion(game)">
              进入讨论
            </el-button>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="pagination-wrap">
        <el-pagination
          v-model:current-page="pageNum"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          background
          @current-change="loadHistory"
        />
      </div>
    </div>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { listMatch } from '@/api/basketball/match/match'
import { useRouter } from 'vue-router'
import { Search, RefreshRight, CloseBold } from '@element-plus/icons-vue'

const router = useRouter()

const visible = ref(false)
const loading = ref(false)
const gameList = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)

// 筛选条件
const filterDate = ref('')
const filterKeyword = ref('')
const currentDiscussionId = ref('')

// 监听日期变化，确保任何变化都能触发筛选
watch(filterDate, (newVal, oldVal) => {
  if (newVal !== oldVal) {
    handleFilter()
  }
})

// 暴露打开方法
defineExpose({
  open: async (gameId) => {
    currentDiscussionId.value = String(gameId || '')
    visible.value = true
    loadHistory()
  }
})

// 筛选后的列表
const displayList = computed(() => {
  return gameList.value
})

// 加载历史比赛
function loadHistory() {
  loading.value = true
  const params = {
    pageNum: pageNum.value,
    pageSize: pageSize.value
  }
  if (filterDate.value) {
    params.matchDateStr = filterDate.value  // 使用 matchDateStr 传递日期字符串
  }
  if (filterKeyword.value) {
    params.matchName = filterKeyword.value
  }

  listMatch(params)
    .then(res => {
      const rows = res.rows || []
      rows.forEach(game => {
        const { homeTeam, awayTeam } = parseTeamsFromMatchName(game.matchName)
        game.homeTeam = homeTeam
        game.awayTeam = awayTeam
        // 兼容字段名
        game.id = game.matchId
        game.gameTime = game.matchDate
        game.status = String(game.status)
        game.nbaGameId = game.nbaGameId || ''
        game.discussionId = buildDiscussionId(game)
      })
      gameList.value = rows
      total.value = res.total || 0
    })
    .catch(err => {
      console.error('加载历史比赛失败:', err)
      gameList.value = []
    })
    .finally(() => {
      loading.value = false
    })
}

// 筛选
function handleFilter() {
  pageNum.value = 1
  loadHistory()
}

// 重置筛选
function resetFilter() {
  filterDate.value = ''
  filterKeyword.value = ''
  pageNum.value = 1
  loadHistory()
}

// 选择比赛
function selectGame(game) {
  currentDiscussionId.value = game.discussionId
}

// 进入讨论 - 使用nba_game_id来匹配NBA赛程
function goDiscussion(game) {
  const discussionId = buildDiscussionId(game)
  if (!discussionId) return
  router.push({
    path: '/community/game/detail',
    query: {
      id: discussionId,
      tab: 'discussion',
      history: '1',
      matchId: String(game.matchId || ''),
      matchName: game.matchName || '',
      homeTeam: game.homeTeam || '',
      awayTeam: game.awayTeam || '',
      matchDate: game.matchDate || '',
      homeScore: String(game.homeScore ?? ''),
      awayScore: String(game.awayScore ?? ''),
      status: String(game.status || '')
    }
  })
  visible.value = false
}

function buildDiscussionId(game) {
  const nbaGameId = String(game?.nbaGameId || '').trim()
  if (nbaGameId) return nbaGameId
  const matchId = game?.matchId ?? game?.id
  return matchId ? `match-${matchId}` : ''
}

function parseTeamsFromMatchName(matchName) {
  const raw = String(matchName || '').trim()
  if (!raw) return { homeTeam: '', awayTeam: '' }

  const withoutPrefix = raw.replace(/^[A-Za-z]+(?:-[A-Za-z0-9]+)+-/, '').trim()
  const parts = withoutPrefix.split(/\s*(?:vs|VS|Vs|vS|对阵)\s*/)
  if (parts.length >= 2) {
    return {
      homeTeam: parts[0]?.trim() || '',
      awayTeam: parts[1]?.trim() || ''
    }
  }

  return {
    homeTeam: withoutPrefix,
    awayTeam: ''
  }
}

// 格式化日期
function formatDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 状态文本
function getStatusText(status) {
  const map = {
    '0': '未开始',
    '1': '进行中',
    '2': '已结束',
    live: '进行中',
    finished: '已结束',
    scheduled: '未开始'
  }
  return map[status] || status
}

// 队标URL - 使用NBA官方logo
function logoUrl(teamName) {
  if (!teamName) return ''
  return `/images/nba-logos/${teamName}.png`
}

// 队标加载失败
function onLogoError(e, side) {
  e.target.style.display = 'none'
}
</script>

<style scoped>
/* 自定义关闭按钮 */
.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-right: 8px;
}

.dialog-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.dialog-close-btn {
  width: 40px;
  height: 40px;
  border-radius: 999px;
  border: 1px solid var(--bs-border);
  background: var(--bs-bg-dark);
  color: var(--bs-text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.25s ease;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
}

.dialog-close-btn:hover {
  border-color: var(--bs-primary);
  color: var(--bs-primary);
  background: var(--bs-bg-dark-hover);
  transform: translateY(-1px);
}

.dialog-close-btn .el-icon {
  font-size: 16px;
}

.history-selector {
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  padding: 24px 4px 4px 4px;
}

.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--bs-border);
  align-items: center;
  flex-wrap: wrap;
}

/* Mac风格化日期选择器 */
.date-picker {
  width: 160px;
}

.date-picker :deep(.el-input__wrapper) {
  border-radius: 20px;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  box-shadow: none;
  padding: 4px 12px;
  transition: all 0.25s ease;
}

.date-picker :deep(.el-input__wrapper:hover) {
  border-color: var(--bs-primary);
}

.date-picker :deep(.el-input__wrapper.is-focus) {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 3px rgba(var(--bs-primary-rgb), 0.15);
}

.date-picker :deep(.el-input__inner) {
  color: var(--bs-text-primary);
}

/* Mac风格化搜索输入框 */
.keyword-input {
  width: 200px;
}

.keyword-input :deep(.el-input__wrapper) {
  border-radius: 20px;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  box-shadow: none;
  padding: 4px 12px;
  transition: all 0.25s ease;
}

.keyword-input :deep(.el-input__wrapper:hover) {
  border-color: var(--bs-primary);
}

.keyword-input :deep(.el-input__wrapper.is-focus) {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 3px rgba(var(--bs-primary-rgb), 0.15);
}

.keyword-input :deep(.el-input__inner) {
  color: var(--bs-text-primary);
}

.keyword-input :deep(.el-input__inner::placeholder) {
  color: var(--bs-text-tertiary);
}

/* Mac风格化重置按钮 */
.filter-bar :deep(.el-button) {
  border-radius: 20px;
  padding: 8px 18px;
  font-weight: 500;
  transition: all 0.25s ease;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  color: var(--bs-text-secondary);
}

.filter-bar :deep(.el-button:hover) {
  background: var(--bs-bg-dark-hover);
  border-color: var(--bs-primary);
  color: var(--bs-primary);
  transform: translateY(-1px);
}

.filter-bar :deep(.el-button .el-icon) {
  font-size: 14px;
}

.filter-bar :deep(.el-button.filter-icon-btn) {
  width: 40px;
  height: 40px;
  padding: 0;
  border-radius: 999px;
  flex: 0 0 auto;
}

.game-list {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 300px;
  padding-right: 4px;
  padding-top: 16px;
}

/* 修复滚动条导致第一个卡片上边界被遮挡 */
.game-list::-webkit-scrollbar {
  width: 6px;
}

.game-list::-webkit-scrollbar-track {
  background: transparent;
}

.game-list::-webkit-scrollbar-thumb {
  background: var(--bs-border);
  border-radius: 3px;
}

.game-list::-webkit-scrollbar-thumb:hover {
  background: var(--bs-text-tertiary);
}

/* Mac风格化比赛卡片 */
.game-card {
  padding: 18px 20px;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: visible;
  flex-shrink: 0;
}

.game-card:hover {
  border-color: var(--bs-primary);
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15), var(--bs-shadow-glow-primary);
}

.game-card.active {
  border-color: var(--bs-primary);
  background: linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.08), transparent);
}

.game-card.active::before {
  content: '';
  position: absolute;
  top: 0;
  left: 20px;
  right: 20px;
  height: 3px;
  background: linear-gradient(90deg, transparent, var(--bs-primary), transparent);
  border-radius: 0 0 2px 2px;
  z-index: 10;
}

.game-date {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.date-text {
  font-size: 13px;
  color: var(--bs-text-secondary);
  font-weight: 500;
  letter-spacing: 0.3px;
}

.status-tag {
  font-size: 11px;
  padding: 4px 10px;
  border-radius: 12px;
  background: var(--bs-bg-dark-hover);
  color: var(--bs-text-tertiary);
  font-weight: 500;
}

.status-tag.finished {
  background: rgba(var(--bs-primary-rgb), 0.12);
  color: var(--bs-primary);
}

.status-tag.live {
  background: rgba(245, 108, 108, 0.12);
  color: #f56c6c;
}

.game-teams {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.team {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  flex: 1;
}

.team-logo {
  width: 56px;
  height: 56px;
  object-fit: contain;
  border-radius: 50%;
  transition: transform 0.3s ease;
}

.game-card:hover .team-logo {
  transform: scale(1.08);
}

.team-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--bs-text-primary);
  text-align: center;
  max-width: 90px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.score-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
  padding: 0 20px;
}

.score {
  font-size: 24px;
  font-weight: 700;
  color: var(--bs-text-primary);
  font-family: 'DIN Alternate', 'Roboto Mono', monospace;
  letter-spacing: 1px;
}

.score.live {
  color: #f56c6c;
}

.live-tag {
  font-size: 10px;
  padding: 3px 8px;
  background: #f56c6c;
  color: white;
  border-radius: 10px;
  font-weight: 600;
  letter-spacing: 0.5px;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.game-actions {
  display: flex;
  justify-content: center;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--bs-border);
}

/* Mac风格化进入讨论按钮 */
.game-actions :deep(.el-button--primary) {
  border-radius: 20px;
  padding: 8px 24px;
  font-weight: 500;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  border: none;
  transition: all 0.25s ease;
}

.game-actions :deep(.el-button--primary:hover) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(var(--bs-primary-rgb), 0.35);
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  padding-top: 16px;
  margin-top: 16px;
  border-top: 1px solid var(--bs-border);
}

.pagination-wrap :deep(.el-pagination) {
  --el-pagination-button-bg-color: var(--bs-bg-dark);
  --el-pagination-button-color: var(--bs-text-secondary);
  --el-pagination-hover-color: var(--bs-primary);
}

.pagination-wrap :deep(.el-pager li) {
  border-radius: 8px;
  margin: 0 2px;
}

.pagination-wrap :deep(.el-pager li.is-active) {
  background: var(--bs-primary);
  color: white;
}
</style>
