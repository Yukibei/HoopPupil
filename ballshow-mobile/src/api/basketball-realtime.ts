import { request, type ApiDataResponse } from './http.js'

export interface BasketballDataFreshness {
  dataSource?: string
  staleHoursThreshold?: number | string
  latestSyncTime?: string
  lagMinutes?: number | string
  stale?: boolean
  playerTotal?: number | string
  playerMissingAvatar?: number | string
  playerAvatarCoverageRate?: string
  teamTotal?: number | string
  teamMissingLogo?: number | string
  teamLogoCoverageRate?: string
}

export interface BasketballRealtimeSyncResult {
  status?: string
  triggered?: boolean
  before?: BasketballDataFreshness
  after?: BasketballDataFreshness
  syncDetail?: Record<string, unknown>
  error?: string
  sourceType?: string
  note?: string
  syncedAt?: string
  warnings?: string[]
  coreSync?: {
    status?: string
    triggered?: boolean
    before?: BasketballDataFreshness
    after?: BasketballDataFreshness
    syncDetail?: Record<string, unknown>
    error?: string
  }
}

export const getBasketballDataFreshness = (staleHours = 12) =>
  request<ApiDataResponse<BasketballDataFreshness>>({
    url: '/basketball/player/data-freshness',
    method: 'GET',
    data: { staleHours }
  })

export const syncBasketballRealtimeData = (staleHours = 12, force = false) =>
  request<ApiDataResponse<BasketballRealtimeSyncResult>>({
    url: `/basketball/player/sync-realtime?staleHours=${encodeURIComponent(String(staleHours))}&force=${force ? 'true' : 'false'}`,
    method: 'POST'
  })
