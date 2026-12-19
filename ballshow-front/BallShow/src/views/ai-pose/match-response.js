function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function hasDirectResultShape(payload) {
  if (!isObject(payload)) {
    return false
  }
  return (
    Object.prototype.hasOwnProperty.call(payload, 'topMatches') ||
    Object.prototype.hasOwnProperty.call(payload, 'userKeypoints')
  )
}

export function resolveMatchSubmitResponse(payload) {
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

  throw new Error('姿态匹配提交返回格式不正确')
}

export function isCompletedMatchResult(payload) {
  return hasDirectResultShape(payload)
}
