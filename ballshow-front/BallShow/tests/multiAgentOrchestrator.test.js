import test from 'node:test'
import assert from 'node:assert/strict'

import { createMultiAgentOrchestrator } from '../src/components/ai-agent/multi-agent/MultiAgentOrchestrator.js'
import { createPageLockManager } from '../src/components/ai-agent/multi-agent/concurrency/pageLockManager.js'

test('multi-agent orchestrator should finish a verified task', async () => {
  const actions = []
  const orchestrator = createMultiAgentOrchestrator({
    planner: {
      async plan() {
        return {
          reasoning: '生成单步执行计划',
          steps: [
            {
              stepId: 'step-report',
              title: '打开报告页',
              pageId: 'ai-report',
              action: {
                kind: 'navigate',
                payload: {
                  route: '/basketball/ai-report',
                  pageKey: 'ai-report'
                }
              },
              expectedResult: '已打开'
            }
          ]
        }
      }
    },
    executor: {
      async execute({ step }) {
        actions.push(step.stepId)
        return {
          status: 'ok',
          message: '已打开 ai-report'
        }
      }
    }
  })

  const result = await orchestrator.runTask({
    taskId: 'multi-success',
    userGoal: '打开 AI 报告页'
  })

  assert.equal(result.status, 'done')
  assert.deepEqual(actions, ['step-report'])
  assert.equal(result.task.stage, 'done')
  assert.equal(result.task.steps[0].status, 'verified')
  assert.equal(result.task.metrics.retryCount, 0)
})

test('multi-agent orchestrator should require confirmation for high-risk step', async () => {
  let executeCount = 0
  const orchestrator = createMultiAgentOrchestrator({
    planner: {
      async plan() {
        return {
          steps: [
            {
              stepId: 'step-publish',
              title: '发布社区帖子',
              pageId: 'community-post-edit',
              riskLevel: 'high',
              requiresConfirmation: true,
              action: {
                kind: 'trigger_button',
                payload: {
                  pageKey: 'community-post-edit',
                  targetKey: 'publish-button'
                }
              }
            }
          ]
        }
      }
    },
    executor: {
      async execute() {
        executeCount += 1
        return { status: 'ok', message: 'should not execute' }
      }
    }
  })

  const result = await orchestrator.runTask({
    taskId: 'multi-confirm',
    userGoal: '帮我直接发帖',
    userConfirmed: false
  })

  assert.equal(result.status, 'awaiting_confirmation')
  assert.equal(result.confirmation.status, 'awaiting_confirmation')
  assert.equal(result.task.stage, 'route')
  assert.equal(executeCount, 0)
})

test('multi-agent orchestrator should retry once after verifier rejection', async () => {
  let executeCount = 0
  const orchestrator = createMultiAgentOrchestrator({
    planner: {
      async plan() {
        return {
          steps: [
            {
              stepId: 'step-retry',
              title: '执行并验证',
              pageId: 'reid-image-search',
              maxRetries: 1,
              action: {
                kind: 'navigate',
                payload: {
                  route: '/reid/image-search',
                  pageKey: 'reid-image-search'
                }
              }
            }
          ]
        }
      }
    },
    executor: {
      async execute() {
        executeCount += 1
        return {
          status: 'ok',
          message: executeCount === 1 ? '结果不完整' : '结果正确'
        }
      }
    },
    verifier: {
      async verify({ executionResult }) {
        if (executionResult.message === '结果不完整') {
          return {
            status: 'failed',
            message: 'Verifier 发现结果不完整',
            retryable: true
          }
        }
        return {
          status: 'passed',
          message: 'Verifier 验证通过'
        }
      }
    }
  })

  const result = await orchestrator.runTask({
    taskId: 'multi-retry',
    userGoal: '完成一次可恢复任务'
  })

  assert.equal(result.status, 'done')
  assert.equal(executeCount, 2)
  assert.equal(result.task.metrics.retryCount, 1)
  assert.equal(result.task.steps[0].status, 'verified')
})

test('page lock manager should block concurrent owner on same page', () => {
  const lockManager = createPageLockManager()

  const first = lockManager.acquire({
    pageId: 'ai-report',
    ownerId: 'task-1'
  })
  const second = lockManager.acquire({
    pageId: 'ai-report',
    ownerId: 'task-2'
  })

  assert.equal(first.ok, true)
  assert.equal(second.ok, false)
  assert.match(second.message, /已被 task-1 占用/)
})
