import { buildPageUrl, getCurrentPageUrl } from '../utils/auth.js'
import { canUseAppPlusXhr, performAppPlusXhr } from './runtime/appPlusXhr.js'
import { canUseAppPlusFetch, performAppPlusFetch } from './runtime/appPlusFetch.js'
import { runtimeEnv } from '../utils/env.js'
import { normalizeRuntimeUrl } from '../utils/network/runtimeUrl.js'
import { resolveRuntimePlatform } from '../utils/platform.js'
import { notifySessionInvalidated } from '../utils/session.js'
import { refreshStoredSession } from './sessionRefresh.js'
import { clearCachedUserProfile, clearRefreshToken, clearToken, getToken } from '../utils/storage.js'

/** 后端统一响应基础结构 */
export interface ApiBasicResponse {
  code: number
  msg?: string
  sourceType?: string
  sourceNote?: string
  syncedAt?: string
  warnings?: string[]
}

/** 后端统一分页响应 */
export interface ApiPagedResponse<T> extends ApiBasicResponse {
  rows: T[]
  total: number
}

/** 后端统一数据响应 */
export interface ApiDataResponse<T> extends ApiBasicResponse {
  data: T
}

export type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'OPTIONS' | 'HEAD'

export interface HttpRequestOptions<TBody = unknown> {
  timeout?: number
  url: string
  method?: RequestMethod
  data?: TBody
  auth?: boolean
  header?: Record<string, string>
  successCodes?: number[]
}

export interface HttpUploadOptions {
  url: string
  filePath: string
  name?: string
  auth?: boolean
  header?: Record<string, string>
  formData?: Record<string, string>
  successCodes?: number[]
}

export interface HttpUploadFileItem {
  filePath: string
  name?: string
}

export interface HttpMultiUploadOptions {
  url: string
  files: HttpUploadFileItem[]
  auth?: boolean
  header?: Record<string, string>
  formData?: Record<string, string>
  successCodes?: number[]
}

interface BackendEnvelope {
  code?: number
  msg?: string
}

interface UploadCallbackResult {
  statusCode?: number
  data: string
}

const LOGIN_PAGE_PATH = '/pages/login/index'
const UNAUTHORIZED_MESSAGE = '登录已过期，请重新登录'
const APP_PLUS_CLIENT_HEADER_NAME = 'X-Ballshow-Client'
const APP_PLUS_CLIENT_VALUE = 'app-plus'
const APP_PLUS_NATIVE_HTTP_ENABLED = import.meta.env.VITE_APP_PLUS_NATIVE_HTTP === '1'
let redirectingToLogin = false

class UnauthorizedApiError extends Error {
  readonly detail: string

  constructor(detail = '') {
    super(UNAUTHORIZED_MESSAGE)
    this.name = 'UnauthorizedApiError'
    this.detail = detail
  }
}

const getLoginRedirectUrl = () => {
  const currentPageUrl = getCurrentPageUrl()
  return currentPageUrl.startsWith(LOGIN_PAGE_PATH)
    ? LOGIN_PAGE_PATH
    : buildPageUrl(LOGIN_PAGE_PATH, { redirect: currentPageUrl })
}

const buildUnauthorizedDetail = (source: string, detail: string) =>
  detail ? `${source} ${detail}` : source

const handleUnauthorized = (detail = '') => {
  console.warn(
    '[ballshow-mobile][auth]',
    `[http] unauthorized ${buildUnauthorizedDetail('triggered', detail)} page=${getCurrentPageUrl()}`
  )
  notifySessionInvalidated()
  clearToken()
  clearRefreshToken()
  clearCachedUserProfile()

  if (redirectingToLogin) {
    return
  }

  redirectingToLogin = true
  uni.reLaunch({
    url: getLoginRedirectUrl(),
    complete: () => {
      redirectingToLogin = false
    }
  })
}

const rejectUnauthorized = (reject: (reason?: unknown) => void, detail = '') => {
  reject(new UnauthorizedApiError(detail))
}

