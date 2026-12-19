<template>
  <div class="community-game-detail-page">
    <CommunityHeader />

    <!-- 历史比赛选择器 -->
    <GameHistorySelector ref="historySelectorRef" />

    <!-- 工具栏 -->
    <div class="detail-toolbar">
      <button class="bs-back-button" @click="goBack" title="返回">
        <span class="bs-back-button-box">
          <span class="bs-back-button-elem">
            <svg viewBox="0 0 46 40" xmlns="http://www.w3.org/2000/svg">
              <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"></path>
            </svg>
          </span>
          <span class="bs-back-button-elem">
            <svg viewBox="0 0 46 40">
              <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"></path>
            </svg>
          </span>
        </span>
      </button>
    </div>

    <!-- 比赛信息区 -->
    <div v-if="game" class="game-header-card bs-card">
      <div class="game-header-card-inner">
        <div class="game-teams">
          <div class="team-block home">
            <img v-if="game.homeTeam" :src="logoUrl(game.homeTeam)" class="team-logo" @error="onLogoError" alt="" />
            <span class="team-name">{{ game.homeTeam || '主队' }}</span>
          </div>
          <div class="game-center">
            <template v-if="game.status === 'live'">
              <span class="score-main live">{{ game.homeScore ?? 0 }} - {{ game.awayScore ?? 0 }}</span>
              <span class="game-badge live">LIVE</span>
            </template>
            <template v-else-if="game.status === 'finished'">
              <span class="score-main">{{ game.homeScore }} - {{ game.awayScore }}</span>
              <span class="game-badge">已结束</span>
            </template>
            <template v-else>
              <span class="vs-text">VS</span>
              <span class="game-time">{{ game.time }}</span>
            </template>
          </div>
          <div class="team-block away">
            <img v-if="game.awayTeam" :src="logoUrl(game.awayTeam)" class="team-logo" @error="onLogoError" alt="" />
            <span class="team-name">{{ game.awayTeam || '客队' }}</span>
          </div>
        </div>

        <!-- 历史比赛按钮 - 放在卡片内 -->
        <div class="history-btn-wrap">
          <button class="header-action-btn" @click="openHistorySelector" title="查看历史比赛">
            <el-icon><Calendar /></el-icon>
            <span>历史比赛</span>
          </button>
        </div>
      </div>
    </div>

    <el-skeleton v-else-if="loadingGame" :rows="2" animated />
    <el-empty v-else description="比赛不存在或已结束" />

    <template v-if="game">
      <!-- Tab 导航栏 -->
      <div class="game-tabs bs-card">
        <button class="game-tab" :class="{ active: activeTab === 'players' }" @click="switchTab('players')">
          <el-icon><Star /></el-icon>
          球员评分
        </button>
        <button class="game-tab" :class="{ active: activeTab === 'discussion' }" @click="switchTab('discussion')">
          <el-icon><ChatDotRound /></el-icon>
          比赛讨论
          <span v-if="postTotal" class="tab-badge">{{ postTotal }}</span>
        </button>
      </div>

      <!-- 球员评分区 -->
      <div v-show="activeTab === 'players'" ref="playersRef" class="player-rating-card bs-card">
        <div class="section-title">
          <el-icon><Star /></el-icon>
          球员评分
          <span class="section-desc">综合大众评价，点击进入评分与讨论</span>
        </div>

        <el-skeleton v-if="loadingBoxScore" :rows="4" animated />
        <el-empty v-else-if="!boxScorePlayers.length" description="暂无技术统计，比赛可能未开始或数据未更新" />

        <div v-else class="player-rating-content">
          <div class="player-rating-grid">
            <div class="team-players">
              <div class="team-players-scroll">
                <div
                  v-for="p in homePlayers"
                  :key="p.playerId"
                  class="player-card"
                  @click="goPlayerDetail(p)"
                >
                  <img
                    v-if="playerAvatarUrl(p.playerId)"
                    :src="playerAvatarUrl(p.playerId)"
                    class="player-avatar"
                    alt=""
                    @error="(e) => onPlayerAvatarError(e)"
                  />
                  <div v-else class="player-avatar player-avatar-placeholder">{{ (p.playerNameZh || p.playerName || '?')[0] }}</div>
                  <div class="player-body">
                    <span class="player-name">{{ p.playerNameZh || p.playerName }}</span>
                    <span class="player-stat">{{ p.pts }}分 {{ p.reb }}板 {{ p.ast }}助</span>
                    <el-rate
                      :model-value="getAvgStars(p.playerId)"
                      :max="5"
                      disabled
                      size="small"
                      class="player-stars"
                    />
                    <p v-if="getHotComment(p.playerId)" class="player-hot-comment">
                      「{{ getHotComment(p.playerId) }}」
                    </p>
                    <span v-else class="no-comment">暂无评价</span>
                  </div>
                  <el-icon class="card-arrow"><ArrowRight /></el-icon>
                </div>
              </div>
            </div>
            <div class="vs-center">
              <div class="vs-logo-wrap">
                <img v-if="game.homeTeam" :src="logoUrl(game.homeTeam)" class="vs-center-logo" @error="onVsLogoError($event, 'home')" alt="" />
                <span v-if="game.homeTeam" class="vs-logo-fallback" :class="{ show: vsLogoError.home }">{{ game.homeTeam }}</span>
              </div>
              <span class="vs-center-text">VS</span>
              <div class="vs-logo-wrap">
                <img v-if="game.awayTeam" :src="logoUrl(game.awayTeam)" class="vs-center-logo" @error="onVsLogoError($event, 'away')" alt="" />
                <span v-if="game.awayTeam" class="vs-logo-fallback" :class="{ show: vsLogoError.away }">{{ game.awayTeam }}</span>
              </div>
            </div>
            <div class="team-players">
              <div class="team-players-scroll">
                <div
                  v-for="p in awayPlayers"
                  :key="p.playerId"
                  class="player-card"
                  @click="goPlayerDetail(p)"
                >
                  <img
                    v-if="playerAvatarUrl(p.playerId)"
                    :src="playerAvatarUrl(p.playerId)"
                    class="player-avatar"
                    alt=""
                    @error="(e) => onPlayerAvatarError(e)"
                  />
                  <div v-else class="player-avatar player-avatar-placeholder">{{ (p.playerNameZh || p.playerName || '?')[0] }}</div>
                  <div class="player-body">
                    <span class="player-name">{{ p.playerNameZh || p.playerName }}</span>
                    <span class="player-stat">{{ p.pts }}分 {{ p.reb }}板 {{ p.ast }}助</span>
                    <el-rate
                      :model-value="getAvgStars(p.playerId)"
                      :max="5"
                      disabled
                      size="small"
                      class="player-stars"
                    />
                    <p v-if="getHotComment(p.playerId)" class="player-hot-comment">
                      「{{ getHotComment(p.playerId) }}」
                    </p>
                    <span v-else class="no-comment">暂无评价</span>
                  </div>
                  <el-icon class="card-arrow"><ArrowRight /></el-icon>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 讨论帖区 -->
      <div v-show="activeTab === 'discussion'" ref="discussionRef" class="discussion-card bs-card">
        <!-- 子Tab导航：球员评价 / 比赛讨论 -->
        <div class="discussion-sub-tabs">
          <button
            class="sub-tab"
            :class="{ active: discussionSubTab === 'player' }"
            @click="switchDiscussionSubTab('player')"
          >
            <el-icon><Star /></el-icon>
            球员评价
            <span v-if="playerPostTotal" class="sub-tab-badge">{{ playerPostTotal }}</span>
          </button>
          <button
            class="sub-tab"
            :class="{ active: discussionSubTab === 'game' }"
            @click="switchDiscussionSubTab('game')"
          >
            <el-icon><ChatDotRound /></el-icon>
            比赛讨论
            <span v-if="gamePostTotal" class="sub-tab-badge">{{ gamePostTotal }}</span>
          </button>
        </div>

        <!-- 球员评价列表 -->
        <div v-show="discussionSubTab === 'player'" class="discussion-content">
          <div class="discussion-header">
            <span class="discussion-title">球员评价</span>
            <el-button type="primary" size="small" class="publish-btn" @click="goPublish('player')">
              发表评价
            </el-button>
          </div>

          <el-skeleton v-if="loadingPlayerPosts" :rows="4" animated />
          <el-empty v-else-if="!playerPostList.length" description="暂无球员评价，快来发表第一条" />
          <div v-else class="post-list">
            <PostCard
              v-for="item in playerPostList"
              :key="item.postId"
              :post="item"
              :show-delete="isMyPost(item)"
              :current-user-id="userStore.id"
              :following-ids="followingIds"
              :follow-loading="togglingFollowUserId === Number(item.userId)"
              @like="handleToggleLike"
              @detail="goPlayerDetailPost"
              @delete="handleRemovePlayerPost"
              @follow="handleToggleFollowAuthor"
              @chat="handleChat"
            />
          </div>

          <pagination
            v-show="playerPostTotal > 0"
            :total="playerPostTotal"
            v-model:page="playerPostQuery.pageNum"
            v-model:limit="playerPostQuery.pageSize"
            @pagination="loadPlayerPosts"
          />
        </div>

        <!-- 比赛讨论列表 -->
        <div v-show="discussionSubTab === 'game'" class="discussion-content">
          <div class="discussion-header">
            <span class="discussion-title">比赛讨论</span>
            <el-button type="primary" size="small" class="publish-btn" @click="goPublish('game')">
              发帖讨论
            </el-button>
          </div>

          <el-skeleton v-if="loadingGamePosts" :rows="4" animated />
          <el-empty v-else-if="!gamePostList.length" description="暂无比赛讨论，快来发表第一条" />
          <div v-else class="post-list">
            <PostCard
              v-for="item in gamePostList"
              :key="item.postId"
              :post="item"
              :show-delete="isMyPost(item)"
              :current-user-id="userStore.id"
              :following-ids="followingIds"
              :follow-loading="togglingFollowUserId === Number(item.userId)"
              @like="handleToggleLike"
              @detail="goDetail"
              @delete="handleRemoveGamePost"
              @follow="handleToggleFollowAuthor"
              @chat="handleChat"
            />
          </div>

          <pagination
            v-show="gamePostTotal > 0"
            :total="gamePostTotal"
            v-model:page="gamePostQuery.pageNum"
            v-model:limit="gamePostQuery.pageSize"
            @pagination="loadGamePosts"
          />
        </div>
      </div>
    </template>

  </div>
