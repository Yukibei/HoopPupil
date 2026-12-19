import { ensureDefaultMobilePageAdapters } from '../adapters/defaultMobileAdapters.js'
import { resolveMobilePageAgentAdapter } from '../registry/mobilePageActionRegistry.js'
import { getCurrentRoutePath } from '../routePolicy.js'
import type { MobileAgentSnapshot } from './mobilePageSnapshotTypes.js'

const createFallbackSnapshot = (route: string): MobileAgentSnapshot => ({
  route,
  pageKey: 'unknown',
  title: route || '移动端当前页面',
  ready: true,
  summary: '当前页面暂未接入小龙虾结构化自动操作。',
  capabilities: [],
  targets: []
})

export const observeCurrentMobilePage = async (): Promise<MobileAgentSnapshot> => {
  ensureDefaultMobilePageAdapters()
  const route = getCurrentRoutePath()
  const adapter = resolveMobilePageAgentAdapter(route)

  if (!adapter) {
    return createFallbackSnapshot(route)
  }

  return adapter.observe()
}
