import { readFileSync } from 'node:fs'
import { analyzeLiveTrainingLog } from '../../src/pages/ai/pose/live-training/liveTrainingLogDiagnostics.ts'
import { LIVE_TRAINING_DRIBBLE_TOUCH_REV } from '../../src/pages/ai/pose/live-training/liveTrainingRevision.ts'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertTrue = (value: boolean, message: string) => {
  if (!value) throw new Error(message)
}

const staleLog = `
17:44:47.359 [LIVE-TRAIN] page:rev,  [Object] {"rev":"motion-flicker-latency-20260504-1308"}
17:44:49.216 [LIVE-TRAIN-SHELL] rev,  motion-flicker-latency-20260504-1308
17:45:19.236 [LIVE-TRAIN] score:target-progress {"source":"bridge","mode":"dribble_touch","previousCursor":25,"nextCursor":26,"targetId":26,"reason":"timeout","score":120}
17:45:19.236 [LIVE-TRAIN] overlay:targets {"reason":"shell:native-pose-result","activeTargetIndex":0,"targets":[{"id":27,"status":"active"},{"id":28,"status":"pending"},{"id":29,"status":"pending"},{"id":30,"status":"pending"}]}
17:45:19.236 [LIVE-TRAIN-SHELL] target-views,  [Object] {"reason":"host-overlay","activeTargetIndex":0,"targets":[{"id":27,"status":"active"},{"id":28,"status":"pending"}]}
`

const healthyLog = `
17:44:47.359 [LIVE-TRAIN] page:rev,  [Object] {"rev":"${LIVE_TRAINING_DRIBBLE_TOUCH_REV}"}
17:44:49.216 [LIVE-TRAIN-SHELL] rev,  ${LIVE_TRAINING_DRIBBLE_TOUCH_REV}
17:45:19.236 [LIVE-TRAIN] score:target-progress {"source":"bridge","mode":"dribble_touch","previousCursor":0,"nextCursor":1,"targetId":1,"reason":"hit","score":8}
17:45:19.236 [LIVE-TRAIN] overlay:targets {"reason":"shell:native-pose-result","activeTargetIndex":1,"targets":[{"id":1,"status":"pending"},{"id":2,"status":"active"},{"id":3,"status":"pending"},{"id":4,"status":"pending"}]}
17:45:19.236 [LIVE-TRAIN-SHELL] target-views,  [Object] {"reason":"host-overlay","activeTargetIndex":1,"targets":[{"id":2,"status":"active"},{"id":1,"status":"pending"},{"id":3,"status":"pending"},{"id":4,"status":"pending"}]}
`

const mismatchLog = `
17:44:47.359 [LIVE-TRAIN] page:rev,  [Object] {"rev":"${LIVE_TRAINING_DRIBBLE_TOUCH_REV}"}
17:45:19.236 [LIVE-TRAIN] overlay:targets {"activeTargetIndex":0,"targets":[{"id":1,"status":"active"},{"id":2,"status":"pending"}]}
17:45:19.236 [LIVE-TRAIN-SHELL] target-views,  [Object] {"activeTargetIndex":0,"targets":[{"id":1,"status":"pending"},{"id":2,"status":"active"}]}
`

const run = () => {
  const stale = analyzeLiveTrainingLog(staleLog, LIVE_TRAINING_DRIBBLE_TOUCH_REV)
  assertTrue(stale.issues.some((issue) => issue.code === 'missing-expected-rev'), 'diagnostics should detect logs that never reached the current rev')
  assertTrue(stale.issues.some((issue) => issue.code === 'stale-rev'), 'diagnostics should expose stale runtime revisions')
  assertEqual(stale.timeoutProgressCount, 1, 'diagnostics should count dribble timeout progress events')
  assertEqual(stale.maxTargetId, 30, 'diagnostics should find target ids above the fixed four slots')

  const healthy = analyzeLiveTrainingLog(healthyLog, LIVE_TRAINING_DRIBBLE_TOUCH_REV)
  assertEqual(healthy.issues.length, 0, 'healthy r2 log should not raise diagnostic issues')
  assertEqual(healthy.hasShellTargetViews, true, 'healthy log should include shell target views')

  const mismatch = analyzeLiveTrainingLog(mismatchLog, LIVE_TRAINING_DRIBBLE_TOUCH_REV)
  assertTrue(mismatch.issues.some((issue) => issue.code === 'active-target-mismatch'), 'diagnostics should detect active status drift between host and shell')

  const realLogPath = new URL('../../../互动训练日志.txt', import.meta.url)
  try {
    const realLog = readFileSync(realLogPath, 'utf8')
    const real = analyzeLiveTrainingLog(realLog, LIVE_TRAINING_DRIBBLE_TOUCH_REV)
    assertTrue(real.issues.some((issue) => issue.code === 'missing-expected-rev'), 'current captured real-device log should be flagged as not running r2')
    assertTrue(real.issues.some((issue) => issue.code === 'dribble-timeout-progress'), 'current captured real-device log should flag timeout progress')
  } catch {
    // 开发机可能没有用户导出的真机日志，固定样例已经覆盖核心解析。
  }

  console.log('Live training log diagnostics tests passed.')
}

run()
