import type {
  PoseTrainingDifficulty,
  PoseTrainingModeKey
} from '../workspace/types.js'

export interface TrainingPlanSummaryCard {
  key: string
  label: string
  value: string
  hint: string
}

export interface TrainingPlanStageCard {
  key: string
  eyebrow: string
  title: string
  durationText: string
  detail: string
  tips: string[]
}

export interface TrainingPlanTrackItem {
  key: string
  label: string
  completed: boolean
  active: boolean
}

export interface TrainingPlanAction {
  label: string
  route: string
}

export interface PoseTrainingPlanView {
  heroTitle: string
  heroDescription: string
  heroFootnote: string
  planTitle: string
  planDescription: string
  summaryCards: TrainingPlanSummaryCard[]
  stageCards: TrainingPlanStageCard[]
  insightTitle: string
  insightDetail: string
  weeklyTrack: TrainingPlanTrackItem[]
  primaryAction: TrainingPlanAction
  secondaryAction: TrainingPlanAction
}

interface TrainingPlanModeMeta {
  label: string
  description: string
  targetActionLabel: string
  prepChecklist: string[]
  focusPoints: string[]
  durationMinutes: Record<PoseTrainingDifficulty, number>
}

const TRAINING_START_ROUTE = '/pages/ai/pose/training/index'
const TRAINING_RECORDS_ROUTE = '/pages/ai/pose/training/records/index'
const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

const MODE_META: Record<PoseTrainingModeKey, TrainingPlanModeMeta> = {
  shooting_form: {
    label: '投篮训练',
    description: '针对跳投和上篮动作，优先校准出手节奏、发力链路与落地稳定性。',
    targetActionLabel: '跳投 / 上篮',
    prepChecklist: ['确认拍摄角度能覆盖全身', '先做 3 组热身投篮', '保持连续 2 次相同出手动作'],
    focusPoints: ['抬肘和出手点保持稳定', '起跳和落地都要有缓冲', '优先修正分差最大的阶段'],
    durationMinutes: { 1: 8, 2: 12, 3: 18 }
  },
  dribble_touch: {
    label: '运球触点',
    description: '聚焦运球节奏、重心控制和触球点一致性，适合做基础控球练习。',
    targetActionLabel: '运球 / 传球',
    prepChecklist: ['腾出横向移动空间', '确认地面防滑', '练习前先做 1 分钟低重心运球'],
    focusPoints: ['保持重心下沉', '手腕发力不要外翻', '先保证节奏稳定再提速'],
    durationMinutes: { 1: 6, 2: 10, 3: 15 }
  },
  defense_slide: {
    label: '防守脚步',
    description: '用于校验防守横移姿态，重点看重心高度、步幅控制和肩髋协同。',
    targetActionLabel: '防守',
    prepChecklist: ['预留左右滑步空间', '练习前活动膝踝关节', '确保镜头能拍到脚步移动'],
    focusPoints: ['先把重心放低', '保持肩髋同步移动', '避免跨步过大影响回位'],
    durationMinutes: { 1: 7, 2: 11, 3: 16 }
  },
  free_practice: {
    label: '自由练习',
    description: '不强制限定动作类型，用于快速查看当前动作评分和薄弱阶段。',
    targetActionLabel: '不限动作',
    prepChecklist: ['选择一个最想修正的动作', '确保拍摄环境光线稳定', '连续完成 2 到 3 次同类动作'],
    focusPoints: ['先找出分差最大的阶段', '优先处理高风险关节提醒', '记录每轮最佳分数做对比'],
    durationMinutes: { 1: 6, 2: 9, 3: 12 }
  }
}

const DIFFICULTY_META: Record<PoseTrainingDifficulty, { label: string; passScore: number }> = {
  1: { label: '入门强度', passScore: 60 },
  2: { label: '中等强度', passScore: 75 },
  3: { label: '进阶强度', passScore: 85 }
}

const TRAINING_STAGE_META = [
  { key: 'warmup', eyebrow: '热身', title: '热身准备', durationRatio: 0.2 },
  { key: 'core', eyebrow: '重点', title: '核心训练', durationRatio: 0.5 },
  { key: 'solidify', eyebrow: '巩固', title: '巩固练习', durationRatio: 0.3 }
] as const

const toDurationText = (minutes: number) => `${Math.max(1, Math.round(minutes))} 分钟`