</template>

<script setup name="CommunityGameDetail">
import { getCurrentInstance, ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Star, ChatDotRound, ArrowRight, ArrowLeft, Calendar } from '@element-plus/icons-vue'
import { getNbaSchedule } from '@/api/dashboard'
import { listPost, removePost } from '@/api/community/post'
import { toggleLike } from '@/api/community/like'
import { listFollowing, toggleFollow } from '@/api/community/follow'
import { getGameBoxScore, getPlayerRatingStats } from '@/api/community/game'
import CommunityHeader from '@/components/community/CommunityHeader.vue'
import PostCard from '@/components/community/PostCard.vue'
import GameHistorySelector from '@/components/community/GameHistorySelector.vue'
import { formatTime } from '@/utils/index'
import useUserStore from '@/store/modules/user'

const { proxy } = getCurrentInstance()
const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

// 优先从query获取(历史比赛选择器跳转)，其次从params获取
const gameId = computed(() => route.query.id || route.params.gameId || '')
const historyGameContext = computed(() => {
  if (route.query.history !== '1') return null
  return {
    homeTeam: String(route.query.homeTeam || '主队'),
    awayTeam: String(route.query.awayTeam || '客队'),
    homeScore: toOptionalNumber(route.query.homeScore),
    awayScore: toOptionalNumber(route.query.awayScore),
    time: String(route.query.matchDate || ''),
    status: normalizeGameStatus(route.query.status),
    matchId: String(route.query.matchId || ''),
    matchName: String(route.query.matchName || '')
  }
})
const game = ref(null)
const loadingGame = ref(true)

