import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const assertTruthy = (value, message) => {
  if (!value) {
    throw new Error(message)
  }
}

const projectRoot = resolve(process.cwd())

const expectFile = (relativePath) => {
  const fullPath = resolve(projectRoot, relativePath)
  assertTruthy(existsSync(fullPath), `expected file to exist: ${relativePath}`)
  return fullPath
}

const expectText = (relativePath, snippet) => {
  const fullPath = expectFile(relativePath)
  const content = readFileSync(fullPath, 'utf8')
  assertTruthy(content.includes(snippet), `expected ${relativePath} to contain: ${snippet}`)
}

const expectNoText = (relativePath, snippet) => {
  const fullPath = expectFile(relativePath)
  const content = readFileSync(fullPath, 'utf8')
  assertTruthy(!content.includes(snippet), `expected ${relativePath} to not contain: ${snippet}`)
}

const run = () => {
  expectFile('src/pages/_components/MobileWorkbenchPageShell.vue')
  expectFile('src/pages/_components/MobileWorkbenchSectionCard.vue')
  expectFile('src/pages/basketball/_components/BasketballHubIcon.vue')
  expectFile('src/pages/basketball/index.vue')
  expectFile('src/pages/basketball/index.scss')
  expectFile('src/pages/basketball/_hero.scss')
  expectFile('src/pages/basketball/_bento.scss')
  expectFile('src/pages/basketball/_services.scss')
  expectFile('src/pages/basketball/useBasketballHubView.ts')

  expectText('src/pages/basketball/index.vue', 'AppPageHeader subtitle="篮球中心"')
  expectText('src/pages/basketball/index.vue', 'class="basketball-header__actions"')
  expectText('src/pages/basketball/index.vue', 'class="basketball-hero"')
  expectText('src/pages/basketball/index.vue', 'class="basketball-shell"')
  expectText('src/pages/basketball/index.vue', 'class="live-rail"')
  expectText('src/pages/basketball/index.vue', 'class="live-card"')
  expectText('src/pages/basketball/index.vue', 'class="court-list"')
  expectText('src/pages/basketball/index.vue', 'class="court-card"')
  expectText('src/pages/basketball/index.vue', 'class="quick-grid"')
  expectText('src/pages/basketball/index.vue', 'class="quick-card quick-card--primary"')
  expectText('src/pages/basketball/index.vue', '<MobileTabBar />')

  expectText('src/pages/basketball/index.scss', "@use './_hero.scss';")
  expectText('src/pages/basketball/index.scss', "@use './_bento.scss';")
  expectText('src/pages/basketball/index.scss', "@use './_services.scss';")

  expectText('src/pages/basketball/_hero.scss', '.basketball-header__actions')
  expectText('src/pages/basketball/_hero.scss', '.basketball-hero')
  expectText('src/pages/basketball/_hero.scss', '.basketball-shell')
  expectText('src/pages/basketball/_bento.scss', '.live-rail')
  expectText('src/pages/basketball/_bento.scss', '.live-card__team')
  expectText('src/pages/basketball/_bento.scss', '.live-card__meta')
  expectText('src/pages/basketball/_services.scss', '.court-list')
  expectText('src/pages/basketball/_services.scss', '.court-card')
  expectText('src/pages/basketball/_services.scss', '.quick-grid')
  expectText('src/pages/basketball/_services.scss', '.quick-card')

  expectText('src/pages/basketball/useBasketballHubView.ts', 'const heroRemoteImage = resolveDisplayImageUrl(')
  expectText('src/pages/basketball/useBasketballHubView.ts', 'const nearbyCourts = computed(() =>')
  expectText('src/pages/basketball/useBasketballHubView.ts', 'const liveMatches = computed<LiveMatchCard[]>(() =>')

  expectNoText('src/pages/basketball/index.vue', 'MobileHubPageShell')
  expectNoText('src/pages/basketball/index.vue', 'BasketballHubFeatureGroup')
  expectNoText('src/pages/basketball/index.vue', 'BasketballHubExplorerPanel')

  expectText(
    'src/pages/basketball/analytics/stats/index.vue',
    "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"
  )
  expectText(
    'src/pages/basketball/analytics/shot-chart/index.vue',
    "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"
  )
  expectText(
    'src/pages/basketball/analytics/pk/index.vue',
    "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"
  )
  expectText(
    'src/pages/basketball/court/list/index.vue',
    "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"
  )
  expectText(
    'src/pages/basketball/court/detail/index.vue',
    "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"
  )
  expectText(
    'src/pages/basketball/court/booking/index.vue',
    "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"
  )

  expectText('src/pages/basketball/analytics/stats/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/basketball/analytics/shot-chart/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/basketball/analytics/pk/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/basketball/court/list/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/basketball/court/detail/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/basketball/court/booking/index.vue', '<MobileWorkbenchSectionCard')

  console.log('Basketball page layout tests passed.')
}

run()
