import { AGENT_ROLE_KEYS } from '../agentRoleProtocol.js'

function defaultAnalyze({ step, verification, executionResult }) {
  const attempts = Number(step?.attempts || 0)
  const maxRetries = Number(step?.maxRetries || 0)
  const message = verification?.message || executionResult?.message || '步骤执行失败'

  if (attempts < maxRetries && verification?.retryable !== false) {
    return {
      shouldRetry: true,
      retryStage: 'route',
      message: `${message}，执行重试`
    }
  }

  return {
    shouldRetry: false,
    retryStage: 'failed',
    message
  }
}

export function createCriticAgent({ analyze } = {}) {
  const analyzeFn = typeof analyze === 'function' ? analyze : defaultAnalyze

  return {
    role: AGENT_ROLE_KEYS.CRITIC,
    async review(context) {
      return analyzeFn(context)
    }
  }
}
