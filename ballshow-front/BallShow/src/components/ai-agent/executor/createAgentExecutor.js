/**
 * Agent 执行器 - 核心执行逻辑
 *
 * 负责动作分发、页面适配器调度、结果收集
 * 从原 useAgentExecutor.js 提取，只保留执行流程控制
 * 视觉、DOM、等待逻辑已拆分到对应子模块
 */

import {
  getAgentActionTimeoutMs,
  isTargetAction,
  requiresManualButtonConfirmation
} from '../policy/agentExecutionPolicy.js'
import { getAgentPageContext } from '../support/agentPageContextRegistry.js'
import { AGENT_ACTION_TYPES } from '../support/agentActionTypes.js'
import { normalizeAgentAction } from '../support/normalizeAgentAction.js'

import { NAVIGATION_SETTLE_MS, ACTION_SETTLE_MS, PAGE_CONTEXT_WAIT_TIMEOUT_MS, CURSOR_SETTLE_MS } from './executorConstants.js'
import { wait, waitForPageContext, withTimeout } from './executorWait.js'
import { highlightElement, bringElementIntoView } from './executorSpotlight.js'
import { playCursorAction, resolveActionElement, resolveActionTargetKey } from './executorCursorOrchestrator.js'
import { createExecutorTraceRecorder } from './executorTraceRecorder.js'
import { getManifestByKey, getManifestByRoute } from '../manifest/manifestRegistry.js'

/**
 * 构造失败结果
 */
function buildFailedResult(action, message) {
  return {
    actionId: action?.actionId || '',
    status: 'failed',
    message
  }
}

/**
 * 构造成功结果
 */
function buildOkResult(action, message) {
  return {
    actionId: action?.actionId || '',
    status: 'ok',
    message
  }
}

