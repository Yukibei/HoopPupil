import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  MARKET_PAGE_ROUTES,
  resolvePoseTrainingRoute
} from '../../pageRoutes.js'

interface CurrentPageLike {
  route?: string
}

const MAIN_TAB_ROUTES = new Set<string>([
  '/pages/index/index',
  AI_PAGE_ROUTES.center,
  '/pages/message/index',
  '/pages/community/center/index',
  '/pages/mine/index'
])

const ROUTE_ALLOWLIST = new Set<string>([
  AI_PAGE_ROUTES.center,
  AI_PAGE_ROUTES.assistant,
  AI_PAGE_ROUTES.avatar,
  AI_PAGE_ROUTES.pose,
  AI_PAGE_ROUTES.poseMatch,
  AI_PAGE_ROUTES.poseReport,
  AI_PAGE_ROUTES.poseTraining,
  AI_PAGE_ROUTES.poseTrainingReview,
  AI_PAGE_ROUTES.poseTrainingPlan,
  AI_PAGE_ROUTES.poseTrainingRecords,
  AI_PAGE_ROUTES.reid,
  AI_PAGE_ROUTES.reidHistory,
  AI_PAGE_ROUTES.reidFeedback,
  AI_PAGE_ROUTES.reidVideo,
  AI_PAGE_ROUTES.scout,
  AI_PAGE_ROUTES.scoutReport,
  BASKETBALL_PAGE_ROUTES.center,
  BASKETBALL_PAGE_ROUTES.shotChart,
  BASKETBALL_PAGE_ROUTES.playerDetail,
  BASKETBALL_PAGE_ROUTES.teamDetail,
  BASKETBALL_PAGE_ROUTES.matchDetail,
  COMMUNITY_PAGE_ROUTES.center,
  COMMUNITY_PAGE_ROUTES.detail,
  COMMUNITY_PAGE_ROUTES.create,
  MARKET_PAGE_ROUTES.center,
  MARKET_PAGE_ROUTES.verify,
  MARKET_PAGE_ROUTES.publish,
  MARKET_PAGE_ROUTES.trend,
  MARKET_PAGE_ROUTES.trades
])

const FLOATING_HIDDEN_PREFIXES = [
  '/pages/login/',
  '/pages/register/',
  '/pages/index/boot',
  '/pages/message/call-app/',
  '/pages/debug/',
  AI_PAGE_ROUTES.poseTrainingShell,
  COMMUNITY_PAGE_ROUTES.create,
  '/pages/market/checkout',
  '/pages/market/publish',
  '/pages/market/refunds'
] as const

const WEB_TO_MOBILE_ROUTE_MAP: Record<string, string | (() => string)> = {
  '/index': '/pages/index/index',
  '/user/profile': '/pages/mine/index',
  '/ai-pose/match': AI_PAGE_ROUTES.poseMatch,
  '/ai-pose/analyze': AI_PAGE_ROUTES.pose,
  '/ai-pose/stgcn': AI_PAGE_ROUTES.pose,
  '/ai-pose/training': resolvePoseTrainingRoute,
  '/reid/smart-search': AI_PAGE_ROUTES.reid,
  '/reid/video-search': AI_PAGE_ROUTES.reidVideo,
  '/basketball/shot-chart': BASKETBALL_PAGE_ROUTES.shotChart,
  '/basketball/ai-report': AI_PAGE_ROUTES.scoutReport,
  '/lifestyle/market': MARKET_PAGE_ROUTES.center,
  '/community/post': COMMUNITY_PAGE_ROUTES.center,
  '/community/post/edit': COMMUNITY_PAGE_ROUTES.create,
  '/community/post/create': COMMUNITY_PAGE_ROUTES.create
}

const EXPLICIT_ROUTE_PATTERN =
  /\/(?:pages\/[A-Za-z0-9_./-]+|ai-pose\/[A-Za-z0-9_./-]+|reid\/[A-Za-z0-9_./-]+|basketball\/[A-Za-z0-9_./-]+|lifestyle\/[A-Za-z0-9_./-]+|community\/[A-Za-z0-9_./-]+|index|user\/[A-Za-z0-9_./-]+)(?:\?[A-Za-z0-9_./%=&:+-]+)?/

