import { createPageManifest } from '../manifest/createPageManifest.js'

export default createPageManifest({
  pageKey: 'reid-explain',
  route: '/reid/insights',
  routeQuery: { tab: 'explain' },
  parentPageKey: 'reid-image-search',
  title: 'ReID可解释性分析',
  description: '对ReID检索结果进行Grad-CAM可解释性分析，可视化模型关注的特征热区',
  intentTags: ['可解释性', '解释一下', '为什么匹配', '热区分析', 'Grad-CAM', '模型关注', '特征热区', '解释结果'],
  inputSchema: { required: ['image'], optional: ['method', 'layer'] },
  outputSchema: { fields: ['heatmapUrl', 'topRegions', 'method'] },
  elements: {
    'upload-area': { role: 'upload', label: '上传待解释图片', accept: 'image' },
    'method-select': { role: 'form', label: '解释方法选择' },
    'explain-btn': { role: 'button', label: '开始解释' },
    'heatmap-area': { role: 'result', label: '热区可视化' }
  },
  scripts: [
    {
      key: 'reid-explain-run',
      goal: 'ReID结果可解释性分析',
      triggers: ['可解释性', '解释一下', '为什么匹配', '热区分析', '特征热区'],
      steps: [
        { action: 'navigate', payload: { pageKey: 'reid-explain', route: '/reid/insights', query: { tab: 'explain' } }, summary: '检索洞察-可解释性分析页' },
        { action: 'upload_user_asset', payload: { pageKey: 'reid-explain' }, summary: '上传待解释的球员图片' },
        { action: 'highlight', payload: { pageKey: 'reid-explain', targetKey: 'method-select' }, summary: '选择解释方法' },
        { action: 'trigger_button', payload: { pageKey: 'reid-explain', buttonKey: 'explain-btn' }, summary: '开始Grad-CAM热区分析' }
      ]
    }
  ],
  interpretResult(data) {
    if (!data) return '可解释性分析已完成。'
    if (data.loading) return '正在生成Grad-CAM热区图...'
    const regions = data.topRegions || data.regionCount || 0
    const method = data.method || ''
    if (data.heatmapUrl) {
      return `可解释性分析完成（${method || '整体关注'}），已生成热区可视化。${regions ? `模型主要关注 ${regions} 个高显著区域。` : ''}热区越亮表示模型越关注该特征。`
    }
    return '请上传图片并选择解释方法。'
  }
})
