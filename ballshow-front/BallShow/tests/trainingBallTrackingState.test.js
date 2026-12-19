import assert from 'node:assert/strict'
import test from 'node:test'

import {
  applyBallTrackingResult,
  clearBallTrackingState,
  getBallTrackingStatus,
  resolveFreshBallTracking,
} from '../src/views/ai-pose/training/trainingBallTrackingState.js'

function createFrameData() {
  return {
    ball_point: null,
    ball_box: null,
    ball_point_ts: 0,
  }
}

test('篮球跟踪应按结果接收时间保活，而不是沿用发送帧时间', () => {
  const frameData = createFrameData()

  applyBallTrackingResult(frameData, {
    client_ts: 1000,
    ball_center: { x: 0.44, y: 0.63 },
    ball_bbox: { x: 0.4, y: 0.58, w: 0.08, h: 0.1 },
  }, 1280)

  const tracking = resolveFreshBallTracking(frameData, 1700)

  assert.deepEqual(tracking.point, { x: 0.44, y: 0.63 })
  assert.deepEqual(tracking.box, { x: 0.4, y: 0.58, w: 0.08, h: 0.1 })
})

test('篮球检测短时丢帧时应保留最近一次有效方框', () => {
  const frameData = createFrameData()

  applyBallTrackingResult(frameData, {
    client_ts: 1200,
    ball_center: { x: 0.51, y: 0.66 },
    ball_bbox: { x: 0.47, y: 0.61, w: 0.08, h: 0.1 },
  }, 1350)
  applyBallTrackingResult(frameData, {
    client_ts: 1320,
    ball_center: null,
    ball_bbox: null,
  }, 1430)

  const tracking = resolveFreshBallTracking(frameData, 1640)

  assert.deepEqual(tracking.point, { x: 0.51, y: 0.66 })
  assert.deepEqual(tracking.box, { x: 0.47, y: 0.61, w: 0.08, h: 0.1 })
})

test('篮球跟踪超过保活窗口后应清空', () => {
  const frameData = createFrameData()

  applyBallTrackingResult(frameData, {
    client_ts: 2000,
    ball_center: { x: 0.38, y: 0.54 },
    ball_bbox: { x: 0.34, y: 0.49, w: 0.08, h: 0.1 },
  }, 2240)

  const tracking = resolveFreshBallTracking(frameData, 3800)

  assert.equal(tracking.point, null)
  assert.equal(tracking.box, null)
})

test('清空篮球跟踪后不应残留旧状态', () => {
  const frameData = createFrameData()

  applyBallTrackingResult(frameData, {
    client_ts: 3000,
    ball_center: { x: 0.49, y: 0.52 },
    ball_bbox: { x: 0.45, y: 0.47, w: 0.08, h: 0.1 },
  }, 3180)
  clearBallTrackingState(frameData)

  const tracking = resolveFreshBallTracking(frameData, 3200)

  assert.equal(tracking.point, null)
  assert.equal(tracking.box, null)
  assert.equal(frameData.ball_point_ts, 0)
})

test('篮球追踪状态应区分 tracking、stale 和 lost', () => {
  const frameData = createFrameData()

  applyBallTrackingResult(frameData, {
    client_ts: 1000,
    ball_center: { x: 0.42, y: 0.58 },
    ball_bbox: { x: 0.38, y: 0.53, w: 0.08, h: 0.1 },
  }, 1200)

  assert.equal(getBallTrackingStatus(frameData, 1500), 'tracking')
  assert.equal(getBallTrackingStatus(frameData, 1800), 'stale')
  assert.equal(getBallTrackingStatus(frameData, 2700), 'lost')
})
