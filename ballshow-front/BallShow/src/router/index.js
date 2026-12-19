import { createRouter, createWebHistory } from 'vue-router'
import ParentView from '@/components/ParentView'
import Layout from '@/layout'
import {
  legacyBasketballRoutes,
  lifestyleRoutes,
  playerDataRoutes
} from './modules/basketball'
import {
  aiCenterRoutes,
  legacyAiAvatarRoutes,
  legacyAiVideoRoutes
} from './modules/ai-center'
import { legacyAiPoseRoutes } from './modules/ai-pose'
import { createMeta } from './modules/createMeta'
import { reidRoutes } from './modules/reid'
import { pipelineRoutes } from './modules/pipeline'
import { installDynamicImportRecovery } from './dynamicImportRecovery'

const legacyMarketRoutes = {
  path: '/market',
  component: Layout,
  hidden: true,
  children: [
    { path: '', component: () => import('@/views/market/index'), name: 'MarketShoe', meta: createMeta('球鞋市场', 'ShoppingBag', { activeMenu: '/lifestyle/market' }) },
    { path: 'virtual', component: () => import('@/views/market/virtual/index.vue'), name: 'MarketVirtualStore', meta: createMeta('虚拟商城', 'ShoppingBag', { activeMenu: '/lifestyle/market', hideFloatingNavigation: true, workspaceHidden: true, agentAccessible: true }) }
  ]
}

const legacySystemRoutes = {
  path: '/system',
  component: Layout,
  hidden: true,
  redirect: '/system/user',
  roles: ['admin'],
  children: [
    { path: 'user', component: () => import('@/views/system/user/index'), name: 'LegacySystemUser', meta: createMeta('用户管理', 'User', { activeMenu: '/debug/legacy-system/user' }) },
    { path: 'role', component: () => import('@/views/system/role/index'), name: 'LegacySystemRole', meta: createMeta('角色管理', 'UserFilled', { activeMenu: '/debug/legacy-system/role' }) },
    { path: 'menu', component: () => import('@/views/system/menu/index'), name: 'LegacySystemMenu', meta: createMeta('菜单管理', 'Menu', { activeMenu: '/debug/legacy-system/menu' }) },
    { path: 'dept', component: () => import('@/views/system/dept/index'), name: 'LegacySystemDept', meta: createMeta('部门管理', 'OfficeBuilding', { activeMenu: '/debug/legacy-system/dept' }) },
    { path: 'post', component: () => import('@/views/system/post/index'), name: 'LegacySystemPost', meta: createMeta('岗位管理', 'Briefcase', { activeMenu: '/debug/legacy-system/post' }) },
    { path: 'dict', component: () => import('@/views/system/dict/index'), name: 'LegacySystemDict', meta: createMeta('字典管理', 'Collection', { activeMenu: '/debug/legacy-system/dict' }) },
    { path: 'config', component: () => import('@/views/system/config/index'), name: 'LegacySystemConfig', meta: createMeta('参数设置', 'Tools', { activeMenu: '/debug/legacy-system/config' }) },
    { path: 'notice', component: () => import('@/views/system/notice/index'), name: 'LegacySystemNotice', meta: createMeta('通知公告', 'Bell', { activeMenu: '/debug/legacy-system/notice' }) },
    { path: 'user-auth/role/:userId(\\d+)', component: () => import('@/views/system/user/authRole'), name: 'LegacySystemUserAuthRole', hidden: true, meta: createMeta('分配角色', 'CircleCheck', { activeMenu: '/debug/legacy-system/user' }) },
    { path: 'role-auth/user/:roleId(\\d+)', component: () => import('@/views/system/role/authUser'), name: 'LegacySystemRoleAuthUser', hidden: true, meta: createMeta('分配用户', 'User', { activeMenu: '/debug/legacy-system/role' }) },
    { path: 'dict-data/index/:dictId(\\d+)', component: () => import('@/views/system/dict/data'), name: 'LegacySystemDictData', hidden: true, meta: createMeta('字典数据', 'CollectionTag', { activeMenu: '/debug/legacy-system/dict' }) }
  ]
}

