const FALLBACK_NEW_SESSION_TITLE = '新对话'

const FALLBACK_MESSAGES = {
  init: '会话初始化失败，请稍后重试',
  create: '新对话创建失败，请稍后重试',
  delete: '历史会话删除失败，请稍后重试',
  messages: '会话消息加载失败，请稍后重试',
  stream: 'AI 回复失败',
  refresh: '会话刷新失败，请稍后重试',
  newSessionTitle: FALLBACK_NEW_SESSION_TITLE,
  planning: 'AI 正在规划演示步骤',
  actionRunning: '页面动作',
  actionCompleted: '动作执行完成',
  actionFailed: '动作执行失败',
  agentUnavailable: '受限演示代理尚未就绪'
}

export function resolveFloatingAiChatErrorMessage(error, fallback) {
  const message = error?.response?.data?.msg || error?.message || fallback
  return typeof message === 'string' && message.trim() ? message : fallback
}

let agentRunSequence = 0

export function createAgentRunId(sessionId) {
  agentRunSequence += 1
  const scope = sessionId == null ? 'new' : String(sessionId)
  return `agent-run:${scope}:${Date.now()}:${agentRunSequence}`
}

export function getFloatingAiChatFallbackMessages() {
  return FALLBACK_MESSAGES
}
