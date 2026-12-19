import { ref } from 'vue'
import {
  getBasketballMatch,
  getBasketballTeam,
  listBasketballPlayerStats,
  listBasketballPlayers
} from '../../../api/basketball'
import { getCommunityGameBoxScore, type CommunityGameBoxScorePlayer } from '../../../api/community/game'
import { resolveErrorMessage } from '../../../utils/format'
import {
  buildPlayerMap,
  buildTeamMap,
  normalizeBasketballMatch,
  normalizeBasketballStat,
  normalizeBasketballTeam,
  type NormalizedBasketballMatch,
  type NormalizedBasketballStat,
  type NormalizedBasketballTeam
} from '../../../utils/basketball'
import {
  buildBasketballSourceSummary,
  ensureBasketballRealtimeData,
  extractBasketballResponseSourceMeta
} from '../../../utils/basketball/realtime'
import { formatNbaScheduleDateLabel, type NbaScheduleWindowMode } from '../nba-schedule-fallback.js'
import { resolveNbaTeamId, resolveNbaTeamLogoUrl } from '../team-logo-local'

const MATCH_PLAYER_PAGE_SIZE = 60
const MATCH_STATS_PAGE_SIZE = 100
const emptyPageResult = { code: 200, rows: [], total: 0 }

interface MatchDetailQuery {
  matchId?: string
  source?: string
  gameId?: string
  homeTeamName?: string
  awayTeamName?: string
  homeScore?: string
  awayScore?: string
  status?: string
  statusLabel?: string
  gameTime?: string
  scheduleMode?: NbaScheduleWindowMode | string
  scheduleDate?: string
}

type MatchSource = 'local' | 'nba'

const sortStats = (stats: NormalizedBasketballStat[]) =>
  [...stats].sort((left, right) => Number(right.points) - Number(left.points))

const toStableIdPart = (value: unknown) =>
  String(value || 'unknown').replace(/[^A-Za-z0-9_-]/g, '-')

const decodeQueryText = (value: unknown) => {
  const rawText = String(value || '').trim()
  if (!rawText) {
    return ''
  }

  try {
    return decodeURIComponent(rawText)
  } catch {
    return rawText
  }
}

const normalizeMatchDetailQuery = (query: MatchDetailQuery): MatchDetailQuery => ({
  matchId: String(query.matchId || '').trim(),
  source: String(query.source || '').trim(),
  gameId: String(query.gameId || '').trim(),
  homeTeamName: decodeQueryText(query.homeTeamName),
  awayTeamName: decodeQueryText(query.awayTeamName),
  homeScore: String(query.homeScore || '').trim(),
  awayScore: String(query.awayScore || '').trim(),
  status: String(query.status || '').trim(),
  statusLabel: decodeQueryText(query.statusLabel),
  gameTime: decodeQueryText(query.gameTime),
  scheduleMode: decodeQueryText(query.scheduleMode),
  scheduleDate: decodeQueryText(query.scheduleDate)
})

const isValidNbaScheduleDate = (value?: string) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))

const resolveNbaScheduleMode = (mode?: string): NbaScheduleWindowMode => {
  if (mode === 'next') {
    return 'next'
  }

  if (mode === 'none') {
    return 'none'
  }

  return 'today'
}

const buildNbaScheduleLabel = (mode: NbaScheduleWindowMode, status: string, scheduleDate?: string) => {
  const dateLabel = isValidNbaScheduleDate(scheduleDate) ? formatNbaScheduleDateLabel(String(scheduleDate)) : ''

  if (mode === 'next') {
    return dateLabel ? `${dateLabel} 下一比赛日` : 'NBA 下一比赛日'
  }

  if (status === '1' || status === '2') {
    return 'NBA 今日赛程'
  }

  if (mode === 'none') {
    return 'NBA 赛程'
  }

  return 'NBA 今日赛程'
}

const buildNbaDisplayTime = (query: MatchDetailQuery | null, mode: NbaScheduleWindowMode, status: string) => {
  const gameTime = String(query?.gameTime || '待定时间')
  const dateLabel = isValidNbaScheduleDate(query?.scheduleDate) ? formatNbaScheduleDateLabel(String(query?.scheduleDate)) : ''

  if (status === '1' || !dateLabel || mode !== 'next') {
    return gameTime
  }

  return `${dateLabel} ${gameTime}`
}

