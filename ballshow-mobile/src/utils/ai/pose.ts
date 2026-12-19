import type {
  EnhancedPoseAnalysis,
  PoseKeypoint,
  PoseMatchItem,
  PoseMatchResult,
  PoseSafetyDiagnosis,
  PoseStageAnalysis,
  PoseVideoAnalysis
} from '../../api/ai/pose.js'
import { resolveAiMediaUrl } from './media.js'
import {
  POSE_SAFE_ADVICE_FALLBACK,
  isUnsafePoseAdvice,
  sanitizePoseAdviceList,
  sanitizePoseAdviceText,
  sanitizePoseDisplayText
} from './pose-advice-safety.js'

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const hasOwn = (payload: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(payload, key)

const parseJsonValue = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return null
  }

  if (typeof value !== 'string') {
    return value
  }

  let nextValue: unknown = value
  for (let index = 0; index < 3; index += 1) {
    if (typeof nextValue !== 'string') {
      return nextValue
    }

    const trimmed = nextValue.trim()
    if (!trimmed) {
      return null
    }

    const looksLikeJson = (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
      (trimmed.startsWith('"{') && trimmed.endsWith('}"')) ||
      (trimmed.startsWith('"[') && trimmed.endsWith(']"'))
    )

    if (!looksLikeJson) {
      return nextValue
    }

    try {
      nextValue = JSON.parse(trimmed)
    } catch {
      return nextValue
    }
  }

  return nextValue
}

const pickParsedArray = (primary: unknown, fallback: unknown) => {
  const parsedPrimary = parseJsonValue(primary)
  if (Array.isArray(parsedPrimary)) {
    return parsedPrimary
  }

  const parsedFallback = parseJsonValue(fallback)
  return Array.isArray(parsedFallback) ? parsedFallback : null
}

const pickParsedObject = (value: unknown) => {
  const parsed = parseJsonValue(value)
  return isObject(parsed) ? parsed : null
}

const hasSerializedPayload = (payload: unknown) =>
  isObject(payload) && (
    hasOwn(payload, 'matchResult') ||
    hasOwn(payload, 'keypointsJson') ||
    hasOwn(payload, 'stageAnalysisJson') ||
    hasOwn(payload, 'safetyDiagnosisJson')
  )

const normalizeTaskStatus = (payload: Record<string, unknown>) => {
  const status = payload.status
  return status == null ? '' : String(status).trim()
}

const hasCompletedSerializedTaskResult = (payload: unknown) => {
  if (!isObject(payload) || !hasSerializedPayload(payload) || normalizeTaskStatus(payload) !== '1') {
    return false
  }

  if (pickParsedObject(payload.matchResult)) {
    return true
  }

  return Boolean(
    pickParsedArray(payload.stageAnalyses, payload.stageAnalysisJson) ||
    pickParsedArray(payload.safetyDiagnoses, payload.safetyDiagnosisJson)
  )
}

const inflateSerializedTaskPayload = (payload: unknown) => {
  if (!hasCompletedSerializedTaskResult(payload) || !isObject(payload)) {
    return isObject(payload) ? payload : {}
  }

  const parsedMatchResult = pickParsedObject(payload.matchResult)
  const merged = parsedMatchResult ? { ...payload, ...parsedMatchResult } : { ...payload }
  const stageAnalyses = pickParsedArray(merged.stageAnalyses, payload.stageAnalysisJson)
  const safetyDiagnoses = pickParsedArray(merged.safetyDiagnoses, payload.safetyDiagnosisJson)

  if (stageAnalyses) {
    merged.stageAnalyses = stageAnalyses
  }

  if (safetyDiagnoses) {
    merged.safetyDiagnoses = safetyDiagnoses
  }

  return merged
}

export interface NormalizedPoseKeypoint {
  name: string
  confidence: string
  left: string
  top: string
}

export interface NormalizedPoseDiagnosis {
  key: string
  title: string
  riskLabel: string
  angleLine: string
  suggestion: string
  injuryType: string
  severity: 'low' | 'medium' | 'high' | 'unknown'
}

export interface NormalizedPoseStage {
  key: string
  title: string
  scoreText: string
  gapText: string
  gapValue: number
  deviation: string
  suggestion: string
  emphasis: 'success' | 'warning' | 'danger'
}

export interface NormalizedPoseInsight {
  key: string
  source: 'stage' | 'safety' | 'ai'
  eyebrow: string
  title: string
  badge: string
  summary: string
  suggestion: string
  emphasis: 'info' | 'warning' | 'danger'
}

export interface NormalizedPoseSafetyNotice {
  title: string
  badge: string
  summary: string
  suggestion: string
}

