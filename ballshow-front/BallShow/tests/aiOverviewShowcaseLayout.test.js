import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const overviewContentSource = readFileSync(
  resolve(currentDir, '../src/views/ai-center/overview/overviewContent.ts'),
  'utf8'
).replace(/\s+/g, ' ')
const showcaseGroupSource = readFileSync(
  resolve(currentDir, '../src/views/ai-center/overview/components/OverviewShowcaseGroup.vue'),
  'utf8'
).replace(/\s+/g, ' ')
const showcaseCardSource = readFileSync(
  resolve(currentDir, '../src/views/ai-center/overview/components/OverviewShowcaseCard.vue'),
  'utf8'
).replace(/\s+/g, ' ')

test('精选 AI 体验数据应区分主体验卡和动作路径卡', () => {
  assert.match(overviewContentSource, /layout:\s*'spotlight'/)
  assert.match(overviewContentSource, /layout:\s*'journey'/)
  assert.match(overviewContentSource, /variant:\s*'featured'/)
  assert.match(overviewContentSource, /title:\s*'ST-GCN 动作识别'/)
  assert.match(overviewContentSource, /path:\s*'\/ai-pose\/stgcn'/)
  assert.match(overviewContentSource, /title:\s*'AI 视频'/)
  assert.match(overviewContentSource, /title:\s*'DTW 投篮实验室'/)
  assert.match(overviewContentSource, /cta:\s*'进入投篮实验室'/)
  assert.match(overviewContentSource, /path:\s*'\/ai-center\/shooting-lab'/)
  assert.match(overviewContentSource, /badge:\s*'热门体验'/)
  assert.match(overviewContentSource, /spotlight:\s*'30 秒看懂 AI 生成效果'/)
  assert.match(overviewContentSource, /badge:\s*'01'/)
  assert.match(overviewContentSource, /badge:\s*'02'/)
  assert.match(overviewContentSource, /badge:\s*'03'/)
})

test('精选 AI 体验组件应提供布局与卡片变体钩子', () => {
  assert.match(showcaseGroupSource, /showcase-group--\$\{group\.layout\}/)
  assert.match(showcaseCardSource, /showcase-card--featured/)
  assert.match(showcaseCardSource, /showcase-card--journey/)
  assert.match(showcaseCardSource, /\.showcase-card--journey\s*\{[^}]*padding-left:\s*38px;/)
  assert.match(showcaseCardSource, /\.showcase-card--journey\s*\{[^}]*--journey-marker-left:\s*20px;/)
  assert.match(showcaseCardSource, /\.showcase-card--journey::before\s*\{[^}]*left:\s*var\(--journey-marker-left\);[^}]*width:\s*14px;/)
  assert.match(showcaseCardSource, /showcase-card__highlight/)
  assert.match(showcaseCardSource, /showcase-card__stats/)
  assert.match(showcaseCardSource, /showcase-card__cta/)
})
