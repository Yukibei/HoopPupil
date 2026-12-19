export type NbaScheduleWindowMode = 'today' | 'next' | 'none'
export type NbaMatchStatusKey = 'live' | 'upcoming' | 'final'

export interface NbaScheduleLikeMatch {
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

export interface NbaScheduleWindowCollection {
  [date: string]: NbaScheduleLikeMatch[]
}

export interface NbaScheduleWindowResult {
  mode: NbaScheduleWindowMode
  scheduleDate: string
  matches: NbaScheduleLikeMatch[]
}

interface PickNbaScheduleWindowInput {
  today: string
  scheduleByDate: NbaScheduleWindowCollection
  searchDays?: number
}

const formatScheduleDatePart = (value: number) => String(value).padStart(2, '0')

export const shiftNbaScheduleDate = (date: string, offset: number) => {
  const nextDate = new Date(`${date}T00:00:00`)
  nextDate.setDate(nextDate.getDate() + offset)

  return `${nextDate.getFullYear()}-${formatScheduleDatePart(nextDate.getMonth() + 1)}-${formatScheduleDatePart(nextDate.getDate())}`
}

export const formatNbaScheduleDateLabel = (date: string) => {
  if (!date) {
    return ''
  }

  return date.slice(5).replace('-', '/')
}

export const pickNbaScheduleWindow = ({
  today,
  scheduleByDate,
  searchDays = 7
}: PickNbaScheduleWindowInput): NbaScheduleWindowResult => {
  const todayMatches = scheduleByDate[today] || []
  if (todayMatches.length) {
    return {
      mode: 'today',
      scheduleDate: today,
      matches: todayMatches
    }
  }

  for (let offset = 1; offset <= searchDays; offset += 1) {
    const nextDate = shiftNbaScheduleDate(today, offset)
    const nextMatches = scheduleByDate[nextDate] || []

    if (nextMatches.length) {
      return {
        mode: 'next',
        scheduleDate: nextDate,
        matches: nextMatches
      }
    }
  }

  return {
    mode: 'none',
    scheduleDate: '',
    matches: []
  }
}

export const getNbaStatusKey = (status: string): NbaMatchStatusKey => {
  const normalized = status.trim().toLowerCase()

  if (normalized === '1' || normalized === 'live') {
    return 'live'
  }

  if (normalized === '0' || normalized === 'scheduled') {
    return 'upcoming'
  }

  return 'final'
}

export const getNbaBadgeText = (statusKey: NbaMatchStatusKey, mode: NbaScheduleWindowMode) => {
  if (mode === 'next' && statusKey === 'upcoming') {
    return 'NEXT GAME DAY'
  }

  if (statusKey === 'live') {
    return 'NBA LIVE'
  }

  if (statusKey === 'upcoming') {
    return 'NBA 赛程'
  }

  return 'NBA FINAL'
}

export const getNbaStatusLabel = (statusKey: NbaMatchStatusKey) => {
  if (statusKey === 'live') {
    return '进行中'
  }

  if (statusKey === 'upcoming') {
    return '未开始'
  }

  return '已结束'
}

export const buildNbaMeta = (
  match: NbaScheduleLikeMatch,
  statusKey: NbaMatchStatusKey,
  mode: NbaScheduleWindowMode,
  scheduleDate: string
) => {
  const kickoff = String(match.gameTime || match.startTime || match.time || '待定时间')

  if (statusKey === 'live') {
    return 'NBA 进行中 · NBA 今日赛程'
  }

  if (mode === 'next' && scheduleDate) {
    return `${kickoff} · ${formatNbaScheduleDateLabel(scheduleDate)} 下一比赛日`
  }

  return `${kickoff} · NBA 今日赛程`
}
