import type {
  BasketballHeatmap,
  BasketballMatch,
  BasketballPlayer,
  BasketballPlayerStat,
  BasketballSeasonAverage,
  BasketballTeam
} from '../../api/basketball.js'
import { formatDateTime } from '../format.js'
import { resolveBasketballPlayerAvatarUrl } from './avatar.js'
import type {
  NormalizedBasketballHeatmap,
  NormalizedBasketballMatch,
  NormalizedBasketballPlayer,
  NormalizedBasketballSeasonAverage,
  NormalizedBasketballStat,
  NormalizedBasketballTeam
} from './types.js'

const playerPositionLabelMap: Record<string, string> = {
  PG: '控球后卫',
  SG: '得分后卫',
  SF: '小前锋',
  PF: '大前锋',
  C: '中锋',
  G: '后卫',
  F: '前锋'
}

const matchStatusLabelMap: Record<string, string> = {
  '0': '未开始',
  '1': '进行中',
  '2': '已结束'
}

const teamStatusLabelMap: Record<string, string> = {
  '0': '正常',
  '1': '停用'
}

const playerStatusLabelMap: Record<string, string> = {
  '0': '现役',
  '1': '离队'
}

const toText = (value: unknown, fallback: string) => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

const toStatValue = (value: unknown, fallback = '0.0') => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

const toPercentValue = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return '0%'
  }

  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) {
    return '0%'
  }

  const percentValue = numericValue <= 1 ? numericValue * 100 : numericValue
  return `${percentValue.toFixed(1)}%`
}

export const createTodayMatchDate = () => formatMatchDateInput(new Date())

export const formatMatchDateInput = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const shiftMatchDate = (currentDate: string, offset: number) => {
  const nextDate = new Date(`${currentDate}T00:00:00`)
  nextDate.setDate(nextDate.getDate() + offset)
  return formatMatchDateInput(nextDate)
}

export const buildTeamMap = (teams: BasketballTeam[]) =>
  teams.reduce<Record<string, string>>((map, team) => {
    const teamId = String(team.teamId ?? '')
    if (teamId) {
      map[teamId] = team.teamName || `球队 #${teamId}`
    }
    return map
  }, {})

export const buildPlayerMap = (
  players: BasketballPlayer[],
  teamMap: Record<string, string>
) =>
  players.reduce<Record<string, NormalizedBasketballPlayer>>((map, player) => {
    const normalized = normalizeBasketballPlayer(player, teamMap)
    if (normalized.playerId) {
      map[normalized.playerId] = normalized
    }
    return map
  }, {})

export const normalizeBasketballPlayer = (
  player: BasketballPlayer,
  teamMap: Record<string, string>
): NormalizedBasketballPlayer => {
  const teamId = String(player.teamId ?? '')
  const rawPosition = toText(player.position, '未知位置').toUpperCase()

  return {
    playerId: String(player.playerId ?? ''),
    externalPlayerId: String(player.externalPlayerId ?? ''),
    playerName: toText(player.playerName, '未命名球员'),
    teamId,
    teamName: teamMap[teamId] || '未分配球队',
    jerseyNumber: toText(player.jerseyNumber, '--'),
    positionLabel: playerPositionLabelMap[rawPosition] || rawPosition,
    heightLabel: player.height ? `${player.height} cm` : '未知身高',
    weightLabel: player.weight ? `${player.weight} kg` : '未知体重',
    avatarUrl: resolveBasketballPlayerAvatarUrl({
      playerId: String(player.externalPlayerId ?? player.playerId ?? ''),
      playerName: toText(player.playerName, '未命名球员'),
      avatarUrl: toText(player.avatarUrl, '')
    }),
    statusLabel: playerStatusLabelMap[toText(player.status, '0')] || '未知状态',
    remark: toText(player.remark, '暂无补充说明')
  }
}

export const normalizeBasketballTeam = (team: BasketballTeam): NormalizedBasketballTeam => ({
  teamId: String(team.teamId ?? ''),
  teamName: toText(team.teamName, '未命名球队'),
  teamLogo: toText(team.teamLogo, ''),
  teamColor: toText(team.teamColor, '#1d4ed8'),
  homeVenue: toText(team.homeVenue, '暂无主场信息'),
  description: toText(team.description, '暂无球队简介'),
  statusLabel: teamStatusLabelMap[toText(team.status, '0')] || '未知状态',
  remark: toText(team.remark, '暂无备注')
})