const legacyMonitorRoutes = {
  path: '/monitor',
  component: Layout,
  hidden: true,
  redirect: '/monitor/online',
  roles: ['admin'],
  children: [
    { path: 'online', component: () => import('@/views/monitor/online/index'), name: 'LegacyMonitorOnline', meta: createMeta('在线用户', 'User', { activeMenu: '/debug/legacy-monitor/online' }) },
    { path: 'logininfor', component: () => import('@/views/monitor/logininfor/index'), name: 'LegacyMonitorLogininfor', meta: createMeta('登录日志', 'Key', { activeMenu: '/debug/legacy-monitor/logininfor' }) },
    { path: 'operlog', component: () => import('@/views/monitor/operlog/index'), name: 'LegacyMonitorOperlog', meta: createMeta('操作日志', 'Document', { activeMenu: '/debug/legacy-monitor/operlog' }) },
    { path: 'job', component: () => import('@/views/monitor/job/index'), name: 'LegacyMonitorJob', meta: createMeta('定时任务', 'AlarmClock', { activeMenu: '/debug/legacy-monitor/job' }) },
    { path: 'server', component: () => import('@/views/monitor/server/index'), name: 'LegacyMonitorServer', meta: createMeta('服务监控', 'Cpu', { activeMenu: '/debug/legacy-monitor/server' }) },
    { path: 'cache', component: () => import('@/views/monitor/cache/index'), name: 'LegacyMonitorCache', meta: createMeta('缓存监控', 'DataBoard', { activeMenu: '/debug/legacy-monitor/cache' }) },
    { path: 'druid', component: () => import('@/views/monitor/druid/index'), name: 'LegacyMonitorDruid', meta: createMeta('SQL监控', 'Coin', { activeMenu: '/debug/legacy-monitor/druid' }) },
    { path: 'job-log/index/:jobId(\\d+)', component: () => import('@/views/monitor/job/log'), name: 'LegacyMonitorJobLog', hidden: true, meta: createMeta('调度日志', 'Operation', { activeMenu: '/debug/legacy-monitor/job' }) }
  ]
}

const legacyToolRoutes = {
  path: '/tool',
  component: Layout,
  hidden: true,
  redirect: '/tool/gen',
  roles: ['admin'],
  children: [
    { path: 'gen', component: () => import('@/views/tool/gen/index'), name: 'LegacyToolGen', meta: createMeta('代码生成', 'Grid', { activeMenu: '/debug/legacy-tool/gen' }) },
    { path: 'build', component: () => import('@/views/tool/build/index'), name: 'LegacyToolBuild', meta: createMeta('构建工具', 'Box', { activeMenu: '/debug/legacy-tool/build' }) },
    { path: 'swagger', component: () => import('@/views/tool/swagger/index'), name: 'LegacyToolSwagger', meta: createMeta('接口文档', 'DocumentCopy', { activeMenu: '/debug/legacy-tool/swagger' }) },
    { path: 'gen-edit/index/:tableId(\\d+)', component: () => import('@/views/tool/gen/editTable'), name: 'LegacyToolGenEdit', hidden: true, meta: createMeta('编辑代码', 'Edit', { activeMenu: '/debug/legacy-tool/gen' }) }
  ]
}

