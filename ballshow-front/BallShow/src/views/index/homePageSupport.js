const QUICK_LINK_PRIORITY = [
  '/reid/query',
  '/reid/smart-search',
  '/ai-center/overview',
  '/ai-center/assistant',
  '/ai-center/action',
  '/user/profile/basketball',
  '/basketball/match',
  '/community/post',
  '/lifestyle/news',
  '/lifestyle/market',
  '/community/chat',
  '/user/profile'
]

const TEXT = {
  untitledPage: '\u672a\u547d\u540d\u9875\u9762',
  pageNavigation: '\u9875\u9762\u5bfc\u822a',
  enterPrefix: '\u8fdb\u5165',
  playerArchive: '\u7403\u5458\u6863\u6848',
  playerArchiveHelper: '\u6765\u81ea\u7403\u5458\u6570\u636e',
  teamProfile: '\u7403\u961f\u8d44\u6599',
  teamProfileHelper: '\u6765\u81ea\u7403\u5458\u6570\u636e',
  totalSearch: '\u7d2f\u8ba1\u68c0\u7d22',
  totalSearchHelper: '\u6765\u81ea ReID \u68c0\u7d22\u8bb0\u5f55',
  communityPosts: '\u793e\u533a\u5e16\u5b50',
  communityPostsHelper: '\u6765\u81ea\u793e\u533a\u6a21\u5757',
  newsCount: '\u8d44\u8baf\u6570\u91cf',
  newsCountHelper: '\u6765\u81ea\u751f\u6d3b\u5e7f\u573a',
  reportCount: 'AI\u62a5\u544a',
  reportCountHelper: '\u6765\u81ea AI \u80fd\u529b\u4e2d\u5fc3',
  routeCount: '\u53ef\u7528\u9875\u9762',
  routeCountHelper: '\u5f53\u524d\u9759\u6001\u8def\u7531',
  quickLinkCount: '\u5feb\u6377\u5165\u53e3',
  quickLinkCountHelper: '\u9996\u9875\u63a8\u8350\u5bfc\u822a',
  permissionCount: '\u6743\u9650\u9879',
  permissionCountHelper: '\u5f53\u524d\u8d26\u53f7',
  roleCount: '\u89d2\u8272\u6570',
  roleCountHelper: '\u5f53\u524d\u8d26\u53f7'
}

function pickNumber(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === '') {
      continue
    }
    const numericValue = Number(value)
    if (Number.isFinite(numericValue)) {
      return numericValue
    }
  }
  return null
}

function formatValue(value) {
  return new Intl.NumberFormat('zh-CN').format(value)
}

function trimText(value, maxLength = 42) {
  if (!value) {
    return ''
  }
  const text = String(value).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  if (text.length <= maxLength) {
    return text
  }
  return `${text.slice(0, maxLength)}...`
}

function createStatCard({ key, label, value, helper, accent, routePath, query }) {
  if (value === null || value === undefined) {
    return null
  }
  return {
    key,
    label,
    value: formatValue(value),
    helper,
    accentClass: `accent-${accent}`,
    routePath,
    query
  }
}

function createQuickLink(route) {
  const titles = Array.isArray(route?.title) ? route.title.filter(Boolean) : []
  const title = titles[titles.length - 1] || route?.path || TEXT.untitledPage
  const group = titles.length > 1 ? titles[titles.length - 2] : TEXT.pageNavigation
  return {
    path: route.path,
    query: route.query,
    title,
    group,
    description: trimText(`${TEXT.enterPrefix} ${group} · ${title}`, 32)
  }
}

export function buildQuickLinks(routePool = [], limit = 4) {
  const uniqueLinks = new Map()
  for (const route of routePool) {
    if (!route?.path || route.path === '/index') {
      continue
    }
    if (uniqueLinks.has(route.path)) {
      continue
    }
    uniqueLinks.set(route.path, createQuickLink(route))
  }

  return Array.from(uniqueLinks.values())
    .sort((left, right) => {
      const leftOrder = QUICK_LINK_PRIORITY.indexOf(left.path)
      const rightOrder = QUICK_LINK_PRIORITY.indexOf(right.path)
      const normalizedLeftOrder = leftOrder === -1 ? QUICK_LINK_PRIORITY.length : leftOrder
      const normalizedRightOrder = rightOrder === -1 ? QUICK_LINK_PRIORITY.length : rightOrder
      if (normalizedLeftOrder !== normalizedRightOrder) {
        return normalizedLeftOrder - normalizedRightOrder
      }
      return left.title.localeCompare(right.title, 'zh-CN')
    })
    .slice(0, limit)
}

