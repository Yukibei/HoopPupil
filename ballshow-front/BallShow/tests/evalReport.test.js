import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateSingle, summarizeReports } from '../eval/eval-report.js'

describe('eval-report', () => {
  describe('evaluateSingle', () => {
    it('should pass when all checks meet tolerances', () => {
      const annotation = {
        id: 'test_01',
        mode: 'free_throw',
        conditions: { camera: 'fixed' },
        expected: {
          hoop_detected: true,
          total_shots: 5,
          shots: [
            { seq: 1, result: 'make', zone: 'paint', timestamp_sec: 3 },
            { seq: 2, result: 'miss', zone: 'paint', timestamp_sec: 8 },
            { seq: 3, result: 'make', zone: 'paint', timestamp_sec: 13 },
            { seq: 4, result: 'make', zone: 'paint', timestamp_sec: 18 },
            { seq: 5, result: 'miss', zone: 'paint', timestamp_sec: 23 },
          ],
        },
        tolerances: {
          shot_count_delta: 1,
          result_accuracy_min: 0.6,
          zone_accuracy_min: 0.5,
          hoop_detect_required: true,
        },
      }
      const runResult = {
        hoop_detected: true,
        total_shots: 5,
        shots: [
          { result: 'make', zone: 'paint', timestamp_sec: 3.2 },
          { result: 'miss', zone: 'paint', timestamp_sec: 8.1 },
          { result: 'make', zone: 'paint', timestamp_sec: 12.8 },
          { result: 'make', zone: 'paint', timestamp_sec: 18.3 },
          { result: 'make', zone: 'paint', timestamp_sec: 23.1 },
        ],
      }
      const report = evaluateSingle(annotation, runResult)
      assert.equal(report.pass, true)
      assert.equal(report.checks.hoop_detected.pass, true)
      assert.equal(report.checks.shot_count.pass, true)
      assert.ok(report.checks.result_accuracy.accuracy >= 0.6)
    })

    it('should fail when hoop not detected but required', () => {
      const annotation = {
        id: 'test_02',
        mode: 'spot_shooting',
        expected: { hoop_detected: true, total_shots: 3, shots: [] },
        tolerances: { hoop_detect_required: true, shot_count_delta: 2 },
      }
      const runResult = { hoop_detected: false, total_shots: 0, shots: [] }
      const report = evaluateSingle(annotation, runResult)
      assert.equal(report.pass, false)
      assert.equal(report.checks.hoop_detected.pass, false)
    })

    it('should fail when shot count is way off', () => {
      const annotation = {
        id: 'test_03',
        mode: 'free_throw',
        expected: { total_shots: 10, shots: [] },
        tolerances: { shot_count_delta: 1 },
      }
      const report = evaluateSingle(annotation, { total_shots: 3, shots: [] })
      assert.equal(report.pass, false)
      assert.equal(report.checks.shot_count.pass, false)
    })

    it('should correctly align shots by timestamp', () => {
      const annotation = {
        id: 'test_04',
        mode: 'free_throw',
        expected: {
          total_shots: 3,
          shots: [
            { seq: 1, result: 'make', timestamp_sec: 5 },
            { seq: 2, result: 'miss', timestamp_sec: 10 },
            { seq: 3, result: 'make', timestamp_sec: 15 },
          ],
        },
        tolerances: { shot_count_delta: 1, result_accuracy_min: 0.5 },
      }
      const runResult = {
        total_shots: 3,
        shots: [
          { result: 'make', timestamp_sec: 5.5 },
          { result: 'make', timestamp_sec: 10.2 }, // wrong: expected miss
          { result: 'make', timestamp_sec: 15.1 },
        ],
      }
      const report = evaluateSingle(annotation, runResult)
      // 2 out of 3 correct = 0.67
      assert.equal(report.checks.result_accuracy.correct, 2)
      assert.equal(report.checks.result_accuracy.total, 3)
    })
  })

  describe('summarizeReports', () => {
    it('should aggregate multiple reports', () => {
      const reports = [
        { id: 'a', mode: 'free_throw', pass: true, checks: { result_accuracy: { accuracy: 0.9 } } },
        { id: 'b', mode: 'free_throw', pass: false, checks: { result_accuracy: { accuracy: 0.5 } } },
        { id: 'c', mode: 'spot_shooting', pass: true, checks: { result_accuracy: { accuracy: 0.8 } } },
      ]
      const summary = summarizeReports(reports)
      assert.equal(summary.total, 3)
      assert.equal(summary.passed, 2)
      assert.equal(summary.failed, 1)
      assert.ok(summary.passRate > 0.6)
      assert.equal(summary.byMode.free_throw.total, 2)
      assert.equal(summary.byMode.free_throw.passed, 1)
      assert.equal(summary.byMode.spot_shooting.total, 1)
    })
  })
})