const buildNbaDescription = (mode: NbaScheduleWindowMode, status: string, scheduleLabel: string) => {
  if (status === '1') {
    return '已接入 NBA 实时比赛详情，可继续查看球员箱分同步结果。'
  }

  if (mode === 'next' && status === '2') {
    return `当前展示的是${scheduleLabel}结果页，可查看最终比分与球员箱分同步结果。`
  }

  if (mode === 'next') {
    return `当前展示的是${scheduleLabel}预告，可先查看对阵信息，开赛后会继续同步球员箱分。`
  }

  if (status === '2') {
    return '比赛已结束，可查看最终比分与球员箱分同步结果。'
  }

  if (status === '0') {
    return '已接入 NBA 今日赛程详情，可先查看对阵信息，开赛后会继续同步球员箱分。'
  }

  return '已接入 NBA 赛程卡片回退详情，可继续查看球员箱分同步结果。'
}

const buildNbaVenueLabel = (mode: NbaScheduleWindowMode, status: string) => {
  if (mode === 'next') {
    return 'NBA 下一比赛日'
  }

  if (status === '1' || status === '2') {
    return 'NBA 今日赛程'
  }

  return 'NBA 今日赛程'
}

const resolveNbaPlayerAvatarUrl = (player: CommunityGameBoxScorePlayer) => {
  if (player.avatarUrl) {
    return String(player.avatarUrl)
  }

  const playerId = String(player.playerId || '')
  return /^\d+$/.test(playerId)
    ? `https://cdn.nba.com/headshots/nba/latest/1040x760/${playerId}.png`
    : ''
}

const resolveNbaStatus = (status?: string, statusLabel?: string) => {
  if (status === 'live' || status === '1') {
    return { status: '1', statusLabel: statusLabel || '进行中' }
  }

  if (status === 'upcoming' || status === '0' || status === 'scheduled') {
    return { status: '0', statusLabel: statusLabel || '未开始' }
  }

  return { status: '2', statusLabel: statusLabel || '已结束' }
}

const normalizeNbaTeam = (
  teamName: string,
  teamLogo: string,
  teamColor: string,
  scheduleLabel: string,
  description: string
): NormalizedBasketballTeam => ({
  teamId: '',
  teamName,
  teamLogo,
  teamColor,
  homeVenue: scheduleLabel,
  description: `${teamName} ${description}`,
  statusLabel: 'NBA 联盟',
  remark: '由 NBA 赛程与 boxscore 数据生成'
})

const normalizeNbaStat = (
  gameId: string,
  player: CommunityGameBoxScorePlayer,
  homeTeamId: string,
  awayTeamId: string,
  homeTeamName: string,
  awayTeamName: string
): NormalizedBasketballStat => {
  const teamId = String(player.teamId ?? '')
  const playerId = String(player.playerId || '')
  const teamName =
    teamId === homeTeamId ? homeTeamName : teamId === awayTeamId ? awayTeamName : String(player.teamAbbr || 'NBA')

  return {
    statId: `${gameId}-${playerId || toStableIdPart(player.playerName)}`,
    playerId,
    playerName: String(player.playerNameZh || player.playerName || '球员'),
    avatarUrl: resolveNbaPlayerAvatarUrl(player),
    teamId,
    teamName,
    minutesPlayed: String(player.min || '0'),
    points: String(player.pts ?? '0'),
    rebounds: String(player.reb ?? '0'),
    assists: String(player.ast ?? '0'),
    steals: String(player.stl ?? '0'),
    blocks: String(player.blk ?? '0'),
    plusMinus: '0',
    shotLine: '--',
    threeLine: '--',
    ftLine: '--'
  }
}

