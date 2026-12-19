import { createPageManifest } from '../manifest/createPageManifest.js'

export default createPageManifest({
  pageKey: 'pipeline-highlight',
  route: '/pipeline/highlight',
  title: '高光剪辑',
  description: '上传比赛视频，选定球员，审核进球片段后导出集锦并复盘。',
  intentTags: ['一键集锦', '集锦', '球星集锦', '视频分析流水线', '一键分析', '端到端分析', '完整分析', 'pipeline', '流水线', '帮我从头到尾分析', '完整流程', '自动分析', '全自动分析'],
  inputSchema: { required: ['video'], optional: ['targetPlayerId'] },
  outputSchema: { fields: ['currentStep', 'stepLabel', 'playerName', 'highlightReady'] },
  elements: {
    'step-bar': { role: 'display', label: '步骤进度条' },
    'step-content': { role: 'form', label: '当前步骤内容' },
    'next-step': { role: 'button', label: '下一步' },
    'prev-step': { role: 'button', label: '上一步' }
  },
  scripts: [
    {
      key: 'pipeline-start',
      goal: '启动一键球星集锦流水线',
      triggers: [
        '一键集锦', '一键分析', '视频分析', '集锦', '视频剪辑', '剪辑视频', '剪个视频', '球星集锦', '完整分析', '端到端',
        ['视频', '分析', '球员'],
        ['上传', '视频', '分析'],
        ['集锦', '分析']
      ],
      steps: [
        { action: 'navigate', payload: { route: '/pipeline/highlight' }, summary: '打开一键球星集锦页面' },
        { action: 'highlight', payload: { pageKey: 'pipeline-highlight', targetKey: 'step-content' }, summary: '请上传比赛视频，识别后可选择球员并审核进球片段' }
      ]
    }
  ],
  interpretResult(data) {
    if (!data) return '集锦流水线已就绪。'
    const step = data.stepLabel || ''
    const player = data.playerName || ''
    if (data.highlightReady) {
      return `集锦已导出${player ? `（${player}）` : ''}，可回看已审核片段并分享。`
    }
    if (step) {
      return `流水线进行中: ${step}${player ? ` — ${player}` : ''}`
    }
    return '请上传比赛视频开始分析。'
  }
})

