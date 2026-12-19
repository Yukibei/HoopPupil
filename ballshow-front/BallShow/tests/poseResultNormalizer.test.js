import assert from 'node:assert/strict'

import { normalizeVideoResultPayload } from '../src/views/ai-pose/composables/poseResultNormalizer.js'

function buildKeypoints() {
  return [
    'nose', 'left_eye', 'right_eye', 'left_ear', 'right_ear',
    'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
    'left_wrist', 'right_wrist', 'left_hip', 'right_hip',
    'left_knee', 'right_knee', 'left_ankle', 'right_ankle'
  ].map((name, idx) => ({
    name,
    x: 0.1 + idx * 0.01,
    y: 0.2 + idx * 0.01,
    confidence: 0.95
  }))
}

const payload = {
  actionType: 'shoot',
  actionLabel: '投篮',
  techScore: 41.7,
  safetyScore: 60.0,
  finalScore: 49.0,
  costMs: 1234,
  keyFrames: [
    {
      frameIndex: 8,
      timestampSec: 0.267,
      keypointsJson: JSON.stringify(buildKeypoints())
    }
  ]
}

const normalized = normalizeVideoResultPayload(payload)

assert.equal(normalized.actionScore, 49)
assert.equal(normalized.techScore, 41.7)
assert.equal(normalized.safetyScore, 60)
assert.equal(normalized.finalScore, 49)
assert.equal(normalized.keyFrames.length, 1)
assert.equal(normalized.keyFrames[0].keypoints.length, 17)
assert.equal(normalized.keypoints.length, 17)

const normalizedFromSerializedTask = normalizeVideoResultPayload({
  taskId: 88,
  status: '1',
  taskType: 'video',
  matchResult: JSON.stringify({
    actionType: 'layup',
    actionLabel: '上篮',
    keyFrames: [
      {
        frameIndex: 6,
        keypointsJson: JSON.stringify(buildKeypoints())
      }
    ],
    stageAnalyses: [
      { stageName: '收球终结', stageIndex: 2 }
    ]
  })
})

assert.equal(normalizedFromSerializedTask.actionType, 'layup')
assert.equal(normalizedFromSerializedTask.actionLabel, '上篮')
assert.equal(normalizedFromSerializedTask.keyFrames.length, 1)
assert.equal(normalizedFromSerializedTask.keyFrames[0].keypoints.length, 17)
assert.equal(normalizedFromSerializedTask.stageAnalyses[0].stageName, '收球终结')

const normalizedFromSerializedColumns = normalizeVideoResultPayload({
  taskId: 89,
  status: '1',
  taskType: 'video',
  actionType: 'shoot',
  actionLabel: '投篮',
  keyFramesJson: JSON.stringify([
    {
      frameIndex: 9,
      keypointsJson: JSON.stringify(buildKeypoints())
    }
  ]),
  stageAnalysisJson: JSON.stringify([
    { stageName: '出手终结', stageIndex: 3 }
  ]),
  safetyDiagnosisJson: JSON.stringify([
    { jointName: 'right_knee', currentAngle: 88, safeRange: [70, 120] }
  ])
})

assert.equal(normalizedFromSerializedColumns.actionType, 'shoot')
assert.equal(normalizedFromSerializedColumns.keyFrames.length, 1)
assert.equal(normalizedFromSerializedColumns.keyFrames[0].keypoints.length, 17)
assert.equal(normalizedFromSerializedColumns.stageAnalyses[0].stageName, '出手终结')
assert.equal(normalizedFromSerializedColumns.safetyDiagnoses[0].jointName, 'right_knee')

const jointEvidencePreferred = normalizeVideoResultPayload({
  actionType: 'dribble',
  actionLabel: '运球',
  jointEvidence: {
    finalAction: 'layup',
    finalLabel: '上篮'
  }
})

assert.equal(jointEvidencePreferred.actionType, 'layup')
assert.equal(jointEvidencePreferred.actionLabel, '上篮')

const finishStagePreferred = normalizeVideoResultPayload({
  actionType: 'dribble',
  actionLabel: '运球',
  actionCandidates: [
    { actionType: 'dribble', actionLabel: '运球', score: 0.91 },
    { actionType: 'layup', actionLabel: '上篮', score: 0.66 }
  ],
  stageAnalyses: [
    { stageName: '运球推进', stageIndex: 1 },
    { stageName: '近筐上篮终结', stageIndex: 2 }
  ]
})

assert.equal(finishStagePreferred.actionType, 'layup')
assert.equal(finishStagePreferred.actionLabel, '上篮')
