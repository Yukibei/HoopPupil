import { registerMobilePageAgentAdapter } from '../registry/mobilePageActionRegistry.js'
import { basketballTodayAdapter } from './basketballTodayAdapter.js'
import { marketCenterAdapter } from './marketCenterAdapter.js'
import { poseReportAdapter } from './poseReportAdapter.js'
import { reidIndexAdapter } from './reidIndexAdapter.js'

let registered = false

export const ensureDefaultMobilePageAdapters = () => {
  if (registered) {
    return
  }

  registerMobilePageAgentAdapter(poseReportAdapter)
  registerMobilePageAgentAdapter(basketballTodayAdapter)
  registerMobilePageAgentAdapter(marketCenterAdapter)
  registerMobilePageAgentAdapter(reidIndexAdapter)
  registered = true
}
