import { reactive } from 'vue'

export interface AppNvueTrainingShellStatusPayload {
  reason?: string
  phase?: string
  detail?: string
  errorMessage?: string
  devicePosition?: string
  snapshotCount?: number
  lastSnapshotPath?: string
  ts?: number
}

export const appNvueTrainingShellSessionState = reactive({
  active: false,
  sessionId: '',
  phase: 'idle',
  detail: '',
  errorMessage: '',
  devicePosition: 'front',
  snapshotCount: 0,
  lastSnapshotPath: '',
  lastUpdatedAt: 0
})

export const beginAppNvueTrainingShellSession = (sessionId: string, detail = '') => {
  appNvueTrainingShellSessionState.active = true
  appNvueTrainingShellSessionState.sessionId = sessionId
  appNvueTrainingShellSessionState.phase = 'opening'
  appNvueTrainingShellSessionState.detail = detail
  appNvueTrainingShellSessionState.errorMessage = ''
  appNvueTrainingShellSessionState.snapshotCount = 0
  appNvueTrainingShellSessionState.lastSnapshotPath = ''
  appNvueTrainingShellSessionState.lastUpdatedAt = Date.now()
}

export const updateAppNvueTrainingShellSession = (payload: AppNvueTrainingShellStatusPayload | null | undefined) => {
  if (!payload) {
    return
  }
  if (typeof payload.phase === 'string' && payload.phase.trim()) {
    appNvueTrainingShellSessionState.phase = payload.phase.trim()
  }
  if (typeof payload.detail === 'string') {
    appNvueTrainingShellSessionState.detail = payload.detail
  }
  if (typeof payload.errorMessage === 'string') {
    appNvueTrainingShellSessionState.errorMessage = payload.errorMessage
  }
  if (typeof payload.devicePosition === 'string' && payload.devicePosition.trim()) {
    appNvueTrainingShellSessionState.devicePosition = payload.devicePosition.trim()
  }
  if (typeof payload.snapshotCount === 'number' && Number.isFinite(payload.snapshotCount)) {
    appNvueTrainingShellSessionState.snapshotCount = payload.snapshotCount
  }
  if (typeof payload.lastSnapshotPath === 'string') {
    appNvueTrainingShellSessionState.lastSnapshotPath = payload.lastSnapshotPath
  }
  appNvueTrainingShellSessionState.lastUpdatedAt = payload.ts || Date.now()
}

export const endAppNvueTrainingShellSession = (detail = '', errorMessage = '') => {
  appNvueTrainingShellSessionState.active = false
  appNvueTrainingShellSessionState.phase = errorMessage ? 'error' : 'closed'
  appNvueTrainingShellSessionState.detail = detail
  appNvueTrainingShellSessionState.errorMessage = errorMessage
  appNvueTrainingShellSessionState.lastUpdatedAt = Date.now()
}

export const isAppNvueTrainingShellSessionActive = () => appNvueTrainingShellSessionState.active
