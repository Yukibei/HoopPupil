import {
  getCommunityPlayerRatingById,
  listCommunityGamePlayerCards
} from '../../src/pages/community/game/player-rating/player-rating-directory.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertTruthy = (value: unknown, message: string) => {
  if (!value) {
    throw new Error(message)
  }
}

const run = () => {
  const cards = listCommunityGamePlayerCards('game-spring-city-semifinal')

  assertEqual(cards.length, 4, 'player cards should expose curated player entry list')
  assertEqual(cards[0]?.playerId, 'player-gu-ran', 'player cards should keep configured order')
  assertEqual(cards[1]?.ratingText, '4.5 分', 'player card should expose rating summary')
  assertEqual(cards[3]?.entryLabel, '去评价', 'player card should expose entry label')

  const detail = getCommunityPlayerRatingById('game-spring-city-semifinal', 'player-gu-ran')

  assertTruthy(detail, 'player rating detail should locate player by game and player id')
  assertEqual(detail?.summaryCards.length, 3, 'player rating detail should expose summary cards')
  assertEqual(detail?.tagStats.length, 4, 'player rating detail should expose tag stats')
  assertEqual(detail?.reviewList[0]?.authorName, '岑北', 'player rating detail should expose review list')
  assertEqual(detail?.recommendedTags[2], '关键球敢接管', 'player rating detail should expose interactive tag presets')
  assertEqual(detail?.relatedPosts[0]?.postId, '143', 'player rating detail should expose related posts')

  console.log('Community player rating tests passed.')
}

run()
