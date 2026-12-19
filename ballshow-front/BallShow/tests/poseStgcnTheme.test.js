import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const playbackStylePath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/components/stgcn-playback-panel.scss')
const pageStylePath = resolve(currentDir, '../src/views/ai-pose/pages/stgcn/stgcn-page.scss')
const skeletonCanvasPath = resolve(currentDir, '../src/views/ai-pose/components/SkeletonCanvas.vue')
const skeletonCanvasThemePath = resolve(currentDir, '../src/views/ai-pose/components/skeletonCanvasTheme.js')

test('stgcn playback panel should provide dedicated canvas theme variables', () => {
  const playbackStyleSource = readFileSync(playbackStylePath, 'utf8').replace(/\s+/g, ' ')
  const pageStyleSource = readFileSync(pageStylePath, 'utf8').replace(/\s+/g, ' ')

  assert.match(playbackStyleSource, /--pose-canvas-backdrop-start:/)
  assert.match(playbackStyleSource, /--pose-canvas-label-bg:/)
  assert.match(pageStyleSource, /--stgcn-card-overlay:/)
  assert.match(pageStyleSource, /--stgcn-card-shadow:/)
})

test('skeleton canvas should align dark mode detection with theme-dark side theme', () => {
  const source = readFileSync(skeletonCanvasPath, 'utf8').replace(/\s+/g, ' ')
  const themeSource = readFileSync(skeletonCanvasThemePath, 'utf8').replace(/\s+/g, ' ')

  assert.match(source, /resolveSkeletonCanvasDarkMode/)
  assert.match(themeSource, /settingsStore\?\.sideTheme === 'theme-dark'/)
  assert.match(themeSource, /getComputedStyle/)
  assert.match(themeSource, /--pose-canvas-backdrop-start/)
})
