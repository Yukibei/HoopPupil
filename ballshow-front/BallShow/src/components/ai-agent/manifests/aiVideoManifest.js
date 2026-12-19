import { createPageManifest } from '../manifest/createPageManifest.js'

export default createPageManifest({
  pageKey: 'ai-video',
  route: '/ai-video',
  title: 'AI视频生成',
  description: '根据文字或照片生成篮球创意短片，也可选球员与预设镜头制作球员视频。',
  intentTags: ['视频生成', '生成视频', 'AI视频', '做个视频', '帮我生成视频', '球员视频', '创意视频', '视频制作', '拍个视频'],
  inputSchema: { required: [], optional: ['activeTab', 'prompt'] },
  outputSchema: { fields: ['taskId', 'status', 'videoUrl', 'taskCount'] },
  elements: {
    'tab-bar': { role: 'tabs', label: '功能标签' },
    'creative-form': { role: 'form', label: 'AI创意表单' },
    'player-form': { role: 'form', label: '球员视频表单' },
    'generate-btn': { role: 'button', label: '生成视频' },
    'task-list': { role: 'list', label: '任务列表' },
    'result-area': { role: 'result', label: '视频结果' }
  },
  scripts: [
    {
      key: 'ai-video-creative',
      goal: '生成AI创意视频',
      triggers: ['帮我生成视频', '做个视频', 'AI视频', '创意视频', '生成视频', ['生成', '视频'], ['做', '视频']],
      steps: [
        { action: 'navigate', payload: { route: '/ai-video' }, summary: 'AI视频生成页' },
        { action: 'set_form_value', payload: { pageKey: 'ai-video', fieldKey: 'activeTab', value: 'creative' }, summary: '切换到AI创意' },
        { action: 'set_form_value', payload: { pageKey: 'ai-video', fieldKey: 'prompt', value: '__USER_INPUT__' }, summary: '从用户消息提取视频描述并填充到创意描述输入框' },
        { action: 'highlight', payload: { pageKey: 'ai-video', targetKey: 'creative-form' }, summary: '创意表单' },
        { action: 'trigger_button', payload: { pageKey: 'ai-video', buttonKey: 'generate-btn' }, summary: '点击开始生成按钮' }
      ]
    },
    {
      key: 'ai-video-player',
      goal: '生成球员视频',
      triggers: ['球员视频', '生成球员视频', '做个球员视频'],
      steps: [
        { action: 'navigate', payload: { route: '/ai-video' }, summary: 'AI视频生成页' },
        { action: 'set_form_value', payload: { pageKey: 'ai-video', fieldKey: 'activeTab', value: 'player' }, summary: '切换到球员视频' },
        { action: 'highlight', payload: { pageKey: 'ai-video', targetKey: 'player-form' }, summary: '球员视频表单' },
        { action: 'highlight', payload: { pageKey: 'ai-video', targetKey: 'generate-btn' }, summary: '生成按钮' }
      ]
    }
  ],
  interpretResult(data) {
    if (data?.status === '0') return '视频任务正在排队。'
    if (data?.status === '1') return '视频正在生成中。'
    if (data?.status === '2') return '视频已生成，可以在生成记录里查看和下载。'
    if (data?.status === '3') return '视频生成失败，请在生成记录中查看原因。'
    if (data?.taskCount != null) return `当前有 ${data.taskCount} 条生成记录。`
    return '视频功能已就绪。'
  }
})
