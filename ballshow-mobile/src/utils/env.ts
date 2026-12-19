export interface RuntimeEnv {
  appName: string
  apiBaseUrl: string
  requestTimeout: number
}

interface ViteEnvLike {
  VITE_APP_NAME?: string
  VITE_API_BASE_URL?: string
  VITE_API_BASE_URL_APP_PLUS?: string
  VITE_API_BASE_URL_MP_WEIXIN?: string
  VITE_REQUEST_TIMEOUT?: string
}

const viteEnv = ((import.meta as ImportMeta & { env?: ViteEnvLike }).env || {}) as ViteEnvLike

const normalizeRequestTimeout = (rawValue: string | undefined): number => {
  const parsedValue = Number(rawValue)

  if (Number.isFinite(parsedValue) && parsedValue > 0) {
    return parsedValue
  }

  return 15000
}

const normalizeApiBaseUrl = (rawValue: string | undefined): string => {
  if (typeof rawValue === 'string' && rawValue.trim().length > 0) {
    return rawValue.trim()
  }

  return 'http://localhost:8080'
}

const resolveApiBaseUrl = () => {
  const defaultApiBaseUrl = viteEnv.VITE_API_BASE_URL
  const appPlusApiBaseUrl =
    typeof viteEnv.VITE_API_BASE_URL_APP_PLUS === 'string'
      ? viteEnv.VITE_API_BASE_URL_APP_PLUS
      : defaultApiBaseUrl
  const mpWeixinApiBaseUrl =
    typeof viteEnv.VITE_API_BASE_URL_MP_WEIXIN === 'string'
      ? viteEnv.VITE_API_BASE_URL_MP_WEIXIN
      : defaultApiBaseUrl

  // #ifdef APP-PLUS
  return normalizeApiBaseUrl(appPlusApiBaseUrl)
  // #endif
  // #ifdef MP-WEIXIN
  return normalizeApiBaseUrl(mpWeixinApiBaseUrl)
  // #endif

  return normalizeApiBaseUrl(defaultApiBaseUrl)
}

export const runtimeEnv: RuntimeEnv = {
  appName: viteEnv.VITE_APP_NAME || '智瞳篮途',
  apiBaseUrl: resolveApiBaseUrl(),
  requestTimeout: normalizeRequestTimeout(viteEnv.VITE_REQUEST_TIMEOUT)
}
