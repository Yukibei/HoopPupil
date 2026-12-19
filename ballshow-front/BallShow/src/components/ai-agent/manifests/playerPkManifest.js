import { createPageManifest } from '../manifest/createPageManifest.js'

export default createPageManifest({
  pageKey: 'player-pk',
  route: '/basketball/pk',
  title: '球员数据PK',
  description: '选择两名球员进行多维度数据对比，包含雷达图、柱状图、趋势线等可视化分析',
  intentTags: ['数据PK', '球员对比', '对比球员', '数据对比', 'PK', '谁更强', '比较球员', '球员PK', 'vs', '谁厉害', '哪个球员更好', '两个球员对比', 'A和B谁强'],
  inputSchema: { required: ['playerIdA', 'playerIdB'], optional: [] },
  outputSchema: { fields: ['playerA', 'playerB', 'leadItems', 'maxGap'] },
  elements: {
    'player-select-a': { role: 'form', label: '球员A选择器' },
    'player-select-b': { role: 'form', label: '球员B选择器' },
    'radar-chart': { role: 'result', label: '雷达对比图' },
    'bar-chart': { role: 'result', label: '柱状对比图' },
    'trend-chart': { role: 'result', label: '趋势线图' },
    'vs-indicator': { role: 'display', label: 'VS对位指示' }
  },
  scripts: [
    {
      key: 'player-pk-compare',
      goal: '球员数据对比',
      triggers: ['数据PK', '球员对比', '对比球员', '球员PK', '谁更强', '比较一下'],
      steps: [
        { action: 'navigate', payload: { route: '/basketball/pk' }, summary: '数据PK页' },
        { action: 'highlight', payload: { pageKey: 'player-pk', targetKey: 'player-select-a' }, summary: '选择球员A' },
        { action: 'highlight', payload: { pageKey: 'player-pk', targetKey: 'player-select-b' }, summary: '选择球员B，选好后将自动对比' }
      ]
    }
  ],
  interpretResult(data) {
    if (!data) return '数据PK页面已就绪。'
    const a = data.playerNameA || data.playerA || ''
    const b = data.playerNameB || data.playerB || ''
    if (a && b) {
      const lead = data.leadItems || 0
      return `${a} vs ${b} 数据对比已加载。${lead ? `${a} 在 ${lead} 项数据中领先。` : ''}详细对比见雷达图和柱状图。`
    }
    return '请选择两名球员进行数据对比。'
  }
})
