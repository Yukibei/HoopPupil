/**
 * 互动训练页面适配器 (pose-training)
 *
 * 将 Agent 动作分发到互动训练页的 PageContext 方法。
 * 路由: /ai-pose/training
 */

import { AGENT_ACTION_TYPES } from '../support/agentActionTypes.js'
import { resolveActionTarget } from '../support/resolveActionTarget.js'

function ok(action, message) {
  return { actionId: action?.actionId || '', status: 'ok', message }
}

function fail(action, message) {
  return { actionId: action?.actionId || '', status: 'failed', message }
}

function resolveActionElement(context, action, role = 'default') {
  return context.resolveActionElement?.(action, role) ||
    context.pageContext?.getElement?.(resolveActionTarget(action))
}

const MODE_NAMES = {
  dribble_touch: '运球触点',
  shooting_form: '投篮训练',
  defense_slide: '防守脚步',
  free_practice: '自由练习'
}

export default {
  pageKey: 'pose-training',
  route: '/ai-pose/training',

  async execute(action, context) {
    const pageContext = context.pageContext
    if (!pageContext) {
      return fail(action, '互动训练页面尚未就绪')
    }

    // 高亮
    if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
      return context.highlightElement(
        resolveActionElement(context, action, 'spotlight'),
        action,
        '已高亮互动训练区域'
      )
    }

    // 滚动到视野
    if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
      return context.scrollElementIntoView(
        resolveActionElement(context, action, 'scroll'),
        action,
        '已滚动到互动训练区域'
      )
    }

    // 设置训练模式
    if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
      await pageContext.setField?.(action.payload?.fieldKey, action.payload?.value)
      const modeName = MODE_NAMES[action.payload?.value] || action.payload?.value
      return ok(action, `已切换训练模式: ${modeName}`)
    }

    // 触发按钮（开始/停止训练）
    if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
      await pageContext.triggerButton?.(action.payload?.buttonKey)
      const btnKey = action.payload?.buttonKey || ''
      if (btnKey.includes('start')) {
        return ok(action, '已开始互动训练')
      }
      if (btnKey.includes('stop')) {
        return ok(action, '已结束互动训练')
      }
      return ok(action, '已触发互动训练操作')
    }

    // 读取结果摘要
    if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_SUMMARY) {
      const summary = pageContext.getResultSummary?.()
      if (!summary) {
        return fail(action, '训练尚未开始')
      }
      const modeName = MODE_NAMES[summary.mode] || summary.mode
      if (summary.status === 'running') {
        return ok(action, `训练进行中，模式: ${modeName}`)
      }
      if (summary.status === 'completed') {
        return ok(action, `训练完成，得分: ${summary.score}，准确率: ${summary.accuracy}%，用时: ${summary.durationSec}秒`)
      }
      return ok(action, `训练状态: ${summary.status}`)
    }

    return fail(action, `互动训练页面暂不支持动作: ${action.kind}`)
  }
}
