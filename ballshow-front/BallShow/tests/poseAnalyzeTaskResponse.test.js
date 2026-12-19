import assert from 'node:assert/strict'

import { isCompletedAnalyzeResult, resolveAnalyzeSubmitResponse } from '../src/views/ai-pose/composables/support/analyzeTaskResponse.js'

const directVideoResult = {
  taskId: 18,
  actionType: 'layup',
  actionLabel: '上篮',
  keyFrames: [{ frameIndex: 6 }]
}

const serializedCompletedTask = {
  taskId: 52,
  status: '1',
  taskType: 'video',
  matchResult: JSON.stringify({
    actionType: 'layup',
    actionLabel: '上篮',
    keyFrames: [{ frameIndex: 12 }]
  })
}

assert.deepEqual(resolveAnalyzeSubmitResponse(directVideoResult), {
  mode: 'direct',
  result: directVideoResult
})

assert.deepEqual(resolveAnalyzeSubmitResponse(serializedCompletedTask), {
  mode: 'direct',
  result: serializedCompletedTask
})

assert.deepEqual(resolveAnalyzeSubmitResponse(28), {
  mode: 'async',
  taskId: 28
})

assert.deepEqual(resolveAnalyzeSubmitResponse({ taskId: 36 }), {
  mode: 'async',
  taskId: 36
})

assert.equal(isCompletedAnalyzeResult({ actionType: 'shoot', keypoints: [] }), true)
assert.equal(isCompletedAnalyzeResult({ actionType: 'shoot', stageAnalyses: [] }), true)
assert.equal(isCompletedAnalyzeResult({ actionType: 'layup', keyFrames: [] }), true)
assert.equal(isCompletedAnalyzeResult(serializedCompletedTask), true)
assert.equal(isCompletedAnalyzeResult({ taskId: 12, status: '1', actionType: 'shoot', videoDuration: 1.2 }), false)
assert.equal(isCompletedAnalyzeResult({ taskId: 9, status: '0' }), false)

assert.throws(
  () => resolveAnalyzeSubmitResponse({ actionType: 'shoot' }),
  /姿态分析提交返回格式不正确/
)

console.log('poseAnalyzeTaskResponse tests passed')
