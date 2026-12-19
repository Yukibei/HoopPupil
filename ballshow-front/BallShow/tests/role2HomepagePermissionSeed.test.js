import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const projectRoot = path.resolve(import.meta.dirname, '..')
const sqlRoot = path.resolve(projectRoot, '..', '..', 'ballshow-back', 'BallShow', 'sql')

function readSql(fileName) {
  return fs.readFileSync(path.join(sqlRoot, fileName), 'utf8')
}

test('ball_menu_init should seed news menu and role2 homepage read grants', () => {
  const sql = readSql('ball_menu_init.sql')

  assert.match(sql, /basketball:news:list/)
  assert.match(sql, /basketball:news:query/)
  assert.match(sql, /role_id,\s*menu_id\)[\s\S]*\(\s*2\s*,\s*2000\s*\)/)
  assert.match(sql, /role_id,\s*menu_id\)[\s\S]*\(\s*2\s*,\s*2001\s*\)/)
  assert.match(sql, /role_id,\s*menu_id\)[\s\S]*\(\s*2\s*,\s*2003\s*\)/)
  assert.match(sql, /role_id,\s*menu_id\)[\s\S]*\(\s*2\s*,\s*2008\s*\)/)
  assert.match(sql, /role_id,\s*menu_id\)[\s\S]*\(\s*2\s*,\s*2051\s*\)/)
  assert.match(sql, /role_id,\s*menu_id\)[\s\S]*\(\s*2\s*,\s*2061\s*\)/)
})

test('phase4_init should grant dashboard view to role 2', () => {
  const sql = readSql('phase4_init.sql')

  assert.match(sql, /dashboard:view/)
  assert.match(sql, /INSERT[\s\S]*sys_role_menu[\s\S]*SELECT\s+2,\s*menu_id[\s\S]*dashboard:view/)
})

test('homepage permission upgrade script should exist for existing databases', () => {
  const fileName = 'homepage_role2_permissions_20260324.sql'
  const sql = readSql(fileName)

  assert.match(sql, /basketball:news:list/)
  assert.match(sql, /basketball:player:list/)
  assert.match(sql, /basketball:team:list/)
  assert.match(sql, /basketball:aireport:list/)
  assert.match(sql, /community:post:list/)
  assert.match(sql, /dashboard:view/)
  assert.match(sql, /INSERT IGNORE INTO sys_role_menu/)
})
