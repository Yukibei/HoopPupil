import type { AiAvatarTask } from '../../api/ai'
import { formatDateTime } from '../format'
import { resolveAiMediaUrl } from './media'

export interface AvatarStyleOption {
  value: string
  label: string
  description: string
}

export interface NormalizedAiAvatarTask {
  avatarId: string
  sourceImg: string
  resultImg: string
  previewImg: string
  style: string
  styleLabel: string
  status: string
  statusLabel: string
  provider: string
  providerTaskId: string
  isDemoResult: boolean
  costText: string
  errorMessage: string
  displayTime: string
}

const styleLabelMap: Record<string, string> = {
  slam_dunk: '灌篮高手',
  kuroko: '黑子的篮球',
  youth: '热血青春',
  nba_2k: 'NBA 2K',
  chibi: 'Q 版卡通'
}

const statusLabelMap: Record<string, string> = {
  '0': '生成中',
  '1': '已完成',
  '2': '生成失败'
}

export const avatarStyleOptions: AvatarStyleOption[] = [
  {
    value: 'slam_dunk',
    label: '灌篮高手',
    description: '高饱和热血漫画风，适合做经典日漫篮球头像。'
  },
  {
    value: 'kuroko',
    label: '黑子的篮球',
    description: '冷色竞技感更强，人物边缘更锐利。'
  },
  {
    value: 'youth',
    label: '热血青春',
    description: '校园篮球海报感，更温暖清爽。'
  },
  {
    value: 'nba_2k',
    label: 'NBA 2K',
    description: '偏商业体育海报质感，适合做个人展示封面。'
  },
  {
    value: 'chibi',
    label: 'Q 版卡通',
    description: '可爱头像路线，适合社交资料图。'
  }
]

const toText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }
  return String(value)
}

export const normalizeAiAvatarTask = (task?: AiAvatarTask): NormalizedAiAvatarTask => {
  const style = toText(task?.style, 'slam_dunk')
  const status = toText(task?.status, '0')
  const costMs = Number(task?.costMs ?? 0)
  const sourceImg = resolveAiMediaUrl(task?.sourceImg)
  const resultImg = resolveAiMediaUrl(task?.resultImg)
  const provider = toText(task?.provider, '默认引擎')
  const providerTaskId = toText(task?.providerTaskId)
  const providerIdentity = `${provider} ${providerTaskId}`.toLowerCase()
  const isDemoResult = status === '1' && (
    providerIdentity.includes('mock') ||
    providerIdentity.includes('demo') ||
    (sourceImg.length > 0 && resultImg.length > 0 && sourceImg === resultImg)
  )

  return {
    avatarId: toText(task?.avatarId),
    sourceImg,
    resultImg,
    previewImg: resultImg || sourceImg,
    style,
    styleLabel: styleLabelMap[style] || style,
    status,
    statusLabel: statusLabelMap[status] || '未知状态',
    provider,
    providerTaskId,
    isDemoResult,
    costText: costMs > 0 ? `${costMs} ms` : '--',
    errorMessage: toText(task?.errorMsg),
    displayTime: formatDateTime(task?.createTime)
  }
}