const debugRoutes = {
  path: '/debug',
  component: Layout,
  redirect: '/debug/legacy-basketball/player',
  alwaysShow: true,
  roles: ['admin'],
  meta: createMeta('调试入口', 'Tools'),
  children: [
    {
      path: 'legacy-basketball',
      component: ParentView,
      redirect: '/debug/legacy-basketball/player',
      alwaysShow: true,
      name: 'DebugLegacyBasketball',
      meta: createMeta('旧版篮球页', 'FolderOpened'),
      children: [
        { path: 'player', component: () => import('@/views/basketball/player/player/index'), name: 'DebugLegacyPlayer', meta: createMeta('球员管理', 'UserFilled') },
        { path: 'team', component: () => import('@/views/basketball/player/team/index'), name: 'DebugLegacyTeam', meta: createMeta('球队管理', 'Collection') },
        { path: 'gallery', component: () => import('@/views/basketball/player/gallery/index'), name: 'DebugLegacyGallery', meta: createMeta('图库管理', 'PictureFilled') },
        { path: 'match', redirect: '/basketball/match', name: 'DebugLegacyMatch', meta: createMeta('比赛管理', 'Calendar') },
        { path: 'court-manage', component: () => import('@/views/basketball/venue/court-manage/index'), name: 'DebugLegacyCourtManage', meta: createMeta('球场管理', 'EditPen') }
      ]
    },
    {
      path: 'legacy-ai',
      component: ParentView,
      redirect: '/debug/legacy-ai/pose-match',
      alwaysShow: true,
      name: 'DebugLegacyAi',
      meta: createMeta('旧版AI页', 'Opportunity'),
      children: [
        { path: 'pose-match', component: () => import('@/views/ai-pose/pages/match/index.vue'), name: 'DebugLegacyPoseMatch', meta: createMeta('姿态匹配', 'Guide') },
        { path: 'pose-scout', component: () => import('@/views/ai-pose/pages/scout/index.vue'), name: 'DebugLegacyPoseScout', meta: createMeta('球探对标', 'Trophy') },
        { path: 'pose-training', component: () => import('@/views/ai-pose/training/index.vue'), name: 'DebugLegacyPoseTraining', meta: createMeta('互动训练', 'VideoCamera') },
        { path: 'avatar', component: () => import('@/views/ai-avatar/index'), name: 'DebugLegacyAiAvatar', meta: createMeta('AI头像', 'Avatar') }
      ]
    },
    {
      path: 'legacy-system',
      component: ParentView,
      redirect: '/debug/legacy-system/user',
      alwaysShow: true,
      name: 'DebugLegacySystem',
      meta: createMeta('旧版系统页', 'Setting'),
      children: [
        { path: 'user', redirect: '/system/user', meta: createMeta('用户管理', 'User') },
        { path: 'role', redirect: '/system/role', meta: createMeta('角色管理', 'Medal') },
        { path: 'menu', redirect: '/system/menu', meta: createMeta('菜单管理', 'Menu') },
        { path: 'dept', redirect: '/system/dept', meta: createMeta('部门管理', 'OfficeBuilding') },
        { path: 'post', redirect: '/system/post', meta: createMeta('岗位管理', 'Briefcase') },
        { path: 'dict', redirect: '/system/dict', meta: createMeta('字典管理', 'CollectionTag') },
        { path: 'config', redirect: '/system/config', meta: createMeta('参数设置', 'SetUp') },
        { path: 'notice', redirect: '/system/notice', meta: createMeta('通知公告', 'BellFilled') }
      ]
    },
    {
      path: 'legacy-monitor',
      component: ParentView,
      redirect: '/debug/legacy-monitor/online',
      alwaysShow: true,
      name: 'DebugLegacyMonitor',
      meta: createMeta('旧版监控页', 'Monitor'),
      children: [
        { path: 'online', redirect: '/monitor/online', meta: createMeta('在线用户', 'Service') },
        { path: 'logininfor', redirect: '/monitor/logininfor', meta: createMeta('登录日志', 'Key') },
        { path: 'operlog', redirect: '/monitor/operlog', meta: createMeta('操作日志', 'Files') },
        { path: 'job', redirect: '/monitor/job', meta: createMeta('定时任务', 'AlarmClock') },
        { path: 'server', redirect: '/monitor/server', meta: createMeta('服务监控', 'Odometer') },
        { path: 'cache', redirect: '/monitor/cache', meta: createMeta('缓存监控', 'DataBoard') },
        { path: 'druid', redirect: '/monitor/druid', meta: createMeta('SQL监控', 'Coin') }
      ]
    },
    {
      path: 'legacy-tool',
      component: ParentView,
      redirect: '/debug/legacy-tool/gen',
      alwaysShow: true,
      name: 'DebugLegacyTool',
      meta: createMeta('旧版工具页', 'Management'),
      children: [
        { path: 'gen', redirect: '/tool/gen', meta: createMeta('代码生成', 'Grid') },
        { path: 'build', redirect: '/tool/build', meta: createMeta('构建工具', 'Box') },
        { path: 'swagger', redirect: '/tool/swagger', meta: createMeta('接口文档', 'Reading') }
      ]
    }
  ]
}

