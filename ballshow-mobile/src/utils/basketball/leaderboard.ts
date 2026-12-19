import type {
  BasketballLeaderboardCollection,
  BasketballLeaderboardEntry,
  BasketballLeaderboardMetricKey,
  BasketballLeaderboardMetricMeta,
  BasketballLeaderboardMode,
  BasketballLeaderboardSnapshot,
  NormalizedBasketballPlayer
} from './types.js'
import { resolveBasketballKnownAvatarUrl } from './avatar.js'

interface BasketballLeaderboardStatSource {
  statId?: number | string
  playerId?: number | string
  matchId?: number | string
  season?: string
  points?: number | string
  rebounds?: number | string
  assists?: number | string
  steals?: number | string
  blocks?: number | string
}

interface BuildBasketballLeaderboardSnapshotOptions {
  players: NormalizedBasketballPlayer[]
  stats: BasketballLeaderboardStatSource[]
  topLimit?: number
}

interface SeasonAggregate {
  playerId: string
  sum: number
  count: number
}

const METRIC_META_MAP: Record<BasketballLeaderboardMetricKey, BasketballLeaderboardMetricMeta> = {
  points: { key: 'points', label: '得分', shortLabel: 'PTS', seasonUnitLabel: '场均', singleGameUnitLabel: '单场' },
  rebounds: { key: 'rebounds', label: '篮板', shortLabel: 'REB', seasonUnitLabel: '场均', singleGameUnitLabel: '单场' },
  assists: { key: 'assists', label: '助攻', shortLabel: 'AST', seasonUnitLabel: '场均', singleGameUnitLabel: '单场' },
  steals: { key: 'steals', label: '抢断', shortLabel: 'STL', seasonUnitLabel: '场均', singleGameUnitLabel: '单场' },
  blocks: { key: 'blocks', label: '盖帽', shortLabel: 'BLK', seasonUnitLabel: '场均', singleGameUnitLabel: '单场' }
}

export const BASKETBALL_LEADERBOARD_MODES: Array<{
  key: BasketballLeaderboardMode
  label: string
  desc: string
}> = [
  { key: 'seasonAverage', label: '赛季均值', desc: '聚焦同一赛季的稳定输出' },
  { key: 'singleGame', label: '单场表现', desc: '查看最近样本里的爆发场次' }
]

export const BASKETBALL_LEADERBOARD_METRICS = Object.values(METRIC_META_MAP)

const createEmptyLeaderboards = (): BasketballLeaderboardCollection => ({
  seasonAverage: {
    points: [],
    rebounds: [],
    assists: [],
    steals: [],
    blocks: []
  },
  singleGame: {
    points: [],
    rebounds: [],
    assists: [],
    steals: [],
    blocks: []
  }
})

const toText = (value: unknown, fallback: string) => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

const toNumber = (value: unknown) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : 0
}

const formatSeasonValue = (value: number) => value.toFixed(1)

const formatSingleGameValue = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(1)

const VALID_SEASON_RE = /^\d{4}(?:-(?:\d{2}|\d{4}))?$/

const parseSeasonValue = (season: string) => {
  if (!VALID_SEASON_RE.test(season)) {
    return null
  }

  const [startPart, endPart] = season.split('-')
  const startYear = Number(startPart)
  const endYear = endPart
    ? (endPart.length === 2 ? Number(`${startPart.slice(0, 2)}${endPart}`) : Number(endPart))
    : startYear

  if (!Number.isFinite(startYear) || !Number.isFinite(endYear)) {
    return null
  }

  return {
    season,
    startYear,
    endYear
  }
}

