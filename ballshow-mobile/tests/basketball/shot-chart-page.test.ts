import { readFileSync } from 'node:fs'
import { BASKETBALL_PAGE_ROUTES } from '../../src/utils/pageRoutes.ts'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const shotChartRoute = '/pages/basketball/analytics/shot-chart/index'
  const pageContent = readFileSync(
    new URL('../../src/pages/basketball/analytics/shot-chart/index.vue', import.meta.url),
    'utf8'
  )
  const pagesConfig = readFileSync(new URL('../../pages.json', import.meta.url), 'utf8')
  const srcPagesConfig = readFileSync(new URL('../../src/pages.json', import.meta.url), 'utf8')

  assertEqual(
    BASKETBALL_PAGE_ROUTES.shotChart,
    shotChartRoute,
    'shot chart route should stay registered in pageRoutes'
  )
  assertEqual(
    pageContent.includes("import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"),
    true,
    'shot chart page should import workbench shell'
  )
  assertEqual(
    pageContent.includes("import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'"),
    true,
    'shot chart page should import workbench section card'
  )
  assertEqual(
    pageContent.includes("import BasketballHubIcon from '../../_components/BasketballHubIcon.vue'"),
    true,
    'shot chart page should import basketball hub icon'
  )
  assertEqual(
    pageContent.includes("import BasketballShotHeroBoard from '../_components/BasketballShotHeroBoard.vue'"),
    true,
    'shot chart page should import shot hero board'
  )
  assertEqual(
    pageContent.includes("import BasketballShotZoneList from '../../_components/BasketballShotZoneList.vue'"),
    true,
    'shot chart page should import shot zone list'
  )
  assertEqual(pageContent.includes('class="shot-chart-page"'), true, 'shot chart page should expose page shell class')
  assertEqual(pageContent.includes('class="court-chart-panel"'), true, 'shot chart page should expose court chart class')
  assertEqual(pageContent.includes('<MobileWorkbenchSectionCard'), true, 'shot chart page should render workbench sections')
  assertEqual(pageContent.includes('<BasketballHubIcon name="grid"'), true, 'shot chart page should use a grid icon in topbar')
  assertEqual(
    pageContent.includes('PREMIUM ANALYSIS'),
    false,
    'shot chart page should not keep english hero eyebrow'
  )
  assertEqual(
    pageContent.includes('SEASON FG%'),
    false,
    'shot chart page should not keep english summary label'
  )
  assertEqual(
    /"path": "pages\/basketball\/analytics\/shot-chart\/index"[\s\S]{0,120}"navigationStyle": "custom"/.test(
      pagesConfig
    ),
    true,
    'root pages config should use custom navigation for shot chart page'
  )
  assertEqual(
    /"path": "pages\/basketball\/analytics\/shot-chart\/index"[\s\S]{0,120}"navigationStyle": "custom"/.test(
      srcPagesConfig
    ),
    true,
    'src pages config should use custom navigation for shot chart page'
  )

  console.log('Basketball shot chart page tests passed.')
}

run()
