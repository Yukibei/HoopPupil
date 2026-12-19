import { adaptInputSchemaToJsonSchema } from '../schemas/jsonSchemaAdapter.js'
import {
  DANGEROUS_ACTION_KEYWORDS,
  PERMISSION_LEVELS,
  RISK_LEVELS,
  TOOL_ACTION_TYPES,
  TOOL_FAILURE_TYPES,
  TOOL_PROTOCOLS,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES,
  TRUST_LEVELS,
  buildAuditEventSkeleton
} from '../schemas/protocolConstants.js'

const ELEMENT_ROLE_TO_ACTION = Object.freeze({
  button: TOOL_ACTION_TYPES.TRIGGER,
  form: TOOL_ACTION_TYPES.SET_FORM_VALUE,
  input: TOOL_ACTION_TYPES.SET_FORM_VALUE,
  select: TOOL_ACTION_TYPES.SET_FORM_VALUE,
  tabs: TOOL_ACTION_TYPES.SET_FORM_VALUE,
  upload: TOOL_ACTION_TYPES.UPLOAD,
  dropzone: TOOL_ACTION_TYPES.UPLOAD,
  file: TOOL_ACTION_TYPES.UPLOAD,
  result: TOOL_ACTION_TYPES.READ_SUMMARY,
  list: TOOL_ACTION_TYPES.READ_SUMMARY,
  display: TOOL_ACTION_TYPES.READ_SUMMARY,
  table: TOOL_ACTION_TYPES.READ_SUMMARY,
  chart: TOOL_ACTION_TYPES.READ_SUMMARY
})

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}
function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : ''
}
function slugify(value, fallback = 'tool') {
  const slug = normalizeText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return slug || fallback
}
function normalizeRiskLevel(value) {
  const risk = normalizeText(value).toLowerCase()
  return Object.values(RISK_LEVELS).includes(risk) ? risk : RISK_LEVELS.LOW
}
function containsDangerKeyword(...values) {
  const text = values
    .map((value) => normalizeText(value).toLowerCase())
    .filter(Boolean)
    .join(' ')
  return DANGEROUS_ACTION_KEYWORDS.some((keyword) => text.includes(keyword))
}
function createExportError(options) {
  const { path, reason, message, pageKey = '', capabilityId = '', toolName = '' } = options
  return { path, reason, message, pageKey, capabilityId, toolName }
}
function resolvePermissionLevel({ actionType, riskLevel, requiresConfirm, name, description }) {
  if (riskLevel === RISK_LEVELS.HIGH) return PERMISSION_LEVELS.DANGEROUS
  if (
    requiresConfirm ||
    riskLevel === RISK_LEVELS.MEDIUM ||
    actionType === TOOL_ACTION_TYPES.UPLOAD ||
    containsDangerKeyword(name, description)
  ) {
    return PERMISSION_LEVELS.CONFIRM
  }
  return PERMISSION_LEVELS.SAFE
}
function normalizeRouteQuery(routeQuery) {
  if (!isPlainObject(routeQuery)) return undefined
  return Object.fromEntries(
    Object.entries(routeQuery).map(([key, value]) => [key, String(value)])
  )
}
function buildToolName(pageKey, actionType, suffix = '') {
  return [
    'manifest',
    slugify(pageKey, 'page'),
    slugify(actionType, 'action'),
    slugify(suffix, '')
  ].filter(Boolean).join('_')
}
function inferElementActionType(element = {}) {
  const role = normalizeText(element.role).toLowerCase()
  return ELEMENT_ROLE_TO_ACTION[role] || TOOL_ACTION_TYPES.HIGHLIGHT
}
function inferCapabilityActionType(capability = {}) {
  const fields = [
    ...(capability.inputSchema?.required || []),
    ...(capability.inputSchema?.optional || [])
  ].map((field) => normalizeText(field).toLowerCase())

  if (fields.some((field) => /image|video|file|asset/.test(field))) {
    return TOOL_ACTION_TYPES.UPLOAD
  }
  if (containsDangerKeyword(capability.capabilityKey, capability.description)) {
    return TOOL_ACTION_TYPES.TRIGGER
  }
  return TOOL_ACTION_TYPES.NAVIGATE
}
function baseToolFromRecord(record, actionType, options = {}) {
  const pageKey = normalizeText(record.pageKey || record.parentPageKey)
  const capabilityId = normalizeText(options.capabilityId || record.capabilityKey || pageKey)
  const description = normalizeText(options.description || record.description || record.title)
  const riskLevel = normalizeRiskLevel(record.riskLevel)
  const name = options.name || buildToolName(pageKey, actionType, options.nameSuffix)

  return {
    name,
    description,
    pageId: normalizeText(record.parentPageKey || pageKey),
    pageKey,
    capabilityId,
    actionType,
    inputSchema: adaptInputSchemaToJsonSchema(record.inputSchema || {}),
    outputSchema: isPlainObject(record.outputSchema) ? { ...record.outputSchema } : { fields: [] },
    permissionLevel: resolvePermissionLevel({
      actionType,
      riskLevel,
      requiresConfirm: record.requiresConfirm,
      name,
      description
    }),
    riskLevel,
    source: TOOL_SOURCES.MANIFEST,
    trustLevel: TRUST_LEVELS.TRUSTED,
    route: normalizeText(record.route),
    routeQuery: normalizeRouteQuery(record.routeQuery),
    metadata: {
      sourceKind: options.sourceKind || 'manifest',
      title: normalizeText(record.title),
      intentTags: Array.isArray(record.intentTags) ? [...record.intentTags] : []
    }
  }
}
function assertRequiredToolFields(tool) {
  const requiredFields = ['name', 'description', 'pageKey', 'pageId', 'capabilityId', 'route']
  for (const field of requiredFields) {
    if (!normalizeText(tool[field])) {
      throw createExportError({
        path: `$.${field}`,
        reason: 'required',
        message: `缺少必填字段: ${field}`,
        pageKey: tool.pageKey,
        capabilityId: tool.capabilityId,
        toolName: tool.name
      })
    }
  }
}
function pushUniqueTool(tool, tools, errors, seenNames) {
  if (seenNames.has(tool.name)) {
    errors.push(createExportError({
      path: '$.name',
      reason: 'duplicate_tool_name',
      message: `重复工具名: ${tool.name}`,
      pageKey: tool.pageKey,
      capabilityId: tool.capabilityId,
      toolName: tool.name
    }))
    return
  }
  seenNames.add(tool.name)
  tools.push(tool)
}
export function createManifestTool(record, actionType, options = {}) {
  const tool = baseToolFromRecord(record, actionType, options)
  assertRequiredToolFields(tool)
  return tool
}
function exportSingleManifest(manifest, tools, errors, seenNames) {
  const pageKey = normalizeText(manifest?.pageKey)
  try {
    const mainTool = createManifestTool(manifest, TOOL_ACTION_TYPES.NAVIGATE, {
      sourceKind: 'manifest',
      capabilityId: pageKey
    })
    pushUniqueTool(mainTool, tools, errors, seenNames)
    const elements = isPlainObject(manifest.elements) ? manifest.elements : {}
    for (const [elementKey, element] of Object.entries(elements)) {
      const actionType = inferElementActionType(element)
      const label = normalizeText(element?.label || elementKey)
      const tool = createManifestTool(manifest, actionType, {
        sourceKind: 'manifest-element',
        capabilityId: `${pageKey}:${elementKey}`,
        nameSuffix: elementKey,
        description: `${manifest.description}：${label}`
      })
      tool.targetKey = elementKey
      tool.elementRole = normalizeText(element?.role)
      pushUniqueTool(tool, tools, errors, seenNames)
    }
  } catch (error) {
    errors.push(error?.reason ? error : createExportError({
      path: '$',
      reason: 'export_failed',
      message: error?.message || 'manifest 导出失败',
      pageKey
    }))
  }
}
function exportSingleCapability(capability, tools, errors, seenNames) {
  try {
    const actionType = inferCapabilityActionType(capability)
    const tool = createManifestTool(capability, actionType, {
      sourceKind: 'static-capability',
      capabilityId: capability.capabilityKey,
      nameSuffix: capability.capabilityKey
    })
    pushUniqueTool(tool, tools, errors, seenNames)
  } catch (error) {
    errors.push(error?.reason ? error : createExportError({
      path: '$',
      reason: 'export_failed',
      message: error?.message || 'capability 导出失败',
      pageKey: normalizeText(capability?.pageKey),
      capabilityId: normalizeText(capability?.capabilityKey)
    }))
  }
}
export function exportManifestTools({ manifests = [], capabilities = [] } = {}) {
  const tools = []
  const errors = []
  const seenNames = new Set()
  for (const manifest of manifests) {
    exportSingleManifest(manifest, tools, errors, seenNames)
  }
  for (const capability of capabilities) {
    exportSingleCapability(capability, tools, errors, seenNames)
  }
  return { tools, errors }
}
export function validateExportedManifestToolCall({
  toolName,
  tools = [],
  auditBuffer = [],
  protocol = TOOL_PROTOCOLS.INTERNAL,
  timestamp = Date.now()
} = {}) {
  const name = normalizeText(toolName)
  const tool = tools.find((item) => item.name === name) || null
  if (tool) return { ok: true, status: TOOL_RESULT_STATUSES.OK, tool, errors: [] }

  const error = createExportError({
    path: '$.name',
    reason: 'unauthorized_tool',
    message: '工具未在当前 manifest 导出清单中授权',
    toolName: name
  })
  const auditEvent = {
    ...buildAuditEventSkeleton({
      auditId: `manifest-export-${timestamp}-${auditBuffer.length + 1}`,
      toolName: name,
      protocol,
      source: TOOL_SOURCES.MANIFEST,
      permissionLevel: PERMISSION_LEVELS.CONFIRM,
      resultStatus: TOOL_RESULT_STATUSES.BLOCKED,
      riskLevel: RISK_LEVELS.HIGH,
      timestamp,
      durationMs: 0
    }),
    failureType: TOOL_FAILURE_TYPES.PERMISSION,
    message: error.message
  }
  auditBuffer.push(auditEvent)

  return {
    ok: false,
    status: TOOL_RESULT_STATUSES.BLOCKED,
    errors: [error],
    auditEvent
  }
}
