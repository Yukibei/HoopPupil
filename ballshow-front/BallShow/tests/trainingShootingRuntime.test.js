import assert from 'node:assert/strict'
import test from 'node:test'

import {
  createShootingSessionState,
  resolveShootingProgress,
} from '../src/views/ai-pose/training/trainingShootingRuntime.js'

const targets = [
  { id: 1, x: 0.34, y: 0.64, radius: 0.1, label: '\u8d77\u624b\u533a' },
  { id: 2, x: 0.4, y: 0.42, radius: 0.092, label: '\u62ac\u5347\u533a' },
  { id: 3, x: 0.46, y: 0.22, radius: 0.084, label: '\u91ca\u653e\u533a' },
]

function createSignal(overrides = {}) {
  return {
    point: { x: 0.34, y: 0.66 },
    shootingSide: 'right',
    isSetupPose: false,
    isReleasePose: false,
    isFollowPose: false,
    releaseHeightScore: 0.18,
    armExtensionScore: 0.46,
    shotQualityScore: 0.6,
    feedback: '\u4fdd\u6301\u8fde\u8d2f\u6298\u81c2\u8f68\u8ff9',
    ...overrides,
  }
}

function step(state, now, overrides = {}) {
  return resolveShootingProgress({
    state,
    signal: createSignal(overrides),
    targets,
    now,
  })
}

test('shooting trajectory scores after a complete rise to the release peak', () => {
  let state = createShootingSessionState(1000)

  state = step(state, 1040, {
    point: { x: 0.34, y: 0.68 },
    releaseHeightScore: 0.14,
    armExtensionScore: 0.42,
  }).nextState
  assert.equal(state.current_target_id, 1)

  let result = step(state, 1110, {
    point: { x: 0.35, y: 0.6 },
    releaseHeightScore: 0.38,
    armExtensionScore: 0.54,
    shotQualityScore: 0.66,
  })
  state = result.nextState
  assert.equal(result.hitTargetId, 1)
  assert.equal(state.current_target_id, 2)
  assert.equal(state.shot_motion_state, 'rising')

  result = step(state, 1240, {
    point: { x: 0.39, y: 0.34 },
    releaseHeightScore: 0.78,
    armExtensionScore: 0.74,
    shotQualityScore: 0.82,
  })
  state = result.nextState
  assert.equal(result.hitTargetId, 2)
  assert.equal(state.current_target_id, 3)
  assert.equal(state.shot_motion_state, 'release')

  result = step(state, 1400, {
    point: { x: 0.4, y: 0.33 },
    releaseHeightScore: 0.84,
    armExtensionScore: 0.82,
    shotQualityScore: 0.88,
    isFollowPose: true,
  })
  state = result.nextState

  assert.equal(result.didScore, true)
  assert.equal(result.hitTargetId, 3)
  assert.equal(state.targets_hit, 1)
  assert.equal(state.combo, 1)
  assert.equal(state.targets_total, 2)
  assert.equal(state.current_target_id, 1)
  assert.equal(state.shot_motion_state, 'cooldown')
  assert.match(state.shooting_feedback, /\u5b8c\u6574\u51fa\u624b/)
})

test('a short pause during the rise does not immediately reset the shot', () => {
  let state = createShootingSessionState(1000)

  state = step(state, 1040, {
    point: { x: 0.34, y: 0.68 },
    releaseHeightScore: 0.16,
  }).nextState

  state = step(state, 1100, {
    point: { x: 0.35, y: 0.59 },
    releaseHeightScore: 0.4,
    armExtensionScore: 0.55,
  }).nextState
  assert.equal(state.shot_motion_state, 'rising')

  let result = step(state, 1440, {
    point: { x: 0.36, y: 0.58 },
    releaseHeightScore: 0.42,
    armExtensionScore: 0.58,
    shotQualityScore: 0.7,
  })
  state = result.nextState
  assert.equal(state.shot_motion_state, 'rising')
  assert.equal(state.targets_hit, 0)

  state = step(state, 1580, {
    point: { x: 0.38, y: 0.35 },
    releaseHeightScore: 0.76,
    armExtensionScore: 0.72,
    shotQualityScore: 0.8,
  }).nextState

  result = step(state, 1730, {
    point: { x: 0.39, y: 0.33 },
    releaseHeightScore: 0.83,
    armExtensionScore: 0.8,
    shotQualityScore: 0.86,
  })
  state = result.nextState

  assert.equal(result.didScore, true)
  assert.equal(state.targets_hit, 1)
  assert.equal(state.targets_total, 2)
})

