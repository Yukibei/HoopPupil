import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createConditionChecker, SHOT_MODE_TIPS, GENERAL_MODE_TIPS } from '../src/views/ai-pose/training/trainingConditionChecker.js'

function makeKeypointMap(overrides = {}) {
  const defaults = {
    nose: { x: 0.5, y: 0.2, visibility: 0.9 },
    left_eye: { x: 0.48, y: 0.19, visibility: 0.9 },
    right_eye: { x: 0.52, y: 0.19, visibility: 0.9 },
    left_shoulder: { x: 0.4, y: 0.35, visibility: 0.9 },
    right_shoulder: { x: 0.6, y: 0.35, visibility: 0.9 },
    left_elbow: { x: 0.35, y: 0.5, visibility: 0.9 },
    right_elbow: { x: 0.65, y: 0.5, visibility: 0.9 },
    left_wrist: { x: 0.32, y: 0.62, visibility: 0.9 },
    right_wrist: { x: 0.68, y: 0.62, visibility: 0.9 },
    left_hip: { x: 0.42, y: 0.65, visibility: 0.9 },
    right_hip: { x: 0.58, y: 0.65, visibility: 0.9 },
    left_knee: { x: 0.41, y: 0.78, visibility: 0.9 },
    right_knee: { x: 0.59, y: 0.78, visibility: 0.9 },
    left_ankle: { x: 0.40, y: 0.90, visibility: 0.9 },
    right_ankle: { x: 0.60, y: 0.90, visibility: 0.9 },
  }
  return { ...defaults, ...overrides }
}

