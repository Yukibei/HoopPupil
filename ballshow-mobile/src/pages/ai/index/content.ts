import {
  AI_PAGE_ROUTES,
  resolvePoseTrainingEntry,
  resolvePoseTrainingRoute
} from '../../../utils/pageRoutes'
import {
  aiAvatarLocalImage,
  aiCenterHeroLocalImage,
  reidPreviewLocalImage
} from '../../../utils/media/localGallery'

const poseTrainingEntry = resolvePoseTrainingEntry()
const poseTrainingRoute = resolvePoseTrainingRoute()

const trainingHeroImage = aiCenterHeroLocalImage
const avatarFeatureImage = aiAvatarLocalImage
const reidItemImage = reidPreviewLocalImage
const scoutItemImage = 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/ai/center/scout-shooting-analysis-hero.jpg'

export interface AiCenterHeroStat {
  key: string
  label: string
  value: string
}

export interface AiCenterHero {
  badge: string
  title: string
  titleAccent: string
  description: string
  ctaLabel: string
  ctaPath: string
  imageUrl: string
  stats: AiCenterHeroStat[]
}

export const aiCenterHero: AiCenterHero = {
  badge: '训练中枢',
  title: '把训练',
  titleAccent: '带到场边',
  description: '实时互动训练、姿态分析、球员识别和训练管家，在一屏里完成切换。',
  ctaLabel: `进入${poseTrainingEntry.title}`,
  ctaPath: poseTrainingRoute,
  imageUrl: trainingHeroImage,
  stats: [
    { key: 'plan', label: '今日任务', value: '3 组' },
    { key: 'coach', label: '训练建议', value: '已同步' },
    { key: 'tools', label: '识别入口', value: '2 项' }
  ]
}

export interface AiCenterMode {
  key: string
  label: string
  path: string
  active?: boolean
}

export const aiCenterModes: AiCenterMode[] = [
  {
    key: 'training',
    label: poseTrainingEntry.title,
    path: poseTrainingRoute,
    active: true
  },
  {
    key: 'pose',
    label: '姿态分析',
    path: AI_PAGE_ROUTES.pose
  },
  {
    key: 'reid',
    label: '球员识别',
    path: AI_PAGE_ROUTES.reid
  }
]

type AiTaskIcon = 'train' | 'pose' | 'report'

export interface AiCenterTask {
  key: string
  eyebrow: string
  title: string
  description: string
  meta: string
  path: string
  icon: AiTaskIcon
  imageUrl?: string
  imagePosition?: string
  tone: 'primary' | 'surface' | 'mint'
}

export const aiCenterTasks: AiCenterTask[] = [
  {
    key: 'live-training',
    eyebrow: '实时反馈',
    title: poseTrainingEntry.title,
    description: poseTrainingEntry.description,
    meta: poseTrainingEntry.meta,
    path: poseTrainingRoute,
    icon: 'train',
    tone: 'primary'
  },
  {
    key: 'rhythm-fix',
    eyebrow: '今日重点',
    title: '投篮节奏纠偏',
    description: '针对昨天弧度偏低的问题，继续做 2 组出手节奏训练。',
    meta: '建议来自 AI 管家',
    path: AI_PAGE_ROUTES.poseReport,
    icon: 'pose',
    tone: 'surface'
  },
  {
    key: 'review',
    eyebrow: '复盘',
    title: '训练回顾',
    description: '回看最近一次动作拆解，把纠偏点落到今天的训练里。',
    meta: '报告 + 历史记录',
    path: AI_PAGE_ROUTES.poseTrainingRecords,
    icon: 'report',
    tone: 'mint'
  }
]

export interface AiCenterFeaturedTool {
  eyebrow: string
  title: string
  description: string
  actionLabel: string
  path: string
  imageUrl: string
  chips: string[]
  previewLabel: string
  jerseyNumber: string
}

export const aiCenterFeaturedTool: AiCenterFeaturedTool = {
  eyebrow: '头像实验室',
  title: 'AI 球衣头像',
  description: '把自拍或球场照做成头像，再继续带入球衣换装。',
  actionLabel: '立即尝试',
  path: AI_PAGE_ROUTES.avatar,
  imageUrl: avatarFeatureImage,
  chips: ['夜场海报', '球衣换装'],
  previewLabel: '实验预览',
  jerseyNumber: '23'
}

type AiToolIcon = 'reid' | 'scout'

export interface AiCenterToolItem {
  key: string
  title: string
  description: string
  meta: string
  path: string
  imageUrl: string
  mediaBadge: string
  tags: string[]
  icon: AiToolIcon
}

export const aiCenterToolItems: AiCenterToolItem[] = [
  {
    key: 'reid',
    title: '以图搜人',
    description: '上传一张球场照，快速锁定目标球员和历史片段。',
    meta: '身份回查 · 人工纠偏',
    path: AI_PAGE_ROUTES.reid,
    imageUrl: reidItemImage,
    mediaBadge: '样本识别',
    tags: ['图片检索', '候选回看'],
    icon: 'reid'
  },
  {
    key: 'scout',
    title: '球探对标',
    description: '把你的动作、节奏和习惯对到更像的球星模板。',
    meta: '原型匹配 · 报告输出',
    path: AI_PAGE_ROUTES.scout,
    imageUrl: scoutItemImage,
    mediaBadge: '模板比对',
    tags: ['风格报告', '模板球星'],
    icon: 'scout'
  }
]

export interface AiCenterCopilotEntry {
  eyebrow: string
  title: string
  description: string
  actionLabel: string
  path: string
  tags: string[]
}

export const aiCenterCopilotEntry: AiCenterCopilotEntry = {
  eyebrow: '训练管家',
  title: '打开训练管家',
  description: '直接进入 AI 管家对话页，继续问训练建议、姿态纠偏和入口推荐。',
  actionLabel: '打开管家',
  path: AI_PAGE_ROUTES.assistant,
  tags: ['训练建议', '姿态纠偏', '入口推荐']
}
