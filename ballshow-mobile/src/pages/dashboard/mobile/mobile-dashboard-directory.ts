import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  MARKET_PAGE_ROUTES
} from '../../../utils/pageRoutes.js'
import type {
  DashboardHotPlayer,
  DashboardRecentActivity,
  DashboardTradeTrendPoint,
  DashboardTrendPoint,
  NbaScheduleMatch,
  NbaSpotlightsPayload,
  NbaStandingsPayload
} from '../../../api/dashboard.js'
import type {
  MobileDashboardKpiCard,
  MobileDashboardMetricItem,
  MobileDashboardPageModel,
  MobileDashboardQuickAction,
  MobileDashboardRange,
  MobileDashboardRangeOption,
  MobileDashboardTrendBoard,
  MobileDashboardTrendPoint
} from './mobile-dashboard-types.js'

export interface MobileDashboardPayload {
  standings?: NbaStandingsPayload | null
  spotlights?: NbaSpotlightsPayload | null
  hotPlayers?: DashboardHotPlayer[]
  recentActivities?: DashboardRecentActivity[]
  schedule?: NbaScheduleMatch[]
  reidTrend?: DashboardTrendPoint[]
  tradeTrend?: DashboardTradeTrendPoint[]
}

const RANGE_OPTIONS: MobileDashboardRangeOption[] = [
  { key: '7d', label: '7 日' },
  { key: '30d', label: '30 日' }
]


const QUICK_ACTIONS: MobileDashboardQuickAction[] = [
  { key: 'reid', title: 'ReID 检索', desc: '直接进入视频检索入口', url: AI_PAGE_ROUTES.reid },
  {
    key: 'leaderboard',
    title: '统计排行榜',
    desc: '查看球员数据榜单',
    url: BASKETBALL_PAGE_ROUTES.statsLeaderboard
  },
  { key: 'market', title: '球鞋市场', desc: '切到移动端交易场景', url: MARKET_PAGE_ROUTES.center },
  {
    key: 'community',
    title: '社区讨论',
    desc: '回到比赛讨论与内容流',
    url: COMMUNITY_PAGE_ROUTES.center
  }
]

export const parseMobileDashboardOptions = (
  options: Record<string, string | undefined> = {}
): { range: MobileDashboardRange } => ({
  range: options.range === '30d' ? '30d' : '7d'
})

const formatTrendDelta = (points: MobileDashboardTrendPoint[]) => {
  const start = points[0]?.value || 0
  const end = points[points.length - 1]?.value || 0
  const delta = end - start
  const percent = start > 0 ? (delta / start) * 100 : 0
  return `${delta >= 0 ? '+' : ''}${percent.toFixed(1)}%`
}

const toNumber = (value: unknown, fallback = 0) => {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : fallback
}

const pickText = (...values: unknown[]) => {
  for (const value of values) {
    if (value !== null && value !== undefined && String(value).trim() !== '') {
      return String(value).trim()
    }
  }
  return ''
}

const formatSeasonRecord = (team?: { wins?: unknown; losses?: unknown }) => {
  const wins = pickText(team?.wins, '--')
  const losses = pickText(team?.losses, '--')
  return `${wins}-${losses}`
}

const buildKpiCards = (payload: MobileDashboardPayload): MobileDashboardKpiCard[] => {
  const hotCount = Array.isArray(payload.hotPlayers) ? payload.hotPlayers.length : 0
  const scheduleCount = Array.isArray(payload.schedule) ? payload.schedule.length : 0
  const activityCount = Array.isArray(payload.recentActivities) ? payload.recentActivities.length : 0
  const season = pickText(payload.standings?.season, '当前赛季')

  return [
    { key: 'hot-players', label: '热点球员', value: String(hotCount), delta: hotCount > 0 ? '真实数据' : '待接入', note: '来自站内热点接口', tone: 'blue' },
    { key: 'schedule-count', label: '今日赛程', value: String(scheduleCount), delta: scheduleCount > 0 ? '真实数据' : '待接入', note: '来自 NBA 赛程接口', tone: 'amber' },
    { key: 'activity-count', label: '最近动态', value: String(activityCount), delta: activityCount > 0 ? '真实数据' : '待接入', note: '来自站内动态接口', tone: 'rose' },
    { key: 'season', label: '当前赛季', value: season, delta: '真实数据', note: '来自 NBA 榜单接口', tone: 'emerald' }
  ]
}

const mapReidTrendPoints = (points: DashboardTrendPoint[] | undefined) => {
  if (!Array.isArray(points) || points.length === 0) {
    return []
  }
  return points.map((item, index) => ({
    label: pickText(item?.date, `D${index + 1}`),
    value: toNumber(item?.successCount, toNumber(item?.count, 0))
  }))
}

const mapTradeTrendPoints = (points: DashboardTradeTrendPoint[] | undefined) => {
  if (!Array.isArray(points) || points.length === 0) {
    return []
  }
  return points.map((item, index) => ({
    label: pickText(item?.date, `D${index + 1}`),
    value: toNumber(item?.tradeCount, 0)
  }))
}

