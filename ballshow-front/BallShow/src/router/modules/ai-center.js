import Layout from '@/layout'
import { createMeta } from './createMeta'

export const aiCenterRoutes = {
  path: '/ai-center',
  component: Layout,
  redirect: '/ai-center/overview',
  meta: createMeta('AI 能力中心', 'Cpu'),
  children: [
    { path: 'assistant', component: () => import('@/views/ai-center/assistant.vue'), name: 'AiCenterAssistant', meta: createMeta('AI 助手', 'ChatDotRound', { hideFloatingAiChat: true }) },
    { path: 'overview', component: () => import('@/views/ai-center/overview/index.vue'), name: 'AiCenterOverview', meta: createMeta('AI展示台', 'MagicStick') },
    { path: 'action', redirect: '/ai-pose/analyze', name: 'AiCenterAction', meta: createMeta('动作分析', 'Promotion') },
    { path: 'shooting-lab', component: () => import('@/views/ai-pose/labs/shooting-lab/index.vue'), name: 'AiCenterShootingLab', hidden: true, meta: createMeta('DTW 投篮实验室', 'Promotion', { activeMenu: '/ai-center/overview' }) }
  ]
}

export const legacyAiVideoRoutes = {
  path: '/ai-video',
  component: Layout,
  hidden: true,
  children: [
    { path: '', component: () => import('@/views/ai-video/index'), name: 'AiVideo', meta: createMeta('AI视频', 'VideoPlay', { activeMenu: '/ai-center/overview' }) }
  ]
}

export const legacyAiAvatarRoutes = {
  path: '/ai-avatar',
  component: Layout,
  hidden: true,
  children: [
    { path: '', component: () => import('@/views/ai-avatar/index'), name: 'AiAvatar', meta: createMeta('AI头像', 'Avatar', { activeMenu: '/ai-center/overview' }) }
  ]
}
