import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const permissionSource = readFileSync(resolve(currentDir, '../src/store/modules/permission.js'), 'utf8')

test('static sidebar filtering should respect route roles and permissions', () => {
  assert.match(permissionSource, /route\.permissions\s*&&\s*!auth\.hasPermiOr\(route\.permissions\)/)
  assert.match(permissionSource, /route\.roles\s*&&\s*!auth\.hasRoleOr\(route\.roles\)/)
})
