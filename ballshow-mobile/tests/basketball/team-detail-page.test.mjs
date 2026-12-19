import { readFileSync } from 'node:fs'

const assertEqual = (actual, expected, message) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const teamDetailRoute = '/pages/basketball/team-detail'
  const pageContent = readFileSync(
    new URL('../../src/pages/basketball/team-detail.vue', import.meta.url),
    'utf8'
  )
  const pageRoutesContent = readFileSync(new URL('../../src/utils/pageRoutes.ts', import.meta.url), 'utf8')
  const pagesConfig = readFileSync(new URL('../../pages.json', import.meta.url), 'utf8')
  const srcPagesConfig = readFileSync(new URL('../../src/pages.json', import.meta.url), 'utf8')

  assertEqual(
    pageRoutesContent.includes(`teamDetail: '${teamDetailRoute}'`),
    true,
    'team detail route should stay registered in pageRoutes'
  )
  assertEqual(
    pageContent.includes("import MobileWorkbenchPageShell from '../_components/MobileWorkbenchPageShell.vue'"),
    true,
    'team detail page should import workbench shell'
  )
  assertEqual(
    pageContent.includes("import MobileWorkbenchSectionCard from '../_components/MobileWorkbenchSectionCard.vue'"),
    true,
    'team detail page should import workbench section card'
  )
  assertEqual(
    pageContent.includes("import BasketballHubIcon from './_components/BasketballHubIcon.vue'"),
    true,
    'team detail page should import basketball hub icon'
  )
  assertEqual(
    pageContent.includes('class="team-detail-page"'),
    true,
    'team detail page should expose page shell class'
  )
  assertEqual(
    pageContent.includes('class="team-detail-hero"'),
    true,
    'team detail page should expose hero class'
  )
  assertEqual(
    pageContent.includes('<MobileWorkbenchSectionCard'),
    true,
    'team detail page should render workbench sections'
  )
  assertEqual(
    pageContent.includes('<BasketballHubIcon name="grid"'),
    true,
    'team detail page should use a grid icon in topbar'
  )
  assertEqual(
    pageContent.includes('Team Detail'),
    false,
    'team detail page should not keep english topbar title'
  )
  assertEqual(
    /"path": "pages\/basketball\/team-detail"[\s\S]{0,120}"navigationStyle": "custom"/.test(pagesConfig),
    true,
    'root pages config should use custom navigation for team detail page'
  )
  assertEqual(
    /"path": "pages\/basketball\/team-detail"[\s\S]{0,120}"navigationStyle": "custom"/.test(srcPagesConfig),
    true,
    'src pages config should use custom navigation for team detail page'
  )

  console.log('Basketball team detail page tests passed.')
}

run()
