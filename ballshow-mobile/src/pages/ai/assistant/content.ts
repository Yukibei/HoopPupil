import type { AssistantAgentContext } from '../../../api/ai/assistant/index.js'
import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  MARKET_PAGE_ROUTES,
  resolvePoseTrainingEntry,
  resolvePoseTrainingRoute
} from '../../../utils/pageRoutes'

export interface AssistantQuickLink {
  key: string
  title: string
  description: string
  path: string
}

export const assistantCoachAvatar = '/basketball_ball_wc1oepr1pjlw.svg'
export const assistantCoachName = 'Hoop Pupil 智能教练'
export const assistantCoachRole = '完整了解训练、姿态分析、球探对标、ReID 与社区消息'
export const assistantWelcomeMessage = '我是你的项目智能教练。直接告诉我今天想练什么、遇到了什么问题，或者你要继续哪一段训练分析。'
export const assistantConversationHint = '向智能教练描述你的训练目标'

export const assistantStarterPrompts = [
  '根据我今天的训练安排，先帮我定一个 30 分钟投篮计划。',
  '结合姿态分析结果，告诉我现在最该先改哪一个动作。',
  '如果我要对标目标球员，训练、球探和 ReID 应该怎么串起来？'
] as const

const poseTrainingEntry = resolvePoseTrainingEntry()
const poseTrainingRoute = resolvePoseTrainingRoute()

export const assistantQuickLinks: AssistantQuickLink[] = [
  {
    key: 'training',
    title: `去${poseTrainingEntry.title}`,
    description: poseTrainingEntry.description,
    path: poseTrainingRoute
  },
  {
    key: 'pose',
    title: '看姿态报告',
    description: '把关键动作分解和偏差点拉出来。',
    path: AI_PAGE_ROUTES.poseReport
  },
  {
    key: 'scout',
    title: '打开球探对标',
    description: '把动作和节奏对到目标球员模板。',
    path: AI_PAGE_ROUTES.scout
  }
]

export const createAssistantAgentContext = (): AssistantAgentContext => ({
  currentPage: '移动端训练管家',
  lastResult: '当前位于训练管家独立对话页，可继续追问训练、姿态分析、球探对标、ReID 检索、今日比赛、球鞋市集和社区消息相关问题。',
  taskTarget: '结合项目完整语境，为用户输出下一步训练建议和页面入口建议。涉及支付、下单、最终发布、删除、退款时，只能提示用户手动确认，不要承诺静默执行。',
  matchedCapabilities: [
    'live-training',
    'pose-analysis',
    'scout-report',
    'reid-search',
    'basketball-today',
    'market-center',
    'community-context',
    'coach-memory'
  ],
  capabilities: [
    {
      key: 'live-training',
      description: poseTrainingEntry.description,
      tags: '训练,摄像头,实时反馈',
      route: poseTrainingRoute,
      input: '摄像头画面',
      output: '训练反馈'
    },
    {
      key: 'pose-analysis',
      description: '姿态分析与训练报告，查看动作拆解和纠偏建议。',
      tags: '姿态,报告,纠偏',
      route: AI_PAGE_ROUTES.poseReport,
      input: '动作截图',
      output: '姿态报告'
    },
    {
      key: 'scout-report',
      description: '球探对标，定位更接近的球员模板和训练方向。',
      tags: '球探,模板,对标',
      route: AI_PAGE_ROUTES.scout,
      input: '训练数据',
      output: '球探建议'
    },
    {
      key: 'reid-search',
      description: '以图搜人和片段回查，帮助锁定球员与历史记录。',
      tags: '球员识别,检索,历史',
      route: AI_PAGE_ROUTES.reid,
      input: '图片或视频片段',
      output: '候选检索结果'
    },
    {
      key: 'basketball-today',
      description: '查看今日比赛、实时比分和近期赛程。',
      tags: '比赛,赛程,实时比分',
      route: BASKETBALL_PAGE_ROUTES.center,
      input: '比赛日期或球队',
      output: '赛程摘要'
    },
    {
      key: 'market-center',
      description: '浏览球鞋市集、价格走势和鉴定担保；购买和支付必须由用户手动确认。',
      tags: '球鞋,市集,交易,鉴定',
      route: MARKET_PAGE_ROUTES.center,
      input: '鞋款、品牌、预算',
      output: '球鞋入口建议'
    },
    {
      key: 'community-publish',
      description: '进入社区发帖准备页，最终发布由用户确认。',
      tags: '社区,发帖,内容',
      route: COMMUNITY_PAGE_ROUTES.create,
      input: '话题、正文、附件',
      output: '发帖准备'
    },
    {
      key: 'community-context',
      description: '理解社区互动、消息和训练讨论上下文，帮助延续项目对话。',
      tags: '社区,消息,上下文',
      route: AI_PAGE_ROUTES.center,
      input: '历史对话',
      output: '上下文建议'
    },
    {
      key: 'coach-memory',
      description: '当前支持会话历史和本轮承接；长期训练画像、偏好和阶段目标需要后端记忆接口继续接入。',
      tags: '职业教练,长期记忆,训练画像',
      route: AI_PAGE_ROUTES.assistant,
      input: '训练历史摘要',
      output: '阶段性教练建议'
    }
  ],
  scripts: [
    {
      scriptKey: 'training-plan',
      goal: '根据用户当前状态给出训练安排和优先级建议',
      triggers: '训练计划,纠偏,今日练什么',
      stepCount: 3
    },
    {
      scriptKey: 'project-aware-coach',
      goal: '在理解项目模块语境的前提下继续训练对话',
      triggers: '姿态分析,球探对标,ReID,社区,消息,球鞋,今日比赛',
      stepCount: 3
    },
    {
      scriptKey: 'risk-aware-navigation',
      goal: '把用户带到正确页面，同时阻断支付、下单、删除、退款等高风险静默动作',
      triggers: '购买球鞋,发帖,上传图片,支付,退款,下单',
      stepCount: 2
    }
  ]
})
