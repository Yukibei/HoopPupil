import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildAlgorithmBoard,
  buildDirectorSnapshot,
  buildTaskQueueSnapshot
} from '../src/views/basketball/match/shot-chart/shotChartStudioSupport.js'

test('buildDirectorSnapshot should guide user to start with video analysis when no heatmap exists', () => {
  const snapshot = buildDirectorSnapshot({
    activeTask: null,
    hasHeatmap: false,
    selectedPlayerName: '',
    statusBanner: { tone: 'info', text: '等待任务启动' },
    taskStats: { total: 0, completed: 0, confirmed: 0 },
    heatmapMetrics: []
  })

  assert.equal(snapshot.statusToneClass, 'shot-chart-status-board--info')
  assert.equal(snapshot.stageBadge, '等待开始分析')
  assert.match(snapshot.stageTitle, /先上传比赛视频/)
  assert.equal(snapshot.focusPills[0].label, '任务状态')
  assert.equal(snapshot.focusPills[0].value, '待启动')
  assert.equal(snapshot.highlightCards[0].title, '读取方式')
})

test('buildDirectorSnapshot should switch to result mode when heatmap is ready', () => {
  const snapshot = buildDirectorSnapshot({
    activeTask: null,
    hasHeatmap: true,
    selectedPlayerName: '库里',
    statusBanner: { tone: 'success', text: '热图已经准备好，可以直接进入讲解模式。' },
    taskStats: { total: 4, completed: 3, confirmed: 2 },
    heatmapMetrics: [
      { label: '总命中率', value: '48.2%', caption: '53/110' },
      { label: '最高效率区', value: '弧顶三分', caption: '61.0%' },
      { label: '主要出手区', value: '右侧 45 度', caption: '27 次出手' }
    ]
  })

  assert.equal(snapshot.stageBadge, '热图已就绪')
  assert.match(snapshot.stageTitle, /库里/)
  assert.equal(snapshot.highlightCards[0].title, '总命中率')
  assert.equal(snapshot.highlightCards[1].title, '最高效率区')
  assert.equal(snapshot.focusPills[2].value, '2 条已回写')
})

test('buildTaskQueueSnapshot should aggregate queue counts and current spotlight', () => {
  const snapshot = buildTaskQueueSnapshot([
    { taskId: 21, status: '1', totalShots: 18, clusterCount: 5, confirmed: 0 },
    { taskId: 20, status: '2', totalShots: 26, clusterCount: 7, confirmed: 1 },
    { taskId: 19, status: '3', totalShots: 0, clusterCount: 0, confirmed: 0 }
  ])

  assert.equal(snapshot.summary.total, 3)
  assert.equal(snapshot.summary.processing, 1)
  assert.equal(snapshot.summary.ready, 1)
  assert.equal(snapshot.summary.failed, 1)
  assert.equal(snapshot.spotlight.taskId, 21)
  assert.equal(snapshot.spotlight.label, '分析中')
  assert.equal(snapshot.spotlight.meta, '分析中')
  assert.match(snapshot.spotlight.message, /18 次候选投篮/)
  assert.match(snapshot.spotlight.message, /5 组身份线索/)
})

test('buildAlgorithmBoard should describe upgraded algorithm pipeline for active task', () => {
  const board = buildAlgorithmBoard({
    activeTask: { taskId: 32, totalShots: 24, clusterCount: 6, confirmed: 0 },
    hasHeatmap: false,
    confirmedCount: 1
  })

  assert.equal(board.length, 4)
  assert.equal(board[0].title, '视频入场')
  assert.equal(board[1].title, 'ReID 聚类')
  assert.equal(board[1].status, 'active')
  assert.match(board[1].detail, /6 组/)
  assert.equal(board[2].title, '人工确认')
  assert.equal(board[2].status, 'pending')
  assert.equal(board[3].title, '热图回写')
  assert.equal(board[3].status, 'pending')
})
