export type AppNativeLivePusherOwnerKind = 'component-vm' | 'component-vm+page-meta'

export interface AppNativeLivePusherDiagnosticStatus {
  reason: string
  componentId: string
  ownerKind: AppNativeLivePusherOwnerKind
  hasOwnerPage: boolean
  hasOwnerMeta: boolean
  hasContext: boolean
  previewPending: boolean
  previewApiCalled: boolean
  previewFrameReady: boolean
  snapshotHung: boolean
  stateCode: number | string | null
  stateMessage: string
  errorMessage: string
  detail: string
  ts: number
}