const communityRoutes = {
  path: '/community',
  component: Layout,
  redirect: '/community/post',
  meta: createMeta('球迷社区', 'ChatLineRound'),
  children: [
    { path: 'post', component: () => import('@/views/community/post/index'), name: 'CommunityPost', meta: createMeta('帖子广场', 'List') },
    { path: 'post/detail/:postId', component: () => import('@/views/community/post/detail'), name: 'CommunityPostDetail', hidden: true, meta: createMeta('帖子详情', 'View', { activeMenu: '/community/post' }) },
    { path: 'post/edit', component: () => import('@/views/community/post/edit'), name: 'CommunityPostEdit', hidden: true, meta: createMeta('发起讨论', 'EditPen', { activeMenu: '/community/post' }) },
    { path: 'article/detail/:articleId', component: () => import('@/views/community/article/detail'), name: 'CommunityArticleDetail', hidden: true, meta: createMeta('专栏详情', 'Notebook', { activeMenu: '/community/post' }) },
    { path: 'game/:gameId', component: () => import('@/views/community/game/detail'), name: 'CommunityGameDetail', hidden: true, meta: createMeta('比赛讨论', 'Trophy', { activeMenu: '/community/post' }) },
    { path: 'game/:gameId/player/:playerId', component: () => import('@/views/community/game/player-detail'), name: 'CommunityPlayerRating', hidden: true, meta: createMeta('球员评价', 'Star', { activeMenu: '/community/post' }) },
    { path: 'follow', component: () => import('@/views/community/follow/index'), name: 'CommunityFollow', meta: createMeta('关注列表', 'Star') },
    { path: 'chat', component: () => import('@/views/community/chat/index'), name: 'CommunityChat', meta: createMeta('私信', 'ChatDotRound') }
  ]
}

export const constantRoutes = [
  { path: '/login', component: () => import('@/views/login'), hidden: true },
  { path: '/register', component: () => import('@/views/register'), hidden: true },
  { path: '/:pathMatch(.*)*', component: () => import('@/views/error/404'), hidden: true },
  { path: '/401', component: () => import('@/views/error/401'), hidden: true },
  { path: '/redirect', component: Layout, hidden: true, children: [{ path: '/redirect/:path(.*)', component: () => import('@/views/redirect/index.vue') }] },
  { path: '/', redirect: '/index' },
  { path: '/index', component: Layout, redirect: '/index', meta: createMeta('首页', 'HomeFilled'), children: [{ path: '', component: () => import('@/views/index'), name: 'Index', meta: createMeta('首页', 'HomeFilled') }] },
  { path: '/apps', component: Layout, children: [{ path: '', component: () => import('@/views/workspace/Applications.vue'), name: 'WorkspaceApplications', meta: createMeta('应用目录', 'Grid') }] },
  { path: '/dashboard', component: Layout, redirect: '/dashboard', meta: createMeta('数据大屏', 'Histogram', { affix: false, workspaceHidden: true }), children: [{ path: '', component: () => import('@/views/dashboard/index'), name: 'Dashboard', meta: createMeta('数据大屏', 'Histogram', { affix: false, workspaceHidden: true }) }] },
  { path: '/user', component: Layout, hidden: true, redirect: 'noredirect', children: [{ path: 'profile/:activeTab?', component: () => import('@/views/system/user/profile/index'), name: 'Profile', meta: createMeta('个人中心', 'User') }] },
  reidRoutes,
  pipelineRoutes,
  playerDataRoutes,
  aiCenterRoutes,
  communityRoutes,
  lifestyleRoutes,
  debugRoutes,
  legacyBasketballRoutes,
  legacyAiVideoRoutes,
  legacyAiPoseRoutes,
  legacyMarketRoutes,
  legacyAiAvatarRoutes,
  legacySystemRoutes,
  legacyMonitorRoutes,
  legacyToolRoutes
]

export { dynamicRoutes } from './dynamic'

const router = createRouter({
  history: createWebHistory(),
  routes: constantRoutes,
  scrollBehavior(to, from, savedPosition) {
    if (to.path === '/login') return { top: 0, left: 0 }
    if (savedPosition) {
      return savedPosition
    }
    return { top: 0 }
  }
})

installDynamicImportRecovery(router)

export default router
