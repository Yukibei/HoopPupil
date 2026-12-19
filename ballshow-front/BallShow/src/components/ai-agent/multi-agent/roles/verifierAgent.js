import { AGENT_ROLE_KEYS } from '../agentRoleProtocol.js'
import { defaultVerifyExecutionResult } from '../gates/verificationGate.js'

export function createVerifierAgent({ verify } = {}) {
  const verifyFn = typeof verify === 'function' ? verify : defaultVerifyExecutionResult

  return {
    role: AGENT_ROLE_KEYS.VERIFIER,
    async verify(context) {
      return verifyFn(context)
    }
  }
}