export interface NormalizedPoseVideoSummary {
  durationText: string
  totalFramesText: string
  keyFrameCountText: string
  sourceFileName: string
}

export interface NormalizedEnhancedPoseAnalysis {
  mediaType: 'image' | 'video'
  actionType: string
  actionLabel: string
  actionScore: string
  techScore: string
  safetyScore: string
  finalScore: string
  costText: string
  actionSteps: string[]
  keypoints: NormalizedPoseKeypoint[]
  diagnoses: NormalizedPoseDiagnosis[]
  stages: NormalizedPoseStage[]
  insights: NormalizedPoseInsight[]
  primaryInsight: NormalizedPoseInsight | null
  safetyNotice: NormalizedPoseSafetyNotice | null
  coachSummary: string
  coachTips: string[]
  llmAdvice: string
  llmModel: string
  videoSummary: NormalizedPoseVideoSummary | null
}

export interface NormalizedPoseMatchItem {
  key: string
  rank: string
  starName: string
  similarityText: string
  templateImg: string
  playerId: string
  playerName: string
  teamAbbr: string
  avatarUrl: string
}

export interface NormalizedPoseMatchResult {
  actionType: string
  actionLabel: string
  costText: string
  topMatches: NormalizedPoseMatchItem[]
}

const actionLabelMap: Record<string, string> = {
  jump_shot: '跳投',
  shoot: '投篮',
  shot: '投篮',
  shooting: '投篮',
  layup: '上篮',
  dribble: '运球',
  pass: '传球',
  defense: '防守'
}

const riskLabelMap: Record<string, string> = {
  low: '低风险',
  medium: '中风险',
  high: '高风险'
}

const toText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }
  return String(value)
}

const formatScore = (value: unknown): string => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? String(parsed) : '--'
}

const formatCost = (value: unknown): string => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? `${parsed} ms` : '--'
}

const normalizePoseModelLabel = (value: unknown) => {
  const modelLabel = toText(value, '未返回模型信息')
  return isUnsafePoseAdvice(modelLabel) ? '本地姿态建议' : modelLabel
}

const formatDuration = (value: unknown): string => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? `${parsed.toFixed(parsed >= 10 ? 0 : 1)}s` : '--'
}

const formatFrameCount = (value: unknown): string => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? `${Math.round(parsed)} 帧` : '--'
}

const formatKeyFrameCount = (value: unknown): string => {
  if (!Array.isArray(value)) {
    return '--'
  }

  return `${value.length} 个关键帧`
}

const normalizeVideoSummary = (merged: Record<string, unknown>, keyFrames: unknown): NormalizedPoseVideoSummary | null => {
  const durationText = formatDuration(merged.videoDuration ?? merged.video_duration)
  const totalFramesText = formatFrameCount(merged.totalFrames ?? merged.total_frames)
  const keyFrameCountText = formatKeyFrameCount(keyFrames)
  const sourceFileName = toText(merged.sourceFileName ?? merged.source_file_name)

  if (durationText === '--' && totalFramesText === '--' && keyFrameCountText === '--' && !sourceFileName) {
    return null
  }

  return {
    durationText,
    totalFramesText,
    keyFrameCountText,
    sourceFileName
  }
}

const normalizePointPosition = (value: unknown): string => {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) {
    return '50%'
  }
  if (parsed >= 0 && parsed <= 1) {
    return `${(parsed * 100).toFixed(1)}%`
  }
  if (parsed >= 0 && parsed <= 100) {
    return `${parsed.toFixed(1)}%`
  }
  return '50%'
}

const normalizePoseKeypoint = (keypoint: PoseKeypoint, index: number): NormalizedPoseKeypoint => ({
  name: toText(keypoint.name, `point-${index}`),
  confidence: formatScore(keypoint.confidence),
  left: normalizePointPosition(keypoint.x),
  top: normalizePointPosition(keypoint.y)
})

const normalizeDiagnosis = (diagnosis: PoseSafetyDiagnosis, index: number): NormalizedPoseDiagnosis => {
  const riskKey = toText(diagnosis.riskLevel) as 'low' | 'medium' | 'high'
  const title = sanitizePoseDisplayText(diagnosis.jointName, '关键关节')
  const fallbackSuggestion = sanitizePoseDisplayText(diagnosis.injuryType, '建议调整动作以降低风险')

  return {
    key: `${title}-${index}`,
    title,
    riskLabel: riskLabelMap[riskKey] || '待评估',
    angleLine: `当前角度 ${formatScore(diagnosis.currentAngle)}°, 安全范围 ${formatScore(diagnosis.safeRangeMin)}°-${formatScore(diagnosis.safeRangeMax)}°`,
    suggestion: sanitizePoseAdviceText(diagnosis.suggestion, fallbackSuggestion),
    injuryType: sanitizePoseDisplayText(diagnosis.injuryType, '未返回损伤类型'),
    severity: ['low', 'medium', 'high'].includes(riskKey) ? riskKey : 'unknown'
  }
}

