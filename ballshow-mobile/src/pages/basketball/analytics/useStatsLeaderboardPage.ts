import { computed, ref } from 'vue'
import {
  getBasketballLeaderboardSnapshot,
  type BasketballLeaderboardEntry as ApiLeaderboardEntry,
  type BasketballLeaderboardSnapshotPayload
} from '../../../api/basketball.js'
import { resolveErrorMessage } from '../../../utils/format.js'
import { resolveBasketballPlayerAvatarUrl } from '../../../utils/basketball/avatar.js'
import {
  BASKETBALL_LEADERBOARD_METRICS,
  BASKETBALL_LEADERBOARD_MODES,
  formatBasketballSeasonLabel,
  getBasketballLeaderboardMetricMeta,
  type BasketballLeaderboardEntry,
  type BasketballLeaderboardMetricKey,
  type BasketballLeaderboardMode,
  type BasketballLeaderboardSnapshot
} from '../../../utils/basketball/index.js'
import {
  buildBasketballSourceSummary,
  ensureBasketballRealtimeData,
  extractBasketballResponseSourceMeta
} from '../../../utils/basketball/realtime'

const POSITION_LABEL_MAP: Record<string, string> = {
  PG: '控球后卫',
  SG: '得分后卫',
  SF: '小前锋',
  PF: '大前锋',
  C: '中锋',
  G: '后卫',
  F: '前锋'
}

const toText = (value: unknown, fallback = '') => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

const toNumber = (value: unknown) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : 0
}

const toInteger = (value: unknown) => Math.max(0, Math.trunc(toNumber(value)))

const formatMetricValueText = (value: number, mode: BasketballLeaderboardMode) =>
  mode === 'seasonAverage'
    ? value.toFixed(1)
    : Number.isInteger(value)
      ? String(value)
      : value.toFixed(1)

const createEmptyModeLeaderboard = (): Record<BasketballLeaderboardMetricKey, BasketballLeaderboardEntry[]> => ({
  points: [],
  rebounds: [],
  assists: [],
  steals: [],
  blocks: []
})

const createEmptySnapshot = (): BasketballLeaderboardSnapshot => ({
  latestSeason: '未标记赛季',
  playerCount: 0,
  statCount: 0,
  seasonStatCount: 0,
  coverageText: '暂无比赛样本，等待同步后刷新。',
  leaderboards: {
    seasonAverage: createEmptyModeLeaderboard(),
    singleGame: createEmptyModeLeaderboard()
  }
})

const resolvePositionLabel = (position: unknown) => {
  const normalized = toText(position).trim().toUpperCase()
  if (!normalized) {
    return '位置待补全'
  }
  return POSITION_LABEL_MAP[normalized] || normalized
}

const normalizeLeaderboardEntry = (
  item: ApiLeaderboardEntry,
  mode: BasketballLeaderboardMode,
  latestSeason: string
): BasketballLeaderboardEntry | null => {
  const playerId = toText(item.playerId)
  if (!/^\d+$/.test(playerId.trim())) {
    return null
  }
  const playerName = toText(item.playerName, `球员 #${playerId || '--'}`)
  const teamName = toText(item.teamName, '未知球队')
  const season = toText(item.season, latestSeason)
  const matchId = toText(item.matchId)
  const value = toNumber(item.metricValue)
  const positionLabel = resolvePositionLabel(item.position)
  const sampleCount = toInteger(item.sampleCount)
  const seasonLabel = formatBasketballSeasonLabel(season || latestSeason || '未标记赛季')

  return {
    rank: toInteger(item.rank) || 0,
    playerId,
    playerName,
    teamId: toText(item.teamId),
    teamName,
    avatarUrl: resolveBasketballPlayerAvatarUrl({
      playerId,
      playerName,
      avatarUrl: toText(item.avatarUrl)
    }),
    positionLabel,
    season,
    matchId,
    value,
    valueText: formatMetricValueText(value, mode),
    contextText: mode === 'seasonAverage' ? `${seasonLabel} 赛季场均` : `比赛 #${matchId || '--'}`,
    supportingText: `${teamName} · ${positionLabel}`,
    badgeText: mode === 'seasonAverage' ? `${sampleCount} 场样本` : `${seasonLabel} 样本`
  }
}


const normalizeModeLeaderboard = (
  source: Partial<Record<BasketballLeaderboardMetricKey, ApiLeaderboardEntry[]>> | undefined,
  mode: BasketballLeaderboardMode,
  latestSeason: string
) => {
  const normalized = createEmptyModeLeaderboard()

  BASKETBALL_LEADERBOARD_METRICS.forEach((metric) => {
    normalized[metric.key] = (source?.[metric.key] || [])
      .map((item) => normalizeLeaderboardEntry(item, mode, latestSeason))
      .filter((item): item is BasketballLeaderboardEntry => Boolean(item))
  })

  return normalized
}

const normalizeSnapshot = (payload?: BasketballLeaderboardSnapshotPayload | null): BasketballLeaderboardSnapshot => {
  if (!payload) {
    return createEmptySnapshot()
  }

  const latestSeason = toText(payload.latestSeason, '未标记赛季')
  const snapshot: BasketballLeaderboardSnapshot = {
    latestSeason,
    playerCount: toInteger(payload.playerCount),
    statCount: toInteger(payload.statCount),
    seasonStatCount: toInteger(payload.seasonStatCount),
    coverageText: toText(
      payload.coverageText,
      `基于 ${formatBasketballSeasonLabel(latestSeason)} 赛季 ${toInteger(payload.seasonStatCount)} 场样本，覆盖 ${toInteger(payload.playerCount)} 名球员`
    ),
    leaderboards: {
      seasonAverage: normalizeModeLeaderboard(payload.leaderboards?.seasonAverage, 'seasonAverage', latestSeason),
      singleGame: normalizeModeLeaderboard(payload.leaderboards?.singleGame, 'singleGame', latestSeason)
    }
  }

  return snapshot
}

