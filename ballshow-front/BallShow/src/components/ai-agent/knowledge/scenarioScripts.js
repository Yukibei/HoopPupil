/**
 * 场景剧本库 v1
 *
 * 预定义高频场景的固定工作流模板。
 * LLM 匹配到剧本后可直接使用，无需从零生成 action 序列。
 * 每个剧本包含: 目标描述、触发词、完整步骤序列。
 */

import { matchManifestScript, getManifestScriptSummary } from '../manifest/manifestRegistry.js'

/**
 * @typedef {Object} ScenarioScript
 * @property {string} goal - 场景目标描述
 * @property {string[]} triggers - 触发关键词列表
 * @property {string} [description] - 详细说明
 * @property {Array<{action: string, payload: Object, summary?: string}>} steps - 步骤序列
 */

export const SCENARIO_SCRIPTS = {
  // ======== 链路 A: 图搜球员 ========

  'image-search-demo': {
    goal: '使用演示图片检索球员',
    triggers: ['帮我搜球员', '图搜演示', '演示图搜', '试试图片检索'],
    description: '加载内置演示图片，执行 ReID 图片检索，展示匹配结果',
    steps: [
      { action: 'navigate', payload: { route: '/reid/smart-search' }, summary: '智能检索页' },
      { action: 'load_builtin_asset', payload: { pageKey: 'reid-image-search', assetKey: 'reid-demo-image' }, summary: '演示球员图片' },
      { action: 'trigger_button', payload: { pageKey: 'reid-image-search', buttonKey: 'search-button' }, summary: '开始检索按钮' },
      { action: 'scroll_into_view', payload: { pageKey: 'reid-image-search', targetKey: 'result-panel' }, summary: '结果区域' },
      { action: 'highlight', payload: { pageKey: 'reid-image-search', targetKey: 'result-top1' }, summary: 'Top 1 匹配结果' }
    ]
  },

  'image-search-user': {
    goal: '使用用户上传的图片检索球员',
    triggers: ['上传图片搜索', '用我的图片搜', '识别这个球员'],
    description: '接收用户图片上传，执行 ReID 检索',
    steps: [
      { action: 'navigate', payload: { route: '/reid/smart-search' }, summary: '智能检索页' },
      { action: 'highlight', payload: { pageKey: 'reid-image-search', targetKey: 'upload-dropzone' }, summary: '上传区域' },
      // upload_user_asset 由用户图片触发，不在固定剧本中
      { action: 'trigger_button', payload: { pageKey: 'reid-image-search', buttonKey: 'search-button' }, summary: '开始检索按钮' },
      { action: 'scroll_into_view', payload: { pageKey: 'reid-image-search', targetKey: 'result-panel' }, summary: '结果区域' },
      { action: 'highlight', payload: { pageKey: 'reid-image-search', targetKey: 'result-top1' }, summary: 'Top 1 匹配结果' }
    ]
  },

  // ======== 链路 B: 投篮热图 ========

  'shot-chart-view': {
    goal: '查看投篮热图',
    triggers: ['看热图', '投篮热图', '命中率分布', '查看热图', '投篮数据'],
    description: '导航到热图页面，加载并展示投篮分布',
    steps: [
      { action: 'navigate', payload: { route: '/basketball/shot-chart' }, summary: '投篮热图页' },
      { action: 'highlight', payload: { pageKey: 'shot-chart', targetKey: 'filter-panel' }, summary: '筛选面板' },
      { action: 'trigger_button', payload: { pageKey: 'shot-chart', buttonKey: 'load-heatmap-btn' }, summary: '读取热图按钮' },
      { action: 'highlight', payload: { pageKey: 'shot-chart', targetKey: 'heatmap-stage' }, summary: '热图主舞台' },
      { action: 'scroll_into_view', payload: { pageKey: 'shot-chart', targetKey: 'zone-stats' }, summary: '分区统计' },
      { action: 'highlight', payload: { pageKey: 'shot-chart', targetKey: 'zone-stats' }, summary: '分区命中率数据' }
    ]
  },

  // ======== 链路 C: 图搜到报告 ========


  // ======== 补充场景 ========


  'video-search-demo': {
    goal: '使用演示视频检索球员',
    triggers: ['视频检索演示', '演示视频搜索', '视频里找球员'],
    description: '加载内置演示视频，执行视频检索，展示时间线结果',
    steps: [
      { action: 'navigate', payload: { route: '/reid/smart-search' }, summary: '智能检索页' },
      { action: 'load_builtin_asset', payload: { pageKey: 'reid-video-search', assetKey: 'reid-demo-video' }, summary: '演示视频' },
      { action: 'trigger_button', payload: { pageKey: 'reid-video-search', buttonKey: 'submit-button' }, summary: '开始检索按钮' },
      { action: 'highlight', payload: { pageKey: 'reid-video-search', targetKey: 'timeline-panel' }, summary: '时间线结果' }
    ]
  },

  'shooting-lab-demo': {
    goal: '演示投篮动作分析',
    triggers: ['投篮实验室', '骨骼分析', 'STGCN分析', '骨架分析', 'ST-GCN'],
    description: '导航到投篮实验室，加载演示视频进行 ST-GCN 骨骼动作分析',
    steps: [
      { action: 'navigate', payload: { route: '/ai-pose/stgcn' }, summary: '投篮实验室' },
      { action: 'highlight', payload: { pageKey: 'shooting-lab', targetKey: 'upload-panel' }, summary: '上传区域' },
      { action: 'load_builtin_asset', payload: { pageKey: 'shooting-lab', assetKey: 'pose-match-video' }, summary: '演示视频' },
      { action: 'trigger_button', payload: { pageKey: 'shooting-lab', buttonKey: 'analyze-button' }, summary: '开始分析按钮' },
      { action: 'highlight', payload: { pageKey: 'shooting-lab', targetKey: 'result-panel' }, summary: '分析结果' }
    ]
  },

  'pose-match-demo': {
    goal: '演示动作匹配',
    triggers: ['动作匹配演示', '匹配球星动作', '像谁的动作'],
    description: '导航到姿态匹配页面，加载演示图片进行球星动作匹配',
    steps: [
      { action: 'navigate', payload: { route: '/ai-pose/match' }, summary: '姿态匹配页' },
      { action: 'load_builtin_asset', payload: { pageKey: 'pose-match', assetKey: 'pose-match-image' }, summary: '演示投篮图片' },
      { action: 'trigger_button', payload: { pageKey: 'pose-match', buttonKey: 'match-button' }, summary: '开始匹配按钮' },
      { action: 'highlight', payload: { pageKey: 'pose-match', targetKey: 'result-panel' }, summary: '匹配结果' }
    ]
  },

  // ======== 球鞋市场 ========

  'market-browse': {
    goal: '浏览球鞋市场',
    triggers: ['球鞋市场', '看看球鞋', '买球鞋', '鞋子市场'],
    description: '导航到球鞋市场页面，展示商城列表',
    steps: [
      { action: 'navigate', payload: { route: '/market' }, summary: '球鞋市场页' },
      { action: 'highlight', payload: { pageKey: 'market', targetKey: 'tab-bar' }, summary: '功能导航' },
      { action: 'highlight', payload: { pageKey: 'market', targetKey: 'shop-area' }, summary: '球鞋商城' }
    ]
  },

  'market-publish': {
    goal: '发布一款球鞋',
    triggers: ['发布球鞋', '卖球鞋', '上架球鞋'],
    description: '导航到球鞋市场，切换到发布页签并打开发布弹窗',
    steps: [
      { action: 'navigate', payload: { route: '/market' }, summary: '球鞋市场页' },
      { action: 'set_form_value', payload: { pageKey: 'market', fieldKey: 'active-tab', value: 'publish' }, summary: '切换到我的发布' },
      { action: 'trigger_button', payload: { pageKey: 'market', buttonKey: 'publish-button' }, summary: '打开发布弹窗' },
      { action: 'highlight', payload: { pageKey: 'market', targetKey: 'publish-form' }, summary: '发布表单' }
    ]
  },

  // ======== 社区帖子 ========

  'market-lookbook': {
    goal: '打开球鞋穿搭灵感',
    triggers: ['穿搭灵感', '球鞋搭配', '穿搭推荐'],
    description: '打开球鞋市场的穿搭灵感页',
    steps: [
      { action: 'navigate', payload: { route: '/market' }, summary: '球鞋市场页' },
      { action: 'set_form_value', payload: { pageKey: 'market', fieldKey: 'active-tab', value: 'lookbook' }, summary: '切换到穿搭灵感' },
      { action: 'highlight', payload: { pageKey: 'market', targetKey: 'lookbook-area' }, summary: '穿搭灵感内容' }
    ]
  },

  'community-browse': {
    goal: '浏览社区最新动态',
    triggers: ['看帖子', '最新动态', '社区动态', '有什么帖子'],
    description: '导航到社区帖子页面，展示实时动态',
    steps: [
      { action: 'navigate', payload: { route: '/community/post' }, summary: '帖子列表页' },
      { action: 'highlight', payload: { pageKey: 'community-post', targetKey: 'feed-card' }, summary: '实时动态' },
      { action: 'scroll_into_view', payload: { pageKey: 'community-post', targetKey: 'post-list' }, summary: '帖子列表' }
    ]
  },

  'community-trending': {
    goal: '查看社区热搜',
    triggers: ['热帖', '热搜', '最火帖子', '社区热门'],
    description: '导航到社区帖子页面，展示热搜排行',
    steps: [
      { action: 'navigate', payload: { route: '/community/post' }, summary: '帖子列表页' },
      { action: 'scroll_into_view', payload: { pageKey: 'community-post', targetKey: 'trending-list' }, summary: '热搜榜' },
      { action: 'highlight', payload: { pageKey: 'community-post', targetKey: 'trending-list' }, summary: '热搜排行' }
    ]
  },

  'community-publish': {
    goal: '发布新帖子',
    triggers: ['发帖', '发个帖子', '写帖子', '发布帖子', '发条动态', '吐槽',
      '帮我发帖', '帮我发个帖子', '帮我写帖子', '帮我发布',
      '发帖说', '发个动态说', '帮我发条'],
    description: '导航到社区发帖页面，支持AI自动填充内容并发布，或引导用户手动编辑',
    steps: [
      { action: 'navigate', payload: { route: '/community/post/edit' }, summary: '打开发帖页面' },
      { action: 'upload_user_asset', payload: { pageKey: 'community-post-edit' }, summary: '上传帖子图片' },
      { action: 'set_form_value', payload: { pageKey: 'community-post-edit', fieldKey: 'content', value: '__SHARE_CONTENT__' }, summary: '填充帖子内容' },
      { action: 'trigger_button', payload: { pageKey: 'community-post-edit', buttonKey: 'submit-button' }, summary: '发布帖子' }
    ]
  },

  // ======== 互动训练 ========

  'training-start': {
    goal: '开始互动训练',
    triggers: ['开始训练', '互动训练', '摄像头训练', '我要训练'],
    description: '导航到互动训练页面，选择模式并开始训练',
    steps: [
      { action: 'navigate', payload: { route: '/ai-pose/training' }, summary: '互动训练页' },
      { action: 'highlight', payload: { pageKey: 'pose-training', targetKey: 'config-panel' }, summary: '训练配置面板' },
      { action: 'highlight', payload: { pageKey: 'pose-training', targetKey: 'mode-grid' }, summary: '训练模式选择' },
      { action: 'highlight', payload: { pageKey: 'pose-training', targetKey: 'start-button' }, summary: '开始训练按钮' }
    ]
  },

  // ======== 动作分析 ========

  'pose-analyze-demo': {
    goal: '演示动作分析',
    triggers: ['分析动作', '动作分析', '动作拆解', '分析投篮动作'],
    description: '导航到动作分析页面，加载演示素材进行分析',
    steps: [
      { action: 'navigate', payload: { route: '/ai-pose/analyze' }, summary: '动作分析页' },
      { action: 'highlight', payload: { pageKey: 'pose-analyze', targetKey: 'upload-panel' }, summary: '上传区域' },
      { action: 'load_builtin_asset', payload: { pageKey: 'pose-analyze', assetKey: 'pose-analyze-demo-image' }, summary: '演示动作图片' },
      { action: 'trigger_button', payload: { pageKey: 'pose-analyze', buttonKey: 'analyze-button' }, summary: '开始分析按钮' },
      { action: 'scroll_into_view', payload: { pageKey: 'pose-analyze', targetKey: 'result-panel' }, summary: '分析结果' },
      { action: 'highlight', payload: { pageKey: 'pose-analyze', targetKey: 'result-panel' }, summary: '分析结果详情' }
    ]
  },

  // ======== Pipeline: 跨页面完整流水线 ========



  'pipeline-analyze-video-share': {
    goal: '分析球员 → 生成视频 → 分享',
    triggers: [
      ['分析', '生成视频', '分享'],
      ['球探', '生成视频'],
      ['对标', '生成', '视频']
    ],
    description: '球探对标分析 → 生成AI视频 → 分享到社区',
    steps: [
      // Stage 1: 球探对标
      { action: 'navigate', payload: { route: '/ai-pose/scout' }, summary: '球探对标页' },
      { action: 'load_builtin_asset', payload: { pageKey: 'scout', assetKey: 'scout-demo-image' }, summary: '加载分析素材' },
      { action: 'trigger_button', payload: { pageKey: 'scout', buttonKey: 'submit-btn' }, summary: '启动球探分析' },
      { action: 'highlight', payload: { pageKey: 'scout', targetKey: 'result-dashboard' }, summary: '对标结果' },
      // Stage 2: 生成AI视频
      { action: 'navigate', payload: { route: '/ai-video' }, summary: 'AI视频生成页' },
      { action: 'set_form_value', payload: { pageKey: 'ai-video', fieldKey: 'activeTab', value: 'creative' }, summary: '切换到创意视频' },
      { action: 'highlight', payload: { pageKey: 'ai-video', targetKey: 'creative-form' }, summary: '创意视频表单' },
      // Stage 3: 分享到社区
      { action: 'navigate', payload: { route: '/community/post/edit' }, summary: '跳转到社区发帖' },
      { action: 'set_form_value', payload: { pageKey: 'community-post-edit', fieldKey: 'content', value: '__SHARE_CONTENT__' }, summary: '填充分享内容' },
      { action: 'trigger_button', payload: { pageKey: 'community-post-edit', buttonKey: 'submit-button' }, summary: '发布到社区' }
    ]
  },

  'pipeline-highlight-share': {
    goal: '从比赛原片制作球员集锦',
    triggers: [
      ['识别', '剪辑', '分享'],
      ['识别', '集锦', '分享'],
      ['球员', '剪辑', '分享'],
      ['ReID', '集锦', '分享'],
      ['图搜', '集锦', '社区']
    ],
    description: '选定球员并审核进球片段，导出后可以回看和分享到社区。',
    steps: [
      { action: 'navigate', payload: { route: '/pipeline/highlight' }, summary: '打开高光剪辑' },
      { action: 'highlight', payload: { pageKey: 'pipeline-highlight', targetKey: 'step-content' }, summary: '上传比赛原片后选择球员、审核片段并导出' }
    ]
  },

  // ======== 答辩演示：全流程一键驱动 ========

  'defense-demo-full': {
    goal: '答辩全流程演示：ReID识别 → Grad-CAM热力图 → 动作分析 → 投篮热区 → 分享社区',
    triggers: [
      '答辩演示', '全流程演示', '完整演示', '开始答辩', '一键演示',
      '演示全部功能', '展示所有功能', '系统演示'
    ],
    description: '面向竞赛答辩的完整系统演示链路，串联6大核心功能模块，AI助手全程驱动',
    steps: [
      // ── Stage 1: ReID 图片检索 (4步) ──
      { action: 'navigate', payload: { route: '/reid/smart-search' }, summary: '第一站：智能检索 — 上传球员图片进行 ReID 身份识别' },
      { action: 'load_builtin_asset', payload: { pageKey: 'reid-image-search', assetKey: 'reid-demo-image' }, summary: '加载演示球员图片' },
      { action: 'trigger_button', payload: { pageKey: 'reid-image-search', buttonKey: 'search-button' }, summary: '启动 ReID 检索引擎' },
      { action: 'highlight', payload: { pageKey: 'reid-image-search', targetKey: 'result-top1' }, summary: 'Top-1 匹配球员，相似度与置信度环可视化' },

      // ── Stage 2: Grad-CAM 可解释性热力图 (4步) ──
      { action: 'navigate', payload: { pageKey: 'reid-explain', route: '/reid/insights', query: { tab: 'explain' } }, summary: '第二站：可解释性分析 — 查看模型关注了球员的哪些特征' },
      { action: 'load_builtin_asset', payload: { pageKey: 'reid-explain', assetKey: 'reid-explain-demo-image' }, summary: '加载同一张球员图片' },
      { action: 'trigger_button', payload: { pageKey: 'reid-explain', buttonKey: 'explain-btn' }, summary: '生成 Grad-CAM 注意力热区' },
      { action: 'highlight', payload: { pageKey: 'reid-explain', targetKey: 'heatmap-area' }, summary: '热力图结果：红色高亮=模型关注区域' },

      // ── Stage 3: 姿态动作分析 (4步) ──
      { action: 'navigate', payload: { route: '/ai-pose/analyze' }, summary: '第三站：动作分析 — AI 自动拆解篮球动作' },
      { action: 'load_builtin_asset', payload: { pageKey: 'pose-analyze', assetKey: 'pose-analyze-demo-image' }, summary: '加载动作分析演示图片' },
      { action: 'trigger_button', payload: { pageKey: 'pose-analyze', buttonKey: 'analyze-button' }, summary: '启动骨架检测与动作分类' },
      { action: 'highlight', payload: { pageKey: 'pose-analyze', targetKey: 'result-panel' }, summary: '动作评分、阶段拆解、训练建议' },

      // ── Stage 4: 投篮热区 (3步) ──
      { action: 'navigate', payload: { route: '/basketball/shot-chart' }, summary: '第四站：投篮热区 — 查看球员出手分布和命中率' },
      { action: 'trigger_button', payload: { pageKey: 'shot-chart', buttonKey: 'load-heatmap-btn' }, summary: '加载投篮热力图数据' },
      { action: 'highlight', payload: { pageKey: 'shot-chart', targetKey: 'heatmap-stage' }, summary: '投篮分区：查看确认过的命中和出手次数' },






      // ── Stage 6: 分享到社区 (3步) ──
      { action: 'navigate', payload: { route: '/community/post/edit' }, summary: '第六站：分享社区 — 将分析成果发布到篮球社区' },
      { action: 'set_form_value', payload: { pageKey: 'community-post-edit', fieldKey: 'content', value: '__SHARE_CONTENT__' }, summary: '自动填充分享内容' },
      { action: 'trigger_button', payload: { pageKey: 'community-post-edit', buttonKey: 'submit-button' }, summary: '发布帖子，完成全流程闭环' }
    ]
  },

  'defense-demo-algorithm': {
    goal: '答辩算法演示：ReID检索 + Grad-CAM热力图 + 消融实验对比',
    triggers: [
      '演示算法', '算法演示', '展示算法', 'reid演示', '展示模型效果',
      '演示检索效果', '模型演示'
    ],
    description: '聚焦算法创新的精简演示链路：ReID检索→Grad-CAM可解释→消融对比',
    steps: [
      // ReID 检索
      { action: 'navigate', payload: { route: '/reid/smart-search' }, summary: '智能检索页 — 演示ReID核心算法效果' },
      { action: 'load_builtin_asset', payload: { pageKey: 'reid-image-search', assetKey: 'reid-demo-image' }, summary: '加载演示图片' },
      { action: 'trigger_button', payload: { pageKey: 'reid-image-search', buttonKey: 'search-button' }, summary: '执行ReID检索' },
      { action: 'highlight', payload: { pageKey: 'reid-image-search', targetKey: 'result-top1' }, summary: 'Top-1匹配结果及置信度' },
      // Grad-CAM 可解释
      { action: 'navigate', payload: { pageKey: 'reid-explain', route: '/reid/insights', query: { tab: 'explain' } }, summary: '切换到可解释性分析页签' },
      { action: 'load_builtin_asset', payload: { pageKey: 'reid-explain', assetKey: 'reid-explain-demo-image' }, summary: '同一图片进行可解释性分析' },
      { action: 'trigger_button', payload: { pageKey: 'reid-explain', buttonKey: 'explain-btn' }, summary: '生成Grad-CAM热区' },
      { action: 'highlight', payload: { pageKey: 'reid-explain', targetKey: 'heatmap-area' }, summary: '模型关注热区可视化' }
    ]
  },

  'defense-demo-product': {
    goal: '答辩产品演示：球探对标 → AI报告 → 社区分享',
    triggers: [
      '演示产品', '产品演示', '展示产品功能', '功能演示'
    ],
    description: '聚焦产品功能的精简演示链路：球探→报告→社区',
    steps: [
      // 球探对标
      { action: 'navigate', payload: { route: '/ai-pose/scout' }, summary: '球探对标 — 匹配NBA球星' },
      { action: 'load_builtin_asset', payload: { pageKey: 'scout', assetKey: 'scout-demo-image' }, summary: '加载演示素材' },
      { action: 'trigger_button', payload: { pageKey: 'scout', buttonKey: 'submit-btn' }, summary: '启动球探分析' },
      { action: 'highlight', payload: { pageKey: 'scout', targetKey: 'result-dashboard' }, summary: '球探对标结果' },
      // AI 报告




      // 社区分享
      { action: 'navigate', payload: { route: '/community/post/edit' }, summary: '分享到社区' },
      { action: 'set_form_value', payload: { pageKey: 'community-post-edit', fieldKey: 'content', value: '__SHARE_CONTENT__' }, summary: '填充分享内容' },
      { action: 'trigger_button', payload: { pageKey: 'community-post-edit', buttonKey: 'submit-button' }, summary: '发布帖子' }
    ]
  }
}

