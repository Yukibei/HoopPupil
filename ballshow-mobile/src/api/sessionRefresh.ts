import { runtimeEnv } from '../utils/env.js'
import { normalizeRuntimeUrl } from '../utils/network/runtimeUrl.js'
import { resolveRuntimePlatform } from '../utils/platform.js'
import { notifySessionRefreshed } from '../utils/session.js'
import { getRefreshToken, setRefreshToken, setToken } from '../utils/storage.js'

export type SessionRefreshStatus = 'refreshed' | 'missing' | 'invalid' | 'failed'

interface RefreshTokenResponse {
  code?: number
  msg?: string
  token?: string
  refreshToken?: string
}

const APP_PLUS_CLIENT_HEADER_NAME = 'X-Ballshow-Client'
const APP_PLUS_CLIENT_VALUE = 'app-plus'

let pendingRefresh: Promise<SessionRefreshStatus> | null = null

const normalizeToken = (value?: string) => String(value || '').trim()

const buildRefreshUrl = () => normalizeRuntimeUrl(`${runtimeEnv.apiBaseUrl.replace(/\/$/, '')}/refreshToken`)

const buildRefreshHeader = (): Record<string, string> => ({
  'Content-Type': 'application/json',
  ...(resolveRuntimePlatform() === 'app-plus'
    ? { [APP_PLUS_CLIENT_HEADER_NAME]: APP_PLUS_CLIENT_VALUE }
    : {})
})

const refreshStoredSessionOnce = (): Promise<SessionRefreshStatus> => {
  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    return Promise.resolve('missing')
  }

  return new Promise<SessionRefreshStatus>((resolve) => {
    uni.request({
      url: buildRefreshUrl(),
      method: 'POST',
      data: { refreshToken },
      timeout: runtimeEnv.requestTimeout,
      header: buildRefreshHeader(),
      success: (response) => {
        const statusCode = response.statusCode ?? 500
        if (statusCode === 401) {
          resolve('invalid')
          return
        }

        if (statusCode < 200 || statusCode >= 300) {
          resolve('failed')
          return
        }

        const payload = response.data as RefreshTokenResponse | null
        if (payload?.code === 401) {
          resolve('invalid')
          return
        }

        if (typeof payload?.code === 'number' && payload.code !== 200) {
          resolve('failed')
          return
        }

        const nextToken = normalizeToken(payload?.token)
        const nextRefreshToken = normalizeToken(payload?.refreshToken)
        if (!nextToken || !nextRefreshToken) {
          resolve('failed')
          return
        }

        setToken(nextToken)
        setRefreshToken(nextRefreshToken)
        notifySessionRefreshed(nextToken)
        resolve('refreshed')
      },
      fail: () => {
        resolve('failed')
      }
    })
  })
}

export const refreshStoredSession = (): Promise<SessionRefreshStatus> => {
  if (pendingRefresh) {
    return pendingRefresh
  }

  pendingRefresh = refreshStoredSessionOnce().finally(() => {
    pendingRefresh = null
  })
  return pendingRefresh
}
