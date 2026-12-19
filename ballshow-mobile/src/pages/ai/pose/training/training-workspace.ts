import type {
  BuildPoseTrainingWorkspaceOptions,
  PoseTrainingAnalysisPayload,
  PoseTrainingDiagnosis,
  PoseTrainingDifficulty,
  PoseTrainingEvaluation,
  PoseTrainingModeKey,
  PoseTrainingModeMeta,
  PoseTrainingStageAnalysis,
  PoseTrainingStageRow,
  PoseTrainingWorkspace
} from './workspace/types.js'
import {
  POSE_SAFE_ADVICE_FALLBACK,
  sanitizePoseAdviceList,
  sanitizePoseAdviceText,
  sanitizePoseDisplayText
} from '../../../../utils/ai/pose-advice-safety.js'

export type {
  BuildPoseTrainingWorkspaceOptions,
  PoseTrainingAnalysisPayload,
  PoseTrainingDiagnosis,
  PoseTrainingDifficulty,
  PoseTrainingEvaluation,
  PoseTrainingModeKey,
  PoseTrainingModeMeta,
  PoseTrainingNextAction,
  PoseTrainingStageAnalysis,
  PoseTrainingStageRow,
  PoseTrainingSummaryCard,
  PoseTrainingWorkspace
} from './workspace/types.js'

const MODE_META_LIST: PoseTrainingModeMeta[] = [
  {
    key: 'shooting_form',
    label: '投篮训练',
    description: '针对跳投和上篮动作，优先校准出手节奏、发力链路与落地稳定性。',
    targetActionTypes: ['jump_shot', 'layup'],
    targetActionLabel: '跳投 / 上篮',
    prepChecklist: ['确认拍摄角度能覆盖全身', '先做 3 组热身投篮', '保持连续 2 次相同出手动作'],
    focusPoints: ['抬肘和出手点保持稳定', '起跳和落地都要有缓冲', '优先修正分差最大的阶段'],
    durationMinutes: { 1: 8, 2: 12, 3: 18 }
  },
  {
    key: 'dribble_touch',
    label: '运球触点',
    description: '聚焦运球节奏、重心控制和触球点一致性，适合做基础控球练习。',
    targetActionTypes: ['dribble', 'pass'],
    targetActionLabel: '运球 / 传球',
    prepChecklist: ['腾出横向移动空间', '确认地面防滑', '练习前先做 1 分钟低重心运球'],
    focusPoints: ['保持重心下沉', '手腕发力不要外翻', '先保证节奏稳定再提速'],
    durationMinutes: { 1: 6, 2: 10, 3: 15 }
  },
  {
    key: 'defense_slide',
    label: '防守脚步',
    description: '用于校验防守横移姿态，重点看重心高度、步幅控制和肩髋协同。',
    targetActionTypes: ['defense'],
    targetActionLabel: '防守',
    prepChecklist: ['预留左右滑步空间', '练习前活动膝踝关节', '确保镜头能拍到脚步移动'],
    focusPoints: ['先把重心放低', '保持肩髋同步移动', '避免跨步过大影响回位'],
    durationMinutes: { 1: 7, 2: 11, 3: 16 }
  },
  {
    key: 'free_practice',
    label: '自由练习',
    description: '不强制限定动作类型，用于快速查看当前动作评分和薄弱阶段。',
    targetActionTypes: [],
    targetActionLabel: '不限动作',
    prepChecklist: ['选择一个最想修正的动作', '确保拍摄环境光线稳定', '连续完成 2 到 3 次同类动作'],
    focusPoints: ['先找出分差最大的阶段', '优先处理高风险关节提醒', '记录每轮最佳分数做对比'],
    durationMinutes: { 1: 6, 2: 9, 3: 12 }
  }
]

