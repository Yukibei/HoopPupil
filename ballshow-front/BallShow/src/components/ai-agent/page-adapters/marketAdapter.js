/**
 * 球鞋市场页面适配器 (market)
 *
 * 将 Agent 动作分发到球鞋市场页的 PageContext 方法。
 * 路由: /market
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

export default {
  pageKey: 'market',
  route: '/market',

  async execute(action, context) {
    const pageContext = context.pageContext
    if (!pageContext) {
      return fail(action, '篮途商城页面尚未就绪')
    }

    // 高亮
    if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
      return context.highlightElement(
        resolveActionElement(context, action, 'spotlight'),
        action,
        '已高亮篮途商城区域'
      )
    }

    // 滚动到视野
    if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
      return context.scrollElementIntoView(
        resolveActionElement(context, action, 'scroll'),
        action,
        '已滚动到篮途商城区域'
      )
    }

    // 设置表单值（切换 Tab）
    if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
      await pageContext.setField?.(action.payload?.fieldKey, action.payload?.value)
      return ok(action, '已切换篮途商城功能页签')
    }

    // 触发按钮
    if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
      await pageContext.triggerButton?.(action.payload?.buttonKey)
      return ok(action, '已触发篮途商城操作')
    }

    // 读取结果摘要
    if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_SUMMARY) {
      const summary = pageContext.getResultSummary?.()
      if (!summary) {
        return fail(action, '无法读取篮途商城状态')
      }
      const tabNames = { shop: '球鞋商城', publish: '我的发布', trades: '我的交易', verify: 'AI鉴定', lookbook: '穿搭灵感' }
      const tabName = tabNames[summary.activeTab] || summary.activeTab
      return ok(action, `当前页签: ${tabName}`)
    }

    return fail(action, `篮途商城页面暂不支持动作: ${action.kind}`)
  }
}
