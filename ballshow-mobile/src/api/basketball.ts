import { request, type ApiBasicResponse, type ApiPagedResponse, type ApiDataResponse } from './http.js'

export interface BasketballPlayer {
  playerId?: number | string
  externalPlayerId?: number | string
  playerName?: string
  teamId?: number | string
  jerseyNumber?: string
  position?: string
  height?: number | string
  weight?: number | string
  avatarUrl?: string
  status?: string
  remark?: string
  createTime?: string
}

export interface BasketballTeam {
  teamId?: number | string
  teamName?: string
  teamLogo?: string
  teamColor?: string
  homeVenue?: string
  description?: string
  status?: string
  remark?: string
  createTime?: string
}

export interface BasketballMatch {
  matchId?: number | string
  nbaGameId?: string
  matchName?: string
  matchDate?: string
  venue?: string
  homeTeamId?: number | string
  awayTeamId?: number | string
  homeScore?: number | string
  awayScore?: number | string
  status?: string
  matchType?: string
  season?: string
  description?: string
  coverImg?: string
}

export interface BasketballPlayerStat {
  statId?: number | string
  playerId?: number | string
  matchId?: number | string
  season?: string
  points?: number | string
  rebounds?: number | string
  assists?: number | string
  steals?: number | string
  blocks?: number | string
  turnovers?: number | string
  minutesPlayed?: number | string
  fgMade?: number | string
  fgAttempted?: number | string
  threeMade?: number | string
  threeAttempted?: number | string
  ftMade?: number | string
  ftAttempted?: number | string
  fouls?: number | string
  plusMinus?: number | string
}

export interface BasketballSeasonAverage {
  season?: string
  games?: number | string
  avgPoints?: number | string
  avgRebounds?: number | string
  avgAssists?: number | string
  avgSteals?: number | string
  avgBlocks?: number | string
  avgTurnovers?: number | string
  avgMinutes?: number | string
  avgFouls?: number | string
  avgPlusMinus?: number | string
  fgPct?: number | string
  threePct?: number | string
  ftPct?: number | string
}

export interface BasketballHeatZone {
  zoneCode?: string
  zoneName?: string
  fgMade?: number | string
  fgAttempted?: number | string
  fgPct?: number | string
  x?: number | string
  y?: number | string
}

export interface BasketballHeatSummary {
  totalMade?: number | string
  totalAttempted?: number | string
  totalPct?: number | string
  paintMade?: number | string
  paintAttempted?: number | string
  paintPct?: number | string
  midMade?: number | string
  midAttempted?: number | string
  midPct?: number | string
  threeMade?: number | string
  threeAttempted?: number | string
  threePct?: number | string
}

export interface BasketballHeatmap {
  zones?: BasketballHeatZone[]
  summary?: BasketballHeatSummary
}

export interface BasketballPkComparePlayer {
  playerId?: number | string
  playerName?: string
  teamName?: string
  avgPoints?: number | string
  avgRebounds?: number | string
  avgAssists?: number | string
  avgSteals?: number | string
  avgBlocks?: number | string
  fgPct?: number | string
  threePct?: number | string
  ftPct?: number | string
  gamesPlayed?: number | string
}

export interface BasketballPkCompareBundle {
  playerA: BasketballPkComparePlayer
  playerB: BasketballPkComparePlayer
}

export interface BasketballPkTrendPoint {
  matchId?: number | string
  matchDate?: string
  value?: number | string
}

export interface BasketballPkTrendBundle {
  playerA: BasketballPkTrendPoint[]
  playerB: BasketballPkTrendPoint[]
}

export interface BasketballLeaderboardModeCollection {
  points: BasketballLeaderboardEntry[]
  rebounds: BasketballLeaderboardEntry[]
  assists: BasketballLeaderboardEntry[]
  steals: BasketballLeaderboardEntry[]
  blocks: BasketballLeaderboardEntry[]
}

export interface BasketballLeaderboardEntry {
  rank?: number | string
  playerId?: number | string
  playerName?: string
  teamId?: number | string
  teamName?: string
  avatarUrl?: string
  position?: string
  season?: string
  matchId?: number | string
  metricValue?: number | string
  sampleCount?: number | string
}

