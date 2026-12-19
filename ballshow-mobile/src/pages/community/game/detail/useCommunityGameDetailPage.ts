import { computed, ref } from 'vue'
import { createCommunityPost, listCommunityPosts } from '../../../../api/community/post'
import {
  getCommunityGameBoxScore,
  getCommunityGamePlayerRatingStats,
  getCommunityGameRatingStats,
  type CommunityGameBoxScorePlayer,
  type CommunityGamePlayerRatingStats
} from '../../../../api/community/game'
import { resolveErrorMessage } from '../../../../utils/format'

interface CommunityGameViewModel {
  gameId: string
  title: string
  subtitle: string
  badgeText: string
  scoreLine: string
  scheduleLine: string
  locationLine: string
  briefing: string
  stageText: string
  summaryCards: Array<{ label: string; value: string; hint?: string }>
}

interface CommunityGamePlayerCardRow {
  playerId: string
  playerName: string
  avatarUrl: string
  teamName: string
  statLine: string
  ratingText: string
  reviewCountText: string
}

interface CommunityDiscussionRow {
  postId: string
  authorName: string
  avatarUrl: string
  timeText: string
  badgeText: string
  content: string
  metricLine: string
}

const toNumber = (value: unknown) => {
  const next = Number(value ?? 0)
  return Number.isFinite(next) ? next : 0
}

const toText = (value: unknown, fallback = '') => {
  const text = String(value ?? '').trim()
  return text || fallback
}

const formatScore = (value: unknown, fallback = '--') => {
  const score = toNumber(value)
  return score > 0 ? score.toFixed(1) : fallback
}

const formatTimeText = (value: unknown) => {
  const text = toText(value)
  return text ? text.replace('T', ' ').slice(0, 16) : '刚刚'
}

const buildPlayerAvatar = (playerId: string, avatarUrl?: string) => {
  if (avatarUrl) {
    return avatarUrl
  }

  return /^\d+$/.test(playerId)
    ? `https://cdn.nba.com/headshots/nba/latest/260x190/${playerId}.png`
    : ''
}

const buildGameModel = (
  gameId: string,
  players: CommunityGameBoxScorePlayer[],
  avgScore: string,
  ratingCountText: string
): CommunityGameViewModel => {
  const homePlayers = players.slice(0, Math.ceil(players.length / 2))
  const awayPlayers = players.slice(Math.ceil(players.length / 2))
  const homeScore = homePlayers.reduce((sum, item) => sum + toNumber(item.pts), 0)
  const awayScore = awayPlayers.reduce((sum, item) => sum + toNumber(item.pts), 0)

  return {
    gameId,
    title: `比赛 ${gameId}`,
    subtitle: '把球员评分入口和本场讨论收进同一个社区页。',
    badgeText: '比赛讨论中',
    scoreLine: `${homeScore} : ${awayScore}`,
    scheduleLine: `已同步 ${players.length} 名球员的本场 boxscore`,
    locationLine: '比赛社区页 · 实时讨论流',
    briefing: '这里展示本场球员评分入口和球迷即时讨论，适合从比赛详情继续深入。',
    stageText: '评分入口 + 讨论流',
    summaryCards: [
      { label: '球员同步', value: `${players.length}`, hint: 'boxscore' },
      { label: '比赛评分', value: avgScore, hint: ratingCountText },
      { label: '讨论模式', value: '实时流', hint: '本场相关帖子' }
    ]
  }
}

const buildPlayerCards = (
  players: CommunityGameBoxScorePlayer[],
  playerRatingStats: CommunityGamePlayerRatingStats[]
): CommunityGamePlayerCardRow[] => {
  const statsMap = playerRatingStats.reduce<Record<string, CommunityGamePlayerRatingStats>>((map, item) => {
    const playerId = String(item.playerId ?? '')
    if (playerId) {
      map[playerId] = item
    }
    return map
  }, {})

  return players
    .slice()
    .sort((left, right) => toNumber(right.pts) - toNumber(left.pts))
    .slice(0, 8)
    .map((item) => {
      const playerId = String(item.playerId ?? '')
      const stats = statsMap[playerId]
      const ratingCount = toNumber(stats?.ratingCount)
      return {
        playerId,
        playerName: toText(item.playerNameZh) || toText(item.playerName, '球员'),
        avatarUrl: buildPlayerAvatar(playerId, toText(item.avatarUrl)),
        teamName: toText(item.teamAbbr, '球队'),
        statLine: `${String(item.pts ?? '--')} 分 / ${String(item.reb ?? '--')} 板 / ${String(item.ast ?? '--')} 助`,
        ratingText: formatScore(stats?.avgScore),
        reviewCountText: ratingCount ? `${ratingCount} 人评价` : '暂无评价'
      }
    })
}

