import { readFileSync } from 'node:fs'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const pageContent = readFileSync(
    new URL('../../src/pages/community/game/player-rating/index.vue', import.meta.url),
    'utf8'
  )
  const hookContent = readFileSync(
    new URL('../../src/pages/community/game/player-rating/useCommunityPlayerRatingPage.ts', import.meta.url),
    'utf8'
  )
  const styleContent = readFileSync(
    new URL('../../src/pages/community/game/player-rating/index.scss', import.meta.url),
    'utf8'
  )

  assertEqual(
    pageContent.includes("import AppPageHeader from '../../../_components/AppPageHeader.vue'"),
    true,
    'player rating page should import app page header'
  )
  assertEqual(
    pageContent.includes('MobileWorkbenchPageShell'),
    false,
    'player rating page should no longer use workbench page shell'
  )
  assertEqual(
    pageContent.includes('class="player-rating-match-hero"'),
    true,
    'player rating page should expose match hero section'
  )
  assertEqual(
    pageContent.includes('评分快照'),
    true,
    'player rating page should render rating snapshot section'
  )
  assertEqual(
    pageContent.includes('rating-star'),
    true,
    'player rating page should expose star rating interaction'
  )
  assertEqual(
    /const hasMyRating = computed\(\(\) => Boolean\(myRatingRecord\.value && toNumber\(myRatingRecord\.value\.score\) > 0\)\)/.test(hookContent),
    true,
    'player rating hook should derive hasMyRating from persisted rating record'
  )
  assertEqual(
    hookContent.includes('const gameHero = computed('),
    true,
    'player rating hook should expose match hero view model'
  )
  assertEqual(
    hookContent.includes('const ratingSnapshot = computed('),
    true,
    'player rating hook should expose rating snapshot view model'
  )
  assertEqual(
    styleContent.includes('.player-rating-match-hero'),
    true,
    'player rating page style should define match hero styles'
  )
  assertEqual(
    styleContent.includes('.rating-snapshot-card__chart'),
    true,
    'player rating page style should define snapshot chart styles'
  )

  console.log('Community player rating page tests passed.')
}

run()
