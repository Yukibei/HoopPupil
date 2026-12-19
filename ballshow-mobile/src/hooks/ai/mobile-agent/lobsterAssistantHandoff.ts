import type {
  AssistantAgentContext,
  AssistantCapabilitySummary
} from '../../../api/ai/assistant/index'
import type {
  MobileAgentExecutionResult,
  MobileAgentIntentKind,
  MobileAgentTraceItem
} from '../../../utils/ai/mobile-agent'

const STORAGE_KEY = 'ballshow:lobster-assistant-handoff'
const MAX_TEXT_LENGTH = 360

export interface LobsterAssistantHandoff {
  prompt: string
  intentKind: MobileAgentIntentKind | string
  capabilityKey?: string
  capabilityTitle?: string
  answerPreview?: string
  lastResult?: string
  sourceRoute?: string
  createdAt: number
}

export interface StoredLobsterAssistantHandoff extends LobsterAssistantHandoff {
  id: string
}

let cachedHandoff: StoredLobsterAssistantHandoff | null = null

const trimText = (value?: string | number | null, maxLength = MAX_TEXT_LENGTH) => {
  const normalized = String(value || '').trim().replace(/\s+/g, ' ')
  return normalized.length > maxLength ? `${normalized.slice(0, maxLength)}...` : normalized
}

