/**
 * ST-GCN 动作识别页面适配器 (shooting-lab)
 *
 * 将 Agent 动作分发到 ST-GCN 动作识别页的 PageContext 方法。
 * 路由: /ai-pose/stgcn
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
  pageKey: 'shooting-lab',
  route: '/ai-pose/stgcn',

  async execute(action, context) {
    const pageContext = context.pageContext
    if (!pageContext) {
      return fail(action, 'ST-GCN 动作识别页面尚未就绪')
    }

    // 高亮
    if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
      return context.highlightElement(
        resolveActionElement(context, action, 'spotlight'),
        action,
        '已高亮 ST-GCN 识别区域'
      )
    }

    // 滚动到视野
    if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
      return context.scrollElementIntoView(
        resolveActionElement(context, action, 'scroll'),
        action,
        '已滚动到 ST-GCN 识别区域'
      )
    }

    // 加载内置演示素材
    if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
      const assetKey = action.payload?.assetKey || 'stgcn-demo-image'
      const file = await fetchBuiltinDemoFile(assetKey)
      await pageContext.loadBuiltinAsset?.(file, assetKey)
      return ok(action, '已加载内置动作识别素材')
    }

    // 设置表单值（如上传模式切换）
    if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
      await pageContext.setField?.(action.payload?.fieldKey, action.payload?.value)
      return ok(action, '已更新 ST-GCN 识别参数')
    }

    // 触发按钮（开始识别 / 清除）
    if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
      await pageContext.triggerButton?.(action.payload?.buttonKey, { signal: context.signal })
      return ok(action, '已触发 ST-GCN 识别操作')
    }

    // 读取结果摘要
    if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_SUMMARY) {
      const summary = pageContext.getResultSummary?.()
      if (!summary) {
        return fail(action, '当前没有 ST-GCN 识别结果')
      }
      const parts = [`动作: ${summary.actionLabel || '--'}`]
      if (summary.confidence) {
        parts.push(`置信度: ${summary.confidence}`)
      }
      if (summary.topPredictions?.length) {
        parts.push(`Top-${summary.topPredictions.length} 已生成`)
      }
      return ok(action, parts.join('，'))
    }

    return fail(action, `ST-GCN 识别页面暂不支持动作: ${action.kind}`)
  }
}
