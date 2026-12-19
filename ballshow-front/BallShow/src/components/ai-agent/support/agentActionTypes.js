export const AGENT_ACTION_TYPES = Object.freeze({
  // 已有动作
  NAVIGATE: 'navigate',
  HIGHLIGHT: 'highlight',
  SCROLL_INTO_VIEW: 'scroll_into_view',
  LOAD_BUILTIN_ASSET: 'load_builtin_asset',
  TRIGGER_BUTTON: 'trigger_button',
  SET_FORM_VALUE: 'set_form_value',
  // Phase 0 新增: 支持用户素材上传、结果等待与读取
  UPLOAD_USER_ASSET: 'upload_user_asset',
  WAIT_FOR_RESULT: 'wait_for_result',
  READ_RESULT_SUMMARY: 'read_result_summary',
  READ_RESULT_EVIDENCE: 'read_result_evidence'
})

export function isAgentActionType(value) {
  return Object.values(AGENT_ACTION_TYPES).includes(value)
}
