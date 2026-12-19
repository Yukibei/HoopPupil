import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  createCalibrationState,
  startCalibration,
  tickCalibration,
  manualSetHoop,
  enterManualMode,
  isCalibrated,
  getCalibrationProgress,
  clearCalibration,
} from '../src/views/ai-pose/training/trainingCalibration.js'

// Mock localStorage
const store = {}
globalThis.localStorage = {
  getItem: (k) => store[k] || null,
  setItem: (k, v) => { store[k] = v },
  removeItem: (k) => { delete store[k] },
}
globalThis.screen = { width: 1920, height: 1080 }
globalThis.performance = { now: () => Date.now() }

describe('trainingCalibration', () => {
  it('should start in idle phase', () => {
    const state = createCalibrationState()
    assert.equal(state.phase, 'idle')
    assert.equal(isCalibrated(state), false)
  })

  it('startCalibration should enter detecting when no cache', () => {
    clearCalibration()
    const state = createCalibrationState()
    startCalibration(state)
    assert.equal(state.phase, 'detecting')
    assert.ok(state.detectStartedAt > 0)
  })

  it('should transition detecting → confirming when real hoop detected', () => {
    clearCalibration()
    const state = createCalibrationState()
    startCalibration(state)
    const now = performance.now()
    const realHoop = { x: 0.46, y: 0.2, w: 0.08, h: 0.05, source: 'rim_detection' }
    tickCalibration(state, realHoop, now)
    assert.equal(state.phase, 'confirming')
    assert.ok(state.hoopPosition)
    assert.equal(state.stableFrames, 1)
  })

  it('should NOT transition for fallback hoop', () => {
    clearCalibration()
    const state = createCalibrationState()
    startCalibration(state)
    const now = performance.now()
    tickCalibration(state, { x: 0.46, y: 0.2, w: 0.08, h: 0.05, source: 'fallback_target' }, now)
    assert.equal(state.phase, 'detecting')
  })

  it('should transition confirming → calibrated after stable hold', () => {
    clearCalibration()
    const state = createCalibrationState()
    startCalibration(state)
    const baseTime = performance.now()
    const realHoop = { x: 0.46, y: 0.2, w: 0.08, h: 0.05, source: 'rim_detection' }

    tickCalibration(state, realHoop, baseTime)
    assert.equal(state.phase, 'confirming')

    // Simulate 15 stable frames over 2 seconds
    for (let i = 1; i <= 15; i++) {
      tickCalibration(state, realHoop, baseTime + i * 120)
    }
    assert.equal(state.phase, 'calibrated')
    assert.equal(isCalibrated(state), true)
  })

  it('should timeout to failed after DETECT_TIMEOUT_MS', () => {
    clearCalibration()
    const state = createCalibrationState()
    const baseTime = performance.now()
    state.phase = 'detecting'
    state.detectStartedAt = baseTime
    // Tick with no hoop after 9 seconds
    tickCalibration(state, null, baseTime + 9000)
    assert.equal(state.phase, 'failed')
  })

  it('manualSetHoop should set calibrated', () => {
    const state = createCalibrationState()
    const hoop = { x: 0.4, y: 0.15, w: 0.2, h: 0.1, source: 'manual' }
    manualSetHoop(state, hoop)
    assert.equal(state.phase, 'calibrated')
    assert.equal(isCalibrated(state), true)
    assert.deepEqual(state.hoopPosition, hoop)
  })

  it('enterManualMode should set phase to manual with default position', () => {
    const state = createCalibrationState()
    enterManualMode(state)
    assert.equal(state.phase, 'manual')
    assert.ok(state.hoopPosition)
    assert.equal(state.hoopPosition.source, 'manual')
  })

  it('should use cached calibration on next start', () => {
    clearCalibration()
    // First: save via manualSetHoop
    const state1 = createCalibrationState()
    manualSetHoop(state1, { x: 0.4, y: 0.15, w: 0.2, h: 0.1, source: 'manual' })

    // Second: startCalibration should find cache
    const state2 = createCalibrationState()
    startCalibration(state2)
    assert.equal(state2.phase, 'calibrated')
    assert.equal(state2.fromCache, true)
    assert.ok(state2.hoopPosition)
  })

  it('clearCalibration should remove cache', () => {
    manualSetHoop(createCalibrationState(), { x: 0.4, y: 0.15, w: 0.2, h: 0.1, source: 'manual' })
    clearCalibration()
    const state = createCalibrationState()
    startCalibration(state)
    assert.equal(state.phase, 'detecting')
  })

  it('getCalibrationProgress should return 100 when calibrated', () => {
    const state = createCalibrationState()
    state.phase = 'calibrated'
    assert.equal(getCalibrationProgress(state, performance.now()), 100)
  })

  it('failed state should recover if hoop detected again', () => {
    const state = createCalibrationState()
    state.phase = 'failed'
    const realHoop = { x: 0.46, y: 0.2, w: 0.08, h: 0.05, source: 'training_ws' }
    tickCalibration(state, realHoop, performance.now())
    assert.equal(state.phase, 'confirming')
  })
})
