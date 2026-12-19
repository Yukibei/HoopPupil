import {
  getBasketballDataFreshness,
  syncBasketballRealtimeData,
  type BasketballDataFreshness
} from '../../api/basketball-realtime.js'
import type { ApiBasicResponse } from '../../api/http.js'
import { formatDateTime, resolveErrorMessage } from '../format.js'

const LAST_CHECK_STORAGE_KEY = 'basketball.realtime.last-check-at'
const LAST_SYNC_STORAGE_KEY = 'basketball.realtime.last-sync-at'
const DEFAULT_STALE_HOURS = 12
const DEFAULT_MIN_CHECK_INTERVAL_MS = 3 * 60 * 1000

let cachedFreshness: BasketballDataFreshness | null = null
let cachedAt = 0
let inflightEnsure: Promise<BasketballRealtimeEnsureResult> | null = null

export interface BasketballRealtimeEnsureResult {
  freshness: BasketballDataFreshness | null
  freshnessSummary: string
  syncStatus: string
  syncTriggered: boolean
  warningMessage: string
  sourceType: string
  sourceNote: string
  syncedAt: string
}

interface EnsureBasketballRealtimeDataOptions {
  staleHours?: number
  force?: boolean
  autoSyncIfStale?: boolean
  minCheckIntervalMs?: number
}

const toText = (value: unknown, fallback = '') => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }
  return String(value)
}

const toRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {}

const toNumber = (value: unknown, fallback = 0) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : fallback
}

const normalizeStaleHours = (staleHours?: number) => {
  if (!Number.isFinite(staleHours as number)) {
    return DEFAULT_STALE_HOURS
  }
  return Math.max(1, Math.min(Math.trunc(staleHours as number), 168))
}

const formatLagText = (lagMinutes: number) => {
  if (lagMinutes < 0) {
    return '未知'
  }

  if (lagMinutes < 60) {
    return `${lagMinutes} 分钟`
  }

  const hours = Math.floor(lagMinutes / 60)
  const minutes = lagMinutes % 60
  return minutes > 0 ? `${hours} 小时 ${minutes} 分钟` : `${hours} 小时`
}

export const buildBasketballFreshnessSummary = (
  freshness: BasketballDataFreshness | null,
  syncStatus = 'checked'
) => {
  if (!freshness) {
    return ''
  }

  const dataSource = toText(freshness.dataSource, '本地数据')
  const latestSyncTime = formatDateTime(toText(freshness.latestSyncTime), '未同步')
  const lagMinutes = toNumber(freshness.lagMinutes, -1)
  const playerTotal = toNumber(freshness.playerTotal, 0)
  const missingAvatar = toNumber(freshness.playerMissingAvatar, 0)
  const avatarCoverage =
    toText(freshness.playerAvatarCoverageRate) ||
    (playerTotal > 0
      ? `${Math.max(playerTotal - missingAvatar, 0)}/${playerTotal}`
      : '--')
  const stale = Boolean(freshness.stale)

  const statusPrefix =
    syncStatus === 'synced' || syncStatus === 'realtime'
      ? '实时已刷新'
      : stale
        ? '数据可能过期'
        : '实时已校验'

  return `${statusPrefix} · 源 ${dataSource} · 最近同步 ${latestSyncTime} · 延迟 ${formatLagText(lagMinutes)} · 头像覆盖 ${avatarCoverage}`
}

const readLastCheckAt = () => toNumber(uni.getStorageSync(LAST_CHECK_STORAGE_KEY), 0)

const cacheFreshness = (freshness: BasketballDataFreshness | null) => {
  cachedFreshness = freshness
  cachedAt = Date.now()
  uni.setStorageSync(LAST_CHECK_STORAGE_KEY, cachedAt)
}

export const clearBasketballRealtimeCache = () => {
  cachedFreshness = null
  cachedAt = 0
  inflightEnsure = null
  uni.removeStorageSync(LAST_CHECK_STORAGE_KEY)
  uni.removeStorageSync(LAST_SYNC_STORAGE_KEY)
}

export interface BasketballResponseSourceMeta {
  sourceType: string
  sourceNote: string
  syncedAt: string
  warnings: string[]
}

const SOURCE_TYPE_PRIORITY: Record<string, number> = {
  simulated: 3,
  cached: 2,
  realtime: 1
}

const normalizeWarnings = (value: unknown) =>
  Array.isArray(value)
    ? Array.from(new Set(value.map((item) => toText(item).trim()).filter(Boolean)))
    : []

export const extractBasketballResponseSourceMeta = (
  response?: Partial<ApiBasicResponse> | null
): BasketballResponseSourceMeta => ({
  sourceType: toText(response?.sourceType).trim(),
  sourceNote: toText(response?.sourceNote).trim(),
  syncedAt: toText(response?.syncedAt).trim(),
  warnings: normalizeWarnings(response?.warnings)
})