const buildDiscussionRows = async (gameId: string): Promise<CommunityDiscussionRow[]> => {
  const response = await listCommunityPosts({
    pageNum: 1,
    pageSize: 20,
    relatedGameId: gameId
  })

  return (response.rows || []).map((item) => ({
    postId: String(item.postId),
    authorName: toText(item.nickName, '匿名球迷'),
    avatarUrl: toText(item.avatar),
    timeText: formatTimeText(item.createTime),
    badgeText: toNumber(item.commentCount) >= 6 ? '热议' : '新帖',
    content: toText(item.content, '进入这条比赛讨论'),
    metricLine: `${toNumber(item.likeCount)} 赞 · ${toNumber(item.commentCount)} 评论`
  }))
}

export const useCommunityGameDetailPage = () => {
  const currentGameId = ref('')
  const game = ref<CommunityGameViewModel | null>(null)
  const playerCards = ref<CommunityGamePlayerCardRow[]>([])
  const discussionRows = ref<CommunityDiscussionRow[]>([])
  const loading = ref(false)
  const submittingDiscussion = ref(false)
  const errorMessage = ref('')
  const draftContent = ref('')

  const draftLength = computed(() => draftContent.value.trim().length)
  const canSubmitDiscussion = computed(() => draftLength.value > 0 && draftLength.value <= 200 && !submittingDiscussion.value)

  const setDraftContent = (event: Event) => {
    const payload = event as Event & { detail?: { value?: string } }
    draftContent.value = payload.detail?.value || ''
  }

  const refreshPage = async (gameId = currentGameId.value) => {
    currentGameId.value = gameId.trim()

    if (!currentGameId.value) {
      errorMessage.value = '缺少比赛标识'
      game.value = null
      playerCards.value = []
      discussionRows.value = []
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const [boxScoreResult, playerStatsResult, gameRatingResult, postsResult] = await Promise.all([
        getCommunityGameBoxScore(currentGameId.value),
        getCommunityGamePlayerRatingStats(currentGameId.value),
        getCommunityGameRatingStats(currentGameId.value),
        buildDiscussionRows(currentGameId.value)
      ])

      const players = boxScoreResult.data?.players || []
      const playerStats = playerStatsResult.data || []
      const avgScore = formatScore(gameRatingResult.data?.avgScore)
      const ratingCount = toNumber(gameRatingResult.data?.ratingCount)
      const ratingCountText = ratingCount ? `${ratingCount} 人打分` : '暂无评分'

      game.value = buildGameModel(currentGameId.value, players, avgScore, ratingCountText)
      playerCards.value = buildPlayerCards(players, playerStats)
      discussionRows.value = postsResult
    } catch (error) {
      game.value = null
      playerCards.value = []
      discussionRows.value = []
      errorMessage.value = resolveErrorMessage(error, '比赛讨论加载失败')
    } finally {
      loading.value = false
    }
  }

  const submitDiscussion = async () => {
    if (!canSubmitDiscussion.value || !currentGameId.value) {
      return
    }

    submittingDiscussion.value = true

    try {
      await createCommunityPost({
        content: draftContent.value.trim(),
        postType: 'text',
        postCategory: 'realtime',
        relatedGameId: currentGameId.value
      })
      draftContent.value = ''
      uni.showToast({ title: '讨论已发布', icon: 'success' })
      await refreshPage(currentGameId.value)
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '发布讨论失败'), icon: 'none' })
    } finally {
      submittingDiscussion.value = false
    }
  }

  return {
    game,
    playerCards,
    discussionRows,
    loading,
    errorMessage,
    draftContent,
    draftLength,
    submittingDiscussion,
    canSubmitDiscussion,
    refreshPage,
    setDraftContent,
    submitDiscussion
  }
}
