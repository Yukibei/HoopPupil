import type {
  MobileAgentAction,
  MobileAgentConfirmRequest,
  MobileAgentExecutionResult
} from '../actionTypes.js'

export type MobileAgentActionExecutor = (
  action: MobileAgentAction,
  options?: { confirmed?: boolean }
) => Promise<MobileAgentExecutionResult>

export type MobileAgentActionQueueStatus = 'done' | 'failed' | 'confirming'

export interface MobileAgentActionQueueCallbacks {
  onActionStart?: (action: MobileAgentAction) => void
  onActionResult?: (action: MobileAgentAction, result: MobileAgentExecutionResult) => void
  onConfirming?: (
    action: MobileAgentAction,
    result: MobileAgentExecutionResult,
    remainingActions: MobileAgentAction[],
    confirmRequest: MobileAgentConfirmRequest
  ) => void
}

export interface ExecuteMobileAgentActionQueueOptions {
  actions: MobileAgentAction[]
  callbacks?: MobileAgentActionQueueCallbacks
  executor: MobileAgentActionExecutor
  confirmed?: boolean
}

export interface MobileAgentActionQueueResult {
  status: MobileAgentActionQueueStatus
  message: string
  executedCount: number
  latestResult?: MobileAgentExecutionResult
}

const isSuccessfulQueueResult = (result: MobileAgentExecutionResult) =>
  result.status === 'ok' || result.status === 'done'

export const executeMobileAgentActionQueue = async ({
  actions,
  callbacks = {},
  executor,
  confirmed = false
}: ExecuteMobileAgentActionQueueOptions): Promise<MobileAgentActionQueueResult> => {
  let latestResult: MobileAgentExecutionResult | undefined

  for (const [index, action] of actions.entries()) {
    callbacks.onActionStart?.(action)
    const result = await executor(action, { confirmed: index === 0 && confirmed })
    latestResult = result
    callbacks.onActionResult?.(action, result)

    if (result.status === 'confirming' && result.confirmRequest) {
      callbacks.onConfirming?.(action, result, actions.slice(index + 1), result.confirmRequest)
      return {
        status: 'confirming',
        message: result.message,
        executedCount: index + 1,
        latestResult: result
      }
    }

    if (!isSuccessfulQueueResult(result)) {
      return {
        status: 'failed',
        message: result.message,
        executedCount: index + 1,
        latestResult: result
      }
    }
  }

  return {
    status: 'done',
    message: latestResult?.resultSummary || latestResult?.message || '小龙虾已完成',
    executedCount: actions.length,
    latestResult
  }
}
