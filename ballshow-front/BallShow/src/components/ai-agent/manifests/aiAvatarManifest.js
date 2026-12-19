import { createPageManifest } from '../manifest/createPageManifest.js'

export default createPageManifest({
  pageKey: 'ai-avatar',
  route: '/ai-avatar',
  title: 'AI头像生成',
  description: '上传照片选择篮球风格模板，生成个性化AI头像，支持灌篮高手、NBA2K等多种风格',
  intentTags: ['AI头像', '生成头像', '头像生成', '换头像', '做个头像', '篮球头像', '头像', '灌篮高手风格', '生成一个头像', '我要换头像', '设计头像', '帮我做个头像', '卡通头像', '给我做头像'],
  inputSchema: { required: ['image'], optional: ['style'] },
  outputSchema: { fields: ['taskId', 'status', 'avatarUrl', 'style'] },
  elements: {
    'upload-area': { role: 'upload', label: '上传照片区', accept: 'image' },
    'style-selector': { role: 'form', label: '风格选择器' },
    'generate-btn': { role: 'button', label: '生成头像' },
    'result-area': { role: 'result', label: '头像结果' },
    'history-list': { role: 'list', label: '历史记录' }
  },
  scripts: [
    {
      key: 'ai-avatar-generate',
      goal: '生成AI篮球头像',
      triggers: ['帮我生成头像', '做个头像', 'AI头像', '换个头像', '生成一个头像', '生成头像', '给我生成一个头像', ['生成', '头像'], ['做', '头像'], ['换', '头像']],
      steps: [
        { action: 'navigate', payload: { route: '/ai-avatar' }, summary: 'AI头像生成页' },
        { action: 'upload_user_asset', payload: { pageKey: 'ai-avatar' }, summary: '上传用户提供的照片' },
        { action: 'set_form_value', payload: { pageKey: 'ai-avatar', fieldKey: 'style', value: '__USER_STYLE__' }, summary: '根据用户描述自动选择风格模板' },
        { action: 'trigger_button', payload: { pageKey: 'ai-avatar', buttonKey: 'generate-btn' }, summary: '开始生成头像' }
      ]
    }
  ],
  interpretResult(data) {
    if (!data) return '头像生成任务已提交。'
    if (data.status === 'generating') return '头像正在生成中，请稍候...'
    if (data.status === 'completed' || data.status === 'done') {
      const style = data.styleName || data.style || ''
      return `头像生成完成！${style ? `风格: ${style}。` : ''}可以下载或直接设为账号头像。`
    }
    if (data.status === 'failed') return '头像生成失败，请更换照片后重试。'
    if (data.historyCount != null) return `已生成过 ${data.historyCount} 个头像。`
    return '头像功能已就绪，请上传照片并选择风格。'
  }
})
