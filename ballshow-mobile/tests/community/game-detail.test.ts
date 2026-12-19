import {
  getCommunityGameById,
  listCommunityGameHighlights
} from '../../src/pages/community/game/game-directory.js'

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
  const highlights = listCommunityGameHighlights()

  assertEqual(highlights.length, 2, 'game highlights should expose curated list')
  assertEqual(highlights[0]?.gameId, 'game-spring-city-semifinal', 'highlights should keep configured order')
  assertEqual(highlights[0]?.topicCount, 3, 'highlight card should expose topic count')
  assertEqual(highlights[1]?.badgeText, '赛后复盘', 'highlight card should expose badge text')

  const detail = getCommunityGameById('game-spring-city-semifinal')

  assertTruthy(detail, 'detail should locate game by id')
  assertEqual(detail?.summaryCards.length, 3, 'detail should expose summary cards')
  assertEqual(detail?.topicCards.length, 3, 'detail should expose discussion topics')
  assertEqual(detail?.hotTakes[0]?.authorName, '陆川', 'detail should expose hot takes')
  assertEqual(detail?.followUpQuestions[1], '末节最后三分钟是否该提前上双后卫提速？', 'detail should expose follow-up questions')
  assertEqual(detail?.relatedPosts[0]?.postId, '143', 'detail should link back to community posts')
  assertEqual(detail?.squadCards[0]?.summaryList[0], '首发延续双持球，开局先抢转换回合', 'detail should expose squad summary')

  console.log('Community game detail tests passed.')
}

run()
