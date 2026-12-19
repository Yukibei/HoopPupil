import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  MARKET_PAGE_ROUTES,
  resolvePoseTrainingRoute
} from '../../../pageRoutes.js'
import type { MobileAgentRiskLevel } from '../actionTypes.js'
import type { MobileAgentIntentKind } from '../intent/mobileAgentIntentClassifier.js'

export interface MobileRouteCapabilityDefinition {
  key: string
  moduleKey: string
  title: string
  description: string
  route: string
  pageKey?: string
  intentKinds: MobileAgentIntentKind[]
  keywords: string[]
  riskLevel: MobileAgentRiskLevel
  summaryTargetKey?: string
  summaryText?: string
}

export const mobileRouteCapabilityMap: MobileRouteCapabilityDefinition[] = [
  {
    key: 'pose-report',
    moduleKey: 'pose',
    title: '姿态报告',
    description: '查看最近一次姿态分析结论和训练建议。',
    route: AI_PAGE_ROUTES.poseReport,
    pageKey: 'pose-report',
    intentKinds: ['task', 'search'],
    keywords: ['姿态报告', '动作报告', '训练结果', '上次训练结果', '最近训练结果', '训练建议', '动作建议', 'pose report'],
    riskLevel: 'low',
    summaryTargetKey: 'latest-report',
    summaryText: '读取姿态报告摘要'
  },
  {
    key: 'pose-training-plan',
    moduleKey: 'pose',
    title: '训练计划',
    description: '查看姿态训练计划和建议动作。',
    route: AI_PAGE_ROUTES.poseTrainingPlan,
    intentKinds: ['task'],
    keywords: ['训练计划', '动作计划', '练习计划'],
    riskLevel: 'low'
  },
  {
    key: 'pose-training-records',
    moduleKey: 'pose',
    title: '训练记录',
    description: '查看历史训练记录。',
    route: AI_PAGE_ROUTES.poseTrainingRecords,
    intentKinds: ['task', 'search'],
    keywords: ['训练记录', '历史训练', '训练历史'],
    riskLevel: 'low'
  },
  {
    key: 'avatar-generate',
    moduleKey: 'ai-creation',
    title: 'AI 头像生成',
    description: '进入 AI 头像工作台，由用户上传图片并生成篮球头像。',
    route: AI_PAGE_ROUTES.avatar,
    pageKey: 'avatar-generate',
    intentKinds: ['task', 'create'],
    keywords: [
      'ai头像',
      'ai 头像',
      '生成ai头像',
      '生成 ai 头像',
      'AI头像',
      '生成头像',
      '做头像',
      '篮球头像',
      '头像生成',
      '帮我做头像'
    ],
    riskLevel: 'low'
  },
  {
    key: 'scout-match',
    moduleKey: 'ai-creation',
    title: 'AI 球探对标',
    description: '进入 AI 球探工作台，上传球员样本生成球探对标报告。',
    route: AI_PAGE_ROUTES.scout,
    pageKey: 'scout-match',
    intentKinds: ['task', 'search'],
    keywords: ['球探对标', 'AI球探', 'ai球探', '球探分析', '球探报告', '球星对标', '对标球星', '球员对标'],
    riskLevel: 'low'
  },
  {
    key: 'pose-analysis-workbench',
    moduleKey: 'pose',
    title: '姿态分析工作台',
    description: '进入姿态分析工作台，由用户手动上传动作截图或视频后查看姿态反馈。',
    route: AI_PAGE_ROUTES.pose,
    pageKey: 'pose-analysis-workbench',
    intentKinds: ['task'],
    keywords: [
      '姿态分析',
      '动作分析',
      '看动作',
      '动作截图',
      '训练校验',
      '上传截图',
      '上传动作截图',
      '上传训练截图',
      '上传图片看动作',
      '上传一张图给我看动作',
      '上传一张图片看动作',
      '上传图片给我看动作',
      '姿态分析工作台',
      '训练反馈'
    ],
    riskLevel: 'low'
  },
  {
    key: 'interactive-training',
    moduleKey: 'pose',
    title: '互动训练',
    description: '进入互动训练或训练校验页，由用户确认摄像头和训练素材。此能力只负责打开入口。',
    route: resolvePoseTrainingRoute(),
    pageKey: 'interactive-training',
    intentKinds: ['task'],
    keywords: [
      '互动训练',
      '实时训练',
      '开始训练',
      '进行训练',
      '打开摄像头训练',
      '投篮训练'
    ],
    riskLevel: 'low'
  },
  {
    key: 'reid-index',
    moduleKey: 'reid',
    title: 'ReID 图片检索',
    description: '进入 ReID 图片检索页，由用户手动选择图片并提交检索。',
    route: AI_PAGE_ROUTES.reid,
    pageKey: 'reid-index',
    intentKinds: ['task', 'search'],
    keywords: [
      'reid',
      '以图搜人',
      '找人',
      '检索人物',
      '图片检索',
      '球员检索',
      '上传图片检索',
      '上传图片找球员',
      '上传图片识别球员',
      '用图片找人',
      '图片找人',
      '识别球员',
      '认出球员',
      '识别这个人'
    ],
    riskLevel: 'low',
    summaryTargetKey: 'recent-reid-result',
    summaryText: '读取最近 ReID 图片检索摘要'
  },
  {
    key: 'reid-history',
    moduleKey: 'reid',
    title: 'ReID 历史',
    description: '查看 ReID 历史记录。',
    route: AI_PAGE_ROUTES.reidHistory,
    intentKinds: ['task', 'search'],
    keywords: ['reid 历史', 'reid记录', '检索历史', '历史记录'],
    riskLevel: 'low'
  },
  {
    key: 'reid-video',
    moduleKey: 'reid',
    title: 'ReID 视频检索',
    description: '进入视频检索页。',
    route: AI_PAGE_ROUTES.reidVideo,
    intentKinds: ['task', 'search'],
    keywords: ['视频检索', 'reid 视频', '视频找人', '用视频找人', '上传视频找人', '视频识别球员'],
    riskLevel: 'low'
  },
  {
    key: 'basketball-today',
    moduleKey: 'basketball-data',
    title: '今日比赛',
    description: '进入篮球首页查看今日比赛、实时比分和近期赛程。',
    route: BASKETBALL_PAGE_ROUTES.center,
    pageKey: 'basketball-center',
    intentKinds: ['task', 'search'],
    keywords: ['今日比赛', '今天比赛', '今日赛程', '今天赛程', '实时比分', '看比赛', 'nba 今天', 'nba赛程'],
    riskLevel: 'low',
    summaryTargetKey: 'today-matches',
    summaryText: '读取今日比赛摘要'
  },
  {
    key: 'shot-chart',
    moduleKey: 'basketball-data',
    title: '投篮热区',
    description: '查看投篮热区和出手分布。',
    route: BASKETBALL_PAGE_ROUTES.shotChart,
    intentKinds: ['task', 'search'],
    keywords: ['投篮热区', '热区图', 'shot chart', '出手分布'],
    riskLevel: 'low'
  },
  {
    key: 'player-detail',
    moduleKey: 'basketball-data',
    title: '球员查询入口',
    description: '进入篮球首页，由用户选择具体球员后再查看详情。',
    route: BASKETBALL_PAGE_ROUTES.center,
    pageKey: 'basketball-center',
    intentKinds: ['task', 'search'],
    keywords: ['球员详情', '球员资料', '看球员', '找球员', '搜索球员', '查询球员'],
    riskLevel: 'low'
  },
  {
    key: 'team-detail',
    moduleKey: 'basketball-data',
    title: '球队查询入口',
    description: '进入篮球首页，由用户选择具体球队后再查看详情。',
    route: BASKETBALL_PAGE_ROUTES.center,
    pageKey: 'basketball-center',
    intentKinds: ['task', 'search'],
    keywords: ['球队详情', '球队资料', '队详情', '队资料', '看球队', '搜索球队', '查询球队'],
    riskLevel: 'low'
  },
  {
    key: 'match-detail',
    moduleKey: 'basketball-data',
    title: '比赛查询入口',
    description: '进入篮球首页，由用户选择具体比赛后再查看详情。',
    route: BASKETBALL_PAGE_ROUTES.center,
    pageKey: 'basketball-center',
    intentKinds: ['task', 'search'],
    keywords: ['比赛详情', '比赛资料', '看比赛', '搜索比赛', '查询比赛'],
    riskLevel: 'low'
  },
  {
    key: 'community-center',
    moduleKey: 'community',
    title: '社区首页',
    description: '查看社区讨论和最新帖子。',
    route: COMMUNITY_PAGE_ROUTES.center,
    intentKinds: ['task', 'search'],
    keywords: ['社区', '帖子', '讨论区', '球鞋讨论'],
    riskLevel: 'low'
  },
  {
    key: 'community-create',
    moduleKey: 'community',
    title: '社区发帖',
    description: '进入发帖准备页。',
    route: COMMUNITY_PAGE_ROUTES.create,
    intentKinds: ['create'],
    keywords: ['发帖', '发布帖子', '发动态', '写帖子', '投稿'],
    riskLevel: 'medium'
  },
  {
    key: 'market-center',
    moduleKey: 'market',
    title: '球鞋市集',
    description: '进入球鞋市集浏览在售球鞋、趋势和鉴定担保。购买、下单和支付必须由用户手动确认。',
    route: MARKET_PAGE_ROUTES.center,
    pageKey: 'market-center',
    intentKinds: ['task', 'search'],
    keywords: ['球鞋市集', '买球鞋', '购买球鞋', '球鞋交易', '装备交易', '在售球鞋', '看球鞋'],
    riskLevel: 'low',
    summaryTargetKey: 'on-sale-shoes',
    summaryText: '读取球鞋市集摘要'
  },
  {
    key: 'market-verify',
    moduleKey: 'market',
    title: '球鞋鉴定',
    description: '进入球鞋鉴定页，由用户手动上传鞋标、鞋垫、鞋面等样本。',
    route: MARKET_PAGE_ROUTES.verify,
    pageKey: 'market-verify',
    intentKinds: ['task', 'search'],
    keywords: ['球鞋鉴定', '鉴定球鞋', '真假鉴定', '鞋标鉴定', '鉴定真假', '上传球鞋图片鉴定'],
    riskLevel: 'low'
  },
  {
    key: 'market-publish',
    moduleKey: 'market',
    title: '发布球鞋',
    description: '进入球鞋发布页。填写、上传和最终发布需要用户确认。',
    route: MARKET_PAGE_ROUTES.publish,
    pageKey: 'market-publish',
    intentKinds: ['create'],
    keywords: ['发布球鞋', '卖球鞋', '出售球鞋', '上架球鞋', '发布商品'],
    riskLevel: 'medium'
  }
]
