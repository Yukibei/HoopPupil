import { createPageManifest } from '../manifest/createPageManifest.js'

export default createPageManifest({
  pageKey: 'scout',
  route: '/ai-pose/scout',
  title: '球探对标',
  description: '上传图片或视频，AI分析动作特征并匹配最接近的NBA球星，生成球探级评估报告',
  intentTags: ['球探对标', '球探分析', '像哪个球星', '球星匹配', '球探', '对标球星', '如果你是球探', '球探报告对比', '球探评估', '我像哪个球星', 'NBA对标', '球星对标', '我像谁打球', '像谁'],
  inputSchema: { required: ['image_or_video'], optional: ['inputMode'] },
  outputSchema: { fields: ['reportId', 'topStarName', 'similarity', 'evaluation'] },
  elements: {
    'mode-switch': { role: 'tabs', label: '模式切换(图片/视频)' },
    'upload-area': { role: 'upload', label: '上传区', accept: 'image,video' },
    'submit-btn': { role: 'button', label: '开始分析' },
    'result-dashboard': { role: 'result', label: '对标仪表板' },
    'star-cards': { role: 'list', label: 'Top球星卡片' },
    'evaluation-area': { role: 'result', label: 'LLM评价' }
  },
  scripts: [
    {
      key: 'scout-analyze',
      goal: '球探对标分析',
      triggers: ['球探对标', '像哪个球星', '球探分析', '对标球星', '如果你是球探', '球探评估', '我像谁', '像谁'],
      steps: [
        { action: 'navigate', payload: { route: '/ai-pose/scout' }, summary: '球探对标页' },
        { action: 'upload_user_asset', payload: { pageKey: 'scout' }, summary: '上传用户提供的图片/视频素材' },
        { action: 'highlight', payload: { pageKey: 'scout', targetKey: 'upload-area' }, summary: '上传素材区' },
        { action: 'trigger_button', payload: { pageKey: 'scout', buttonKey: 'submit-btn' }, summary: '开始球探分析' }
      ]
    },
    {
      key: 'scout-demo',
      goal: '演示球探对标',
      triggers: ['演示球探', '球探演示'],
      steps: [
        { action: 'navigate', payload: { route: '/ai-pose/scout' }, summary: '球探对标页' },
        { action: 'load_builtin_asset', payload: { pageKey: 'scout', assetKey: 'scout-demo-image' }, summary: '演示素材' },
        { action: 'trigger_button', payload: { pageKey: 'scout', buttonKey: 'submit-btn' }, summary: '开始分析' },
        { action: 'highlight', payload: { pageKey: 'scout', targetKey: 'result-dashboard' }, summary: '对标结果' }
      ]
    }
  ],
  interpretResult(data) {
    if (!data) return '球探分析任务已提交。'
    if (data.status === 'analyzing') return '正在进行球探级动作分析，请稍候...'
    const topName = data.topStarName || data.topMatchName || ''
    const similarity = data.similarity || data.topScore || 0
    if (topName) {
      const pct = typeof similarity === 'number' && similarity <= 1 ? Math.round(similarity * 100) : similarity
      return `球探对标完成！最匹配球星: ${topName}（相似度 ${pct}%）。${data.evaluation ? '已生成专业评估报告。' : '详细分析见右侧面板。'}`
    }
    if (data.reportId) return '球探分析完成，详细报告已生成。'
    return '球探对标功能已就绪，请上传素材。'
  }
})