const toGapValue = (userScore: unknown, standardScore: unknown) => {
  const user = Number(userScore)
  const standard = Number(standardScore)
  if (!Number.isFinite(user) || !Number.isFinite(standard)) {
    return 0
  }

  return Math.round((user - standard) * 10) / 10
}

const formatGapText = (value: number) => {
  if (!Number.isFinite(value)) {
    return '--'
  }

  if (value > 0) {
    return `+${value}`
  }

  return String(value)
}

const normalizeStage = (stage: PoseStageAnalysis, index: number): NormalizedPoseStage => {
  const gapValue = toGapValue(stage.userScore, stage.standardScore)
  const emphasis = gapValue >= -2 ? 'success' : gapValue >= -8 ? 'warning' : 'danger'
  const stageFallback = `阶段 ${index + 1}`
  const title = sanitizePoseDisplayText(stage.stageName, stageFallback)
  const deviationFallback = `${title}阶段建议继续结合动作回放观察节奏与重心稳定性`
  const suggestionFallback = `${title}阶段优先校准肩肘连线、屈膝深度和出手跟腕`

  return {
    key: `${title}-${index}`,
    title,
    scoreText: `${formatScore(stage.userScore)} / ${formatScore(stage.standardScore)}`,
    gapText: formatGapText(gapValue),
    gapValue,
    deviation: sanitizePoseDisplayText(stage.deviation, deviationFallback),
    suggestion: sanitizePoseAdviceText(stage.suggestion, suggestionFallback),
    emphasis
  }
}

const buildStageInsights = (stages: NormalizedPoseStage[]): NormalizedPoseInsight[] =>
  [...stages]
    .sort((left, right) => left.gapValue - right.gapValue)
    .slice(0, 3)
    .map((stage, index) => ({
      key: `stage-${stage.key}`,
      source: 'stage',
      eyebrow: index === 0 ? '阶段主问题' : '阶段提醒',
      title: stage.title,
      badge: `分差 ${stage.gapText}`,
      summary: stage.deviation,
      suggestion: stage.suggestion,
      emphasis: stage.emphasis === 'danger' ? 'danger' : stage.emphasis === 'warning' ? 'warning' : 'info'
    }))

const buildDiagnosisInsights = (diagnoses: NormalizedPoseDiagnosis[]): NormalizedPoseInsight[] =>
  diagnoses.slice(0, 2).map((diagnosis) => ({
    key: `diagnosis-${diagnosis.key}`,
    source: 'safety',
    eyebrow: '安全提醒',
    title: diagnosis.title,
    badge: diagnosis.riskLabel,
    summary: diagnosis.angleLine,
    suggestion: diagnosis.suggestion,
    emphasis:
      diagnosis.severity === 'high'
        ? 'danger'
        : diagnosis.severity === 'medium'
          ? 'warning'
          : 'info'
  }))

const buildAiInsight = (llmAdvice: string): NormalizedPoseInsight | null => {
  const summary = llmAdvice.trim()
  if (!summary || summary === '暂未生成分析建议') {
    return null
  }

  return {
    key: 'ai-summary',
    source: 'ai',
    eyebrow: 'AI 教练总结',
    title: '本轮动作总结',
    badge: '建议',
    summary,
    suggestion: summary,
    emphasis: 'info'
  }
}

const buildCoachTips = (
  llmAdvice: string,
  stages: NormalizedPoseStage[],
  diagnoses: NormalizedPoseDiagnosis[]
) => {
  const tips = sanitizePoseAdviceList([
    llmAdvice,
    ...stages.map((item) => item.suggestion),
    ...diagnoses.map((item) => item.suggestion)
  ])

  return tips.slice(0, 4)
}

const pickFirstText = (...values: unknown[]) =>
  values.map((item) => toText(item)).find(Boolean) || ''