const mapScheduleSummary = (matches: NbaScheduleMatch[] | undefined) => {
  if (!Array.isArray(matches) || matches.length === 0) {
    return [
      { label: '进行中', value: '--', hint: '真实赛程暂未返回' },
      { label: '待开赛', value: '--', hint: '真实赛程暂未返回' },
      { label: '已结束', value: '--', hint: '真实赛程暂未返回' }
    ]
  }
  const liveCount = matches.filter((item) => /live|progress|q|half|进行/i.test(pickText(item?.status))).length
  const doneCount = matches.filter((item) => /final|done|结束/i.test(pickText(item?.status))).length
  const upcomingCount = Math.max(matches.length - liveCount - doneCount, 0)
  return [
    { label: '进行中', value: `${liveCount} 场`, hint: '来自真实赛程接口' },
    { label: '待开赛', value: `${upcomingCount} 场`, hint: '根据当前赛程状态统计' },
    { label: '已结束', value: `${doneCount} 场`, hint: '当日已完赛场次' }
  ]
}

const mapMatches = (matches: NbaScheduleMatch[] | undefined) => {
  if (!Array.isArray(matches) || matches.length === 0) {
    return []
  }
  return matches.slice(0, 3).map((item, index) => ({
    matchId: pickText(item?.gameId, item?.id, `match-${index + 1}`),
    matchup: `${pickText(item?.homeTeamName, item?.homeTeam, '主队')} vs ${pickText(item?.awayTeamName, item?.awayTeam, '客队')}`,
    league: 'NBA',
    venue: '实时赛程',
    kickoff: pickText(item?.gameTime, item?.startTime, item?.time, '--'),
    focus: `比分 ${pickText(item?.homeScore, 0)} - ${pickText(item?.awayScore, 0)}，状态 ${pickText(item?.status, '待更新')}`,
    statusLabel: pickText(item?.status, '待定'),
    statusTone: (/final|done|结束/i.test(pickText(item?.status)) ? 'done' : /live|progress|q|half|进行/i.test(pickText(item?.status)) ? 'live' : 'upcoming') as 'done' | 'live' | 'upcoming'
  }))
}

const mapHotPlayers = (hotPlayers: DashboardHotPlayer[] | undefined, spotlights?: NbaSpotlightsPayload | null) => {
  if (Array.isArray(hotPlayers) && hotPlayers.length > 0) {
    return hotPlayers.slice(0, 3).map((item) => ({
      playerId: pickText(item?.playerId),
      name: pickText(item?.playerName, '未知球员'),
      position: '站内热点',
      team: pickText(item?.teamName, '球队待同步'),
      heat: String(toNumber(item?.searchCount, 0)),
      insight: `近期待检索热度 ${toNumber(item?.searchCount, 0)} 次，当前归属 ${pickText(item?.teamName, '待同步')}`,
      tags: ['真实热度', '同步主数据']
    }))
  }
  const spotlightPlayers = Array.isArray(spotlights?.hot_players) ? spotlights.hot_players : []
  if (spotlightPlayers.length > 0) {
    return spotlightPlayers.slice(0, 3).map((item) => ({
      playerId: pickText(item?.player_id),
      name: pickText(item?.player_name, '未知球员'),
      position: 'NBA 热点',
      team: pickText(item?.team_abbr, 'NBA'),
      heat: `${toNumber(item?.pts, 0).toFixed(1)}`,
      insight: `外部热点数据：${toNumber(item?.pts, 0).toFixed(1)} 分 / ${toNumber(item?.reb, 0).toFixed(1)} 板 / ${toNumber(item?.ast, 0).toFixed(1)} 助`,
      tags: ['真实外部源', '得分热点']
    }))
  }
  return []
}

const mapRecentActivities = (activities: DashboardRecentActivity[] | undefined) => {
  if (!Array.isArray(activities) || activities.length === 0) {
    return []
  }
  return activities.slice(0, 4).map((item, index) => ({
    id: `activity-${index + 1}`,
    title: pickText(item?.content, '系统动态'),
    summary: item?.type === 'reid' ? '来自真实站内检索动态。' : '来自真实站内内容动态。',
    time: pickText(item?.time, '刚刚'),
    tone: (item?.type === 'reid' ? 'warn' : 'primary') as 'warn' | 'primary' | 'neutral'
  }))
}

const mapHeroMetrics = (
  matches: NbaScheduleMatch[] | undefined,
  standings?: NbaStandingsPayload | null,
  reidPoints?: MobileDashboardTrendPoint[],
  tradePoints?: MobileDashboardTrendPoint[]
) => {
  const matchCount = Array.isArray(matches) ? matches.length : 0
  const leader = standings?.west?.[0] || standings?.east?.[0]
  const hasReidTrend = Array.isArray(reidPoints) && reidPoints.length > 0
  const hasTradeTrend = Array.isArray(tradePoints) && tradePoints.length > 0
  return [
    { label: 'ReID 命中', value: hasReidTrend ? `${reidPoints[reidPoints.length - 1]?.value || 0}%` : '--', hint: hasReidTrend ? '真实趋势接口' : '趋势数据暂未返回' },
    { label: '交易热度', value: hasTradeTrend ? `${tradePoints[tradePoints.length - 1]?.value || 0}` : '--', hint: hasTradeTrend ? '真实交易趋势接口' : '趋势数据暂未返回' },
    { label: '今日赛程', value: matchCount > 0 ? `${matchCount} 场` : '--', hint: leader ? `榜首 ${pickText(leader.team_name, leader.team_city, 'NBA')}` : '真实赛程接口' }
  ]
}