export const useMatchDetailPage = () => {
  const matchId = ref('')
  const matchSource = ref<MatchSource>('local')
  const nbaQuery = ref<MatchDetailQuery | null>(null)
  const dataFreshnessSummary = ref('')
  const realtimeWarning = ref('')
  const currentMatch = ref<NormalizedBasketballMatch | null>(null)
  const currentHomeTeam = ref<NormalizedBasketballTeam | null>(null)
  const currentAwayTeam = ref<NormalizedBasketballTeam | null>(null)
  const homeStats = ref<NormalizedBasketballStat[]>([])
  const awayStats = ref<NormalizedBasketballStat[]>([])
  const loading = ref(false)
  const errorMessage = ref('')

  const setPageQuery = (query: MatchDetailQuery) => {
    const normalizedQuery = normalizeMatchDetailQuery(query)
    matchSource.value = normalizedQuery.source === 'nba' ? 'nba' : 'local'
    matchId.value = normalizedQuery.matchId || ''
    nbaQuery.value = matchSource.value === 'nba' ? normalizedQuery : null
  }

  const resetState = () => {
    currentMatch.value = null
    currentHomeTeam.value = null
    currentAwayTeam.value = null
    homeStats.value = []
    awayStats.value = []
  }

  const mergeMatchDescription = (description: string, extraNote: string) => {
    const trimmedDescription = String(description || '').trim()
    const trimmedNote = String(extraNote || '').trim()
    if (!trimmedNote) {
      return trimmedDescription
    }
    if (!trimmedDescription) {
      return trimmedNote
    }
    if (trimmedDescription.includes(trimmedNote)) {
      return trimmedDescription
    }
    return `${trimmedDescription} · ${trimmedNote}`
  }

  const loadNbaMatchDetail = async () => {
    const gameId = String(nbaQuery.value?.gameId || '').trim()
    const homeTeamName = String(nbaQuery.value?.homeTeamName || '主队')
    const awayTeamName = String(nbaQuery.value?.awayTeamName || '客队')

    if (!gameId) {
      resetState()
      errorMessage.value = '缺少 NBA 比赛标识'
      return
    }

    const { status, statusLabel } = resolveNbaStatus(nbaQuery.value?.status, nbaQuery.value?.statusLabel)
    const scheduleMode = resolveNbaScheduleMode(String(nbaQuery.value?.scheduleMode || 'today'))
    const scheduleLabel = buildNbaScheduleLabel(scheduleMode, status, nbaQuery.value?.scheduleDate)
    const displayTime = buildNbaDisplayTime(nbaQuery.value, scheduleMode, status)
    const venue = buildNbaVenueLabel(scheduleMode, status)
    const description = buildNbaDescription(scheduleMode, status, scheduleLabel)
    const homeTeamId = resolveNbaTeamId(homeTeamName)
    const awayTeamId = resolveNbaTeamId(awayTeamName)
    const homeLogo = resolveNbaTeamLogoUrl(homeTeamName)
    const awayLogo = resolveNbaTeamLogoUrl(awayTeamName)

    currentMatch.value = {
      matchId: gameId,
      matchName: `${homeTeamName} vs ${awayTeamName}`,
      displayTime,
      venue,
      homeTeamId: '',
      awayTeamId: '',
      homeTeamName,
      awayTeamName,
      homeScore: String(nbaQuery.value?.homeScore || '--'),
      awayScore: String(nbaQuery.value?.awayScore || '--'),
      status,
      statusLabel,
      matchType: scheduleMode === 'next' && status === '0' ? 'NBA 预告' : 'NBA 对决',
      season: scheduleLabel,
      description,
      coverImg: ''
    }
    currentHomeTeam.value = normalizeNbaTeam(homeTeamName, homeLogo, '#3251c5', scheduleLabel, description)
    currentAwayTeam.value = normalizeNbaTeam(awayTeamName, awayLogo, '#f97316', scheduleLabel, description)

    const normalizedStats = await getCommunityGameBoxScore(gameId)
      .then((response) =>
        (response.data?.players || []).map((player) =>
          normalizeNbaStat(gameId, player, homeTeamId, awayTeamId, homeTeamName, awayTeamName)
        )
      )
      .catch(() => [])

    homeStats.value = sortStats(normalizedStats.filter((stat) => stat.teamId === homeTeamId))
    awayStats.value = sortStats(normalizedStats.filter((stat) => stat.teamId === awayTeamId))
  }

  const loadLocalMatchDetail = async () => {
    if (!matchId.value) {
      resetState()
      errorMessage.value = '缺少比赛标识'
      return
    }

    const matchResponse = await getBasketballMatch(matchId.value)
    const rawMatch = matchResponse.data || {}
    const matchSourceNote = buildBasketballSourceSummary(extractBasketballResponseSourceMeta(matchResponse))
    const pageRealtimeNote = realtimeWarning.value || dataFreshnessSummary.value

    const teamTasks = [rawMatch.homeTeamId, rawMatch.awayTeamId]
      .filter(Boolean)
      .map((teamId) => getBasketballTeam(teamId as string | number))
    const teamResponses = await Promise.all(teamTasks)
    const rawTeams = teamResponses.map((item) => item.data || {})
    const teamMap = buildTeamMap(rawTeams)

    const normalizedMatch = normalizeBasketballMatch(rawMatch, teamMap)
    currentMatch.value = {
      ...normalizedMatch,
      description: mergeMatchDescription(
        normalizedMatch.description,
        matchSourceNote || pageRealtimeNote
      )
    }

    const rawHomeTeam = rawTeams.find((team) => String(team.teamId ?? '') === normalizedMatch.homeTeamId)
    const rawAwayTeam = rawTeams.find((team) => String(team.teamId ?? '') === normalizedMatch.awayTeamId)
    currentHomeTeam.value = rawHomeTeam ? normalizeBasketballTeam(rawHomeTeam) : null
    currentAwayTeam.value = rawAwayTeam ? normalizeBasketballTeam(rawAwayTeam) : null

    const [statsResponse, homePlayersResponse, awayPlayersResponse] = await Promise.all([
      listBasketballPlayerStats({
        pageNum: 1,
        pageSize: MATCH_STATS_PAGE_SIZE,
        matchId: matchId.value
      }),
      rawMatch.homeTeamId
        ? listBasketballPlayers({
            pageNum: 1,
            pageSize: MATCH_PLAYER_PAGE_SIZE,
            teamId: rawMatch.homeTeamId
          })
        : Promise.resolve(emptyPageResult),
      rawMatch.awayTeamId
        ? listBasketballPlayers({
            pageNum: 1,
            pageSize: MATCH_PLAYER_PAGE_SIZE,
            teamId: rawMatch.awayTeamId
          })
        : Promise.resolve(emptyPageResult)
    ])

    const playerMap = buildPlayerMap(
      [...(homePlayersResponse.rows || []), ...(awayPlayersResponse.rows || [])],
      teamMap
    )
    const normalizedStats = (statsResponse.rows || []).map((stat) => normalizeBasketballStat(stat, playerMap))

    homeStats.value = sortStats(normalizedStats.filter((stat) => stat.teamId === normalizedMatch.homeTeamId))
    awayStats.value = sortStats(normalizedStats.filter((stat) => stat.teamId === normalizedMatch.awayTeamId))
  }

  const loadMatchDetail = async () => {
    loading.value = true
    errorMessage.value = ''
    dataFreshnessSummary.value = ''
    realtimeWarning.value = ''

    try {
      if (matchSource.value === 'nba') {
        await loadNbaMatchDetail()
      } else {
        try {
          const realtimeResult = await ensureBasketballRealtimeData({
            staleHours: 12,
            autoSyncIfStale: true
          })
          dataFreshnessSummary.value = realtimeResult.freshnessSummary
          realtimeWarning.value = realtimeResult.warningMessage
        } catch (error) {
          realtimeWarning.value = resolveErrorMessage(error, '比赛实时校验失败，已展示当前快照。')
        }
        await loadLocalMatchDetail()
      }
    } catch (error) {
      resetState()
      errorMessage.value = resolveErrorMessage(error, '比赛详情加载失败')
    } finally {
      loading.value = false
    }
  }

  return {
    matchSource,
    currentMatch,
    currentHomeTeam,
    currentAwayTeam,
    homeStats,
    awayStats,
    dataFreshnessSummary,
    realtimeWarning,
    loading,
    errorMessage,
    setPageQuery,
    loadMatchDetail
  }
}