describe('trainingConditionChecker', () => {
  describe('createConditionChecker', () => {
    it('should return no warnings for a well-positioned skeleton', () => {
      const checker = createConditionChecker()
      const kpm = makeKeypointMap()
      // Need to run enough frames to pass debounce
      let warnings
      for (let i = 0; i < 20; i++) {
        warnings = checker.update(kpm, { mode: 'dribble_touch' })
      }
      assert.equal(warnings.length, 0)
    })

    it('should detect upper body skeleton incomplete', () => {
      const checker = createConditionChecker()
      const kpm = makeKeypointMap({
        left_shoulder: { x: 0.4, y: 0.35, visibility: 0.1 },
        right_shoulder: { x: 0.6, y: 0.35, visibility: 0.1 },
        left_elbow: { x: 0.35, y: 0.5, visibility: 0.1 },
        right_elbow: { x: 0.65, y: 0.5, visibility: 0.1 },
        left_wrist: { x: 0.32, y: 0.62, visibility: 0.1 },
        right_wrist: { x: 0.68, y: 0.62, visibility: 0.1 },
      })
      let warnings
      for (let i = 0; i < 20; i++) {
        warnings = checker.update(kpm, { mode: 'dribble_touch' })
      }
      assert.ok(warnings.some(w => w.key === 'skeleton_upper'))
    })

    it('should detect body near edge', () => {
      const checker = createConditionChecker()
      const kpm = makeKeypointMap({
        left_shoulder: { x: 0.02, y: 0.35, visibility: 0.9 },
        left_elbow: { x: 0.01, y: 0.5, visibility: 0.9 },
        left_wrist: { x: 0.0, y: 0.62, visibility: 0.9 },
      })
      let warnings
      for (let i = 0; i < 20; i++) {
        warnings = checker.update(kpm, { mode: 'dribble_touch' })
      }
      assert.ok(warnings.some(w => w.key === 'body_side'))
    })

    it('should detect hoop missing in shot mode', () => {
      const checker = createConditionChecker()
      const kpm = makeKeypointMap()
      let warnings
      for (let i = 0; i < 20; i++) {
        warnings = checker.update(kpm, {
          mode: 'spot_shooting',
          hoopPosition: { x: 0.46, y: 0.2, w: 0.08, h: 0.05, source: 'fallback_target' },
        })
      }
      assert.ok(warnings.some(w => w.key === 'hoop_missing'))
    })

    it('should NOT warn about hoop in non-shot mode', () => {
      const checker = createConditionChecker()
      const kpm = makeKeypointMap()
      let warnings
      for (let i = 0; i < 20; i++) {
        warnings = checker.update(kpm, {
          mode: 'dribble_touch',
          hoopPosition: null,
        })
      }
      assert.ok(!warnings.some(w => w.key === 'hoop_missing'))
    })

    it('should NOT warn about hoop when real detection is available', () => {
      const checker = createConditionChecker()
      const kpm = makeKeypointMap()
      let warnings
      for (let i = 0; i < 20; i++) {
        warnings = checker.update(kpm, {
          mode: 'spot_shooting',
          hoopPosition: { x: 0.46, y: 0.2, w: 0.08, h: 0.05, source: 'rim_detection' },
        })
      }
      assert.ok(!warnings.some(w => w.key === 'hoop_missing'))
    })

    it('should clear warnings after condition is resolved', () => {
      const checker = createConditionChecker()
      const badKpm = makeKeypointMap({
        left_shoulder: { x: 0.4, y: 0.35, visibility: 0.1 },
        right_shoulder: { x: 0.6, y: 0.35, visibility: 0.1 },
        left_elbow: { x: 0.35, y: 0.5, visibility: 0.1 },
        right_elbow: { x: 0.65, y: 0.5, visibility: 0.1 },
        left_wrist: { x: 0.32, y: 0.62, visibility: 0.1 },
        right_wrist: { x: 0.68, y: 0.62, visibility: 0.1 },
      })
      const goodKpm = makeKeypointMap()
      // Trigger warning
      for (let i = 0; i < 20; i++) {
        checker.update(badKpm, { mode: 'dribble_touch' })
      }
      let warnings = checker.getWarnings()
      assert.ok(warnings.some(w => w.key === 'skeleton_upper'))
      // Resolve condition
      for (let i = 0; i < 25; i++) {
        warnings = checker.update(goodKpm, { mode: 'dribble_touch' })
      }
      assert.ok(!warnings.some(w => w.key === 'skeleton_upper'))
    })

    it('should sort by level: error > warn > info', () => {
      const checker = createConditionChecker()
      const kpm = makeKeypointMap({
        // Trigger upper body incomplete (error)
        left_shoulder: { x: 0.4, y: 0.35, visibility: 0.1 },
        right_shoulder: { x: 0.6, y: 0.35, visibility: 0.1 },
        left_elbow: { x: 0.35, y: 0.5, visibility: 0.1 },
        right_elbow: { x: 0.65, y: 0.5, visibility: 0.1 },
        left_wrist: { x: 0.32, y: 0.62, visibility: 0.1 },
        right_wrist: { x: 0.68, y: 0.62, visibility: 0.1 },
        // Trigger body near top (info)
        nose: { x: 0.5, y: 0.01, visibility: 0.9 },
      })
      let warnings
      for (let i = 0; i < 20; i++) {
        warnings = checker.update(kpm, { mode: 'dribble_touch' })
      }
      if (warnings.length >= 2) {
        const levels = warnings.map(w => w.level)
        const levelOrder = { error: 0, warn: 1, info: 2 }
        for (let i = 1; i < levels.length; i++) {
          assert.ok((levelOrder[levels[i - 1]] ?? 9) <= (levelOrder[levels[i]] ?? 9))
        }
      }
    })

    it('reset should clear all state', () => {
      const checker = createConditionChecker()
      const badKpm = makeKeypointMap({
        left_shoulder: { x: 0.4, y: 0.35, visibility: 0.1 },
        right_shoulder: { x: 0.6, y: 0.35, visibility: 0.1 },
        left_elbow: { x: 0.35, y: 0.5, visibility: 0.1 },
        right_elbow: { x: 0.65, y: 0.5, visibility: 0.1 },
        left_wrist: { x: 0.32, y: 0.62, visibility: 0.1 },
        right_wrist: { x: 0.68, y: 0.62, visibility: 0.1 },
      })
      for (let i = 0; i < 20; i++) {
        checker.update(badKpm, { mode: 'dribble_touch' })
      }
      assert.ok(checker.getWarnings().length > 0)
      checker.reset()
      assert.equal(checker.getWarnings().length, 0)
    })
  })

  describe('static tips', () => {
    it('SHOT_MODE_TIPS should have 4 items', () => {
      assert.equal(SHOT_MODE_TIPS.length, 4)
    })

    it('GENERAL_MODE_TIPS should have 3 items', () => {
      assert.equal(GENERAL_MODE_TIPS.length, 3)
    })

    it('all tips should have icon and text', () => {
      for (const tip of [...SHOT_MODE_TIPS, ...GENERAL_MODE_TIPS]) {
        assert.ok(tip.icon)
        assert.ok(tip.text)
      }
    })
  })
})