const createHandoffId = () => `lobster-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const readStringField = (source: Record<string, unknown>, key: keyof StoredLobsterAssistantHandoff) =>
  typeof source[key] === 'string' ? trimText(source[key] as string) : ''

const normalizeStoredHandoff = (value: unknown): StoredLobsterAssistantHandoff | null => {
  if (!isPlainRecord(value)) {
    return null
  }

  const id = readStringField(value, 'id')
  const prompt = readStringField(value, 'prompt')
  if (!id || !prompt) {
    return null
  }

  const createdAt = typeof value.createdAt === 'number' ? value.createdAt : Date.now()
  return {
    id,
    prompt,
    intentKind: readStringField(value, 'intentKind') || 'chat',
    capabilityKey: readStringField(value, 'capabilityKey'),
    capabilityTitle: readStringField(value, 'capabilityTitle'),
    answerPreview: readStringField(value, 'answerPreview'),
    lastResult: readStringField(value, 'lastResult'),
    sourceRoute: readStringField(value, 'sourceRoute'),
    createdAt
  }
}

export const createLobsterAssistantHandoff = (
  payload: Omit<LobsterAssistantHandoff, 'createdAt'> & { createdAt?: number }
): LobsterAssistantHandoff => ({
  prompt: trimText(payload.prompt),
  intentKind: payload.intentKind || 'chat',
  capabilityKey: trimText(payload.capabilityKey),
  capabilityTitle: trimText(payload.capabilityTitle),
  answerPreview: trimText(payload.answerPreview),
  lastResult: trimText(payload.lastResult),
  sourceRoute: trimText(payload.sourceRoute),
  createdAt: payload.createdAt || Date.now()
})

export const saveLobsterAssistantHandoff = (handoff: LobsterAssistantHandoff) => {
  const stored: StoredLobsterAssistantHandoff = {
    ...createLobsterAssistantHandoff(handoff),
    id: createHandoffId()
  }
  cachedHandoff = stored

  try {
    uni.setStorageSync(STORAGE_KEY, stored)
  } catch {
    // 本地缓存失败不影响页面跳转，URL 里的 handoffId 仍可用于当前内存态。
  }

  return stored.id
}

export const loadLobsterAssistantHandoff = (handoffId?: string) => {
  if (!cachedHandoff) {
    try {
      cachedHandoff = normalizeStoredHandoff(uni.getStorageSync(STORAGE_KEY))
    } catch {
      cachedHandoff = null
    }
  }

  if (!cachedHandoff) {
    return null
  }

  return handoffId && cachedHandoff.id !== handoffId ? null : cachedHandoff
}

export const clearLobsterAssistantHandoff = (handoffId?: string) => {
  if (!handoffId || cachedHandoff?.id === handoffId) {
    cachedHandoff = null
  }

  try {
    const storedHandoff = normalizeStoredHandoff(uni.getStorageSync(STORAGE_KEY))
    if (!handoffId || storedHandoff?.id === handoffId) {
      uni.removeStorageSync(STORAGE_KEY)
    }
  } catch {
    // 清理失败不影响当前页面继续使用已读取的 handoff。
  }
}

export const getMobileAgentResultText = (result?: MobileAgentExecutionResult | null) => {
  if (!result) {
    return ''
  }
  return trimText(result.resultSummary || result.snapshotSummary || result.message)
}

export const getMobileAgentTraceResultText = (trace: MobileAgentTraceItem[]) => {
  const latestResult = trace[trace.length - 1]?.result
  return getMobileAgentResultText(latestResult)
}

const intentLabelMap: Record<MobileAgentIntentKind, string> = {
  chat: '咨询',
  task: '操作',
  search: '搜索',
  create: '创作',
  unsupported: '暂不支持'
}

export const buildLobsterAssistantHandoffReply = (handoff: LobsterAssistantHandoff) => {
  const intentLabel = intentLabelMap[handoff.intentKind as MobileAgentIntentKind] || handoff.intentKind
  const lines = [
    '我已经接上刚才小龙虾浮层的上下文。',
    `- 原始问题：${handoff.prompt}`,
    `- 意图：${intentLabel}`
  ]

  if (handoff.capabilityTitle) {
    lines.push(`- 匹配能力：${handoff.capabilityTitle}`)
  }
  if (handoff.answerPreview) {
    lines.push(`- 浮层短答：${handoff.answerPreview}`)
  }
  if (handoff.lastResult) {
    lines.push(`- 最近执行结果：${handoff.lastResult}`)
  }
  if (handoff.sourceRoute) {
    lines.push(`- 来源页面：${handoff.sourceRoute}`)
  }

  lines.push('你可以继续追问，我会沿着这个上下文往下接。')
  return lines.join('\n')
}

const appendText = (...parts: Array<string | undefined>) => parts.filter(Boolean).join('\n\n')

const buildHandoffCapability = (handoff: LobsterAssistantHandoff): AssistantCapabilitySummary | null => {
  if (!handoff.capabilityKey || !handoff.capabilityTitle) {
    return null
  }

  return {
    key: handoff.capabilityKey,
    description: `来自小龙虾浮层匹配的能力：${handoff.capabilityTitle}`,
    tags: `handoff,${handoff.intentKind}`,
    output: handoff.lastResult || handoff.answerPreview || handoff.capabilityTitle
  }
}

export const createLobsterAssistantHandoffAgentContext = (
  handoff: LobsterAssistantHandoff,
  baseContext: AssistantAgentContext
): AssistantAgentContext => {
  const handoffCapability = buildHandoffCapability(handoff)
  const matchedCapabilities = handoff.capabilityKey
    ? Array.from(new Set([...(baseContext.matchedCapabilities || []), handoff.capabilityKey]))
    : baseContext.matchedCapabilities

  return {
    ...baseContext,
    currentPage: appendText(baseContext.currentPage, `由小龙虾浮层展开进入训练管家，来源：${handoff.sourceRoute || '未知页面'}`),
    lastResult: appendText(baseContext.lastResult, handoff.lastResult || handoff.answerPreview),
    taskTarget: appendText(
      baseContext.taskTarget,
      `请承接小龙虾浮层上下文继续回答。原始问题：${handoff.prompt}`,
      buildLobsterAssistantHandoffReply(handoff)
    ),
    matchedCapabilities,
    capabilities: handoffCapability
      ? [...(baseContext.capabilities || []), handoffCapability]
      : baseContext.capabilities
  }
}