export interface BasketballLeaderboardSnapshotPayload {
  latestSeason?: string
  playerCount?: number | string
  statCount?: number | string
  seasonStatCount?: number | string
  coverageText?: string
  leaderboards?: {
    seasonAverage?: BasketballLeaderboardModeCollection
    singleGame?: BasketballLeaderboardModeCollection
  }
}
export interface BasketballPlayerQuery {
  pageNum?: number
  pageSize?: number
  playerName?: string
  teamId?: number | string
  position?: string
  status?: string
}

export interface BasketballTeamQuery {
  pageNum?: number
  pageSize?: number
  teamName?: string
  status?: string
}

export interface BasketballMatchQuery {
  pageNum?: number
  pageSize?: number
  matchDateStr?: string
  homeTeamId?: number | string
  awayTeamId?: number | string
  status?: string
  season?: string
}

export interface BasketballPlayerStatsQuery {
  pageNum?: number
  pageSize?: number
  playerId?: number | string
  matchId?: number | string
  season?: string
}

export interface BasketballShotHeatmapQuery {
  playerId: number | string
  season?: string
  matchId?: number | string
  teamId?: number | string
}

export interface BasketballPkCompareQuery {
  playerIdA: number | string
  playerIdB: number | string
}

export interface BasketballPkTrendQuery extends BasketballPkCompareQuery {
  stat?: 'points' | 'rebounds' | 'assists' | 'steals' | 'blocks'
  limit?: number
}

export const listBasketballPlayers = (query: BasketballPlayerQuery) =>
  request<ApiPagedResponse<BasketballPlayer>, BasketballPlayerQuery>({
    url: '/basketball/player/list',
    method: 'GET',
    data: query
  })

export const getBasketballPlayer = (playerId: number | string) =>
  request<ApiDataResponse<BasketballPlayer>>({
    url: `/basketball/player/${playerId}`,
    method: 'GET'
  })

export const listBasketballTeams = (query: BasketballTeamQuery) =>
  request<ApiPagedResponse<BasketballTeam>, BasketballTeamQuery>({
    url: '/basketball/team/list',
    method: 'GET',
    data: query
  })

export const getBasketballTeam = (teamId: number | string) =>
  request<ApiDataResponse<BasketballTeam>>({
    url: `/basketball/team/${teamId}`,
    method: 'GET'
  })

export const listBasketballMatches = (query: BasketballMatchQuery) =>
  request<ApiPagedResponse<BasketballMatch>, BasketballMatchQuery>({
    url: '/basketball/match/list',
    method: 'GET',
    data: query
  })

export const getBasketballMatch = (matchId: number | string) =>
  request<ApiDataResponse<BasketballMatch>>({
    url: `/basketball/match/${matchId}`,
    method: 'GET'
  })

export const listBasketballPlayerStats = (query: BasketballPlayerStatsQuery) =>
  request<ApiPagedResponse<BasketballPlayerStat>, BasketballPlayerStatsQuery>({
    url: '/basketball/stats/list',
    method: 'GET',
    data: query
  })

export const getBasketballLeaderboardSnapshot = (topLimit = 10) =>
  request<ApiDataResponse<BasketballLeaderboardSnapshotPayload>>({
    url: '/basketball/stats/leaderboard',
    method: 'GET',
    data: { topLimit }
  })

export const getBasketballPlayerSeasonAverage = (playerId: number | string) =>
  request<ApiDataResponse<BasketballSeasonAverage[]>>({
    url: `/basketball/stats/season-avg/${playerId}`,
    method: 'GET'
  })

export const getBasketballShotHeatmap = (query: BasketballShotHeatmapQuery) =>
  request<ApiDataResponse<BasketballHeatmap>, BasketballShotHeatmapQuery>({
    url: '/basketball/shot-chart/heatmap',
    method: 'GET',
    data: query
  })

export const getBasketballPkCompare = (query: BasketballPkCompareQuery) =>
  request<ApiDataResponse<BasketballPkCompareBundle>, BasketballPkCompareQuery>({
    url: '/basketball/pk/compare',
    method: 'GET',
    data: query
  })

export const getBasketballPkTrend = (query: BasketballPkTrendQuery) =>
  request<ApiDataResponse<BasketballPkTrendBundle>, BasketballPkTrendQuery>({
    url: '/basketball/pk/trend',
    method: 'GET',
    data: query
  })
