import assert from 'node:assert/strict'
import test from 'node:test'

import { shouldShowCalibrationOverlay } from '../src/views/ai-pose/training/trainingCalibrationOverlayState.js'

test('缓存恢复的已校准状态仍应展示确认覆盖层', () => {
  assert.equal(
    shouldShowCalibrationOverlay({
      isRunning: true,
      isShotMode: true,
      calibration: {
        phase: 'calibrated',
        fromCache: true,
      },
    }),
    true,
  )
})

test('非缓存的已校准状态不应继续展示覆盖层', () => {
  assert.equal(
    shouldShowCalibrationOverlay({
      isRunning: true,
      isShotMode: true,
      calibration: {
        phase: 'calibrated',
        fromCache: false,
      },
    }),
    false,
  )
})
