import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const pagePath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/index.vue')
const uploadPanelPath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/components/StgcnUploadPanel.vue')
const resultPanelPath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/components/StgcnResultPanel.vue')
const playbackPanelPath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/components/StgcnPlaybackPanel.vue')
const composablePath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/useStgcnPage.js')

test('stgcn page should be thinned into dedicated sections', () => {
  assert.equal(existsSync(pagePath), true)
  const pageSource = readFileSync(pagePath, 'utf8')
  const pageLines = pageSource.trim().split(/\r?\n/).length

  assert.ok(pageLines < 240, `expected ST-GCN page to stay below 240 lines, got ${pageLines}`)
  assert.match(pageSource, /StgcnUploadPanel/)
  assert.match(pageSource, /StgcnResultPanel/)
  assert.match(pageSource, /StgcnPlaybackPanel/)
  assert.match(pageSource, /useStgcnPage/)
})

test('stgcn page sections should keep the dedicated flow wiring', () => {
  assert.equal(existsSync(uploadPanelPath), true)
  assert.equal(existsSync(resultPanelPath), true)
  assert.equal(existsSync(playbackPanelPath), true)
  assert.equal(existsSync(composablePath), true)

  const uploadSource = readFileSync(uploadPanelPath, 'utf8').replace(/\s+/g, ' ')
  const resultSource = readFileSync(resultPanelPath, 'utf8').replace(/\s+/g, ' ')
  const playbackSource = readFileSync(playbackPanelPath, 'utf8').replace(/\s+/g, ' ')
  const composableSource = readFileSync(composablePath, 'utf8').replace(/\s+/g, ' ')

  assert.match(uploadSource, /el-upload/)
  assert.match(uploadSource, /previewUrl/)
  assert.match(uploadSource, /\$emit\('analyze'\)/)
  assert.match(uploadSource, /clear-btn/)
  assert.match(resultSource, /Top-N/)
  assert.match(resultSource, /actionLabel/)
  assert.match(playbackSource, /SkeletonCanvas/)
  assert.match(playbackSource, /playbackFrames/)
  assert.match(composableSource, /analyzeStgcn/)
  assert.match(composableSource, /analyzeStgcnVideo/)
  assert.match(composableSource, /resolveStgcnPrimaryResult/)
  assert.doesNotMatch(composableSource, /msgSuccess/)
})
