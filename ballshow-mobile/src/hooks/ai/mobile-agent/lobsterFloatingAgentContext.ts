import type { AssistantAgentContext } from '../../../api/ai/assistant/index.js'
import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  resolvePoseTrainingEntry,
  resolvePoseTrainingRoute
} from '../../../utils/pageRoutes'
import { resolveRuntimePlatform } from '../../../utils/platform'
import { getCurrentRoutePath } from '../../../utils/ai/mobile-agent'

export const buildLobsterFloatingAgentContext = (): AssistantAgentContext => {
  const trainingEntry = resolvePoseTrainingEntry()
  const trainingRoute = resolvePoseTrainingRoute()
  return {
    currentPage: getCurrentRoutePath() || '移动端当前页面',
    taskTarget: `平台=${resolveRuntimePlatform()}，以低风险 App 内自动操作为主。`,
    matchedCapabilities: ['mobile-training', 'mobile-pose-report', 'mobile-reid', 'mobile-shot-chart'],
    capabilities: [
      {
        key: 'mobile-training',
        description: trainingEntry.description,
        tags: '训练,投篮,实时反馈',
        route: trainingRoute,
        input: '训练目标',
        output: '训练入口'
      },
      {
        key: 'mobile-pose-report',
        description: '打开姿态报告，查看动作拆解和训练建议。',
        tags: '姿态报告,纠偏,动作分析',
        route: AI_PAGE_ROUTES.poseReport,
        input: '训练问题',
        output: '报告摘要'
      },
      {
        key: 'mobile-reid',
        description: '打开 ReID 检索入口，支持后续上传图片或视频识别球员。',
        tags: '搜球员,ReID,以图搜人',
        route: AI_PAGE_ROUTES.reid,
        input: '球员图片或视频',
        output: '候选球员'
      },
      {
        key: 'mobile-shot-chart',
        description: '打开投篮热区页面，查看投篮分布。',
        tags: '投篮热图,热区,命中率',
        route: BASKETBALL_PAGE_ROUTES.shotChart,
        input: '球员或比赛',
        output: '热区分析'
      }
    ]
  }
}
