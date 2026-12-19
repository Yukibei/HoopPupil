import { formatDateTime } from '../format.js'
import { resolveAiMediaUrl } from './media.js'

export interface ReidFeedbackRecordInput {
  feedbackId?: number | string
  taskId?: number | string
  resultIndex?: number
  imgId?: string
  imgUrl?: string
  originalScore?: number | string
  isCorrect?: string
  correctPlayerId?: number | string
  feedbackUserId?: number | string
  createTime?: string
}

export interface ReidFeedbackStatsInput {
  totalFeedback?: number | string
  correctCount?: number | string
  incorrectCount?: number | string
  accuracyRate?: number | string
  recentAccuracy?: number | string
}

export interface NormalizedReidFeedbackRecord {
  feedbackId: string
  taskId: string
  resultIndex: number
  imgId: string
  imgUrl: string
  originalScore: number | null
  originalScoreText: string
  isCorrect: string
  decisionLabel: string
  decisionTone: 'success' | 'warning'
  correctPlayerId: string
  feedbackUserId: string
  displayTime: string
}

export interface NormalizedReidFeedbackStats {
  totalFeedback: number
  correctCount: number
  incorrectCount: number
  accuracyRate: number
  recentAccuracy: number
  accuracyText: string
  recentAccuracyText: string
}

export interface ReidFeedbackCandidate {
  key: string
  feedbackKey: string
  taskId: string
  resultIndex: number
  rankLabel: string
  playerId: string
  playerName: string
  suggestedPlayerId: string
  imgId: string
  imageUrl: string
  queryImgUrl: string
  similarityValue: number | null
  similarityText: string
  taskTimeText: string
}

export interface ReidFeedbackWorkspace {
  taskId: string
  queryImgUrl: string
  taskTimeText: string
  totalResults: number
  pendingCount: number
  reviewedCount: number
  candidates: ReidFeedbackCandidate[]
}

interface ReidFeedbackTaskLike {
  taskId: string
  status: string
  queryImgUrl: string
  displayTime: string
  results: Array<{
    rankLabel: string
    playerId: string
    playerName: string
    imgId: string
    imageUrl: string
    similarityValue: number | null
    similarityText: string
  }>
}

const decisionLabelMap: Record<string, string> = {
  '0': '已标记有误',
  '1': '已确认正确'
}

const toText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

const toNumber = (value: unknown): number | null => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

const clampRatio = (value: number | null) => {
  if (value === null) {
    return 0
  }

  if (value >= 0 && value <= 1) {
    return value
  }

  if (value > 1 && value <= 100) {
    return value / 100
  }

  return 0
}

const formatPercent = (value: number | null) => `${(clampRatio(value) * 100).toFixed(1)}%`

const formatScoreText = (value: unknown) => {
  const numericValue = toNumber(value)
  if (numericValue === null) {
    return '--'
  }

  if (numericValue >= 0 && numericValue <= 1) {
    return `${(numericValue * 100).toFixed(1)}%`
  }

  return numericValue.toFixed(2)
}

const createFeedbackKey = (taskId: string, resultIndex: number) => `${taskId}:${resultIndex}`

export const normalizeReidFeedbackRecord = (record?: ReidFeedbackRecordInput): NormalizedReidFeedbackRecord => {
  const originalScore = toNumber(record?.originalScore)
  const isCorrect = toText(record?.isCorrect, '0')
  const imgId = toText(record?.imgId)

  return {
    feedbackId: toText(record?.feedbackId),
    taskId: toText(record?.taskId),
    resultIndex: Math.max(0, Number(record?.resultIndex || 0)),
    imgId,
    imgUrl: resolveAiMediaUrl(record?.imgUrl),
    originalScore,
    originalScoreText: formatScoreText(record?.originalScore),
    isCorrect,
    decisionLabel: decisionLabelMap[isCorrect] || '已提交纠偏',
    decisionTone: isCorrect === '1' ? 'success' : 'warning',
    correctPlayerId: toText(record?.correctPlayerId),
    feedbackUserId: toText(record?.feedbackUserId),
    displayTime: formatDateTime(record?.createTime)
  }
}

export const normalizeReidFeedbackStats = (stats?: ReidFeedbackStatsInput): NormalizedReidFeedbackStats => {
  const totalFeedback = Number(stats?.totalFeedback || 0)
  const correctCount = Number(stats?.correctCount || 0)
  const incorrectCount = Number(stats?.incorrectCount || 0)
  const accuracyRate = clampRatio(toNumber(stats?.accuracyRate))
  const recentAccuracy = clampRatio(toNumber(stats?.recentAccuracy))

  return {
    totalFeedback,
    correctCount,
    incorrectCount,
    accuracyRate,
    recentAccuracy,
    accuracyText: formatPercent(accuracyRate),
    recentAccuracyText: formatPercent(recentAccuracy)
  }
}

const buildTaskCandidates = (
  task: ReidFeedbackTaskLike,
  feedbackMap: Set<string>
): ReidFeedbackCandidate[] =>
  task.results
    .map((result, index) => ({
      key: `${task.taskId}-${index}-${result.imgId || result.playerId || 'candidate'}`,
      feedbackKey: createFeedbackKey(task.taskId, index),
      taskId: task.taskId,
      resultIndex: index,
      rankLabel: result.rankLabel,
      playerId: result.playerId,
      playerName: result.playerName,
      suggestedPlayerId: result.playerId,
      imgId: result.imgId,
      imageUrl: resolveAiMediaUrl(result.imageUrl),
      queryImgUrl: resolveAiMediaUrl(task.queryImgUrl),
      similarityValue: result.similarityValue,
      similarityText: result.similarityText,
      taskTimeText: task.displayTime
    }))
    .filter((candidate) => !feedbackMap.has(candidate.feedbackKey))

export const buildReidFeedbackWorkspace = (
  tasks: ReidFeedbackTaskLike[],
  records: NormalizedReidFeedbackRecord[]
): ReidFeedbackWorkspace => {
  const feedbackMap = new Set(records.map((record) => createFeedbackKey(record.taskId, record.resultIndex)))
  const completedTasks = tasks.filter((task) => task.status === '1' && task.results.length > 0)

  for (const task of completedTasks) {
    const candidates = buildTaskCandidates(task, feedbackMap)
    if (candidates.length > 0) {
      return {
        taskId: task.taskId,
        queryImgUrl: resolveAiMediaUrl(task.queryImgUrl),
        taskTimeText: task.displayTime,
        totalResults: task.results.length,
        pendingCount: candidates.length,
        reviewedCount: task.results.length - candidates.length,
        candidates
      }
    }
  }

  const fallbackTask = completedTasks[0]
  if (!fallbackTask) {
    return {
      taskId: '',
      queryImgUrl: '',
      taskTimeText: '',
      totalResults: 0,
      pendingCount: 0,
      reviewedCount: 0,
      candidates: []
    }
  }

  return {
    taskId: fallbackTask.taskId,
    queryImgUrl: resolveAiMediaUrl(fallbackTask.queryImgUrl),
    taskTimeText: fallbackTask.displayTime,
    totalResults: fallbackTask.results.length,
    pendingCount: 0,
    reviewedCount: fallbackTask.results.length,
    candidates: []
  }
}
