import type { AssistantScriptSummary } from '../../../../api/ai/assistant/index.js'
import type { MobileAgentAction } from '../actionTypes.js'

export interface MobileAgentBuiltinScript {
  script: AssistantScriptSummary
  match: (goal: string) => boolean
  createActions: () => MobileAgentAction[]
}
