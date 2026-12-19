import request from '@/utils/request'

// 获取大屏汇总统计
export function getSummary(options = {}) {
  return request({ url: '/dashboard/summary', method: 'get', ...options })
}

export function getServiceHealth(options = {}) {
  return request({ url: '/dashboard/service-health', method: 'get', ...options })
}

// 获取ReID检索趋势
export function getReidTrend(query, options = {}) {
  return request({ url: '/dashboard/reid-trend', method: 'get', params: query, ...options })
}

// 获取热门球员TOP N
export function getHotPlayers(query, options = {}) {
  return request({ url: '/dashboard/hot-players', method: 'get', params: query, ...options })
}

// 获取近 N 天交易趋势
export function getTradeTrend(query) {
  return request({ url: '/dashboard/trade-trend', method: 'get', params: query })
}

// 获取最近系统动态
export function getRecentActivity(query) {
  return request({ url: '/dashboard/recent-activity', method: 'get', params: query })
}

// 获取各球队球员分布（用于大屏柱状图）
export function getTeamStats() {
  return request({ url: '/dashboard/team-player-dist', method: 'get' })
}

// 获取球队得分排行
export function getTeamRank() {
  return request({ url: '/dashboard/team-rank', method: 'get' })
}

// 获取球员能力雷达图数据
export function getPlayerAbility() {
  return request({ url: '/dashboard/player-ability', method: 'get' })
}

// 获取比赛类型分布
export function getMatchTypeDist() {
  return request({ url: '/dashboard/match-type-dist', method: 'get' })
}

// 获取球员位置分布
export function getPlayerPositionDist() {
  return request({ url: '/dashboard/player-position-dist', method: 'get' })
}

// 获取用户地域分布
export function getUserLocation() {
  return request({ url: '/dashboard/user-location', method: 'get' })
}

// 获取比赛列表（今日赛程 - 旧接口，保留兼容）
export function getMatchList(query) {
  return request({ url: '/basketball/match/list', method: 'get', params: query })
}

// 获取 NBA 今日赛程（从 Python 服务获取真实数据）
export function getNbaSchedule() {
  return request({ url: '/dashboard/nba-schedule', method: 'get' })
}

// 获取 NBA 东西部战绩榜
export function getNbaStandings(query, options = {}) {
  return request({ url: '/dashboard/nba-standings', method: 'get', params: query, ...options })
}

export function getNbaSpotlights(query, options = {}) {
  return request({ url: '/dashboard/nba-spotlights', method: 'get', params: query, ...options })
}

// 获取 NBA 今日赛程持久化状态
export function getNbaScheduleStatus() {
  return request({ url: '/dashboard/nba-schedule/status', method: 'get' })
}

// 强制刷新 NBA 今日赛程
export function refreshNbaSchedule() {
  return request({ url: '/dashboard/nba-schedule/refresh', method: 'post' })
}

// 预热 NBA 今日赛程
export function preheatNbaSchedule() {
  return request({ url: '/dashboard/nba-schedule/preheat', method: 'post' })
}