const resolveInsightDetail = (mode: PoseTrainingModeKey, bestScore: number, completedCount: number) => {
  const modeMeta = MODE_META[mode]

  if (completedCount > 0) {
    return `你今天在${modeMeta.label}已经完成 ${completedCount} 次达标，建议把最好的一轮动作节奏再稳定复现一次。`
  }

  if (bestScore > 0) {
    return `你今天在${modeMeta.label}的最佳分是 ${Math.round(bestScore)} 分，优先修正分差最大的阶段，再去冲击通过线。`
  }

  return `先用一轮${modeMeta.label}建立基线，重点关注${modeMeta.focusPoints[0] || '动作节奏'}。`
}

export const resolveTrainingPlanModeTarget = (mode: PoseTrainingModeKey) => MODE_META[mode].targetActionLabel

export const buildWeeklyPlanTrack = (completedDays: number): TrainingPlanTrackItem[] => {
  const safeCompletedDays = Math.max(0, Math.min(completedDays, 7))
  const activeIndex = safeCompletedDays > 0 ? Math.min(safeCompletedDays - 1, 6) : 0

  return WEEKDAY_LABELS.map((label, index) => ({
    key: `weekday-${index}`,
    label,
    completed: index < activeIndex,
    active: index === activeIndex
  }))
}

export const buildPoseTrainingPlanView = (payload: {
  mode: PoseTrainingModeKey
  difficulty: PoseTrainingDifficulty
  streakDays: number
  attemptCount: number
  bestScore: number
  completedCount: number
}): PoseTrainingPlanView => {
  const modeMeta = MODE_META[payload.mode]
  const difficultyMeta = DIFFICULTY_META[payload.difficulty]
  const durationMinutes = modeMeta.durationMinutes[payload.difficulty]
  const passScore = difficultyMeta.passScore
  const planTitle = `${modeMeta.label} · ${difficultyMeta.label}`
  const planDescription = `${modeMeta.description} 建议本轮训练 ${durationMinutes} 分钟。`
  const weeklyTrack = buildWeeklyPlanTrack(payload.streakDays)

  const stageCards = TRAINING_STAGE_META.map((item, index) => {
    const stageDuration = Math.max(2, Math.round(durationMinutes * item.durationRatio))
    const sourceTips =
      item.key === 'warmup'
        ? modeMeta.prepChecklist
        : item.key === 'core'
          ? modeMeta.focusPoints
          : [
              '完成主训练后立刻复现一次动作',
              '把今天最好的一轮动作节奏记录下来',
              '结束前再确认一次通过线差距'
            ]
    const detail =
      index === 0
        ? '先确认机位、热身节奏和目标动作，再进入正式训练。'
        : index === 1
          ? `围绕 ${modeMeta.targetActionLabel} 完成主训练，优先冲过 ${passScore} 分通过线。`
          : '完成主训练后再做一轮低强度复现，把动作稳定下来。'

    return {
      key: item.key,
      eyebrow: item.eyebrow,
      title: item.title,
      durationText: toDurationText(stageDuration),
      detail,
      tips: sourceTips.slice(0, 3)
    }
  })

  return {
    heroTitle: '今日训练计划',
    heroDescription: `${modeMeta.label} 已为你拆成可直接开始的训练节奏，先明确目标，再进入实时训练或训练校验。`,
    heroFootnote: `当前采用${difficultyMeta.label}，建议总时长 ${durationMinutes} 分钟。`,
    planTitle,
    planDescription,
    summaryCards: [
      {
        key: 'streak',
        label: '连续训练',
        value: `${Math.max(payload.streakDays, 0)} 天`,
        hint: '按当前节奏继续保持训练连续性'
      },
      {
        key: 'target',
        label: '目标动作',
        value: modeMeta.targetActionLabel,
        hint: '本轮先对齐动作类型再冲分'
      },
      {
        key: 'pass',
        label: '通过线',
        value: `${passScore} 分`,
        hint: '达到或超过即可算达标'
      }
    ],
    stageCards,
    insightTitle: 'AI 推荐理由',
    insightDetail: resolveInsightDetail(payload.mode, payload.bestScore, payload.completedCount),
    weeklyTrack,
    primaryAction: {
      label: '开始当前训练',
      route: TRAINING_START_ROUTE
    },
    secondaryAction: {
      label: '查看训练记录',
      route: TRAINING_RECORDS_ROUTE
    }
  }
}
