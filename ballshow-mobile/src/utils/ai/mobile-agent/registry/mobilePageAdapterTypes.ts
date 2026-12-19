import type { MobileAgentAction, MobileAgentExecutionResult } from '../actionTypes.js'
import type { MobileAgentSnapshot } from '../observer/mobilePageSnapshotTypes.js'

export interface MobilePageAgentAdapter {
  pageKey: string
  routes: string[]
  observe: () => MobileAgentSnapshot | Promise<MobileAgentSnapshot>
  execute: (action: MobileAgentAction) => MobileAgentExecutionResult | Promise<MobileAgentExecutionResult>
}

export type UnregisterMobilePageAgentAdapter = () => void
