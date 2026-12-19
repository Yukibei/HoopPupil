/**
 * 社区帖子页面适配器 (community-post)
 *
 * 将 Agent 动作分发到社区帖子页的 PageContext 方法。
 * 路由: /community/post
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
  pageKey: 'community-post',
  route: '/community/post',

  async execute(action, context) {
    const pageContext = context.pageContext
    if (!pageContext) {
      return fail(action, '社区帖子页面尚未就绪')
    }

    // 高亮
    if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
      return context.highlightElement(
        resolveActionElement(context, action, 'spotlight'),
        action,
        '已高亮社区帖子区域'
      )
    }

    // 滚动到视野
    if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
      return context.scrollElementIntoView(
        resolveActionElement(context, action, 'scroll'),
        action,
        '已滚动到社区帖子区域'
      )
    }

    // 设置筛选参数
    if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
      await pageContext.setField?.(action.payload?.fieldKey, action.payload?.value)
      return ok(action, '已更新社区帖子筛选条件')
    }

    // 触发按钮（刷新/搜索）
    if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
      await pageContext.triggerButton?.(action.payload?.buttonKey)
      return ok(action, '已刷新社区帖子列表')
    }

    // 读取结果摘要
    if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_SUMMARY) {
      const summary = pageContext.getResultSummary?.()
      if (!summary) {
        return fail(action, '无法读取社区帖子状态')
      }
      const parts = [`共 ${summary.postCount} 条帖子`]
      if (summary.keyword) {
        parts.push(`搜索: ${summary.keyword}`)
      }
      if (summary.postCategory) {
        parts.push(`分类: ${summary.postCategory}`)
      }
      if (summary.onlyFollowing) {
        parts.push('仅看关注')
      }
      return ok(action, parts.join('，'))
    }

    return fail(action, `社区帖子页面暂不支持动作: ${action.kind}`)
  }
}
