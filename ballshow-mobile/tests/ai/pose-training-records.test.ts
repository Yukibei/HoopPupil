import { readFileSync } from 'node:fs'
import {
  buildPoseTrainingRecordsView,
  mergeTrainingRecordItems,
  type TrainingRecordItem
} from '../../src/pages/ai/pose/training/records/trainingRecordsView.ts'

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

const run = () => {
  const pageContent = readFileSync(new URL('../../src/pages/ai/pose/training/records/index.vue', import.meta.url), 'utf8')

  assertEqual(
    pageContent.includes('class="pose-training-records-page"'),
    true,
    'records page should expose page shell class'
  )
  assertEqual(
    pageContent.includes('class="training-record-entry"'),
    true,
    'records page should expose record entry class'
  )

  const merged = mergeTrainingRecordItems({
    reviewRecords: [
      {
        key: 'review-1',
        source: 'review',
        modeLabel: '投篮训练',
        title: '动作截图校验',
        scoreText: '82',
        statusText: '已达标',
        metricText: '中等强度',
        detail: '目标动作匹配：跳投，本轮达到通过线。',
        createdAt: '2026-04-11T10:00:00.000Z',
        createdText: '2026-04-11 18:00',
        actionText: '继续下一轮',
        sourceLabel: '训练校验'
      }
    ],
    liveRecords: [
      {
        key: 'live-1',
        source: 'live',
        modeLabel: '运球训练',
        title: '实时互动训练',
        scoreText: '88',
        statusText: '篮球已识别',
        metricText: '42 次',
        detail: '最近一次完成运球训练，识别稳定度 98%。',
        createdAt: '2026-04-11T12:00:00.000Z',
        createdText: '2026-04-11 20:00',
        actionText: '继续互动训练',
        sourceLabel: '实时训练'
      }
    ]
  })

  assertEqual(merged.length, 2, 'merged records should combine review and live entries')
  assertEqual(merged[0]?.key, 'live-1', 'merged records should sort by time desc')
  assertEqual(merged[1]?.key, 'review-1', 'older review record should come later')

  const recordsView = buildPoseTrainingRecordsView({
    filter: 'all',
    reviewRecords: merged.filter((item) => item.source === 'review'),
    liveRecords: merged.filter((item) => item.source === 'live')
  })

  assertEqual(recordsView.heroTitle, '训练记录', 'records view should expose hero title')
  assertEqual(recordsView.summaryCards[0]?.value, '2', 'records view should expose total count')
  assertEqual(recordsView.filterChips[0]?.active, true, 'records view should activate all filter by default')
  assertEqual(recordsView.featuredRecord?.key, 'live-1', 'records view should expose latest record as featured')
  assertEqual(recordsView.recordItems.length, 2, 'records view should expose filtered records')
  assertTruthy(recordsView.emptyState.title, 'records view should expose empty state copy')

  const liveOnlyView = buildPoseTrainingRecordsView({
    filter: 'live',
    reviewRecords: merged.filter((item) => item.source === 'review'),
    liveRecords: merged.filter((item) => item.source === 'live')
  })
  assertEqual(liveOnlyView.recordItems.length, 1, 'records view should filter live items')
  assertEqual(liveOnlyView.recordItems[0]?.source, 'live', 'records view should keep live source only')

  const emptyView = buildPoseTrainingRecordsView({
    filter: 'review',
    reviewRecords: [],
    liveRecords: []
  })
  assertEqual(emptyView.recordItems.length, 0, 'empty records view should expose no items')
  assertEqual(emptyView.summaryCards[0]?.value, '0', 'empty records view should expose zero count')

  console.log('Pose training records tests passed.')
}

run()
