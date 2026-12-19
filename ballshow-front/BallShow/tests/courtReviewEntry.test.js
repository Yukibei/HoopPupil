import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { readRouterSource } from './helpers/routerSource.js'

const currentDir = dirname(fileURLToPath(import.meta.url))

function readProjectFile(relativePath) {
  return readFileSync(resolve(currentDir, relativePath), 'utf8').replace(/\s+/g, ' ')
}

test('court page should expose review entry with theme-aware card controls', () => {
  const courtIndexSource = readProjectFile('../src/views/basketball/venue/court/index.vue')
  const listSectionSource = readProjectFile('../src/views/basketball/venue/court/page/CourtListSection.vue')
  const pageStyleSource = readProjectFile('../src/views/basketball/venue/court/page/court-page.scss')
  const courtCardSource = readProjectFile('../src/views/basketball/venue/court/components/CourtCard.vue')

  assert.match(courtIndexSource, /CourtReviewDialog/)
  assert.match(courtIndexSource, /openReviewDialog/)
  assert.match(courtIndexSource, /@review="openReviewDialog"/)

  assert.match(listSectionSource, /review-entry-btn/)
  assert.match(listSectionSource, /review-entry-hint/)
  assert.match(listSectionSource, /review-entry-btn__wrap/)
  assert.match(listSectionSource, /review-entry-btn__icon/)
  assert.match(listSectionSource, /review-entry-btn__label/)
  assert.match(pageStyleSource, /review-entry-btn/)
  assert.match(pageStyleSource, /review-entry-btn__wrap::before/)
  assert.match(pageStyleSource, /review-entry-btn__icon/)
  assert.match(pageStyleSource, /var\(--bs-primary\)/)
  assert.match(pageStyleSource, /html\.dark/)

  assert.match(courtCardSource, /FlipTextChip/)
  assert.match(courtCardSource, /court-detail-btn/)
  assert.match(courtCardSource, /court-detail-btn__icon/)
  assert.match(courtCardSource, /court-review-btn/)
  assert.match(courtCardSource, /var\(--bs-primary\)/)
  assert.match(courtCardSource, /html\.dark/)
  assert.match(courtCardSource, /viewBox="0 0 512 512"/)
  assert.match(courtCardSource, /defineEmits\(\['detail', 'review'\]\)/)
  assert.match(courtCardSource, /\$emit\('review', court\)/)
})

test('court api should keep analyze-video-v2 and viewer helpers', () => {
  const apiSource = readProjectFile('../src/api/basketball/venue/court.js')

  assert.match(apiSource, /export function analyzeCourtVideoV2/)
  assert.match(apiSource, /const COURT_TRAINING_PREFIX = '\/court-api'/)
  assert.match(apiSource, /url:\s*`\$\{COURT_TRAINING_PREFIX\}\/analyze-video-v2`/)
  assert.match(apiSource, /export function getCourtTacticalReviewViewerUrl/)
  assert.match(apiSource, /resolveCourtTrainingAssetUrl\('\/court\/tactical-review'\)/)
  assert.match(apiSource, /export function resolveCourtAssetUrl/)
  assert.match(apiSource, /export function resolveCourtTrainingAssetUrl/)
  assert.match(apiSource, /export function resolveCourtTrainingAssetUrls/)
  assert.match(apiSource, /return Array\.from\(new Set\(candidates\.filter\(Boolean\)\)\)/)
})

test('route layer should keep tactical review deep-link entry', () => {
  const routerSource = readRouterSource()

  assert.match(routerSource, /path:\s*'court-review'/)
  assert.match(routerSource, /panel:\s*'review'/)
})