export const formatBasketballSeasonLabel = (season: string) => {
  const trimmedSeason = season.trim()

  if (!trimmedSeason) {
    return '未标记赛季'
  }

  if (/^\d{4}$/.test(trimmedSeason) || /^\d{4}-\d{2}$/.test(trimmedSeason)) {
    return trimmedSeason
  }

  const fullSeasonMatch = trimmedSeason.match(/^(\d{4})-(\d{4})$/)
  if (fullSeasonMatch) {
    const [, startYear, endYear] = fullSeasonMatch
    if (endYear.startsWith(startYear.slice(0, 2))) {
      return `${startYear}-${endYear.slice(-2)}`
    }
    return trimmedSeason
  }

  const startYear = trimmedSeason.match(/^(\d{4})-/)?.[1] || trimmedSeason.match(/^(\d{4})$/)?.[1]
  if (startYear) {
    return startYear
  }

  return trimmedSeason
}

const resolveLatestSeason = (stats: BasketballLeaderboardStatSource[]) => {
  const seasons = Array.from(
    new Set(
      stats
        .map((item) => toText(item.season, ''))
        .filter(Boolean)
    )
  )

  if (!seasons.length) {
    return '未标记赛季'
  }

  const validSeasons = seasons
    .map((season) => parseSeasonValue(season))
    .filter((season): season is NonNullable<ReturnType<typeof parseSeasonValue>> => Boolean(season))

  if (validSeasons.length) {
    return validSeasons
      .sort((left, right) => {
        if (right.endYear !== left.endYear) {
          return right.endYear - left.endYear
        }

        if (right.startYear !== left.startYear) {
          return right.startYear - left.startYear
        }

        return right.season.localeCompare(left.season, 'zh-Hans-CN', { numeric: true })
      })[0].season
  }

  return seasons.sort((left, right) => right.localeCompare(left, 'zh-Hans-CN', { numeric: true }))[0]
}

const createPlayerMap = (players: NormalizedBasketballPlayer[]) =>
  players.reduce<Record<string, NormalizedBasketballPlayer>>((map, player) => {
    map[player.playerId] = player
    return map
  }, {})

const resolveNbaAvatarUrlByPlayerId = (playerId: string) =>
  /^\d+$/.test(playerId) ? `https://cdn.nba.com/headshots/nba/latest/1040x760/${playerId}.png` : ''

const resolveAvatarUrl = (playerId: string, playerName: string, avatarUrl: string) =>
  avatarUrl.trim() || resolveBasketballKnownAvatarUrl(playerName) || resolveNbaAvatarUrlByPlayerId(playerId)

const resolvePlayer = (
  playerMap: Record<string, NormalizedBasketballPlayer>,
  playerId: string
): NormalizedBasketballPlayer => ({
  playerId,
  externalPlayerId: playerMap[playerId]?.externalPlayerId || '',
  playerName: playerMap[playerId]?.playerName || `球员 #${playerId || '--'}`,
  teamId: playerMap[playerId]?.teamId || '',
  teamName: playerMap[playerId]?.teamName || '未知球队',
  jerseyNumber: playerMap[playerId]?.jerseyNumber || '--',
  positionLabel: playerMap[playerId]?.positionLabel || '位置待补全',
  heightLabel: playerMap[playerId]?.heightLabel || '--',
  weightLabel: playerMap[playerId]?.weightLabel || '--',
  avatarUrl: resolveAvatarUrl(
    playerMap[playerId]?.externalPlayerId || playerId,
    playerMap[playerId]?.playerName || '',
    playerMap[playerId]?.avatarUrl || ''
  ),
  statusLabel: playerMap[playerId]?.statusLabel || '未知状态',
  remark: playerMap[playerId]?.remark || '暂无补充说明'
})


const sortEntries = (entries: BasketballLeaderboardEntry[]) =>
  entries
    .sort((left, right) => {
      if (right.value !== left.value) {
        return right.value - left.value
      }

      return left.playerName.localeCompare(right.playerName, 'zh-Hans-CN', { numeric: true })
    })
    .map((entry, index) => ({
      ...entry,
      rank: index + 1
    }))

