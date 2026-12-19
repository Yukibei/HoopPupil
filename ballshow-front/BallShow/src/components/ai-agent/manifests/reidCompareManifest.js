import { createPageManifest } from '../manifest/createPageManifest.js'

export default createPageManifest({
  pageKey: 'reid-compare',
  route: '/reid/insights',
  routeQuery: { tab: 'compare' },
  parentPageKey: 'reid-image-search',
  title: 'ReID热区对比',
  description: '上传两张球员图片，对比模型对两个样本的关注区域差异，分析匹配支持度',
  intentTags: ['热区对比', '对比热区', '特征对比', '两张图对比', '对比两个球员', '关注区域对比', '为什么两个人不一样', '对比两张图', '比较两个人', '差异分析'],
  inputSchema: { required: ['imageA', 'imageB'], optional: [] },
  outputSchema: { fields: ['commonRegions', 'diffRegions', 'matchSupport'] },
  elements: {
    'upload-left': { role: 'upload', label: '样本A上传', accept: 'image' },
    'upload-right': { role: 'upload', label: '样本B上传', accept: 'image' },
    'compare-btn': { role: 'button', label: '开始对比' },
    'result-area': { role: 'result', label: '对比结果' }
  },
  scripts: [
    {
      key: 'reid-compare-run',
      goal: 'ReID热区对比分析',
      triggers: ['热区对比', '对比热区', '特征对比', '两张图对比', '关注区域对比'],
      steps: [
        { action: 'navigate', payload: { pageKey: 'reid-compare', route: '/reid/insights', query: { tab: 'compare' } }, summary: '检索洞察-热区对比页' },
        { action: 'upload_user_asset', payload: { pageKey: 'reid-compare' }, summary: '上传球员图片用于热区对比' },
        { action: 'highlight', payload: { pageKey: 'reid-compare', targetKey: 'upload-left' }, summary: '样本A区域' },
        { action: 'highlight', payload: { pageKey: 'reid-compare', targetKey: 'upload-right' }, summary: '样本B区域' },
        { action: 'trigger_button', payload: { pageKey: 'reid-compare', buttonKey: 'compare-btn' }, summary: '开始热区对比分析' }
      ]
    }
  ],
  interpretResult(data) {
    if (!data) return '热区对比已完成。'
    if (data.loading) return '正在生成对比热区...'
    const common = data.commonRegions || 0
    const support = data.matchSupport || ''
    if (common || support) {
      return `热区对比完成。${common ? `共同关注 ${common} 个区域。` : ''}${support ? `匹配支持度: ${support}。` : ''}详细差异分析见对比面板。`
    }
    return '请上传两张球员图片进行热区对比。'
  }
})
