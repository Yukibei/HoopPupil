import { writeDiagnosticLog } from './app/diagnosticLog'

type QueryValue = string | number | boolean | null | undefined

interface PageLike {
  route?: string
  options?: Record<string, string | undefined>
}

interface OpenLoginOptions {
  redirect?: string
  username?: string
  mode?: 'navigateTo' | 'redirectTo'
}

const LOGIN_PAGE_PATH = '/pages/login/index'
const HOME_PAGE_PATH = '/pages/index/index'
const AUTH_NAV_LOG_PREFIX = '[ballshow-mobile][auth-nav]'

export const buildPageUrl = (path: string, params: Record<string, QueryValue>): string => {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && String(value).length > 0)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&')

  if (!query) {
    return path
  }

  return `${path}?${query}`
}

export const getCurrentPageUrl = (): string => {
  const pages = getCurrentPages() as unknown as PageLike[]
  const currentPage = pages[pages.length - 1]

  if (!currentPage?.route) {
    return HOME_PAGE_PATH
  }

  return buildPageUrl(`/${currentPage.route}`, currentPage.options || {})
}

export const openLoginPage = (options: OpenLoginOptions = {}) => {
  const loginUrl = buildPageUrl(LOGIN_PAGE_PATH, {
    redirect: options.redirect,
    username: options.username
  })

  if (options.mode === 'redirectTo') {
    uni.redirectTo({ url: loginUrl })
    return
  }

  uni.navigateTo({ url: loginUrl })
}

export const resolveRedirectUrl = (redirect?: string): string => {
  if (!redirect) {
    return HOME_PAGE_PATH
  }

  try {
    const decoded = decodeURIComponent(redirect)
    return decoded.startsWith('/') ? decoded : `/${decoded}`
  } catch {
    return redirect.startsWith('/') ? redirect : `/${redirect}`
  }
}

export const redirectAfterLogin = (redirect?: string) => {
  const url = resolveRedirectUrl(redirect)
  writeDiagnosticLog(AUTH_NAV_LOG_PREFIX, 'redirectAfterLogin:start', { redirect, url })

  uni.reLaunch({
    url,
    success: () => {
      writeDiagnosticLog(AUTH_NAV_LOG_PREFIX, 'redirectAfterLogin:success', { url })
    },
    fail: (error) => {
      writeDiagnosticLog(AUTH_NAV_LOG_PREFIX, 'redirectAfterLogin:fail', {
        url,
        message: error?.errMsg || String(error)
      }, 'error')
    },
    complete: () => {
      writeDiagnosticLog(AUTH_NAV_LOG_PREFIX, 'redirectAfterLogin:complete', { url })
    }
  })
}
