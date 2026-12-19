import { AGENT_FIELD_CONTROL_TYPES } from '../knowledge/agentRouteDirectory.js'

const FIELD_ACTION = /输入|填写|填入|写入|改成|设为/
const BUTTON_ACTION = /点击|按下|切换到|打开|查看|筛选|搜索|查询|加载|展开|收起|发布|提交|预约|下单|购买|保存|创建|删除|开始|确认/
const VALUE_PATTERN = /(?:输入|填写|填入|写入|改成|设为|搜索|查询)\s*[：:]?\s*[“"「]?([^，。；;\n“”」"]{1,100})/
const FIELD_LABEL_PATTERN = /(?:把|将)\s*(.{1,24}?)\s*(?:输入|填写|填入|写入|改成|设为)/
const PAGE_CONTROL_INTENT = /输入|填写|填入|写入|改成|设为|点击|按下|切换到|打开|查看|筛选|搜索|查询|加载|展开|收起|发布|提交|预约|下单|购买|保存|创建|删除|开始|确认/
const BUSINESS_COMMIT_INTENT = /发帖|发布|提交|预约|下单|购买|买.{0,8}鞋|卖.{0,8}鞋|筛选|推荐|比较|比价|尺码|预算|品牌|价格|找.{0,5}鞋|挑.{0,5}鞋|支付|删除|保存|创建|确认订单|鉴定.{0,4}鞋|鞋.{0,4}(?:鉴定|真假|真伪)|球馆|球场|开始训练|我要训练|陪我练/

export function hasPageControlIntent(message) {
  return PAGE_CONTROL_INTENT.test(String(message || ''))
}

export function hasBusinessCommitIntent(message) {
  return BUSINESS_COMMIT_INTENT.test(String(message || ''))
}

function normalizeText(value) {
  return String(value || '').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '')
}

function matchControl(message, controls, types, labelHint = '') {
  const text = normalizeText(message)
  const hint = normalizeText(labelHint)
  const candidates = controls.filter(control => types.includes(control.controlType))
  if (hint) {
    const hinted = candidates.find(control =>
      normalizeText(`${control.label}${control.key}`).includes(hint)
    )
    if (hinted) return hinted
  }
  const named = candidates
    .filter(control => [control.label, control.key].some(value => {
      const term = normalizeText(value)
      return term.length >= 2 && text.includes(term)
    }))
  if (named.length === 1) return named[0]
  return candidates.length === 1 ? candidates[0] : null
}

function extractValue(message) {
  const match = message.match(VALUE_PATTERN)
  return match?.[1]?.trim().replace(/(?:然后|并且|并|再)?\s*(?:点击|按下|搜索|查询).*$/u, '').trim() || ''
}

export function buildPageControlScript(message, controls) {
  if (!Array.isArray(controls) || controls.length === 0 || hasBusinessCommitIntent(message)) return null
  const steps = []
  const value = extractValue(message)
  if (FIELD_ACTION.test(message) || /搜索|查询/.test(message)) {
    const labelHint = message.match(FIELD_LABEL_PATTERN)?.[1] || ''
    const field = matchControl(message, controls, AGENT_FIELD_CONTROL_TYPES, labelHint)
    if (field && value) {
      steps.push({
        action: 'set_form_value',
        payload: { pageKey: 'browser-page', fieldKey: field.key, value },
        summary: `填写${field.label || field.key}`
      })
    }
  }

  if (BUTTON_ACTION.test(message)) {
    const button = matchControl(message, controls, ['button', 'tab', 'link'])
    if (button) {
      steps.push({
        action: 'trigger_button',
        payload: { pageKey: 'browser-page', buttonKey: button.key },
        summary: `${button.autoExecute ? '操作' : '确认后操作'}${button.label || button.key}`
      })
    }
  }

  return steps.length === 1 ? {
    scriptKey: 'current-page-controls',
    goal: '按请求操作当前页面控件',
    steps
  } : null
}
