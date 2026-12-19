import {
  createPendingReidQueryTask,
  resolveReidQueryTaskId
} from '../../src/hooks/ai/reid/query/reidQueryTaskSupport.js'
import {
  createPendingClipTask,
  extractClipVideoName,
  resolveClipTaskId
} from '../../src/hooks/ai/video/clip/clipTaskSupport.js'
import { normalizeReidTask } from '../../src/utils/ai/insights.js'
import { isNativeLocalMediaPath, isWebSafeLocalMediaPath } from '../../src/utils/media/localPath.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  assertEqual(resolveReidQueryTaskId(9), '9', 'should resolve numeric reid query task id')
  assertEqual(
    resolveReidQueryTaskId({ taskId: 'rq-18' }),
    'rq-18',
    'should resolve object reid query task id'
  )

  const pendingReidTask = createPendingReidQueryTask('rq-22', 'D:/queries/frame-01.png', 8)
  assertEqual(pendingReidTask.taskId, 'rq-22', 'should create pending reid query task id')
  assertEqual(pendingReidTask.queryImgUrl, 'D:/queries/frame-01.png', 'should keep pending query image path')
  assertEqual(pendingReidTask.topKText, '8', 'should keep pending topK text')
  assertEqual(pendingReidTask.statusLabel, '检索中', 'should mark pending reid query status')
  assertEqual(isNativeLocalMediaPath('D:/queries/frame-01.png'), true, 'should detect windows local media path')
  assertEqual(isWebSafeLocalMediaPath('D:/queries/frame-01.png'), false, 'should not treat windows path as web safe')
  assertEqual(isWebSafeLocalMediaPath('blob:http://localhost/image'), true, 'should treat blob path as web safe')

  const normalizedReidTask = normalizeReidTask({
    taskId: 18,
    status: '1',
    topK: 3,
    resultJson: JSON.stringify({
      cost_ms: 884,
      results: [
        { img_id: '0002_c1s1_000007_00.jpg', score: 0.302, filename: '0002_c1s1_000007_00.jpg' },
        { img_id: '0002_c1s1_000006_00.jpg', similarity: 0.293, img_url: '/profile/reid/gallery/0002.jpg' }
      ]
    })
  })
  assertEqual(normalizedReidTask.costText, '884 ms', 'should read snake_case reid cost')
  assertEqual(
    normalizedReidTask.results[0]?.imageUrl.includes('/reid-gallery/0002_c1s1_000007_00.jpg'),
    true,
    'should build gallery image from filename'
  )
  assertEqual(
    normalizedReidTask.results[1]?.imageUrl.includes('/profile/reid/gallery/0002.jpg'),
    true,
    'should read snake_case image url'
  )

  assertEqual(extractClipVideoName('D:/videos/game-7.mov'), 'game-7.mov', 'should extract clip video name')
  assertEqual(resolveClipTaskId('clip-4'), 'clip-4', 'should resolve string clip task id')
  assertEqual(resolveClipTaskId({ taskId: 51 }), '51', 'should resolve object clip task id')

  const pendingClipTask = createPendingClipTask('clip-8', 'D:/clips/q4-finish.mp4')
  assertEqual(pendingClipTask.taskId, 'clip-8', 'should create pending clip task id')
  assertEqual(pendingClipTask.title, 'q4-finish.mp4', 'should keep pending clip title')
  assertEqual(pendingClipTask.statusLabel, '待处理', 'should mark pending clip status')
  assertEqual(pendingClipTask.phaseLabel, '排队中', 'should mark pending clip phase')
  assertEqual(pendingClipTask.progressText, '0%', 'should create zero progress pending clip task')

  console.log('Query and clip hook support tests passed.')
}

run()
