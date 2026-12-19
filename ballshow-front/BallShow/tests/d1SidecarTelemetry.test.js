import test from 'node:test'
import assert from 'node:assert/strict'

import { createD1SidecarTelemetry } from '../src/components/ai-agent/multi-agent/demo/d1SidecarTelemetry.js'

const TRACE_SUMMARY_KEYS = [
  'traceId',
  'runId',
  'taskId',
  'stepId',
  'role',
  'stage',
  'type',
  'status',
  'pageKey',
  'actionKind',
  'riskLevel',
  'confirmationStatus',
  'timestamp'
]

test('createD1SidecarTelemetry should emit only anonymous pilot sidecar summaries', () => {
  const telemetry = createD1SidecarTelemetry({
    status: 'done',
    task: {
      taskId: 'd1-run-1',
      metrics: {
        latencyMs: 1234,
        retryCount: 0
      },
      steps: [
        {
          stepId: 'd1-load-player-image',
          pageId: 'reid-image-search',
          riskLevel: 'medium',
          action: {
            actionId: 'd1-load-player-image',
            kind: 'load_builtin_asset',
            payload: {
              pageKey: 'reid-image-search',
              route: '/private/raw-route',
              assetKey: 'private-player-image'
            }
          }
        }
      ]
    },
    trace: [
      {
        traceId: 'trace-1',
        role: 'executor',
        stage: 'execute',
        type: 'action_executed',
        status: 'ok',
        message: '报告全文：这里不应进入 U6 sidecar',
        payload: {
          stepId: 'd1-load-player-image',
          actionId: 'd1-load-player-image',
          actionKind: 'load_builtin_asset',
          pageId: 'reid-image-search',
          route: '/private/raw-route',
          assetKey: 'private-player-image'
        },
        timestamp: 100
      },
      {
        traceId: 'trace-2',
        role: 'verifier',
        stage: 'verify',
        type: 'verification_passed',
        status: 'ok',
        payload: {
          stepId: 'd1-load-player-image'
        },
        timestamp: 200
      }
    ]
  })

  assert.equal(telemetry.rawEventWrite, 'disabled')
  assert.equal(telemetry.trialSummary.rawEventWrite, 'disabled')
  assert.equal(telemetry.trialSummary.pilotOrFormal, 'pilot')
  assert.equal(telemetry.trialSummary.success, true)
  assert.equal(telemetry.trialSummary.domTrials, 1)
  assert.equal(telemetry.trialSummary.verificationPasses, 1)

  for (const item of telemetry.traceSummary) {
    assert.deepEqual(Object.keys(item), TRACE_SUMMARY_KEYS)
  }

  const serialized = JSON.stringify(telemetry)
  assert.equal(serialized.includes('报告全文'), false)
  assert.equal(serialized.includes('/private/raw-route'), false)
  assert.equal(serialized.includes('private-player-image'), false)
})
