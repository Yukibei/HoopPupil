export interface AssistantSkill { name: string; label: string; description: string }
export interface AssistantMemory {
  memoryId?: number
  title: string
  content: string
  updateTime?: string
}
export interface ToolTrace {
  callId: string
  name: string
  label: string
  status: 'running' | 'interrupted' | 'done' | 'failed' | 'stopped' | 'confirmation_required' | 'rejected' | 'expired'
  summary?: string
  resultJson?: string
  durationMs?: number
  reportId?: number
  confirmationId?: string
  confirmationStatus?: 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'EXPIRED' | 'FAILED' | 'CANCELLED' | 'EXECUTED' | 'INTERRUPTED'
  confirmationExpiresAt?: string | number
  argumentsJson?: string
}
export interface PlayerEvidence {
  player?: { playerId: number; playerName: string; teamName?: string; dataSource?: string }
  season?: string
  capturedAt?: string | number
  source?: string
  statistics?: { games: number; avgPoints?: number; avgRebounds?: number; avgAssists?: number }
}
export interface PlayerInsight {
  reportId: number
  playerId: number
  season: string
  reportType: string
  status: string
  content?: string
  evidenceJson?: string
  aiModel?: string
  createTime?: string
  errorMsg?: string
}
export interface ApiData<T> { code: number; data: T; msg?: string }
export interface ReportPage { code: number; rows: PlayerInsight[]; total: number }
