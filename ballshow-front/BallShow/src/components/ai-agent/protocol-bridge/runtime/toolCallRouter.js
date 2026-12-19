import { evaluatePermissionDecision } from './permissionLayer.js'
import { evaluateRegistryRequestDryRun } from './protocolBridgeRegistry.js'
import {
  makeBlockedBridgeResult,
  makeFailedBridgeResult,
  makeOkBridgeResult
} from './toolResultFactory.js'
import {
  createMemoryAuditSink,
  recordToolAuditEvent
} from './toolAuditLogger.js'
import {
  TOOL_FAILURE_TYPES,
  TOOL_PROTOCOLS,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES
} from '../schemas/protocolConstants.js'

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function createBridgeError({ path, reason, message, toolName = '' }) {
  return { path, reason, message, toolName }
}

function parseArguments(rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') return { ok: true, value: {} }
  if (isPlainObject(rawValue)) return { ok: true, value: rawValue }
  if (typeof rawValue !== 'string') {
    return {
      ok: false,
      error: createBridgeError({ path: '$.arguments', reason: 'invalid_arguments', message: '工具参数必须是对象或 JSON 字符串' })
    }
  }

  try {
    const parsed = JSON.parse(rawValue)
    if (!isPlainObject(parsed)) {
      return {
        ok: false,
        error: createBridgeError({ path: '$.arguments', reason: 'invalid_arguments', message: '工具参数 JSON 必须解析为对象' })
      }
    }
    return { ok: true, value: parsed }
  } catch {
    return {
      ok: false,
      error: createBridgeError({ path: '$.arguments', reason: 'invalid_json', message: '工具参数 JSON 解析失败' })
    }
  }
}

export function normalizeStandardToolRequest(request = {}) {
  if (!isPlainObject(request)) {
    return {
      ok: false,
      errors: [createBridgeError({ path: '$', reason: 'invalid_request', message: '工具请求必须是对象' })]
    }
  }

  const toolName = text(request.name || request.toolName || request.function?.name)
  if (!toolName) {
    return {
      ok: false,
      errors: [createBridgeError({ path: '$.name', reason: 'unknown_tool', message: '缺少工具名' })]
    }
  }

  const argsResult = parseArguments(request.arguments ?? request.input ?? request.function?.arguments)
  if (!argsResult.ok) {
    return { ok: false, toolName, errors: [{ ...argsResult.error, toolName }] }
  }

  return {
    ok: true,
    id: text(request.id || request.toolUseId || request.tool_call_id),
    toolName,
    arguments: argsResult.value
  }
}

function recordDryRunAudit({ auditSink, tool, protocol, args, result, startedAt, timestamp, failureType }) {
  return recordToolAuditEvent({
    sink: auditSink,
    tool,
    protocol,
    arguments: args,
    result,
    startedAt,
    timestamp,
    failureType
  })
}

function attachAudit(result, auditResult) {
  if (auditResult?.auditId) result.auditId = auditResult.auditId
  if (auditResult?.warning) result.auditWarning = auditResult.warning
  return result
}

function makeToolFallback(toolName) {
  return {
    name: text(toolName),
    source: TOOL_SOURCES.MANIFEST,
    riskLevel: 'low'
  }
}

function resultFromRegistryReject({ registryResult, tool, protocol }) {
  const error = registryResult.errors[0]
  const failureType = registryResult.auditEvent?.failureType || TOOL_FAILURE_TYPES.PERMISSION
  const factory = failureType === TOOL_FAILURE_TYPES.SCHEMA
    ? makeFailedBridgeResult
    : makeBlockedBridgeResult
  return {
    failureType,
    bridgeResult: factory({
      tool,
      protocol,
      errorCode: failureType,
      message: error?.message || 'dry only registry guard rejected request'
    })
  }
}

