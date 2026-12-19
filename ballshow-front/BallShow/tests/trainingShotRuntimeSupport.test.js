import assert from 'node:assert/strict'
import test from 'node:test'

import {
  appendCourtShot,
  buildShotMapEntry,
  buildShotModeStatePatch,
  resolveShotTrackingPoint,
  summarizeCourtShots,
} from '../src/views/ai-pose/training/shot/shotRuntimeSupport.js'

test('定点投篮追踪点应优先使用 ball -> shooting_pose -> pose', () => {
  const posePoint = { x: 0.28, y: 0.7 }
  const shootingPoint = { x: 0.41, y: 0.36 }
  const ballPoint = { x: 0.5, y: 0.3 }

  assert.deepEqual(resolveShotTrackingPoint({ ballPoint, shootingPoint, posePoint }), {
    point: ballPoint,
    source: 'ball',
  })
  assert.deepEqual(resolveShotTrackingPoint({ ballPoint: null, shootingPoint, posePoint }), {
    point: shootingPoint,
    source: 'shooting_pose',
  })
  assert.deepEqual(resolveShotTrackingPoint({ ballPoint: null, shootingPoint: null, posePoint }), {
    point: posePoint,
    source: 'pose',
  })
})

test('投篮模式状态补丁应暴露 HUD 和追踪状态所需字段', () => {
  const patch = buildShotModeStatePatch({
    state: {
      ball_ever_seen: false,
      shots_made: 4,
      shots_total: 7,
      round_current: 3,
      round_total: 10,
    },
    now: 2200,
    hasBallThisFrame: true,
    ballTrackingStatus: 'stale',
    hoopPosition: { x: 0.46, y: 0.2, w: 0.08, h: 0.05, source: 'fallback_target' },
    droppedFrames: 2,
    trackingConnectionLost: false,
  })

  assert.equal(patch.ball_ever_seen, true)
  assert.equal(patch.ball_tracking_status, 'stale')
  assert.equal(patch.shot_makes, 4)
  assert.equal(patch.shot_total, 7)
  assert.equal(patch.current_round, 3)
  assert.equal(patch.total_rounds, 10)
  assert.match(patch.tracking_warning, /延迟|丢帧/)
  assert.ok(patch.shot_display_point)
})

test('投篮地图条目与汇总应输出稳定结构', () => {
  const shot = buildShotMapEntry({
    keypointMap: {
      left_ankle: { x: 0.42, y: 0.84 },
      right_ankle: { x: 0.5, y: 0.84 },
    },
    hoopPosition: { x: 0.46, y: 0.2, w: 0.08, h: 0.05, source: 'rim_detection' },
    fallbackPoint: { x: 0.46, y: 0.34 },
    result: 'make',
    fitResult: { peakY: 0.08 },
    timestamp: 1234567890,
  })

  assert.ok(shot)
  assert.equal(shot.make, true)
  assert.equal(shot.source, 'rim_detection')
  assert.ok(shot.courtX > 1.5)
  assert.ok(shot.courtY >= 0 && shot.courtY <= 15.24)
  assert.ok(typeof shot.zone === 'string' && shot.zone.length > 0)

  const summary = summarizeCourtShots([
    shot,
    { ...shot, make: false, zone: 'three_point' },
  ])
  assert.equal(summary.shot_count, 2)
  assert.equal(summary.made_count, 1)
  assert.equal(summary.zone_stats[shot.zone].total >= 1, true)
})

test('投篮地图记录应限制最近 50 条', () => {
  let shots = []
  for (let index = 0; index < 60; index += 1) {
    shots = appendCourtShot(shots, {
      courtX: 2 + index * 0.1,
      courtY: 7.62,
      make: index % 2 === 0,
      zone: 'mid_range',
    })
  }

  assert.equal(shots.length, 50)
  assert.ok(Math.abs(shots[0].courtX - 3) < 1e-9)
  assert.ok(Math.abs(shots.at(-1).courtX - 7.9) < 1e-9)
})

test('投篮地图条目应优先使用后端返回的真实球场坐标', () => {
  const shot = buildShotMapEntry({
    keypointMap: {
      left_ankle: { x: 0.24, y: 0.82 },
      right_ankle: { x: 0.32, y: 0.82 },
    },
    hoopPosition: { x: 0.46, y: 0.2, w: 0.08, h: 0.05, source: 'training_ws' },
    fallbackPoint: { x: 0.28, y: 0.48 },
    result: 'miss',
    fitResult: { peakY: 0.11 },
    courtPosition: { court_x: 4.12, court_y: 8.36, zone: 'mid_range' },
    arcHeight: 0.1732,
    timestamp: 1234567999,
  })

  assert.deepEqual(shot, {
    courtX: 4.12,
    courtY: 8.36,
    make: false,
    zone: 'mid_range',
    arcHeight: 0.1732,
    releasePointX: null,
    releasePointY: null,
    timestamp: 1234567999,
    source: 'court_aware',
  })
})
