import type { NormalizedReidMatchItem, NormalizedReidTask } from './insights.js'

export type ReidHistoryFilter = 'all' | 'processing' | 'completed' | 'failed'

export interface ReidHistorySummaryCard {
  label: string
  value: string
  hint: string
}

export interface ReidHistoryFilterOption {
  key: ReidHistoryFilter
  label: string
  count: string
}

export interface ReidHistoryTaskCard extends NormalizedReidTask {
  helperLine: string
  topMatchLine: string
}

export interface ReidHistorySelectedTask extends ReidHistoryTaskCard {
  resultPreview: NormalizedReidMatchItem[]
}

export interface ReidHistoryPageModel {
  summaryCards: ReidHistorySummaryCard[]
  filters: ReidHistoryFilterOption[]
  filteredTasks: ReidHistoryTaskCard[]
  selectedTask: ReidHistorySelectedTask | null
}

const FILTER_LABELS: Record<ReidHistoryFilter, string> = {
  all: '全部',
  processing: '处理中',
  completed: '已完成',
  failed: '失败'
}

const matchFilter = (task: NormalizedReidTask, filter: ReidHistoryFilter) => {
  if (filter === 'all') {
    return true
  }

  if (filter === 'processing') {
    return task.status === '0'
  }

  if (filter === 'completed') {
    return task.status === '1'
  }

  return task.status === '2'
}

const buildHelperLine = (task: NormalizedReidTask) =>
  `Top ${task.topKText} / ${task.resultCountText} 条结果 / ${task.costText}`

const buildTopMatchLine = (task: NormalizedReidTask) => {
  if (task.results.length === 0) {
    return task.errorMessage || '当前任务暂无匹配结果'
  }

  const topMatch = task.results[0]
  return `${topMatch.rankLabel} · ${topMatch.playerName} · ${topMatch.similarityText}`
}

const toTaskCard = (task: NormalizedReidTask): ReidHistoryTaskCard => ({
  ...task,
  helperLine: buildHelperLine(task),
  topMatchLine: buildTopMatchLine(task)
})

const buildSummaryCards = (tasks: NormalizedReidTask[]): ReidHistorySummaryCard[] => {
  const totalCount = tasks.length
  const completedCount = tasks.filter((task) => task.status === '1').length
  const healthyCount = tasks.filter((task) => task.status !== '2').length
  const healthRate = totalCount > 0 ? (healthyCount / totalCount) * 100 : 0

  return [
    { label: '总记录', value: String(totalCount), hint: '图片检索任务' },
    { label: '已完成', value: String(completedCount), hint: '可回看结果' },
    { label: '健康率', value: `${healthRate.toFixed(1)}%`, hint: '非失败任务占比' }
  ]
}

const buildFilterOptions = (tasks: NormalizedReidTask[]): ReidHistoryFilterOption[] => {
  const counters: Record<ReidHistoryFilter, number> = {
    all: tasks.length,
    processing: tasks.filter((task) => task.status === '0').length,
    completed: tasks.filter((task) => task.status === '1').length,
    failed: tasks.filter((task) => task.status === '2').length
  }

  return (Object.keys(FILTER_LABELS) as ReidHistoryFilter[]).map((key) => ({
    key,
    label: FILTER_LABELS[key],
    count: String(counters[key])
  }))
}

export const buildReidHistoryPageModel = (
  tasks: NormalizedReidTask[],
  activeFilter: ReidHistoryFilter,
  selectedTaskId: string
): ReidHistoryPageModel => {
  const filters = buildFilterOptions(tasks)
  const filteredTasks = tasks.filter((task) => matchFilter(task, activeFilter)).map(toTaskCard)
  const preferredTask =
    filteredTasks.find((task) => task.taskId === selectedTaskId) || filteredTasks[0] || null

  return {
    summaryCards: buildSummaryCards(tasks),
    filters,
    filteredTasks,
    selectedTask: preferredTask
      ? {
          ...preferredTask,
          resultPreview: preferredTask.results.slice(0, 3)
        }
      : null
  }
}