/* ---- Tab 导航 ---- */
const activeTab = ref(route.query.tab === 'discussion' ? 'discussion' : 'players')
const playersRef = ref(null)
const discussionRef = ref(null)
const historySelectorRef = ref(null)

function switchTab(tab) {
  activeTab.value = tab
  router.replace({ query: { ...route.query, tab } })
}

const boxScorePlayers = ref([])
const loadingBoxScore = ref(false)
const playerRatingStatsMap = ref({})  // { playerId: { avgScore, ratingCount, hotComment } }

const postList = ref([])
const postTotal = ref(0)
const loadingPosts = ref(false)
const postQuery = reactive({ pageNum: 1, pageSize: 10 })

// 讨论子Tab相关
const discussionSubTab = ref('game') // 'player' | 'game'

// 球员评价帖子
const playerPostList = ref([])
const playerPostTotal = ref(0)
const loadingPlayerPosts = ref(false)
const playerPostQuery = reactive({ pageNum: 1, pageSize: 10 })

// 比赛讨论帖子
const gamePostList = ref([])
const gamePostTotal = ref(0)
const loadingGamePosts = ref(false)
const gamePostQuery = reactive({ pageNum: 1, pageSize: 10 })

function switchDiscussionSubTab(tab) {
  discussionSubTab.value = tab
  if (tab === 'player') {
    loadPlayerPosts()
  } else {
    loadGamePosts()
  }
}

