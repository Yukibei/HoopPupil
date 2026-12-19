import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

function readProjectFile(relativePath) {
  return readFileSync(resolve(currentDir, relativePath), 'utf8').replace(/\s+/g, ' ')
}

test('review dialog should keep result links in a vertical hidden-scroll list', () => {
  const dialogStyleSource = readProjectFile('../src/views/basketball/venue/court/components/CourtReviewDialog.css')

  assert.match(dialogStyleSource, /\.review-link-stack\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*overflow-y:\s*auto;[^}]*overflow-x:\s*hidden;[^}]*scrollbar-width:\s*none;/s)
  assert.match(dialogStyleSource, /\.review-link-stack a\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+auto;[^}]*background:\s*color-mix\([^}]*box-shadow:\s*none;/s)
  assert.match(dialogStyleSource, /\.review-link-chip__label\s*\{[^}]*display:\s*block;[^}]*min-width:\s*0;[^}]*overflow-wrap:\s*anywhere;/s)
  assert.match(dialogStyleSource, /\.review-link-stack::\-webkit-scrollbar\s*\{[^}]*width:\s*0;[^}]*height:\s*0;/s)
})

test('review dialog should keep stage media inside the hero card without intrusive scrollbars', () => {
  const dialogStyleSource = readProjectFile('../src/views/basketball/venue/court/components/CourtReviewDialog.css')

  assert.match(dialogStyleSource, /\.review-stage__content\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*scrollbar-width:\s*none;/s)
  assert.match(dialogStyleSource, /\.review-stage__hero\s*\{[^}]*overflow:\s*hidden;/s)
  assert.match(dialogStyleSource, /\.review-image-shell\s*\{[^}]*overflow:\s*hidden;/s)
  assert.match(dialogStyleSource, /\.review-stage__content::\-webkit-scrollbar\s*\{[^}]*width:\s*0;[^}]*height:\s*0;/s)
  assert.match(dialogStyleSource, /\.review-stage__toolbar\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*align-items:\s*center;[^}]*padding:\s*0;[^}]*background:\s*transparent;[^}]*box-shadow:\s*none;/s)
  assert.match(dialogStyleSource, /\.review-stage-switch\s*\{[^}]*display:\s*(?:inline-)?flex;[^}]*flex-wrap:\s*wrap;[^}]*justify-content:\s*center;[^}]*gap:\s*(?:6|10)px;[^}]*overflow:\s*visible;/s)
  assert.match(dialogStyleSource, /\.review-stage-switch__tab\s*\{[^}]*display:\s*inline-flex;[^}]*min-width:\s*(?:120|128)px;[^}]*border-radius:\s*999px;[^}]*box-shadow:\s*none;/s)
  assert.match(dialogStyleSource, /\.review-stage-switch__tab\.is-active\s*\{[^}]*background:[^}]*linear-gradient\([^}]*box-shadow:/s)
  assert.doesNotMatch(dialogStyleSource, /news-segmented-switch/s)
})

test('review dialog should keep the waiting status chip text from clipping at the bottom', () => {
  const dialogStyleSource = readProjectFile('../src/views/basketball/venue/court/components/CourtReviewDialog.css')

  assert.match(dialogStyleSource, /\.review-status-chip\s*\{[^}]*transform:\s*none;/s)
  assert.match(dialogStyleSource, /\.review-status-chip\s*:deep\(\.flip-text-chip__text\)\s*\{[^}]*height:\s*1\.15em;[^}]*line-height:\s*1\.08;/s)
  assert.match(dialogStyleSource, /\.review-status-chip\s*:deep\(\.flip-text-chip__slot\)\s*\{[^}]*height:\s*1\.15em;/s)
})

test('review dialog should center the media switch via a wrapper and hide request metadata', () => {
  const dialogViewSource = readProjectFile('../src/views/basketball/venue/court/components/CourtReviewDialog.vue')

  assert.match(dialogViewSource, /<div v-if="mediaTabOptions\.length" class="review-stage-switch" role="tablist" aria-label="[^"]+"> <button v-for="option in mediaTabOptions" :key="String\(option\.value\)" type="button" class="review-stage-switch__tab"/)
  assert.doesNotMatch(dialogViewSource, /review-request-id|request_id:/)
  assert.doesNotMatch(dialogViewSource, /NewsSegmentedSwitch/)
})
