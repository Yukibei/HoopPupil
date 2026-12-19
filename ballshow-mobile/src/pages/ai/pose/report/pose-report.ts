import type { EnhancedPoseAnalysis, PoseMatchResult, PoseVideoAnalysis } from '../../../../api/ai/pose.js'
import { buildPageUrl } from '../../../../utils/auth.js'
import { AI_PAGE_ROUTES } from '../../../../utils/pageRoutes.js'
import {
  normalizeEnhancedPoseAnalysis,
  normalizePoseMatchResult,
  type NormalizedPoseDiagnosis,
  type NormalizedPoseStage
} from '../../../../utils/ai/pose.js'
import {
  buildPoseMatchPageModel,
  type PoseMatchCandidateCard
} from '../match/pose-match-directory.js'
import {
  getPoseTrainingModeMeta,
  resolvePoseTrainingModeByActionType
} from '../training/training-workspace.js'

interface ReportMetricItem {
  label: string
  value: string
  hint?: string
}

interface PoseStageRow {
  key: string
  title: string
  scoreText: string
  gapText: string
  deviation: string
  suggestion: string
}

interface PoseReportSection {
  key: string
  title: string
  summary: string
  detail: string
  tone?: 'primary' | 'neutral' | 'warning'
}

interface PoseReportNextAction {
  label: string
  detail: string
}

export interface PoseReportModel {
  mode: 'full' | 'match-only'
  mediaType: 'image' | 'video'
  previewType: 'image' | 'video'
  previewUrl: string
  posterUrl: string
  supportsOverlay: boolean
  supportsPlayback: boolean
  videoSummaryLine: string
  heroTitle: string
  heroDescription: string
  actionLabel: string
  finalScore: string
  taskLine: string
  shareLine: string
  analysisCostText: string
  matchCostText: string
  heroMetrics: ReportMetricItem[]
  scoreCards: ReportMetricItem[]
  actionSteps: string[]
  stageRows: PoseStageRow[]
  diagnosisNotes: string[]
  coachTips: string[]
  topMatches: PoseMatchCandidateCard[]
  matchSummaryCards: ReportMetricItem[]
  matchHighlightTitle: string
  matchHighlightDetail: string
  matchCandidateCards: PoseMatchCandidateCard[]
  matchWorkflowSteps: string[]
  profileLine: string
  reportSummaryCards: ReportMetricItem[]
  reportSections: PoseReportSection[]
  reportLongSummary: string
  nextAction: PoseReportNextAction
}

interface BuildPoseReportOptions {
  mediaType?: 'image' | 'video' | ''
  previewUrl?: string
  posterUrl?: string
  videoDuration?: number
  analysisTaskId?: number | string
  videoTaskId?: number | string
  matchTaskId?: number | string
  analysis?: EnhancedPoseAnalysis
  videoAnalysis?: PoseVideoAnalysis
  match?: PoseMatchResult
}

const toText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

const createTaskLine = (
  analysisTaskId?: number | string,
  videoTaskId?: number | string,
  matchTaskId?: number | string
) => {
  const parts = [
    analysisTaskId ? `图片分析 #${analysisTaskId}` : '',
    videoTaskId ? `视频分析 #${videoTaskId}` : '',
    matchTaskId ? `匹配任务 #${matchTaskId}` : ''
  ].filter(Boolean)

  return parts.join(' / ') || '当前报告来自最近一次本地分析缓存'
}

const createStageRows = (stages: NormalizedPoseStage[] = []): PoseStageRow[] =>
  stages.map((item) => ({
    key: item.key,
    title: item.title,
    scoreText: item.scoreText,
    gapText: item.gapText,
    deviation: item.deviation,
    suggestion: item.suggestion
  }))

const createDiagnosisNotes = (diagnoses: NormalizedPoseDiagnosis[] = []): string[] =>
  diagnoses.map((item) => `${item.title}（${item.riskLabel}）：${item.suggestion}`)

const createCoachTips = (coachTips: string[] = []): string[] => coachTips

const createEmptyMatchModel = () => buildPoseMatchPageModel(normalizePoseMatchResult())

const ACTION_LABEL_TO_TYPE: Record<string, string> = {
  跳投: 'jump_shot',
  投篮: 'jump_shot',
  上篮: 'layup',
  运球: 'dribble',
  传球: 'pass',
  防守: 'defense'
}

