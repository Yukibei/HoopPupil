/**
 * Agent 运行时任务记忆
 *
 * 在跨页 agent 任务中保持对象上下文：
 * - 当前任务的目标对象（球员、比赛等）
 * - 最近一次 action 的结果
 * - 最近一次 getResultSummary 的数据
 * - 当前所在页面
 *
 * 设计为全局单例，与 useFloatingAiChat 单例配合使用。
 * 关键数据（taskTarget, currentPageKey, lastResultSummary）持久化到 localStorage，
 * 页面刷新后可恢复跨页上下文。
 */

import { reactive, readonly, watch } from 'vue'

const STORAGE_KEY = 'openclaw-agent-task-memory'

/**
 * 从 localStorage 恢复持久化数据
 */
function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

/**
 * 将关键数据持久化到 localStorage
 */
function persistState(state) {
  try {
    const data = {
      taskTarget: state.taskTarget,
      currentPageKey: state.currentPageKey,
      lastResultSummary: state.lastResultSummary,
      handoffPayload: state.handoffPayload
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // localStorage 不可用时静默忽略
  }
}

const persisted = loadPersistedState()

const state = reactive({
  /** 当前运行批次 ID */
  runId: '',

  /** 当前任务目标 (如 { playerId, playerName }) */
  taskTarget: persisted.taskTarget || null,

  /** 当前所在页面的 pageKey */
  currentPageKey: persisted.currentPageKey || '',

  /** 最近一次 action 执行结果 */
  lastActionResult: null,

  /** 最近一次页面结果摘要 (来自 getResultSummary) */
  lastResultSummary: persisted.lastResultSummary || null,

  /** 最近一次页面结果证据 (来自 getResultEvidence) */
  lastResultEvidence: null,

  /** 跨页透传的对象缓冲区 */
  handoffPayload: persisted.handoffPayload || null,

  /** 任务日志 (最近 N 条) */
  actionLog: []
})

// 监听关键字段变化，自动持久化
watch(
  () => ({
    taskTarget: state.taskTarget,
    currentPageKey: state.currentPageKey,
    lastResultSummary: state.lastResultSummary,
    handoffPayload: state.handoffPayload
  }),
  () => persistState(state),
  { deep: true }
)

const MAX_LOG_ENTRIES = 50

/**
 * 开始新的运行批次
 */
export function startTaskRun(runId) {
  state.runId = runId || ''
  state.lastActionResult = null
  // 清除上一轮的结果摘要和证据，防止陈旧数据污染新一轮 agentContext
  state.lastResultSummary = null
  state.lastResultEvidence = null
}

/**
 * 结束运行批次
 */
export function finishTaskRun() {
  state.runId = ''
}

/**
 * 设置当前任务目标对象
 * 用于跨页传递核心实体（如球员信息）
 */
export function setTaskTarget(target) {
  state.taskTarget = target ? { ...target } : null
}

/**
 * 获取当前任务目标
 */
export function getTaskTarget() {
  return state.taskTarget
}

/**
 * 更新当前页面
 */
export function setCurrentPage(pageKey) {
  state.currentPageKey = pageKey || ''
}

/**
 * 记录 action 执行结果
 */
export function recordActionResult(action, result) {
  state.lastActionResult = {
    actionId: action?.actionId || '',
    kind: action?.kind || '',
    pageKey: action?.payload?.pageKey || '',
    status: result?.status || 'unknown',
    message: result?.message || '',
    timestamp: Date.now()
  }

  // 追加到日志
  state.actionLog.push(state.lastActionResult)
  if (state.actionLog.length > MAX_LOG_ENTRIES) {
    state.actionLog.splice(0, state.actionLog.length - MAX_LOG_ENTRIES)
  }
}

/**
 * 记录页面结果摘要
 * 在 done 事件中由 streamHandler 调用
 */
export function recordResultSummary(pageKey, summary) {
  state.lastResultSummary = summary ? { pageKey, ...summary, timestamp: Date.now() } : null
}

/**
 * 记录页面结果证据
 */
export function recordResultEvidence(pageKey, evidence) {
  state.lastResultEvidence = evidence ? { pageKey, ...evidence, timestamp: Date.now() } : null
}

/**
 * 设置跨页透传数据
 * 图搜到报告链路: 图搜结果中的球员信息透传给报告页
 */
export function setHandoffPayload(payload) {
  state.handoffPayload = payload ? { ...payload } : null
}

/**
 * 消费跨页透传数据（读取并清空）
 */
export function consumeHandoffPayload() {
  const payload = state.handoffPayload
  state.handoffPayload = null
  return payload
}

/**
 * 从最近的结果摘要中提取球员信息用于跨页透传
 * 专门服务于链路 C (图搜到报告)
 */
export function extractPlayerFromLastResult() {
  const summary = state.lastResultSummary
  if (!summary) {
    return null
  }

  // 兼容图搜结果格式
  if (summary.topPlayerId != null) {
    return {
      playerId: summary.topPlayerId,
      playerName: summary.topPlayerName || '',
      confidence: summary.topScore || 0
    }
  }

  return null
}

/**
 * 清空全部任务记忆
 */
export function clearTaskMemory() {
  state.runId = ''
  state.taskTarget = null
  state.currentPageKey = ''
  state.lastActionResult = null
  state.lastResultSummary = null
  state.lastResultEvidence = null
  state.handoffPayload = null
  state.actionLog.splice(0)
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // noop
  }
}

/**
 * 只读状态（供 UI 展示或调试用）
 */
export const taskMemoryState = readonly(state)