/**
 * 根据用户意图匹配最佳剧本
 * 同时检索静态剧本库和 manifest 动态注册的剧本
 * @param {string} intentText - 用户输入文本
 * @returns {Object|null} 匹配的剧本（含 scriptKey），或 null
 */
/**
 * 计算触发匹配分数
 * 支持两种模式:
 * 1. 精确子串: "帮我生成视频" → text.includes(trigger)
 * 2. 组合词组(数组): ["生成", "视频"] → 所有词都出现即匹配，分数=总长
 */
function scoreTrigger(text, trigger) {
  if (Array.isArray(trigger)) {
    // 组合模式: 所有 token 都要出现
    const allPresent = trigger.every(t => text.includes(t.toLowerCase()))
    return allPresent ? trigger.reduce((sum, t) => sum + t.length, 0) : 0
  }
  // 精确子串模式
  return text.includes(trigger.toLowerCase()) ? trigger.length : 0
}

export function matchScenarioScript(intentText) {
  if (!intentText || typeof intentText !== 'string') return null
  const text = intentText.toLowerCase()

  let bestMatch = null
  let bestScore = 0

  // 静态剧本
  for (const [key, script] of Object.entries(SCENARIO_SCRIPTS)) {
    for (const trigger of script.triggers) {
      const score = scoreTrigger(text, trigger)
      if (score > bestScore) {
        bestScore = score
        bestMatch = { scriptKey: key, ...script }
      }
    }
  }

  // 动态 manifest 剧本
  const manifestMatch = matchManifestScript(intentText)
  if (manifestMatch) {
    const manifestTriggerLen = Math.max(
      ...(manifestMatch.triggers || []).map(t => t.length), 0
    )
    if (manifestTriggerLen > bestScore) {
      bestMatch = manifestMatch
    }
  }

  return bestMatch
}

/**
 * 获取所有剧本的概要列表（供 LLM 选择用）
 * 包含静态剧本 + manifest 动态注册的剧本
 */
/**
 * 将触发词序列化为可读字符串
 * 普通字符串直接保留，数组型组合词显示为 "[A+B+C]" 格式
 */
function serializeTrigger(trigger) {
  if (Array.isArray(trigger)) return `[${trigger.join('+')}]`
  return trigger
}

export function getScriptSummaryForPrompt() {
  const staticSummary = Object.entries(SCENARIO_SCRIPTS).map(([key, script]) => ({
    scriptKey: key,
    goal: script.goal,
    triggers: script.triggers.map(serializeTrigger).join(', '),
    stepCount: script.steps.length
  }))
  const dynamicSummary = getManifestScriptSummary()
  const existingKeys = new Set(staticSummary.map(s => s.scriptKey))
  return [...staticSummary, ...dynamicSummary.filter(s => !existingKeys.has(s.scriptKey))]
}