const normalizeActionType = (value: unknown, label: unknown = '') => {
  const raw = pickFirstText(value, label).toLowerCase()
  if (!raw) {
    return ''
  }
  if (raw.includes('dribble') || raw.includes('运球')) return 'dribble'
  if (raw.includes('pass') || raw.includes('传球')) return 'pass'
  if (raw.includes('defend') || raw.includes('defense') || raw.includes('防守')) return 'defense'
  if (raw.includes('layup') || raw.includes('上篮')) return 'layup'
  if (raw.includes('dunk') || raw.includes('扣篮')) return 'dunk'
  if (raw.includes('jump') || raw.includes('jumpshot') || raw.includes('跳投') || raw.includes('pullup') || raw.includes('pull-up') || raw.includes('后仰')) return 'jump_shot'
  if (raw.includes('shoot') || raw.includes('shot') || raw.includes('shooting') || raw.includes('投篮') || raw.includes('投射') || raw.includes('罚球')) return 'jump_shot'
  return raw
}

const pickBestActionCandidate = (actionCandidates: unknown[]) => {
  const candidates = actionCandidates
    .map((item) => {
      if (!isObject(item)) {
        return null
      }

      const type = normalizeActionType(item.actionType, item.actionLabel)
      if (!type) {
        return null
      }

      const score = Number(item.score)
      return {
        type,
        label: toText(item.actionLabel, actionLabelMap[type]),
        score: Number.isFinite(score) ? score : Number.NEGATIVE_INFINITY
      }
    })
    .filter(Boolean) as Array<{ type: string; label: string; score: number }>

  if (!candidates.length) {
    return null
  }

  return candidates.reduce((best, current) => (current.score > best.score ? current : best))
}

const resolveActionIdentity = (source: Record<string, unknown>) => {
  const parsedMatchResult = pickParsedObject(source.matchResult)
  const actionCandidates = Array.isArray(parsedMatchResult?.actionCandidates)
    ? parsedMatchResult.actionCandidates
    : Array.isArray(source.actionCandidates)
      ? source.actionCandidates
      : []
  const jointEvidence = pickParsedObject(parsedMatchResult?.jointEvidence) || pickParsedObject(source.jointEvidence) || pickParsedObject(source.joint_evidence)
  const bestCandidate = pickBestActionCandidate(actionCandidates)
  const jointType = normalizeActionType(jointEvidence?.finalAction, jointEvidence?.finalLabel)
  const jointLabel = pickFirstText(jointEvidence?.finalLabel)
  const jointScore = Number(jointEvidence?.poseScore ?? jointEvidence?.pose_score)
  const actionType = normalizeActionType(
    source.actionType,
    source.actionLabel || parsedMatchResult?.actionLabel || jointLabel || bestCandidate?.label
  ) || jointType || bestCandidate?.type || ''
  const actionLabel = pickFirstText(
    source.actionLabel,
    parsedMatchResult?.actionLabel,
    jointLabel,
    bestCandidate?.label,
    actionLabelMap[actionType]
  )

  return {
    actionType,
    actionLabel,
    actionScore: Number.isFinite(Number(source.actionScore ?? source.action_score))
      ? Number(source.actionScore ?? source.action_score)
      : Number.isFinite(jointScore)
        ? jointScore
        : Number.isFinite(bestCandidate?.score)
          ? bestCandidate!.score
          : NaN
  }
}


const normalizeDirectKeypoints = (value: unknown): NormalizedPoseKeypoint[] =>
  Array.isArray(value) ? value.map((item, index) => normalizePoseKeypoint((item || {}) as PoseKeypoint, index)) : []

const normalizeJsonKeypoints = (value: unknown): NormalizedPoseKeypoint[] => {
  const parsed = parseJsonValue(value)
  if (!Array.isArray(parsed)) {
    return []
  }

  return parsed.map((item, index) => normalizePoseKeypoint((item || {}) as PoseKeypoint, index))
}

const toArray = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : [])

const resolveAnalysisSource = (payload?: EnhancedPoseAnalysis | PoseVideoAnalysis) => {
  const source = inflateSerializedTaskPayload(payload) as (EnhancedPoseAnalysis | PoseVideoAnalysis) & Record<string, unknown>
  const parsedMatchResult = pickParsedObject(source.matchResult)
  const merged = parsedMatchResult ? { ...parsedMatchResult, ...source } : source
  const keypoints = normalizeDirectKeypoints(merged.keypoints)
  const parsedKeypoints = keypoints.length ? keypoints : normalizeJsonKeypoints(merged.keypointsJson)
  const action = resolveActionIdentity(merged)
  const stageAnalyses = toArray<PoseStageAnalysis>(merged.stageAnalyses ?? merged.stage_analyses)
  const safetyDiagnoses = toArray<PoseSafetyDiagnosis>(merged.safetyDiagnoses ?? merged.safety_diagnoses)
  const actionSteps = toArray<string>(merged.actionSteps ?? merged.action_steps).filter(Boolean)

  return {
    merged,
    action,
    parsedKeypoints,
    stageAnalyses,
    safetyDiagnoses,
    actionSteps
  }
}

