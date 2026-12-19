const TEXT = {
  eyebrow: '智瞳工作流剧场',
  title: '把一帧比赛画面，推进成一条可回看的判断链',
  subtitle:
    '这里不是单独摆几个功能卡，而是把素材进入、身份锁定、AI 解读、内容落地完整串起来，让首页底部像一张真正的球探工作台。',
  actionLabel: '进入 AI 中枢',
  workflowLabel: '流程滚筒',
  workflowHint: '悬停或点击右侧步骤，流程会像滚筒一样轮转到当前环节。',
  deliveryLabel: '结果产出',
  deliveryHint: '同一条判断链会继续长成报告、封面、话题和商城入口。'
}

const SCENES = [
  {
    key: 'capture',
    index: '01',
    eyebrow: '比赛输入',
    title: '先接住真实比赛画面',
    summary: '截图、短视频、训练片段都能成为入口，系统先保留证据，再开始判断。',
    status: '原始画面、关键帧和比赛语境已经一起入链。',
    duration: '00:03.2',
    accent: '#4f8cff',
    image: '/nba球星海报库/posters/kyrie-irving/dribble/kyrie-irving__dribble__01.jpg',
    imagePosition: '72% 6%',
    backdropPosition: 'center 22%',
    frameLabel: '比赛片段 / Q3 07:14',
    frameMeta: 'RAW EVIDENCE',
    headline: '先留证据，再推进后面的识别与分析。',
    description: '不是先下结论，而是先把球员动作、空间位置和比赛上下文保留下来。',
    proofs: ['原始片段保留', '关键镜头抽帧'],
    evidence: [
      ['样本来源', '比赛截帧'],
      ['片段长度', '12s'],
      ['进入耗时', '1.3s']
    ],
    overlays: [
      ['主镜头', '18%', '14%', '28%', '52%', 'solid'],
      ['持球区域', '36%', '43%', '24%', '20%', 'ghost'],
      ['比赛时钟', '12%', '68%', '18%', '13%', 'tag']
    ],
    outputs: [
      ['输入校验', '素材完整通过', '保留原始时间线与画面来源，后续判断可追溯。', '3 路样本', 'neutral'],
      ['镜头整理', '关键帧预处理完成', '自动抽出关键动作节点，识别阶段直接可用。', '18 帧', 'info'],
      ['上下文挂载', '比赛语境已同步', '比分、回合与持球状态已经挂到样本上。', '已完成', 'soft']
    ]
  },
  {
    key: 'identify',
    index: '02',
    eyebrow: '目标锁定',
    title: '把镜头里的目标变成可追踪对象',
    summary: '球员身份、球队线索和动作标签会被绑成同一个对象，不再只是一个框。',
    status: '主体、球队和动作场景已经重连成同一条识别链。',
    duration: '00:02.1',
    accent: '#62b0ff',
    image: '/nba球星海报库/posters/stephen-curry/shoot/stephen-curry__shoot__01.jpg',
    imagePosition: '70% 4%',
    backdropPosition: 'center 18%',
    frameLabel: '目标识别 / TOP-3',
    frameMeta: 'IDENTITY LOCK',
    headline: '谁在场、谁持球、是什么动作，会在一帧里被组织起来。',
    description: '这里不只是一个识别框，而是把球员、球队、动作和相似样本绑成完整线索。',
    proofs: ['主体锁定 98.2%', '球队线索挂接'],
    evidence: [
      ['主目标置信', '98.2%'],
      ['候选对象', '3 个'],
      ['球队线索', 'GSW']
    ],
    overlays: [
      ['Stephen Curry 98.2%', '16%', '35%', '29%', '54%', 'solid'],
      ['投篮动作', '25%', '67%', '19%', '14%', 'tag'],
      ['次级目标', '30%', '16%', '18%', '36%', 'ghost']
    ],
    outputs: [
      ['身份确认', '主目标已锁定', '球员身份与球队信息同步完成，后续分析不断链。', '98.2%', 'info'],
      ['动作标签', '动作样本已入库', '投篮、持球、无球跑位可以继续细分与复核。', '4 类标签', 'neutral'],
      ['相似样本', '历史样本可回链', '同类镜头可以直接拿来做比对说明。', 'Top 3', 'soft']
    ]
  },
  {
    key: 'report',
    index: '03',
    eyebrow: 'AI 解读',
    title: '让统计事实成为解读依据',
    summary: '动作、结果和对位趋势会被整理成可读结论，而不是停在识别层。',
    status: '报告、摘要与关键观察已经长出来，可以直接进入内容链路。',
    duration: '00:04.8',
    accent: '#ffb36b',
    image: '/nba球星海报库/posters/giannis-antetokounmpo/layup/giannis-antetokounmpo__layup__01.jpg',
    imagePosition: '72% 8%',
    backdropPosition: 'center 26%',
    frameLabel: '报告生成 / LIVE',
    frameMeta: 'AI SUMMARY',
    headline: '镜头里的动作，会继续长成摘要、观察条目和报告结构。',
    description: '查询库内可用赛季与场次，再生成有统计依据的球员解读；数据不足时明确说明。',
    proofs: ['观察结论已生成', '关键片段已标注'],
    evidence: [
      ['观察结论', '7 条'],
      ['关键指标', '4 项'],
      ['输出耗时', '4.8s']
    ],
    overlays: [
      ['冲框效率 +14%', '14%', '62%', '22%', '14%', 'tag'],
      ['主样本', '18%', '18%', '31%', '56%', 'solid'],
      ['防守干扰', '35%', '52%', '17%', '26%', 'ghost']
    ],
    outputs: [
      ['球员数据解读', '比赛观察已生成', '关键镜头、判断条目与结论已经整理完毕。', '7 条摘要', 'neutral'],
      ['对位判断', '关键回合已标注', '同类动作重新串成证据链，方便复核与展示。', '4 个片段', 'info'],
      ['内容脚本', '摘要可转成文案', '封面标题、视频说明和社区话题可以直接复用。', '可联动', 'soft']
    ]
  },
  {
    key: 'output',
    index: '04',
    eyebrow: '内容落地',
    title: '继续产出内容，再把兴趣引向装备',
    summary: '同一条判断链会继续流向封面、社区和商城，而不是只停在后台。',
    status: '用户会顺着这条链继续看内容、聊比赛、挑装备，形成第二次决策。',
    duration: '00:02.9',
    accent: '#ff7f7f',
    image: '/nba球星海报库/posters/jayson-tatum/pass/jayson-tatum__pass__01.jpg',
    imagePosition: '72% 5%',
    backdropPosition: 'center 20%',
    frameLabel: '产出联动 / READY',
    frameMeta: 'CONTENT & GEAR',
    headline: '报告不会停在后台，而是继续流向封面、社区和球鞋入口。',
    description: '从内容封面到互动话题再到商城联动，首页底部要把这件事说透。',
    proofs: ['封面模板可用', '商城推荐已挂接'],
    evidence: [
      ['封面模板', '3 套'],
      ['社区话题', '12 条'],
      ['装备推荐', '持续联动']
    ],
    overlays: [
      ['内容封面', '12%', '12%', '22%', '28%', 'tag'],
      ['主动作用样本', '19%', '39%', '29%', '52%', 'solid'],
      ['球鞋推荐', '60%', '70%', '16%', '14%', 'tag']
    ],
    outputs: [
      ['视频封面', '热点画面可直接成片', '保留关键球员与动作标签，方便一键生成封面。', '3 套模板', 'neutral'],
      ['社区互动', '讨论入口自动生成', '报告摘要继续转成标题、导语和讨论问题。', '12 条', 'info'],
      ['球鞋商城', '兴趣自然流入装备区', '从球员风格和比赛表现继续落到商品推荐。', '商城联动', 'soft']
    ]
  }
]

