import type { Component } from 'vue'
import { Aim, Basketball, Calendar, ChatLineRound, Compass, DataAnalysis, Setting, VideoCamera } from '@element-plus/icons-vue'

export type WorkspacePageKind = '主页面' | '关联页面' | '实验功能' | '辅助工具' | '管理页面'
interface WorkspacePage {
  path: string
  title: string
  kind: WorkspacePageKind
  primary?: boolean
  icon?: Component
}
interface WorkspaceTheme {
  id: string
  title: string
  shortTitle: string
  english: string
  description: string
  icon: Component
  match: RegExp
  pages: readonly WorkspacePage[]
}

export const workspaceGroups = [
  {
    id: 'assistant', title: 'AI 助手', shortTitle: '助手', english: 'Basketball assistant', icon: ChatLineRound,
    description: '查询篮球数据、执行真实技能，管理记忆与已保存的解读。',
    match: /^\/ai-center\/assistant(\/|$)/,
    pages: [{ path: '/ai-center/assistant', title: '智能体工作区', kind: '主页面', primary: true }]
  },
  {
    id: 'analysis', title: '影像分析', shortTitle: '影像', english: 'Vision analysis', icon: Aim,
    description: '找到球员、分析动作，再回看分析结果与记录。',
    match: /^\/(reid|ai-pose(?!\/training(?:\/|$))|ai-center\/(action|shooting-lab))(\/|$)/,
    pages: [
      { path: '/reid/smart-search', title: '智能检索', kind: '主页面', primary: true },
      { path: '/ai-pose/analyze', title: '动作分析', kind: '主页面', primary: true },
      { path: '/reid/insights', title: '检索洞察', kind: '关联页面', primary: true },
      { path: '/ai-pose/match', title: '姿态匹配', kind: '关联页面' },
      { path: '/ai-pose/scout', title: '球探对标', kind: '关联页面' },
      { path: '/ai-center/shooting-lab', title: 'DTW 投篮实验室', kind: '实验功能' },
      { path: '/ai-pose/stgcn', title: 'ST-GCN 动作识别', kind: '实验功能' }
    ]
  },
  {
    id: 'studio', title: '视频创作', shortTitle: '创作', english: 'Video studio', icon: VideoCamera,
    description: '整理比赛素材、生成集锦，再进入剪辑与导出。',
    match: /^\/(pipeline|ai-video|ai-avatar|ai-center\/overview)(\/|$)/,
    pages: [
      { path: '/pipeline/highlight', title: '一键集锦', kind: '主页面', primary: true },
      { path: '/ai-video', title: 'AI视频', kind: '主页面', primary: true },
      { path: '/ai-center/overview', title: 'AI展示台', kind: '辅助工具' },
      { path: '/ai-avatar', title: 'AI头像', kind: '辅助工具' }
    ]
  },
  {
    id: 'training', title: '训练', shortTitle: '训练', english: 'Practice', icon: Basketball,
    description: '开始互动训练、执行训练计划，并回顾训练表现。',
    match: /^\/ai-pose\/training(\/|$)/,
    pages: [
      { path: '/ai-pose/training', title: '互动训练', kind: '主页面', primary: true },
      { path: '/ai-pose/training/progress', title: '训练计划', kind: '关联页面', primary: true, icon: Calendar },
      { path: '/ai-pose/training/achievements', title: '训练成就', kind: '关联页面' },
      { path: '/ai-pose/training/battle', title: '训练对战', kind: '关联页面' }
    ]
  },
  {
    id: 'data', title: '球员与比赛', shortTitle: '数据', english: 'Players & games', icon: DataAnalysis,
    description: '查看球员数据对比。',
    match: /^\/(player-data|dashboard|basketball\/pk)(\/|$)/,
    pages: [
      { path: '/basketball/pk', title: '数据PK', kind: '主页面', primary: true }
    ]
  },
  {
    id: 'community', title: '篮球社区', shortTitle: '社区', english: 'Community', icon: ChatLineRound,
    description: '浏览讨论、关注球友，通过私信继续交流。',
    match: /^\/community(\/|$)/,
    pages: [
      { path: '/community/post', title: '帖子广场', kind: '主页面', primary: true },
      { path: '/community/follow', title: '关注列表', kind: '关联页面', primary: true },
      { path: '/community/chat', title: '私信', kind: '关联页面', primary: true }
    ]
  },
  {
    id: 'discover', title: '发现', shortTitle: '发现', english: 'Explore', icon: Compass,
    description: '阅读赛事资讯、寻找球场，发现篮球生活好物。',
    match: /^\/(lifestyle|market|basketball\/(news|court|court-review))(\/|$)/,
    pages: [
      { path: '/basketball/news', title: '赛事资讯', kind: '主页面', primary: true },
      { path: '/basketball/court', title: '场地预约', kind: '主页面', primary: true },
      { path: '/market', title: '篮途商城', kind: '主页面', primary: true }
    ]
  },
  {
    id: 'manage', title: '系统与管理', shortTitle: '管理', english: 'Administration', icon: Setting,
    description: '维护业务资料、账户权限、系统配置与运行状态。',
    match: /^\/(system|monitor|tool|debug|basketball\/(player|team|gallery|match|court-manage))(\/|$)/,
    pages: [
      { path: '/basketball/player', title: '球员管理', kind: '管理页面' },
      { path: '/basketball/team', title: '球队管理', kind: '管理页面' },
      { path: '/basketball/gallery', title: '图库管理', kind: '管理页面' },
      { path: '/basketball/match', title: '比赛管理', kind: '管理页面' },
      { path: '/basketball/court-manage', title: '球场管理', kind: '管理页面' },
      { path: '/system/user', title: '用户管理', kind: '管理页面', primary: true },
      { path: '/system/role', title: '角色管理', kind: '管理页面', primary: true },
      { path: '/system/menu', title: '菜单管理', kind: '管理页面', primary: true },
      { path: '/system/dept', title: '部门管理', kind: '管理页面' },
      { path: '/system/post', title: '岗位管理', kind: '管理页面' },
      { path: '/system/dict', title: '字典管理', kind: '管理页面' },
      { path: '/system/config', title: '参数设置', kind: '管理页面' },
      { path: '/system/notice', title: '通知公告', kind: '管理页面' },
      { path: '/monitor/online', title: '在线用户', kind: '管理页面' },
      { path: '/monitor/logininfor', title: '登录日志', kind: '管理页面' },
      { path: '/monitor/operlog', title: '操作日志', kind: '管理页面' },
      { path: '/monitor/job', title: '定时任务', kind: '管理页面' },
      { path: '/monitor/server', title: '服务监控', kind: '管理页面' },
      { path: '/monitor/cache', title: '缓存监控', kind: '管理页面' },
      { path: '/monitor/druid', title: 'SQL监控', kind: '管理页面' },
      { path: '/tool/gen', title: '代码生成', kind: '管理页面' },
      { path: '/tool/build', title: '构建工具', kind: '管理页面' },
      { path: '/tool/swagger', title: '接口文档', kind: '管理页面' }
    ]
  }
] as const satisfies readonly WorkspaceTheme[]
