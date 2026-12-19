import { listCommunityPosts, type CommunityComment } from '../../../../api/community/post'
import type {
  CommunityGameBoxScorePlayer,
  CommunityGamePlayerHotComment,
  CommunityGamePlayerRatingRecord,
  CommunityGamePlayerRatingStats
} from '../../../../api/community/game'
import { resolveNbaTeamLogoUrl } from '../../team-logo-local'
import { normalizeCommunityAttachments } from '../../../../utils/content'

export interface PlayerRatingSummaryCard {
  label: string
  value: string
}

export interface PlayerRatingHeroTeam {
  name: string
  shortName: string
  scoreText: string
  metaText: string
  logoUrl: string
}

export interface PlayerRatingHeroViewModel {
  badgeText: string
  metaLine: string
  heroImage: string
  heroImageMode: 'aspectFill' | 'aspectFit'
  homeTeam: PlayerRatingHeroTeam
  awayTeam: PlayerRatingHeroTeam
}

export interface PlayerRatingViewModel {
  gameId: string
  playerId: string
  playerName: string
  teamName: string
  avatarUrl: string
  statLine: string
  minutesLabel: string
  ratingText: string
  reviewCountText: string
  myRatingText: string
  summaryCards: PlayerRatingSummaryCard[]
}

export interface PlayerCommentAttachmentRow {
  url: string
  thumbnailUrl: string
  name: string
  type: 'image' | 'video' | 'unknown'
}

export interface PlayerReviewRow {
  reviewId: string
  parentId: string
  authorId: string
  authorName: string
  authorAvatar: string
  timeText: string
  scoreText: string
  scoreValue: number
  content: string
  likeCount: number
  liked: boolean
  replyToName: string
  attachments: PlayerCommentAttachmentRow[]
}

export interface RelatedPostRow {
  postId: string
  title: string
  metaLine: string
}

export interface RatingSnapshotViewModel {
  scoreText: string
  reviewCountText: string
  starText: string
  axisLabels: [string, string, string]
  note: string
  hotCommentTitle: string
  hotCommentText: string
  linePath: string
  areaPath: string
  markerX: number
  markerY: number
}

const CHART_WIDTH = 320
const CHART_TOP = 18
const CHART_BOTTOM = 154
const CHART_SIDE = 18

const NBA_TEAM_NAME_BY_ABBR: Record<string, string> = {
  ATL: '老鹰',
  BOS: '凯尔特人',
  BKN: '篮网',
  CHA: '黄蜂',
  CHI: '公牛',
  CLE: '骑士',
  DAL: '独行侠',
  DEN: '掘金',
  DET: '活塞',
  GSW: '勇士',
  HOU: '火箭',
  IND: '步行者',
  LAC: '快船',
  LAL: '湖人',
  MEM: '灰熊',
  MIA: '热火',
  MIL: '雄鹿',
  MIN: '森林狼',
  NOP: '鹈鹕',
  NYK: '尼克斯',
  OKC: '雷霆',
  ORL: '魔术',
  PHI: '76人',
  PHX: '太阳',
  POR: '开拓者',
  SAC: '国王',
  SAS: '马刺',
  TOR: '猛龙',
  UTA: '爵士',
  WAS: '奇才'
}

const PLAYER_RATING_HERO_IMAGE = 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/match/nba-game-center.jpg'

export const scoreChips = [1, 2, 3, 4, 5]

export const toNumber = (value: unknown) => {
  const next = Number(value ?? 0)
  return Number.isFinite(next) ? next : 0
}

export const toText = (value: unknown, fallback = '') => {
  const text = String(value ?? '').trim()
  return text || fallback
}

export const formatScore = (value: unknown, fallback = '--') => {
  const score = toNumber(value)
  return score > 0 ? score.toFixed(1) : fallback
}

export const formatTimeText = (value: unknown) => {
  const text = toText(value)
  return text ? text.replace('T', ' ').slice(0, 16) : '刚刚'
}

const formatStars = (score: number) => `${'★'.repeat(score)}${'☆'.repeat(Math.max(0, 5 - score))}`

const formatAvatarUrl = (playerId: string, avatarUrl?: string) => {
  if (avatarUrl) {
    return avatarUrl
  }

  return /^\d+$/.test(playerId)
    ? `https://cdn.nba.com/headshots/nba/latest/260x190/${playerId}.png`
    : ''
}

const shortTeamName = (value: string) => value.slice(0, 3).toUpperCase() || 'TEAM'

const normalizeTeamDisplayName = (value: string) => {
  const text = toText(value)
  const upper = text.toUpperCase()
  return NBA_TEAM_NAME_BY_ABBR[upper] || text || '球队'
}

