import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const poseIndexPath = resolve(currentDir, '../src/views/ai-pose/pages/analyze/index.vue')
const poseIndexSource = readFileSync(poseIndexPath, 'utf8')

test('姿态分析页不会在路由首屏阶段静态引入 echarts 图表组件', () => {
  assert.equal(
    poseIndexSource.includes("import ActionScore from '@/views/ai-pose/components/ActionScore.vue'"),
    false
  )
  assert.equal(
    poseIndexSource.includes("import RadarCompare from '@/views/ai-pose/components/analyze/shared/RadarCompare.vue'"),
    false
  )
})

test('姿态分析页改为按需异步加载图表组件', () => {
  assert.match(
    poseIndexSource,
    /const ActionScore = createRecoverableAsyncComponent\(\s*\(\) => import\('@\/views\/ai-pose\/components\/ActionScore\.vue'\)/
  )
  assert.match(
    poseIndexSource,
    /const RadarCompare = createRecoverableAsyncComponent\(\s*\(\) => import\('@\/views\/ai-pose\/components\/analyze\/shared\/RadarCompare\.vue'\)/
  )
})
