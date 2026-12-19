import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

function readProjectFile(relativePath) {
  return readFileSync(resolve(currentDir, relativePath), 'utf8').replace(/\s+/g, ' ')
}

test('review dialog should expose workspace tabs and staged media assets', () => {
  const dialogSource = readProjectFile('../src/views/basketball/venue/court/components/CourtReviewDialog.vue')

  assert.match(dialogSource, /movement_video_url/)
  assert.match(dialogSource, /movement_map_url/)
  assert.match(dialogSource, /resolveCourtTrainingAssetUrls/)
  assert.match(dialogSource, /mediaTabOptions/)
  assert.match(dialogSource, /activeMediaTab/)
  assert.match(dialogSource, /2D 跑位复盘/)
  assert.match(dialogSource, /原视频分析叠加/)
  assert.match(dialogSource, /活动区域图/)
  assert.match(dialogSource, /原始轨迹素材/)
  assert.match(dialogSource, /review-workspace/)
  assert.match(dialogSource, /review-stage-switch/)
  assert.match(dialogSource, /review-stage-switch__tab/)
  assert.match(dialogSource, /review-stage--idle/)
  assert.match(dialogSource, /review-stage__empty/)
  assert.match(dialogSource, /review-waiting__motion/)
  assert.match(dialogSource, /review-speed-loader/)
  assert.doesNotMatch(dialogSource, /NewsSegmentedSwitch/)
})

test('review dialog should place analysis overlay ahead of 2d replay in the tab order', () => {
  const dialogSource = readProjectFile('../src/views/basketball/venue/court/components/CourtReviewDialog.vue')

  assert.match(dialogSource, /const activeMediaTab = ref\('analysis'\)/)
  assert.match(dialogSource, /const mediaTabOrder = Object\.freeze\(\{ analysis: 0, movement: 1, activity: 2, trajectory: 3 \}\)/)
  assert.match(dialogSource, /options\.sort\(\(left, right\) => mediaTabOrder\[left\.value\] - mediaTabOrder\[right\.value\]\)/)
})

test('review dialog should keep styled picker spacing and custom scoring toggle', () => {
  const dialogSource = readProjectFile('../src/views/basketball/venue/court/components/CourtReviewDialog.vue')
  const dialogStyleSource = readProjectFile('../src/views/basketball/venue/court/components/CourtReviewDialog.css')

  assert.match(dialogSource, /review-upload__control/)
  assert.match(dialogSource, /review-status__head/)
  assert.match(dialogSource, /review-status-chip/)
  assert.match(dialogSource, /review-status__text/)
  assert.match(dialogSource, /review-close-btn/)
  assert.match(dialogSource, /review-scoring-toggle/)
  assert.match(dialogSource, /review-scoring/)
  assert.match(dialogSource, /review-scoring-toggle__caption/)
  assert.match(dialogSource, /scoringToggleId/)
  assert.match(dialogSource, /scoringMaskId/)
  assert.match(dialogSource, /show-close="false"/)

  assert.match(dialogStyleSource, /review-close-btn/)
  assert.match(dialogStyleSource, /review-upload__control/)
  assert.match(dialogStyleSource, /review-status__head/)
  assert.match(dialogStyleSource, /review-status-chip--loading/)
  assert.match(dialogStyleSource, /review-scoring-toggle svg/)
  assert.match(dialogStyleSource, /ball_toggleMotionOff9371/)
  assert.match(dialogStyleSource, /review-waiting__motion/)
  assert.match(dialogStyleSource, /review-speed-speeder/)
})