const mapHeroSignals = (matches: NbaScheduleMatch[] | undefined, standings?: NbaStandingsPayload | null) => {
  const leader = standings?.west?.[0] || standings?.east?.[0]
  const season = pickText(standings?.season, '--')
  const liveCount = Array.isArray(matches)
    ? matches.filter((item) => /live|progress|q|half|进行/i.test(pickText(item?.status))).length
    : 0
  return [
    { label: '赛季', value: season, tone: 'emerald' as const },
    { label: '进行中', value: Array.isArray(matches) ? `${liveCount} 场` : '--', tone: 'blue' as const },
    { label: '榜首', value: pickText(leader?.team_name, leader?.team_city, '--'), tone: 'amber' as const }
  ]
}

const mapTeamDistribution = (standings?: NbaStandingsPayload | null) => {
  const teams = [...(standings?.east || []), ...(standings?.west || [])].slice(0, 4)
  if (teams.length === 0) {
    return []
  }
  const totalWins = teams.reduce((sum, item) => sum + Math.max(toNumber(item?.wins, 0), 0), 0) || 1
  return teams.map((item) => {
    const wins = toNumber(item?.wins, 0)
    const share = Math.max(1, Math.round((wins / totalWins) * 100))
    return {
      label: pickText(item?.team_name, item?.team_city, 'NBA Team'),
      value: `${share}%`,
      share,
      hint: `战绩 ${formatSeasonRecord(item)} | ${pickText(item?.streak, '走势待更新')}`
    }
  })
}

const mapRegionDistribution = (hotPlayers: DashboardHotPlayer[] | undefined, standings?: NbaStandingsPayload | null) => {
  if (Array.isArray(hotPlayers) && hotPlayers.length > 0) {
    const totalHeat = hotPlayers.slice(0, 4).reduce((sum, item) => sum + Math.max(toNumber(item?.searchCount, 0), 0), 0) || 1
    return hotPlayers.slice(0, 4).map((item) => {
      const heat = Math.max(toNumber(item?.searchCount, 0), 0)
      const share = Math.max(1, Math.round((heat / totalHeat) * 100))
      return {
        label: pickText(item?.teamName, item?.playerName, '站内热点'),
        value: `${share}%`,
        share,
        hint: `${pickText(item?.playerName, '球员')} 热度 ${heat}`
      }
    })
  }
  return []
}

const createTrendBoard = (
  title: string,
  headline: string,
  hint: string,
  tone: MobileDashboardTrendBoard['tone'],
  points: MobileDashboardTrendPoint[],
  unit: string
): MobileDashboardTrendBoard => ({
  title,
  headline,
  value: points.length > 0 ? `${points[points.length - 1]?.value || 0}${unit}` : '--',
  delta: points.length > 1 ? formatTrendDelta(points) : '--',
  hint,
  tone,
  points
})

export const buildMobileDashboardPage = (
  range: MobileDashboardRange,
  payload: MobileDashboardPayload = {}
): MobileDashboardPageModel => {
  const reidPoints = mapReidTrendPoints(payload.reidTrend)
  const tradePoints = mapTradeTrendPoints(payload.tradeTrend)
  const matches = mapMatches(payload.schedule)
  const scheduleSummary = mapScheduleSummary(payload.schedule)
  const hotPlayers = mapHotPlayers(payload.hotPlayers, payload.spotlights)
  const recentActivities = mapRecentActivities(payload.recentActivities)
  const teamDistribution = mapTeamDistribution(payload.standings)
  const regionDistribution = mapRegionDistribution(payload.hotPlayers, payload.standings)

  return {
    rangeOptions: RANGE_OPTIONS,
    heroMetrics: mapHeroMetrics(payload.schedule, payload.standings, reidPoints, tradePoints),
    heroSignals: mapHeroSignals(payload.schedule, payload.standings),
    kpiCards: buildKpiCards(payload),
    quickActions: QUICK_ACTIONS,
    reidTrendBoard: createTrendBoard(
      'ReID 趋势',
      '识别命中与纠偏效率',
      '改为真实趋势接口驱动，移动端只保留判断所需指标。',
      'cyan',
      reidPoints,
      '%'
    ),
    tradeTrendBoard: createTrendBoard(
      '球鞋交易趋势',
      '挂单热度与成交预期',
      '改为真实交易趋势接口驱动，避免继续显示固定样例。',
      'amber',
      tradePoints,
      ''
    ),
    scheduleSummary,
    matches,
    hotPlayers,
    recentActivities,
    regionDistribution,
    teamDistribution
  }
}