function normalizeKey(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

/**
 * 创建 Agent 执行器实例
 *
 * @param {Object} options
 * @param {Object} options.router - Vue Router 实例
 * @param {Object} options.registry - 页面适配器注册表
 * @param {Object} [options.cursor] - 光标控制器
 * @param {function} [options.getPageContext] - 获取页面上下文的函数
 * @param {function} [options.resolveActionTimeoutMs] - 获取动作超时的函数
 * @returns {{ executeAction: function }}
 */
export function createAgentExecutor({
  router,
  registry,
  cursor = null,
  getPageContext = getAgentPageContext,
  resolveActionTimeoutMs = getAgentActionTimeoutMs
}) {
  function resolveElement(pageContext, targetKey) {
    return pageContext?.getElement?.(targetKey) || null
  }

  /**
   * 高亮元素（委托给 executorSpotlight）
   */
  async function doHighlightElement(element, action, successMessage, signal) {
    return highlightElement(element, action, successMessage, signal, buildOkResult, buildFailedResult)
  }

  /**
   * 滚动元素到可视区域
   */
  async function scrollElementIntoView(element, action, successMessage, signal) {
    if (!element) {
      return buildFailedResult(action, '未找到 targetKey 对应的目标区域')
    }
    await bringElementIntoView(element, signal)
    return buildOkResult(action, successMessage)
  }

  /**
   * 执行单个动作
   *
   * @param {Object} action - 动作对象 { kind, actionId, payload }
   * @param {Object} [executionContext] - 执行上下文 { signal }
   * @returns {Object} 执行结果 { actionId, status, message }
   */
  async function executeAction(action, executionContext = {}) {
    const recordAndReturn = createExecutorTraceRecorder(action, executionContext)

    if (!action?.kind) {
      return recordAndReturn(buildFailedResult(action, '缺少动作类型'), action)
    }

    const normalizedAction = normalizeAgentAction(action)

    const userConfirmedButton = executionContext.confirmedActionId === normalizedAction.actionId
      && normalizedAction.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON
    if (requiresManualButtonConfirmation(normalizedAction) && !userConfirmedButton) {
      return recordAndReturn(
        buildFailedResult(normalizedAction, '请检查页面参数并亲自在页面点击按钮后提交任务'),
        normalizedAction
      )
    }

    // 导航动作：通过全局搜索框模拟交互跳转
    if (normalizedAction.kind === AGENT_ACTION_TYPES.NAVIGATE) {
      let route = normalizeKey(normalizedAction?.payload?.route)
      if (!route) {
        return recordAndReturn(buildFailedResult(normalizedAction, '缺少跳转路由'), normalizedAction)
      }

      // 解析 route 字符串中内嵌的 query (如 "/reid/insights?tab=explain")
      let query = normalizedAction?.payload?.query || null
      if (!query && route.includes('?')) {
        const [path, qs] = route.split('?')
        route = path
        query = Object.fromEntries(new URLSearchParams(qs))
      }

      const pageKey = normalizeKey(normalizedAction?.payload?.pageKey)
      const manifest = pageKey ? getManifestByKey(pageKey) : getManifestByRoute(route)
      if (!query && manifest?.routeQuery) {
        query = manifest.routeQuery
      }
      const routeTarget = query ? { path: route, query } : route
      const resolvedRoute = router.resolve(routeTarget)
      const routeRecord = resolvedRoute.matched[resolvedRoute.matched.length - 1]
      if (
        !routeRecord ||
        routeRecord.path === '/:pathMatch(.*)*' ||
        !resolvedRoute.meta?.title
      ) {
        return recordAndReturn(
          buildFailedResult(normalizedAction, '跳转目标不是项目中可访问的业务页面'),
          normalizedAction
        )
      }

      // 直接路由跳转
      // 注：原先此处尝试通过 window.__globalSearchApi 模拟搜索框交互跳转，
      // 但该 API 在整个项目中从未被注册（只此处引用），是死代码。
      // 旧逻辑还会因 await searchApi.performSearch() 在第二次跳转时陷入死锁，
      // 导致 SSE stream 卡在 await onEvent 阶段、60 秒 abort 失效。已清理。
      await router.push(routeTarget)
      await wait(NAVIGATION_SETTLE_MS, executionContext.signal)
      return recordAndReturn(
        buildOkResult(normalizedAction, `已打开 ${route}${query ? '?' + new URLSearchParams(query).toString() : ''}`),
        normalizedAction
      )
    }

    // 页面动作：需要 pageKey 定位
    const pageKey = normalizeKey(normalizedAction?.payload?.pageKey)
    if (!pageKey) {
      return recordAndReturn(buildFailedResult(normalizedAction, '缺少 pageKey，无法执行页面动作'), normalizedAction)
    }

    if (isTargetAction(normalizedAction) && !resolveActionTargetKey(normalizedAction?.payload)) {
      return recordAndReturn(buildFailedResult(normalizedAction, '缺少 targetKey，无法定位目标区域'), normalizedAction)
    }

    const adapter = registry.getAdapterByPageKey(pageKey)
    if (!adapter) {
      return recordAndReturn(
        buildFailedResult(normalizedAction, `未找到 pageKey 对应的页面适配器: ${pageKey}`),
        normalizedAction
      )
    }

    const timeoutMs = resolveActionTimeoutMs(normalizedAction)
    const timeoutMessage = `${normalizedAction.kind} 执行超时，请稍后重试`

    try {
      // 等待页面上下文就绪
      const pageContext = await waitForPageContext(
        pageKey,
        getPageContext,
        executionContext.signal,
        Math.min(timeoutMs, PAGE_CONTEXT_WAIT_TIMEOUT_MS)
      )

      if (normalizedAction.kind === AGENT_ACTION_TYPES.WAIT_FOR_RESULT) {
        const result = await withTimeout(async () => {
          if (typeof pageContext?.waitForResult === 'function') {
            await pageContext.waitForResult({ signal: executionContext.signal })
            return buildOkResult(normalizedAction, '已等待结果完成')
          }

          const summary = pageContext?.getResultSummary?.()
          if (summary !== null && summary !== undefined) {
            return buildOkResult(normalizedAction, '结果已准备完成')
          }

          const evidence = pageContext?.getResultEvidence?.()
          if (evidence !== null && evidence !== undefined) {
            return buildOkResult(normalizedAction, '结果已准备完成')
          }

          return buildFailedResult(normalizedAction, '当前页面暂不支持等待结果')
        }, timeoutMs, timeoutMessage)

        await wait(ACTION_SETTLE_MS, executionContext.signal)
        return recordAndReturn(result, normalizedAction)
      }

      // 播放光标动画
      await playCursorAction(normalizedAction, pageContext, executionContext.signal, cursor)

      // 委托给页面适配器执行
      const result = await withTimeout(() => adapter.execute(normalizedAction, {
        router,
        pageContext,
        signal: executionContext.signal,
        resolveElement(targetKey) {
          return resolveElement(pageContext, targetKey)
        },
        resolveActionElement(currentAction, role = 'default') {
          return resolveActionElement(pageContext, currentAction, role)
        },
        highlightElement(element, currentAction, successMessage) {
          return doHighlightElement(element, currentAction, successMessage, executionContext.signal)
        },
        scrollElementIntoView(element, currentAction, successMessage) {
          return scrollElementIntoView(element, currentAction, successMessage, executionContext.signal)
        }
      }), timeoutMs, timeoutMessage)

      // 动作间隔
      await wait(ACTION_SETTLE_MS, executionContext.signal)
      return recordAndReturn(result, normalizedAction)
    } catch (error) {
      return recordAndReturn(
        buildFailedResult(normalizedAction, error?.message || '页面动作执行失败'),
        normalizedAction
      )
    }
  }

  return {
    executeAction
  }
}

/**
 * composable 包装 (保持向后兼容)
 */
export function useAgentExecutor(options) {
  return createAgentExecutor(options)
}
