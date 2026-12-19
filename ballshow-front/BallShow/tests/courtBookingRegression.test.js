import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

function readProjectFile(relativePath) {
  return readFileSync(resolve(currentDir, relativePath), 'utf8').replace(/\s+/g, ' ')
}

test('court API 应将训练服务改为独立前缀，避免覆盖球馆静态资源', () => {
  const apiSource = readProjectFile('../src/api/basketball/venue/court.js')
  const viteSource = readProjectFile('../vite.config.js')

  assert.match(apiSource, /const COURT_TRAINING_PREFIX = '\/court-api'/)
  assert.match(apiSource, /url:\s*`\$\{COURT_TRAINING_PREFIX\}\/analyze-video-v2`/)
  assert.match(apiSource, /getCourtTacticalReviewViewerUrl\(\)\s*\{\s*return resolveCourtTrainingAssetUrl\('\/court\/tactical-review'\)/)

  assert.match(viteSource, /'\/court-api'/)
  assert.match(viteSource, /rewrite:\s*\(p\)\s*=>\s*p\.replace\(\s*\/\^\\\/court-api\/\s*,\s*'\/court'\s*\)/)
})

test('AI 战术复盘弹窗不应默认嵌入原始 viewer 页面', () => {
  const dialogSource = readProjectFile('../src/views/basketball/venue/court/components/CourtReviewDialog.vue')

  assert.doesNotMatch(dialogSource, /<iframe\s+:src="viewerUrl"/)
  assert.doesNotMatch(dialogSource, /window\.open\(viewerUrl\.value/)
})

test('球馆卡片应提供统一拉伸布局，并保留封面图展示', () => {
  const cardSource = readProjectFile('../src/views/basketball/venue/court/components/CourtCard.vue')

  assert.match(cardSource, /height:\s*100%/)
  assert.match(cardSource, /margin-top:\s*auto/)
  assert.match(cardSource, /el-image v-if="coverImageUrl"/)
})