const resolveModeMetaByAction = (actionType?: string, actionLabel?: string) =>
  getPoseTrainingModeMeta(resolvePoseTrainingModeByActionType(actionType || ACTION_LABEL_TO_TYPE[actionLabel || ''] || ''))

const createReportSummaryCards = (
  actionLabel: string,
  candidateCount: number,
  matchCostText: string,
  finalScore = '--'
): ReportMetricItem[] => [
  { label: '动作识别', value: actionLabel || '未识别动作', hint: '本轮报告的动作类型判断' },
  { label: '候选模板', value: String(candidateCount), hint: '已返回的球星参考数量' },
  { label: '匹配耗时', value: matchCostText, hint: '本轮模板匹配耗时' },
  { label: '综合评分', value: finalScore, hint: finalScore === '--' ? '当前仅有匹配结果，未生成完整评分' : '来自增强分析结果' }
]

const createMatchOnlySections = (
  actionType: string,
  actionLabel: string,
  topCandidate: PoseMatchCandidateCard | undefined,
  matchCostText: string
): { profileLine: string; sections: PoseReportSection[]; longSummary: string; nextAction: PoseReportNextAction } => {
  const modeMeta = resolveModeMetaByAction(actionType, actionLabel)
  const topName = topCandidate?.starName || '当前主候选球星'
  const similarityText = topCandidate?.similarityText || '--'
  const focusPoints = modeMeta.focusPoints
  const prepChecklist = modeMeta.prepChecklist

  return {
    profileLine: topCandidate
      ? `本轮动作更适合优先朝 ${topName} 的 ${actionLabel} 模板发展，当前相似度为 ${similarityText}。`
      : `当前已识别为 ${actionLabel}，建议先完成一次更清晰的模板匹配后再确定主发展方向。`,
    sections: [
      {
        key: 'development',
        title: '主发展模板',
        summary: topCandidate
          ? `${topName} 是当前最值得优先对照的主模板。`
          : '当前还没有稳定的主模板候选。',
        detail: topCandidate
          ? `当前候选结果显示，你的 ${actionLabel} 更接近 ${topName} 的动作轮廓与节奏组织。建议先围绕 Top1 模板做主线修正，再把 Top2/Top3 作为补充参考。`
          : '建议重新上传主体更完整、动作更清晰的截图，以获得更稳定的模板参考。',
        tone: 'primary'
      },
      {
        key: 'reason',
        title: '当前相似度偏低原因',
        summary: `当前相似度 ${similarityText}，通常意味着动作节奏、身体延展或发力结构还没有充分贴近主模板。`,
        detail: `基于当前匹配结果，这一轮更像是“模板方向已找到，但动作完成度还不够接近”。在只有匹配数据的情况下，最常见的差距来自节奏连贯性不足、起手到完成段的稳定性不够，以及关键动作阶段的重复一致性不强。`,
        tone: 'warning'
      },
      {
        key: 'adjust',
        title: '调整建议',
        summary: focusPoints[0] || '优先从最基础的动作稳定性开始修正。',
        detail: focusPoints.length
          ? `这一类动作建议优先从以下方向调整：${focusPoints.join('；')}。先把动作做稳定，再追求和模板更接近的速度或幅度。`
          : '建议先保证动作节奏稳定，再逐步向目标模板靠拢。',
        tone: 'primary'
      },
      {
        key: 'difference',
        title: '调整后的区别',
        summary: '调整后，你的动作会更连贯、重复性更高，也更容易与主模板对齐。',
        detail: '当起手、发力和完成段更加稳定之后，模板对照时会更容易体现出节奏一致、身体延展更自然、动作完成度更高的变化，这也是相似度继续抬升的基础。',
        tone: 'neutral'
      },
      {
        key: 'injury',
        title: '训练风险提醒',
        summary: '当前阶段建议以“动作稳定 + 安全发力”为第一优先，不要在动作还没稳定时盲目加大幅度。',
        detail: prepChecklist.length
          ? `训练时请先做好这些准备：${prepChecklist.join('；')}。对于 ${actionLabel} 这类动作，训练中要重点关注膝踝缓冲、肩肘顺畅发力以及落地/回位时的稳定性，避免因为强行模仿模板而产生代偿。`
          : '训练时优先关注动作稳定和关节缓冲，避免为了追模板相似度而出现明显代偿。',
        tone: 'warning'
      },
      {
        key: 'training',
        title: '训练方向',
        summary: `当前更适合进入“${modeMeta.label}”方向训练，先把基础动作做稳。`,
        detail: `建议训练重点：${focusPoints.join('；') || '先做基础动作稳定训练'}。本轮匹配耗时 ${matchCostText}，说明模板已找到，下一步更重要的是围绕主模板做重复练习并回测变化。`,
        tone: 'primary'
      }
    ],
    longSummary: topCandidate
      ? `从本轮匹配结果看，你的 ${actionLabel} 已经具备明确的模板发展方向，当前最适合优先向 ${topName} 的动作模板靠拢。现阶段相似度还不算高，并不意味着方向错误，更常见的情况是动作节奏、身体延展和发力组织还没有稳定贴近目标模板。建议先围绕 ${modeMeta.label} 方向做基础修正，优先把 ${focusPoints[0] || '动作稳定性'} 做扎实，再逐步加强动作连贯性和重复性。训练时要注意安全发力与关节缓冲，避免为了追求相似度而过度模仿大幅动作。`
      : '当前匹配结果还不足以支持稳定的主模板判断。建议先补充更清晰的动作截图，确认动作类型与主体姿态后，再基于稳定的 Top1 模板生成更完整的专业报告。',
    nextAction: {
      label: `优先进入${modeMeta.label}`,
      detail: focusPoints[0] || '先把动作稳定性练出来，再回到报告页复测。'
    }
  }
}

