import { formatDateTime } from '../../../../../utils/format'
import type {
  PoseTrainingDifficulty,
  PoseTrainingEvaluation,
  PoseTrainingModeKey,
  PoseTrainingNextAction
} from '../training-workspace.js'

export interface PoseTrainingSessionRecord {
  sessionId: string
  dateKey: string
  mode: PoseTrainingModeKey
  modeLabel: string
  difficulty: PoseTrainingDifficulty
  difficultyLabel: string
  targetActionLabel: string
  actionLabel: string
  score: number
  scoreText: string
  passScore: number
  passed: boolean
  evaluationBadge: string
  evaluationTone: PoseTrainingEvaluation['tone']
  detail: string
  nextActionLabel: string
  nextActionDetail: string
  topSuggestion: string
  createdAt: string
  createdText: string
}

interface SavePoseTrainingSessionRecordPayload {
  mode: PoseTrainingModeKey
  modeLabel: string
  difficulty: PoseTrainingDifficulty
  difficultyLabel: string
  targetActionLabel: string
  actionLabel: string
  passScore: number
  evaluation: PoseTrainingEvaluation
  nextAction: PoseTrainingNextAction
  topSuggestion: string
}

interface PoseTrainingProgress {
  attemptCount: number
  bestScore: number
  completedCount: number
  recentRecord: PoseTrainingSessionRecord | null
}

const STORAGE_KEY = 'BallShow-Mobile-Pose-Training-Sessions'

const createDateKey = (value: string) => value.slice(0, 10)

const readPoseTrainingSessionRecords = (): PoseTrainingSessionRecord[] => {
  const stored = uni.getStorageSync(STORAGE_KEY) as PoseTrainingSessionRecord[] | undefined
  return Array.isArray(stored) ? stored : []
}

export const getAllPoseTrainingSessionRecords = () => readPoseTrainingSessionRecords()

const writePoseTrainingSessionRecords = (records: PoseTrainingSessionRecord[]) => {
  uni.setStorageSync(STORAGE_KEY, records)
}

const createSessionId = () => `PT${Date.now().toString().slice(-10)}`

const isTargetRecord = (
  item: Pick<PoseTrainingSessionRecord, 'mode' | 'difficulty'>,
  payload: Pick<PoseTrainingSessionRecord, 'mode' | 'difficulty'>
) => item.mode === payload.mode && item.difficulty === payload.difficulty

export const savePoseTrainingSessionRecord = (
  payload: SavePoseTrainingSessionRecordPayload
): PoseTrainingSessionRecord => {
  const now = new Date().toISOString()
  const score = Number(payload.evaluation.scoreText || 0)
  const record: PoseTrainingSessionRecord = {
    sessionId: createSessionId(),
    dateKey: createDateKey(now),
    mode: payload.mode,
    modeLabel: payload.modeLabel,
    difficulty: payload.difficulty,
    difficultyLabel: payload.difficultyLabel,
    targetActionLabel: payload.targetActionLabel,
    actionLabel: payload.actionLabel,
    score,
    scoreText: payload.evaluation.scoreText,
    passScore: payload.passScore,
    passed: payload.evaluation.passed,
    evaluationBadge: payload.evaluation.badge,
    evaluationTone: payload.evaluation.tone,
    detail: payload.evaluation.detail,
    nextActionLabel: payload.nextAction.label,
    nextActionDetail: payload.nextAction.detail,
    topSuggestion: payload.topSuggestion,
    createdAt: now,
    createdText: formatDateTime(now)
  }

  writePoseTrainingSessionRecords([record, ...readPoseTrainingSessionRecords()].slice(0, 30))
  return record
}

export const getPoseTrainingProgress = (payload: {
  mode: PoseTrainingModeKey
  difficulty: PoseTrainingDifficulty
}): PoseTrainingProgress => {
  const records = readPoseTrainingSessionRecords().filter((item) => isTargetRecord(item, payload))
  const todayKey = createDateKey(new Date().toISOString())
  const todayRecords = records.filter((item) => item.dateKey === todayKey)

  return {
    attemptCount: todayRecords.length,
    bestScore: todayRecords.reduce((best, item) => Math.max(best, item.score), 0),
    completedCount: todayRecords.filter((item) => item.passed).length,
    recentRecord: records[0] || null
  }
}