const rejectAndHandleUnauthorized = (reject: (reason?: unknown) => void, detail = '') => {
  handleUnauthorized(detail)
  reject(new Error(UNAUTHORIZED_MESSAGE))
}

const resolveUrl = (url: string): string => {
  const absoluteUrl =
    url.startsWith('http://') || url.startsWith('https://')
      ? url
      : `${runtimeEnv.apiBaseUrl}${url}`

  return normalizeRuntimeUrl(absoluteUrl)
}

const buildRuntimeHeader = (): Record<string, string> =>
  resolveRuntimePlatform() === 'app-plus'
    ? { [APP_PLUS_CLIENT_HEADER_NAME]: APP_PLUS_CLIENT_VALUE }
    : {}

const shouldTryAppPlusNativeTransport = () => APP_PLUS_NATIVE_HTTP_ENABLED

const shouldFallbackAppPlusTransport = (error: unknown) => {
  if (error instanceof UnauthorizedApiError) {
    return false
  }

  const message = error instanceof Error ? error.message : String(error)

  if (message.includes(UNAUTHORIZED_MESSAGE) || message.includes('业务请求失败')) {
    return false
  }

  const statusCodeMatch = message.match(/接口请求失败，状态码：(-?\d+)/)
  if (statusCodeMatch) {
    const statusCode = Number(statusCodeMatch[1])
    return !Number.isFinite(statusCode) || statusCode <= 0
  }

  return true
}

const shouldEncodeRequestDataInQuery = (method: RequestMethod) => method === 'GET' || method === 'HEAD'

const encodeQueryValue = (value: unknown) => encodeURIComponent(String(value))

const appendQueryString = (url: string, data: unknown) => {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data instanceof ArrayBuffer) {
    return url
  }

  const queryParts: string[] = []

  Object.entries(data as Record<string, unknown>).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') {
          queryParts.push(`${encodeQueryValue(key)}=${encodeQueryValue(item)}`)
        }
      })
      return
    }

    queryParts.push(`${encodeQueryValue(key)}=${encodeQueryValue(value)}`)
  })

  const queryString = queryParts.join('&')
  if (!queryString) {
    return url
  }

  return `${url}${url.includes('?') ? '&' : '?'}${queryString}`
}