export const extractExplicitMobileRouteCommand = (content?: string) => {
  const compact = String(content || '').trim().replace(/\s+/g, '')
  if (!compact) {
    return ''
  }
  const matchedRoute = compact.match(EXPLICIT_ROUTE_PATTERN)?.[0] || ''
  if (!matchedRoute) {
    return ''
  }
  return canAutoNavigateToRoute(matchedRoute) ? resolveMobileAgentRoute(matchedRoute) : ''
}

export const normalizeRoutePath = (route?: string) => {
  const path = String(route || '').split('#')[0].split('?')[0].trim()
  if (!path) {
    return ''
  }
  return path.startsWith('/') ? path : `/${path}`
}

const splitRouteForMapping = (route?: string) => {
  const hashlessRoute = String(route || '').trim().split('#')[0]
  const [rawPath, rawQuery = ''] = hashlessRoute.split('?')
  return {
    path: normalizeRoutePath(rawPath),
    query: rawQuery.trim()
  }
}

const appendRouteQuery = (route: string, query: string) => {
  if (!query) {
    return route
  }

  return `${route}${route.includes('?') ? '&' : '?'}${query}`
}

const resolveMappedRoute = (path: string) => {
  const mappedRoute = WEB_TO_MOBILE_ROUTE_MAP[path]
  if (typeof mappedRoute === 'function') {
    return mappedRoute()
  }
  return mappedRoute || ''
}

export const resolveMobileAgentRoute = (route?: string) => {
  const originalRoute = String(route || '').trim()
  const { path, query } = splitRouteForMapping(originalRoute)
  const mappedRoute = resolveMappedRoute(path)
  return mappedRoute ? appendRouteQuery(mappedRoute, query) : originalRoute
}

const getCurrentH5RoutePath = () => {
  // #ifdef H5
  if (typeof window === 'undefined') {
    return ''
  }

  const hashPath = window.location.hash.replace(/^#/, '')
  if (hashPath) {
    return normalizeRoutePath(hashPath)
  }

  return normalizeRoutePath(window.location.pathname)
  // #endif
  return ''
}

export const getCurrentRoutePath = () => {
  const h5Route = getCurrentH5RoutePath()
  if (h5Route) {
    return h5Route
  }

  const pages = getCurrentPages() as unknown as CurrentPageLike[]
  const currentPage = pages[pages.length - 1]
  return normalizeRoutePath(currentPage?.route)
}

export const canAutoNavigateToRoute = (route?: string) =>
  ROUTE_ALLOWLIST.has(normalizeRoutePath(resolveMobileAgentRoute(route)))

export const shouldShowLobsterFloating = () => {
  const route = getCurrentRoutePath()
  if (!route) {
    return false
  }
  return !FLOATING_HIDDEN_PREFIXES.some((prefix) => route.startsWith(normalizeRoutePath(prefix)))
}

const executeRoute = (route: string) =>
  new Promise<void>((resolve, reject) => {
    const routePath = normalizeRoutePath(route)
    const callbacks = {
      success: () => resolve(),
      fail: (error: UniApp.GeneralCallbackResult) => reject(new Error(error.errMsg || '页面跳转失败'))
    }

    if (MAIN_TAB_ROUTES.has(routePath)) {
      uni.reLaunch({ url: route, ...callbacks })
      return
    }

    uni.navigateTo({ url: route, ...callbacks })
  })

const waitForRoutePath = async (targetRoutePath: string) => {
  for (let index = 0; index < 8; index += 1) {
    await new Promise((resolve) => setTimeout(resolve, 80))
    if (getCurrentRoutePath() === targetRoutePath) {
      return true
    }
  }

  return false
}

export const navigateByMobileAgent = async (route?: string) => {
  const targetRoute = resolveMobileAgentRoute(route)
  const normalizedRoute = normalizeRoutePath(targetRoute)
  if (!normalizedRoute) {
    throw new Error('缺少目标页面')
  }

  if (!canAutoNavigateToRoute(normalizedRoute)) {
    throw new Error('这个页面暂未开放自动跳转')
  }

  if (getCurrentRoutePath() === normalizedRoute && !targetRoute.includes('?')) {
    return
  }

  await executeRoute(targetRoute)
  if (!(await waitForRoutePath(normalizedRoute))) {
    throw new Error('页面跳转未生效，请你手动打开目标页')
  }
}
