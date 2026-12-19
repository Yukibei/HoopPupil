import { computed, type Ref } from 'vue'
import type {
  NormalizedBasketballMatch,
  NormalizedBasketballStat,
  NormalizedBasketballTeam
} from '../../../utils/basketball'
import { matchDetailPageCopy } from './page-copy'

interface UseMatchDetailViewOptions {
  currentMatch: Ref<NormalizedBasketballMatch | null>
  currentHomeTeam: Ref<NormalizedBasketballTeam | null>
  currentAwayTeam: Ref<NormalizedBasketballTeam | null>
  homeStats: Ref<NormalizedBasketballStat[]>
  awayStats: Ref<NormalizedBasketballStat[]>
  loading: Ref<boolean>
}

const fallbackValue = '--'
const toNumber = (value?: string | number | null) => {
  const next = Number(value ?? 0)
  return Number.isFinite(next) ? next : 0
}

export const useMatchDetailView = ({
  currentMatch,
  currentHomeTeam,
  currentAwayTeam,
  homeStats,
  awayStats,
  loading
}: UseMatchDetailViewOptions) => {
  const homeLeader = computed(() => homeStats.value[0] || null)
  const awayLeader = computed(() => awayStats.value[0] || null)
  const homeTopPlayers = computed(() => homeStats.value.slice(0, 3))
  const awayTopPlayers = computed(() => awayStats.value.slice(0, 3))
  const focusLeader = computed(() => {
    if (!homeLeader.value) {
      return awayLeader.value
    }

    if (!awayLeader.value) {
      return homeLeader.value
    }

    return Number(homeLeader.value.points) >= Number(awayLeader.value.points)
      ? homeLeader.value
      : awayLeader.value
  })

  const homeTeamLabel = computed(
    () =>
      currentHomeTeam.value?.teamName ||
      currentMatch.value?.homeTeamName ||
      matchDetailPageCopy.homeFallbackTeam
  )
  const awayTeamLabel = computed(
    () =>
      currentAwayTeam.value?.teamName ||
      currentMatch.value?.awayTeamName ||
      matchDetailPageCopy.awayFallbackTeam
  )

  const heroTitle = computed(
    () => currentMatch.value?.matchName || matchDetailPageCopy.heroFallbackTitle
  )

  const heroDescription = computed(() => {
    if (!currentMatch.value) {
      return matchDetailPageCopy.heroFallbackDescription
    }

    return [
      currentMatch.value.displayTime || matchDetailPageCopy.toolbarWaitingTime,
      currentMatch.value.venue || matchDetailPageCopy.toolbarWaitingVenue,
      currentMatch.value.matchType || matchDetailPageCopy.statusWaiting
    ].join(' / ')
  })

  const heroMetrics = computed(() => [
    {
      value: currentMatch.value
        ? `${currentMatch.value.homeScore || fallbackValue} : ${currentMatch.value.awayScore || fallbackValue}`
        : `${fallbackValue} : ${fallbackValue}`,
      label: matchDetailPageCopy.metricScoreLabel,
      hint: currentMatch.value
        ? `${homeTeamLabel.value} vs ${awayTeamLabel.value}`
        : matchDetailPageCopy.waitingSample
    },
    {
      value: currentMatch.value?.statusLabel || fallbackValue,
      label: matchDetailPageCopy.metricStatusLabel,
      hint: currentMatch.value?.displayTime || matchDetailPageCopy.toolbarWaitingTime
    },
    {
      value: String(homeStats.value.length + awayStats.value.length || fallbackValue),
      label: matchDetailPageCopy.metricCoverageLabel,
      hint: currentMatch.value?.season || matchDetailPageCopy.waitingSample
    }
  ])

  const heroFootnote = computed(() => {
    if (currentMatch.value?.description) {
      return currentMatch.value.description
    }

    const statCount = homeStats.value.length + awayStats.value.length
    if (statCount) {
      return `已同步 ${statCount} 条球员 boxscore，可以直接向下查看双方数据。`
    }

    return matchDetailPageCopy.heroFallbackFootnote
  })

  const toolbarDateLabel = computed(
    () => currentMatch.value?.displayTime || matchDetailPageCopy.toolbarWaitingTime
  )
  const toolbarVenueLabel = computed(
    () => currentMatch.value?.venue || matchDetailPageCopy.toolbarWaitingVenue
  )
  const toolbarStatusLabel = computed(() =>
    loading.value
      ? matchDetailPageCopy.statusSyncing
      : currentMatch.value?.statusLabel || matchDetailPageCopy.statusWaiting
  )

  const homeInitial = computed(
    () => homeTeamLabel.value.slice(0, 1) || matchDetailPageCopy.missingInitial
  )
  const awayInitial = computed(
    () => awayTeamLabel.value.slice(0, 1) || matchDetailPageCopy.missingInitial
  )

  const heroFocusValue = computed(
    () => focusLeader.value?.playerName || matchDetailPageCopy.focusWaitingText
  )
  const heroFocusMeta = computed(() => {
    if (!focusLeader.value) {
      return `${homeTeamLabel.value} vs ${awayTeamLabel.value}`
    }

    return `${focusLeader.value.teamName} / PTS ${focusLeader.value.points} / REB ${focusLeader.value.rebounds} / AST ${focusLeader.value.assists}`
  })

  const scoreSummaryCards = computed(() => [
    {
      key: 'home-score',
      label: homeTeamLabel.value,
      value: currentMatch.value?.homeScore || fallbackValue,
      detail: homeLeader.value?.playerName || matchDetailPageCopy.focusWaitingText
    },
    {
      key: 'away-score',
      label: awayTeamLabel.value,
      value: currentMatch.value?.awayScore || fallbackValue,
      detail: awayLeader.value?.playerName || matchDetailPageCopy.focusWaitingText
    },
    {
      key: 'home-focus',
      label: '主队焦点',
      value: homeLeader.value?.playerName || fallbackValue,
      detail: homeLeader.value
        ? `PTS ${homeLeader.value.points} / REB ${homeLeader.value.rebounds} / AST ${homeLeader.value.assists}`
        : matchDetailPageCopy.focusWaitingText
    },
    {
      key: 'away-focus',
      label: '客队焦点',
      value: awayLeader.value?.playerName || fallbackValue,
      detail: awayLeader.value
        ? `PTS ${awayLeader.value.points} / REB ${awayLeader.value.rebounds} / AST ${awayLeader.value.assists}`
        : matchDetailPageCopy.focusWaitingText
    }
  ])

  const scoreContextLines = computed(() =>
    [
      currentMatch.value?.season ? `赛季：${currentMatch.value.season}` : '',
      currentMatch.value?.matchType ? `类型：${currentMatch.value.matchType}` : '',
      currentMatch.value?.statusLabel ? `状态：${currentMatch.value.statusLabel}` : '',
      currentMatch.value?.venue ? `场地：${currentMatch.value.venue}` : '',
      currentMatch.value?.description || ''
    ].filter(Boolean)
  )

  const coverageNotes = computed(() => [
    homeStats.value.length
      ? `主队已同步 ${homeStats.value.length} 条球员 boxscore，最高分为 ${homeLeader.value?.playerName || homeTeamLabel.value}。`
      : '主队球员数据还未返回，可先从比分和球队档案判断。',
    awayStats.value.length
      ? `客队已同步 ${awayStats.value.length} 条球员 boxscore，最高分为 ${awayLeader.value?.playerName || awayTeamLabel.value}。`
      : '客队球员数据还未返回，可先看对决背景和球队信息。',
    currentMatch.value?.description || heroFootnote.value
  ])

  const homeScoreNumber = computed(() => toNumber(currentMatch.value?.homeScore))
  const awayScoreNumber = computed(() => toNumber(currentMatch.value?.awayScore))
  const scoreGap = computed(() => Math.abs(homeScoreNumber.value - awayScoreNumber.value))
  const totalScore = computed(() => homeScoreNumber.value + awayScoreNumber.value)
  const syncedPlayerCount = computed(() => homeStats.value.length + awayStats.value.length)
  const paceValue = computed(() => totalScore.value > 0 ? String(totalScore.value) : fallbackValue)
  const maxLeadValue = computed(() => totalScore.value > 0 ? String(scoreGap.value) : fallbackValue)
  const avgGapValue = computed(() => syncedPlayerCount.value ? String(syncedPlayerCount.value) : fallbackValue)

  const gameStoryTitle = computed(() => {
    if (!currentMatch.value) {
      return '比赛脉络待同步'
    }

    if (currentMatch.value.status === '1') {
      return '比赛进行中'
    }

    return currentMatch.value.status === '2' ? '比赛已结束' : '等待开赛'
  })

  const gameStoryDetail = computed(() => {
    if (!currentMatch.value) {
      return matchDetailPageCopy.scoreContextFallback
    }

    if (totalScore.value <= 0) {
      return `${toolbarDateLabel.value} / ${toolbarVenueLabel.value}，暂未同步比分。`
    }

    const leader = homeScoreNumber.value >= awayScoreNumber.value ? homeTeamLabel.value : awayTeamLabel.value
    return `${leader} 当前领先 ${scoreGap.value} 分，已同步 ${syncedPlayerCount.value} 名球员 boxscore。`
  })

  const createComparisonRow = (label: string, homeValue: number, awayValue: number) => {
    const total = Math.max(homeValue + awayValue, 1)
    return {
      label,
      homeValue: String(homeValue),
      awayValue: String(awayValue),
      homePct: `${(homeValue / total) * 100}%`,
      awayPct: `${(awayValue / total) * 100}%`
    }
  }

  const comparisonRows = computed(() => {
    const homeTotals = {
      points: homeStats.value.reduce((sum, item) => sum + toNumber(item.points), 0),
      rebounds: homeStats.value.reduce((sum, item) => sum + toNumber(item.rebounds), 0),
      assists: homeStats.value.reduce((sum, item) => sum + toNumber(item.assists), 0)
    }
    const awayTotals = {
      points: awayStats.value.reduce((sum, item) => sum + toNumber(item.points), 0),
      rebounds: awayStats.value.reduce((sum, item) => sum + toNumber(item.rebounds), 0),
      assists: awayStats.value.reduce((sum, item) => sum + toNumber(item.assists), 0)
    }

    return [
      createComparisonRow('投篮火力', homeTotals.points, awayTotals.points),
      createComparisonRow('篮板占优', homeTotals.rebounds, awayTotals.rebounds),
      createComparisonRow('组织串联', homeTotals.assists, awayTotals.assists)
    ]
  })

  const hasReliableLiveStats = computed(() => syncedPlayerCount.value > 0 && totalScore.value > 0)

  return {
    homeLeader,
    awayLeader,
    homeTopPlayers,
    awayTopPlayers,
    focusLeader,
    heroTitle,
    heroDescription,
    heroMetrics,
    heroFootnote,
    toolbarDateLabel,
    toolbarVenueLabel,
    toolbarStatusLabel,
    homeTeamLabel,
    awayTeamLabel,
    homeInitial,
    awayInitial,
    heroFocusValue,
    heroFocusMeta,
    scoreSummaryCards,
    scoreContextLines,
    coverageNotes,
    paceValue,
    maxLeadValue,
    avgGapValue,
    gameStoryTitle,
    gameStoryDetail,
    comparisonRows,
    hasReliableLiveStats
  }
}