const requestOnce = async <TResponse, TBody = unknown>(options: HttpRequestOptions<TBody>): Promise<TResponse> => {
  const token = getToken()
  const successCodes = options.successCodes || [200]
  const requestMethod = options.method ?? 'GET'
  const requestUrl = resolveUrl(
    shouldEncodeRequestDataInQuery(requestMethod)
      ? appendQueryString(options.url, options.data)
      : options.url
  )
  const requestData = shouldEncodeRequestDataInQuery(requestMethod) ? undefined : options.data
  const requestHeader = {
    'Content-Type': 'application/json',
    ...buildRuntimeHeader(),
    ...(options.auth === false || token.length === 0
      ? {}
      : { Authorization: `Bearer ${token}` }),
    ...options.header
  }

  if (resolveRuntimePlatform() === 'app-plus' && shouldTryAppPlusNativeTransport()) {
    const transportFallbackReasons: string[] = []

    if (canUseAppPlusXhr()) {
      try {
        const response = await performAppPlusXhr<TResponse | BackendEnvelope>({
          url: requestUrl,
          method: requestMethod,
          data: requestData,
          timeout: options.timeout ?? runtimeEnv.requestTimeout,
          header: requestHeader
        })

        const statusCode = response.statusCode ?? 0

        if (statusCode === 401) {
          throw new UnauthorizedApiError(`transport=app-plus-xhr status=401 url=${requestUrl}`)
        }

        if (statusCode < 200 || statusCode >= 300) {
          throw new Error(`接口请求失败，状态码：${statusCode} [${requestUrl}]`)
        }

        const payload = response.data as BackendEnvelope

        if (typeof payload === 'object' && payload !== null && typeof payload.code === 'number') {
          if (payload.code === 401) {
            throw new UnauthorizedApiError(`transport=app-plus-xhr payloadCode=401 url=${requestUrl}`)
          }

          if (!successCodes.includes(payload.code)) {
            throw new Error(payload.msg || `业务请求失败，错误码：${payload.code}`)
          }
        }

        return response.data as TResponse
      } catch (error) {
        if (error instanceof UnauthorizedApiError) {
          throw error
        }
        if (!shouldFallbackAppPlusTransport(error)) {
          throw error
        }
        transportFallbackReasons.push(`[app-plus-xhr] ${error instanceof Error ? error.message : String(error)}`)
      }
    }

    if (canUseAppPlusFetch()) {
      try {
        const response = await performAppPlusFetch<TResponse | BackendEnvelope>({
          url: requestUrl,
          method: requestMethod,
          data: requestData,
          timeout: options.timeout ?? runtimeEnv.requestTimeout,
          header: requestHeader
        })

        const statusCode = response.statusCode ?? 0

        if (statusCode === 401) {
          throw new UnauthorizedApiError(`transport=app-plus-fetch status=401 url=${requestUrl}`)
        }

        if (statusCode < 200 || statusCode >= 300) {
          throw new Error(`接口请求失败，状态码：${statusCode} [${requestUrl}]`)
        }

        const payload = response.data as BackendEnvelope

        if (typeof payload === 'object' && payload !== null && typeof payload.code === 'number') {
          if (payload.code === 401) {
            throw new UnauthorizedApiError(`transport=app-plus-fetch payloadCode=401 url=${requestUrl}`)
          }

          if (!successCodes.includes(payload.code)) {
            throw new Error(payload.msg || `业务请求失败，错误码：${payload.code}`)
          }
        }

        return response.data as TResponse
      } catch (error) {
        if (error instanceof UnauthorizedApiError) {
          throw error
        }
        if (!shouldFallbackAppPlusTransport(error)) {
          throw error
        }
        transportFallbackReasons.push(`[app-plus-fetch] ${error instanceof Error ? error.message : String(error)}`)
      }
    }

    if (transportFallbackReasons.length > 0) {
      console.warn('[ballshow-mobile] app-plus transport fallback to uni.request', {
        url: requestUrl,
        method: requestMethod,
        reasons: transportFallbackReasons
      })
    }
  }

  return new Promise<TResponse>((resolve, reject) => {
    uni.request({
      url: requestUrl,
      method: requestMethod,
      data: requestData as string | Record<string, unknown> | ArrayBuffer | undefined,
      timeout: options.timeout ?? runtimeEnv.requestTimeout,
      header: requestHeader,
      success: (response) => {
        const statusCode = response.statusCode ?? 500

        if (statusCode === 401) {
          rejectUnauthorized(reject, `transport=uni.request status=401 url=${requestUrl}`)
          return
        }

        if (statusCode < 200 || statusCode >= 300) {
          reject(new Error(`接口请求失败，状态码：${statusCode}`))
          return
        }

        const payload = response.data as BackendEnvelope

        if (typeof payload === 'object' && payload !== null && typeof payload.code === 'number') {
          if (payload.code === 401) {
            rejectUnauthorized(reject, `transport=uni.request payloadCode=401 url=${requestUrl}`)
            return
          }

          if (!successCodes.includes(payload.code)) {
            reject(new Error(payload.msg || `业务请求失败，错误码：${payload.code}`))
            return
          }
        }

        resolve(response.data as TResponse)
      },
      fail: (error) => {
        const reason = error.errMsg || '网络请求失败'
        reject(new Error(`${reason} [${requestUrl}]`))
      }
    })
  })
}

