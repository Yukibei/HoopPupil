const EXCLUDED_ROUTE_PATHS = new Set(['/login', '/register', '/401', '/:pathMatch(.*)*'])
const NAVIGATION_INTENT_TERMS = ['打开', '进入', '前往', '跳转', '导航到', '带我去', '去看看', '查看页面']
const AGENT_CONTROL_SELECTOR = 'button, a[href], input, textarea, select, [role="button"], [role="tab"], [role="link"], [role="menuitem"], [role="option"], [role="checkbox"], [role="radio"], [role="switch"], [contenteditable="true"]'
export const AGENT_FIELD_CONTROL_TYPES = Object.freeze([
  'text', 'search', 'email', 'number', 'date', 'time', 'datetime-local',
  'url', 'tel', 'month', 'week', 'range', 'textarea', 'select',
  'contenteditable', 'checkbox', 'radio', 'switch'
])
const HIGH_RISK_BUTTON_LABEL = /支付|下单|预约|提交|发布|删除|确认|保存|创建|生成|开始|购买|交易|退款|取消预约/
const SAFE_BUTTON_LABEL = /查看|筛选|搜索|查询|加载|展开|收起|切换|上一步|下一步|上一页|下一页|重置/
const generatedControlKeys = new WeakMap()
let nextGeneratedControlKey = 1

function normalizeRoutePath(path) {
  return typeof path === 'string' ? path.trim() : ''
}

export function getAgentRouteDirectory(router) {
  if (typeof router?.getRoutes !== 'function') return []

  const routesByPath = new Map()
  for (const route of router.getRoutes()) {
    const path = normalizeRoutePath(route.path)
    const title = typeof route.meta?.title === 'string' ? route.meta.title.trim() : ''
    if (!path || !title || EXCLUDED_ROUTE_PATHS.has(path) || path.includes(':')) continue
    if ((route.meta?.workspaceHidden || route.meta?.hideFloatingAiChat) && route.meta?.agentAccessible !== true) continue
    if (route.redirect && !route.components) continue
    routesByPath.set(path, { title, route: path })
  }

  return [...routesByPath.values()].sort((left, right) => left.route.localeCompare(right.route))
}

function readControlLabel(element) {
  const explicitLabel = element.getAttribute('aria-label')
    || element.getAttribute('title')
    || element.getAttribute('placeholder')
    || element.labels?.[0]?.textContent
    || element.getAttribute('aria-labelledby')?.split(/\s+/)
      .map(id => element.ownerDocument.getElementById(id)?.textContent || '')
      .join(' ')
  const text = explicitLabel || element.textContent || element.value
    || element.getAttribute('alt') || element.getAttribute('name') || ''
  return text.replace(/\s+/g, ' ').trim().slice(0, 80)
}

function readControlKey(element) {
  const explicitKey = element.getAttribute('data-agent-key')
  if (explicitKey) return explicitKey
  let generatedKey = generatedControlKeys.get(element)
  if (!generatedKey) {
    generatedKey = `page-control-${nextGeneratedControlKey++}`
    generatedControlKeys.set(element, generatedKey)
  }
  return generatedKey
}

export function isVisibleAgentControl(element) {
  if (element.disabled || element.getAttribute('aria-disabled') === 'true') return false
  if (element instanceof HTMLInputElement && ['hidden', 'password'].includes(element.type)) return false
  let current = element
  while (current instanceof HTMLElement) {
    const style = window.getComputedStyle(current)
    if (style.display === 'none' || style.visibility === 'hidden'
      || Number(style.opacity) <= 0.01 || current.getAttribute('aria-hidden') === 'true'
      || (current !== element && style.pointerEvents === 'none')) return false
    if (current.matches('.app-main, .el-overlay')) break
    current = current.parentElement
  }
  return element.getClientRects().length > 0
}

function readControlType(element) {
  const role = element.getAttribute('role')
  if (role === 'tab') return 'tab'
  if (['checkbox', 'radio', 'switch'].includes(role)) return role
  if (role === 'link') return 'link'
  if (element instanceof HTMLInputElement) {
    return ['button', 'submit', 'image'].includes(element.type) ? 'button' : element.type || 'text'
  }
  if (element instanceof HTMLTextAreaElement) return 'textarea'
  if (element instanceof HTMLSelectElement) return 'select'
  if (element.isContentEditable) return 'contenteditable'
  if (element.matches('a[href]')) return 'link'
  return 'button'
}

