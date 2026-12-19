import Layout from '@/layout'
import { createMeta } from './createMeta'

export const legacyBasketballRoutes = {
  path: '/basketball',
  component: Layout,
  hidden: true,
  redirect: '/basketball/match',
  children: [
    { path: 'player', component: () => import('@/views/basketball/player/player/index'), name: 'Player', meta: createMeta('球员管理', 'UserFilled') },
    { path: 'team', component: () => import('@/views/basketball/player/team/index'), name: 'Team', meta: createMeta('球队管理', 'Collection') },
    { path: 'gallery', component: () => import('@/views/basketball/player/gallery/index'), name: 'Gallery', meta: createMeta('图库管理', 'PictureFilled') },
    { path: 'match', component: () => import('@/views/basketball/match/match/MatchWorkspace.vue'), name: 'Match', meta: createMeta('比赛管理', 'Calendar') },
    { path: 'shot-chart', hidden: true, redirect: to => ({ path: '/basketball/match', query: { ...to.query, panel: 'review' } }) },
    { path: 'pk', component: () => import('@/views/basketball/match/pk/index'), name: 'PlayerPk', meta: createMeta('数据PK', 'Connection', { activeMenu: '/player-data/pk' }) },
    { path: 'news', component: () => import('@/views/basketball/venue/news/index'), name: 'BasketballNews', meta: createMeta('赛事资讯', 'Bell', { activeMenu: '/lifestyle/news' }) },
    { path: 'court', component: () => import('@/views/basketball/venue/court/index'), name: 'BasketballCourt', meta: createMeta('场地预约', 'MapLocation', { activeMenu: '/lifestyle/court' }) },
    { path: 'court-review', hidden: true, redirect: (to) => ({ path: '/basketball/court', query: { ...to.query, panel: 'review' } }), name: 'BasketballCourtReview', meta: createMeta('AI 战术复盘', 'VideoPlay', { activeMenu: '/lifestyle/court' }) },
    { path: 'court-manage', component: () => import('@/views/basketball/venue/court-manage/index'), name: 'CourtManage', hidden: true, meta: createMeta('球场管理', 'EditPen', { activeMenu: '/lifestyle/court' }) },
  ]
}

export const playerDataRoutes = {
  path: '/player-data',
  component: Layout,
  redirect: '/player-data/pk',
  meta: createMeta('球员数据', 'Basketball'),
  children: [
    { path: 'pk', redirect: '/basketball/pk', meta: createMeta('数据PK', 'Connection') }
  ]
}

export const lifestyleRoutes = {
  path: '/lifestyle',
  component: Layout,
  redirect: '/lifestyle/news',
  meta: createMeta('生活广场', 'Compass'),
  children: [
    { path: 'news', redirect: '/basketball/news', meta: createMeta('赛事资讯', 'Bell') },
    { path: 'court', redirect: '/basketball/court', meta: createMeta('场地预约', 'MapLocation') },
    { path: 'market', redirect: '/market', meta: createMeta('篮途商城', 'ShoppingBag') }
  ]
}
