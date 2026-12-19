/**
 * 投篮热图页面适配器 (shot-chart)
 *
 * 将 Agent 动作分发到投篮热图页的 PageContext 方法。
 * 路由: /basketball/shot-chart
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
  pageKey: 'shot-chart',
  route: '/basketball/shot-chart',

  async execute(action, context) {
    const pageContext = context.pageContext
    if (!pageContext) {
      return fail(action, '投篮热图页面尚未就绪')
    }

    // 高亮
    if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
      return context.highlightElement(
        resolveActionElement(context, action, 'spotlight'),
        action,
        '已高亮投篮热图区域'
      )
    }

    // 滚动
    if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
      return context.scrollElementIntoView(
        resolveActionElement(context, action, 'scroll'),
        action,
        '已滚动到投篮热图区域'
      )
    }

    // 设置筛选条件
    if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
      await pageContext.setField?.(action.payload?.fieldKey, action.payload?.value)
      return ok(action, '已更新热图筛选条件')
    }

    // 触发按钮
    if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
      await pageContext.triggerButton?.(action.payload?.buttonKey, { signal: context.signal })
      return ok(action, '已加载投篮热图')
    }

    // 读取结果摘要
    if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_SUMMARY) {
      const summary = pageContext.getResultSummary?.()
      if (!summary) {
        return fail(action, '当前没有热图数据')
      }
      const parts = [`共 ${summary.zoneCount} 个投篮区域`]
      if (summary.totalPct != null) {
        parts.push(`总命中率 ${(summary.totalPct * 100).toFixed(1)}%`)
      }
      if (summary.bestZoneName) {
        parts.push(`最高效率区: ${summary.bestZoneName}`)
      }
      return ok(action, parts.join('，'))
    }

    // 读取结果证据
    if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_EVIDENCE) {
      const evidence = pageContext.getResultEvidence?.()
      if (!evidence) {
        return fail(action, '当前没有热图数据')
      }
      return ok(action, `共 ${evidence.zones.length} 个分区数据`)
    }

    return fail(action, `投篮热图页面暂不支持动作: ${action.kind}`)
  }
}
