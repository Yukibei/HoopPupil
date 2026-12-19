import { computed } from 'vue'

const METRICS = Object.freeze([
  { key: 'avgPoints', label: '场均得分' },
  { key: 'avgRebounds', label: '场均篮板' },
  { key: 'avgAssists', label: '场均助攻' },
  { key: 'avgSteals', label: '场均抢断' },
  { key: 'avgBlocks', label: '场均盖帽' },
  { key: 'fgPct', label: '投篮命中率', percent: true },
  { key: 'threePct', label: '三分命中率', percent: true },
  { key: 'ftPct', label: '罚球命中率', percent: true }
])

const TREND_LABELS = Object.freeze({
  points: '得分走势',
  rebounds: '篮板走势',
  assists: '助攻走势',
  steals: '抢断走势',
  blocks: '盖帽走势'
})

function toNumber(value) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : 0
}

function formatMetricValue(value, percent = false) {
  if (!Number.isFinite(value)) return '--'
  return percent ? `${(value * 100).toFixed(1)}%` : value.toFixed(1)
}

export function usePkWorkbenchView({
  compareData,
  compareLoading,
  playerIdA,
  playerIdB,
  playerOptions,
  trendStat,
  trendLimit
}) {
  const hasSelection = computed(() => Boolean(playerIdA.value && playerIdB.value))

  const selectionHint = computed(() => {
    if (!playerIdA.value || !playerIdB.value) return '等待成对样本'
    return playerIdA.value === playerIdB.value ? '请保持双方不同' : '已形成一组对位'
  })

  const comparisonInsights = computed(() => {
    if (!compareData.value) return []
    return METRICS.map((metric) => {
      const aValue = toNumber(compareData.value.playerA?.[metric.key])
      const bValue = toNumber(compareData.value.playerB?.[metric.key])
      const winner = Math.abs(aValue - bValue) < 0.0001 ? 'tie' : aValue > bValue ? 'playerA' : 'playerB'
      const diff = Math.abs(aValue - bValue)
      return {
        ...metric,
        diff,
        winner,
        aText: formatMetricValue(aValue, metric.percent),
        bText: formatMetricValue(bValue, metric.percent),
        diffText: formatMetricValue(diff, metric.percent)
      }
    })
  })

  const leadCountA = computed(() => comparisonInsights.value.filter((item) => item.winner === 'playerA').length)
  const leadCountB = computed(() => comparisonInsights.value.filter((item) => item.winner === 'playerB').length)
  const largestGap = computed(() => [...comparisonInsights.value].sort((a, b) => b.diff - a.diff)[0] || null)

  const verdictDescription = computed(() => {
    if (!compareData.value) return '等待两名球员样本加载完成。'
    const winnerName = leadCountA.value === leadCountB.value
      ? '双方'
      : leadCountA.value > leadCountB.value
        ? compareData.value.playerA.playerName
        : compareData.value.playerB.playerName
    const gapText = largestGap.value ? `${largestGap.value.label}差值 ${largestGap.value.diffText}` : '等待差值结果'
    return `${winnerName} 当前更适合成为演示主角；最值得先讲的是 ${gapText}，再补充 ${TREND_LABELS[trendStat.value]}。`
  })

  const heroTitle = computed(() => {
    if (compareData.value) return `${compareData.value.playerA.playerName} vs ${compareData.value.playerB.playerName}`
    return '数据 PK'
  })

  const heroDescription = computed(() => {
    if (compareData.value) return verdictDescription.value
    return '这个页面应该服务于快速比较：先判断谁领先，再展开看维度差异和近期走势，而不是把筛选器与图表堆成一整片。'
  })

  const heroStatCards = computed(() => {
    if (!compareData.value) {
      return [
        { label: '核心维度', value: '8 项', caption: '得分 / 组织 / 效率 / 防守' },
        { label: '趋势窗口', value: `近${trendLimit.value}场`, caption: TREND_LABELS[trendStat.value] },
        { label: '搜索方式', value: '远程检索', caption: '支持按球员名快速筛选' },
        { label: '当前状态', value: hasSelection.value ? '待生成' : '待选择', caption: selectionHint.value }
      ]
    }
    return [
      { label: 'A 面领先项', value: String(leadCountA.value), caption: compareData.value.playerA.playerName },
      { label: 'B 面领先项', value: String(leadCountB.value), caption: compareData.value.playerB.playerName },
      { label: '最大差值', value: largestGap.value?.diffText || '--', caption: largestGap.value?.label || '等待样本' },
      { label: '趋势维度', value: TREND_LABELS[trendStat.value], caption: `近${trendLimit.value}场` }
    ]
  })

  const heroMeta = computed(() => [
    { label: '搜索池', value: `${playerOptions.value.length || 0} 名球员` },
    { label: '趋势窗口', value: `近 ${trendLimit.value} 场` },
    { label: '当前维度', value: TREND_LABELS[trendStat.value] }
  ])

  const statusTitle = computed(() => {
    if (compareLoading.value) return '正在汇总双球员对位结果'
    if (compareData.value) return '对位样本已就绪，可以直接进入讲述'
    if (hasSelection.value) return '球员已选定，等待接口返回样本'
    return '先选两名球员，再进入对位工作台'
  })

  const statusDescription = computed(() => {
    if (compareData.value) return `已汇总 ${compareData.value.playerA.playerName} 与 ${compareData.value.playerB.playerName} 的场均样本，并同步准备近期趋势。`
    if (hasSelection.value) return '一旦两名球员都有有效样本，页面会立即生成领先项、最大差值和趋势图。'
    return '推荐优先比较同位置或同角色球员，这样得分、组织和效率差异会更容易讲清楚。'
  })

  const statusToneClass = computed(() => {
    if (compareLoading.value) return 'pk-status-board--warning'
    if (compareData.value) return 'pk-status-board--success'
    return 'pk-status-board--idle'
  })

  const selectorTips = computed(() => [
    '支持远程搜索球员姓名',
    '建议选同位置或同赛道球员',
    `趋势当前显示 ${TREND_LABELS[trendStat.value]}`
  ])

  const verdictTitle = computed(() => {
    if (!compareData.value) return '等待对位样本'
    if (leadCountA.value === leadCountB.value) return `${compareData.value.playerA.playerName} 与 ${compareData.value.playerB.playerName} 暂时打平`
    const winnerName = leadCountA.value > leadCountB.value ? compareData.value.playerA.playerName : compareData.value.playerB.playerName
    const winCount = Math.max(leadCountA.value, leadCountB.value)
    return `${winnerName} 在 ${winCount} 项核心指标上领先`
  })

  const verdictCenterTitle = computed(() => {
    if (!compareData.value) return '等待对位'
    return largestGap.value ? `${largestGap.value.label} 是当前最明显的分野` : '等待样本生成明显差异'
  })

  const verdictCenterDescription = computed(() => {
    if (!compareData.value || !largestGap.value) return '页面会优先提炼出最大差值和领先项，方便演示时快速切入。'
    return `${compareData.value.playerA.playerName} 为 ${largestGap.value.aText}，${compareData.value.playerB.playerName} 为 ${largestGap.value.bText}。`
  })

  const highlightCards = computed(() => {
    if (!compareData.value) return []
    return [...comparisonInsights.value]
      .sort((a, b) => b.diff - a.diff)
      .slice(0, 4)
      .map((item) => ({
        label: item.label,
        tone: item.winner === 'playerA' ? 'primary' : item.winner === 'playerB' ? 'danger' : 'neutral',
        title: item.winner === 'tie'
          ? '双方持平'
          : `${item.winner === 'playerA' ? compareData.value.playerA.playerName : compareData.value.playerB.playerName} 领先 ${item.diffText}`,
        description: `${compareData.value.playerA.playerName} ${item.aText} / ${compareData.value.playerB.playerName} ${item.bText}`
      }))
  })

  const trendTitle = computed(() => `近期${TREND_LABELS[trendStat.value]}`)
  const trendDescription = computed(() => `用近 ${trendLimit.value} 场比赛补充“场均值之外”的状态波动，避免只看静态平均。`)

  return {
    heroTitle,
    heroDescription,
    heroStatCards,
    heroMeta,
    statusTitle,
    statusDescription,
    statusToneClass,
    selectorTips,
    selectionHint,
    leadCountA,
    leadCountB,
    largestGap,
    verdictTitle,
    verdictDescription,
    verdictCenterTitle,
    verdictCenterDescription,
    highlightCards,
    trendTitle,
    trendDescription
  }
}
