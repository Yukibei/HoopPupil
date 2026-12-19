export interface MobileCapabilityModuleDefinition {
  key: string
  title: string
  description: string
  keywords: string[]
}

export const mobileCapabilityModuleMap: MobileCapabilityModuleDefinition[] = [
  {
    key: 'pose',
    title: 'AI 姿态',
    description: '姿态分析、姿态报告、训练计划、训练记录。',
    keywords: ['姿态', '动作', '训练', '报告']
  },
  {
    key: 'reid',
    title: 'ReID 检索',
    description: '图片检索、视频检索、检索历史。',
    keywords: ['reid', '检索', '找人', '以图搜人']
  },
  {
    key: 'ai-creation',
    title: 'AI 创作',
    description: 'AI 头像、球探对标和图片生成类工作台。',
    keywords: ['头像', '球探', '对标', '生成']
  },
  {
    key: 'basketball-data',
    title: '篮球数据',
    description: '今日比赛、球员、球队、比赛详情和投篮热区。',
    keywords: ['球员', '球队', '比赛', '赛程', '热区']
  },
  {
    key: 'community',
    title: '社区',
    description: '看帖子、发帖、赛事讨论、球鞋讨论。',
    keywords: ['社区', '帖子', '发帖', '讨论']
  },
  {
    key: 'market',
    title: '球鞋市集',
    description: '浏览球鞋、鉴定、趋势、发布和交易管理。',
    keywords: ['球鞋', '市集', '购买', '鉴定', '发布']
  }
]
