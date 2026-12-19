import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const supportPath = resolve(currentDir, '../src/views/reid/reidExplainCompareSupport.js')
const componentPath = resolve(currentDir, '../src/views/reid/components/ReidExplainComparePanel.vue')
const detailPath = resolve(currentDir, '../src/views/reid/insights/ReidInsightsDetailSection.vue')

function readProjectFile(relativePath) {
  return readFileSync(resolve(currentDir, relativePath), 'utf8')
}

test('ReID 洞察页应提供真实 compare 面板且不暴露开发态信息', () => {
  const insightsSource = `${readProjectFile('../src/views/reid/insights.vue').replace(/\s+/g, ' ')} ${readFileSync(detailPath, 'utf8').replace(/\s+/g, ' ')}`
  assert.match(insightsSource, /compare/)
  assert.match(insightsSource, /ReidExplainComparePanel/)
  assert.ok(existsSync(componentPath), '应存在 compare 面板组件')

  const componentSource = readFileSync(componentPath, 'utf8').replace(/\s+/g, ' ')
  assert.match(componentSource, /开始对比/)
  assert.match(componentSource, /上传图片/)
  assert.match(componentSource, /结果解读/)
  assert.match(componentSource, /热区加载失败|热区生成中/)
  assert.doesNotMatch(componentSource, /载入示例/)
  assert.doesNotMatch(componentSource, /联调建议/)
  assert.doesNotMatch(componentSource, /推荐图片对/)
  assert.doesNotMatch(componentSource, /示例模式/)
})

test('ReID explain compare support 应保持真实契约消费与基础状态能力', async () => {
  assert.ok(existsSync(supportPath), '应存在 compare support helper')

  const support = await import(pathToFileURL(supportPath).href)
  const routeState = support.resolveReidInsightsRouteState({ tab: 'compare', mode: 'video' })
  assert.deepEqual(routeState, { activeTab: 'compare', taskMode: 'video' })

  const emptyState = support.createEmptyExplainCompareState()
  assert.equal(emptyState.status, 'idle')
  assert.equal(emptyState.left.title, '左侧样本')
  assert.equal(emptyState.right.title, '右侧样本')
  assert.equal(emptyState.metrics.length, 3)
  assert.equal(emptyState.highlights.length, 3)

  const loadingState = support.createLoadingExplainCompareState(emptyState)
  assert.equal(loadingState.status, 'loading')
  assert.match(loadingState.summary, /对比中/)

  const errorState = support.createErrorExplainCompareState('compare 接口暂不可用', emptyState)
  assert.equal(errorState.status, 'error')
  assert.match(errorState.summary, /暂不可用/)

  const normalized = support.normalizeExplainCompareResponse({
    left: {
      image_url: '/reid/explain/image/left.jpg',
      top_regions: [
        { name: '上半身', attention_score: 0.82 },
        { name: '号码区', attention_score: 0.65 }
      ]
    },
    right: {
      image_url: '/reid/explain/image/right.jpg',
      top_regions: [
        { name: '号码区', attention_score: 0.79 },
        { name: '下肢', attention_score: 0.44 }
      ]
    },
    diff: {
      focus_shift: '左图更关注上半身，右图转向号码区',
      supports_match: true,
      shared_regions: ['号码区'],
      left_only_regions: ['上半身'],
      right_only_regions: ['下肢'],
      metrics: {
        overlap_ratio: 0.64,
        attention_gap: 0.12,
        evidence_score: 0.78
      }
    }
  })

  assert.equal(normalized.diff.supportsMatch, true)
  assert.equal(normalized.metrics[0].label, '关注重叠')
  assert.equal(normalized.left.topRegions[0].label, '上半身')
  assert.equal(normalized.highlights[0].value, '号码区')
  assert.match(normalized.summary, /号码区/)
  assert.equal('REID_EXPLAIN_COMPARE_RECOMMENDED_PAIRS' in support, false)
  assert.equal('createDemoExplainCompareState' in support, false)
})

test('ReID API 应封装真实 explain compare 请求', () => {
  const apiSource = readProjectFile('../src/api/reid.js').replace(/\s+/g, ' ')
  assert.match(apiSource, /export function submitReidExplainCompare/)
  assert.match(apiSource, /left_file/)
  assert.match(apiSource, /right_file/)
  assert.match(apiSource, /\/reid\/explain\/compare/)
})
