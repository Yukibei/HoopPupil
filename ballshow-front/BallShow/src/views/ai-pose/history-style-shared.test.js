import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const baseDir = path.dirname(fileURLToPath(import.meta.url))

function read(relativePath) {
  return readFileSync(path.join(baseDir, relativePath), 'utf8')
}

const poseCommon = read('pose-common.scss')
const matchView = read('match.vue')
const scoutView = read('scout.vue')

assert.match(
  poseCommon,
  /@mixin\s+pose-shared-history-card\s*\(/,
  'pose-common.scss should provide a shared history card mixin'
)

assert.match(
  matchView,
  /@include\s+pose-shared-history-card\(\);/,
  'match.vue should use the shared history card mixin'
)

assert.match(
  scoutView,
  /@include\s+pose-shared-history-card\(\);/,
  'scout.vue should use the shared history card mixin'
)

for (const [fileName, source, forbiddenPatterns] of [
  [
    'match.vue',
    matchView,
    [
      /\.pose-match-page\s+\.history-table\s+\.el-table__row:nth-child\(2n\)/,
      /\.pose-match-page\s+\.history-table\s+\.el-table__row:hover/,
      /\.pose-match-page\s+\.history-table\s+th\.el-table__cell/,
      /\.pose-match-page\s+\.history-header__icon/,
      /\.pose-match-page\s+\.el-pagination\s+\.el-pager\s+li\.is-active/
    ]
  ],
  [
    'scout.vue',
    scoutView,
    [
      /\.scout-page\s+\.history-table\s+\.el-table__row:nth-child\(2n\)/,
      /\.scout-page\s+\.history-table\s+\.el-table__row:hover/,
      /\.scout-page\s+\.history-table\s+th\.el-table__cell/,
      /\.scout-page\s+\.el-pagination\s+\.el-pager\s+li\.is-active/,
      /\.scout-page\s+\.history-card\s*\.el-card__header/
    ]
  ]
]) {
  for (const pattern of forbiddenPatterns) {
    assert.doesNotMatch(
      source,
      pattern,
      `${fileName} should not keep page-specific dark history table overrides`
    )
  }
}

console.log('history-style-shared tests passed')
