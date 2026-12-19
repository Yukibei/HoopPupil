function clonePayload(value) {
  if (!value || typeof value !== 'object') {
    return {}
  }
  return { ...value }
}

function normalizeVerification(result, fallbackMessage = '验证通过') {
  const status = result?.status === 'failed' ? 'failed' : 'passed'
  return {
    status,
    message: typeof result?.message === 'string' && result.message.trim()
      ? result.message.trim()
      : fallbackMessage,
    evidence: clonePayload(result?.evidence || result),
    retryable: typeof result?.retryable === 'boolean' ? result.retryable : status === 'failed',
    metrics: result?.metrics || {}
  }
}

export function defaultVerifyExecutionResult({ step, executionResult }) {
  if (executionResult?.status !== 'ok') {
    return normalizeVerification({
      status: 'failed',
      message: executionResult?.message || '执行阶段失败',
      evidence: executionResult,
      retryable: false
    }, '执行阶段失败')
  }

  if (step?.expectedResult) {
    const expectedText = String(step.expectedResult).trim().toLowerCase()
    const actualText = [
      executionResult?.message,
      executionResult?.summary,
      executionResult?.status
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    if (expectedText && !actualText.includes(expectedText)) {
      return normalizeVerification({
        status: 'failed',
        message: `验证未通过：未观察到 ${step.expectedResult}`,
        evidence: executionResult,
        retryable: true
      }, '验证未通过')
    }
  }

  return normalizeVerification({
    status: 'passed',
    message: executionResult?.message || '验证通过',
    evidence: executionResult
  })
}

export function createVerificationGate({ verify } = {}) {
  const localVerify = typeof verify === 'function' ? verify : null

  return {
    async verify(context = {}) {
      const remoteVerify = typeof context?.verifier?.verify === 'function'
        ? context.verifier.verify.bind(context.verifier)
        : null
      const verifyFn = remoteVerify || localVerify
      if (!verifyFn) {
        return defaultVerifyExecutionResult(context)
      }

      const result = await verifyFn(context)
      return normalizeVerification(result, '验证通过')
    }
  }
}