const followingIds = ref([])
const togglingFollowUserId = ref(0)
const vsLogoError = reactive({ home: false, away: false })

const homeTeamId = computed(() => game.value?.homeTeamId || 0)
const awayTeamId = computed(() => game.value?.awayTeamId || 0)

const homePlayers = computed(() => {
  const players = boxScorePlayers.value
  if (!players.length) return []
  const home = players.filter((p) => p.teamId === homeTeamId.value)
  if (home.length) return home
  const teamIds = [...new Set(players.map((p) => p.teamId).filter(Boolean))]
  const first = teamIds[0]
  return first != null ? players.filter((p) => p.teamId === first) : []
})

const awayPlayers = computed(() => {
  const players = boxScorePlayers.value
  if (!players.length) return []
  const away = players.filter((p) => p.teamId === awayTeamId.value)
  if (away.length) return away
  const teamIds = [...new Set(players.map((p) => p.teamId).filter(Boolean))]
  if (teamIds.length < 2) return []
  return players.filter((p) => p.teamId === teamIds[1])
})

// 英文/中文队名 -> logo 文件名（public/images/nba-logos/ 下为中文名）
const TEAM_LOGO_MAP = {
  Lakers: '湖人', 'LA Lakers': '湖人', 湖人: '湖人',
  Warriors: '勇士', 'Golden State': '勇士', 勇士: '勇士',
  Celtics: '凯尔特人', Boston: '凯尔特人', 凯尔特人: '凯尔特人',
  Heat: '热火', Miami: '热火', 热火: '热火',
  Bucks: '雄鹿', Milwaukee: '雄鹿', 雄鹿: '雄鹿',
  '76ers': '76人', Sixers: '76人', Philadelphia: '76人', '76人': '76人',
  Suns: '太阳', Phoenix: '太阳', 太阳: '太阳',
  Nets: '篮网', Brooklyn: '篮网', 篮网: '篮网',
  Clippers: '快船', 'LA Clippers': '快船', 快船: '快船',
  Nuggets: '掘金', Denver: '掘金', 掘金: '掘金',
  Knicks: '尼克斯', 'New York': '尼克斯', 尼克斯: '尼克斯',
  Mavericks: '独行侠', Mavs: '独行侠', Dallas: '独行侠', 独行侠: '独行侠',
  Hawks: '老鹰', Atlanta: '老鹰', 老鹰: '老鹰',
  Cavaliers: '骑士', Cavs: '骑士', Cleveland: '骑士', 骑士: '骑士',
  Timberwolves: '森林狼', Wolves: '森林狼', Minnesota: '森林狼', 森林狼: '森林狼',
  Pelicans: '鹈鹕', 'New Orleans': '鹈鹕', 鹈鹕: '鹈鹕',
  Thunder: '雷霆', OKC: '雷霆', 雷霆: '雷霆',
  Kings: '国王', Sacramento: '国王', 国王: '国王',
  Jazz: '爵士', Utah: '爵士', 爵士: '爵士',
  Spurs: '马刺', 'San Antonio': '马刺', 马刺: '马刺',
  'Trail Blazers': '开拓者', Blazers: '开拓者', Portland: '开拓者', 开拓者: '开拓者',
  Bulls: '公牛', Chicago: '公牛', 公牛: '公牛',
  Pacers: '步行者', Indiana: '步行者', 步行者: '步行者',
  Magic: '魔术', Orlando: '魔术', 魔术: '魔术',
  Pistons: '活塞', Detroit: '活塞', 活塞: '活塞',
  Hornets: '黄蜂', Charlotte: '黄蜂', 黄蜂: '黄蜂',
  Raptors: '猛龙', Toronto: '猛龙', 猛龙: '猛龙',
  Wizards: '奇才', Washington: '奇才', 奇才: '奇才',
  Grizzlies: '灰熊', Memphis: '灰熊', 灰熊: '灰熊',
  Rockets: '火箭', Houston: '火箭', 火箭: '火箭'
}

