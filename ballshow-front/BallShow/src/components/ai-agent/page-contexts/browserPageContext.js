import {
  findAgentPageControl,
  isAgentPageControlAutoExecutable,
  isVisibleAgentControl
} from '../knowledge/agentRouteDirectory.js'

function getPageRoot() {
  return document.querySelector('.app-main')
}

function findMarkedElements(elementKey) {
  const root = getPageRoot()
  if (!root || !elementKey) return []
  return [...root.querySelectorAll('[data-agent-key]')]
    .filter(element => element.getAttribute('data-agent-key') === elementKey)
    .filter(isVisibleAgentControl)
}

function findVisibleMarkedElement(elementKey, router) {
  return findAgentPageControl(elementKey, router)
    || findMarkedElements(elementKey).find(element => element.getClientRects().length > 0)
}

function findControl(elementKey, selector, router) {
  const directMatch = findAgentPageControl(elementKey, router)
  if (directMatch?.matches(selector)) return directMatch
  const marked = findMarkedElements(elementKey)
  const matches = marked.flatMap(element => [
    ...(element.matches(selector) ? [element] : []),
    ...element.querySelectorAll(selector)
  ]).filter(isVisibleAgentControl)
  return matches.length === 1 ? matches[0] : null
}

function dispatchInputEvents(element) {
  const EventConstructor = element.ownerDocument.defaultView.Event
  element.dispatchEvent(new EventConstructor('input', { bubbles: true }))
  element.dispatchEvent(new EventConstructor('change', { bubbles: true }))
}

function isRequestedRadioOption(element, value) {
  const requested = String(value || '').trim().toLowerCase()
  const choices = [
    element.value,
    element.getAttribute('value'),
    element.getAttribute('aria-label'),
    element.labels?.[0]?.textContent,
    element.textContent
  ]
  return choices.some(choice => String(choice || '').trim().toLowerCase() === requested)
}

function setControlValue(element, value) {
  if (element instanceof HTMLSelectElement) {
    const requested = String(value).trim().toLowerCase()
    const option = [...element.options].find(item =>
      item.value.toLowerCase() === requested || item.text.trim().toLowerCase() === requested
    )
    if (!option) throw new Error('选项列表中没有与请求匹配的值')
    element.value = option.value
  } else if (element instanceof HTMLInputElement && element.type === 'radio') {
    if (!isRequestedRadioOption(element, value)) throw new Error('单选项中没有与请求匹配的值')
    element.click()
    return
  } else if (element instanceof HTMLInputElement && element.type === 'checkbox') {
    element.checked = ['true', '1', 'yes', '是'].includes(String(value).trim().toLowerCase())
  } else if (element.matches('[role="radio"]')) {
    if (!isRequestedRadioOption(element, value)) throw new Error('单选项中没有与请求匹配的值')
    element.click()
    return
  } else if (element.matches('[role="checkbox"], [role="switch"]')) {
    const requested = ['true', '1', 'yes', '是'].includes(String(value).trim().toLowerCase())
    if ((element.getAttribute('aria-checked') === 'true') !== requested) element.click()
    return
  } else if (element.isContentEditable) {
    element.textContent = String(value)
  } else {
    const prototype = Object.getPrototypeOf(element)
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
    if (!setter) throw new Error('此控件不支持设置文本')
    setter.call(element, String(value))
  }
  dispatchInputEvents(element)
}

function isUploadInputInVisibleRoot(input, root) {
  let current = input.parentElement
  while (current && current !== root) {
    const style = window.getComputedStyle(current)
    if (style.display === 'none' || style.visibility === 'hidden'
      || Number(style.opacity) <= 0.01 || current.getAttribute('aria-hidden') === 'true') return false
    current = current.parentElement
  }
  return current === root
}

function resolveUploadInput(file) {
  const pageRoot = getPageRoot()
  const visibleOverlays = [...document.querySelectorAll('.el-overlay')]
    .filter(isVisibleAgentControl)
  const roots = [pageRoot, ...visibleOverlays].filter(Boolean)
  const inputs = [...new Set(roots.flatMap(root =>
    [...root.querySelectorAll('input[type="file"]')]
      .filter(input => !input.disabled && isUploadInputInVisibleRoot(input, root))
  ))]
  const fileName = String(file.name || '').toLowerCase()
  const fileType = String(file.type || '').toLowerCase()
  const extension = fileName.includes('.') ? fileName.slice(fileName.lastIndexOf('.')) : ''
  const matching = inputs.filter(input => {
    const acceptedTypes = input.accept.toLowerCase().split(',').map(type => type.trim()).filter(Boolean)
    return acceptedTypes.length === 0 || acceptedTypes.some(type =>
      type.startsWith('.') ? extension === type
        : type.endsWith('/*') ? fileType.startsWith(type.slice(0, -1))
          : type === fileType
    )
  })
  if (matching.length !== 1) throw new Error('当前页面没有唯一匹配的文件上传控件')
  return matching[0]
}

export function createBrowserPageContext(router) {
  return {
    getElement(elementKey) {
      return findVisibleMarkedElement(elementKey, router)
    },

    resolveActionElement(action) {
      const key = action?.payload?.targetKey || action?.payload?.elementKey
        || action?.payload?.fieldKey || action?.payload?.buttonKey
      return findVisibleMarkedElement(key, router)
    },

    getResultSummary() {
      const root = getPageRoot()
      if (!root) return null
      const text = (root.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 3000)
      return text ? { route: router.currentRoute.value.fullPath, text } : null
    },

    getResultEvidence() {
      return this.getResultSummary()
    },

    async setField(fieldKey, value) {
      const control = findControl(fieldKey, 'input:not([type="file"]):not([type="password"]):not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea, select, [contenteditable="true"], [role="checkbox"], [role="radio"], [role="switch"]', router)
      if (!control) throw new Error('找不到唯一可编辑控件，请先定位页面字段')
      setControlValue(control, value)
    },

    async triggerButton(buttonKey) {
      const button = findControl(buttonKey, 'button, input[type="button"], input[type="submit"], [role="button"], [role="tab"], [role="menuitem"], [role="option"], a[href], [role="link"]', router)
      if (!button) throw new Error('找不到唯一可操作控件')
      button.click()
    },

    async uploadUserAsset(file, options = {}) {
      const files = options.files?.length ? options.files : [file]
      const input = resolveUploadInput(files[0])
      if (files.length > 1 && !input.multiple) throw new Error('上传控件不支持多个文件')
      const transfer = new DataTransfer()
      files.forEach(item => transfer.items.add(item))
      input.files = transfer.files
      dispatchInputEvents(input)
    },

    async loadBuiltinAsset(file) {
      await this.uploadUserAsset(file)
    },

    isAutoExecuteButton(buttonKey) {
      return isAgentPageControlAutoExecutable(buttonKey, router)
    }
  }
}
