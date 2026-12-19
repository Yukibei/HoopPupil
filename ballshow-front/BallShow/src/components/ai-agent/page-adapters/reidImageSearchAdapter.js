/**
 * 图片搜索页面适配器 (reid-image-search)
 *
 * 将 Agent 动作分发到图片搜索页的 PageContext 方法。
 * 路由: /reid/smart-search (图片模式) 或 /reid/query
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

export default {
  pageKey: 'reid-image-search',
  route: '/reid/smart-search',

  async execute(action, context) {
    const pageContext = context.pageContext
    if (!pageContext) {
      return fail(action, '图片检索页面尚未就绪')
    }

    // 高亮
    if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
      return context.highlightElement(
        resolveActionElement(context, action, 'spotlight'),
        action,
        '已高亮图片检索区域'
      )
    }

    // 滚动
    if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
      return context.scrollElementIntoView(
        resolveActionElement(context, action, 'scroll'),
        action,
        '已滚动到图片检索区域'
      )
    }

    // 加载内置演示素材
    if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
      const assetKey = action.payload?.assetKey || 'reid-demo-image'
      const file = await fetchBuiltinDemoFile(assetKey)
      await pageContext.loadBuiltinAsset?.(file, assetKey)
      return ok(action, '已加载演示图片素材')
    }

    // 上传用户图片
    if (action.kind === AGENT_ACTION_TYPES.UPLOAD_USER_ASSET) {
      const file = action.payload?.file
      if (!file) {
        return fail(action, '未提供图片文件')
      }
      await pageContext.uploadUserAsset?.(file)
      return ok(action, '已上传用户图片')
    }

    // 设置表单值
    if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
      await pageContext.setField?.(action.payload?.fieldKey, action.payload?.value)
      return ok(action, '已更新图片检索参数')
    }

    // 触发按钮
    if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
      await pageContext.triggerButton?.(action.payload?.buttonKey, { signal: context.signal })
      return ok(action, '已触发图片检索')
    }

    // 读取结果摘要
    if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_SUMMARY) {
      const summary = pageContext.getResultSummary?.()
      if (!summary) {
        return fail(action, '当前没有检索结果')
      }
      return ok(action, `检索到 ${summary.matchCount} 个匹配，Top1: ${summary.topPlayerName} (${summary.topScore}%)`)
    }

    // 读取结果证据
    if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_EVIDENCE) {
      const evidence = pageContext.getResultEvidence?.()
      if (!evidence) {
        return fail(action, '当前没有检索结果')
      }
      return ok(action, `共 ${evidence.totalMatches} 个匹配结果`)
    }

    return fail(action, `图片检索页面暂不支持动作: ${action.kind}`)
  }
}
