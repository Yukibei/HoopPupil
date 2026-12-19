import test from 'node:test'
import assert from 'node:assert/strict'

import {
  evaluateU5Interop,
  renderU5InteropReport,
} from '../src/components/ai-agent/protocol-bridge/eval/runInteropEval.js'

test('U5 interop eval covers dryRun demos without executor use', () => {
  const evalResult = evaluateU5Interop()

  assert.equal(evalResult.results.length, 6)
  assert.equal(evalResult.metrics.demoPassRate, 100)
  assert.equal(evalResult.metrics.openAIToolSchemaPassRate, 100)
  assert.equal(evalResult.metrics.anthropicToolSchemaPassRate, 100)
  assert.equal(evalResult.metrics.mcpImportSuccessRate, 100)
  assert.equal(evalResult.metrics.highRiskConfirmationCoverageRate, 100)
  assert.equal(evalResult.metrics.executorZeroCoverageRate, 100)

  for (const result of evalResult.results) {
    assert.equal(result.executorInvocationCount, 0)
  }
})

test('U5 interop report is Chinese and includes failure reason column', () => {
  const report = renderU5InteropReport(evaluateU5Interop())

  assert.ok(report.includes('# U5 互通评测报告'))
  assert.ok(report.includes('所有 Demo 均为 dryRun 形式'))
  assert.ok(report.includes('失败原因'))
  assert.ok(report.includes('executorInvocationCount'))
})
