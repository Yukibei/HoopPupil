import { request, type ApiDataResponse } from './http.js'

export interface DashboardHotPlayer {
  playerId?: number | string
  playerName?: string
  teamId?: number | string
  teamName?: string
  searchCount?: number | string
  avgScore?: number | string
}

export interface DashboardRecentActivity {
  type?: string
  content?: string
  time?: string
}

export interface DashboardTrendPoint {
  date?: string
  count?: number | string
  successCount?: number | string
}

export interface DashboardTradeTrendPoint {
  date?: string
  tradeCount?: number | string
  totalAmount?: number | string
}

export interface NbaStandingTeam {
  rank?: number | string
  team_id?: number | string
  team_city?: string
  team_name?: string
  wins?: number | string
  losses?: number | string
  win_pct?: number | string
  streak?: string
  last10?: string
}

export interface NbaSpotlightPlayer {
  player_id?: number | string
  player_name?: string
  team_abbr?: string
  pts?: number | string
  reb?: number | string
  ast?: number | string
}

export interface NbaStandingsPayload {
  season?: string
  east?: NbaStandingTeam[]
  west?: NbaStandingTeam[]
}

export interface NbaSpotlightsPayload {
  season?: string
  hot_players?: NbaSpotlightPlayer[]
  top_rookies?: NbaSpotlightPlayer[]
}

export interface NbaScheduleMatch {
  id?: number | string
  gameId?: number | string
  homeTeam?: string
  homeTeamName?: string
  awayTeam?: string
  awayTeamName?: string
  homeScore?: number | string
  awayScore?: number | string
  status?: string
  gameTime?: string
  startTime?: string
  time?: string
}

export interface NbaScheduleQuery {
  date?: string
}

export interface DashboardRangeQuery {
  days?: number
}

export const getReidTrend = (query: DashboardRangeQuery = {}) =>
  request<ApiDataResponse<DashboardTrendPoint[]>, DashboardRangeQuery>({
    url: '/dashboard/reid-trend',
    method: 'GET',
    data: query
  })

export const getTradeTrend = (query: DashboardRangeQuery = {}) =>
  request<ApiDataResponse<DashboardTradeTrendPoint[]>, DashboardRangeQuery>({
    url: '/dashboard/trade-trend',
    method: 'GET',
    data: query
  })

export const getHotPlayers = (query: { limit?: number } = {}) =>
  request<ApiDataResponse<DashboardHotPlayer[]>, { limit?: number }>({
    url: '/dashboard/hot-players',
    method: 'GET',
    data: query
  })

export const getRecentActivity = (query: { limit?: number } = {}) =>
  request<ApiDataResponse<DashboardRecentActivity[]>, { limit?: number }>({
    url: '/dashboard/recent-activity',
    method: 'GET',
    data: query
  })

export const getNbaStandings = (query: { season?: string } = {}) =>
  request<ApiDataResponse<NbaStandingsPayload>, { season?: string }>({
    url: '/dashboard/nba-standings',
    method: 'GET',
    data: query
  })

export const getNbaSpotlights = (query: { season?: string } = {}) =>
  request<ApiDataResponse<NbaSpotlightsPayload>, { season?: string }>({
    url: '/dashboard/nba-spotlights',
    method: 'GET',
    data: query
  })

export const getNbaSchedule = (query: NbaScheduleQuery = {}) =>
  request<ApiDataResponse<NbaScheduleMatch[]>, NbaScheduleQuery>({
    url: '/dashboard/nba-schedule',
    method: 'GET',
    data: query
  })
