export type TrainingShellRelayChannel = 'host-event' | 'command' | 'overlay'

export interface TrainingShellRelayMessage {
  seq: number
  eventName?: string
  payload?: Record<string, unknown>
  ts: number
}

const RELAY_KEY_PREFIX = 'live-training-shell-relay'

const buildTrainingShellRelayKey = (sessionId: string, channel: TrainingShellRelayChannel) => (
  `${RELAY_KEY_PREFIX}:${sessionId || 'default'}:${channel}`
)

export const buildTrainingShellRelayToken = (message: TrainingShellRelayMessage | null | undefined) => (
  message ? `${message.seq}:${message.eventName || ''}:${message.ts}` : ''
)

export const writeTrainingShellRelayMessage = (
  sessionId: string,
  channel: TrainingShellRelayChannel,
  message: TrainingShellRelayMessage
) => {
  try {
    uni.setStorageSync(buildTrainingShellRelayKey(sessionId, channel), JSON.stringify(message))
    return true
  } catch {
    return false
  }
}

export const readTrainingShellRelayMessage = (
  sessionId: string,
  channel: TrainingShellRelayChannel
): TrainingShellRelayMessage | null => {
  try {
    const raw = uni.getStorageSync(buildTrainingShellRelayKey(sessionId, channel))
    if (!raw) return null
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!parsed || typeof parsed !== 'object') return null
    const seq = Number((parsed as { seq?: unknown }).seq)
    const ts = Number((parsed as { ts?: unknown }).ts)
    if (!Number.isFinite(seq) || !Number.isFinite(ts)) return null
    return {
      seq,
      ts,
      eventName: typeof (parsed as { eventName?: unknown }).eventName === 'string'
        ? (parsed as { eventName: string }).eventName
        : undefined,
      payload: (parsed as { payload?: unknown }).payload && typeof (parsed as { payload?: unknown }).payload === 'object'
        ? (parsed as { payload: Record<string, unknown> }).payload
        : undefined
    }
  } catch {
    return null
  }
}

export const removeTrainingShellRelayMessages = (sessionId: string) => {
  ;(['host-event', 'command', 'overlay'] as TrainingShellRelayChannel[]).forEach((channel) => {
    try {
      uni.removeStorageSync(buildTrainingShellRelayKey(sessionId, channel))
    } catch {}
  })
}
