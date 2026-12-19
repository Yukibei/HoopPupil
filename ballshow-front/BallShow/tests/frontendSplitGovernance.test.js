import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

function readProjectFile(relativePath) {
  return readFileSync(resolve(currentDir, relativePath), 'utf8').replace(/\s+/g, ' ')
}

test('court 页面应拆为装配层 + 状态模块 + 子区块组件', () => {
  const pageSource = readProjectFile('../src/views/basketball/venue/court/index.vue')
  const statePath = resolve(currentDir, '../src/views/basketball/venue/court/support/useCourtPageState.js')
  const listSectionPath = resolve(currentDir, '../src/views/basketball/venue/court/page/CourtListSection.vue')
  const bookingSectionPath = resolve(currentDir, '../src/views/basketball/venue/court/page/CourtBookingSection.vue')

  assert.ok(existsSync(statePath), '应存在 court 页面状态模块')
  assert.ok(existsSync(listSectionPath), '应存在球场列表子区块')
  assert.ok(existsSync(bookingSectionPath), '应存在预约列表子区块')
  assert.match(pageSource, /useCourtPageState/)
  assert.match(pageSource, /CourtListSection/)
  assert.match(pageSource, /CourtBookingSection/)
})

test('reid insights 页面应拆为装配层 + 状态模块 + detail 装配区', () => {
  const pageSource = readProjectFile('../src/views/reid/insights.vue')
  const statePath = resolve(currentDir, '../src/views/reid/insights/useReidInsightsState.js')
  const detailPath = resolve(currentDir, '../src/views/reid/insights/ReidInsightsDetailSection.vue')

  assert.ok(existsSync(statePath), '应存在 reid insights 状态模块')
  assert.ok(existsSync(detailPath), '应存在 reid insights detail 装配区')
  assert.match(pageSource, /useReidInsightsState/)
  assert.match(pageSource, /ReidInsightsDetailSection/)
})

test('router 应抽出 basketball、reid、ai-center、ai-pose 模块路由', () => {
  const routerSource = readProjectFile('../src/router/index.js')

  assert.match(routerSource, /from '\.\/modules\/basketball'/)
  assert.match(routerSource, /from '\.\/modules\/reid'/)
  assert.match(routerSource, /from '\.\/modules\/ai-center'/)
  assert.match(routerSource, /from '\.\/modules\/ai-pose'/)
})