const buildHeroTeam = (name: string, score: number | string, playerCount: number): PlayerRatingHeroTeam => {
  const displayName = normalizeTeamDisplayName(name)
  return {
    name: displayName,
    shortName: shortTeamName(displayName),
    scoreText: String(score ?? '--'),
    metaText: `${playerCount} 名球员已同步`,
    logoUrl: resolveNbaTeamLogoUrl(displayName)
  }
}

export const pickPlayer = (players: CommunityGameBoxScorePlayer[], playerId: string) =>
  players.find((item) => String(item.playerId ?? '') === playerId) || null

export const pickPlayerStats = (rows: CommunityGamePlayerRatingStats[], playerId: string) =>
  rows.find((item) => String(item.playerId ?? '') === playerId) || null

export const pickMyRating = (rows: CommunityGamePlayerRatingRecord[], playerId: string) =>
  rows.find((item) => String(item.playerId ?? '') === playerId) || null

export const buildGameHeroViewModel = (
  players: CommunityGameBoxScorePlayer[],
  playerName: string,
  gameRatingCount: number
): PlayerRatingHeroViewModel => {
  const groups = players.reduce<Array<{ name: string; shortName: string; score: number; playerCount: number }>>((rows, item) => {
    const teamName = toText(item.teamAbbr, '')
    const groupName = teamName || `球队 ${rows.length + 1}`
    const groupShort = teamName ? shortTeamName(teamName) : `T${rows.length + 1}`
    const existing = rows.find((row) => row.shortName === groupShort)

    if (existing) {
      existing.score += toNumber(item.pts)
      existing.playerCount += 1
      return rows
    }

    rows.push({
      name: groupName,
      shortName: groupShort,
      score: toNumber(item.pts),
      playerCount: 1
    })
    return rows
  }, [])

  const teams = groups.length >= 2
    ? groups.slice(0, 2)
    : [players.slice(0, Math.ceil(players.length / 2)), players.slice(Math.ceil(players.length / 2))].map((row, index) => ({
        name: `球队 ${index + 1}`,
        shortName: `T${index + 1}`,
        score: row.reduce((sum, item) => sum + toNumber(item.pts), 0),
        playerCount: row.length
      }))
  const [homeTeam, awayTeam] = teams

  return {
    badgeText: gameRatingCount ? `${gameRatingCount} 人参与本场打分` : '本场球员评分',
    metaLine: playerName ? `${playerName} 的单场评价页` : '比赛评分页',
    heroImage: PLAYER_RATING_HERO_IMAGE,
    heroImageMode: 'aspectFit',
    homeTeam: buildHeroTeam(homeTeam?.name || '主队', homeTeam?.score ?? '--', homeTeam?.playerCount || 0),
    awayTeam: buildHeroTeam(awayTeam?.name || '客队', awayTeam?.score ?? '--', awayTeam?.playerCount || 0)
  }
}

export const buildPlayerViewModel = (
  gameId: string,
  playerId: string,
  boxPlayer: CommunityGameBoxScorePlayer | null,
  playerStats: CommunityGamePlayerRatingStats | null,
  myRating: CommunityGamePlayerRatingRecord | null
): PlayerRatingViewModel | null => {
  if (!boxPlayer && !playerStats) {
    return null
  }

  const playerName =
    toText(boxPlayer?.playerNameZh) ||
    toText(boxPlayer?.playerName) ||
    toText(playerStats?.playerName) ||
    '未知球员'
  const teamName = normalizeTeamDisplayName(toText(boxPlayer?.teamAbbr, '本场球员'))
  const minutes = toText(boxPlayer?.min, '时间待同步')
  const ratingCount = toNumber(playerStats?.ratingCount)
  const myScore = toNumber(myRating?.score)

  return {
    gameId,
    playerId,
    playerName,
    teamName,
    avatarUrl: formatAvatarUrl(playerId, toText(boxPlayer?.avatarUrl)),
    statLine: `${String(boxPlayer?.pts ?? '--')} 分 / ${String(boxPlayer?.reb ?? '--')} 板 / ${String(boxPlayer?.ast ?? '--')} 助`,
    minutesLabel: minutes === '时间待同步' ? minutes : `${minutes} 分钟`,
    ratingText: formatScore(playerStats?.avgScore),
    reviewCountText: ratingCount ? `${ratingCount} 人评价` : '暂无评价',
    myRatingText: myScore ? `${myScore} 星` : '未评分',
    summaryCards: [
      { label: '时间', value: minutes || '--' },
      { label: '得分', value: String(boxPlayer?.pts ?? '--') },
      { label: '篮板', value: String(boxPlayer?.reb ?? '--') },
      { label: '助攻', value: String(boxPlayer?.ast ?? '--') },
      { label: '抢断', value: String(boxPlayer?.stl ?? '--') },
      { label: '盖帽', value: String(boxPlayer?.blk ?? '--') }
    ]
  }
}

