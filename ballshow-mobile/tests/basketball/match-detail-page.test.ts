import { readFileSync } from 'node:fs'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const matchDetailRoute = '/pages/basketball/match-detail'
  const pageContent = readFileSync(
    new URL('../../src/pages/basketball/match-detail.vue', import.meta.url),
    'utf8'
  )
  const pagesConfig = readFileSync(new URL('../../pages.json', import.meta.url), 'utf8')
  const srcPagesConfig = readFileSync(new URL('../../src/pages.json', import.meta.url), 'utf8')

  assertEqual(
    /matchDetail:\s*'\/pages\/basketball\/match-detail'/.test(
      readFileSync(new URL('../../src/utils/pageRoutes.ts', import.meta.url), 'utf8')
    ),
    true,
    'match detail route should stay registered in pageRoutes source'
  )
  assertEqual(
    pageContent.includes("import AppPageHeader from '../_components/AppPageHeader.vue'"),
    true,
    'match detail page should import app page header'
  )
  assertEqual(
    pageContent.includes("import MatchDetailMiddleDeck from './match-detail/components/MatchDetailMiddleDeck.vue'"),
    true,
    'match detail page should import middle deck component'
  )
  assertEqual(
    pageContent.includes("import MatchDetailEngagement from './match-detail/components/MatchDetailEngagement.vue'"),
    true,
    'match detail page should import engagement component'
  )
  assertEqual(
    pageContent.includes('class="match-detail-page"'),
    true,
    'match detail page should expose page shell class'
  )
  assertEqual(
    pageContent.includes('class="match-detail-hero"'),
    true,
    'match detail page should expose hero class'
  )
  assertEqual(
    pageContent.includes('<MatchDetailMiddleDeck'),
    true,
    'match detail page should render middle deck section'
  )
  assertEqual(
    pageContent.includes('<MatchDetailEngagement'),
    true,
    'match detail page should render engagement section'
  )
  assertEqual(
    pageContent.includes('@open-focus-player="openFocusPlayer"'),
    true,
    'match detail page should keep focus player interaction in middle deck'
  )
  assertEqual(
    pageContent.includes('比赛脉络'),
    true,
    'match detail page should keep scoring trend section'
  )
  assertEqual(
    pageContent.includes('Match Detail'),
    false,
    'match detail page should not keep english topbar title'
  )
  assertEqual(
    /"path": "pages\/basketball\/match-detail"[\s\S]{0,120}"navigationStyle": "custom"/.test(pagesConfig),
    true,
    'root pages config should use custom navigation for match detail page'
  )
  assertEqual(
    /"path": "pages\/basketball\/match-detail"[\s\S]{0,120}"navigationStyle": "custom"/.test(srcPagesConfig),
    true,
    'src pages config should use custom navigation for match detail page'
  )

  console.log('Basketball match detail page tests passed.')
}

run()
