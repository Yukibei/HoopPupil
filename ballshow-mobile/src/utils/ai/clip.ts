import type { ClipScoreEvent, ClipTask } from '../../api/ai/clip.js'
import { formatDateTime } from '../format.js'
import { resolveAiMediaUrl } from './media.js'

export interface NormalizedClipEvent {
  key: string
  timeSec: number
  timeText: string
  playerLabel: string
  personId: number | string | null
  confidenceText: string
  confidence: number
  level: string
  levelLabel: string
  trigger: string
  isHighlight: boolean
  // 工作室模式 - 编辑字段(初始值由 isHighlight + level + 默认参数推导)
  selected: boolean
  preSec: number
  postSec: number
  speed: number
  title: string
  transitionAfter: string
}

export interface NormalizedClipTask {
  taskId: string
  title: string
  status: string
  statusLabel: string
  phase: string
  phaseLabel: string
  progress: number
  progressText: string
  outputVideoUrl: string
  inputVideoUrl: string
  cachePath: string
  errorMessage: string
  displayTime: string
  segmentCount: number
  eventCount: number
  costText: string
  summaryText: string
  events: NormalizedClipEvent[]
  isDraft: boolean
  reusedFromTaskId: string
}

const statusLabelMap: Record<string, string> = {
  '0': '待处理',
  '1': '处理中',
  '2': '已完成',
  '3': '处理失败'
}

const phaseLabelMap: Record<string, string> = {
  queued: '排队中',
  uploading: '上传中',
  detecting: '识别事件中',
  scoring: '生成集锦中',
  packaging: '封装结果中',
  editing: '待编辑',
  composing: '合成中',
  done: '已完成',
  failed: '失败'
}

const levelLabelMap: Record<string, string> = {
  strong: '强确认',
  medium: '中确认',
  weak: '弱信号',
  highlight: '高亮',
  normal: '普通',
  low: '低置信'
}

const DEFAULT_PRE_SEC = 2.0
const DEFAULT_POST_SEC = 1.5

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

const normalizeEvent = (event: ClipScoreEvent, index: number): NormalizedClipEvent => {
  const timeSec = toNumber(event.timeSec)
  const personId = event.personId ?? null
  const level = toText(event.level, 'medium')
  const confidence = toNumber(event.confidence, 0)
  const isHighlight = Boolean(event.isHighlight)
  // 默认勾选规则:isHighlight 或者已显式 selected=true
  const selected = event.selected !== undefined ? Boolean(event.selected) : isHighlight

  return {
    key: `${timeSec}-${index}`,
    timeSec,
    timeText: `${timeSec.toFixed(1)}s`,
    playerLabel: personId === null || personId === '' ? '未归属球员' : `球员 ${personId}`,
    personId,
    confidenceText: confidence > 0 ? confidence.toFixed(2) : '--',
    confidence,
    level,
    levelLabel: levelLabelMap[level] || '待确认',
    trigger: toText(event.trigger, 'unknown'),
    isHighlight,
    selected,
    preSec: toNumber(event.preSec, DEFAULT_PRE_SEC),
    postSec: toNumber(event.postSec, DEFAULT_POST_SEC),
    speed: toNumber(event.speed, 1.0),
    title: toText(event.title),
    transitionAfter: toText(event.transitionAfter, 'cut')
  }
}

export const normalizeClipTask = (task?: ClipTask): NormalizedClipTask => {
  const events = (task?.events || []).map(normalizeEvent)
  const segmentCount = toNumber(task?.segmentCount)
  const eventCount = toNumber(task?.eventCount, events.length)
  const progress = Math.max(0, Math.min(100, toNumber(task?.progress)))
  const status = toText(task?.status, '0')
  const phase = toText(task?.phase, 'queued')

  return {
    taskId: toText(task?.taskId),
    title: toText(task?.title, '智能剪辑任务'),
    status,
    statusLabel: statusLabelMap[status] || '未知状态',
    phase,
    phaseLabel: phaseLabelMap[phase] || '处理中',
    progress,
    progressText: `${progress}%`,
    outputVideoUrl: resolveAiMediaUrl(task?.outputVideoUrl),
    inputVideoUrl: resolveAiMediaUrl(task?.inputVideoUrl),
    cachePath: toText(task?.cachePath),
    errorMessage: toText(task?.errorMsg),
    displayTime: formatDateTime(task?.createTime),
    segmentCount,
    eventCount,
    costText: task?.costSeconds ? `${task.costSeconds}s` : '--',
    summaryText: `${segmentCount} 段集锦 · ${eventCount} 个事件`,
    events,
    isDraft: Boolean(task?.isDraft),
    reusedFromTaskId: toText(task?.reusedFromTaskId)
  }
}
