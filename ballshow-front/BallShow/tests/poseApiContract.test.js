import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const apiPath = resolve(currentDir, '../src/api/pose.js')

test('pose api should expose dedicated stgcn contract methods', () => {
  const source = readFileSync(apiPath, 'utf8').replace(/\s+/g, ' ')

  assert.match(source, /export function analyzeStgcn\(data\)/)
  assert.match(source, /url:\s*'\/pose\/analyze\/stgcn'/)
  assert.match(source, /export function analyzeStgcnVideo\(data\)/)
  assert.match(source, /url:\s*'\/pose\/analyze\/stgcn\/video'/)
})

test('pose image contracts should reserve long enough timeout budget', () => {
  const source = readFileSync(apiPath, 'utf8').replace(/\s+/g, ' ')

  assert.match(source, /const POSE_IMAGE_ANALYZE_TIMEOUT_MS = 180000/)
  assert.match(source, /export function analyzeAction\(data\).*?timeout:\s*POSE_IMAGE_ANALYZE_TIMEOUT_MS/)
  assert.match(source, /export function matchStar\(data\).*?timeout:\s*POSE_IMAGE_ANALYZE_TIMEOUT_MS/)
  assert.match(source, /export function analyzeEnhanced\(data\).*?timeout:\s*POSE_IMAGE_ANALYZE_TIMEOUT_MS/)
})
