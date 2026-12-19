import {
  TRAINING_MODE_ORDER,
  getTrainingModeLabel,
} from '../trainingModeConfig.js'
import { getTitle } from '../trainingTitles.js'

export const TREND_METRICS = [
  { key: 'score', label: '\u5f97\u5206', unit: '' },
  { key: 'accuracy', label: '\u547d\u4e2d\u7387', unit: '%' },
  { key: 'duration', label: '\u8bad\u7ec3\u65f6\u957f', unit: 'min' },
]

function pad(value) {
  return String(value).padStart(2, '0')
}

function toDayKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function buildDayRange(days) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (days - index - 1))
    return toDayKey(date)
  })
}

function normalizeTrendRows(rows = []) {
  return rows
    .filter(Boolean)
    .map((row) => ({
      date: row.date,
      sessions: Number(row.sessions || 0),
      bestScore: Number(row.bestScore || 0),
      avgAccuracy: row.avgAccuracy == null ? null : Number(row.avgAccuracy),
      totalDurationSec: Number(row.totalDurationSec || 0),
    }))
}

function createDailyAccumulator() {
  return {
    score: 0,
    sessions: 0,
    accuracyWeighted: 0,
    accuracySessions: 0,
    durationSec: 0,
  }
}

export function formatDuration(sec) {
  if (!sec || sec <= 0) {
    return '0 分钟'
  }

  const hours = Math.floor(sec / 3600)
  const minutes = Math.floor((sec % 3600) / 60)
  if (hours > 0) {
    return `${hours} 小时 ${minutes} 分钟`
  }
  return `${minutes} 分钟`
}

export function getMonthString(offset = 0) {
  const date = new Date()
  date.setDate(1)
  date.setMonth(date.getMonth() + offset)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

export function buildBestScoreMap(records = []) {
  return records.reduce((map, item) => {
    if (item?.mode) {
      map[item.mode] = Number(item.bestScore || 0)
    }
    return map
  }, {})
}

export function aggregateTrendRows(trendMap = {}, days = 30) {
  const dateKeys = buildDayRange(days)
  const aggregateMap = new Map(dateKeys.map((date) => [date, createDailyAccumulator()]))

  Object.values(trendMap).forEach((rows) => {
    normalizeTrendRows(rows).forEach((row) => {
      const day = aggregateMap.get(row.date)
      if (!day) {
        return
      }

      day.score = Math.max(day.score, row.bestScore)
      day.sessions += row.sessions
      day.durationSec += row.totalDurationSec

      if (row.sessions > 0 && Number.isFinite(row.avgAccuracy)) {
        day.accuracyWeighted += row.avgAccuracy * row.sessions
        day.accuracySessions += row.sessions
      }
    })
  })

  return dateKeys.map((date) => {
    const day = aggregateMap.get(date) || createDailyAccumulator()
    const accuracy = day.accuracySessions > 0
      ? Math.round((day.accuracyWeighted / day.accuracySessions) * 10) / 10
      : null

    return {
      date,
      label: date.slice(5),
      score: day.score,
      accuracy,
      duration: Math.round(day.durationSec / 60),
      durationSec: day.durationSec,
      sessions: day.sessions,
    }
  })
}

export function collectLocalComboStats(historyByMode = {}) {
  let maxCombo = 0
  let maxComboMode = ''

  TRAINING_MODE_ORDER.forEach((mode) => {
    const history = Array.isArray(historyByMode[mode]) ? historyByMode[mode] : []
    history.forEach((item) => {
      const combo = Number(item?.maxCombo || 0)
      if (combo > maxCombo) {
        maxCombo = combo
        maxComboMode = mode
      }
    })
  })

  return { maxCombo, maxComboMode }
}

export function buildCalendarDays(rows = []) {
  const rowMap = new Map(rows.map((row) => [row.date, row]))
  const maxSessions = Math.max(1, ...rows.map((row) => row.sessions || 0))
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const todayDay = today.getDay() || 7
  const thisMonday = new Date(today)
  thisMonday.setDate(today.getDate() - (todayDay - 1))

  const startDate = new Date(thisMonday)
  startDate.setDate(thisMonday.getDate() - 11 * 7)

  return Array.from({ length: 84 }, (_, index) => {
    const date = new Date(startDate)
    date.setDate(startDate.getDate() + index)

    if (date.getTime() > today.getTime()) {
      return { empty: true, label: '' }
    }

    const dayKey = toDayKey(date)
    const sessions = Number(rowMap.get(dayKey)?.sessions || 0)
    const opacity = sessions === 0 ? 0.08 : 0.15 + 0.85 * (sessions / maxSessions)

    return {
      empty: false,
      opacity,
      sessions,
      label: `${dayKey}: ${sessions} \u6b21\u8bad\u7ec3`,
    }
  })
}

export function buildRadarSeries({
  currentMonthMap = {},
  prevMonthMap = {},
  allTimeBestMap = {},
} = {}) {
  const indicators = TRAINING_MODE_ORDER.map((mode) => ({
    name: getTrainingModeLabel(mode),
    max: 100,
  }))

  const project = (mode, scoreMap) => {
    const baseline = Math.max(
      Number(allTimeBestMap[mode] || 0),
      Number(currentMonthMap[mode] || 0),
      Number(prevMonthMap[mode] || 0),
      100,
    )

    return Math.min(100, Math.round((Number(scoreMap[mode] || 0) / baseline) * 100))
  }

  return {
    indicators,
    current: TRAINING_MODE_ORDER.map((mode) => project(mode, currentMonthMap)),
    prev: TRAINING_MODE_ORDER.map((mode) => project(mode, prevMonthMap)),
  }
}

export function buildModeBreakdown({
  bestRecords = [],
  summaryModeStats = [],
} = {}) {
  const bestMap = new Map(bestRecords.filter((item) => item?.mode).map((item) => [item.mode, item]))
  const summaryMap = new Map(summaryModeStats.filter((item) => item?.mode).map((item) => [item.mode, item]))

  return TRAINING_MODE_ORDER.map((mode) => {
    const bestRecord = bestMap.get(mode) || {}
    const summaryStat = summaryMap.get(mode) || {}
    const bestScore = Number(bestRecord.bestScore || summaryStat.bestScore || 0)
    const totalSessions = Number(bestRecord.totalSessions || summaryStat.sessions || 0)

    return {
      mode,
      label: getTrainingModeLabel(mode),
      bestScore,
      totalSessions,
      title: bestScore > 0 ? getTitle(mode, bestScore) : null,
    }
  })
}

export function summarizeRecentWeek(rows = []) {
  return rows.slice(-7).reduce(
    (summary, row) => ({
      sessions: summary.sessions + Number(row.sessions || 0),
      durationSec: summary.durationSec + Number(row.durationSec || 0),
    }),
    { sessions: 0, durationSec: 0 },
  )
}