export const mergeBasketballResponseSourceMeta = (
  ...responses: Array<Partial<ApiBasicResponse> | BasketballResponseSourceMeta | null | undefined>
): BasketballResponseSourceMeta => {
  const metas = responses
    .map((response) =>
      response && 'sourceType' in response && 'sourceNote' in response && 'syncedAt' in response && 'warnings' in response
        ? (response as BasketballResponseSourceMeta)
        : extractBasketballResponseSourceMeta(response as Partial<ApiBasicResponse> | null | undefined)
    )
    .filter((meta) => meta.sourceType || meta.sourceNote || meta.syncedAt || meta.warnings.length)

  if (!metas.length) {
    return {
      sourceType: '',
      sourceNote: '',
      syncedAt: '',
      warnings: []
    }
  }

  const primary = [...metas].sort((left, right) => {
    const priorityGap =
      (SOURCE_TYPE_PRIORITY[right.sourceType] || 0) - (SOURCE_TYPE_PRIORITY[left.sourceType] || 0)
    if (priorityGap !== 0) {
      return priorityGap
    }
    return right.sourceNote.length - left.sourceNote.length
  })[0]

  return {
    sourceType: primary.sourceType,
    sourceNote: primary.sourceNote,
    syncedAt: primary.syncedAt,
    warnings: Array.from(new Set(metas.flatMap((meta) => meta.warnings)))
  }
}

export const buildBasketballSourceSummary = (
  meta: BasketballResponseSourceMeta | null | undefined,
  fallback = ''
) => {
  if (!meta) {
    return fallback
  }

  const sourceLabel =
    meta.sourceType === 'simulated'
      ? '数据来源：模拟兜底'
      : meta.sourceType === 'cached'
        ? '数据来源：缓存快照'
        : meta.sourceType === 'realtime'
          ? '数据来源：实时同步'
          : ''

  const summary = Array.from(
    new Set([
      sourceLabel,
      meta.sourceNote,
      meta.syncedAt ? `同步时间 ${meta.syncedAt}` : '',
      ...meta.warnings
    ].filter(Boolean))
  ).join(' · ')

  return summary || fallback
}

export const ensureBasketballRealtimeData = async (
  options: EnsureBasketballRealtimeDataOptions = {}
): Promise<BasketballRealtimeEnsureResult> => {
  const staleHours = normalizeStaleHours(options.staleHours)
  const force = Boolean(options.force)
  const autoSyncIfStale = options.autoSyncIfStale !== false
  const minCheckIntervalMs = options.minCheckIntervalMs ?? DEFAULT_MIN_CHECK_INTERVAL_MS
  const now = Date.now()
  const lastCheckAt = Math.max(readLastCheckAt(), cachedAt)
  const shouldReuseCache = !force && cachedFreshness && now - lastCheckAt < minCheckIntervalMs

  if (shouldReuseCache) {
    return {
      freshness: cachedFreshness,
      freshnessSummary: buildBasketballFreshnessSummary(cachedFreshness, 'cached'),
      syncStatus: 'cached',
      syncTriggered: false,
      warningMessage: '',
      sourceType: '',
      sourceNote: '',
      syncedAt: ''
    }
  }

  if (inflightEnsure) {
    return inflightEnsure
  }

  inflightEnsure = (async () => {
    let freshness: BasketballDataFreshness | null = null
    let syncStatus = 'checked'
    let syncTriggered = false
    let warningMessage = ''
    let sourceType = ''
    let sourceNote = ''
    let syncedAt = ''

    try {
      const freshnessResponse = await getBasketballDataFreshness(staleHours)
      freshness = freshnessResponse.data || null

      if (autoSyncIfStale && freshness?.stale) {
        const syncResponse = await syncBasketballRealtimeData(staleHours, force)
        const syncPayload = toRecord(syncResponse.data)
        const coreSync = toRecord(syncPayload.coreSync)

        syncStatus = toText(syncPayload.status || coreSync.status, 'synced')
        syncTriggered = Boolean(
          syncPayload.triggered ?? coreSync.triggered ?? (syncStatus === 'synced' || syncStatus === 'realtime')
        )
        sourceType = toText(syncPayload.sourceType)
        sourceNote = toText(syncPayload.note)
        syncedAt = toText(syncPayload.syncedAt)
        warningMessage =
          toText(syncPayload.error) ||
          (sourceType && sourceType !== 'realtime' ? sourceNote : '') ||
          toText(coreSync.error)
        freshness =
          (syncPayload.after as BasketballDataFreshness | undefined) ||
          (coreSync.after as BasketballDataFreshness | undefined) ||
          (syncPayload.before as BasketballDataFreshness | undefined) ||
          (coreSync.before as BasketballDataFreshness | undefined) ||
          freshness

        if (syncTriggered || !freshness || freshness.stale) {
          try {
            const refreshed = await getBasketballDataFreshness(staleHours)
            freshness = refreshed.data || freshness
          } catch {
            // ignore freshness re-check errors and keep current snapshot
          }
        }
      }
    } catch (error) {
      syncStatus = 'failed'
      warningMessage = resolveErrorMessage(error, '实时数据校验失败，已展示当前快照。')
    } finally {
      cacheFreshness(freshness)
      if (syncTriggered) {
        uni.setStorageSync(LAST_SYNC_STORAGE_KEY, now)
      }
    }

    return {
      freshness,
      freshnessSummary: buildBasketballFreshnessSummary(freshness, syncStatus),
      syncStatus,
      syncTriggered,
      warningMessage,
      sourceType,
      sourceNote,
      syncedAt
    }
  })()

  try {
    return await inflightEnsure
  } finally {
    inflightEnsure = null
  }
}
