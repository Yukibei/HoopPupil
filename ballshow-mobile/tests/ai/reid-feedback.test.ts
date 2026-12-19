import { buildReidFeedbackWorkspace, normalizeReidFeedbackRecord, normalizeReidFeedbackStats } from '../../src/utils/ai/reid-feedback.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const createTask = (payload: {
  taskId: string
  queryImgUrl: string
  displayTime: string
  results: Array<{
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
  status: '1',
  statusLabel: '已完成',
  queryImgUrl: payload.queryImgUrl,
  topKText: String(payload.results.length),
  matchedPlayerId: payload.results[0]?.playerId || '',
  costText: '128 ms',
  errorMessage: '',
  displayTime: payload.displayTime,
  resultCountText: String(payload.results.length),
  results: payload.results.map((result, index) => ({
    key: `${payload.taskId}-${index}`,
    ...result
  }))
})

const run = () => {
  const stats = normalizeReidFeedbackStats({
    totalFeedback: 28,
    correctCount: 21,
    incorrectCount: 7,
    accuracyRate: 0.75,
    recentAccuracy: 0.625
  })

  assertEqual(stats.totalFeedback, 28, 'totalFeedback should match')
  assertEqual(stats.correctCount, 21, 'correctCount should match')
  assertEqual(stats.incorrectCount, 7, 'incorrectCount should match')
  assertEqual(stats.accuracyText, '75.0%', 'accuracyText should format ratio')
  assertEqual(stats.recentAccuracyText, '62.5%', 'recentAccuracyText should format ratio')

  const latestTask = createTask({
    taskId: '102',
    queryImgUrl: '/query-102.jpg',
    displayTime: '2026-03-25 08:00',
    results: [
      {
        rankLabel: 'TOP 1',
        playerId: '23',
        playerName: 'Jordan',
        imgId: 'g-1',
        imageUrl: '/gallery-1.jpg',
        similarityValue: 0.91,
        similarityText: '91.0%'
      },
      {
        rankLabel: 'TOP 2',
        playerId: '30',
        playerName: 'Curry',
        imgId: 'g-2',
        imageUrl: '/gallery-2.jpg',
        similarityValue: 0.87,
        similarityText: '87.0%'
      }
    ]
  })

  const olderTask = createTask({
    taskId: '99',
    queryImgUrl: '/query-99.jpg',
    displayTime: '2026-03-24 20:00',
    results: [
      {
        rankLabel: 'TOP 1',
        playerId: '11',
        playerName: 'Irving',
        imgId: 'g-9',
        imageUrl: '/gallery-9.jpg',
        similarityValue: 0.76,
        similarityText: '76.0%'
      }
    ]
  })

  const reviewed = normalizeReidFeedbackRecord({
    feedbackId: 1,
    taskId: 102,
    resultIndex: 0,
    imgId: 'g-1',
    imgUrl: '/gallery-1.jpg',
    originalScore: 0.91,
    isCorrect: '1',
    correctPlayerId: 23,
    feedbackUserId: 7,
    createTime: '2026-03-25T08:05:00'
  })

  const pendingWorkspace = buildReidFeedbackWorkspace([latestTask, olderTask], [reviewed])

  assertEqual(pendingWorkspace.taskId, '102', 'workspace should stay on latest pending task')
  assertEqual(pendingWorkspace.candidates.length, 1, 'workspace should keep only one pending candidate')
  assertEqual(pendingWorkspace.pendingCount, 1, 'pendingCount should match pending candidates')
  assertEqual(pendingWorkspace.reviewedCount, 1, 'reviewedCount should match reviewed results')
  assertEqual(pendingWorkspace.candidates[0].imgId, 'g-2', 'pending candidate should be the unreviewed result')
  assertEqual(pendingWorkspace.candidates[0].suggestedPlayerId, '30', 'suggested player should be preserved')
  assertEqual(pendingWorkspace.candidates[0].rankLabel, 'TOP 2', 'candidate should keep original rank label')

  const fallbackWorkspace = buildReidFeedbackWorkspace(
    [
      createTask({
        taskId: '12',
        queryImgUrl: '/query-12.jpg',
        displayTime: '2026-03-25 10:00',
        results: [
          {
            rankLabel: 'TOP 1',
            playerId: '24',
            playerName: 'Kobe',
            imgId: 'g-12',
            imageUrl: '/gallery-12.jpg',
            similarityValue: 0.88,
            similarityText: '88.0%'
          }
        ]
      }),
      createTask({
        taskId: '11',
        queryImgUrl: '/query-11.jpg',
        displayTime: '2026-03-25 09:30',
        results: [
          {
            rankLabel: 'TOP 1',
            playerId: '34',
            playerName: 'Giannis',
            imgId: 'g-11',
            imageUrl: '/gallery-11.jpg',
            similarityValue: 0.84,
            similarityText: '84.0%'
          }
        ]
      })
    ],
    [
      normalizeReidFeedbackRecord({
        feedbackId: 2,
        taskId: 12,
        resultIndex: 0,
        imgId: 'g-12',
        originalScore: 0.88,
        isCorrect: '0',
        correctPlayerId: 8,
        feedbackUserId: 7,
        createTime: '2026-03-25T10:05:00'
      })
    ]
  )

  assertEqual(fallbackWorkspace.taskId, '11', 'workspace should fall back to older pending task')
  assertEqual(fallbackWorkspace.candidates.length, 1, 'fallback task should expose one candidate')
  assertEqual(fallbackWorkspace.candidates[0].imgId, 'g-11', 'fallback candidate should come from older task')

  console.log('ReID feedback tests passed.')
}

run()