function formatCount(value, suffix = '') {
  const numeric = Number(value)
  if (!Number.isFinite(numeric) || numeric <= 0) return '--'
  if (numeric >= 10000) return `${(numeric / 10000).toFixed(1)}w${suffix}`
  return `${numeric}${suffix}`
}

function buildRouteSet(routePool = []) {
  return new Set(routePool.map((item) => String(item?.path || '').trim()).filter(Boolean))
}

function pickRoute(routeSet, candidates = [], fallback = '/') {
  for (const path of candidates) {
    if (routeSet.has(path)) return path
  }
  return fallback
}

function buildMetric(label, value, helper) {
  return { label, value, helper }
}

function buildEvidence([label, value]) {
  return { label, value }
}

function buildOverlay([label, top, left, width, height, tone]) {
  return { label, top, left, width, height, tone }
}

function buildOutput(routePath, [label, title, detail, value, tone]) {
  return { label, title, detail, value, routePath, tone }
}

function buildStage(item, routePath) {
  return {
    key: item.key,
    index: item.index,
    eyebrow: item.eyebrow,
    title: item.title,
    summary: item.summary,
    status: item.status,
    duration: item.duration,
    routePath,
    accent: item.accent,
    proofs: item.proofs,
    scene: {
      image: item.image,
      imagePosition: item.imagePosition,
      backdropPosition: item.backdropPosition,
      frameLabel: item.frameLabel,
      frameMeta: item.frameMeta,
      headline: item.headline,
      description: item.description,
      evidence: item.evidence.map(buildEvidence),
      overlays: item.overlays.map(buildOverlay)
    }
  }
}

