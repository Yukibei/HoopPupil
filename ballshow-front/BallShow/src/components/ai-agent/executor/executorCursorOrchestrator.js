/**
 * Agent 执行器 - 光标动画编排
 *
 * 协调 AI 光标的移动、点击、圈选等动画
 * 让用户看到 "AI 正在操作页面" 的视觉反馈
 * 从原 useAgentExecutor.js 提取
 */

import { CURSOR_SETTLE_MS } from './executorConstants.js'
import { AGENT_ACTION_TYPES } from '../support/agentActionTypes.js'
import { wait } from './executorWait.js'
import { bringElementIntoView } from './executorSpotlight.js'
import { flashActionTarget } from './executorActionFlash.js'

/**
 * 解析光标应移向的目标元素
 * @param {Object} action - 动作对象
 * @param {Object} pageContext - 页面上下文
 * @returns {Element|null} 目标 DOM 元素
 */
function resolveTargetElementForCursor(action, pageContext) {
  return resolveActionElementInternal(pageContext, action, 'cursor')
}

/**
 * 内部辅助：从 pageContext 解析动作目标元素
 */
function resolveActionElementInternal(pageContext, action, role) {
  if (!pageContext || !action?.kind) {
    return null
  }

  const refinedElement = pageContext.resolveActionElement?.(action, role)
  if (refinedElement) {
    return refinedElement
  }

  if (!pageContext.getElement) {
    return null
  }

  if (action.kind === AGENT_ACTION_TYPES.NAVIGATE) {
    return null
  }

  if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
    return pageContext.getElement(action?.payload?.targetKey || 'upload-dropzone')
  }

  const targetKey = resolveActionTargetKey(action.payload)
  return targetKey ? pageContext.getElement(targetKey) : null
}

/**
 * 从 payload 中提取目标元素的 key
 */
function resolveActionTargetKey(payload = {}) {
  const value = payload.targetKey || payload.elementKey || payload.fieldKey || payload.buttonKey
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

/**
 * 执行光标动画序列
 * 根据动作类型选择对应的光标行为（移动、点击、圈选、放置）
 *
 * @param {Object} action - 动作对象
 * @param {Object} pageContext - 页面上下文
 * @param {AbortSignal} signal - 中断信号
 * @param {Object} cursor - 光标控制器
 */
export async function playCursorAction(action, pageContext, signal, cursor) {
  if (!cursor) {
    return
  }

  await cursor.ensureVisible?.()

  const targetElement = resolveTargetElementForCursor(action, pageContext)
  if (!targetElement) {
    return
  }

  if ([AGENT_ACTION_TYPES.SCROLL_INTO_VIEW, AGENT_ACTION_TYPES.HIGHLIGHT].includes(action.kind)) {
    await bringElementIntoView(targetElement, signal)
  }

  await cursor.moveTo(targetElement)
  await wait(CURSOR_SETTLE_MS, signal)

  if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
    await cursor.circle()
  }
  if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
    await Promise.all([
      flashActionTarget(targetElement, signal),
      cursor.click()
    ])
  }
  if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
    await Promise.all([
      flashActionTarget(targetElement, signal),
      cursor.place()
    ])
  }
  if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
    await cursor.circle()
  }
  if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
    await Promise.all([
      flashActionTarget(targetElement, signal),
      cursor.click()
    ])
  }

  await wait(CURSOR_SETTLE_MS, signal)
}

// 导出内部辅助函数供 createAgentExecutor 使用
export { resolveActionElementInternal as resolveActionElement, resolveActionTargetKey }
