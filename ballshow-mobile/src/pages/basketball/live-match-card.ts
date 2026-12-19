import type { NbaScheduleMatch } from '../../api/dashboard.js'
import type { NormalizedBasketballMatch } from '../../utils/basketball'
import {
  buildNbaMeta,
  getNbaBadgeText,
  getNbaStatusKey,
  getNbaStatusLabel,
  type NbaScheduleWindowMode
} from './nba-schedule-fallback.js'
import { resolveNbaTeamLogoUrl } from './team-logo-local'

export interface LiveMatchCard {
  matchId: string
  source: 'local' | 'nba'
  badgeText: string
  statusKey: 'live' | 'upcoming' | 'final'
  statusLabel: string
  gameTime: string
  metaText: string
  homeInitial: string
  awayInitial: string
  homeLogoUrl: string
  awayLogoUrl: string
  homeTeamName: string
  awayTeamName: string
  homeScore: string
  awayScore: string
  scheduleMode?: NbaScheduleWindowMode
  scheduleDate?: string
}

const getTeamInitial = (name: string) => {
  const normalized = name.replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, '')
  return (normalized.slice(0, 2) || '队').toUpperCase()
}

const getMatchStatusKey = (status: string): LiveMatchCard['statusKey'] => {
  if (status === '1') {
    return 'live'
  }

  if (status === '0') {
    return 'upcoming'
  }

  return 'final'
}

const getMatchBadgeText = (match: NormalizedBasketballMatch) => {
  if (match.status === '1') {
    return 'LIVE NOW'
  }

  if (match.status === '0') {
    return '即将开打'
  }

  return 'FINAL'
}

const buildMatchMeta = (match: NormalizedBasketballMatch) => {
  const prefix = match.status === '1' ? '进行中' : match.displayTime
  return `${prefix} · ${match.venue}`
}

export const toLocalLiveMatchCard = (
  match: NormalizedBasketballMatch,
  teamLogoMap: Record<string, string>
): LiveMatchCard => ({
  matchId: match.matchId,
  source: 'local',
  badgeText: getMatchBadgeText(match),
  statusKey: getMatchStatusKey(match.status),
  statusLabel: match.statusLabel,
  gameTime: match.displayTime,
  metaText: buildMatchMeta(match),
  homeInitial: getTeamInitial(match.homeTeamName),
  awayInitial: getTeamInitial(match.awayTeamName),
  homeLogoUrl: teamLogoMap[match.homeTeamId] || '',
  awayLogoUrl: teamLogoMap[match.awayTeamId] || '',
  homeTeamName: match.homeTeamName,
  awayTeamName: match.awayTeamName,
  homeScore: match.homeScore,
  awayScore: match.awayScore
})

export const toNbaLiveMatchCard = (
  match: NbaScheduleMatch,
  mode: NbaScheduleWindowMode,
  scheduleDate: string
): LiveMatchCard => {
  const statusKey = getNbaStatusKey(String(match.status || 'scheduled'))
  const homeTeamName = String(match.homeTeamName || match.homeTeam || '主队')
  const awayTeamName = String(match.awayTeamName || match.awayTeam || '客队')
  const gameTime = String(match.gameTime || match.startTime || match.time || '待定时间')

  return {
    matchId: String(match.gameId || match.id || `${homeTeamName}-${awayTeamName}`),
    source: 'nba',
    badgeText: getNbaBadgeText(statusKey, mode),
    statusKey,
    statusLabel: getNbaStatusLabel(statusKey),
    gameTime,
    metaText: buildNbaMeta(match, statusKey, mode, scheduleDate),
    homeInitial: getTeamInitial(homeTeamName),
    awayInitial: getTeamInitial(awayTeamName),
    homeLogoUrl: resolveNbaTeamLogoUrl(homeTeamName),
    awayLogoUrl: resolveNbaTeamLogoUrl(awayTeamName),
    homeTeamName,
    awayTeamName,
    homeScore: String(match.homeScore ?? '--'),
    awayScore: String(match.awayScore ?? '--'),
    scheduleMode: mode,
    scheduleDate
  }
}