export function buildVisionFlowSection({ routePool = [], totals = {} } = {}) {
  const routeSet = buildRouteSet(routePool)
  const capturePath = pickRoute(routeSet, ['/reid/smart-search', '/reid/query', '/ai-center/overview', '/ai-video'], '/reid/smart-search')
  const reportPath = pickRoute(routeSet, ['/ai-center/assistant', '/ai-center/action', '/ai-center/overview'], '/ai-center/assistant')
  const outputPath = pickRoute(routeSet, ['/ai-center/overview', '/ai-center/action', '/ai-video', '/community/post'], '/ai-center/overview')
  const marketPath = pickRoute(routeSet, ['/lifestyle/market', '/market', '/community/post'], '/lifestyle/market')
  const outputRouteMap = { capture: capturePath, identify: reportPath, report: reportPath, output: outputPath }

  const stages = SCENES.map((item) => {
    const routePath = item.key === 'report' ? reportPath : item.key === 'output' ? outputPath : capturePath
    const stage = buildStage(item, routePath)
    stage.outputs = item.outputs.map((output, index) => {
      const targetRoute = item.key === 'output' && index === 2 ? marketPath : outputRouteMap[item.key]
      return buildOutput(targetRoute, output)
    })
    if (item.key === 'output') {
      stage.outputs[2].value = formatCount(totals.shoeTotal)
      stage.scene.evidence[2].value = formatCount(totals.shoeTotal)
    }
    return stage
  })

  return {
    eyebrow: TEXT.eyebrow,
    title: TEXT.title,
    subtitle: TEXT.subtitle,
    actionLabel: TEXT.actionLabel,
    actionPath: outputPath,
    workflowLabel: TEXT.workflowLabel,
    workflowHint: TEXT.workflowHint,
    deliveryLabel: TEXT.deliveryLabel,
    deliveryHint: TEXT.deliveryHint,
    metrics: [
      buildMetric('可锁定球员', formatCount(totals.playerTotal, '+'), '真实球员档案与身份线索持续扩充'),
      buildMetric('报告样本', formatCount(totals.reportTotal), 'AI 解读结论可以回看来源与依据'),
      buildMetric('商城入口', formatCount(totals.shoeTotal), '内容、风格和装备推荐形成联动')
    ],
    stages
  }
}
