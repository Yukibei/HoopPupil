import { AGENT_ROLE_KEYS } from '../agentRoleProtocol.js'

function createActionForExecution(step, routeDecision) {
  const action = step?.action || {}
  return {
    actionId: action.actionId || step?.stepId || '',
    kind: action.kind || '',
    payload: {
      ...(action.payload || {}),
      pageKey: routeDecision?.pageId || action.payload?.pageKey || step?.pageId || ''
    }
  }
}

export function createExecutorAgent({ executeAction } = {}) {
  return {
    role: AGENT_ROLE_KEYS.EXECUTOR,
    async execute(context) {
      const executeFn = typeof executeAction === 'function'
        ? executeAction
        : context.executeAction
      if (typeof executeFn !== 'function') {
        return {
          status: 'failed',
          message: '未注入 executeAction，无法执行步骤'
        }
      }

      const action = createActionForExecution(context.step, context.routeDecision)
      if (!action.kind) {
        return {
          status: 'failed',
          message: '步骤缺少 action.kind，无法执行'
        }
      }

      return executeFn(action, context)
    }
  }
}