function logoUrl(teamName) {
  if (!teamName) return ''
  const filename = TEAM_LOGO_MAP[teamName] || TEAM_LOGO_MAP[teamName.trim()] || teamName
  return `/images/nba-logos/${filename}.png`
}
function onLogoError(e) {
  e.target.style.display = 'none'
}
function onVsLogoError(e, which) {
  e.target.style.display = 'none'
  vsLogoError[which] = true
}

async function loadGame() {
  if (!gameId.value) return
  loadingGame.value = true
  try {
    let found = null
    if (!isLocalHistoryGameId(gameId.value)) {
      const res = await getNbaSchedule()
      const data = res.data || res
      const list = Array.isArray(data) ? data : (data?.games || [])
      found = list.find(
        (m) => String(m.gameId || m.id || '') === String(gameId.value)
      )
    }
    if (found) {
      game.value = {
        homeTeam: found.homeTeamName || found.homeTeam || '主队',
        awayTeam: found.awayTeamName || found.awayTeam || '客队',
        homeTeamId: found.homeTeamId || 0,
        awayTeamId: found.awayTeamId || 0,
        homeScore: found.homeScore,
        awayScore: found.awayScore,
        time: found.gameTime || found.startTime || '',
        status: normalizeGameStatus(found.status)
      }
    } else if (historyGameContext.value) {
      game.value = {
        ...historyGameContext.value,
        homeTeamId: 0,
        awayTeamId: 0
      }
    }
  } catch (e) {}
  loadingGame.value = false
}

function loadBoxScore() {
  if (!gameId.value || isLocalHistoryGameId(gameId.value)) return
  loadingBoxScore.value = true
  getGameBoxScore(gameId.value)
    .then((res) => {
      const data = res.data || res
      boxScorePlayers.value = data.players || []
    })
    .catch(() => {})
    .finally(() => { loadingBoxScore.value = false })
}

function loadPlayerRatingStats() {
  if (!gameId.value) return
  getPlayerRatingStats(gameId.value).then((res) => {
    const list = res.data || []
    const map = {}
    list.forEach((s) => {
      const key = String(s.playerId ?? '')
      map[key] = {
        avgScore: s.avgScore || 0,
        ratingCount: s.ratingCount || 0,
        hotComment: s.hotComment || null
      }
    })
    playerRatingStatsMap.value = map
  })
}

function getAvgStars(pid) {
  const s = playerRatingStatsMap.value[String(pid)]
  const avg = s?.avgScore ? Number(s.avgScore) : 0
  return Math.min(5, Math.max(0, avg))
}

function getHotComment(pid) {
  const hot = playerRatingStatsMap.value[String(pid)]?.hotComment
  if (!hot || !hot.comment) return ''
  const c = String(hot.comment).trim()
  return c.length > 40 ? c.slice(0, 40) + '…' : c
}

function playerAvatarUrl(playerId) {
  if (!playerId || String(playerId).startsWith('MOCK')) return ''
  return `https://cdn.nba.com/headshots/nba/latest/260x190/${playerId}.png`
}

function onPlayerAvatarError(e) {
  e.target.style.display = 'none'
}

function goBack() {
  router.replace('/community/post')
}

function openHistorySelector() {
  historySelectorRef.value?.open(gameId.value)
}

function goPlayerDetail(p) {
  router.push({ name: 'CommunityPlayerRating', params: { gameId: gameId.value, playerId: p.playerId } })
}

