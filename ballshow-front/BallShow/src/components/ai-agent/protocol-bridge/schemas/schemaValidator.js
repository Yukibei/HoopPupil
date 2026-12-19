const VALID_TYPES = Object.freeze([
  'string',
  'number',
  'integer',
  'boolean',
  'object',
  'array',
  'null'
])

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function normalizeTypes(type) {
  const values = Array.isArray(type) ? type : [type]
  return values
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => VALID_TYPES.includes(item))
}

function getJsonType(value) {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  if (Number.isInteger(value)) return 'integer'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'boolean') return 'boolean'
  if (typeof value === 'string') return 'string'
  if (typeof value === 'object') return 'object'
  return 'unknown'
}

function typeMatches(value, expectedTypes) {
  const actual = getJsonType(value)
  if (actual === 'integer' && expectedTypes.includes('number')) return true
  return expectedTypes.includes(actual)
}

function createError(path, reason, details = {}) {
  return {
    path,
    reason,
    ...details
  }
}

function validateEnum(value, schema, path, errors) {
  if (!Array.isArray(schema.enum)) return
  if (!schema.enum.includes(value)) {
    errors.push(createError(path, 'enum', {
      allowed: schema.enum,
      actual: value
    }))
  }
}

function validateValue(value, schema, path, errors) {
  const expectedTypes = normalizeTypes(schema?.type || 'string')
  if (!expectedTypes.length) {
    errors.push(createError(path, 'unsupported_type', {
      expected: schema?.type
    }))
    return
  }

  if (!typeMatches(value, expectedTypes)) {
    errors.push(createError(path, 'type', {
      expected: expectedTypes,
      actual: getJsonType(value)
    }))
    return
  }

  validateEnum(value, schema, path, errors)
}

export function validateJsonSchemaPayload(payload = {}, schema = {}) {
  const errors = []

  if (!isPlainObject(schema) || schema.type !== 'object') {
    return {
      ok: false,
      errors: [createError('$', 'invalid_schema', {
        expected: 'object schema'
      })]
    }
  }

  if (!isPlainObject(payload)) {
    return {
      ok: false,
      errors: [createError('$', 'type', {
        expected: ['object'],
        actual: getJsonType(payload)
      })]
    }
  }

  const properties = isPlainObject(schema.properties) ? schema.properties : {}
  const required = Array.isArray(schema.required) ? schema.required : []

  for (const field of required) {
    if (!Object.hasOwn(payload, field)) {
      errors.push(createError(`$.${field}`, 'required'))
    }
  }

  if (schema.additionalProperties === false) {
    for (const field of Object.keys(payload)) {
      if (!Object.hasOwn(properties, field)) {
        errors.push(createError(`$.${field}`, 'additional_property'))
      }
    }
  }

  for (const [field, value] of Object.entries(payload)) {
    const fieldSchema = properties[field]
    if (!fieldSchema) continue
    validateValue(value, fieldSchema, `$.${field}`, errors)
  }

  return {
    ok: errors.length === 0,
    errors
  }
}

export function assertJsonSchemaPayload(payload, schema) {
  const result = validateJsonSchemaPayload(payload, schema)
  if (!result.ok) {
    const message = result.errors
      .map((error) => `${error.path}:${error.reason}`)
      .join(', ')
    throw new Error(`[ProtocolBridge] JSON Schema 校验失败: ${message}`)
  }
  return payload
}
