import { ACTION_NARRATION_TEMPLATES } from './agentNarrationTemplates.js'

/**
 * 根据 action 生成动作前解说文案。
 * @param {Object} action - 动作对象 { kind, payload, summary }
 * @returns {string} 自然语言解说，找不到模板返回空字符串
 */
export function generateActionNarration(action) {
  if (!action?.kind) return ''
  const template = ACTION_NARRATION_TEMPLATES[action.kind]
  if (typeof template !== 'function') return ''
  try {
    return template(action) || ''
  } catch {
    return ''
  }
}