function loadPosts() {
  if (!gameId.value) return
  loadingPosts.value = true
  listPost({ ...postQuery, relatedGameId: gameId.value })
    .then((res) => {
      postList.value = (res.rows || []).map((row) => ({ ...row, liked: !!row.liked }))
      postTotal.value = res.total || 0
    })
    .catch(() => {})
    .finally(() => { loadingPosts.value = false })
}

// 加载球员评价帖子
function loadPlayerPosts() {
  if (!gameId.value) return
  loadingPlayerPosts.value = true
  // postType = 1 表示球员评价
  listPost({ ...playerPostQuery, relatedGameId: gameId.value, postType: 1 })
    .then((res) => {
      playerPostList.value = (res.rows || []).map((row) => ({ ...row, liked: !!row.liked }))
      playerPostTotal.value = res.total || 0
    })
    .catch(() => {})
    .finally(() => { loadingPlayerPosts.value = false })
}

// 加载比赛讨论帖子
function loadGamePosts() {
  if (!gameId.value) return
  loadingGamePosts.value = true
  // postType = 2 表示比赛讨论
  listPost({ ...gamePostQuery, relatedGameId: gameId.value, postType: 2 })
    .then((res) => {
      gamePostList.value = (res.rows || []).map((row) => ({ ...row, liked: !!row.liked }))
      gamePostTotal.value = res.total || 0
    })
    .catch(() => {})
    .finally(() => { loadingGamePosts.value = false })
}

function loadFollowingIds() {
  listFollowing()
    .then((res) => {
      followingIds.value = (res.data || []).map((item) => Number(item.followeeId)).filter(Boolean)
    })
    .catch(() => {})
}

function isMyPost(row) {
  return Number(row.userId) === Number(userStore.id)
}

function handleToggleLike(row) {
  const oldLiked = !!row.liked
  row.liked = !oldLiked
  row.likeCount = Number(row.likeCount || 0) + (row.liked ? 1 : -1)
  if (row.likeCount < 0) row.likeCount = 0
  toggleLike('post', row.postId).catch(() => {
    row.liked = oldLiked
    row.likeCount = Number(row.likeCount || 0) + (row.liked ? 1 : -1)
    if (row.likeCount < 0) row.likeCount = 0
  })
}

function handleRemove(row) {
  proxy.$modal.confirm(`确认删除帖子 #${row.postId} 吗？`).then(() => removePost(row.postId)).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    loadPosts()
  }).catch(() => {})
}

function handleRemovePlayerPost(row) {
  proxy.$modal.confirm(`确认删除球员评价 #${row.postId} 吗？`).then(() => removePost(row.postId)).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    loadPlayerPosts()
  }).catch(() => {})
}

function handleRemoveGamePost(row) {
  proxy.$modal.confirm(`确认删除比赛讨论 #${row.postId} 吗？`).then(() => removePost(row.postId)).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    loadGamePosts()
  }).catch(() => {})
}

function handleToggleFollowAuthor(row) {
  const authorId = Number(row.userId)
  if (!authorId || authorId === Number(userStore.id)) return
  togglingFollowUserId.value = authorId
  toggleFollow(authorId).then((res) => {
    const followed = !!res.followed
    if (followed && !followingIds.value.includes(authorId)) followingIds.value.push(authorId)
    else if (!followed) followingIds.value = followingIds.value.filter((id) => id !== authorId)
    proxy.$modal.msgSuccess(res.msg || '操作成功')
  }).finally(() => { togglingFollowUserId.value = 0 })
}

function handleChat(row) {
  if (row.userId) {
    router.push({ path: '/community/chat', query: { userId: row.userId } })
  }
}

function goDetail(row) {
  router.push({ name: 'CommunityPostDetail', params: { postId: String(row.postId) } })
}

function goPlayerDetailPost(row) {
  // 球员评价帖子跳转到球员详情页的讨论区
  if (row.relatedPlayerId) {
    router.push({ name: 'CommunityPlayerRating', params: { gameId: row.relatedGameId, playerId: row.relatedPlayerId } })
  } else {
    goDetail(row)
  }
}

