import Layout from '@/layout'

/**
 * 动态路由 - 系统管理、监控、工具模块
 * 需要后端权限支持
 */
export const dynamicRoutes = [
  // 系统管理
  {
    path: '/system',
    component: Layout,
    redirect: '/system/user',
    meta: { title: '系统管理', icon: 'Setting' },
    children: [
      { path: 'user', component: () => import('@/views/system/user/index'), name: 'User', meta: { title: '用户管理', icon: 'User' } },
      { path: 'role', component: () => import('@/views/system/role/index'), name: 'Role', meta: { title: '角色管理', icon: 'UserFilled' } },
      { path: 'menu', component: () => import('@/views/system/menu/index'), name: 'Menu', meta: { title: '菜单管理', icon: 'Menu' } },
      { path: 'dept', component: () => import('@/views/system/dept/index'), name: 'Dept', meta: { title: '部门管理', icon: 'OfficeBuilding' } },
      { path: 'post', component: () => import('@/views/system/post/index'), name: 'Post', meta: { title: '岗位管理', icon: 'Briefcase' } },
      { path: 'dict', component: () => import('@/views/system/dict/index'), name: 'Dict', meta: { title: '字典管理', icon: 'Dictionary' } },
      { path: 'config', component: () => import('@/views/system/config/index'), name: 'Config', meta: { title: '参数设置', icon: 'Tools' } },
      { path: 'notice', component: () => import('@/views/system/notice/index'), name: 'Notice', meta: { title: '通知公告', icon: 'Bell' } },
      // 隐藏子路由
      { path: 'user-auth', component: () => import('@/views/system/user/authRole'), name: 'AuthRole', hidden: true, meta: { title: '分配角色', activeMenu: '/system/user' } },
      { path: 'role-auth', component: () => import('@/views/system/role/authUser'), name: 'AuthUser', hidden: true, meta: { title: '分配用户', activeMenu: '/system/role' } },
      { path: 'dict-data', component: () => import('@/views/system/dict/data'), name: 'Data', hidden: true, meta: { title: '字典数据', activeMenu: '/system/dict' } }
    ]
  },
  // 系统监控
  {
    path: '/monitor',
    component: Layout,
    redirect: '/monitor/online',
    meta: { title: '系统监控', icon: 'Monitor' },
    children: [
      { path: 'online', component: () => import('@/views/monitor/online/index'), name: 'Online', meta: { title: '在线用户', icon: 'User' } },
      { path: 'logininfor', component: () => import('@/views/monitor/logininfor/index'), name: 'Logininfor', meta: { title: '登录日志', icon: 'Key' } },
      { path: 'operlog', component: () => import('@/views/monitor/operlog/index'), name: 'Operlog', meta: { title: '操作日志', icon: 'Document' } },
      { path: 'job', component: () => import('@/views/monitor/job/index'), name: 'Job', meta: { title: '定时任务', icon: 'AlarmClock' } },
      { path: 'server', component: () => import('@/views/monitor/server/index'), name: 'Server', meta: { title: '服务端监控', icon: 'Cpu' } },
      { path: 'cache', component: () => import('@/views/monitor/cache/index'), name: 'Cache', meta: { title: '缓存监控', icon: 'MemoryStick' } },
      { path: 'druid', component: () => import('@/views/monitor/druid/index'), name: 'Druid', meta: { title: 'SQL监控', icon: 'Database' } },
      // 隐藏子路由
      { path: 'job-log', component: () => import('@/views/monitor/job/log'), name: 'JobLog', hidden: true, meta: { title: '调度日志', activeMenu: '/monitor/job' } },
      { path: 'cache-list', component: () => import('@/views/monitor/cache/list'), name: 'CacheList', hidden: true, meta: { title: '缓存列表', activeMenu: '/monitor/cache' } }
    ]
  },
  // 系统工具
  {
    path: '/tool',
    component: Layout,
    redirect: '/tool/gen',
    meta: { title: '系统工具', icon: 'Tools' },
    children: [
      { path: 'gen', component: () => import('@/views/tool/gen/index'), name: 'Gen', meta: { title: '代码生成', icon: 'Grid' } },
      { path: 'build', component: () => import('@/views/tool/build/index'), name: 'Build', meta: { title: '构建工具', icon: 'Box' } },
      { path: 'swagger', component: () => import('@/views/tool/swagger/index'), name: 'Swagger', meta: { title: '接口文档', icon: 'DocumentCopy' } },
      // 隐藏子路由
      { path: 'gen-edit', component: () => import('@/views/tool/gen/editTable'), name: 'GenEdit', hidden: true, meta: { title: '编辑代码', activeMenu: '/tool/gen' } }
    ]
  }
]
