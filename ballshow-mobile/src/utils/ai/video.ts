import type { AiVideoTask, AiVideoType } from '../../api/ai/video.js'
import { formatDateTime } from '../format.js'

export interface VideoTypeOption {
  value: Extract<AiVideoType, 'highlight' | 'custom'>
  label: string
  description: string
}

export interface NormalizedAiVideoTask {
  videoId: string
  playerId: string
  title: string
  status: string
  statusLabel: string
  videoType: string
  videoTypeLabel: string
  style: string
  prompt: string
  durationText: string
  costText: string
  videoUrl: string
  thumbnailUrl: string
  coverUrl: string
  errorMessage: string
  providerLabel: string
  displayTime: string
  statsLine: string
}

const videoStatusLabelMap: Record<string, string> = {
  '0': '待处理',
  '1': '生成中',
  '2': '已完成',
  '3': '生成失败'
}

const videoTypeLabelMap: Record<string, string> = {
  highlight: '个人集锦',
  star_compare: '球星对比',
  custom: '自定义'
}

export const videoTypeOptions: VideoTypeOption[] = [
  {
    value: 'highlight',
    label: '个人集锦',
    description: '根据球员资料和风格参数，快速生成一支可分享的集锦短视频。'
  },
  {
    value: 'custom',
    label: '自定义',
    description: '补充提示词来控制文案、镜头节奏和氛围，用于后续样式精修。'
  }
]

const toText = (value: unknown, fallback: string) => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

export const normalizeAiVideoTask = (task?: AiVideoTask): NormalizedAiVideoTask => {
  const viewCount = Number(task?.viewCount ?? 0)
  const likeCount = Number(task?.likeCount ?? 0)
  const shareCount = Number(task?.shareCount ?? 0)
  const status = toText(task?.status, '0')
  const videoType = toText(task?.videoType, 'highlight')

  return {
    videoId: String(task?.videoId ?? ''),
    playerId: String(task?.playerId ?? ''),
    title: toText(task?.title, '未命名视频'),
    status,
    statusLabel: videoStatusLabelMap[status] || '未知状态',
    videoType,
    videoTypeLabel: videoTypeLabelMap[videoType] || '未知类型',
    style: toText(task?.style, '默认风格'),
    prompt: toText(task?.prompt, ''),
    durationText: task?.duration ? `${task.duration}s` : '--',
    costText: task?.costSeconds ? `${task.costSeconds}s` : '--',
    videoUrl: toText(task?.videoUrl, ''),
    thumbnailUrl: toText(task?.thumbnailUrl, ''),
    coverUrl: toText(task?.coverUrl, ''),
    errorMessage: toText(task?.errorMsg, ''),
    providerLabel: toText(task?.aiProvider, '默认引擎'),
    displayTime: formatDateTime(task?.createTime),
    statsLine: `播放 ${viewCount} / 点赞 ${likeCount} / 分享 ${shareCount}`
  }
}