const createFullSections = (
  actionType: string,
  actionLabel: string,
  finalScore: string,
  topCandidate: PoseMatchCandidateCard | undefined,
  stages: NormalizedPoseStage[],
  diagnoses: NormalizedPoseDiagnosis[],
  coachTips: string[],
  llmAdvice: string,
  matchCostText: string,
  mediaType: 'image' | 'video'
): { profileLine: string; sections: PoseReportSection[]; longSummary: string; nextAction: PoseReportNextAction } => {
  const stageLead = stages[0]
  const diagnosisLead = diagnoses[0]
  const modeMeta = resolveModeMetaByAction(actionType, actionLabel)
  const topName = topCandidate?.starName || '当前主候选球星'
  const leadAdvice = coachTips[0] || llmAdvice || stageLead?.suggestion || '建议继续围绕当前最弱阶段做针对性修正。'

  return {
    profileLine: `${actionLabel} 当前综合评分 ${finalScore}，主参考模板为 ${topName}，建议先从${stageLead?.title || '关键动作阶段'}开始修正。`,
    sections: [
      {
        key: 'development',
        title: '主发展模板',
        summary: `${topName} 仍然是当前最适合优先对标的球星模板。`,
        detail: `结合本轮 ${mediaType === 'video' ? '视频分析' : '动作分析'} 与模板匹配结果，你当前的动作方向与 ${topName} 更接近，后续修正应围绕主模板持续收敛。`,
        tone: 'primary'
      },
      {
        key: 'reason',
        title: '当前相似度偏低原因',
        summary: stageLead
          ? `${stageLead.title} 是当前最主要的偏差来源，分差 ${stageLead.gapText}。`
          : '当前主要差距仍然来自动作稳定性与连贯性不足。',
        detail: stageLead
          ? `${stageLead.deviation}。这说明你与主模板之间的差距已经不只是整体轮廓问题，而是集中在 ${stageLead.title} 的动作完成度和节奏处理。`
          : '当前分析结果未返回足够的阶段拆解，因此先按整体动作稳定性不足来处理。',
        tone: 'warning'
      },
      {
        key: 'adjust',
        title: '调整建议',
        summary: leadAdvice,
        detail: `建议先执行这一轮最重要的修正：${leadAdvice} ${coachTips.length > 1 ? `其次可关注：${coachTips.slice(1, 3).join('；')}。` : ''}`,
        tone: 'primary'
      },
      {
        key: 'difference',
        title: '调整后的区别',
        summary: stageLead
          ? `优先修正 ${stageLead.title} 后，动作会先在该阶段表现出更稳定的完成度。`
          : '调整后，动作会先表现为节奏更稳定、重复性更高。',
        detail: stageLead
          ? `当 ${stageLead.title} 的分差被压缩后，整体动作会更连贯，模板对照时也会更容易体现出节奏一致、发力更顺和完成段更自然的变化。`
          : '随着关键阶段稳定性提升，动作表现会更容易接近主模板。',
        tone: 'neutral'
      },
      {
        key: 'injury',
        title: '训练风险提醒',
        summary: diagnosisLead
          ? `${diagnosisLead.title} 当前存在 ${diagnosisLead.riskLabel}，训练时需要重点保护。`
          : '当前未识别到明确高风险提示，但训练中仍要优先保证安全发力。',
        detail: diagnosisLead
          ? `${diagnosisLead.angleLine}。建议：${diagnosisLead.suggestion}`
          : `本轮未返回明确的高风险关节诊断，但在 ${actionLabel} 训练中仍需关注膝踝缓冲、肩肘顺畅发力与落地稳定性。`,
        tone: 'warning'
      },
      {
        key: 'training',
        title: '训练方向',
        summary: `建议继续进入“${modeMeta.label}”方向训练，并围绕当前最弱阶段做针对性重练。`,
        detail: `训练重点：${modeMeta.focusPoints.join('；')}。匹配耗时 ${matchCostText}，说明模板参考已足够清晰，下一步应以阶段修正和安全优化为主。`,
        tone: 'primary'
      }
    ],
    longSummary: `${actionLabel} 当前已具备明确的模板发展方向，主参考球星为 ${topName}。从本轮完整分析看，真正拉低动作表现的关键不在于“没有方向”，而在于 ${stageLead?.title || '关键动作阶段'} 的完成度还不够稳定。${stageLead ? stageLead.deviation : '当前动作稳定性仍需加强。'} 建议优先执行：${leadAdvice}。${diagnosisLead ? `同时，${diagnosisLead.title} 已出现 ${diagnosisLead.riskLabel} 提示，训练中必须兼顾动作优化和安全发力。` : '当前未出现明显高风险关节提示，但仍需避免在动作未稳定时盲目加大幅度。'} 后续训练应继续围绕 ${modeMeta.label} 展开，先把主问题阶段压缩，再回测整体评分与模板匹配变化。`,
    nextAction: {
      label: `先修正${stageLead?.title || '最弱阶段'}`,
      detail: stageLead?.suggestion || leadAdvice
    }
  }
}

