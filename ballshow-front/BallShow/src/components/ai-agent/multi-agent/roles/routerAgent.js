import { AGENT_ROLE_KEYS, createDecisionCandidate } from '../agentRoleProtocol.js'

function defaultRouteStep({ step }) {
  return {
    source: AGENT_ROLE_KEYS.ROUTER,
    pageId: step?.pageId || step?.action?.payload?.pageKey || '',
    manifestKey: step?.manifestKey || step?.action?.payload?.manifestKey || '',
    route: step?.action?.payload?.route || '',
    riskLevel: step?.riskLevel,
    requiresConfirmation: step?.requiresConfirmation,
    action: step?.action,
    confidence: 0.7,
    priority: 1,
    reasoning: '使用步骤内携带的 pageId / manifestKey'
  }
}

export function createRouterAgent({ routeStep } = {}) {
  const routeStepFn = typeof routeStep === 'function' ? routeStep : defaultRouteStep

  return {
    role: AGENT_ROLE_KEYS.ROUTER,
    async route(context) {
      const result = await routeStepFn(context)
      const candidates = Array.isArray(result) ? result : [result]
      return candidates.map(createDecisionCandidate)
    }
  }
}