const DIFFICULTY_META: Record<PoseTrainingDifficulty, { label: string; passScore: number }> = {
  1: { label: '入门强度', passScore: 60 },
  2: { label: '中等强度', passScore: 75 },
  3: { label: '进阶强度', passScore: 85 }
}

export const POSE_TRAINING_MODE_KEYS: PoseTrainingModeKey[] = MODE_META_LIST.map((item) => item.key)
export const POSE_TRAINING_DIFFICULTIES: PoseTrainingDifficulty[] = [1, 2, 3]

const ACTION_LABEL_MAP: Record<string, string> = {
  jump_shot: '跳投',
  layup: '上篮',
  dribble: '运球',
  pass: '传球',
  defense: '防守'
}

const ACTION_TO_MODE_MAP: Partial<Record<string, PoseTrainingModeKey>> = {
  jump_shot: 'shooting_form',
  layup: 'shooting_form',
  dribble: 'dribble_touch',
  pass: 'dribble_touch',
  defense: 'defense_slide'
}

export const resolvePoseTrainingModeByActionType = (actionType?: string): PoseTrainingModeKey =>
  ACTION_TO_MODE_MAP[actionType || ''] || 'free_practice'


const toNumber = (value: unknown) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : 0
}

const toScoreText = (value: number) => String(Math.round(value))

const toGapText = (userScore: number, standardScore: number) => {
  const gapValue = Math.round((userScore - standardScore) * 10) / 10
  if (Math.abs(gapValue - Math.round(gapValue)) < 0.001) {
    return String(Math.round(gapValue))
  }

  return gapValue.toFixed(1)
}

const toActionLabel = (actionType?: string, actionLabel?: string) =>
  actionLabel || ACTION_LABEL_MAP[actionType || ''] || '未知动作'

const createCoachTips = (
  llmAdvice: string | undefined,
  modeMeta: PoseTrainingModeMeta,
  stageRows: PoseTrainingStageRow[]
) => {
  return sanitizePoseAdviceList(
    [llmAdvice || '', ...stageRows.map((item) => item.suggestion), ...modeMeta.focusPoints],
    POSE_SAFE_ADVICE_FALLBACK
  )
}

const createDiagnosisNotes = (diagnoses: PoseTrainingDiagnosis[] = []) =>
  diagnoses.map((item) => {
    const jointName = sanitizePoseDisplayText(item.jointName, '关节')
    const suggestion = sanitizePoseAdviceText(item.suggestion, '注意动作稳定性')
    return `${jointName}：${suggestion}`
  })

const createStageRows = (stageAnalyses: PoseTrainingStageAnalysis[] = []) =>
  stageAnalyses.map((item, index) => {
    const userScore = toNumber(item.userScore)
    const standardScore = toNumber(item.standardScore)
    const title = sanitizePoseDisplayText(item.stageName, `阶段 ${index + 1}`)

    return {
      key: `${title}-${item.stageIndex ?? index}`,
      title,
      userScoreText: toScoreText(userScore),
      standardScoreText: toScoreText(standardScore),
      gapText: toGapText(userScore, standardScore),
      suggestion: sanitizePoseAdviceText(item.suggestion || item.deviation, '继续保持当前动作节奏')
    } satisfies PoseTrainingStageRow
  })