export function buildStatCards({
  summary = {},
  totals = {},
  routeCount = 0,
  quickLinkCount = 0,
  permissionCount = 0,
  roleCount = 0,
  primaryQuickLinkPath = '/index'
} = {}) {
  const candidates = [
    createStatCard({ key: 'playerCount', label: TEXT.playerArchive, value: pickNumber(summary.playerCount, totals.playerTotal), helper: TEXT.playerArchiveHelper, accent: 1, routePath: '/basketball/player' }),
    createStatCard({ key: 'teamCount', label: TEXT.teamProfile, value: pickNumber(summary.teamCount, totals.teamTotal), helper: TEXT.teamProfileHelper, accent: 2, routePath: '/basketball/team' }),
    createStatCard({ key: 'totalSearchCount', label: TEXT.totalSearch, value: pickNumber(summary.totalSearchCount), helper: TEXT.totalSearchHelper, accent: 3, routePath: '/reid/insights', query: { tab: 'tasks', mode: 'image' } }),
    createStatCard({ key: 'postCount', label: TEXT.communityPosts, value: pickNumber(summary.postCount), helper: TEXT.communityPostsHelper, accent: 4, routePath: '/community/post' }),
    createStatCard({ key: 'newsTotal', label: TEXT.newsCount, value: pickNumber(totals.newsTotal), helper: TEXT.newsCountHelper, accent: 3, routePath: '/lifestyle/news' }),
    createStatCard({ key: 'reportTotal', label: TEXT.reportCount, value: pickNumber(totals.reportTotal), helper: TEXT.reportCountHelper, accent: 4, routePath: '/ai-center/assistant' }),
    createStatCard({ key: 'routeCount', label: TEXT.routeCount, value: pickNumber(routeCount), helper: TEXT.routeCountHelper, accent: 1, routePath: primaryQuickLinkPath }),
    createStatCard({ key: 'quickLinkCount', label: TEXT.quickLinkCount, value: pickNumber(quickLinkCount), helper: TEXT.quickLinkCountHelper, accent: 2, routePath: primaryQuickLinkPath }),
    createStatCard({ key: 'permissionCount', label: TEXT.permissionCount, value: pickNumber(permissionCount), helper: TEXT.permissionCountHelper, accent: 3, routePath: '/user/profile' }),
    createStatCard({ key: 'roleCount', label: TEXT.roleCount, value: pickNumber(roleCount), helper: TEXT.roleCountHelper, accent: 4, routePath: '/user/profile' })
  ]

  return candidates.filter(Boolean).slice(0, 4)
}

function parseReportTags(value) {
  if (!value) {
    return []
  }
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }
  try {
    const parsed = JSON.parse(value)
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim()).filter(Boolean)
    }
  } catch {
    // ignore invalid json and fall back to plain text splitting
  }
  return String(value).split(/[、,，]/).map((item) => item.trim()).filter(Boolean)
}

function resolveReportTypeLabel(reportType) {
  if (String(reportType) === '1') {
    return '进攻报告'
  }
  if (String(reportType) === '2') {
    return '防守报告'
  }
  return '综合报告'
}

export function buildHighlightSection({ newsRows = [], quickLinks = [] } = {}) {
  const visibleQuickLinks = quickLinks.slice(0, 3)
  if (Array.isArray(newsRows) && newsRows.length > 0) {
    return {
      title: '赛事速览',
      actionPath: '/lifestyle/news',
      items: newsRows.slice(0, 3).map((item) => ({
        title: trimText(item?.title || item?.newsTitle || '赛事资讯', 24),
        tag: '生活广场',
        routePath: '/lifestyle/news'
      }))
    }
  }

  return {
    title: '快捷入口',
    actionPath: visibleQuickLinks[0]?.path || '/index',
    items: visibleQuickLinks.map((item) => ({
      title: item.title,
      tag: item.group,
      routePath: item.path,
      query: item.query
    }))
  }
}

export function buildRankingSection({ hotPlayers = [], players = [], quickLinks = [] } = {}) {
  const source = Array.isArray(hotPlayers) && hotPlayers.length > 0 ? hotPlayers : players
  if (!source.length) {
    return {
      title: '推荐入口',
      metricLabel: '快速进入',
      items: quickLinks.slice(0, 2).map((item) => ({
        name: item.title,
        stat: item.group,
        routePath: item.path,
        query: item.query
      }))
    }
  }

  return {
    title: '热门球员',
    metricLabel: '搜索热度',
    items: source.slice(0, 4).map((item) => ({
      name: item?.playerName || item?.player_name || '未知球员',
      stat: `${pickNumber(item?.searchCount, item?.search_count, 0)} 次搜索`,
      routePath: '/basketball/player'
    }))
  }
}

export function buildReportSection({ reports = [], playerNameMap = {}, userProfile = {} } = {}) {
  if (!Array.isArray(reports) || reports.length === 0) {
    return {
      title: 'AI球员数据解读',
      items: (userProfile.quickLinks || []).slice(0, 1).map((item) => ({
        title: item.title,
        subtitle: item.group,
        badge: '',
        tags: [],
        routePath: item.path,
        query: item.query
      }))
    }
  }

  return {
    title: 'AI球员数据解读',
    items: reports.slice(0, 3).map((report) => ({
      title: playerNameMap[report?.playerId] || playerNameMap[report?.player_id] || '未知球员',
      subtitle: `${report?.season || '赛季待定'} · ${resolveReportTypeLabel(report?.reportType)}`,
      badge: '',
      tags: parseReportTags(report?.strengths).slice(0, 3),
      routePath: '/ai-center/assistant',
      query: { reportId: report.reportId }
    }))
  }
}
