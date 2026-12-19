import {
  createPendingAiVideoTask,
  normalizeVideoPlayerOption,
  resolveAiVideoId
} from '../../src/hooks/ai/video/videoTaskSupport.js'
import {
  createPendingReidVideoTask,
  extractReidVideoName,
  resolveReidVideoTaskId
} from '../../src/hooks/ai/reid/video/reidVideoTaskSupport.js'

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
  assertEqual(extractReidVideoName('D:/clips/final-cut.mp4'), 'final-cut.mp4', 'should extract reid video file name')
  assertEqual(resolveReidVideoTaskId(12), '12', 'should resolve numeric reid task id')
  assertEqual(
    resolveReidVideoTaskId({ taskId: 'rv-33' }),
    'rv-33',
    'should resolve object reid task id'
  )

  const pendingReidTask = createPendingReidVideoTask('rv-77', 'D:/videos/match-01.mov', 60)
  assertEqual(pendingReidTask.taskId, 'rv-77', 'should create pending reid task id')
  assertEqual(pendingReidTask.videoName, 'match-01.mov', 'should keep pending reid video name')
  assertEqual(pendingReidTask.progressText, '0%', 'should create zero progress pending reid task')

  assertEqual(resolveAiVideoId('av-11'), 'av-11', 'should resolve string ai video id')
  assertEqual(resolveAiVideoId({ videoId: 20 }), '20', 'should resolve object ai video id')

  const playerOption = normalizeVideoPlayerOption({
    playerId: 30,
    playerName: 'Stephen Curry',
    position: 'PG',
    jerseyNumber: '30',
    height: 188
  })
  assertEqual(playerOption.playerId, '30', 'should normalize player option id')
  assertTruthy(playerOption.meta.includes('PG'), 'player option meta should include position')
  assertTruthy(playerOption.meta.includes('#30'), 'player option meta should include jersey number')

  const pendingAiVideo = createPendingAiVideoTask('av-88', {
    playerId: 30,
    videoType: 'highlight',
    title: 'Splash Night',
    duration: 12,
    style: 'cinematic'
  })
  assertEqual(pendingAiVideo.videoId, 'av-88', 'should create pending ai video id')
  assertEqual(pendingAiVideo.title, 'Splash Night', 'should preserve pending ai video title')
  assertEqual(pendingAiVideo.statusLabel, '生成中', 'should mark pending ai video status')

  console.log('Video hook support tests passed.')
}

run()
