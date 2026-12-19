import type { MobileAgentAction, MobileAgentExecutionResult } from './actionTypes.js'
import { request } from '../../../api/http.js'
import { ensureDefaultMobilePageAdapters } from './adapters/defaultMobileAdapters.js'
import { observeCurrentMobilePage } from './observer/mobilePageObserver.js'
import { resolveMobilePageAgentAdapter } from './registry/mobilePageActionRegistry.js'
import { navigateByMobileAgent } from './routePolicy.js'
import { buildConfirmRequest, resolveActionRiskLevel } from './riskPolicy.js'

interface ExecuteMobileAgentActionOptions {
  confirmed?: boolean
}

const ok = (action: MobileAgentAction, message: string): MobileAgentExecutionResult => ({
  actionId: action.actionId,
  status: 'ok',
  message
})

const done = (action: MobileAgentAction, message: string): MobileAgentExecutionResult => ({
  actionId: action.actionId,
  status: 'done',
  message,
  resultSummary: message
})

const failed = (action: MobileAgentAction, message: string): MobileAgentExecutionResult => ({
  actionId: action.actionId,
  status: 'failed',
  message
})

const blocked = (action: MobileAgentAction, message: string): MobileAgentExecutionResult => ({
  actionId: action.actionId,
  status: 'blocked',
  message
})

export const executeMobileAgentAction = async (
  action: MobileAgentAction,
  options: ExecuteMobileAgentActionOptions = {}
): Promise<MobileAgentExecutionResult> => {
  ensureDefaultMobilePageAdapters()
  const riskLevel = resolveActionRiskLevel(action)

  if (riskLevel === 'high') {
    return blocked(action, '这个操作需要你手动完成')
  }

  if (riskLevel === 'medium' && !options.confirmed) {
    return {
      actionId: action.actionId,
      status: 'confirming',
      message: '需要确认后继续',
      confirmRequest: buildConfirmRequest(action)
    }
  }

  const ticket = /^page:([a-f0-9-]{36}):(\d+)$/.exec(action.actionId)
  const receipt = (operation: 'claim' | 'ok' | 'failed') => ticket && request({
    url: `/ai/assistant/pages/${ticket[1]}/${ticket[2]}/${operation}`, method: 'POST'
  })
  try {
    await receipt('claim')
    const result = await executeRegisteredAction(action)
    await receipt(result.status === 'ok' || result.status === 'done' ? 'ok' : 'failed')
    return result
  } catch (error) {
    return failed(action, error instanceof Error ? error.message : '页面任务中断，请核对当前页面')
  }
}

const executeRegisteredAction = async (action: MobileAgentAction): Promise<MobileAgentExecutionResult> => {
  try {
    if (action.kind === 'observe_page') {
      const snapshot = await observeCurrentMobilePage()
      return {
        ...ok(action, snapshot.summary || '已读取当前页面状态'),
        resultSummary: snapshot.result?.summary,
        snapshotSummary: snapshot.summary
      }
    }

    if (action.kind === 'navigate') {
      await navigateByMobileAgent(action.payload.route)
      uni.$emit('lobster-floating:refresh')
      return ok(action, action.summary || '已打开目标页面')
    }

    if (action.kind === 'complete_task') {
      return done(action, action.summary || '小龙虾已完成')
    }

    if (
      action.kind === 'read_result_summary' ||
      action.kind === 'focus_section' ||
      action.kind === 'set_field' ||
      action.kind === 'trigger_button' ||
      action.kind === 'wait_for_result'
    ) {
      const adapter = resolveMobilePageAgentAdapter(undefined, action.payload.pageKey)
      if (!adapter) {
        return blocked(action, '当前页面暂未接入这个自动动作')
      }
      return adapter.execute(action)
    }

    return blocked(action, '这个页面动作还在接入中')
  } catch (error) {
    return failed(action, error instanceof Error ? error.message : '执行失败')
  }
}
