import { AI_PAGE_ROUTES } from '../../../pageRoutes.js'
import type { MobileAgentAction } from '../actionTypes.js'
import { resolveCatalogActions } from '../catalog/capabilityCatalog.js'
import type { MobileAgentBuiltinScript } from './mobileAgentScriptTypes.js'

const normalizeGoal = (goal: string) => goal.trim().toLowerCase()

const includesAny = (source: string, words: string[]) =>
  words.some((word) => source.includes(word))

const createAction = (
  index: number,
  kind: MobileAgentAction['kind'],
  summary: string,
  payload: MobileAgentAction['payload'] = {}
): MobileAgentAction => ({
  actionId: `builtin-mobile-action-${Date.now()}-${index}`,
  kind,
  summary,
  payload
})

export const mobileAgentBuiltinScripts: MobileAgentBuiltinScript[] = [
  {
    script: {
      scriptKey: 'open_latest_pose_report',
      goal: '打开姿态报告并读取最近一次报告摘要',
      triggers: '姿态报告,动作报告,训练建议,看看结果',
      stepCount: 2
    },
    match: (goal) => {
      const normalized = normalizeGoal(goal)
      return includesAny(normalized, ['姿态报告', '动作报告', 'pose report']) ||
        (includesAny(normalized, ['姿态', '动作']) && includesAny(normalized, ['报告', '结果', '建议']))
    },
    createActions: () => [
      createAction(0, 'navigate', '打开姿态报告', {
        route: AI_PAGE_ROUTES.poseReport,
        riskLevel: 'low'
      }),
      createAction(1, 'read_result_summary', '读取姿态报告摘要', {
        pageKey: 'pose-report',
        targetKey: 'latest-report',
        riskLevel: 'low'
      }),
      createAction(2, 'complete_task', '已整理姿态报告结果', {
        pageKey: 'pose-report',
        contextKey: 'latest-pose-report',
        riskLevel: 'low'
      })
    ]
  }
]

export const getMobileAgentBuiltinScriptSummaries = () =>
  mobileAgentBuiltinScripts.map((item) => item.script)

export const resolveMobileAgentBuiltinActions = (goal: string): MobileAgentAction[] => {
  const catalogActions = resolveCatalogActions(goal)
  if (catalogActions.length > 0) {
    return catalogActions
  }

  const script = mobileAgentBuiltinScripts.find((item) => item.match(goal))
  return script ? script.createActions() : []
}
