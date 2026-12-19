export const playerDetailPageCopy = {
  headerSubtitle: '球员详情',
  heroFallbackTitle: '等待载入球员',
  heroFallbackDescription: '登录后即可查看球员身份、球队归属与赛季表现。',
  heroFallbackFootnote: '球员资料加载完成后，这里会展示他的球队信息、个人介绍与数据摘要。',
  loginTitle: '登录后查看球员详情',
  loginMessage: '登录后可查看球员资料、所属球队、赛季场均与投篮热区。',
  loginButton: '去登录',
  errorTitle: '球员详情加载失败',
  loadingMessage: '正在同步球员资料...',
  missingInitial: '球',
  metricSeasonLabel: '赛季',
  metricGamesLabel: '出场',
  metricHeatLabel: '热区命中率',
  metaHeightLabel: '身高',
  metaWeightLabel: '体重',
  metaStatusLabel: '状态',
  waitingSample: '等待样本',
  noVenue: '暂无主场信息',
  noSeasonData: '暂无赛季场均数据',
  noHeatData: '暂无投篮热区数据',
  seasonGamesSuffix: '场',
  teamFallbackDescription: '暂无球队介绍',
  teamButton: '查看球队',
  shotChartButton: '查看热区',
  statsButton: '查看榜单',
  sections: {
    data: {
      title: '基础数据',
      description: '默认展示当前赛季的核心场均数据。'
    },
    season: {
      title: '赛季表现',
      description: '按赛季查看场均输出与效率表现。'
    },
    team: {
      title: '所属球队',
      description: '查看球队归属、主场与球队介绍。'
    },
    story: {
      title: '球员简介',
      description: '快速了解这名球员的身份与比赛印象。'
    },
    heat: {
      title: '投篮热区',
      description: '用热区与出手分布了解得分方式。'
    },
    more: {
      title: '更多内容',
      description: '继续前往球队、热区和榜单页查看相关信息。'
    }
  }
} as const
