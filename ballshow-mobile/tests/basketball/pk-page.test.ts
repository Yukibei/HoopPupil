import { readFileSync } from 'node:fs'
import { BASKETBALL_PAGE_ROUTES } from '../../src/utils/pageRoutes.ts'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const pkRoute = '/pages/basketball/analytics/pk/index'
  const pageContent = readFileSync(
    new URL('../../src/pages/basketball/analytics/pk/index.vue', import.meta.url),
    'utf8'
  )
  const pagesConfig = readFileSync(new URL('../../pages.json', import.meta.url), 'utf8')
  const srcPagesConfig = readFileSync(new URL('../../src/pages.json', import.meta.url), 'utf8')

  assertEqual(BASKETBALL_PAGE_ROUTES.pk, pkRoute, 'basketball pk route should stay registered in pageRoutes')
  assertEqual(
    pageContent.includes("import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"),
    true,
    'basketball pk page should import workbench shell'
  )
  assertEqual(
    pageContent.includes("import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'"),
    true,
    'basketball pk page should import workbench section card'
  )
  assertEqual(
    pageContent.includes("import BasketballHubIcon from '../../_components/BasketballHubIcon.vue'"),
    true,
    'basketball pk page should import basketball hub icon'
  )
  assertEqual(
    pageContent.includes('class="basketball-pk-page"'),
    true,
    'basketball pk page should expose page shell class'
  )
  assertEqual(
    pageContent.includes('class="basketball-pk-hero"'),
    true,
    'basketball pk page should expose hero class'
  )
  assertEqual(
    pageContent.includes('<BasketballHubIcon name="grid"'),
    true,
    'basketball pk page should use a grid icon in topbar'
  )
  assertEqual(
    pageContent.includes('Basketball PK'),
    false,
    'basketball pk page should not keep english hero eyebrow'
  )
  assertEqual(
    /"path": "pages\/basketball\/analytics\/pk\/index"[\s\S]{0,120}"navigationStyle": "custom"/.test(pagesConfig),
    true,
    'root pages config should use custom navigation for basketball pk page'
  )
  assertEqual(
    /"path": "pages\/basketball\/analytics\/pk\/index"[\s\S]{0,120}"navigationStyle": "custom"/.test(srcPagesConfig),
    true,
    'src pages config should use custom navigation for basketball pk page'
  )

  console.log('Basketball PK page tests passed.')
}

run()
