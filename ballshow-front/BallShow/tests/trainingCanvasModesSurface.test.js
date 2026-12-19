import assert from 'node:assert/strict'
import test from 'node:test'

import {
  drawModeTargets,
  drawModeTrackingPoint,
  drawTrainingGlassHud,
} from '../src/views/ai-pose/components/training/trainingCanvasModes.js'

test('训练画布模式路由模块应暴露稳定的绘制接口', () => {
  assert.equal(typeof drawModeTargets, 'function')
  assert.equal(typeof drawModeTrackingPoint, 'function')
  assert.equal(typeof drawTrainingGlassHud, 'function')
})
