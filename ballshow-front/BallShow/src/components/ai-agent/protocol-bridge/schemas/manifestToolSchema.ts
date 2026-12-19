export type ToolActionType =
  | 'navigate'
  | 'highlight'
  | 'scroll'
  | 'upload'
  | 'trigger'
  | 'set_form_value'
  | 'read_summary'
  | 'external_mcp'

export type ToolSource =
  | 'manifest'
  | 'mcp'
  | 'openai-tools'
  | 'anthropic-tools'

export type TrustLevel = 'trusted' | 'sandboxed' | 'untrusted'

export type PermissionLevel = 'safe' | 'confirm' | 'dangerous'

export type RiskLevel = 'low' | 'medium' | 'high'

export type ToolResultStatus = 'ok' | 'failed' | 'blocked'

export type ToolFailureType =
  | 'schema'
  | 'permission'
  | 'execution'
  | 'import'
  | 'unknown'

export interface MinimalManifestToolSchema {
  name: string
  description: string
  pageId: string
  pageKey: string
  capabilityId: string
  actionType: ToolActionType
  inputSchema: Record<string, unknown>
  outputSchema?: Record<string, unknown>
  permissionLevel: PermissionLevel
  riskLevel: RiskLevel
  source: ToolSource
  trustLevel: TrustLevel
  route?: string
}

export interface ManifestToToolFieldMapping {
  manifestField:
    | 'pageKey'
    | 'route'
    | 'description'
    | 'inputSchema'
    | 'outputSchema'
    | 'riskLevel'
    | 'requiresConfirm'
  toolField:
    | 'pageId'
    | 'pageKey'
    | 'capabilityId'
    | 'route'
    | 'description'
    | 'inputSchema'
    | 'outputSchema'
    | 'riskLevel'
    | 'permissionLevel'
  required: boolean
}

export interface ToolAuditEventBase {
  auditId: string
  toolName: string
  protocol: ToolSource | 'internal'
  source: ToolSource
  trustLevel: TrustLevel
  permissionLevel: PermissionLevel
  resultStatus: ToolResultStatus
  riskLevel: RiskLevel
  timestamp: number
  durationMs: number
  failureType?: ToolFailureType
}