export const useStatsLeaderboardPage = () => {
  const activeMode = ref<BasketballLeaderboardMode>('seasonAverage')
  const activeMetric = ref<BasketballLeaderboardMetricKey>('points')
  const loading = ref(false)
  const errorMessage = ref('')
  const dataFreshnessSummary = ref('')
  const realtimeWarning = ref('')
  const sourceNote = ref('')
  const sourceSyncedAt = ref('')
  const snapshot = ref<BasketballLeaderboardSnapshot | null>(null)

  const modeOptions = BASKETBALL_LEADERBOARD_MODES
  const metricOptions = BASKETBALL_LEADERBOARD_METRICS

  const activeMetricMeta = computed(() => getBasketballLeaderboardMetricMeta(activeMetric.value))
  const leaderboardEntries = computed(
    () => snapshot.value?.leaderboards[activeMode.value][activeMetric.value] || []
  )
  const featuredLeader = computed(() => leaderboardEntries.value[0] || null)
  const activeUnitLabel = computed(() =>
    activeMode.value === 'seasonAverage'
      ? activeMetricMeta.value.seasonUnitLabel
      : activeMetricMeta.value.singleGameUnitLabel
  )

  const heroMetrics = computed(() => [
    {
      value: snapshot.value ? formatBasketballSeasonLabel(snapshot.value.latestSeason) : '--',
      label: '主样本赛季',
      hint: activeMode.value === 'seasonAverage' ? '实时场均榜单' : '实时单场榜单'
    },
    {
      value: snapshot.value ? String(snapshot.value.playerCount) : '--',
      label: '球员样本',
      hint: snapshot.value ? '最新赛季覆盖球员数' : '等待加载'
    },
    {
      value: snapshot.value ? String(snapshot.value.seasonStatCount) : '--',
      label: '比赛样本',
      hint: snapshot.value ? `总计 ${snapshot.value.statCount} 条比赛统计` : '等待加载'
    }
  ])

  const modeDescription = computed(() =>
    activeMode.value === 'seasonAverage'
      ? '已切换为后端实时聚合的最新赛季场均榜，优先反映稳定产出。'
      : '已切换为后端实时聚合的最新赛季单场榜，优先反映高光上限。'
  )

  const leaderboardDescription = computed(() => {
    if (!featuredLeader.value) {
      return '当前样本还没有形成可读榜单，稍后下拉刷新即可重试。'
    }

    return `当前 ${activeMetricMeta.value.label} 榜首是 ${featuredLeader.value.playerName}。`
  })

  const coverageNotes = computed(() => {
    if (!snapshot.value) {
      const notes = ['等待载入实时榜单后生成统计说明。']
      if (sourceNote.value) {
        notes.unshift(sourceNote.value)
      }
      const realtimeNote = realtimeWarning.value || dataFreshnessSummary.value
      if (realtimeNote) {
        notes.unshift(realtimeNote)
      }
      return notes
    }

    const notes = [snapshot.value.coverageText]
    if (sourceNote.value) {
      notes.unshift(sourceNote.value)
    }
    const realtimeNote = realtimeWarning.value || dataFreshnessSummary.value
    if (realtimeNote) {
      notes.unshift(realtimeNote)
    }
    notes.push('当前榜单已切换为后端实时聚合结果，不再使用前端分页抽样拼榜。')
    notes.push('如刚完成同步，下拉刷新即可拿到最新榜单。')
    return notes
  })

  const selectMode = (mode: BasketballLeaderboardMode) => {
    activeMode.value = mode
  }

  const selectMetric = (metric: BasketballLeaderboardMetricKey) => {
    activeMetric.value = metric
  }

  const loadPage = async () => {
    loading.value = true
    errorMessage.value = ''
    realtimeWarning.value = ''
    sourceNote.value = ''
    sourceSyncedAt.value = ''

    try {
      const realtimeResult = await ensureBasketballRealtimeData({
        staleHours: 12,
        autoSyncIfStale: true
      })
      dataFreshnessSummary.value = realtimeResult.freshnessSummary
      realtimeWarning.value = realtimeResult.warningMessage

      const response = await getBasketballLeaderboardSnapshot(10)
      snapshot.value = normalizeSnapshot(response.data)
      const responseMeta = extractBasketballResponseSourceMeta(response)
      sourceNote.value = buildBasketballSourceSummary(responseMeta)
      sourceSyncedAt.value = responseMeta.syncedAt
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '篮球排行榜数据加载失败')
    } finally {
      loading.value = false
    }
  }

  return {
    activeMode,
    activeMetric,
    loading,
    errorMessage,
    dataFreshnessSummary,
    realtimeWarning,
    sourceNote,
    sourceSyncedAt,
    snapshot,
    modeOptions,
    metricOptions,
    activeMetricMeta,
    leaderboardEntries,
    featuredLeader,
    activeUnitLabel,
    heroMetrics,
    modeDescription,
    leaderboardDescription,
    coverageNotes,
    selectMode,
    selectMetric,
    loadPage
  }
}
