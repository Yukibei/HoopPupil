import { createPageManifest } from '../manifest/createPageManifest.js'

export default createPageManifest({
  pageKey: 'news',
  route: '/basketball/news',
  title: '赛事资讯',
  description: '浏览篮球赛事新闻资讯，支持多数据源聚合、分类筛选和AI摘要',
  intentTags: ['赛事资讯', '篮球新闻', '最新赛事', 'NBA新闻', 'CBA新闻', '比赛新闻', '看新闻', '看看新闻', '新闻资讯', '有什么新闻', '今天有什么比赛', '比赛结果', '赛事', '赛程', '最近比赛'],
  inputSchema: { required: [], optional: ['category', 'source'] },
  outputSchema: { fields: ['articleCount', 'category', 'latestTitle'] },
  elements: {
    'category-tabs': { role: 'tabs', label: '资讯分类' },
    'article-list': { role: 'list', label: '文章列表' },
    'article-detail': { role: 'result', label: '文章详情' },
    'source-panel': { role: 'display', label: '数据源状态' }
  },
  scripts: [
    {
      key: 'news-browse',
      goal: '浏览赛事资讯',
      triggers: ['赛事资讯', '篮球新闻', '看新闻', '看看新闻', '新闻资讯', '最新赛事', '有什么新闻', 'NBA新闻'],
      steps: [
        { action: 'navigate', payload: { route: '/basketball/news' }, summary: '赛事资讯页' },
        { action: 'highlight', payload: { pageKey: 'news', targetKey: 'category-tabs' }, summary: '资讯分类' },
        { action: 'highlight', payload: { pageKey: 'news', targetKey: 'article-list' }, summary: '文章列表' }
      ]
    }
  ],
  interpretResult(data) {
    if (!data) return '赛事资讯页面已加载。'
    const count = data.articleCount || 0
    const category = data.category || ''
    const latest = data.latestTitle || ''
    if (count) {
      return `已加载 ${count} 条${category ? ` ${category} 类` : ''}资讯。${latest ? `最新: ${latest}` : ''}`
    }
    return '赛事资讯已就绪。'
  }
})
