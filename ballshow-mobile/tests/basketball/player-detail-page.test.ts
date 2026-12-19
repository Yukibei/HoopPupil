import { readFileSync } from 'node:fs'
import { BASKETBALL_PAGE_ROUTES } from '../../src/utils/pageRoutes.ts'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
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
  const pagesConfig = readFileSync(new URL('../../pages.json', import.meta.url), 'utf8')
  const srcPagesConfig = readFileSync(new URL('../../src/pages.json', import.meta.url), 'utf8')

  assertEqual(
    BASKETBALL_PAGE_ROUTES.playerDetail,
    playerDetailRoute,
    'player detail route should stay registered in pageRoutes'
  )
  assertEqual(
    pageContent.includes("import MobileWorkbenchPageShell from '../_components/MobileWorkbenchPageShell.vue'"),
    true,
    'player detail page should import workbench shell'
  )
  assertEqual(
    pageContent.includes("import MobileWorkbenchSectionCard from '../_components/MobileWorkbenchSectionCard.vue'"),
    true,
    'player detail page should import workbench section card'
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
    pageContent.includes('<MobileWorkbenchSectionCard'),
    true,
    'player detail page should render workbench sections'
  )
  assertEqual(
    pageContent.includes('<BasketballHubIcon name="grid"'),
    true,
    'player detail page should use a grid icon in topbar'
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
