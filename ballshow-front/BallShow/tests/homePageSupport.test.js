import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildHighlightSection,
  buildQuickLinks,
  buildRankingSection,
  buildReportSection,
  buildStatCards
} from '../src/views/index/homePageSupport.js'

const routePool = [
  { path: '/index', title: ['首页'] },
  { path: '/reid/query', title: ['球员检索', '智能检索'] },
  { path: '/ai-center/overview', title: ['AI 能力中心', '能力总览'] },
  { path: '/ai-center/report', title: ['AI 能力中心', '球探报告'] },
  { path: '/ai-center/action', title: ['AI 能力中心', '动作分析'] },
  { path: '/player-data/profile', title: ['球员数据', '球员档案'] },
  { path: '/community/post', title: ['球迷社区', '帖子广场'] },
  { path: '/lifestyle/news', title: ['生活广场', '赛事资讯'] },
  { path: '/lifestyle/market', title: ['生活广场', '球鞋市场'] }
]

test('buildQuickLinks should prioritize core routes and keep readable labels', () => {
  const links = buildQuickLinks(routePool, 4)

  assert.deepEqual(
    links.map((item) => ({ path: item.path, title: item.title, group: item.group })),
    [
      { path: '/reid/query', title: '智能检索', group: '球员检索' },
      { path: '/ai-center/overview', title: '能力总览', group: 'AI 能力中心' },
      { path: '/ai-center/report', title: '球探报告', group: 'AI 能力中心' },
      { path: '/ai-center/action', title: '动作分析', group: 'AI 能力中心' }
    ]
  )
})

test('buildStatCards should prioritize real business totals before workspace fallbacks', () => {
  const stats = buildStatCards({
    summary: {
      playerCount: 128,
      teamCount: 12,
      totalSearchCount: 560,
      postCount: 34
    },
    totals: {
      newsTotal: 8,
      reportTotal: 5
    },
    routeCount: 9,
    quickLinkCount: 4,
    permissionCount: 3,
    roleCount: 1
  })

  assert.deepEqual(
    stats.map((item) => ({ key: item.key, value: item.value, label: item.label })),
    [
      { key: 'playerCount', value: '128', label: '球员档案' },
      { key: 'teamCount', value: '12', label: '球队资料' },
      { key: 'totalSearchCount', value: '560', label: '累计检索' },
      { key: 'postCount', value: '34', label: '社区帖子' }
    ]
  )
})

test('buildHighlightSection should fall back to quick links when news is unavailable', () => {
  const section = buildHighlightSection({
    newsRows: [],
    quickLinks: buildQuickLinks(routePool, 3)
  })

  assert.equal(section.title, '快捷入口')
  assert.equal(section.actionPath, '/reid/query')
  assert.deepEqual(
    section.items.map((item) => ({ title: item.title, tag: item.tag })),
    [
      { title: '智能检索', tag: '球员检索' },
      { title: '能力总览', tag: 'AI 能力中心' },
      { title: '球探报告', tag: 'AI 能力中心' }
    ]
  )
})

test('buildRankingSection should use hot players when available', () => {
  const section = buildRankingSection({
    hotPlayers: [
      { playerId: 11, playerName: '张三', searchCount: 26, avgScore: 91.2 },
      { playerId: 12, playerName: '李四', searchCount: 19, avgScore: 88.5 }
    ],
    players: [],
    quickLinks: buildQuickLinks(routePool, 4)
  })

  assert.equal(section.title, '热门球员')
  assert.equal(section.metricLabel, '搜索热度')
  assert.deepEqual(
    section.items.map((item) => ({ name: item.name, stat: item.stat })),
    [
      { name: '张三', stat: '26 次搜索' },
      { name: '李四', stat: '19 次搜索' }
    ]
  )
})

test('buildReportSection should map ai reports with player names and parsed tags', () => {
  const section = buildReportSection({
    reports: [
      {
        reportId: 7,
        playerId: 11,
        season: '2025-2026',
        reportType: '1',
        overallRating: 8.7,
        strengths: '["突破","终结","对抗"]',
        status: '1'
      }
    ],
    playerNameMap: {
      11: '张三'
    },
    userProfile: {
      displayName: '测试用户',
      roles: ['ROLE_DEFAULT'],
      permissionCount: 2,
      routeCount: 9,
      quickLinks: buildQuickLinks(routePool, 3),
      vipLabel: ''
    }
  })

  assert.equal(section.title, 'AI球探报告')
  assert.deepEqual(section.items[0], {
    title: '张三',
    subtitle: '2025-2026 · 进攻报告',
    badge: '8.7',
    tags: ['突破', '终结', '对抗'],
    routePath: '/ai-center/report'
  })
})
