import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readRouterSource } from './helpers/routerSource.js'

const currentDir = dirname(fileURLToPath(import.meta.url))
const apiPath = resolve(currentDir, '../src/api/pose.js')
const pagePath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/index.vue')
const composablePath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/useStgcnPage.js')
const uploadPanelPath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/components/StgcnUploadPanel.vue')
const resultPanelPath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/components/StgcnResultPanel.vue')
const playbackPanelPath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/components/StgcnPlaybackPanel.vue')
const resultPanelScssPath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/components/stgcn-result-panel.scss')
const uploadPanelScssPath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/components/stgcn-upload-panel.scss')
const playbackPanelScssPath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/components/stgcn-playback-panel.scss')
const pageScssPath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/stgcn-page.scss')

test('router should register the dedicated stgcn page under /ai-pose', () => {
  const source = readRouterSource()
  assert.match(source, /path:\s*'stgcn'/)
  assert.match(source, /name:\s*'PoseStgcn'/)
  assert.match(source, /activeMenu:\s*'\/ai-center\/overview'/)
})

test('pose api should expose stgcn image and video endpoints', () => {
  const source = readFileSync(apiPath, 'utf8').replace(/\s+/g, ' ')
  assert.match(source, /export function analyzeStgcn\(data\)/)
  assert.match(source, /url:\s*'\/pose\/analyze\/stgcn'/)
  assert.match(source, /export function analyzeStgcnVideo\(data\)/)
  assert.match(source, /url:\s*'\/pose\/analyze\/stgcn\/video'/)
})

test('stgcn page should exist and compose the dedicated stgcn flow', () => {
  assert.equal(existsSync(pagePath), true)
  assert.equal(existsSync(composablePath), true)
  assert.equal(existsSync(uploadPanelPath), true)
  assert.equal(existsSync(resultPanelPath), true)
  assert.equal(existsSync(playbackPanelPath), true)

  const pageSource = readFileSync(pagePath, 'utf8').replace(/\s+/g, ' ')
  const composableSource = readFileSync(composablePath, 'utf8').replace(/\s+/g, ' ')
  const uploadSource = readFileSync(uploadPanelPath, 'utf8').replace(/\s+/g, ' ')
  const playbackSource = readFileSync(playbackPanelPath, 'utf8').replace(/\s+/g, ' ')

  assert.match(pageSource, /StgcnUploadPanel/)
  assert.match(pageSource, /StgcnResultPanel/)
  assert.match(pageSource, /StgcnPlaybackPanel/)
  assert.match(pageSource, /useStgcnPage/)
  assert.match(pageSource, /glass-radio-group/)
  assert.match(pageSource, /stgcn-progress/)
  assert.match(composableSource, /analyzeStgcn/)
  assert.match(composableSource, /analyzeStgcnVideo/)
  assert.doesNotMatch(composableSource, /msgSuccess/)
  assert.match(uploadSource, /PoseUploadArt/)
  assert.match(uploadSource, /PosePreviewEmpty/)
  assert.match(playbackSource, /SkeletonCanvas/)
})

test('stgcn page should keep top-n parsing and card layout stable', () => {
  const composableSource = readFileSync(composablePath, 'utf8').replace(/\s+/g, ' ')
  const resultScss = readFileSync(resultPanelScssPath, 'utf8').replace(/\s+/g, ' ')
  const uploadScss = readFileSync(uploadPanelScssPath, 'utf8').replace(/\s+/g, ' ')
  const playbackScss = readFileSync(playbackPanelScssPath, 'utf8').replace(/\s+/g, ' ')
  const pageScss = readFileSync(pageScssPath, 'utf8').replace(/\s+/g, ' ')

  assert.match(composableSource, /item\?\.score/)
  assert.match(composableSource, /item\?\.ntuClassName/)
  assert.match(composableSource, /item\?\.ntu_confidence/)
  assert.match(resultScss, /\.top-item\s*\{[^}]*display:\s*grid;[^}]*gap:\s*12px;/)
  assert.match(resultScss, /\.panel-head,[^}]*align-items:\s*flex-start;/)
  assert.match(resultScss, /\.result-body\s*\{[^}]*align-content:\s*start;/)
  assert.match(resultScss, /\.empty-shell\s*\{[^}]*display:\s*flex;[^}]*align-items:\s*center;[^}]*min-height:\s*600px;[^}]*margin-top:\s*10px;/)
  assert.match(resultScss, /\.empty-shell\s*:deep\(\.el-empty\)\s*\{[^}]*margin:\s*0\s+auto;/)
  assert.match(playbackScss, /\.panel-head,[^}]*align-items:\s*flex-start;/)
  assert.match(uploadScss, /\.panel-head\s*\{[^}]*align-items:\s*flex-start;/)
  assert.match(uploadScss, /\.upload-copy span\s*\{[^}]*font-size:\s*13px;[^}]*white-space:\s*nowrap;/)
  assert.match(uploadScss, /\.preview-shell\.is-empty\s*\{[^}]*margin-top:\s*20px;/)
  assert.match(uploadScss, /\.preview-shell\.is-empty\s*:deep\(\.preview-empty\)\s*\{[^}]*align-items:\s*center;[^}]*justify-content:\s*center;/)
  assert.match(uploadScss, /\.preview-shell\.is-empty\s*:deep\(\.preview-empty__frame\)\s*\{[^}]*align-content:\s*center;/)
  assert.match(uploadScss, /\.preview-shell\.is-empty\s*:deep\(\.stage-flip-label\)\s*\{[^}]*border-color:\s*var\(--stgcn-preview-badge-border\);[^}]*color:\s*var\(--stgcn-preview-badge-text\);/)
  assert.match(pageScss, /--stgcn-preview-badge-border:/)
  assert.match(pageScss, /--stgcn-preview-badge-text:/)
  assert.match(pageScss, /\.stgcn-grid\s*\{[^}]*grid-template-columns:\s*minmax\(300px,\s*360px\)\s+minmax\(0,\s*1fr\);/)
})
