import test from 'node:test'
import assert from 'node:assert/strict'

import { createDribbleSessionState, resolveDribbleHit } from '../src/views/ai-pose/training/trainingDribbleRuntime.js'

function createTargets() {
  return [
    { id: 1, x: 0.64, y: 0.74, radius: 0.1, side: 'right' },
    { id: 2, x: 0.60, y: 0.52, radius: 0.1, side: 'right' },
    { id: 3, x: 0.40, y: 0.52, radius: 0.1, side: 'left' },
    { id: 4, x: 0.36, y: 0.74, radius: 0.1, side: 'left' },
  ]
}

test('运球触点不应因为 proximity 擦边命中就直接得分', () => {
  const targets = createTargets()
  const state = createDribbleSessionState(0)

  const result = resolveDribbleHit({
    state,
    trackingPoint: { x: 0.49, y: 0.74 },
    controlSignal: { isControlled: true, handSide: 'right', overlapRatio: 0.12 },
    targets,
    now: 500,
  })

  assert.equal(result.didHit, false)
  assert.equal(result.hitTargetId, null)
  assert.equal(result.nextState.score, 0)
})

test('运球触点不应在当前未控球时使用 blind fallback 直接得分', () => {
  const targets = createTargets()
  const state = {
    ...createDribbleSessionState(0),
    ball_ever_seen: true,
    ball_last_seen_at: 900,
  }

  const result = resolveDribbleHit({
    state,
    trackingPoint: { x: 0.64, y: 0.74 },
    controlSignal: { isControlled: false, handSide: '', overlapRatio: 0 },
    targets,
    now: 1200,
  })

  assert.equal(result.didHit, false)
  assert.equal(result.hitTargetId, null)
  assert.equal(result.nextState.score, 0)
})

test('运球触点在真正命中当前目标时仍应正常计分', () => {
  const targets = createTargets()
  const state = createDribbleSessionState(0)

  const result = resolveDribbleHit({
    state,
    trackingPoint: { x: 0.63, y: 0.74 },
    controlSignal: { isControlled: true, handSide: 'right', overlapRatio: 0.12 },
    targets,
    now: 500,
  })

  assert.equal(result.didHit, true)
  assert.equal(result.hitTargetId, 1)
  assert.ok(result.nextState.score > 0)
})

test('运球触点不应因为左右手标签短暂误判而拦截得分', () => {
  const targets = createTargets()
  const state = createDribbleSessionState(0)

  const result = resolveDribbleHit({
    state,
    trackingPoint: { x: 0.64, y: 0.74 },
    controlSignal: { isControlled: true, handSide: 'left', overlapRatio: 0.08 },
    targets,
    now: 500,
  })

  assert.equal(result.didHit, true)
  assert.equal(result.hitTargetId, 1)
})

test('运球触点允许控球信号短时保留，减少单次运球漏判', () => {
  const targets = createTargets()
  const state = {
    ...createDribbleSessionState(0),
    control_seen_at: 430,
  }

  const result = resolveDribbleHit({
    state,
    trackingPoint: { x: 0.64, y: 0.74 },
    controlSignal: { isControlled: false, handSide: '', overlapRatio: 0 },
    targets,
    now: 520,
  })

  assert.equal(result.didHit, true)
  assert.equal(result.hitTargetId, 1)
})
