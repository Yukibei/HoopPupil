import type { ReidVideoTask, ReidVideoTimelineSegment } from '../../api/ai/reid-video.js'
import { formatDateTime } from '../format.js'
import { resolveAiMediaUrl } from './media.js'

export interface NormalizedReidVideoTask {
  taskId: string
  videoName: string
  videoUrl: string
  status: string
  statusLabel: string
  progress: number
  progressText: string
  totalFrames: number
  processedFrames: number
  frameInterval: number
  frameIntervalText: string
  durationText: string
  summaryText: string
  errorMessage: string
  displayTime: string
}

export interface NormalizedReidVideoSegment {
  key: string
  playerId: string
  playerName: string
  identityText: string
  startSec: number
  endSec: number
  timeRangeText: string
  frameCount: number
  frameCountText: string
  avgScore: number
  avgScoreText: string
}

const statusLabelMap: Record<string, string> = {
  '0': '待分析',
  '1': '分析中',
  '2': '已完成',
  '3': '处理失败'
}

const toText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

const toNumber = (value: unknown, fallback = 0): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const formatSeconds = (value: number) => {
  const total = Math.max(0, Math.floor(value))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

const resolveProgress = (task?: ReidVideoTask) => {
  const explicit = Math.max(0, Math.min(100, toNumber(task?.progress, -1)))
  if (explicit >= 0) {
    return explicit
  }

  const totalFrames = toNumber(task?.totalFrames)
  const processedFrames = toNumber(task?.processedFrames)
  if (totalFrames > 0) {
    return Math.max(0, Math.min(100, Math.round((processedFrames / totalFrames) * 100)))
  }

  return toText(task?.status) === '2' ? 100 : 0
}

export const normalizeReidVideoTask = (task?: ReidVideoTask): NormalizedReidVideoTask => {
  const status = toText(task?.status, '0')
  const totalFrames = toNumber(task?.totalFrames)
  const processedFrames = toNumber(task?.processedFrames)
  const frameInterval = Math.max(1, toNumber(task?.frameInterval, 30))
  const progress = resolveProgress(task)

  return {
    taskId: toText(task?.taskId),
    videoName: toText(task?.videoName, '视频检索任务'),
    videoUrl: resolveAiMediaUrl(task?.videoUrl),
    status,
    statusLabel: statusLabelMap[status] || '未知状态',
    progress,
    progressText: `${progress}%`,
    totalFrames,
    processedFrames,
    frameInterval,
    frameIntervalText: `每 ${frameInterval} 帧抽 1 帧`,
    durationText: task?.durationSec ? `${task.durationSec}s` : '--',
    summaryText: totalFrames > 0 ? `${processedFrames} / ${totalFrames} 帧` : '等待抽帧结果',
    errorMessage: toText(task?.errorMsg),
    displayTime: formatDateTime(task?.createTime)
  }
}

export const normalizeReidVideoSegments = (
  segments?: ReidVideoTimelineSegment[]
): NormalizedReidVideoSegment[] =>
  (segments || []).map((segment, index) => {
    const playerId = toText(segment.playerId)
    const imgId = toText(segment.imgId)
    const playerName = toText(segment.playerName, imgId ? `图库:${imgId}` : '未识别球员')
    const startSec = toNumber(segment.startSec)
    const endSec = Math.max(startSec, toNumber(segment.endSec, startSec))
    const frameCount = Math.max(0, toNumber(segment.frameCount))
    const avgScore = Math.max(0, Math.min(1, toNumber(segment.avgScore)))

    return {
      key: `${playerId || imgId || 'segment'}-${startSec}-${index}`,
      playerId,
      playerName,
      identityText: playerId ? `球员 ID ${playerId}` : imgId ? `图库图像 ${imgId}` : '未识别',
      startSec,
      endSec,
      timeRangeText: `${formatSeconds(startSec)} - ${formatSeconds(endSec)}`,
      frameCount,
      frameCountText: `${frameCount} 帧`,
      avgScore,
      avgScoreText: avgScore > 0 ? `${(avgScore * 100).toFixed(0)}%` : '--'
    }
  })
