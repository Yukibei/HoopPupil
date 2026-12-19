import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildAdaptiveFallbackHoopPosition,
  buildShotModeTargets,
  resolveShotHoopPosition,
} from '../src/views/ai-pose/training/shot/shotHoopResolver.js'

test('真实篮筐框应优先作为投篮目标来源', () => {
  const hoopPosition = resolveShotHoopPosition({
    currentHoopPosition: { x: 0.42, y: 0.18, w: 0.12, h: 0.06, source: 'training_ws' },
    previousHoopPosition: { x: 0.46, y: 0.2, w: 0.08, h: 0.05, source: 'pose_scale_fallback' },
    keypointMap: {
      left_ankle: { x: 0.44, y: 0.84 },
      right_ankle: { x: 0.52, y: 0.84 },
    },
    fallbackPoint: { x: 0.48, y: 0.44 },
    mode: 'spot_shooting',
  })

  assert.deepEqual(hoopPosition, {
    x: 0.42,
    y: 0.18,
    w: 0.12,
    h: 0.06,
    source: 'training_ws',
  })
})

test('骨架尺度兜底应随人物远近变化调整篮筐大小', () => {
  const farHoop = buildAdaptiveFallbackHoopPosition({
    keypointMap: {
      nose: { x: 0.5, y: 0.42 },
      left_shoulder: { x: 0.46, y: 0.5 },
      right_shoulder: { x: 0.54, y: 0.5 },
      left_ankle: { x: 0.46, y: 0.74 },
      right_ankle: { x: 0.54, y: 0.74 },
    },
    fallbackPoint: { x: 0.5, y: 0.62 },
    mode: 'free_throw',
  })

  const nearHoop = buildAdaptiveFallbackHoopPosition({
    keypointMap: {
      nose: { x: 0.5, y: 0.2 },
      left_shoulder: { x: 0.4, y: 0.32 },
      right_shoulder: { x: 0.6, y: 0.32 },
      left_ankle: { x: 0.4, y: 0.9 },
      right_ankle: { x: 0.6, y: 0.9 },
    },
    fallbackPoint: { x: 0.5, y: 0.68 },
    mode: 'free_throw',
  })

  assert.equal(farHoop.source, 'pose_scale_fallback')
  assert.equal(nearHoop.source, 'pose_scale_fallback')
  assert.ok(nearHoop.w < farHoop.w)
  assert.ok(nearHoop.h <= farHoop.h)
})

test('投篮目标应输出篮筐形态与显示框', () => {
  const targets = buildShotModeTargets({
    x: 0.44,
    y: 0.2,
    w: 0.1,
    h: 0.06,
    source: 'training_ws',
  })

  assert.equal(targets.length, 1)
  assert.equal(targets[0].shape, 'hoop')
  assert.equal(targets[0].displayBox.source, 'training_ws')
  assert.ok(targets[0].radius > 0)
  assert.equal(targets[0].label, '篮筐位置')
})
