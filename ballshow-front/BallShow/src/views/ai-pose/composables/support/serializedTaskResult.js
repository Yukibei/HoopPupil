function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function hasOwn(payload, key) {
  return Object.prototype.hasOwnProperty.call(payload, key)
}

function hasSerializedPayload(payload) {
  return isObject(payload) && (
    hasOwn(payload, 'matchResult') ||
    hasOwn(payload, 'keyFramesJson') ||
    hasOwn(payload, 'stageAnalysisJson') ||
    hasOwn(payload, 'safetyDiagnosisJson')
  )
}

function normalizeStatus(payload) {
  const status = payload?.status
  return status == null ? '' : String(status).trim()
}

function parseJsonValue(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }

  if (typeof value !== 'string') {
    return value
  }

  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function pickParsedArray(primary, fallback) {
  const parsedPrimary = parseJsonValue(primary)
  if (Array.isArray(parsedPrimary)) {
    return parsedPrimary
  }

  const parsedFallback = parseJsonValue(fallback)
  return Array.isArray(parsedFallback) ? parsedFallback : null
}

function pickParsedObject(value) {
  const parsed = parseJsonValue(value)
  return isObject(parsed) ? parsed : null
}

export function hasCompletedSerializedTaskResult(payload) {
  if (!hasSerializedPayload(payload) || normalizeStatus(payload) !== '1') {
    return false
  }

  if (pickParsedObject(payload.matchResult)) {
    return true
  }

  return Boolean(
    pickParsedArray(payload.keyFrames, payload.keyFramesJson) ||
    pickParsedArray(payload.stageAnalyses, payload.stageAnalysisJson) ||
    pickParsedArray(payload.safetyDiagnoses, payload.safetyDiagnosisJson)
  )
}

export function inflateSerializedTaskPayload(payload) {
  if (!hasCompletedSerializedTaskResult(payload)) {
    return payload
  }

  const parsedMatchResult = pickParsedObject(payload.matchResult)
  const merged = parsedMatchResult ? { ...payload, ...parsedMatchResult } : { ...payload }
  const keyFrames = pickParsedArray(merged.keyFrames, payload.keyFramesJson)
  const stageAnalyses = pickParsedArray(merged.stageAnalyses, payload.stageAnalysisJson)
  const safetyDiagnoses = pickParsedArray(merged.safetyDiagnoses, payload.safetyDiagnosisJson)

  if (keyFrames) {
    merged.keyFrames = keyFrames
  }

  if (stageAnalyses) {
    merged.stageAnalyses = stageAnalyses
  }

  if (safetyDiagnoses) {
    merged.safetyDiagnoses = safetyDiagnoses
  }

  return merged
}
