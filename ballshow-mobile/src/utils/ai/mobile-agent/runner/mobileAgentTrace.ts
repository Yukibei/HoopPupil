import type { MobileAgentAction, MobileAgentExecutionResult } from '../actionTypes.js'

export interface MobileAgentTraceItem {
  step: number
  action: MobileAgentAction
  result: MobileAgentExecutionResult
  startedAt: number
  endedAt: number
}

export const createTraceSummary = (items: MobileAgentTraceItem[]) =>
  items
    .map((item) => `${item.step}. ${item.action.kind}:${item.result.status}:${item.result.message}`)
    .join('\n')

export const hasTraceActionKind = (
  items: MobileAgentTraceItem[],
  kind: MobileAgentAction['kind']
) => items.some((item) => item.action.kind === kind)

export const hasBlockingTraceResult = (items: MobileAgentTraceItem[]) =>
  items.some((item) =>
    item.result.status === 'failed' ||
    item.result.status === 'blocked' ||
    item.result.status === 'confirming'
  )
