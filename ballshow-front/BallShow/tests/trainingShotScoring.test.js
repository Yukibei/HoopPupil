import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { calcSpotShootingScore, calcFreeThrowScore } from '../src/views/ai-pose/training/trainingShotScoring.js'

describe('trainingShotScoring', () => {
  describe('calcSpotShootingScore', () => {
    it('should return 0 for no shots', () => {
      const result = calcSpotShootingScore({ shotsMade: 0, shotsTotal: 0, courtShots: [] })
      assert.equal(result.score, 0)
      assert.ok(result.breakdown)
    })

    it('should give high score for 100% hit rate with zone coverage', () => {
      const shots = [
        { make: true, zone: 'restricted' },
        { make: true, zone: 'paint' },
        { make: true, zone: 'mid_range' },
        { make: true, zone: 'three_point' },
        { make: true, zone: 'corner_three' },
      ]
      const result = calcSpotShootingScore({ shotsMade: 5, shotsTotal: 5, courtShots: shots })
      assert.ok(result.score >= 80, `Expected >= 80 but got ${result.score}`)
      assert.equal(result.breakdown.hitRate, 100)
      assert.equal(result.breakdown.zonesMade, 5)
    })

    it('should penalize low zone coverage', () => {
      const shots = Array.from({ length: 10 }, () => ({ make: true, zone: 'restricted' }))
      const highCoverage = calcSpotShootingScore({
        shotsMade: 5, shotsTotal: 5,
        courtShots: [
          { make: true, zone: 'restricted' },
          { make: true, zone: 'paint' },
          { make: true, zone: 'mid_range' },
          { make: true, zone: 'three_point' },
          { make: true, zone: 'corner_three' },
        ],
      })
      const lowCoverage = calcSpotShootingScore({
        shotsMade: 10, shotsTotal: 10,
        courtShots: shots,
      })
      assert.ok(highCoverage.score > lowCoverage.score,
        `High coverage ${highCoverage.score} should beat low coverage ${lowCoverage.score}`)
    })

    it('should return breakdown with correct structure', () => {
      const result = calcSpotShootingScore({ shotsMade: 3, shotsTotal: 5, courtShots: [] })
      assert.ok('hitRate' in result.breakdown)
      assert.ok('zoneCompletion' in result.breakdown)
      assert.ok('heatmapCoverage' in result.breakdown)
      assert.ok('zonesAttempted' in result.breakdown)
      assert.ok('zonesMade' in result.breakdown)
    })
  })

  describe('calcFreeThrowScore', () => {
    it('should return 0 for no shots', () => {
      const result = calcFreeThrowScore({ shotsMade: 0, shotsTotal: 0, courtShots: [] })
      assert.equal(result.score, 0)
      assert.ok(result.breakdown)
    })

    it('should give high score for perfect free throws with consistent arc', () => {
      const shots = Array.from({ length: 10 }, (_, i) => ({
        make: true,
        arcHeight: 0.15 + Math.random() * 0.005, // very consistent
        releasePointY: 0.35 + Math.random() * 0.005,
      }))
      const result = calcFreeThrowScore({ shotsMade: 10, shotsTotal: 10, courtShots: shots, maxCombo: 10 })
      assert.ok(result.score >= 75, `Expected >= 75 but got ${result.score}`)
      assert.equal(result.breakdown.hitRate, 100)
      assert.equal(result.breakdown.longestStreak, 10)
    })

    it('should penalize inconsistent arc height', () => {
      const consistent = Array.from({ length: 10 }, () => ({
        make: true, arcHeight: 0.15, releasePointY: 0.35,
      }))
      const inconsistent = Array.from({ length: 10 }, (_, i) => ({
        make: true, arcHeight: 0.1 + i * 0.03, releasePointY: 0.3 + i * 0.02,
      }))
      const c = calcFreeThrowScore({ shotsMade: 10, shotsTotal: 10, courtShots: consistent })
      const ic = calcFreeThrowScore({ shotsMade: 10, shotsTotal: 10, courtShots: inconsistent })
      assert.ok(c.score >= ic.score,
        `Consistent ${c.score} should >= inconsistent ${ic.score}`)
    })

    it('should value streak higher', () => {
      // 10 consecutive makes
      const allMakes = Array.from({ length: 10 }, () => ({ make: true, arcHeight: 0.15 }))
      // 10 makes but alternating (no streak)
      const alternating = Array.from({ length: 10 }, (_, i) => ({
        make: i % 2 === 0, arcHeight: 0.15,
      }))
      const streak = calcFreeThrowScore({ shotsMade: 10, shotsTotal: 10, courtShots: allMakes })
      const noStreak = calcFreeThrowScore({ shotsMade: 5, shotsTotal: 10, courtShots: alternating })
      assert.ok(streak.score > noStreak.score)
      assert.equal(streak.breakdown.longestStreak, 10)
      assert.equal(noStreak.breakdown.longestStreak, 1)
    })

    it('should return breakdown with correct structure', () => {
      const result = calcFreeThrowScore({ shotsMade: 5, shotsTotal: 10, courtShots: [] })
      assert.ok('hitRate' in result.breakdown)
      assert.ok('streak' in result.breakdown)
      assert.ok('consistency' in result.breakdown)
      assert.ok('longestStreak' in result.breakdown)
    })
  })
})
