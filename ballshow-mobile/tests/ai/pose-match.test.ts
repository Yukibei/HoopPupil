import { readFileSync } from 'node:fs'
import { AI_PAGE_ROUTES } from '../../src/utils/pageRoutes.ts'
import { buildPoseMatchPageModel } from '../../src/pages/ai/pose/match/pose-match-directory.ts'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertTruthy = (value: unknown, message: string) => {
  if (!value) {
    throw new Error(message)
  }
}

const run = () => {
  const poseMatchRoute = '/pages/ai/pose/match/index'
  const pageContent = readFileSync(new URL('../../src/pages/ai/pose/match/index.vue', import.meta.url), 'utf8')
  const resultPanelContent = readFileSync(
    new URL('../../src/pages/ai/pose/match/_components/MatchResultPanel.vue', import.meta.url),
    'utf8'
  )

  assertEqual(
    AI_PAGE_ROUTES.poseMatch,
    poseMatchRoute,
    'pose match route should be registered in pageRoutes'
  )
  assertEqual(pageContent.includes('class="pose-match-page"'), true, 'pose match page should expose page shell class')
  assertEqual(
    resultPanelContent.includes('class="match-highlight-card"'),
    true,
    'pose match page should expose highlight card class'
  )

  const pageModel = buildPoseMatchPageModel({
    costText: '128 ms',
    topMatches: [
      {
        key: 'match-1',
        rank: 'TOP 1',
        starName: 'Stephen Curry',
        similarityText: '96.2%',
        templateImg: '/templates/curry.jpg'
      },
      {
        key: 'match-2',
        rank: 'TOP 2',
        starName: 'Klay Thompson',
        similarityText: '91.4%',
        templateImg: ''
      }
    ]
  })

  assertEqual(pageModel.summaryCards.length, 3, 'pose match page should expose 3 summary cards')
  assertEqual(pageModel.summaryCards[0]?.value, '2', 'pose match page should count candidate cards')
  assertEqual(pageModel.summaryCards[1]?.value, '96.2%', 'pose match page should expose top similarity')
  assertTruthy(
    pageModel.highlightTitle.includes('Stephen Curry'),
    'pose match page should highlight top star'
  )
  assertEqual(pageModel.candidateCards[1]?.hasTemplate, false, 'candidate card should flag missing template')
  assertEqual(pageModel.workflowSteps.length, 3, 'pose match page should provide workflow guidance')

  console.log('Pose match route tests passed.')
}

run()
