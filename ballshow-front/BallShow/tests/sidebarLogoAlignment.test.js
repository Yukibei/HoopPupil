import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const logoPath = resolve(currentDir, '../src/layout/components/Sidebar/Logo.vue')

test('sidebar logo should keep icon and title copy on one centered axis', () => {
  const source = readFileSync(logoPath, 'utf8').replace(/\s+/g, ' ')

  assert.match(source, /<div class="logo-copy">/)
  assert.match(source, /\.sidebar-logo-link\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*align-items:\s*center;[^}]*justify-content:\s*center;/)
  assert.match(source, /\.logo-copy\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*align-items:\s*center;/)
  assert.match(source, /\.logo-icon\s*\{[^}]*margin:\s*0\s+auto;/)
  assert.match(source, /\.logo-title\s*\{[^}]*text-align:\s*center;/)
  assert.match(source, /\.logo-subtitle\s*\{[^}]*text-align:\s*center;/)
})
