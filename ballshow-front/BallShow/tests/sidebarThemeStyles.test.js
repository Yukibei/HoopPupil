import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

function readProjectFile(relativePath) {
  return readFileSync(resolve(currentDir, relativePath), 'utf8').replace(/\s+/g, ' ')
}

const sidebarStyleSource = readProjectFile('../src/assets/styles/sidebar.scss')
const darkModeStyleSource = readProjectFile('../src/assets/styles/dark-mode-global.scss')
const sidebarComponentSource = readProjectFile('../src/layout/components/Sidebar/index.vue')

test('侧边栏基础样式应使用统一 token，而不是写死深色背景', () => {
  assert.match(sidebarStyleSource, /--sidebar-bg:\s*var\(--bs-menu-bg,\s*var\(--bs-bg-dark\)\);/)
  assert.match(sidebarStyleSource, /background-color:\s*var\(--sidebar-bg\);/)
  assert.match(sidebarStyleSource, /border-right:\s*1px solid var\(--sidebar-border,\s*var\(--bs-border\)\);/)
  assert.doesNotMatch(sidebarStyleSource, /background-color:\s*var\(--bs-bg-darkest\);/)
})

test('侧边栏交互态不应退回主色红色 fallback', () => {
  assert.match(sidebarStyleSource, /background-color:\s*var\(--sidebar-hover-bg\) !important;/)
  assert.doesNotMatch(sidebarStyleSource, /var\(--sidebar-active-text,\s*var\(--bs-primary\)\)/)
  assert.doesNotMatch(sidebarStyleSource, /var\(--sidebar-active-bg,\s*var\(--bs-bg-dark-hover\)\)/)
  assert.doesNotMatch(sidebarStyleSource, /var\(--sidebar-active-indicator,\s*var\(--bs-primary\)\)/)
})

test('侧边栏组件不应再写死白字黑底的激活态变量', () => {
  assert.doesNotMatch(sidebarComponentSource, /--sidebar-active-text:\s*#f5f7fb;/)
  assert.doesNotMatch(sidebarComponentSource, /--sidebar-active-bg:\s*#16181d;/)
  assert.match(sidebarComponentSource, /var\(--sidebar-bg\)/)
  assert.match(sidebarComponentSource, /var\(--sidebar-text\)/)
  assert.match(sidebarComponentSource, /var\(--sidebar-active-text\)/)
})

test('暗色模式侧边栏应使用中性高亮而不是整块死黑或红色串色', () => {
  assert.match(darkModeStyleSource, /--sidebar-active-text:\s*#e5e7eb;/)
  assert.match(darkModeStyleSource, /--sidebar-active-bg:\s*rgba\(255,\s*255,\s*255,\s*0\.06\);/)
  assert.match(darkModeStyleSource, /--sidebar-icon-hover:\s*#f3f4f6;/)
  assert.doesNotMatch(darkModeStyleSource, /--sidebar-active-bg:\s*#16181d;/)
})
