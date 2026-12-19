import { readFileSync } from 'node:fs'

const assertEqual = (actual, expected, message) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const playerDetailRoute = '/pages/basketball/player-detail'
  const pageContent = readFileSync(
    new URL('../../src/pages/basketball/player-detail.vue', import.meta.url),
    'utf8'
  )
  const pageRoutesContent = readFileSync(new URL('../../src/utils/pageRoutes.ts', import.meta.url), 'utf8')
  const pagesConfig = readFileSync(new URL('../../pages.json', import.meta.url), 'utf8')
  const srcPagesConfig = readFileSync(new URL('../../src/pages.json', import.meta.url), 'utf8')

  assertEqual(
    pageRoutesContent.includes(`playerDetail: '${playerDetailRoute}'`),
    true,
    'player detail route should stay registered in pageRoutes'
  )
  assertEqual(
    pageContent.includes("import AppPageHeader from '../_components/AppPageHeader.vue'"),
    true,
    'player detail page should import app page header'
  )
  assertEqual(
    pageContent.includes("import MobileStateCard from '../_components/MobileStateCard.vue'"),
    true,
    'player detail page should import mobile state card'
  )
  assertEqual(
    pageContent.includes("import BasketballHubIcon from './_components/BasketballHubIcon.vue'"),
    true,
    'player detail page should import basketball hub icon'
  )
  assertEqual(
    pageContent.includes("import BasketballShotZoneList from './_components/BasketballShotZoneList.vue'"),
    true,
    'player detail page should import basketball shot zone list'
  )
  assertEqual(
    pageContent.includes('class="player-detail-page"'),
    true,
    'player detail page should expose page shell class'
  )
  assertEqual(
    pageContent.includes('class="player-detail-hero"'),
    true,
    'player detail page should expose hero class'
  )
  assertEqual(
    pageContent.includes('const resolvedPlayerAvatar = computed(() =>'),
    true,
    'player detail page should resolve player avatar with fallback'
  )
  assertEqual(
    pageContent.includes('sourceNotes.value'),
    true,
    'player detail page should merge realtime source notes into story content'
  )
  assertEqual(
    pageContent.includes('const realtimeNote = realtimeWarning.value || dataFreshnessSummary.value'),
    true,
    'player detail page should surface realtime freshness summary'
  )
  assertEqual(
    pageContent.includes('<BasketballShotZoneList v-if="shotViewModel.zoneRows.length" :zones="shotViewModel.zoneRows" />'),
    true,
    'player detail page should render shot zone list when data exists'
  )
  assertEqual(
    pageContent.includes('class="player-detail-content-card player-detail-content-card--actions"'),
    true,
    'player detail page should expose action card section'
  )
  assertEqual(
    pageContent.includes(':back-url="BASKETBALL_PAGE_ROUTES.center"'),
    true,
    'player detail page should provide back navigation to basketball center'
  )
  assertEqual(
    pageContent.includes('Player Detail'),
    false,
    'player detail page should not keep english topbar title'
  )
  assertEqual(
    /"path": "pages\/basketball\/player-detail"[\s\S]{0,120}"navigationStyle": "custom"/.test(pagesConfig),
    true,
    'root pages config should use custom navigation for player detail page'
  )
  assertEqual(
    /"path": "pages\/basketball\/player-detail"[\s\S]{0,120}"navigationStyle": "custom"/.test(srcPagesConfig),
    true,
    'src pages config should use custom navigation for player detail page'
  )

  console.log('Basketball player detail page tests passed.')
}

run()