export const request = async <TResponse, TBody = unknown>(options: HttpRequestOptions<TBody>): Promise<TResponse> => {
  try {
    return await requestOnce<TResponse, TBody>(options)
  } catch (error) {
    if (!(error instanceof UnauthorizedApiError) || options.auth === false) {
      throw error
    }

    const refreshStatus = await refreshStoredSession()
    if (refreshStatus === 'refreshed') {
      return requestOnce<TResponse, TBody>(options)
    }

    if (refreshStatus === 'failed') {
      throw error
    }

    handleUnauthorized(error.detail)
    throw new Error(UNAUTHORIZED_MESSAGE)
  }
}

const buildAuthHeader = (token: string, auth = true, header?: Record<string, string>) => ({
  ...buildRuntimeHeader(),
  ...(auth === false || token.length === 0 ? {} : { Authorization: `Bearer ${token}` }),
  ...header
})

const resolveUploadResponse = <TResponse>(
  response: UploadCallbackResult,
  successCodes: number[]
): TResponse => {
  const statusCode = response.statusCode ?? 500

  if (statusCode === 401) {
    handleUnauthorized(`transport=upload status=401`)
    throw new Error(UNAUTHORIZED_MESSAGE)
  }

  if (statusCode < 200 || statusCode >= 300) {
    throw new Error(`上传失败，状态码：${statusCode}`)
  }

  const payload = JSON.parse(response.data) as BackendEnvelope

  if (payload.code === 401) {
    handleUnauthorized(`transport=upload payloadCode=401`)
    throw new Error(UNAUTHORIZED_MESSAGE)
  }

  if (typeof payload.code === 'number' && !successCodes.includes(payload.code)) {
    throw new Error(payload.msg || `上传失败，错误码：${payload.code}`)
  }

  return payload as TResponse
}

export const uploadFile = async <TResponse>(options: HttpUploadOptions): Promise<TResponse> => {
  const token = getToken()
  const successCodes = options.successCodes || [200]

  return new Promise<TResponse>((resolve, reject) => {
    uni.uploadFile({
      url: resolveUrl(options.url),
      filePath: options.filePath,
      name: options.name || 'file',
      formData: options.formData,
      timeout: runtimeEnv.requestTimeout,
      header: buildAuthHeader(token, options.auth, options.header),
      success: (response) => {
        const statusCode = response.statusCode ?? 500

        if (statusCode === 401) {
          rejectAndHandleUnauthorized(reject, `transport=uni.uploadFile status=401 url=${resolveUrl(options.url)}`)
          return
        }

        if (statusCode < 200 || statusCode >= 300) {
          reject(new Error(`上传失败，状态码：${statusCode}`))
          return
        }

        try {
          const payload = JSON.parse(response.data) as BackendEnvelope

          if (payload.code === 401) {
            rejectAndHandleUnauthorized(reject, `transport=uni.uploadFile payloadCode=401 url=${resolveUrl(options.url)}`)
            return
          }

          if (typeof payload.code === 'number' && !successCodes.includes(payload.code)) {
            reject(new Error(payload.msg || `上传失败，错误码：${payload.code}`))
            return
          }

          resolve(payload as TResponse)
        } catch {
          reject(new Error('上传响应解析失败'))
        }
      },
      fail: (error) => {
        reject(new Error(error.errMsg || '附件上传失败'))
      }
    })
  })
}

export const uploadFiles = async <TResponse>(options: HttpMultiUploadOptions): Promise<TResponse> => {
  const token = getToken()
  const successCodes = options.successCodes || [200]

  return new Promise<TResponse>((resolve, reject) => {
    uni.uploadFile({
      url: resolveUrl(options.url),
      files: options.files.map((item) => ({
        name: item.name || 'file',
        uri: item.filePath
      })),
      formData: options.formData,
      timeout: runtimeEnv.requestTimeout,
      header: buildAuthHeader(token, options.auth, options.header),
      success: (response) => {
        try {
          resolve(resolveUploadResponse<TResponse>(response as UploadCallbackResult, successCodes))
        } catch (error) {
          reject(error instanceof Error ? error : new Error('上传响应解析失败'))
        }
      },
      fail: (error) => {
        reject(new Error(error.errMsg || '附件上传失败'))
      }
    })
  })
}