test('an incomplete rise times out and returns to the setup window without scoring', () => {
  let state = createShootingSessionState(1000)

  state = step(state, 1050, {
    point: { x: 0.34, y: 0.67 },
    releaseHeightScore: 0.16,
  }).nextState

  state = step(state, 1120, {
    point: { x: 0.35, y: 0.58 },
    releaseHeightScore: 0.41,
    armExtensionScore: 0.52,
  }).nextState
  assert.equal(state.shot_motion_state, 'rising')

  const result = step(state, 1960, {
    point: { x: 0.36, y: 0.58 },
    releaseHeightScore: 0.41,
    armExtensionScore: 0.55,
    shotQualityScore: 0.68,
  })
  state = result.nextState

  assert.equal(result.didScore, false)
  assert.equal(state.current_target_id, 1)
  assert.equal(state.shot_motion_state, 'ready')
  assert.equal(state.targets_hit, 0)
  assert.equal(state.targets_total, 2)
  assert.match(state.shooting_feedback, /\u8f68\u8ff9\u4e2d\u65ad|\u91cd\u65b0/)
})

test('the next shot cannot score again until the hand returns to the setup window', () => {
  let state = createShootingSessionState(1000)

  state = step(state, 1040, {
    point: { x: 0.34, y: 0.68 },
    releaseHeightScore: 0.16,
  }).nextState
  state = step(state, 1110, {
    point: { x: 0.35, y: 0.59 },
    releaseHeightScore: 0.4,
    armExtensionScore: 0.54,
  }).nextState
  state = step(state, 1240, {
    point: { x: 0.39, y: 0.34 },
    releaseHeightScore: 0.78,
    armExtensionScore: 0.74,
    shotQualityScore: 0.82,
  }).nextState
  state = step(state, 1400, {
    point: { x: 0.4, y: 0.33 },
    releaseHeightScore: 0.84,
    armExtensionScore: 0.82,
    shotQualityScore: 0.88,
  }).nextState
  assert.equal(state.targets_hit, 1)
  assert.equal(state.shot_motion_state, 'cooldown')

  let result = step(state, 1540, {
    point: { x: 0.41, y: 0.31 },
    releaseHeightScore: 0.86,
    armExtensionScore: 0.84,
    shotQualityScore: 0.9,
  })
  state = result.nextState
  assert.equal(result.didScore, false)
  assert.equal(state.targets_hit, 1)

  state = step(state, 1660, {
    point: { x: 0.35, y: 0.68 },
    releaseHeightScore: 0.16,
    armExtensionScore: 0.44,
  }).nextState
  assert.equal(state.shot_motion_state, 'ready')

  state = step(state, 1740, {
    point: { x: 0.36, y: 0.58 },
    releaseHeightScore: 0.42,
    armExtensionScore: 0.56,
  }).nextState
  state = step(state, 1880, {
    point: { x: 0.4, y: 0.35 },
    releaseHeightScore: 0.77,
    armExtensionScore: 0.76,
    shotQualityScore: 0.84,
  }).nextState
  result = step(state, 2040, {
    point: { x: 0.41, y: 0.33 },
    releaseHeightScore: 0.84,
    armExtensionScore: 0.83,
    shotQualityScore: 0.9,
  })
  state = result.nextState

  assert.equal(result.didScore, true)
  assert.equal(state.targets_hit, 2)
  assert.equal(state.combo, 2)
  assert.equal(state.targets_total, 3)
})
