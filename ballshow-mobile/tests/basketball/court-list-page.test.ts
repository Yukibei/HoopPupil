import { readFileSync } from 'node:fs'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const route = '/pages/basketball/court/list/index'
  const pageContent = readFileSync(
    new URL('../../src/pages/basketball/court/list/index.vue', import.meta.url),
    'utf8'
  )
  const pageRoutesContent = readFileSync(new URL('../../src/utils/pageRoutes.ts', import.meta.url), 'utf8')
  const pagesConfig = readFileSync(new URL('../../pages.json', import.meta.url), 'utf8')
  const srcPagesConfig = readFileSync(new URL('../../src/pages.json', import.meta.url), 'utf8')

  assertEqual(
    pageRoutesContent.includes(`courtList: '${route}'`),
    true,
    'court list route should stay registered in pageRoutes'
  )
  assertEqual(
    pageContent.includes("import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"),
    true,
    'court list page should import workbench shell'
  )
  assertEqual(
    pageContent.includes("import BasketballHubIcon from '../../_components/BasketballHubIcon.vue'"),
    true,
    'court list page should import basketball hub icon'
  )
  assertEqual(
    pageContent.includes('class="basketball-court-list-page"'),
    true,
    'court list page should expose page shell class'
  )
  assertEqual(
    pageContent.includes('class="basketball-court-list-hero"'),
    true,
    'court list page should expose hero class'
  )
  assertEqual(
    pageContent.includes('<BasketballHubIcon name="grid"'),
    true,
    'court list page should use a grid icon in topbar'
  )
  assertEqual(
    /"path": "pages\/basketball\/court\/list\/index"[\s\S]{0,120}"navigationStyle": "custom"/.test(pagesConfig),
    true,
    'root pages config should use custom navigation for court list page'
  )
  assertEqual(
    /"path": "pages\/basketball\/court\/list\/index"[\s\S]{0,120}"navigationStyle": "custom"/.test(srcPagesConfig),
    true,
    'src pages config should use custom navigation for court list page'
  )

  console.log('Basketball court list page tests passed.')
}

run()
