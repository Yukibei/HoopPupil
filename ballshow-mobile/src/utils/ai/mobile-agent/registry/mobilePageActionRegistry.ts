import { getCurrentRoutePath, normalizeRoutePath } from '../routePolicy.js'
import type { MobilePageAgentAdapter, UnregisterMobilePageAgentAdapter } from './mobilePageAdapterTypes.js'

const adaptersByPageKey = new Map<string, MobilePageAgentAdapter>()
const adaptersByRoute = new Map<string, MobilePageAgentAdapter>()

export const registerMobilePageAgentAdapter = (
  adapter: MobilePageAgentAdapter
): UnregisterMobilePageAgentAdapter => {
  adaptersByPageKey.set(adapter.pageKey, adapter)

  for (const route of adapter.routes) {
    adaptersByRoute.set(normalizeRoutePath(route), adapter)
  }

  return () => {
    if (adaptersByPageKey.get(adapter.pageKey) === adapter) {
      adaptersByPageKey.delete(adapter.pageKey)
    }

    for (const route of adapter.routes) {
      const normalizedRoute = normalizeRoutePath(route)
      if (adaptersByRoute.get(normalizedRoute) === adapter) {
        adaptersByRoute.delete(normalizedRoute)
      }
    }
  }
}

export const resolveMobilePageAgentAdapter = (
  route = getCurrentRoutePath(),
  pageKey?: string
): MobilePageAgentAdapter | null => {
  if (pageKey) {
    const pageAdapter = adaptersByPageKey.get(pageKey)
    if (pageAdapter) {
      return pageAdapter
    }
  }

  return adaptersByRoute.get(normalizeRoutePath(route)) || null
}
