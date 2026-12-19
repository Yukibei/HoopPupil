import type {
  MobileAgentAction,
  MobileAgentExecutionResult
} from '../../src/utils/ai/mobile-agent/actionTypes.js'
import {
  executeMobileAgentActionQueue,
  type MobileAgentActionExecutor
} from '../../src/utils/ai/mobile-agent/runner/mobileAgentActionQueue.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const createAction = (
  actionId: string,
  kind: MobileAgentAction['kind'],
  riskLevel: MobileAgentAction['payload']['riskLevel']
): MobileAgentAction => ({
  actionId,
  kind,
  summary: actionId,
  payload: {
    pageKey: 'community-create',
    riskLevel
  }
})

const createSuccess = (action: MobileAgentAction): MobileAgentExecutionResult => ({
  actionId: action.actionId,
  status: action.kind === 'complete_task' ? 'done' : 'ok',
  message: action.summary,
  resultSummary: action.summary
})

const expectConfirmedContinuationDoesNotAskAgain = async () => {
  const actions = [
    createAction('medium-one', 'trigger_button', 'medium'),
    createAction('medium-two', 'set_field', 'medium'),
    createAction('finish', 'complete_task', 'low')
  ]
  const remainingIds: string[] = []
  const confirmationAttempts: string[] = []
  const executor: MobileAgentActionExecutor = async (action, options) => {
    if (action.payload.riskLevel === 'medium' && !options?.confirmed) {
      confirmationAttempts.push(action.actionId)
      return {
        actionId: action.actionId,
        status: 'confirming',
        message: '需要确认后继续',
        confirmRequest: {
          action,
          title: '确认执行',
          description: '测试确认',
          confirmText: '继续',
          cancelText: '取消'
        }
      }
    }

    return createSuccess(action)
  }

  const firstResult = await executeMobileAgentActionQueue({
    actions,
    executor,
    callbacks: {
      onConfirming: (_action, _result, remainingActions) => {
        remainingIds.push(...remainingActions.map((item) => item.actionId))
      }
    }
  })

  assertEqual(firstResult.status, 'confirming', 'first medium action should pause')
  assertEqual(confirmationAttempts.join(','), 'medium-one', 'only first action should request confirmation')
  assertEqual(remainingIds.join(','), 'medium-two,finish', 'remaining actions should be exposed')

  const continuationResult = await executeMobileAgentActionQueue({
    actions: actions.slice(1),
    executor,
    confirmed: true
  })

  assertEqual(continuationResult.status, 'done', 'confirmed continuation should finish')
  assertEqual(confirmationAttempts.join(','), 'medium-one', 'continuation should not request another confirmation')
}

await expectConfirmedContinuationDoesNotAskAgain()
console.log('Lobster action queue tests passed.')
