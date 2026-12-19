import { AGENT_ACTION_TYPES } from '../support/agentActionTypes.js'
import { resolveActionTarget } from '../support/resolveActionTarget.js'

function ok(action, message) {
  return { actionId: action?.actionId || '', status: 'ok', message }
}

function fail(action, message) {
  return { actionId: action?.actionId || '', status: 'failed', message }
}

function resolveActionElement(context, pageContext, action, role = 'default') {
  return context.resolveActionElement?.(action, role) || pageContext.getElement(resolveActionTarget(action))
}

export function createGuidePageAdapter({ pageKey, route, pageLabel }) {
  return {
    pageKey,
    route,
    async execute(action, context) {
      const pageContext = context.pageContext
      if (!pageContext) {
        return fail(action, `${pageLabel}页面尚未就绪`)
      }

      if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
        return context.highlightElement(
          resolveActionElement(context, pageContext, action, 'spotlight'),
          action,
          `已高亮${pageLabel}重点区域`
        )
      }

      if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
        return context.scrollElementIntoView(
          resolveActionElement(context, pageContext, action, 'scroll'),
          action,
          `已滚动到${pageLabel}重点区域`
        )
      }

      if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
        if (typeof pageContext.triggerButton !== 'function') {
          return fail(action, `${pageLabel}页面暂不支持动作 ${action.kind}`)
        }
        await pageContext.triggerButton(action.payload?.buttonKey, { signal: context.signal })
        return ok(action, `已触发${pageLabel}页面按钮动作`)
      }

      return fail(action, `${pageLabel}页面暂不支持动作 ${action.kind}`)
    }
  }
}

export { ok }