export const normalizeBasketballMatch = (
  match: BasketballMatch,
  teamMap: Record<string, string>
): NormalizedBasketballMatch => {
  const homeTeamId = String(match.homeTeamId ?? '')
  const awayTeamId = String(match.awayTeamId ?? '')

  return {
    matchId: String(match.matchId ?? ''),
    matchName: toText(match.matchName, '未命名比赛'),
    displayTime: formatDateTime(match.matchDate, '待定时间'),
    venue: toText(match.venue, '场地待定'),
    homeTeamId,
    awayTeamId,
    homeTeamName: teamMap[homeTeamId] || `主队 #${homeTeamId || '--'}`,
    awayTeamName: teamMap[awayTeamId] || `客队 #${awayTeamId || '--'}`,
    homeScore: toText(match.homeScore, '--'),
    awayScore: toText(match.awayScore, '--'),
    status: toText(match.status, '0'),
    statusLabel: matchStatusLabelMap[toText(match.status, '0')] || '未知状态',
    matchType: toText(match.matchType, '常规比赛'),
    season: toText(match.season, '未标记赛季'),
    description: toText(match.description, '暂无比赛描述'),
    coverImg: toText(match.coverImg, '')
  }
}

export const normalizeBasketballSeasonAverage = (
  item: BasketballSeasonAverage
): NormalizedBasketballSeasonAverage => ({
  season: toText(item.season, '未知赛季'),
  games: toText(item.games, '0'),
  avgPoints: toStatValue(item.avgPoints),
  avgRebounds: toStatValue(item.avgRebounds),
  avgAssists: toStatValue(item.avgAssists),
  avgSteals: toStatValue(item.avgSteals),
  avgBlocks: toStatValue(item.avgBlocks),
  avgTurnovers: toStatValue(item.avgTurnovers),
  avgMinutes: toStatValue(item.avgMinutes),
  fgPct: toPercentValue(item.fgPct),
  threePct: toPercentValue(item.threePct),
  ftPct: toPercentValue(item.ftPct)
})

export const normalizeBasketballHeatmap = (heatmap?: BasketballHeatmap): NormalizedBasketballHeatmap => ({
  zones: (heatmap?.zones || []).map((zone) => ({
    zoneCode: toText(zone.zoneCode, 'unknown'),
    zoneName: toText(zone.zoneName, '未命名区域'),
    fgMade: toText(zone.fgMade, '0'),
    fgAttempted: toText(zone.fgAttempted, '0'),
    fgPct: toPercentValue(zone.fgPct)
  })),
  summary: {
    totalMade: toText(heatmap?.summary?.totalMade, '0'),
    totalAttempted: toText(heatmap?.summary?.totalAttempted, '0'),
    totalPct: toPercentValue(heatmap?.summary?.totalPct),
    paintPct: toPercentValue(heatmap?.summary?.paintPct),
    midPct: toPercentValue(heatmap?.summary?.midPct),
    threePct: toPercentValue(heatmap?.summary?.threePct)
  }
})

export const normalizeBasketballStat = (
  stat: BasketballPlayerStat,
  playerMap: Record<string, NormalizedBasketballPlayer>
): NormalizedBasketballStat => {
  const playerId = String(stat.playerId ?? '')
  const player = playerMap[playerId]

  return {
    statId: String(stat.statId ?? ''),
    playerId,
    playerName: player?.playerName || `球员 #${playerId || '--'}`,
    avatarUrl: player?.avatarUrl || '',
    teamId: player?.teamId || '',
    teamName: player?.teamName || '未知球队',
    minutesPlayed: toStatValue(stat.minutesPlayed, '0'),
    points: toText(stat.points, '0'),
    rebounds: toText(stat.rebounds, '0'),
    assists: toText(stat.assists, '0'),
    steals: toText(stat.steals, '0'),
    blocks: toText(stat.blocks, '0'),
    plusMinus: toText(stat.plusMinus, '0'),
    shotLine: `${toText(stat.fgMade, '0')}/${toText(stat.fgAttempted, '0')}`,
    threeLine: `${toText(stat.threeMade, '0')}/${toText(stat.threeAttempted, '0')}`,
    ftLine: `${toText(stat.ftMade, '0')}/${toText(stat.ftAttempted, '0')}`
  }
}

export * from './types.js'
export * from './leaderboard.js'
export * from './shot-chart.js'
export * from './pk.js'
