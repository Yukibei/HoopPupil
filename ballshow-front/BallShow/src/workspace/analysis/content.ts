interface AnalysisStep { title: string; description: string }
interface AnalysisIntro { english: string; title: string; description: string; steps: AnalysisStep[] }

export const analysisIntros = {
  insights: {
    english: 'RETRIEVAL INSIGHTS', title: '把每次检索，连成可回看的线索。',
    description: '从任务记录进入结果，在趋势、解释和人工反馈之间交叉核对。',
    steps: [{ title: '看趋势', description: '回顾任务与匹配分布' }, { title: '查记录', description: '定位图片或视频任务' }, { title: '做复核', description: '解释结果，整理反馈' }]
  },
  analyze: {
    english: 'MOVEMENT ANALYSIS', title: '看清动作细节，找到训练重点。',
    description: '选择图片或视频，结合动作评分、骨架关键点与阶段分析，回看需要调整的动作。',
    steps: [{ title: '选择素材', description: '单帧图片或完整动作视频' }, { title: '拆解动作', description: '查看评分与关键点' }, { title: '回看建议', description: '结合证据调整训练' }]
  },
  match: {
    english: 'POSE MATCHING', title: '找到相似动作，再看清差异。',
    description: '以姿态匹配为起点，对照球星样本与相似度，保留每次匹配的记录。',
    steps: [{ title: '上传动作', description: '选择图片或短视频' }, { title: '姿态匹配', description: '比较候选样本与相似度' }, { title: '对照回看', description: '查看结果与匹配历史' }]
  },
  scout: {
    english: 'PLAYER BENCHMARK', title: '从动作特征，找到你的对标方向。',
    description: '把身体特征、动作维度和候选球星放在同一份对标结果里，逐项核对分析依据。',
    steps: [{ title: '提交素材', description: '上传动作图片或视频' }, { title: '多维对标', description: '查看匹配维度与球星' }, { title: '阅读报告', description: '回顾评价与历史记录' }]
  },
  report: {
    english: 'SCOUT REPORT', title: '把球员观察，整理成一份完整报告。',
    description: '选定球员、赛季与观察维度，先看摘要和关键结论，再展开正文与历史报告。',
    steps: [{ title: '确定对象', description: '选择球员、赛季和类型' }, { title: '生成报告', description: '跟踪当前任务进度' }, { title: '阅读归档', description: '查看结论与历史报告' }]
  },
  dtw: {
    english: 'DTW SHOOTING LAB', title: '沿着时间轴，对照一次完整投篮。',
    description: '将动作时序与标准模板对齐，联动查看关节偏差、动力学曲线和投篮画像。',
    steps: [{ title: '选择模板', description: '上传投篮片段并设定模板' }, { title: '时序对齐', description: '查看各关节对标结果' }, { title: '分析偏差', description: '结合曲线和画像复核' }]
  },
  stgcn: {
    english: 'SKELETON ACTION RECOGNITION', title: '让骨架序列，说明动作是什么。',
    description: '查看模型输出的动作标签与候选置信度，在骨架回放中核对分类结果。',
    steps: [{ title: '输入素材', description: '选择单图或短视频' }, { title: '识别动作', description: '查看 Top-N 候选标签' }, { title: '骨架回放', description: '逐帧核对动作序列' }]
  }
} satisfies Record<string, AnalysisIntro>

export type AnalysisIntroPage = keyof typeof analysisIntros
