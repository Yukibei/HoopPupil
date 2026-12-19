import assert from 'node:assert/strict'
import test from 'node:test'

import { createBallPointRuntime } from '../src/views/ai-pose/training/ballPointRuntime.js'

test('篮球运动点应按采集时间向前预测，抵消检测链路延迟', () => {
  const runtime = createBallPointRuntime()

  runtime.push({ x: 0.4, y: 0.62 }, 1000, 1080)
  runtime.push({ x: 0.5, y: 0.62 }, 1100, 1180)

  const point = runtime.get(1300)

  assert.ok(point.x > 0.64, `预测点仍然落后: ${point.x}`)
  assert.equal(point.y, 0.62)
})
