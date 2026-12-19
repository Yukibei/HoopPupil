export type PoseTrainingModeKey =
  | 'dribble_touch'
  | 'shooting_form'
  | 'defense_slide'
  | 'free_practice'

export type PoseTrainingDifficulty = 1 | 2 | 3

export interface PoseTrainingStageAnalysis {
  stageName?: string
  stageIndex?: number
  userScore?: number | string
  standardScore?: number | string
  deviation?: string
  suggestion?: string
}

export interface PoseTrainingDiagnosis {
  jointName?: string
  currentAngle?: number | string
  safeRangeMin?: number | string
  safeRangeMax?: number | string
  riskLevel?: string
  injuryType?: string
  suggestion?: string
}

export interface PoseTrainingAnalysisPayload {
  actionType?: string
  actionLabel?: string
  actionScore?: number | string
  techScore?: number | string
  safetyScore?: number | string
  finalScore?: number | string
  actionSteps?: string[]
  stageAnalyses?: PoseTrainingStageAnalysis[]
  safetyDiagnoses?: PoseTrainingDiagnosis[]
  llmAdvice?: string
  costMs?: number | string
}

export interface PoseTrainingModeMeta {
  key: PoseTrainingModeKey
  label: string
  description: string
  targetActionTypes: string[]
  targetActionLabel: string
  prepChecklist: string[]
  focusPoints: string[]
  durationMinutes: Record<PoseTrainingDifficulty, number>
}

export interface BuildPoseTrainingWorkspaceOptions {
  mode: PoseTrainingModeKey
  difficulty: PoseTrainingDifficulty
  attemptCount: number
  bestScore: number
  completedCount: number
  analysis?: PoseTrainingAnalysisPayload | null
}

export interface PoseTrainingSummaryCard {
  key: string
  label: string
  value: string
  detail: string
}

export interface PoseTrainingEvaluation {
  badge: string
  tone: 'neutral' | 'warning' | 'success'
  detail: string
  passed: boolean
  scoreText: string
  matchedAction: boolean
}

export interface PoseTrainingStageRow {
  key: string
  title: string
  userScoreText: string
  standardScoreText: string
  gapText: string
  suggestion: string
}

export interface PoseTrainingNextAction {
  label: string
  detail: string
}

export interface PoseTrainingWorkspace {
  planTitle: string
  planDescription: string
  modeLabel: string
  difficultyLabel: string
  targetActionLabel: string
  durationMinutes: number
  passScore: number
  summaryCards: PoseTrainingSummaryCard[]
  prepChecklist: string[]
  focusPoints: string[]
  actionSteps: string[]
  evaluation: PoseTrainingEvaluation
  stageRows: PoseTrainingStageRow[]
  diagnosisNotes: string[]
  coachTips: string[]
  nextAction: PoseTrainingNextAction
}
