import Layout from '@/layout'
import { createMeta } from './createMeta'

export const pipelineRoutes = {
  path: '/pipeline',
  component: Layout,
  meta: createMeta('智能分析', 'MagicStick'),
  children: [
    {
      path: 'highlight',
      component: () => import('@/views/pipeline/highlight.vue'),
      name: 'PipelineHighlight',
      meta: createMeta('高光剪辑', 'VideoCamera')
    }
  ]
}
