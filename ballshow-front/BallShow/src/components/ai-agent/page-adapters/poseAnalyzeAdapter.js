/**
 * 动作分析页面适配器 (pose-analyze)
 *
 * 将 Agent 动作分发到动作分析页的 PageContext 方法。
 * 路由: /ai-pose/analyze
 */

import { fetchBuiltinDemoFile } from '../support/fetchBuiltinDemoFile.js'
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
  basic: '基础分析',
  enhanced: '增强分析',
  video: '视频分析'
}

export default {
  pageKey: 'pose-analyze',
  route: '/ai-pose/analyze',

  async execute(action, context) {
    const pageContext = context.pageContext
    if (!pageContext) {
      return fail(action, '动作分析页面尚未就绪')
    }

    // 高亮
    if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
      return context.highlightElement(
        resolveActionElement(context, action, 'spotlight'),
        action,
        '已高亮动作分析区域'
      )
    }

    // 滚动到视野
    if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
      return context.scrollElementIntoView(
        resolveActionElement(context, action, 'scroll'),
        action,
        '已滚动到动作分析区域'
      )
    }

    // 加载内置演示素材
    if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
      const assetKey = action.payload?.assetKey || 'pose-analyze-demo-image'
      const file = await fetchBuiltinDemoFile(assetKey)
      await pageContext.loadBuiltinAsset?.(file, assetKey)
      return ok(action, '已加载内置动作分析素材')
    }

    // 上传用户素材（图片或视频）
    if (action.kind === AGENT_ACTION_TYPES.UPLOAD_USER_ASSET) {
      const file = action.payload?.file
      if (!file) {
        return fail(action, '未提供分析素材文件')
      }
      await pageContext.loadBuiltinAsset?.(file, '')
      return ok(action, '已上传用户素材到动作分析')
    }

    // 设置表单值（切换分析模式）
    if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
      await pageContext.setField?.(action.payload?.fieldKey, action.payload?.value)
      const modeName = MODE_NAMES[action.payload?.value] || action.payload?.value
      return ok(action, `已切换分析模式: ${modeName}`)
    }

    // 触发按钮（开始分析 / 清除）
    if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
      await pageContext.triggerButton?.(action.payload?.buttonKey, { signal: context.signal })
      return ok(action, '已触发动作分析操作')
    }

    // 读取结果摘要
    if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_SUMMARY) {
      const summary = pageContext.getResultSummary?.()
      if (!summary) {
        return fail(action, '当前没有动作分析结果')
      }
      const parts = [`动作: ${summary.actionLabel || '--'}`]
      if (summary.score) {
        parts.push(`评分: ${summary.score}`)
      }
      parts.push(`模式: ${MODE_NAMES[summary.analyzeMode] || summary.analyzeMode}`)
      return ok(action, parts.join('，'))
    }

    return fail(action, `动作分析页面暂不支持动作: ${action.kind}`)
  }
}
