export interface NormalizedBasketballPlayer {
  playerId: string
  externalPlayerId: string
  playerName: string
  teamId: string
  teamName: string
  jerseyNumber: string
  positionLabel: string
  heightLabel: string
  weightLabel: string
  avatarUrl: string
  statusLabel: string
  remark: string
}

export interface NormalizedBasketballTeam {
  teamId: string
  teamName: string
  teamLogo: string
  teamColor: string
  homeVenue: string
  description: string
  statusLabel: string
  remark: string
}

export interface NormalizedBasketballMatch {
  matchId: string
  matchName: string
  displayTime: string
  venue: string
  homeTeamId: string
  awayTeamId: string
  homeTeamName: string
  awayTeamName: string
  homeScore: string
  awayScore: string
  status: string
  statusLabel: string
  matchType: string
  season: string
  description: string
  coverImg: string
}

export interface NormalizedBasketballSeasonAverage {
  season: string
  games: string
  avgPoints: string
  avgRebounds: string
  avgAssists: string
  avgSteals: string
  avgBlocks: string
  avgTurnovers: string
  avgMinutes: string
  fgPct: string
  threePct: string
  ftPct: string
}

export interface NormalizedBasketballHeatmap {
  zones: Array<{
    zoneCode: string
    zoneName: string
    fgMade: string
    fgAttempted: string
    fgPct: string
  }>
  summary: {
    totalMade: string
    totalAttempted: string
    totalPct: string
    paintPct: string
    midPct: string
    threePct: string
  }
}

export interface NormalizedBasketballStat {
  statId: string
  playerId: string
  playerName: string
  avatarUrl: string
  teamId: string
  teamName: string
  minutesPlayed: string
  points: string
  rebounds: string
  assists: string
  steals: string
  blocks: string
  plusMinus: string
  shotLine: string
  threeLine: string
  ftLine: string
}

export type BasketballLeaderboardMetricKey =
  | 'points'
  | 'rebounds'
  | 'assists'
  | 'steals'
  | 'blocks'

export type BasketballLeaderboardMode = 'seasonAverage' | 'singleGame'

export interface BasketballLeaderboardMetricMeta {
  key: BasketballLeaderboardMetricKey
  label: string
  shortLabel: string
  seasonUnitLabel: string
  singleGameUnitLabel: string
}

export interface BasketballLeaderboardEntry {
  rank: number
  playerId: string
  playerName: string
  teamId: string
  teamName: string
  avatarUrl: string
  positionLabel: string
  season: string
  matchId: string
  value: number
  valueText: string
  contextText: string
  supportingText: string
  badgeText: string
}

export type BasketballLeaderboardCollection = Record<
  BasketballLeaderboardMode,
  Record<BasketballLeaderboardMetricKey, BasketballLeaderboardEntry[]>
>

export interface BasketballLeaderboardSnapshot {
  latestSeason: string
  playerCount: number
  statCount: number
  seasonStatCount: number
  coverageText: string
  leaderboards: BasketballLeaderboardCollection
}
