/**
 * BsMessage — 自定义卡片式消息通知
 *
 * 替代 ElMessage / ElNotification，统一项目通知样式。
 * 设计：左侧色条 + 图标 + 文字，顶部居中弹出，自动消失。
 *
 * 用法：
 *   import { bsMessage } from '@/utils/bs-message'
 *   bsMessage.success('操作成功')
 *   bsMessage.error('出错了')
 *   bsMessage.warning('请注意')
 *   bsMessage.info('提示信息')
 *   bsMessage({ type: 'success', message: '...', duration: 3000 })
 */

// ——— SVG 图标 ———
const ICONS = {
  success: `<svg stroke="currentColor" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
  error: `<svg stroke="currentColor" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
  warning: `<svg stroke="currentColor" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
  info: `<svg stroke="currentColor" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13 16h-1v-4h1m0-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`
}

// ——— 主题配色 ———
const THEMES = {
  success: {
    bg: '#f0fdf4', bgDark: '#052e16',
    border: '#22c55e', borderDark: '#15803d',
    text: '#14532d', textDark: '#dcfce7',
    icon: '#16a34a',
    hoverBg: '#dcfce7', hoverBgDark: '#064e3b'
  },
  info: {
    bg: '#eff6ff', bgDark: '#0c1a3d',
    border: '#3b82f6', borderDark: '#1d4ed8',
    text: '#1e3a5f', textDark: '#dbeafe',
    icon: '#2563eb',
    hoverBg: '#dbeafe', hoverBgDark: '#1e3a5f'
  },
  warning: {
    bg: '#fefce8', bgDark: '#422006',
    border: '#eab308', borderDark: '#a16207',
    text: '#713f12', textDark: '#fef9c3',
    icon: '#ca8a04',
    hoverBg: '#fef9c3', hoverBgDark: '#713f12'
  },
  error: {
    bg: '#fef2f2', bgDark: '#450a0a',
    border: '#ef4444', borderDark: '#b91c1c',
    text: '#7f1d1d', textDark: '#fee2e2',
    icon: '#dc2626',
    hoverBg: '#fee2e2', hoverBgDark: '#7f1d1d'
  }
}

// ——— 容器管理 ———
let container = null
let instanceId = 0

function getContainer() {
  if (container && document.body.contains(container)) return container
  container = document.createElement('div')
  container.className = 'bs-message-container'
  container.setAttribute('style', `
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 99999;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    pointer-events: none;
    width: auto;
    max-width: 480px;
  `)
  document.body.appendChild(container)
  return container
}

// ——— 暗色模式检测 ———
function isDark() {
  return document.documentElement.classList.contains('dark') ||
    document.documentElement.classList.contains('theme-dark')
}

// ——— 核心：创建一条消息 ———
function createMessage(options) {
  const type = options.type || 'info'
  const message = typeof options === 'string' ? options : (options.message || options.content || '')
  const duration = options.duration ?? 3000
  const theme = THEMES[type] || THEMES.info
  const dark = isDark()
  const id = ++instanceId

  const el = document.createElement('div')
  el.className = 'bs-message-item'
  el.dataset.id = id
  el.setAttribute('role', 'alert')

  // 样式
  const bg = dark ? theme.bgDark : theme.bg
  const borderColor = dark ? theme.borderDark : theme.border
  const textColor = dark ? theme.textDark : theme.text
  const hoverBg = dark ? theme.hoverBgDark : theme.hoverBg

  el.setAttribute('style', `
    pointer-events: auto;
    display: flex;
    align-items: center;
    padding: 10px 18px;
    border-radius: 10px;
    border-left: 4px solid ${borderColor};
    background: ${bg};
    color: ${textColor};
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    box-shadow: 0 4px 16px rgba(0,0,0,${dark ? '0.4' : '0.1'}), 0 1px 4px rgba(0,0,0,${dark ? '0.3' : '0.06'});
    transform: translateY(-12px) scale(0.96);
    opacity: 0;
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    cursor: default;
    max-width: 480px;
    min-width: 200px;
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    white-space: normal;
    word-break: break-word;
  `)

  // hover 效果
  el.addEventListener('mouseenter', () => {
    el.style.background = hoverBg
    el.style.transform = 'translateY(0) scale(1.03)'
  })
  el.addEventListener('mouseleave', () => {
    el.style.background = bg
    el.style.transform = 'translateY(0) scale(1)'
  })

  // 图标
  const iconWrap = document.createElement('span')
  iconWrap.setAttribute('style', `
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    margin-right: 10px;
    color: ${theme.icon};
    display: flex;
    align-items: center;
    justify-content: center;
  `)
  iconWrap.innerHTML = ICONS[type] || ICONS.info
  const svg = iconWrap.querySelector('svg')
  if (svg) {
    svg.setAttribute('width', '20')
    svg.setAttribute('height', '20')
  }

  // 文字
  const textEl = document.createElement('span')
  textEl.textContent = message
  textEl.setAttribute('style', `flex: 1; min-width: 0;`)

  // 关闭按钮
  const closeBtn = document.createElement('span')
  closeBtn.setAttribute('style', `
    margin-left: 12px;
    cursor: pointer;
    opacity: 0.4;
    font-size: 16px;
    line-height: 1;
    transition: opacity 0.2s;
    flex-shrink: 0;
  `)
  closeBtn.textContent = '\u00d7'
  closeBtn.addEventListener('mouseenter', () => { closeBtn.style.opacity = '1' })
  closeBtn.addEventListener('mouseleave', () => { closeBtn.style.opacity = '0.4' })
  closeBtn.addEventListener('click', () => removeMessage(el))

  el.appendChild(iconWrap)
  el.appendChild(textEl)
  el.appendChild(closeBtn)

  // 挂载
  const c = getContainer()
  c.appendChild(el)

  // 入场动画
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.style.transform = 'translateY(0) scale(1)'
      el.style.opacity = '1'
    })
  })

  // 自动消失
  let timer = null
  if (duration > 0) {
    timer = setTimeout(() => removeMessage(el), duration)
  }

  // hover 暂停消失
  el.addEventListener('mouseenter', () => { if (timer) { clearTimeout(timer); timer = null } })
  el.addEventListener('mouseleave', () => {
    if (duration > 0) timer = setTimeout(() => removeMessage(el), duration)
  })

  return { close: () => removeMessage(el) }
}

function removeMessage(el) {
  if (!el || !el.parentNode) return
  el.style.transform = 'translateY(-12px) scale(0.96)'
  el.style.opacity = '0'
  setTimeout(() => {
    el.parentNode?.removeChild(el)
    // 清理空容器
    if (container && container.children.length === 0) {
      container.parentNode?.removeChild(container)
      container = null
    }
  }, 300)
}

// ——— 导出 API ———
export function bsMessage(options) {
  if (typeof options === 'string') {
    return createMessage({ type: 'info', message: options })
  }
  return createMessage(options)
}

bsMessage.success = (msg, opts = {}) => createMessage({ ...opts, type: 'success', message: msg })
bsMessage.error = (msg, opts = {}) => createMessage({ ...opts, type: 'error', message: msg })
bsMessage.warning = (msg, opts = {}) => createMessage({ ...opts, type: 'warning', message: msg })
bsMessage.info = (msg, opts = {}) => createMessage({ ...opts, type: 'info', message: msg })

// ——— ElMessage 兼容层 ———
// 用于全局拦截 ElMessage 调用，使其走 BsMessage 样式
export function createElMessageProxy() {
  const handler = (typeOrOptions) => {
    if (typeof typeOrOptions === 'string') {
      return createMessage({ type: 'info', message: typeOrOptions })
    }
    const type = typeOrOptions.type || 'info'
    const message = typeOrOptions.message || ''
    const duration = typeOrOptions.duration ?? 3000
    return createMessage({ type, message, duration })
  }
  handler.success = (msg) => {
    if (typeof msg === 'object') return createMessage({ ...msg, type: 'success', message: msg.message })
    return createMessage({ type: 'success', message: msg })
  }
  handler.error = (msg) => {
    if (typeof msg === 'object') return createMessage({ ...msg, type: 'error', message: msg.message })
    return createMessage({ type: 'error', message: msg })
  }
  handler.warning = (msg) => {
    if (typeof msg === 'object') return createMessage({ ...msg, type: 'warning', message: msg.message })
    return createMessage({ type: 'warning', message: msg })
  }
  handler.info = (msg) => {
    if (typeof msg === 'object') return createMessage({ ...msg, type: 'info', message: msg.message })
    return createMessage({ type: 'info', message: msg })
  }
  handler.closeAll = () => {
    if (container) {
      Array.from(container.children).forEach(removeMessage)
    }
  }
  return handler
}

// ElNotification 兼容层
export function createElNotificationProxy() {
  const handler = (options) => {
    if (typeof options === 'string') {
      return createMessage({ type: 'info', message: options, duration: 4500 })
    }
    const type = options.type || 'info'
    const title = options.title || ''
    const message = options.message || ''
    const text = title ? `${title}: ${message}` : message
    const duration = options.duration ?? 4500
    return createMessage({ type, message: text, duration })
  }
  handler.success = (opt) => {
    if (typeof opt === 'string') return createMessage({ type: 'success', message: opt, duration: 4500 })
    return handler({ ...opt, type: 'success' })
  }
  handler.error = (opt) => {
    if (typeof opt === 'string') return createMessage({ type: 'error', message: opt, duration: 4500 })
    return handler({ ...opt, type: 'error' })
  }
  handler.warning = (opt) => {
    if (typeof opt === 'string') return createMessage({ type: 'warning', message: opt, duration: 4500 })
    return handler({ ...opt, type: 'warning' })
  }
  handler.info = (opt) => {
    if (typeof opt === 'string') return createMessage({ type: 'info', message: opt, duration: 4500 })
    return handler({ ...opt, type: 'info' })
  }
  handler.closeAll = () => {
    if (container) {
      Array.from(container.children).forEach(removeMessage)
    }
  }
  return handler
}

export default bsMessage
