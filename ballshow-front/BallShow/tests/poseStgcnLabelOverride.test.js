import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveStgcnPrimaryResult } from '../src/views/ai-pose/pages/stgcn/stgcnResultSupport.js'

test('stgcn video result should prefer joint evidence label over raw ntu mapping', () => {
  const primary = resolveStgcnPrimaryResult({
    action_label: '挥手',
    action_type: 'defend',
    confidence: 0.16,
    action_candidates: [
      { action_type: 'layup', action_label: '上篮', score: 84.6 },
      { action_type: 'shoot', action_label: '投篮', score: 71.4 }
    ],
    joint_evidence: {
      final_action: 'layup',
      final_label: '上篮',
      pose_score: 81.2
    }
  })

  assert.equal(primary.actionLabel, '上篮')
  assert.equal(primary.actionType, 'layup')
  assert.equal(primary.confidence, 84.6)
  assert.equal(primary.source, 'joint_evidence')
})

test('stgcn result should fall back to raw stgcn label when no video override exists', () => {
  const primary = resolveStgcnPrimaryResult({
    actionLabel: '投篮',
    actionType: 'shoot',
    confidence: 0.63
  })

  assert.equal(primary.actionLabel, '投篮')
  assert.equal(primary.actionType, 'shoot')
  assert.equal(primary.confidence, 0.63)
  assert.equal(primary.source, 'stgcn')
})
