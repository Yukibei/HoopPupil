import { formatDateTime } from '../../../../utils/format'
import type { LiveTrainingModeKey } from './liveTrainingModes'

const STORAGE_KEY = 'BallShow-Mobile-Live-Training-Recent'

export interface LiveTrainingShotRecordItem {
  make: boolean
  zone?: string | null
  arcHeight?: number | null
  releasePointY?: number | null
  timestamp?: number
}

export interface LiveTrainingScoreBreakdown {
  hitRate?: number
  zoneCompletion?: number
  heatmapCoverage?: number
  zonesAttempted?: number
  zonesMade?: number
  streak?: number
  consistency?: number
  longestStreak?: number
}

export interface LiveTrainingRecord {
  mode: LiveTrainingModeKey
  modeLabel: string
  score: number
  accuracy: number
  reps: number
  durationSec: number
  bestStreak: number
  phaseLabel: string
  coachLabel: string
  ballTrackingActive: boolean
  createdAt: string
  shotAttempts?: number
  shotsMade?: number
  shotPercentage?: number
  courtShots?: LiveTrainingShotRecordItem[]
  scoreBreakdown?: LiveTrainingScoreBreakdown | null
}

type StoredRecordMap = Partial<Record<LiveTrainingModeKey, LiveTrainingRecord>>

const readStorage = (): StoredRecordMap => {
  const stored = uni.getStorageSync(STORAGE_KEY) as StoredRecordMap | undefined
  return stored && typeof stored === 'object' ? stored : {}
}

export const getRecentLiveTrainingRecord = (mode: LiveTrainingModeKey) => readStorage()[mode] || null

export const getAllRecentLiveTrainingRecords = () =>
  Object.values(readStorage()).filter(Boolean) as LiveTrainingRecord[]

export const saveRecentLiveTrainingRecord = (record: LiveTrainingRecord) => {
  const nextValue: StoredRecordMap = {
    ...readStorage(),
    [record.mode]: record
  }

  uni.setStorageSync(STORAGE_KEY, nextValue)
}

export const formatTrainingRecordTime = (createdAt?: string) =>
  formatDateTime(createdAt, '刚刚完成')
