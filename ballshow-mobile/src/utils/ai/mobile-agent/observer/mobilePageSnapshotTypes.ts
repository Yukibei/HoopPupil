import type { MobileAgentActionKind, MobileAgentRiskLevel } from '../actionTypes.js'

export interface MobileAgentParamSchema {
  key: string
  label: string
  required: boolean
  placeholder?: string
}

export interface MobilePageCapability {
  key: string
  label: string
  description: string
  actionKinds: MobileAgentActionKind[]
  riskLevel: MobileAgentRiskLevel
  requiredParams?: MobileAgentParamSchema[]
}

export interface MobilePageTarget {
  targetKey: string
  label: string
  kind: 'section' | 'field' | 'button' | 'result' | 'asset'
  enabled: boolean
  visible: boolean
  hint?: string
}

export interface MobilePageResult {
  resultKey: string
  title: string
  summary: string
  detail?: string
  updatedAt?: number
}

export interface MobileAgentSnapshot {
  route: string
  pageKey: string
  title: string
  ready: boolean
  summary?: string
  capabilities: MobilePageCapability[]
  targets: MobilePageTarget[]
  result?: MobilePageResult
}

export const summarizeMobileAgentSnapshot = (snapshot: MobileAgentSnapshot) => {
  const capabilityText = snapshot.capabilities
    .map((item) => `${item.key}:${item.description}`)
    .join('；')
  const targetText = snapshot.targets
    .filter((item) => item.visible && item.enabled)
    .map((item) => `${item.targetKey}:${item.label}`)
    .join('；')

  return [
    `当前页面=${snapshot.title}(${snapshot.route})`,
    snapshot.summary ? `页面摘要=${snapshot.summary}` : '',
    snapshot.result?.summary ? `结果摘要=${snapshot.result.summary}` : '',
    capabilityText ? `可用能力=${capabilityText}` : '',
    targetText ? `可操作目标=${targetText}` : ''
  ].filter(Boolean).join('\n')
}
