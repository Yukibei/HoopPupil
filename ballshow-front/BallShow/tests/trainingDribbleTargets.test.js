import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildPoseMetrics,
  resolveBallControlSignal,
  resolveDribbleTargets,
} from '../src/views/ai-pose/training/trainingDribbleGeometry.js'

function createPose({ centerX, shoulderY, hipY, shoulderWidth }) {
  const halfShoulder = shoulderWidth / 2
  const hipWidth = shoulderWidth * 0.86
  const halfHip = hipWidth / 2

  return {
    left_shoulder: { x: centerX - halfShoulder, y: shoulderY },
    right_shoulder: { x: centerX + halfShoulder, y: shoulderY },
    left_hip: { x: centerX - halfHip, y: hipY },
    right_hip: { x: centerX + halfHip, y: hipY },
    left_elbow: { x: centerX - shoulderWidth * 0.7, y: shoulderY + 0.12 },
    right_elbow: { x: centerX + shoulderWidth * 0.7, y: shoulderY + 0.12 },
    left_wrist: { x: centerX - shoulderWidth * 0.84, y: hipY + 0.1 },
    right_wrist: { x: centerX + shoulderWidth * 0.84, y: hipY + 0.1 },
  }
}

function roundTargets(targets) {
  return targets.map((target) => ({
    x: Number(target.x.toFixed(4)),
    y: Number(target.y.toFixed(4)),
    radius: Number(target.radius.toFixed(4)),
  }))
}

test('运球目标点位置固定在可触达区域，不贴近画面边缘', () => {
  const leftPoseMetrics = buildPoseMetrics(createPose({
    centerX: 0.42,
    shoulderY: 0.24,
    hipY: 0.49,
    shoulderWidth: 0.18,
  }))
  const rightPoseMetrics = buildPoseMetrics(createPose({
    centerX: 0.61,
    shoulderY: 0.33,
    hipY: 0.58,
    shoulderWidth: 0.18,
  }))

  const leftTargets = roundTargets(resolveDribbleTargets(leftPoseMetrics, 0.096))
  const rightTargets = roundTargets(resolveDribbleTargets(rightPoseMetrics, 0.096))

  assert.deepEqual(
    leftTargets.map(({ x, y }) => ({ x, y })),
    rightTargets.map(({ x, y }) => ({ x, y })),
  )

  leftTargets.forEach((target) => {
    assert.ok(
      target.x >= 0.34 && target.x <= 0.66,
      `目标点贴近画面边缘: ${target.x}`,
    )
  })

  assert.ok(leftTargets[0].x > 0.5)
  assert.ok(leftTargets[1].x > 0.5)
  assert.ok(leftTargets[2].x < 0.5)
  assert.ok(leftTargets[3].x < 0.5)
})

test('控球判定允许球框贴近手框，避免 Web 检测框轻微错位无法得分', () => {
  const signal = resolveBallControlSignal(
    { x: 0.58, y: 0.69, w: 0.065, h: 0.075 },
    [{ side: 'right', x: 0.55, y: 0.60, w: 0.09, h: 0.08 }],
  )

  assert.equal(signal.isControlled, true)
  assert.equal(signal.handSide, 'right')
  assert.ok(signal.proximityRatio > 0)
})

test('控球判定使用预测球心平移球框，减少半拍延迟', () => {
  const signal = resolveBallControlSignal(
    { x: 0.42, y: 0.68, w: 0.06, h: 0.07 },
    [{ side: 'right', x: 0.58, y: 0.68, w: 0.08, h: 0.08 }],
    { x: 0.61, y: 0.715 },
  )

  assert.equal(signal.isControlled, true)
  assert.equal(signal.handSide, 'right')
  assert.deepEqual(signal.point, { x: 0.61, y: 0.715 })
  assert.ok(signal.box.x > 0.56, `预测球框仍然落后: ${signal.box.x}`)
})