export function evaluateToolBridgeRequestDryRun({
  registry,
  request,
  protocol = TOOL_PROTOCOLS.INTERNAL,
  confirmation = null,
  auditSink = createMemoryAuditSink(),
  auditBuffer = [],
  timestamp = Date.now(),
  startedAt = timestamp
} = {}) {
  const normalizedProtocol = Object.values(TOOL_PROTOCOLS).includes(text(protocol).toLowerCase())
    ? text(protocol).toLowerCase()
    : TOOL_PROTOCOLS.INTERNAL
  const parsed = normalizeStandardToolRequest(request)

  if (!parsed.ok) {
    const tool = makeToolFallback(parsed.toolName)
    const bridgeResult = makeFailedBridgeResult({
      tool,
      protocol: normalizedProtocol,
      errorCode: TOOL_FAILURE_TYPES.SCHEMA,
      message: parsed.errors[0]?.message || 'invalid tool request'
    })
    const auditResult = recordDryRunAudit({
      auditSink,
      tool,
      protocol: normalizedProtocol,
      args: {},
      result: bridgeResult,
      startedAt,
      timestamp,
      failureType: TOOL_FAILURE_TYPES.SCHEMA
    })
    return {
      ok: false,
      status: TOOL_RESULT_STATUSES.FAILED,
      result: attachAudit(bridgeResult, auditResult),
      errors: parsed.errors,
      auditEvent: auditResult.event
    }
  }

  const registryResult = evaluateRegistryRequestDryRun({
    registry,
    toolName: parsed.toolName,
    arguments: parsed.arguments,
    auditBuffer,
    timestamp
  })
  const tool = registry?.getToolByName?.(parsed.toolName) || registryResult.tool || makeToolFallback(parsed.toolName)

  if (!registryResult.ok) {
    const { bridgeResult, failureType } = resultFromRegistryReject({
      registryResult,
      tool,
      protocol: normalizedProtocol
    })
    const auditResult = recordDryRunAudit({
      auditSink,
      tool,
      protocol: normalizedProtocol,
      args: parsed.arguments,
      result: bridgeResult,
      startedAt,
      timestamp,
      failureType
    })
    return {
      ok: false,
      status: bridgeResult.status,
      result: attachAudit(bridgeResult, auditResult),
      errors: registryResult.errors,
      auditEvent: auditResult.event
    }
  }

  const permissionResult = evaluatePermissionDecision({
    tool,
    arguments: parsed.arguments,
    confirmation,
    auditBuffer,
    timestamp
  })

  if (!permissionResult.ok) {
    const bridgeResult = makeBlockedBridgeResult({
      tool,
      protocol: normalizedProtocol,
      errorCode: TOOL_FAILURE_TYPES.PERMISSION,
      message: permissionResult.errors[0]?.message || 'permission rejected dry only request'
    })
    const auditResult = recordDryRunAudit({
      auditSink,
      tool,
      protocol: normalizedProtocol,
      args: parsed.arguments,
      result: bridgeResult,
      startedAt,
      timestamp,
      failureType: TOOL_FAILURE_TYPES.PERMISSION
    })
    return {
      ok: false,
      status: TOOL_RESULT_STATUSES.BLOCKED,
      result: attachAudit(bridgeResult, auditResult),
      errors: permissionResult.errors,
      confirmationContext: permissionResult.confirmationContext,
      auditEvent: auditResult.event
    }
  }

  const bridgeResult = makeOkBridgeResult({
    tool,
    protocol: normalizedProtocol,
    message: 'dry only request accepted without side effects',
    data: {
      dryRun: true,
      toolName: tool.name,
      source: tool.source,
      actionType: tool.actionType,
      pageKey: tool.pageKey,
      capabilityId: tool.capabilityId
    }
  })
  const auditResult = recordDryRunAudit({
    auditSink,
    tool,
    protocol: normalizedProtocol,
    args: parsed.arguments,
    result: bridgeResult,
    startedAt,
    timestamp
  })

  return {
    ok: true,
    status: TOOL_RESULT_STATUSES.OK,
    decision: 'allow_dry_run',
    result: attachAudit(bridgeResult, auditResult),
    errors: [],
    auditEvent: auditResult.event
  }
}

export function createToolCallRouterDryRun(options = {}) {
  return {
    evaluate(request, overrides = {}) {
      return evaluateToolBridgeRequestDryRun({
        ...options,
        ...overrides,
        request
      })
    }
  }
}