export const buildPoseReportUrl = (
  analysisTaskId?: number | string,
  matchTaskId?: number | string,
  videoTaskId?: number | string
) =>
  buildPageUrl(AI_PAGE_ROUTES.poseReport, {
    analysisTaskId,
    matchTaskId,
    videoTaskId
  })

export const buildPoseReportModel = (options: BuildPoseReportOptions = {}): PoseReportModel => {
  const hasVideoAnalysis = Boolean(options.videoAnalysis)
  const hasImageAnalysis = Boolean(options.analysis)
  const hasMatchOnly = !hasVideoAnalysis && !hasImageAnalysis && Boolean(options.match)
  const analysisSource = options.mediaType === 'video'
    ? options.videoAnalysis
    : options.analysis
  const analysis = normalizeEnhancedPoseAnalysis(analysisSource)
  const match = normalizePoseMatchResult(options.match)
  const matchPageModel = hasMatchOnly ? buildPoseMatchPageModel(match) : createEmptyMatchModel()
  const mediaType = options.mediaType === 'video' || analysis.mediaType === 'video' ? 'video' : 'image'
  const previewUrl = toText(options.previewUrl)
  const posterUrl = toText(options.posterUrl)
  const previewType = mediaType
  const videoSummaryLine = analysis.videoSummary
    ? [analysis.videoSummary.durationText, analysis.videoSummary.totalFramesText, analysis.videoSummary.keyFrameCountText]
        .filter((item) => item && item !== '--')
        .join(' · ')
    : ''
  const fullScoreCards = [
    { label: '动作评分', value: analysis.actionScore },
    { label: '技术评分', value: analysis.techScore },
    { label: '安全评分', value: analysis.safetyScore },
    { label: '综合评分', value: analysis.finalScore },
    { label: '分析耗时', value: analysis.costText },
    { label: mediaType === 'video' ? '视频摘要' : '匹配耗时', value: mediaType === 'video' ? (videoSummaryLine || '--') : match.costText }
  ]

  if (hasMatchOnly) {
    const topCandidate = matchPageModel.candidateCards[0]
    const matchOnlyNarrative = createMatchOnlySections(match.actionType, match.actionLabel, topCandidate, match.costText)

    return {
      mode: 'match-only',
      mediaType,
      previewType,
      previewUrl,
      posterUrl,
      supportsOverlay: false,
      supportsPlayback: mediaType === 'video' && Boolean(previewUrl),
      videoSummaryLine,
      heroTitle: 'AI 姿态匹配简报',
      heroDescription: '当前页面基于姿态匹配结果生成，先给出发展方向，再展示匹配证据与训练建议。',
      actionLabel: match.actionLabel,
      finalScore: '--',
      taskLine: createTaskLine(options.analysisTaskId, options.videoTaskId, options.matchTaskId),
      shareLine: buildPoseReportUrl(options.analysisTaskId, options.matchTaskId, options.videoTaskId),
      analysisCostText: '--',
      matchCostText: match.costText,
      heroMetrics: matchPageModel.summaryCards,
      scoreCards: [],
      actionSteps: [],
      stageRows: [],
      diagnosisNotes: [],
      coachTips: [],
      topMatches: matchPageModel.candidateCards,
      matchSummaryCards: matchPageModel.summaryCards.filter((item) => item.label !== '最佳相似度'),
      matchHighlightTitle: matchPageModel.highlightTitle,
      matchHighlightDetail: matchPageModel.highlightDetail,
      matchCandidateCards: matchPageModel.candidateCards,
      matchWorkflowSteps: matchPageModel.workflowSteps,
      profileLine: matchOnlyNarrative.profileLine,
      reportSummaryCards: createReportSummaryCards(match.actionLabel, match.topMatches.length, match.costText),
      reportSections: matchOnlyNarrative.sections,
      reportLongSummary: matchOnlyNarrative.longSummary,
      nextAction: matchOnlyNarrative.nextAction
    }
  }

  const topCandidate = buildPoseMatchPageModel(match).candidateCards[0]
  const fullNarrative = createFullSections(
    analysis.actionType,
    analysis.actionLabel,
    analysis.finalScore,
    topCandidate,
    analysis.stages,
    analysis.diagnoses,
    analysis.coachTips,
    analysis.llmAdvice,
    match.costText,
    mediaType
  )

  return {
    mode: 'full',
    mediaType,
    previewType,
    previewUrl,
    posterUrl,
    supportsOverlay: mediaType === 'image' && analysis.keypoints.length > 0,
    supportsPlayback: mediaType === 'video' && Boolean(previewUrl),
    videoSummaryLine,
    heroTitle: mediaType === 'video' ? 'AI 视频姿态报告' : 'AI 姿态报告',
    heroDescription:
      mediaType === 'video'
        ? '把视频动作识别、阶段偏差、安全提醒和训练方向整理成一页可回看的移动端报告。'
        : '把动作拆解、阶段偏差、安全诊断和模板发展方向整理成一页更清晰的移动端报告。',
    actionLabel: analysis.actionLabel,
    finalScore: analysis.finalScore,
    taskLine: createTaskLine(options.analysisTaskId, options.videoTaskId, options.matchTaskId),
    shareLine: buildPoseReportUrl(options.analysisTaskId, options.matchTaskId, options.videoTaskId),
    analysisCostText: analysis.costText,
    matchCostText: match.costText,
    heroMetrics: [
      { label: '综合评分', value: analysis.finalScore, hint: '技术与安全综合结果' },
      { label: mediaType === 'video' ? '关键帧' : '动作拆解', value: mediaType === 'video' ? (analysis.videoSummary?.keyFrameCountText || '--') : String(analysis.actionSteps.length), hint: mediaType === 'video' ? '视频抽样结果' : '已识别关键步骤' },
      { label: '球星参考', value: String(match.topMatches.length), hint: '姿态相似度候选' }
    ],
    scoreCards: fullScoreCards,
    actionSteps: analysis.actionSteps,
    stageRows: createStageRows(analysis.stages),
    diagnosisNotes: createDiagnosisNotes(analysis.diagnoses),
    coachTips: createCoachTips(analysis.coachTips),
    topMatches: buildPoseMatchPageModel(match).candidateCards,
    matchSummaryCards: [],
    matchHighlightTitle: '',
    matchHighlightDetail: '',
    matchCandidateCards: [],
    matchWorkflowSteps: [],
    profileLine: fullNarrative.profileLine,
    reportSummaryCards: createReportSummaryCards(analysis.actionLabel, match.topMatches.length, match.costText, analysis.finalScore),
    reportSections: fullNarrative.sections,
    reportLongSummary: fullNarrative.longSummary,
    nextAction: fullNarrative.nextAction
  }
}