const resolveMatchSource = (payload?: PoseMatchResult) => {
  const source = inflateSerializedTaskPayload(payload) as Record<string, unknown>
  const parsedMatchResult = pickParsedObject(source.matchResult)
  return parsedMatchResult ? { ...source, ...parsedMatchResult } : source
}

const normalizeTopMatch = (item: PoseMatchItem, index: number): NormalizedPoseMatchItem => {
  const rawSimilarity = Number(item.similarity ?? 0)
  const normalizedSimilarity = Number.isFinite(rawSimilarity)
    ? rawSimilarity > 1
      ? rawSimilarity / 100
      : rawSimilarity
    : NaN

  return {
    key: `${toText(item.starName, 'star')}-${index}`,
    rank: `TOP ${item.rank ?? index + 1}`,
    starName: toText(item.starName, '未知球星'),
    similarityText: Number.isFinite(normalizedSimilarity) ? `${(normalizedSimilarity * 100).toFixed(1)}%` : '--',
    templateImg: resolveAiMediaUrl(item.templateImg),
    playerId: toText(item.playerId),
    playerName: toText(item.playerName),
    teamAbbr: toText(item.teamAbbr),
    avatarUrl: resolveAiMediaUrl(item.avatarUrl)
  }
}

export const normalizeEnhancedPoseAnalysis = (
  payload?: EnhancedPoseAnalysis | PoseVideoAnalysis
): NormalizedEnhancedPoseAnalysis => {
  const { merged, action, parsedKeypoints, stageAnalyses, safetyDiagnoses, actionSteps } = resolveAnalysisSource(payload)
  const mediaType = Array.isArray((merged as Record<string, unknown>).keyFrames) ? 'video' : 'image'
  const stages = stageAnalyses.map(normalizeStage)
  const diagnoses = safetyDiagnoses.map(normalizeDiagnosis)
  const llmAdvice = sanitizePoseAdviceText(merged?.llmAdvice ?? merged?.llm_advice, POSE_SAFE_ADVICE_FALLBACK)
  const stageInsights = buildStageInsights(stages)
  const diagnosisInsights = buildDiagnosisInsights(diagnoses)
  const aiInsight = buildAiInsight(llmAdvice)
  const insights = [
    ...diagnosisInsights,
    ...stageInsights,
    ...(aiInsight ? [aiInsight] : [])
  ]
  const primaryInsight = insights[0] || null
  const safetyNotice = diagnoses[0]
    ? {
        title: diagnoses[0].title,
        badge: diagnoses[0].riskLabel,
        summary: diagnoses[0].angleLine,
        suggestion: diagnoses[0].suggestion
      }
    : null
  const coachTips = buildCoachTips(llmAdvice, stages, diagnoses)
  const videoSummary = normalizeVideoSummary(merged, (merged as Record<string, unknown>).keyFrames)

  return {
    mediaType,
    actionType: action.actionType,
    actionLabel: toText(action.actionLabel, actionLabelMap[action.actionType] || '未识别动作'),
    actionScore: formatScore(Number.isFinite(action.actionScore) ? action.actionScore : (merged?.actionScore ?? merged?.action_score)),
    techScore: formatScore(merged?.techScore ?? merged?.tech_score),
    safetyScore: formatScore(merged?.safetyScore ?? merged?.safety_score),
    finalScore: formatScore(merged?.finalScore ?? merged?.final_score),
    costText: formatCost(merged?.costMs ?? merged?.cost_ms),
    actionSteps,
    keypoints: parsedKeypoints,
    diagnoses,
    stages,
    insights,
    primaryInsight,
    safetyNotice,
    coachSummary: coachTips[0] || llmAdvice,
    coachTips,
    llmAdvice,
    llmModel: normalizePoseModelLabel(merged?.llmModel ?? merged?.llm_model),
    videoSummary
  }
}

export const normalizePoseMatchResult = (
  payload?: PoseMatchResult
): NormalizedPoseMatchResult => {
  const source = resolveMatchSource(payload)
  const actionType = normalizeActionType(source.actionType, source.actionLabel)

  return {
    actionType,
    actionLabel: toText(source.actionLabel, actionLabelMap[actionType] || toText(source.actionType, '未识别动作')),
    costText: formatCost(source.costMs ?? source.cost_ms),
    topMatches: Array.isArray(source.topMatches)
      ? (source.topMatches as PoseMatchItem[]).map(normalizeTopMatch)
      : []
  }
}
