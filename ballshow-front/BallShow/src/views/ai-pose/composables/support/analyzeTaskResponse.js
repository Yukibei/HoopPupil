import { hasCompletedSerializedTaskResult } from './serializedTaskResult.js'

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function hasOwn(payload, key) {
  return Object.prototype.hasOwnProperty.call(payload, key)
}

function hasTaskEnvelope(payload) {
  return isObject(payload) && (
    hasOwn(payload, 'matchResult') ||
    hasOwn(payload, 'keyFramesJson') ||
    hasOwn(payload, 'stageAnalysisJson') ||
    hasOwn(payload, 'safetyDiagnosisJson') ||
    (
      hasOwn(payload, 'status') &&
      (hasOwn(payload, 'taskId') || hasOwn(payload, 'taskType') || hasOwn(payload, 'sourceType'))
    )
  )
}

function hasDirectResultShape(payload) {
  if (!isObject(payload)) {
    return false
  }

  if (hasTaskEnvelope(payload)) {
    return hasCompletedSerializedTaskResult(payload)
  }

  const hasResultFields = (
    hasOwn(payload, 'keypoints') ||
    hasOwn(payload, 'keyFrames') ||
    hasOwn(payload, 'stageAnalyses') ||
    hasOwn(payload, 'techScore') ||
    hasOwn(payload, 'safetyScore') ||
    hasOwn(payload, 'finalScore') ||
    hasOwn(payload, 'videoDuration') ||
    hasOwn(payload, 'totalFrames')
  )

  return hasResultFields && hasOwn(payload, 'actionType')
}

export function resolveAnalyzeSubmitResponse(payload) {
  if (hasDirectResultShape(payload)) {
    return {
      mode: 'direct',
      result: payload
    }
  }

  const taskId = isObject(payload) ? payload.taskId : payload
  const normalizedTaskId = typeof taskId === 'string' ? taskId.trim() : taskId

  if (normalizedTaskId !== '' && normalizedTaskId !== null && normalizedTaskId !== undefined) {
    return {
      mode: 'async',
      taskId: normalizedTaskId
    }
  }

  throw new Error('姿态分析提交返回格式不正确')
}

export function isCompletedAnalyzeResult(payload) {
  return hasDirectResultShape(payload)
}
