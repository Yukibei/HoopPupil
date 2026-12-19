import type { Ref } from 'vue'

export interface BridgeDebugEventPayload {
  tag?: string
  payload?: unknown
  level?: 'log' | 'warn' | 'error'
  ts?: number
}

export interface LiveTrainingBridgeDebugRefs {
  lastTag: Ref<string>
  lastMethod: Ref<string>
  lastUrl: Ref<string>
  candidateCount: Ref<number>
  fetchOk: Ref<boolean>
  fetchLabel: Ref<string>
  fetchBytes: Ref<number>
  lastFailure: Ref<string>
  lastPayloadPreview: Ref<string>
  lastUpdatedAt: Ref<number>
}

const isBridgeDebugRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

const readBridgeDebugString = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

const readBridgeDebugNumber = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0

const serializeBridgeDebugPayload = (value: unknown) => {
  if (value == null) {
    return ''
  }
  if (typeof value === 'string') {
    return value
  }
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

export const applyBridgeDebugEvent = (
  refs: LiveTrainingBridgeDebugRefs,
  event: BridgeDebugEventPayload
) => {
  const tag = readBridgeDebugString(event?.tag)
  if (!tag) {
    return
  }

  const payload = isBridgeDebugRecord(event?.payload) ? event.payload : null
  refs.lastTag.value = tag
  refs.lastUpdatedAt.value = readBridgeDebugNumber(event?.ts) || Date.now()
  refs.lastPayloadPreview.value = serializeBridgeDebugPayload(event?.payload).slice(0, 220)

  if (tag === 'detector:model:candidates' && payload) {
    refs.candidateCount.value = readBridgeDebugNumber(payload.count)
  }

  if ((tag === 'detector:model:try' || tag === 'detector:model:try-ok' || tag === 'detector:model:try-failed') && payload) {
    refs.lastMethod.value = readBridgeDebugString(payload.method)
    refs.lastUrl.value = readBridgeDebugString(payload.url)
  }

  if (tag === 'detector:model:fetch-ok' && payload) {
    refs.fetchOk.value = true
    refs.fetchLabel.value = readBridgeDebugString(payload.label) || readBridgeDebugString(payload.sourceUrl)
    refs.fetchBytes.value = readBridgeDebugNumber(payload.bytes) || readBridgeDebugNumber(payload.byteLength)
    refs.lastFailure.value = ''
  }

  if (tag === 'detector:model:try-failed' && payload) {
    const method = readBridgeDebugString(payload.method)
    const label = readBridgeDebugString(payload.label)
    const message = readBridgeDebugString(payload.message)
    refs.lastFailure.value = [label || method, message].filter(Boolean).join(' · ')
  }

  if (tag === 'detector:create:cpu-ok' || tag === 'detect:replay-on-detector-ready') {
    refs.lastFailure.value = ''
  }

  if ((tag === 'detector:error' || tag === 'detect:error') && payload) {
    refs.lastFailure.value = readBridgeDebugString(payload.message) || serializeBridgeDebugPayload(payload)
  }
}
