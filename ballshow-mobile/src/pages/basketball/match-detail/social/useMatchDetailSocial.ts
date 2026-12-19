import { computed, ref, type Ref } from 'vue'
import { listCommunityPosts, type CommunityPost } from '../../../../api/community/post'
import {
  getCommunityGamePlayerRatingStats,
  getCommunityGameRatingStats,
  type CommunityGamePlayerRatingStats
} from '../../../../api/community/game'
import { buildPageUrl } from '../../../../utils/auth'
import { resolveErrorMessage } from '../../../../utils/format'
import { COMMUNITY_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import type { NormalizedBasketballMatch, NormalizedBasketballStat } from '../../../../utils/basketball'
import {
  buildLivePerformanceComment,
  formatLivePerformanceScore,
  resolveLivePerformanceScore
} from './rating-performance'

type MatchSource = 'local' | 'nba'

export interface GameRatingSummary {
  avgScoreText: string
  countText: string
}

export interface DiscussionPreviewRow {
  postId: string
  authorName: string
  avatarUrl: string
  contentPreview: string
  timeLabel: string
  likeCount: number
  commentCount: number
  likeCountText: string
  commentCountText: string
  badgeText: string
  metricLine: string
}

export interface PlayerPerformanceRow {
  rank: number
  statId: string
  playerId: string
  playerName: string
  avatarUrl: string
  teamName: string
  scoringText: string
  supportText: string
  impactText: string
  ratingText: string
  starText: string
  reviewText: string
  hotCommentText: string
}

interface UseMatchDetailSocialOptions {
  matchSource: Ref<MatchSource>
  currentMatch: Ref<NormalizedBasketballMatch | null>
  homeStats: Ref<NormalizedBasketballStat[]>
  awayStats: Ref<NormalizedBasketballStat[]>
}

const toNumber = (value: unknown) => {
  const next = Number(value ?? 0)
  return Number.isFinite(next) ? next : 0
}

const resolveDiscussionGameId = (match: NormalizedBasketballMatch | null, source: MatchSource) => {
  if (!match?.matchId) {
    return ''
  }

  return source === 'nba' ? match.matchId : `match-${match.matchId}`
}

const buildRatingMap = (stats: CommunityGamePlayerRatingStats[]) =>
  stats.reduce<Record<string, CommunityGamePlayerRatingStats>>((map, item) => {
    const playerId = String(item.playerId ?? '')
    if (playerId) {
      map[playerId] = item
    }
    return map
  }, {})

const formatAvgScore = (value: unknown) => {
  const score = toNumber(value)
  return score > 0 ? score.toFixed(1) : '--'
}

const formatStarText = (value: unknown) => {
  const score = toNumber(value)
  if (score <= 0) {
    return '☆☆☆☆☆'
  }

  const filledCount = Math.max(1, Math.min(5, Math.round(score)))
  return `${'★'.repeat(filledCount)}${'☆'.repeat(5 - filledCount)}`
}

const formatPostPreview = (post: CommunityPost) => {
  const text = String(post.content || '').replace(/\s+/g, ' ').trim()
  return text.length > 68 ? `${text.slice(0, 68)}...` : text || '进入这条比赛讨论'
}

const formatCountText = (value: unknown) => {
  const count = toNumber(value)
  if (count >= 10000) {
    return `${(count / 10000).toFixed(count >= 100000 ? 0 : 1)}w`
  }

  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k`
  }

  return String(count)
}

const formatTimeLabel = (value: unknown) => {
  const text = String(value || '').trim()
  if (!text) {
    return '刚刚'
  }

  return text.replace('T', ' ').slice(0, 16)
}

const resolveDiscussionBadge = (post: CommunityPost) => {
  if (toNumber(post.commentCount) >= 8) {
    return '热聊'
  }

  if (toNumber(post.likeCount) >= 20) {
    return '高赞'
  }

  return '刚刚'
}

const formatDiscussionMetricLine = (post: CommunityPost) =>
  `${formatCountText(post.likeCount)} 赞 · ${formatCountText(post.commentCount)} 评论`


export const useMatchDetailSocial = ({
  matchSource,
  currentMatch,
  homeStats,
  awayStats
}: UseMatchDetailSocialOptions) => {
  const loadingSocial = ref(false)
  const socialError = ref('')
  const discussionPosts = ref<CommunityPost[]>([])
  const gameRatingSummary = ref<GameRatingSummary>({ avgScoreText: '--', countText: '暂无评分' })
  const playerRatingMap = ref<Record<string, CommunityGamePlayerRatingStats>>({})

  const discussionGameId = computed(() => resolveDiscussionGameId(currentMatch.value, matchSource.value))
  const buildPerformanceRows = (stats: NormalizedBasketballStat[]) =>
    stats
      .slice(0, 8)
      .map((item) => {
        const rating = playerRatingMap.value[item.playerId]
        const ratingCount = toNumber(rating?.ratingCount)
        const hotComment = rating?.hotComment?.comment || ''
        const liveScore = resolveLivePerformanceScore(item)

        return {
          rank: 0,
          statId: item.statId,
          playerId: item.playerId,
          playerName: item.playerName,
          avatarUrl: item.avatarUrl,
          teamName: item.teamName,
          scoringText: `${item.points} 分`,
          supportText: `${item.rebounds} 板 / ${item.assists} 助 / ${item.steals} 抢断`,
          impactText: `${item.minutesPlayed || '0'} MIN / ${item.blocks} BLK`,
          ratingText: ratingCount ? `${formatAvgScore(rating?.avgScore)} 分` : formatLivePerformanceScore(item),
          starText: formatStarText(ratingCount ? rating?.avgScore : liveScore),
          reviewText: ratingCount ? `${ratingCount} 人评` : '实时表现',
          hotCommentText: hotComment
            ? `${rating?.hotComment?.authorName || '球迷'}：${hotComment}`
            : buildLivePerformanceComment(item)
        }
      })

  const homePlayerRows = computed<PlayerPerformanceRow[]>(() => buildPerformanceRows(homeStats.value))
  const awayPlayerRows = computed<PlayerPerformanceRow[]>(() => buildPerformanceRows(awayStats.value))
  const playerPerformanceRows = computed<PlayerPerformanceRow[]>(() =>
    buildPerformanceRows([...homeStats.value, ...awayStats.value])
  )

  const postPreviewRows = computed<DiscussionPreviewRow[]>(() =>
    discussionPosts.value.slice(0, 20).map((post) => ({
      postId: String(post.postId),
      authorName: post.nickName || '匿名球迷',
      avatarUrl: post.avatar || '',
      contentPreview: formatPostPreview(post),
      timeLabel: formatTimeLabel(post.createTime),
      likeCount: toNumber(post.likeCount),
      commentCount: toNumber(post.commentCount),
      likeCountText: formatCountText(post.likeCount),
      commentCountText: formatCountText(post.commentCount),
      badgeText: resolveDiscussionBadge(post),
      metricLine: formatDiscussionMetricLine(post)
    }))
  )

  const loadMatchSocial = async () => {
    const gameId = discussionGameId.value
    if (!gameId) {
      discussionPosts.value = []
      playerRatingMap.value = {}
      gameRatingSummary.value = { avgScoreText: '--', countText: '暂无评分' }
      return
    }

    loadingSocial.value = true
    socialError.value = ''

    const [postsResult, ratingResult, playerRatingResult] = await Promise.allSettled([
      listCommunityPosts({ pageNum: 1, pageSize: 20, relatedGameId: gameId }),
      getCommunityGameRatingStats(gameId),
      getCommunityGamePlayerRatingStats(gameId)
    ])

    if (postsResult.status === 'fulfilled') {
      discussionPosts.value = postsResult.value.rows || []
    }

    if (ratingResult.status === 'fulfilled') {
      const data = ratingResult.value.data || {}
      const count = toNumber(data.ratingCount)
      gameRatingSummary.value = {
        avgScoreText: formatAvgScore(data.avgScore),
        countText: count ? `${count} 人打分` : '暂无评分'
      }
    }

    if (playerRatingResult.status === 'fulfilled') {
      playerRatingMap.value = buildRatingMap(playerRatingResult.value.data || [])
    }

    if ([postsResult, ratingResult, playerRatingResult].some((item) => item.status === 'rejected')) {
      socialError.value = '部分讨论或评分数据暂未同步'
    }

    loadingSocial.value = false
  }

  const openDiscussionComposer = () => {
    if (!discussionGameId.value) {
      return
    }

    uni.navigateTo({
      url: buildPageUrl(COMMUNITY_PAGE_ROUTES.create, {
        draftType: 'match',
        relatedGameId: discussionGameId.value,
        matchTitle: currentMatch.value?.matchName || '比赛讨论'
      })
    })
  }

  const openDiscussionPost = (postId: string) => {
    if (postId) {
      uni.navigateTo({ url: buildPageUrl(COMMUNITY_PAGE_ROUTES.detail, { postId }) })
    }
  }

  const openGameDiscussion = () => {
    if (!discussionGameId.value) {
      return
    }

    uni.navigateTo({ url: buildPageUrl(COMMUNITY_PAGE_ROUTES.gameDetail, { gameId: discussionGameId.value }) })
  }

  return {
    loadingSocial,
    socialError,
    discussionGameId,
    gameRatingSummary,
    homePlayerRows,
    awayPlayerRows,
    playerPerformanceRows,
    postPreviewRows,
    loadMatchSocial,
    openDiscussionComposer,
    openDiscussionPost,
    openGameDiscussion
  }
}
