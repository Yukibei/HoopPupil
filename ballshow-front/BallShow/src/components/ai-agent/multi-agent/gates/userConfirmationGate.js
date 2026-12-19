import { maxRiskLevel } from '../agentRoleProtocol.js'

function defaultShouldConfirm({ step, decision, riskLevel }) {
  return Boolean(step?.requiresConfirmation || decision?.requiresConfirmation || riskLevel === 'high')
}

export function createUserConfirmationGate({ shouldConfirm } = {}) {
  const shouldConfirmFn = typeof shouldConfirm === 'function'
    ? shouldConfirm
    : defaultShouldConfirm

  return {
    evaluate({ task, step, decision }) {
      const riskLevel = maxRiskLevel(
        task?.riskLevel,
        step?.riskLevel,
        decision?.riskLevel
      )
      const requiresConfirmation = shouldConfirmFn({
        task,
        step,
        decision,
        riskLevel
      })

      if (!requiresConfirmation) {
        return {
          allowed: true,
          status: 'approved',
          riskLevel,
          reason: 'low-risk'
        }
      }

      if (task?.userConfirmed) {
        return {
          allowed: true,
          status: 'approved',
          riskLevel,
          reason: 'user-confirmed'
        }
      }

      return {
        allowed: false,
        status: 'awaiting_confirmation',
        riskLevel,
        reason: 'requires-user-confirmation'
      }
    }
  }
}
