import { readFileSync } from 'node:fs'
import { BASKETBALL_PAGE_ROUTES } from '../../src/utils/pageRoutes.ts'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const route = '/pages/basketball/court/booking/index'
  const pageContent = readFileSync(
    new URL('../../src/pages/basketball/court/booking/index.vue', import.meta.url),
    'utf8'
  )
  const pagesConfig = readFileSync(new URL('../../pages.json', import.meta.url), 'utf8')
  const srcPagesConfig = readFileSync(new URL('../../src/pages.json', import.meta.url), 'utf8')

  assertEqual(BASKETBALL_PAGE_ROUTES.courtBooking, route, 'court booking route should stay registered in pageRoutes')
  assertEqual(
    pageContent.includes("import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"),
    true,
    'court booking page should import workbench shell'
  )
  assertEqual(
    pageContent.includes("import BasketballHubIcon from '../../_components/BasketballHubIcon.vue'"),
    true,
    'court booking page should import basketball hub icon'
  )
  assertEqual(
    pageContent.includes('class="basketball-court-booking-page"'),
    true,
    'court booking page should expose page shell class'
  )
  assertEqual(
    pageContent.includes('class="basketball-court-booking-hero"'),
    true,
    'court booking page should expose hero class'
  )
  assertEqual(
    pageContent.includes('<BasketballHubIcon name="grid"'),
    true,
    'court booking page should use a grid icon in topbar'
  )
  assertEqual(
    /"path": "pages\/basketball\/court\/booking\/index"[\s\S]{0,120}"navigationStyle": "custom"/.test(pagesConfig),
    true,
    'root pages config should use custom navigation for court booking page'
  )
  assertEqual(
    /"path": "pages\/basketball\/court\/booking\/index"[\s\S]{0,120}"navigationStyle": "custom"/.test(srcPagesConfig),
    true,
    'src pages config should use custom navigation for court booking page'
  )

  console.log('Basketball court booking page tests passed.')
}

run()