const buildEvaluation = (
  modeMeta: PoseTrainingModeMeta,
  difficulty: PoseTrainingDifficulty,
  analysis?: PoseTrainingAnalysisPayload | null
): PoseTrainingEvaluation => {
  if (!analysis) {
    return {
      badge: '待校验',
      tone: 'neutral',
      detail: '上传训练截图后即可获得当前动作反馈。',
      passed: false,
      scoreText: '--',
      matchedAction: false
    }
  }

  const actionType = analysis.actionType || ''
  const actionLabel = toActionLabel(actionType, analysis.actionLabel)
  const passScore = DIFFICULTY_META[difficulty].passScore
  const finalScore = toNumber(analysis.finalScore)
  const matchedAction =
    modeMeta.targetActionTypes.length === 0 || modeMeta.targetActionTypes.includes(actionType)

  if (!matchedAction) {
    const suggestedMode = getPoseTrainingModeMeta(resolvePoseTrainingModeByActionType(actionType))
    return {
      badge: '动作不匹配',
      tone: 'warning',
      detail: `当前识别为${actionLabel}，建议切换到${suggestedMode.label}或重新完成目标动作。`,
      passed: false,
      scoreText: toScoreText(finalScore),
      matchedAction: false
    }
  }

  if (finalScore >= passScore) {
    return {
      badge: '已达标',
      tone: 'success',
      detail: `目标动作匹配：${actionLabel}，本轮达到通过线。`,
      passed: true,
      scoreText: toScoreText(finalScore),
      matchedAction: true
    }
  }

  return {
    badge: '继续练习',
    tone: 'warning',
    detail: `目标动作匹配：${actionLabel}，距离通过线还差 ${toScoreText(passScore - finalScore)} 分。`,
    passed: false,
    scoreText: toScoreText(finalScore),
    matchedAction: true
  }
}

export const getPoseTrainingModeMeta = (mode: PoseTrainingModeKey) =>
  MODE_META_LIST.find((item) => item.key === mode) || MODE_META_LIST[0]

export const getPoseTrainingDifficultyMeta = (difficulty: PoseTrainingDifficulty) =>
  DIFFICULTY_META[difficulty] || DIFFICULTY_META[2]

export const buildPoseTrainingWorkspace = ({
  mode,
  difficulty,
  attemptCount,
  bestScore,
  completedCount,
  analysis
}: BuildPoseTrainingWorkspaceOptions): PoseTrainingWorkspace => {
  const modeMeta = getPoseTrainingModeMeta(mode)
  const difficultyMeta = getPoseTrainingDifficultyMeta(difficulty)
  const stageRows = createStageRows(analysis?.stageAnalyses)
  const evaluation = buildEvaluation(modeMeta, difficulty, analysis)

  return {
    planTitle: `${modeMeta.label} · ${difficultyMeta.label}`,
    planDescription: `${modeMeta.description} 建议本轮训练 ${modeMeta.durationMinutes[difficulty]} 分钟。`,
    modeLabel: modeMeta.label,
    difficultyLabel: difficultyMeta.label,
    targetActionLabel: modeMeta.targetActionLabel,
    durationMinutes: modeMeta.durationMinutes[difficulty],
    passScore: difficultyMeta.passScore,
    summaryCards: [
      { key: 'attempts', label: '今日尝试', value: String(attemptCount), detail: `已达标 ${completedCount} 次` },
      { key: 'best', label: '最佳分数', value: String(Math.round(bestScore)), detail: '记录当前模式今日最佳表现' },
      { key: 'pass', label: '通过线', value: String(difficultyMeta.passScore), detail: '达到或超过即可算作单轮达标' }
    ],
    prepChecklist: modeMeta.prepChecklist,
    focusPoints: modeMeta.focusPoints,
    actionSteps: Array.isArray(analysis?.actionSteps) ? analysis!.actionSteps.filter(Boolean) : [],
    evaluation,
    stageRows,
    diagnosisNotes: createDiagnosisNotes(analysis?.safetyDiagnoses),
    coachTips: createCoachTips(analysis?.llmAdvice, modeMeta, stageRows),
    nextAction:
      evaluation.badge === '动作不匹配'
        ? {
            label: '切换训练模式',
            detail: '先对齐目标动作，再继续做下一轮训练校验。'
          }
        : evaluation.passed
          ? {
              label: '继续下一轮',
              detail: '保持当前节奏，再做一轮动作校验巩固稳定性。'
            }
          : {
              label: '针对薄弱阶段重练',
              detail: stageRows[0]?.suggestion || '根据本轮反馈微调动作后重新上传。'
            }
  }
}