function canAutoExecuteControl(controlType, label) {
  if (controlType === 'tab') return true
  return controlType === 'button' && !HIGH_RISK_BUTTON_LABEL.test(label)
    && SAFE_BUTTON_LABEL.test(label)
}

function normalizeControlText(value) {
  return String(value || '').trim().toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '')
}

function getControlPriority(label, userMessage, element, documentRef) {
  const normalizedLabel = normalizeControlText(label)
  const normalizedMessage = normalizeControlText(userMessage)
  const labelMatchesIntent = normalizedLabel.length >= 2
    && normalizedMessage.includes(normalizedLabel)
  const rect = element.getBoundingClientRect()
  const isInViewport = rect.bottom > 0 && rect.right > 0
    && rect.top < (documentRef.defaultView?.innerHeight || 0)
    && rect.left < (documentRef.defaultView?.innerWidth || 0)
  return { labelMatchesIntent, isInViewport }
}

function getAgentControlElements(documentRef) {
  const workspace = documentRef?.querySelector?.('.workspace-shell')
  const roots = [
    workspace || documentRef?.querySelector?.('.app-main'),
    ...(documentRef?.querySelectorAll?.('.el-overlay') || [])
  ].filter(Boolean)
  return [...new Set(roots)].flatMap(root => [...root.querySelectorAll(AGENT_CONTROL_SELECTOR)])
    .filter(element => !element.closest('.floating-ai-chat-root, .agent-executor-root'))
    .filter(isVisibleAgentControl)
}

export function getAgentPageControls(router, documentRef = globalThis.document, userMessage = '') {
  const route = router?.currentRoute?.value
  if (!route) return []

  const candidates = getAgentControlElements(documentRef)
  const keyCounts = new Map()
  candidates.forEach(element => {
    const key = readControlKey(element)
    keyCounts.set(key, (keyCounts.get(key) || 0) + 1)
  })

  return candidates
    .filter(element => keyCounts.get(readControlKey(element)) === 1)
    .map((element, index) => {
      const key = readControlKey(element)
      const controlType = readControlType(element)
      const label = readControlLabel(element)
      const options = element instanceof HTMLSelectElement
        ? [...element.options].filter(option => !option.disabled).slice(0, Math.min(64, Number(element.getAttribute('data-agent-options-limit')) || 12)).map(option => option.text.trim())
        : []
      const priority = getControlPriority(label, userMessage, element, documentRef)
      return {
        index,
        ...priority,
        key,
        label,
        controlType,
        options,
        disabled: false,
        autoExecute: canAutoExecuteControl(controlType, label)
      }
    })
    .sort((left, right) => Number(right.labelMatchesIntent) - Number(left.labelMatchesIntent)
      || Number(right.isInViewport) - Number(left.isInViewport)
      || left.index - right.index)
    .slice(0, 128)
    .map(({ index, labelMatchesIntent, isInViewport, ...control }) => control)
}

export function findAgentPageControl(key, router, documentRef = globalThis.document) {
  if (!key || !router?.currentRoute?.value) return null
  const matches = getAgentControlElements(documentRef)
    .filter(element => readControlKey(element) === key)
  return matches.length === 1 ? matches[0] : null
}

export function isAgentPageControlAutoExecutable(key, router, documentRef = globalThis.document) {
  const element = findAgentPageControl(key, router, documentRef)
  return Boolean(element && canAutoExecuteControl(readControlType(element), readControlLabel(element)))
}

export function matchesAgentRouteIntent(userMessage, router) {
  const text = typeof userMessage === 'string' ? userMessage.trim().toLowerCase() : ''
  if (!text || !NAVIGATION_INTENT_TERMS.some((term) => text.includes(term))) return false
  return getAgentRouteDirectory(router).some(({ title, route }) =>
    text.includes(title.toLowerCase()) || text.includes(route.toLowerCase())
  )
}

export function findAgentRouteIntent(userMessage, router) {
  const text = typeof userMessage === 'string' ? userMessage.trim().toLowerCase() : ''
  if (!text || !NAVIGATION_INTENT_TERMS.some((term) => text.includes(term))) return null
  return getAgentRouteDirectory(router).find(({ title, route }) =>
    text.includes(title.toLowerCase()) || text.includes(route.toLowerCase())
  ) || null
}
