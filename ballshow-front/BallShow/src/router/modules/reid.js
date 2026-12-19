import Layout from '@/layout'
import { createMeta } from './createMeta'

export const reidRoutes = {
  path: '/reid',
  component: Layout,
  redirect: '/reid/smart-search',
  meta: createMeta('球员检索', 'Search'),
  children: [
    { path: 'smart-search', component: () => import('@/views/reid/smart-search.vue'), name: 'ReidSmartSearch', meta: createMeta('智能检索', 'Aim') },
    { path: 'insights', component: () => import('@/views/reid/insights.vue'), name: 'ReidInsights', meta: createMeta('检索洞察', 'DataLine') },
    { path: 'query', hidden: true, redirect: (to) => ({ path: '/reid/smart-search', query: { ...to.query, mode: 'image' } }) },
    { path: 'video-search', hidden: true, redirect: (to) => ({ path: '/reid/smart-search', query: { ...to.query, mode: 'video' } }) },
    { path: 'history', hidden: true, redirect: (to) => ({ path: '/reid/insights', query: { ...to.query, tab: 'tasks', mode: 'image' } }) },
    { path: 'feedback', hidden: true, redirect: (to) => ({ path: '/reid/insights', query: { ...to.query, tab: 'feedback' } }) }
  ]
}
