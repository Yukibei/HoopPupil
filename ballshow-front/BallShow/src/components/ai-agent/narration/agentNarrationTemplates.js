/**
 * 动作解说模板映射
 */
export const ACTION_NARRATION_TEMPLATES = {
  navigate: (action) => {
    const route = action?.payload?.route || ''
    const nameMap = {
      '/index': '首页',
      '/reid/smart-search': '智能检索',
      '/reid/insights': '检索洞察',
      '/user/profile/basketball': '篮球资料',
      '/basketball/match': '比赛管理',
      '/player-data/pk': '数据PK',
      '/ai-center/overview': '能力总览',
      '/ai-center/assistant': 'AI 助手',
      '/ai-center/action': '动作分析',
      '/ai-video': 'AI视频',
      '/ai-pose/analyze': '动作分析',
      '/ai-pose/training': '互动训练',
      '/ai-pose/match': '姿态匹配',
      '/ai-pose/stgcn': '投篮实验室',
      '/basketball/shot-chart': '投篮复盘',
      '/lifestyle/news': '赛事资讯',
      '/lifestyle/court': '场地预约',
      '/market': '篮途商城',
      '/community/post': '帖子列表',
      '/user/profile': '个人中心'
    }
    const pageName = nameMap[route] || route
    return `让我先带你到${pageName}页面。`
  },

  load_builtin_asset: (action) => {
    const summary = action?.summary || '演示素材'
    return `我在上传区域放入${summary}。`
  },

  upload_user_asset: (action) => {
    const summary = action?.summary || '你的图片'
    return `我正在上传${summary}到检索区域。`
  },

  set_form_value: (action) => {
    const summary = action?.summary || '参数'
    return `正在设置${summary}。`
  },

  trigger_button: (action) => {
    const summary = action?.summary || '操作按钮'
    return `参数都设好了，我来点击${summary}。`
  },

  scroll_into_view: () => '让我滚动到结果区域。',

  highlight: (action) => {
    const summary = action?.summary || '目标区域'
    return `我把${summary}高亮一下，方便你看清楚。`
  },

  wait_for_result: () => '正在等待结果生成，请稍候...',

  read_result_summary: () => '让我来看看结果。',

  read_result_evidence: () => '我来读取一下详细数据。'
}
