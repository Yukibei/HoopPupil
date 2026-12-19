export type TrainingRecordsFilterKey = 'all' | 'review' | 'live'

export interface TrainingRecordItem {
  key: string
  source: 'review' | 'live'
  modeLabel: string
  title: string
  scoreText: string
  statusText: string
  metricText: string
  detail: string
  createdAt: string
  createdText: string
  actionText: string
  sourceLabel: string
}

export interface TrainingRecordsSummaryCard {
  key: string
  label: string
  value: string
  hint: string
}

export interface TrainingRecordsFilterChip {
  key: TrainingRecordsFilterKey
  label: string
  active: boolean
}

export interface TrainingRecordsEmptyState {
  title: string
  description: string
  actionLabel: string
  route: string
}

export interface PoseTrainingRecordsView {
  heroTitle: string
  heroDescription: string
  summaryCards: TrainingRecordsSummaryCard[]
  filterChips: TrainingRecordsFilterChip[]
  featuredRecord: TrainingRecordItem | null
  recordItems: TrainingRecordItem[]
  emptyState: TrainingRecordsEmptyState
}

const TRAINING_REVIEW_ROUTE = '/pages/ai/pose/training/index'

const FILTER_CHIP_META: Array<{ key: TrainingRecordsFilterKey; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'review', label: '训练校验' },
  { key: 'live', label: '实时训练' }
]

const parseTime = (value: string) => {
  const time = Date.parse(value)
  return Number.isNaN(time) ? 0 : time
}

export const mergeTrainingRecordItems = (payload: {
  reviewRecords: TrainingRecordItem[]
  liveRecords: TrainingRecordItem[]
}) => [...payload.reviewRecords, ...payload.liveRecords].sort((left, right) => parseTime(right.createdAt) - parseTime(left.createdAt))

const filterTrainingRecordItems = (items: TrainingRecordItem[], filter: TrainingRecordsFilterKey) => {
  if (filter === 'all') {
    return items
  }

  return items.filter((item) => item.source === filter)
}

export const buildPoseTrainingRecordsView = (payload: {
  filter: TrainingRecordsFilterKey
  reviewRecords: TrainingRecordItem[]
  liveRecords: TrainingRecordItem[]
}): PoseTrainingRecordsView => {
  const mergedItems = mergeTrainingRecordItems(payload)
  const filteredItems = filterTrainingRecordItems(mergedItems, payload.filter)
  const featuredRecord = filteredItems[0] || mergedItems[0] || null
  const reviewCount = payload.reviewRecords.length
  const liveCount = payload.liveRecords.length
  const bestScore = mergedItems.reduce((best, item) => Math.max(best, Number(item.scoreText || 0)), 0)

  return {
    heroTitle: '训练记录',
    heroDescription: featuredRecord
      ? `最近一条来自${featuredRecord.sourceLabel}，继续回看关键反馈并决定下一轮练什么。`
      : '训练校验与实时训练的结果会统一沉淀在这里，方便你持续追踪进步。',
    summaryCards: [
      {
        key: 'total',
        label: '总记录数',
        value: String(mergedItems.length),
        hint: `训练校验 ${reviewCount} 条 · 实时训练 ${liveCount} 条`
      },
      {
        key: 'best',
        label: '最佳分数',
        value: mergedItems.length ? String(bestScore) : '--',
        hint: featuredRecord ? `最近模式：${featuredRecord.modeLabel}` : '完成一次训练后就会更新'
      },
      {
        key: 'latest',
        label: '最近来源',
        value: featuredRecord ? featuredRecord.sourceLabel : '--',
        hint: featuredRecord ? featuredRecord.createdText : '当前还没有训练记录'
      }
    ],
    filterChips: FILTER_CHIP_META.map((item) => ({
      ...item,
      active: item.key === payload.filter
    })),
    featuredRecord,
    recordItems: filteredItems,
    emptyState: {
      title: payload.filter === 'live' ? '还没有实时训练记录' : payload.filter === 'review' ? '还没有训练校验记录' : '还没有训练档案',
      description: payload.filter === 'live'
        ? '完成一次实时互动训练后，这里会保留最近记录。'
        : payload.filter === 'review'
          ? '上传动作截图做一次训练校验，这里就会出现第一条记录。'
          : '先完成一次训练校验或实时训练，这里会自动沉淀你的训练记录。',
      actionLabel: '去开始训练',
      route: TRAINING_REVIEW_ROUTE
    }
  }
}