export const buildReviewRows = (comments: CommunityComment[]): PlayerReviewRow[] => {
  const rows = comments.map((item) => ({
    reviewId: String(item.commentId ?? ''),
    parentId: String(item.parentId ?? ''),
    authorId: String(item.userId ?? ''),
    authorName: toText(item.nickName, '匿名球迷'),
    authorAvatar: toText(item.avatar),
    timeText: formatTimeText(item.createTime),
    scoreText: '',
    scoreValue: 0,
    content: toText(item.content, '这位球迷没有留下文字评价。'),
    likeCount: toNumber(item.likeCount),
    liked: Boolean(item.liked),
    replyToName: '',
    attachments: normalizeCommunityAttachments(item).map((attachment) => ({
      url: attachment.url,
      thumbnailUrl: attachment.thumbnailUrl,
      name: attachment.name,
      type: attachment.type
    }))
  }))

  const nameMap = rows.reduce<Record<string, string>>((map, item) => {
    map[item.reviewId] = item.authorName
    return map
  }, {})

  return rows.map((item) => ({
    ...item,
    replyToName: item.parentId ? toText(nameMap[item.parentId]) : ''
  }))
}

export const buildRelatedPosts = async (gameId: string): Promise<RelatedPostRow[]> => {
  const response = await listCommunityPosts({ pageNum: 1, pageSize: 3, relatedGameId: gameId })

  return (response.rows || []).map((item) => ({
    postId: String(item.postId),
    title: toText(item.content, '进入这条比赛讨论').slice(0, 40),
    metaLine: `${toText(item.nickName, '匿名球迷')} · ${formatTimeText(item.createTime)} · ${toNumber(item.commentCount)} 条评论`
  }))
}

export const buildSnapshot = (
  playerStats: CommunityGamePlayerRatingStats | null,
  myRating: CommunityGamePlayerRatingRecord | null
): RatingSnapshotViewModel => {
  const avgScore = toNumber(playerStats?.avgScore)
  const reviewCount = toNumber(playerStats?.ratingCount)
  const myScore = toNumber(myRating?.score)
  const hotComment = playerStats?.hotComment as CommunityGamePlayerHotComment | undefined
  const anchor = avgScore > 0 ? avgScore : 6.8
  const myAnchor = myScore > 0 ? myScore * 2 : anchor
  const heat = Math.min(0.8, reviewCount / 80)
  const values = [
    Math.max(4.2, anchor - 1.1 + heat * 0.2),
    Math.max(4.6, anchor - 0.45 + (myAnchor - anchor) * 0.06),
    Math.max(5.1, anchor - 0.18),
    Math.min(9.6, anchor + 0.05),
    Math.min(9.8, anchor + 0.14 + (myAnchor - anchor) * 0.08),
    Math.min(10, anchor)
  ]
  const step = (CHART_WIDTH - CHART_SIDE * 2) / (values.length - 1)
  const points = values.map((item, index) => ({
    x: CHART_SIDE + step * index,
    y: CHART_TOP + ((10 - item) / 10) * (CHART_BOTTOM - CHART_TOP)
  }))
  const linePath = points.reduce((path, point, index) => {
    if (index === 0) {
      return `M ${point.x} ${point.y}`
    }

    const previous = points[index - 1]
    const controlX = (previous.x + point.x) / 2
    return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`
  }, '')
  const lastPoint = points[points.length - 1]

  return {
    scoreText: formatScore(playerStats?.avgScore),
    reviewCountText: reviewCount ? `${reviewCount} 人评价` : '暂无评价',
    starText: formatStars(Math.max(1, Math.min(5, Math.round((avgScore || 6) / 2)))),
    axisLabels: ['声量起点', '当前均值', '赛后快照'],
    note: '趋势感快照，仅用于展示当前评分位置，不代表真实时间走势。',
    hotCommentTitle: hotComment?.authorName ? `${hotComment.authorName} 的一句话` : '社区热评',
    hotCommentText: toText(hotComment?.comment, '还没有形成代表性热评，你可以先给出第一条清晰评价。'),
    linePath,
    areaPath: `${linePath} L ${lastPoint.x} ${CHART_BOTTOM} L ${points[0].x} ${CHART_BOTTOM} Z`,
    markerX: lastPoint.x,
    markerY: lastPoint.y
  }
}
