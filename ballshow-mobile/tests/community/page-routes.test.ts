import { COMMUNITY_PAGE_ROUTES } from '../../src/utils/pageRoutes.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  assertEqual(
    COMMUNITY_PAGE_ROUTES.center,
    '/pages/community/center/index',
    'community center route should move under center directory'
  )
  assertEqual(
    COMMUNITY_PAGE_ROUTES.detail,
    '/pages/community/post/detail/index',
    'community post detail route should move under post/detail directory'
  )
  assertEqual(
    COMMUNITY_PAGE_ROUTES.create,
    '/pages/community/post/create/index',
    'community create route should move under post/create directory'
  )
  assertEqual(
    COMMUNITY_PAGE_ROUTES.articleDetail,
    '/pages/community/article/detail/index',
    'community article route should stay stable'
  )
  assertEqual(
    COMMUNITY_PAGE_ROUTES.gameDetail,
    '/pages/community/game/detail/index',
    'community game route should stay stable'
  )
  assertEqual(
    (COMMUNITY_PAGE_ROUTES as Record<string, string>).playerRating,
    '/pages/community/game/player-rating/index',
    'community player rating route should be added under game/player-rating directory'
  )

  console.log('Community page route tests passed.')
}

run()
