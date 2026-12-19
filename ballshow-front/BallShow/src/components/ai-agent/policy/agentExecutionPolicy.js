import { AGENT_ACTION_TYPES } from '../support/agentActionTypes.js'
import { getAgentPageContext } from '../support/agentPageContextRegistry.js'
import { getManifestByKey } from '../manifest/manifestRegistry.js'

export const MAX_ACTIONS_PER_RUN = 32
export const DEFAULT_ACTION_TIMEOUT_MS = 4000
export const TRIGGER_BUTTON_TIMEOUT_MS = 30000

export function getAgentActionTimeoutMs(action) {
  if (action?.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
    return TRIGGER_BUTTON_TIMEOUT_MS
  }
  return DEFAULT_ACTION_TIMEOUT_MS
}

export function isTargetAction(action) {
  return action?.kind === AGENT_ACTION_TYPES.HIGHLIGHT ||
    action?.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW
}

export function requiresManualButtonConfirmation(action) {
  if (action?.kind !== AGENT_ACTION_TYPES.TRIGGER_BUTTON) return false
  if (action?.payload?.pageKey === 'shot-chart' && action?.payload?.buttonKey === 'load-heatmap-btn') {
    return false
  }
  if (action?.payload?.pageKey === 'browser-page') {
    return !getAgentPageContext('browser-page')?.isAutoExecuteButton?.(action?.payload?.buttonKey)
  }
  const manifest = getManifestByKey(action?.payload?.pageKey)
  return manifest?.requiresConfirm !== false ||
    !manifest?.autoExecuteButtons?.includes(action?.payload?.buttonKey) ||
    manifest?.elements?.[action?.payload?.buttonKey]?.role !== 'button'
}
