import { AI_PAGE_ROUTES } from '../../src/utils/pageRoutes.js'
import {
  buildReidHistoryPageModel,
  type ReidHistoryFilter
} from '../../src/utils/ai/reid-history.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertTruthy = (value: unknown, message: string) => {
  if (!value) {
    throw new Error(message)
  }
}

const createTask = (payload: {
  taskId: string
  status: string
  createTime: string
  costText: string
  topKText: string
  queryImgUrl: string
  results: Array<{
    key: string
    rankLabel: string
    playerId: string
    playerName: string
    imgId: string
    imageUrl: string
    similarityValue: number
    similarityText: string
  }>
}) => ({
  taskId: payload.taskId,
  status: payload.status,
  statusLabel: payload.status === '1' ? '已完成' : payload.status === '2' ? '检索失败' : '检索中',
  queryImgUrl: payload.queryImgUrl,
  topKText: payload.topKText,
  matchedPlayerId: payload.results[0]?.playerId || '',
  costText: payload.costText,
  errorMessage: payload.status === '2' ? '任务异常中断' : '',
  displayTime: payload.createTime,
  resultCountText: String(payload.results.length),
  results: payload.results
})

const run = () => {
  assertEqual(
    AI_PAGE_ROUTES.reidHistory,
    '/pages/ai/reid/history/index',
    'reid history route should be registered'
  )

  const filter: ReidHistoryFilter = 'all'
  const tasks = [
    createTask({
      taskId: '301',
      status: '1',
      createTime: '2026-03-25 19:30',
      costText: '132 ms',
      topKText: '6',
      queryImgUrl: '/query-301.jpg',
      results: [
        {
          key: '301-0',
          rankLabel: 'TOP 1',
          playerId: '23',
          playerName: 'Jordan',
          imgId: 'img-301-0',
          imageUrl: '/gallery-301-0.jpg',
          similarityValue: 0.93,
          similarityText: '93.0%'
        },
        {
          key: '301-1',
          rankLabel: 'TOP 2',
          playerId: '30',
          playerName: 'Curry',
          imgId: 'img-301-1',
          imageUrl: '/gallery-301-1.jpg',
          similarityValue: 0.88,
          similarityText: '88.0%'
        }
      ]
    }),
    createTask({
      taskId: '300',
      status: '0',
      createTime: '2026-03-25 18:50',
      costText: '--',
      topKText: '8',
      queryImgUrl: '/query-300.jpg',
      results: []
    }),
    createTask({
      taskId: '299',
      status: '2',
      createTime: '2026-03-25 18:10',
      costText: '--',
      topKText: '4',
      queryImgUrl: '/query-299.jpg',
      results: []
    })
  ]

  const page = buildReidHistoryPageModel(tasks, filter, '301')

  assertEqual(page.summaryCards.length, 3, 'history page should expose 3 summary cards')
  assertEqual(page.summaryCards[0]?.value, '3', 'history page should count all tasks')
  assertEqual(page.summaryCards[1]?.value, '1', 'history page should count completed tasks')
  assertEqual(page.summaryCards[2]?.value, '66.7%', 'history page should format healthy rate')
  assertEqual(page.filteredTasks.length, 3, 'all filter should keep all tasks')
  assertEqual(page.filters.length, 4, 'history page should expose 4 filter chips')
  assertEqual(page.selectedTask?.taskId, '301', 'history page should keep selected task')
  assertEqual(page.selectedTask?.resultPreview[0]?.playerName, 'Jordan', 'history page should expose result preview')
  assertTruthy(page.selectedTask?.helperLine.includes('Top 6'), 'selected task helper line should mention topK')

  const failedPage = buildReidHistoryPageModel(tasks, 'failed', '')
  assertEqual(failedPage.filteredTasks.length, 1, 'failed filter should narrow tasks')
  assertEqual(failedPage.selectedTask?.taskId, '299', 'failed filter should fall back to first filtered task')

  console.log('ReID history tests passed.')
}

run()
