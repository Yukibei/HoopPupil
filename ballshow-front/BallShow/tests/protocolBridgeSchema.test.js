import test from 'node:test'
import assert from 'node:assert/strict'

import {
  adaptInputSchemaToJsonSchema,
  createOpenAIStrictJsonSchema
} from '../src/components/ai-agent/protocol-bridge/schemas/jsonSchemaAdapter.js'
import {
  assertJsonSchemaPayload,
  validateJsonSchemaPayload
} from '../src/components/ai-agent/protocol-bridge/schemas/schemaValidator.js'

test('legacy manifest input schema converts to object JSON Schema', () => {
  const schema = adaptInputSchemaToJsonSchema({
    required: ['image'],
    optional: ['topK']
  })

  assert.equal(schema.type, 'object')
  assert.deepEqual(schema.required, ['image'])
  assert.equal(schema.additionalProperties, false)
  assert.deepEqual(Object.keys(schema.properties), ['image', 'topK'])
  assert.equal(schema.properties.image.type, 'string')
})

test('OpenAI strict schema requires nullable optional fields', () => {
  const schema = createOpenAIStrictJsonSchema({
    required: ['content'],
    optional: [{ name: 'category', type: 'string' }]
  })

  assert.deepEqual(schema.required, ['content', 'category'])
  assert.deepEqual(schema.properties.category.type, ['string', 'null'])
  assert.equal(schema.additionalProperties, false)
})

test('validator rejects missing required and unknown properties', () => {
  const schema = adaptInputSchemaToJsonSchema({
    required: ['image'],
    optional: ['topK']
  })
  const result = validateJsonSchemaPayload({ unexpected: 'x' }, schema)

  assert.equal(result.ok, false)
  assert.deepEqual(
    result.errors.map((error) => error.reason).sort(),
    ['additional_property', 'required']
  )
  assert.ok(result.errors.some((error) => error.path === '$.image'))
})

test('validator reports type mismatch with field path', () => {
  const schema = adaptInputSchemaToJsonSchema({
    required: [{ name: 'topK', type: 'integer' }],
    optional: []
  })
  const result = validateJsonSchemaPayload({ topK: '5' }, schema)

  assert.equal(result.ok, false)
  assert.equal(result.errors[0].path, '$.topK')
  assert.equal(result.errors[0].reason, 'type')
  assert.deepEqual(result.errors[0].expected, ['integer'])
  assert.equal(result.errors[0].actual, 'string')
})

test('assertJsonSchemaPayload returns valid payload and throws invalid payload', () => {
  const schema = adaptInputSchemaToJsonSchema({
    required: ['query'],
    optional: []
  })
  const payload = { query: '球员检索' }

  assert.equal(assertJsonSchemaPayload(payload, schema), payload)
  assert.throws(
    () => assertJsonSchemaPayload({}, schema),
    /JSON Schema 校验失败/
  )
})

test('JSON Schema object normalization preserves properties and strict optional', () => {
  const schema = createOpenAIStrictJsonSchema({
    type: 'object',
    properties: {
      query: { type: 'string', description: '检索词' },
      topK: { type: 'integer' }
    },
    required: ['query'],
    additionalProperties: true
  })

  assert.deepEqual(schema.required, ['query', 'topK'])
  assert.equal(schema.properties.query.description, '检索词')
  assert.deepEqual(schema.properties.topK.type, ['integer', 'null'])
  assert.equal(schema.additionalProperties, true)
})

test('validator rejects invalid schema and non-object payload', () => {
  const invalidSchema = validateJsonSchemaPayload({ query: 'x' }, { type: 'array' })
  const invalidPayload = validateJsonSchemaPayload([], {
    type: 'object',
    properties: {},
    required: []
  })

  assert.equal(invalidSchema.ok, false)
  assert.equal(invalidSchema.errors[0].reason, 'invalid_schema')
  assert.equal(invalidPayload.ok, false)
  assert.equal(invalidPayload.errors[0].path, '$')
  assert.equal(invalidPayload.errors[0].actual, 'array')
})

test('validator accepts integer as number and rejects enum mismatch', () => {
  const schema = adaptInputSchemaToJsonSchema({
    required: [{ name: 'score', type: 'number' }],
    optional: [{ name: 'status', schema: { type: 'string', enum: ['active', 'bench'] } }]
  })
  const valid = validateJsonSchemaPayload({ score: 12, status: 'active' }, schema)
  const invalid = validateJsonSchemaPayload({ score: 12, status: 'injured' }, schema)

  assert.equal(valid.ok, true)
  assert.equal(invalid.ok, false)
  assert.equal(invalid.errors[0].path, '$.status')
  assert.equal(invalid.errors[0].reason, 'enum')
})
