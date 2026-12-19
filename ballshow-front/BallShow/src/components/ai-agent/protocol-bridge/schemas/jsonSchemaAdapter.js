const DEFAULT_PROPERTY_TYPES = Object.freeze([
  'string',
  'number',
  'boolean',
  'object',
  'array'
])

const SUPPORTED_TYPES = Object.freeze([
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

function uniqueStrings(values) {
  const result = []
  for (const value of values) {
    const text = typeof value === 'string' ? value.trim() : ''
    if (text && !result.includes(text)) {
      result.push(text)
    }
  }
  return result
}

function normalizeType(type, fallback = 'string') {
  if (Array.isArray(type)) {
    return uniqueStrings(type).filter((item) => SUPPORTED_TYPES.includes(item))
  }
  const normalized = typeof type === 'string' ? type.trim() : ''
  return SUPPORTED_TYPES.includes(normalized) ? normalized : fallback
}

function normalizeFieldDescriptor(field) {
  if (typeof field === 'string') {
    return {
      name: field.trim(),
      schema: { type: 'string' }
    }
  }

  if (!isPlainObject(field)) {
    return { name: '', schema: { type: 'string' } }
  }

  const name = typeof field.name === 'string'
    ? field.name.trim()
    : String(field.key || '').trim()
  const schema = isPlainObject(field.schema)
    ? { ...field.schema }
    : { type: normalizeType(field.type) }

  if (typeof field.description === 'string' && field.description.trim()) {
    schema.description = field.description.trim()
  }

  return { name, schema }
}

function normalizeProperties(properties = {}) {
  const normalized = {}
  if (!isPlainObject(properties)) return normalized

  for (const [key, value] of Object.entries(properties)) {
    const fieldName = String(key || '').trim()
    if (!fieldName) continue
    normalized[fieldName] = isPlainObject(value)
      ? { ...value }
      : { type: 'string' }
  }
  return normalized
}

function normalizeRequiredFields(required = []) {
  return Array.isArray(required) ? uniqueStrings(required) : []
}

function toNullableSchema(schema) {
  const next = isPlainObject(schema) ? { ...schema } : { type: 'string' }
  const currentType = normalizeType(next.type, 'string')
  const types = Array.isArray(currentType) ? currentType : [currentType]
  next.type = uniqueStrings([...types, 'null'])
  return next
}

export function isJsonSchemaObject(value) {
  return isPlainObject(value) &&
    value.type === 'object' &&
    isPlainObject(value.properties)
}

export function createJsonSchemaFromLegacyInput(inputSchema = {}, options = {}) {
  const requiredFields = Array.isArray(inputSchema?.required)
    ? inputSchema.required.map(normalizeFieldDescriptor)
    : []
  const optionalFields = Array.isArray(inputSchema?.optional)
    ? inputSchema.optional.map(normalizeFieldDescriptor)
    : []
  const properties = {}

  for (const field of [...requiredFields, ...optionalFields]) {
    if (!field.name) continue
    properties[field.name] = field.schema
  }

  const requiredNames = uniqueStrings(requiredFields.map((field) => field.name))
  const optionalNames = uniqueStrings(optionalFields.map((field) => field.name))
  const strict = Boolean(options.strict)
  const strictRequired = strict
    ? uniqueStrings([...requiredNames, ...optionalNames])
    : requiredNames

  if (strict) {
    for (const name of optionalNames) {
      properties[name] = toNullableSchema(properties[name])
    }
  }

  return {
    type: 'object',
    properties,
    required: strictRequired,
    additionalProperties: Boolean(options.additionalProperties)
  }
}

export function normalizeJsonSchemaObject(schema = {}, options = {}) {
  const properties = normalizeProperties(schema.properties)
  const required = normalizeRequiredFields(schema.required)
  const strict = Boolean(options.strict)

  if (strict) {
    for (const key of Object.keys(properties)) {
      if (!required.includes(key)) {
        properties[key] = toNullableSchema(properties[key])
        required.push(key)
      }
    }
  }

  return {
    ...schema,
    type: 'object',
    properties,
    required,
    additionalProperties: Boolean(schema.additionalProperties)
  }
}

export function adaptInputSchemaToJsonSchema(inputSchema = {}, options = {}) {
  if (isJsonSchemaObject(inputSchema)) {
    return normalizeJsonSchemaObject(inputSchema, options)
  }
  return createJsonSchemaFromLegacyInput(inputSchema, options)
}

export function createOpenAIStrictJsonSchema(inputSchema = {}) {
  return adaptInputSchemaToJsonSchema(inputSchema, {
    strict: true,
    additionalProperties: false
  })
}

export function createDefaultPropertySchema() {
  return {
    type: [...DEFAULT_PROPERTY_TYPES]
  }
}