function goPublish(type = 'game') {
  // type: 'player' = 球员评价, 'game' = 比赛讨论
  const historyQuery = historyGameContext.value ? {
    history: '1',
    matchId: historyGameContext.value.matchId,
    matchName: historyGameContext.value.matchName,
    homeTeam: historyGameContext.value.homeTeam,
    awayTeam: historyGameContext.value.awayTeam,
    matchDate: historyGameContext.value.time,
    homeScore: String(historyGameContext.value.homeScore ?? ''),
    awayScore: String(historyGameContext.value.awayScore ?? ''),
    status: historyGameContext.value.status
  } : {}
  router.push({
    name: 'CommunityPostEdit',
    query: {
      relatedGameId: gameId.value,
      postType: type === 'player' ? 1 : 2,
      returnTab: 'discussion',
      ...historyQuery
    }
  })
}

function normalizeGameStatus(status) {
  const value = String(status || '').toLowerCase()
  if (value === '1' || value === 'live') return 'live'
  if (value === '2' || value === 'finished') return 'finished'
  return 'scheduled'
}

function isLocalHistoryGameId(value) {
  return String(value || '').startsWith('match-')
}

function toOptionalNumber(value) {
  if (value === '' || value == null) return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

watch(() => game.value?.gameId, () => {
  vsLogoError.home = false
  vsLogoError.away = false
  if (activeTab.value === 'discussion') {
    loadPlayerPosts()
    loadGamePosts()
  }
})

// 监听讨论Tab切换
watch(activeTab, (newTab) => {
  if (newTab === 'discussion') {
    loadPlayerPosts()
    loadGamePosts()
  }
})

onMounted(() => {
  if (!gameId.value) {
    router.replace('/community/post')
    return
  }
  loadGame().then(() => {
    if (game.value) {
      if (!isLocalHistoryGameId(gameId.value)) {
        loadBoxScore()
      }
      loadPlayerRatingStats()
      loadPlayerPosts()
      loadGamePosts()
      loadFollowingIds()
    }
  })
})
</script>

<style scoped>
.community-game-detail-page {
  width: 100%;
  max-width: 1680px;
  margin: 0 auto;
  padding: 0 24px 24px;
}

.detail-toolbar {
  margin-bottom: 20px;
}

/* ---- Tab 导航栏 ---- */
.game-tabs {
  display: flex;
  gap: 4px;
  padding: 6px;
  margin-bottom: 20px;
  max-width: 1200px;
  margin-left: auto;
  margin-right: auto;
}

.game-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 16px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--bs-text-secondary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s;
  position: relative;
}

.game-tab:hover {
  background: rgba(255, 255, 255, 0.06);
  color: var(--bs-text-primary);
}

.game-tab.active {
  background: var(--bs-primary, #3b82f6);
  color: #fff;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
}

.game-tab .el-icon {
  font-size: 16px;
}

.tab-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.2);
  min-width: 18px;
  text-align: center;
}

.game-header-card {
  margin-top: 0;
  margin-bottom: 20px;
  padding: 24px;
  max-width: 1200px;
  margin-left: auto;
  margin-right: auto;
}

.game-header-card-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.history-btn-wrap {
  display: flex;
  justify-content: center;
  margin-top: 8px;
}

