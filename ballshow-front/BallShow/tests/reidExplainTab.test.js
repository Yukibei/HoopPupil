import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const supportPath = resolve(currentDir, '../src/views/reid/reidExplainCompareSupport.js')
const panelPath = resolve(currentDir, '../src/views/reid/components/ReidExplainPanel.vue')
const detailPath = resolve(currentDir, '../src/views/reid/insights/ReidInsightsDetailSection.vue')

function readProjectFile(relativePath) {
  return readFileSync(resolve(currentDir, relativePath), 'utf8').replace(/\s+/g, ' ')
}

test('ReID insights 应新增可解释性 tab 且挂载单图 explain 面板', () => {
  const insightsSource = `${readProjectFile('../src/views/reid/insights.vue')} ${readFileSync(detailPath, 'utf8').replace(/\s+/g, ' ')}`

  assert.match(insightsSource, /ReidExplainPanel/)
  assert.match(insightsSource, /activeTab === 'explain'/)
  assert.doesNotMatch(insightsSource, /推荐图片对|联调说明|示例模式|\bdemo\b/i)
})

test('ReID insights support 应纳入 explain tab 路由状态', async () => {
  const support = await import(pathToFileURL(supportPath).href)
  const explainTab = support.reidInsightsTabOptions.find((item) => item.key === 'explain')

  assert.ok(explainTab, '应存在 explain tab 配置')
  assert.deepEqual(
    support.resolveReidInsightsRouteState({ tab: 'explain', mode: 'video' }),
    { activeTab: 'explain', taskMode: 'video' }
  )

  const detail = support.getReidInsightsDetail('explain')
  assert.ok(detail?.title, 'explain 详情文案应存在')
  assert.ok(detail?.desc, 'explain 详情描述应存在')
})

test('ReID explain tab 应继续只消费单图 explain 真实契约', () => {
  const apiSource = readProjectFile('../src/api/reid.js')
  assert.ok(existsSync(panelPath), '应存在单图 explain 面板组件')

  const panelSource = readFileSync(panelPath, 'utf8').replace(/\s+/g, ' ')
  assert.match(apiSource, /export function submitReidExplain/)
  assert.match(apiSource, /\/reid\/explain/)
  assert.match(panelSource, /上传图片/)
  assert.match(panelSource, /热区/)
  assert.match(panelSource, /topRegions|top regions/i)
  assert.doesNotMatch(panelSource, /双图|compare|推荐图片对|联调说明|示例模式/i)
})

test('ReID explain tab 在上传样本后应展示可读的待解释状态', () => {
  const panelSource = readFileSync(panelPath, 'utf8').replace(/\s+/g, ' ')

  assert.match(panelSource, /样本已上传/)
  assert.match(panelSource, /待生成/)
  assert.match(panelSource, /当前选择的解释方式/)
  assert.match(panelSource, /点击开始解释后返回热区网格/)
})

test('ReID explain tab 应兼容 data 包裹的 explain 响应', () => {
  const panelSource = readFileSync(panelPath, 'utf8').replace(/\s+/g, ' ')

  assert.match(panelSource, /response\?\.data\s*\|\|\s*response\s*\|\|\s*\{\}/)
  assert.match(panelSource, /payload\.image_url\s*\|\|\s*payload\.imageUrl/)
})
