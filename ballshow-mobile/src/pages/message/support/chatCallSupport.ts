export const CALL_NOTICE_DEDUPE_MS = 1200

const ACTIVE_CALL_STATUSES = ['calling', 'incoming', 'connecting', 'connected']

export interface CallRecordPayload {
  receiverId: string
  content: string
  msgType: number
}

interface BuildCallRecordPayloadOptions {
  targetId?: string
  type?: 'voice' | 'video'
  statusBeforeFinish?: string
  duration?: number
  formatCallTime: (seconds: number) => string
}

export function createCallId(seed = '') {
  const suffix = Math.random().toString(36).slice(2, 10)
  return `call-${seed || 'peer'}-${Date.now()}-${suffix}`
}

export function shouldShowCallNotice(
  lastNotice: { message: string; time: number },
  message: string,
  now = Date.now(),
  windowMs = CALL_NOTICE_DEDUPE_MS
) {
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

export function buildCallRecordPayload({
  targetId,
  type,
  statusBeforeFinish,
  duration,
  formatCallTime
}: BuildCallRecordPayloadOptions): CallRecordPayload | null {
  if (!targetId) {
    return null
  }

  const label = type === 'video' ? '[视频通话]' : '[语音通话]'
  const numericDuration = Number(duration) || 0
  const hasConnected = statusBeforeFinish === 'connected' || numericDuration > 0
  const content =
    hasConnected
      ? `${label} 通话时长 ${formatCallTime(numericDuration)}`
      : `${label} 未接通`

  return {
    receiverId: targetId,
    content,
    msgType: 1
  }
}

export function shouldIgnoreDuplicateIncomingCall(options: {
  incomingCallId?: string
  currentCallId?: string
  fromUserId?: string
  currentPeerId?: string
  currentStatus?: string
}) {
  const { incomingCallId, currentCallId, fromUserId, currentPeerId, currentStatus } = options

  if (!incomingCallId || !currentCallId) {
    return false
  }

  if (String(incomingCallId) !== String(currentCallId)) {
    return false
  }

  if (fromUserId !== undefined && currentPeerId !== undefined && String(fromUserId) !== String(currentPeerId)) {
    return false
  }

  return ACTIVE_CALL_STATUSES.includes(String(currentStatus || ''))
}

export function shouldIgnoreMismatchedSignal(signalCallId?: string, currentCallId?: string) {
  if (!signalCallId || !currentCallId) {
    return false
  }

  return String(signalCallId) !== String(currentCallId)
}