.header-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: 1px solid var(--bs-border, #30363d);
  border-radius: 20px;
  background: transparent;
  color: var(--bs-text-secondary, #8b949e);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.header-action-btn:hover {
  color: var(--bs-primary, #3b82f6);
  border-color: var(--bs-primary, #3b82f6);
  background: rgba(59, 130, 246, 0.1);
}

.header-action-btn .el-icon {
  font-size: 16px;
}

.game-teams {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32px;
}

.team-block {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.team-block.away { order: 3; }
.team-block.home { order: 1; }
.game-center { order: 2; min-width: 160px; text-align: center; }

.team-logo {
  width: 64px;
  height: 64px;
  object-fit: contain;
  border-radius: 12px;
}

.team-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.score-main {
  font-size: 32px;
  font-weight: 800;
  color: var(--bs-text-primary);
  font-family: 'JetBrains Mono', monospace;
  letter-spacing: 2px;
}

.score-main.live { color: #ef4444; }

.game-badge {
  display: block;
  font-size: 12px;
  color: var(--bs-text-tertiary);
  margin-top: 4px;
}

.game-badge.live {
  color: #ef4444;
  font-weight: 600;
}

.vs-text { font-size: 20px; color: var(--bs-text-tertiary); font-weight: 600; }
.game-time { display: block; font-size: 14px; color: var(--bs-text-secondary); margin-top: 4px; }

.player-rating-card,
.discussion-card {
  margin-bottom: 20px;
  padding: 24px;
  max-width: 1200px;
  margin-left: auto;
  margin-right: auto;
}

/* 讨论子Tab样式 */
.discussion-sub-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--bs-border);
}

.sub-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  border: 1px solid var(--bs-border);
  border-radius: 8px;
  background: transparent;
  color: var(--bs-text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.sub-tab:hover {
  border-color: var(--bs-primary);
  color: var(--bs-primary);
}

.sub-tab.active {
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  border-color: var(--bs-primary);
  color: white;
}

.sub-tab-badge {
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.2);
}

.discussion-content {
  min-height: 200px;
}

.discussion-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.discussion-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--bs-text-primary);
}


.player-rating-card .section-desc {
  font-size: 13px;
  font-weight: 400;
  color: var(--bs-text-tertiary);
  margin-left: 8px;
}

.player-rating-content {
  max-height: 420px;
  overflow: hidden;
}

.player-rating-grid {
  display: grid;
  grid-template-columns: minmax(0, 260px) minmax(240px, 1fr) minmax(0, 260px);
  gap: 20px;
  align-items: stretch;
  min-height: 380px;
}

.player-rating-grid .team-players {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
  overflow: hidden;
}

.vs-center {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 28px;
  flex-shrink: 0;
}

.vs-logo-wrap {
  position: relative;
  width: 140px;
  height: 140px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border-radius: 14px;
  overflow: hidden;
}

.vs-center-logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.vs-logo-fallback {
  display: none;
  font-size: 14px;
  font-weight: 600;
  color: var(--bs-text-secondary);
  text-align: center;
  padding: 8px;
  word-break: break-all;
  background: transparent;
}

.vs-logo-fallback.show {
  display: flex;
  align-items: center;
  justify-content: center;
  position: absolute;
  inset: 0;
}

.vs-center-text {
  font-size: 26px;
  font-weight: 800;
  color: var(--bs-text-tertiary);
  letter-spacing: 4px;
}

.team-players-scroll {
  max-height: 360px;
  overflow-y: auto;
  overflow-x: hidden;
  padding-top: 4px;
}

.team-players-scroll::-webkit-scrollbar {
  width: 6px;
}

.team-players-scroll::-webkit-scrollbar-track {
  background: transparent;
  border-radius: 3px;
}

.team-players-scroll::-webkit-scrollbar-thumb {
  background: var(--bs-border, #30363d);
  border-radius: 3px;
}

.player-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px 10px 10px;
  margin-bottom: 8px;
  background: var(--bs-bg-secondary, #f8fafc);
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.2s;
}

.player-card:last-child {
  margin-bottom: 0;
}

.player-card:hover {
  background: var(--bs-bg-hover, #f1f5f9);
}

.player-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--bs-bg-tertiary, #e2e8f0);
  flex-shrink: 0;
}

.player-avatar-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 700;
  color: var(--bs-text-tertiary);
}

.player-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow: hidden;
}

.player-name {
  font-weight: 600;
  color: var(--bs-text-primary);
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.player-stat {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.player-stars :deep(.el-rate) {
  height: auto;
}

.player-stars :deep(.el-rate__icon) {
  margin-right: 1px;
}

.player-hot-comment,
.no-comment {
  font-size: 11px;
  color: var(--bs-text-tertiary);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.no-comment {
  font-style: italic;
}

.card-arrow {
  color: var(--bs-text-tertiary);
  flex-shrink: 0;
  font-size: 12px;
  margin-left: 4px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--bs-font-lg);
  font-weight: 600;
  color: var(--bs-text-primary);
  margin-bottom: 16px;
}

.section-title .el-icon { color: var(--bs-primary); }
.publish-btn {
  margin-left: auto;
  border-radius: 20px;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  border: none;
  transition: all 0.3s ease;
}

.publish-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--bs-shadow-glow-primary);
}

.rating-stats {
  margin-bottom: 16px;
}

.avg-score {
  font-size: 28px;
  font-weight: 700;
  color: var(--bs-primary);
  margin-right: 12px;
}

.rating-count {
  font-size: 14px;
  color: var(--bs-text-tertiary);
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
</style>
