import Layout from '@/layout'
import { createMeta } from './createMeta'

export const legacyAiPoseRoutes = {
  path: '/ai-pose',
  component: Layout,
  hidden: true,
  redirect: '/ai-pose/analyze',
  name: 'AiPose',
  children: [
    { path: 'analyze', component: () => import('@/views/ai-pose/pages/analyze/index.vue'), name: 'PoseAnalyze', meta: createMeta('姿态分析', 'Promotion', { activeMenu: '/ai-center/action' }) },
    { path: 'match', component: () => import('@/views/ai-pose/pages/match/index.vue'), name: 'PoseMatch', meta: createMeta('姿态匹配', 'Guide', { activeMenu: '/ai-center/action' }) },
    { path: 'scout', component: () => import('@/views/ai-pose/pages/scout/index.vue'), name: 'PoseScout', meta: createMeta('球探对标', 'Trophy', { activeMenu: '/ai-center/action' }) },
    { path: 'training', component: () => import('@/views/ai-pose/training/index.vue'), name: 'PoseTraining', meta: createMeta('互动训练', 'VideoCamera', { activeMenu: '/ai-center/action' }) },
    { path: 'training/progress', component: () => import('@/views/ai-pose/training/TrainingOverview.vue'), name: 'TrainingProgress', hidden: true, meta: createMeta('训练计划', 'Calendar', { activeMenu: '/ai-pose/training' }) },
    { path: 'training/achievements', component: () => import('@/views/ai-pose/training/achievements/index.vue'), name: 'TrainingAchievements', hidden: true, meta: createMeta('训练成就', 'Trophy', { activeMenu: '/ai-pose/training' }) },
    { path: 'training/plans', name: 'TrainingPlans', hidden: true, redirect: { name: 'TrainingProgress', query: { tab: 'plans' } } },
    { path: 'training/plans/:templateId', component: () => import('@/views/ai-pose/training/plans/detail.vue'), name: 'TrainingPlanDetail', hidden: true, meta: createMeta('计划详情', 'Calendar', { activeMenu: '/ai-pose/training' }) },
    { path: 'training/battle', component: () => import('@/views/ai-pose/training/battle/index.vue'), name: 'TrainingBattle', hidden: true, meta: createMeta('训练对战', 'Connection', { activeMenu: '/ai-pose/training' }) },
    { path: 'training/battle/:challengeId', component: () => import('@/views/ai-pose/training/battle/result.vue'), name: 'TrainingBattleResult', hidden: true, meta: createMeta('对战结果', 'Connection', { activeMenu: '/ai-pose/training' }) },
    { path: 'shooting-lab', redirect: '/ai-center/shooting-lab', hidden: true, meta: createMeta('DTW 投篮实验室', 'DataBoard', { activeMenu: '/ai-center/overview' }) },
    { path: 'stgcn', component: () => import('@/views/ai-pose/pages/stgcn/index.vue'), name: 'PoseStgcn', hidden: true, meta: createMeta('ST-GCN 动作识别', 'DataAnalysis', { activeMenu: '/ai-center/overview' }) },
    { path: 'report/:taskId', component: () => import('@/views/ai-pose/pages/report/index.vue'), name: 'PoseReport', hidden: true, meta: createMeta('分析报告', 'Document', { activeMenu: '/ai-center/action' }) }
  ]
}
