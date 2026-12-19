import { listReidHistory } from '../../../../api/ai/reid.js'
import { normalizeReidTask } from '../../insights.js'
import { AI_PAGE_ROUTES } from '../../../pageRoutes.js'
import { resolveErrorMessage } from '../../../format.js'
import type { MobileAgentAction, MobileAgentExecutionResult } from '../actionTypes.js'
import type { MobileAgentSnapshot, MobilePageResult } from '../observer/mobilePageSnapshotTypes.js'
import type { MobilePageAgentAdapter } from '../registry/mobilePageAdapterTypes.js'

const TARGETS = [
  {
    targetKey: 'image-query',
    label: '图片检索',
    kind: 'asset' as const,
    enabled: true,
    visible: true,
    hint: '打开图片检索入口，由用户手动选择图片'
  },
  {
    targetKey: 'recent-reid-result',
    label: '最近检索结果',
    kind: 'result' as const,
    enabled: true,
    visible: true,
    hint: '读取最近 ReID 图片检索任务摘要'
  }
]

const buildSnapshot = async (): Promise<MobileAgentSnapshot> => {
  try {
    const response = await listReidHistory({ pageNum: 1, pageSize: 3 })
    const tasks = (response.rows || []).map(normalizeReidTask)
    const latestTask = tasks[0]
    const topMatch = latestTask?.results[0]
    const result: MobilePageResult = {
      resultKey: 'recent-reid-image-query',
      title: 'ReID 图片检索',
      summary: latestTask
        ? `最近一次 ReID 任务 ${latestTask.taskId}，状态 ${latestTask.statusLabel}，候选 ${latestTask.results.length} 个。${topMatch ? `Top1：${topMatch.playerName}，相似度 ${topMatch.similarityText}` : '暂无候选结果。'}`
        : '当前暂未读取到 ReID 历史。可以进入页面后手动上传图片发起球员检索。',
      detail: latestTask?.displayTime || '上传图片需要用户手动选择本地素材。'
    }

    return {
      route: AI_PAGE_ROUTES.reid,
      pageKey: 'reid-index',
      title: 'ReID 图片检索',
      ready: true,
      summary: '可上传图片进行球员检索，也可查看最近 ReID 历史任务。',
      capabilities: [
        {
          key: 'read-reid-recent-result',
          label: '读取最近 ReID 结果',
          description: '读取最近一次 ReID 图片检索任务和 Top1 候选。',
          actionKinds: ['read_result_summary'],
          riskLevel: 'low'
        },
        {
          key: 'focus-image-query',
          label: '定位图片上传入口',
          description: '定位到图片检索入口，用户需要手动选择本地图片。',
          actionKinds: ['focus_section'],
          riskLevel: 'low'
        }
      ],
      targets: TARGETS,
      result
    }
  } catch (error) {
    return {
      route: AI_PAGE_ROUTES.reid,
      pageKey: 'reid-index',
      title: 'ReID 图片检索',
      ready: true,
      summary: resolveErrorMessage(error, 'ReID 摘要暂时读取失败，可先进入图片检索页手动选择图片。'),
      capabilities: [],
      targets: TARGETS
    }
  }
}

const ok = (
  action: MobileAgentAction,
  message: string,
  snapshot: MobileAgentSnapshot
): MobileAgentExecutionResult => ({
  actionId: action.actionId,
  status: 'ok',
  message,
  resultSummary: snapshot.result?.summary || snapshot.summary,
  snapshotSummary: snapshot.summary
})

export const reidIndexAdapter: MobilePageAgentAdapter = {
  pageKey: 'reid-index',
  routes: [AI_PAGE_ROUTES.reid],
  observe: buildSnapshot,
  execute: async (action) => {
    const snapshot = await buildSnapshot()
    if (action.kind === 'read_result_summary') {
      return ok(action, '已读取 ReID 图片检索摘要', snapshot)
    }
    if (action.kind === 'focus_section') {
      return ok(action, '已定位到图片检索入口', snapshot)
    }
    return {
      actionId: action.actionId,
      status: 'blocked',
      message: 'ReID 图片检索页暂不支持这个自动动作'
    }
  }
}