const buildSeasonAverageEntries = (
  metricKey: BasketballLeaderboardMetricKey,
  seasonStats: BasketballLeaderboardStatSource[],
  playerMap: Record<string, NormalizedBasketballPlayer>,
  latestSeason: string,
  topLimit: number
) => {
  const latestSeasonLabel = formatBasketballSeasonLabel(latestSeason)
  const aggregateMap = seasonStats.reduce<Record<string, SeasonAggregate>>((map, item) => {
    const playerId = toText(item.playerId, '')

    if (!playerId) {
      return map
    }

    if (!map[playerId]) {
      map[playerId] = {
        playerId,
        sum: 0,
        count: 0
      }
    }

    map[playerId].sum += toNumber(item[metricKey])
    map[playerId].count += 1
    return map
  }, {})

  return sortEntries(
    Object.values(aggregateMap).map((item) => {
      const player = resolvePlayer(playerMap, item.playerId)
      const averageValue = item.count > 0 ? item.sum / item.count : 0

      return {
        rank: 0,
        playerId: player.playerId,
        playerName: player.playerName,
        teamId: player.teamId,
        teamName: player.teamName,
        avatarUrl: player.avatarUrl,
        positionLabel: player.positionLabel,
        season: latestSeason,
        matchId: '',
        value: averageValue,
        valueText: formatSeasonValue(averageValue),
        contextText: `${latestSeasonLabel} 赛季场均`,
        supportingText: `${player.teamName} · ${player.positionLabel}`,
        badgeText: `${item.count} 场样本`
      } satisfies BasketballLeaderboardEntry
    })
  ).slice(0, topLimit)
}

const buildSingleGameEntries = (
  metricKey: BasketballLeaderboardMetricKey,
  seasonStats: BasketballLeaderboardStatSource[],
  playerMap: Record<string, NormalizedBasketballPlayer>,
  latestSeason: string,
  topLimit: number
) =>
  sortEntries(
    seasonStats.map((item) => {
      const playerId = toText(item.playerId, '')
      const player = resolvePlayer(playerMap, playerId)
      const matchId = toText(item.matchId, '--')
      const metricValue = toNumber(item[metricKey])

      return {
        rank: 0,
        playerId,
        playerName: player.playerName,
        teamId: player.teamId,
        teamName: player.teamName,
        avatarUrl: player.avatarUrl,
        positionLabel: player.positionLabel,
        season: latestSeason,
        matchId,
        value: metricValue,
        valueText: formatSingleGameValue(metricValue),
        contextText: `比赛 #${matchId}`,
        supportingText: `${player.teamName} · ${player.positionLabel}`,
        badgeText: `${latestSeason} 样本`
      } satisfies BasketballLeaderboardEntry
    })
  ).slice(0, topLimit)

export const getBasketballLeaderboardMetricMeta = (metricKey: BasketballLeaderboardMetricKey) =>
  METRIC_META_MAP[metricKey]

export const buildBasketballLeaderboardSnapshot = ({
  players,
  stats,
  topLimit = 5
}: BuildBasketballLeaderboardSnapshotOptions): BasketballLeaderboardSnapshot => {
  const normalizedTopLimit = Math.max(1, topLimit)
  const latestSeason = resolveLatestSeason(stats)
  const latestSeasonLabel = formatBasketballSeasonLabel(latestSeason)
  const playerMap = createPlayerMap(players)
  const seasonStats = stats.filter((item) => toText(item.season, latestSeason) === latestSeason)
  const playerCount = new Set(stats.map((item) => toText(item.playerId, '')).filter(Boolean)).size
  const leaderboards = createEmptyLeaderboards()

  BASKETBALL_LEADERBOARD_METRICS.forEach((metric) => {
    leaderboards.seasonAverage[metric.key] = buildSeasonAverageEntries(
      metric.key,
      seasonStats,
      playerMap,
      latestSeason,
      normalizedTopLimit
    )

    leaderboards.singleGame[metric.key] = buildSingleGameEntries(
      metric.key,
      seasonStats,
      playerMap,
      latestSeason,
      normalizedTopLimit
    )
  })

  return {
    latestSeason,
    playerCount,
    statCount: stats.length,
    seasonStatCount: seasonStats.length,
    coverageText: `基于 ${latestSeasonLabel} 赛季 ${seasonStats.length} 场样本，覆盖 ${playerCount} 名球员`,
    leaderboards
  }
}
