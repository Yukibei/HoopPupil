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
  return context.resolveActionElement?.(action, role) || context.pageContext?.getElement?.(resolveActionTarget(action))
}

export default {
  pageKey: 'reid-video-search',
  route: '/reid/smart-search',
  async execute(action, context) {
    const pageContext = context.pageContext
    if (!pageContext) {
      return fail(action, '视频检索页面尚未就绪')
    }

    if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
      return context.highlightElement(
        resolveActionElement(context, action, 'spotlight'),
        action,
        '已高亮视频检索区域'
      )
    }
    if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
      return context.scrollElementIntoView(
        resolveActionElement(context, action, 'scroll'),
        action,
        '已滚动到视频检索区域'
      )
    }
    if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
      const assetKey = action.payload?.assetKey || 'reid-demo-video'
      const file = await fetchBuiltinDemoFile(assetKey)
      await pageContext.loadBuiltinAsset?.(file, assetKey)
      return ok(action, '已加载内置视频素材')
    }
    if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
      await pageContext.setField?.(action.payload?.fieldKey, action.payload?.value)
      return ok(action, '已更新视频检索参数')
    }
    if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
      await pageContext.triggerButton?.(action.payload?.buttonKey, { signal: context.signal })
      return ok(action, '已触发视频检索按钮')
    }

    return fail(action, `视频检索页面暂不支持动作: ${action.kind}`)
  }
}
