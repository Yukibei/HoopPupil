export const CALL_NOTICE_DEDUPE_MS = 1200
const ACTIVE_CALL_STATUSES = ['calling', 'incoming', 'connecting', 'connected']

export function createCallId(seed = '') {
  const suffix = Math.random().toString(36).slice(2, 10)
  return `call-${seed || 'peer'}-${Date.now()}-${suffix}`
}

export function shouldShowCallNotice(lastNotice, message, now = Date.now(), windowMs = CALL_NOTICE_DEDUPE_MS) {
  const normalizedMessage = String(message || '').trim()
  if (!normalizedMessage) {
    return false
  }

  const previousMessage = String(lastNotice?.message || '').trim()
  const previousTime = Number(lastNotice?.time) || 0
  if (previousMessage !== normalizedMessage) {
    return true
  }

  return now - previousTime > windowMs
}

export function buildCallRecordRequest({
  targetId,
  type,
  statusBeforeFinish,
  duration,
  formatCallTime
} = {}) {
  if (!targetId) {
    return null
  }

  const label = type === 'video' ? '[视频通话]' : '[语音通话]'
  const content = statusBeforeFinish === 'connected' && duration > 0
    ? `${label} 通话时长 ${formatCallTime(duration)}`
    : `${label} 已取消`

  return {
    data: {
      receiverId: targetId,
      content,
      msgType: 1
    },
    options: {
      silentError: true,
      headers: {
        repeatSubmit: false,
        silentError: true
      }
    }
  }
}

export function shouldIgnoreDuplicateIncomingCall({
  incomingCallId,
  currentCallId,
  fromUserId,
  currentPeerId,
  currentStatus
} = {}) {
  if (!incomingCallId || !currentCallId) {
    return false
  }

  if (String(incomingCallId) !== String(currentCallId)) {
    return false
  }

  if (fromUserId !== undefined && currentPeerId !== undefined && String(fromUserId) !== String(currentPeerId)) {
    return false
  }

  return ACTIVE_CALL_STATUSES.includes(currentStatus)
}

export function shouldIgnoreMismatchedSignal(signalCallId, currentCallId) {
  if (!signalCallId || !currentCallId) {
    return false
  }
  return String(signalCallId) !== String(currentCallId)
}
