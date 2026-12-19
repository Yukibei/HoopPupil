import { createPageManifest } from '../manifest/createPageManifest.js'

export default createPageManifest({
  pageKey: 'shoe-verify',
  route: '/market',
  parentPageKey: 'market',
  title: '球鞋AI鉴定',
  description: '上传球鞋多角度照片，AI从材质、缝线、Logo等维度鉴定真伪，给出置信度和风险摘要',
  intentTags: ['球鞋鉴定', '鉴定球鞋', '鞋子鉴定', '真假鉴定', '帮我鉴定', 'AI鉴定', '鉴定一下', '这双鞋是真的吗', '鉴定真伪'],
  setupSteps: [
    { action: 'set_form_value', payload: { pageKey: 'market', fieldKey: 'active-tab', value: 'verify' } }
  ],
  inputSchema: { required: ['images'], optional: [] },
  outputSchema: { fields: ['verdict', 'confidence', 'dimensions', 'riskSummary'] },
  autoExecuteButtons: ['verify-btn'],
  elements: {
    'upload-area': { role: 'upload', label: '球鞋图片上传区', accept: 'image', multiple: true },
    'verify-btn': { role: 'button', label: '开始鉴定' },
    'result-area': { role: 'result', label: '鉴定结果' },
    'dimension-list': { role: 'list', label: '维度评分' }
  },
  scripts: [
    {
      key: 'shoe-verify-run',
      goal: 'AI鉴定球鞋真伪',
      triggers: ['帮我鉴定球鞋', '鉴定这双鞋', '球鞋鉴定', 'AI鉴定', '鉴定一下', '这双鞋是真的吗', '鉴定真伪', ['鉴定', '球鞋'], ['鉴定', '鞋']],
      steps: [
        { action: 'navigate', payload: { route: '/market' }, summary: '球鞋市场页' },
        { action: 'set_form_value', payload: { pageKey: 'market', fieldKey: 'active-tab', value: 'verify' }, summary: '切换到AI鉴定' },
        { action: 'upload_user_asset', payload: { pageKey: 'shoe-verify' }, summary: '上传用户提供的球鞋图片' },
        { action: 'highlight', payload: { pageKey: 'shoe-verify', targetKey: 'upload-area' }, summary: '上传区' },
        { action: 'trigger_button', payload: { pageKey: 'shoe-verify', buttonKey: 'verify-btn' }, summary: '开始AI鉴定' }
      ]
    }
  ],
  interpretResult(data) {
    if (!data) return '鉴定任务已提交。'
    if (data.verifying) return '正在AI鉴定中，分析材质、缝线、Logo等细节...'
    const verdictMap = { authentic: '正品', suspect: '存疑', fake: '非正品' }
    const verdict = verdictMap[data.verdict] || data.verdict || ''
    const confidence = data.confidence || 0
    if (verdict) {
      const pct = typeof confidence === 'number' && confidence <= 1 ? Math.round(confidence * 100) : confidence
      let msg = `鉴定完成！结论: ${verdict}（置信度 ${pct}%）。`
      if (data.riskSummary) msg += `风险提示: ${data.riskSummary}。`
      if (data.brandName) msg += `品牌: ${data.brandName}。`
      return msg
    }
    return '鉴定功能已就绪，请上传球鞋多角度照片。'
  }
})
