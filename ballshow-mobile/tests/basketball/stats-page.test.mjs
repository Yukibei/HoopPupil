import { readFileSync } from 'node:fs'

const assertEqual = (actual, expected, message) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const statsRoute = '/pages/basketball/analytics/stats/index'
  const pageContent = readFileSync(new URL('../../src/pages/basketball/analytics/stats/index.vue', import.meta.url), 'utf8')
  const sectionsStyle = readFileSync(
    new URL('../../src/pages/basketball/analytics/stats/_sections.scss', import.meta.url),
    'utf8'
  )
  const listStyle = readFileSync(new URL('../../src/pages/basketball/analytics/stats/_list.scss', import.meta.url), 'utf8')
  const tailStyle = readFileSync(new URL('../../src/pages/basketball/analytics/stats/_tail.scss', import.meta.url), 'utf8')
  const pageLogic = readFileSync(
    new URL('../../src/pages/basketball/analytics/useStatsLeaderboardPage.ts', import.meta.url),
    'utf8'
  )
  const pageRoutesContent = readFileSync(new URL('../../src/utils/pageRoutes.ts', import.meta.url), 'utf8')
  const pagesConfig = readFileSync(new URL('../../pages.json', import.meta.url), 'utf8')
  const srcPagesConfig = readFileSync(new URL('../../src/pages.json', import.meta.url), 'utf8')

  assertEqual(
    pageRoutesContent.includes(`statsLeaderboard: '${statsRoute}'`),
    true,
    'stats leaderboard route should stay registered in pageRoutes'
  )
  assertEqual(
    pageContent.includes("import AppPageHeader from '../../../_components/AppPageHeader.vue'"),
    true,
    'stats page should import app page header'
  )
  assertEqual(
    pageContent.includes("import MobileStateCard from '../../../_components/MobileStateCard.vue'"),
    true,
    'stats page should import mobile state card'
  )
  assertEqual(
    pageContent.includes("import BasketballHubIcon from '../../_components/BasketballHubIcon.vue'"),
    true,
    'stats page should import basketball hub icon'
  )
  assertEqual(pageContent.includes('class="basketball-leaderboard-page"'), true, 'stats page should expose page shell class')
  assertEqual(pageContent.includes('class="basketball-leaderboard-hero"'), true, 'stats page should expose hero class')
  assertEqual(pageContent.includes('class="basketball-leaderboard-hero__spotlight"'), true, 'stats hero should include a spotlight layer to soften the background')
  assertEqual(pageContent.includes('class="basketball-leaderboard-hero__insight-grid"'), true, 'stats hero should render insight cards to strengthen hierarchy')
  assertEqual(pageContent.includes('v-for="metric in heroMetrics"'), true, 'stats hero should render hero metrics cards')
  assertEqual(pageContent.includes('basketball-leaderboard-chip-row'), false, 'stats page should hide the five-option metric navigation')
  assertEqual(pageContent.includes('class="basketball-leaderboard-podium__score-row"'), true, 'stats podium should keep the score inline with the player body')
  assertEqual(pageContent.includes('class="basketball-leaderboard-podium__value-stack"'), false, 'stats podium should no longer reserve a detached value column')
  assertEqual(pageContent.includes('resolveAvatarFallbackText'), false, 'stats page should no longer rely on initials-only avatar fallback text')
  assertEqual(pageContent.includes('buildBasketballAvatarFallbackModel(item).label'), true, 'stats page should render a text fallback for missing avatars')
  assertEqual(pageContent.includes('buildBasketballAvatarFallbackModel(item).background'), true, 'stats page should render a styled fallback for missing avatars')
  assertEqual(pageContent.includes('buildBasketballAvatarFallbackModel(item).textColor'), true, 'stats page should render a readable fallback text color')
  assertEqual(pageContent.includes('basketball-leaderboard-switcher'), false, 'stats page should hide the horizontal mode switcher entirely')
  assertEqual(pageContent.includes('class="basketball-leaderboard-list__value-stack"'), true, 'stats list should keep a stacked value layout for denser spacing')
  assertEqual(pageContent.includes('class="basketball-leaderboard-list__context"'), true, 'stats list should render a context capsule for each player')
  assertEqual(pageContent.includes('@error="markAvatarFailed(item.playerId)"'), true, 'stats page should mark failed avatars and fallback gracefully')
  assertEqual(pageContent.includes('class="basketball-leaderboard-actions__eyebrow"'), true, 'stats action cards should expose an eyebrow label')
  assertEqual(pageContent.includes('basketball-leaderboard-actions__orb--primary'), true, 'stats action cards should include decorative orb layers')
  assertEqual(/basketball-leaderboard-chip-row/.test(sectionsStyle), false, 'stats metric chips should be removed from the visual layout')
  assertEqual(/\.basketball-leaderboard-podium__score-row\s*\{[\s\S]*display:\s*flex;[\s\S]*flex-wrap:\s*wrap;/.test(sectionsStyle), true, 'stats podium should expose a compact inline score row')
  assertEqual(/\.basketball-leaderboard-list__item\s*\{[\s\S]*align-items:\s*stretch;/.test(listStyle), true, 'stats list item should stretch content to use card height more efficiently')
  assertEqual(
    /\.basketball-leaderboard-actions__card--primary\s*\{[\s\S]*background:\s*linear-gradient/.test(tailStyle),
    true,
    'stats primary action card should keep a gradient showcase style'
  )
  assertEqual(pageLogic.includes('topLimit: 10'), false, 'stats page logic should not build leaderboard locally with hardcoded topLimit')
  assertEqual(pageLogic.includes('getBasketballLeaderboardSnapshot(10)'), true, 'stats page logic should request realtime leaderboard snapshot from backend')
  assertEqual(
    /"path": "pages\/basketball\/analytics\/stats\/index"[\s\S]{0,120}"navigationStyle": "custom"/.test(pagesConfig),
    true,
    'root pages config should use custom navigation for stats page'
  )
  assertEqual(
    /"path": "pages\/basketball\/analytics\/stats\/index"[\s\S]{0,120}"navigationStyle": "custom"/.test(srcPagesConfig),
    true,
    'src pages config should use custom navigation for stats page'
  )

  console.log('Basketball stats page tests passed.')
}

run()
