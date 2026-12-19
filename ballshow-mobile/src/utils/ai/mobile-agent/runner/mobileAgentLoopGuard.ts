export interface MobileAgentLoopGuardOptions {
  maxSteps?: number
  maxConsecutiveFailures?: number
}

export const createMobileAgentLoopGuard = (options: MobileAgentLoopGuardOptions = {}) => {
  const maxSteps = options.maxSteps ?? 8
  const maxConsecutiveFailures = options.maxConsecutiveFailures ?? 2
  let stepCount = 0
  let consecutiveFailures = 0

  return {
    nextStep() {
      stepCount += 1
      return stepCount
    },
    recordStatus(status: 'ok' | 'blocked' | 'confirming' | 'failed' | 'done') {
      if (status === 'failed' || status === 'blocked') {
        consecutiveFailures += 1
      } else {
        consecutiveFailures = 0
      }
    },
    shouldStop() {
      return stepCount >= maxSteps || consecutiveFailures >= maxConsecutiveFailures
    },
    getStepCount() {
      return stepCount
    }
  }
}
