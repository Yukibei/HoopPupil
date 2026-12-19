import { AGENT_ROLE_KEYS, AGENT_TASK_STAGES } from './agentRoleProtocol.js'
import { resolveDecisionConflict } from './concurrency/conflictResolver.js'

export function throwIfAborted(signal) {
  if (signal?.aborted) {
    throw new Error('任务已取消')
  }
}

export function findTaskStep(task, stepId) {
  return task?.steps?.find((step) => step.stepId === stepId) || null
}

function buildTracePayload(winner, losers = []) {
  return {
    winner,
    losers
  }
}

export function appendRoleMetrics(orchestrator, taskId, payload = {}) {
  if (!Number.isFinite(payload?.metrics?.tokenCost)) return
  orchestrator.blackboard.recordMetrics(taskId, {
    tokenCost: payload.metrics.tokenCost
  })
}

export function releaseTaskLocks(orchestrator, taskId) {
  const released = orchestrator.pageLockManager.releaseByOwner(taskId)
  for (const lock of released) {
    orchestrator.blackboard.removeLock(taskId, lock.pageId)
  }
}

export async function planTask(orchestrator, taskId, runtime) {
  orchestrator.blackboard.setStage(taskId, AGENT_TASK_STAGES.PLAN)
  const task = orchestrator.blackboard.getTask(taskId)
  const planResult = await orchestrator.planner.plan({
    task,
    blackboard: orchestrator.blackboard,
    traceStore: orchestrator.traceStore,
    signal: runtime.signal
  })
  appendRoleMetrics(orchestrator, taskId, planResult)
  orchestrator.blackboard.setPlan(taskId, planResult)
  orchestrator.traceStore.append(taskId, {
    role: AGENT_ROLE_KEYS.PLANNER,
    stage: AGENT_TASK_STAGES.PLAN,
    type: 'plan_ready',
    status: planResult.steps.length > 0 ? 'ok' : 'failed',
    message: planResult.reasoning || '规划完成',
    payload: {
      stepCount: planResult.steps.length
    }
  })
  const plannedTask = orchestrator.blackboard.getTask(taskId)
  if (!plannedTask?.steps?.length) {
    throw new Error('Planner 未生成可执行步骤')
  }
  return plannedTask
}

export async function runTaskStep(orchestrator, taskId, stepId, runtime) {
  while (true) {
    throwIfAborted(runtime.signal)
    const task = orchestrator.blackboard.getTask(taskId)
    const step = findTaskStep(task, stepId)
    if (!step) {
      throw new Error(`未找到步骤 ${stepId}`)
    }

    orchestrator.blackboard.setStage(taskId, AGENT_TASK_STAGES.ROUTE)
    const routeCandidates = await orchestrator.router.route({
      task,
      step,
      blackboard: orchestrator.blackboard,
      traceStore: orchestrator.traceStore,
      signal: runtime.signal
    })
    const resolved = resolveDecisionConflict(routeCandidates, {
      lockManager: orchestrator.pageLockManager,
      ownerId: taskId
    })
    if (!resolved.winner) {
      throw new Error('Router 未返回可执行页面')
    }

    appendRoleMetrics(orchestrator, taskId, resolved.winner)
    orchestrator.blackboard.applyRouteDecision(taskId, stepId, resolved.winner)
    orchestrator.traceStore.append(taskId, {
      role: AGENT_ROLE_KEYS.ROUTER,
      stage: AGENT_TASK_STAGES.ROUTE,
      type: 'route_selected',
      status: 'ok',
      message: resolved.reason,
      payload: buildTracePayload(resolved.winner, resolved.losers)
    })

    const routedTask = orchestrator.blackboard.getTask(taskId)
    const routedStep = findTaskStep(routedTask, stepId)
    const confirmation = orchestrator.confirmationGate.evaluate({
      task: routedTask,
      step: routedStep,
      decision: resolved.winner
    })
    if (!confirmation.allowed) {
      orchestrator.traceStore.append(taskId, {
        role: AGENT_ROLE_KEYS.ORCHESTRATOR,
        stage: AGENT_TASK_STAGES.ROUTE,
        type: 'awaiting_confirmation',
        status: 'paused',
        message: '高风险动作等待用户确认',
        payload: {
          stepId,
          pageId: resolved.winner.pageId,
          riskLevel: confirmation.riskLevel
        }
      })
      return {
        status: 'awaiting_confirmation',
        task: routedTask,
        confirmation,
        stepId,
        decision: resolved.winner
      }
    }

    const lockResult = orchestrator.pageLockManager.acquire({
      pageId: resolved.winner.pageId || routedTask.currentPageId,
      ownerId: taskId,
      metadata: { stepId }
    })
    if (!lockResult.ok) {
      throw new Error(lockResult.message || '页面锁申请失败')
    }
    if (lockResult.lock?.pageId) {
      orchestrator.blackboard.addLock(taskId, lockResult.lock.pageId)
    }

    try {
      orchestrator.blackboard.setStage(taskId, AGENT_TASK_STAGES.EXECUTE)
      const executionResult = await orchestrator.executor.execute({
        task: orchestrator.blackboard.getTask(taskId),
        step: findTaskStep(orchestrator.blackboard.getTask(taskId), stepId),
        routeDecision: resolved.winner,
        blackboard: orchestrator.blackboard,
        traceStore: orchestrator.traceStore,
        signal: runtime.signal,
        executeAction: runtime.executeAction
      })
      appendRoleMetrics(orchestrator, taskId, executionResult)
      orchestrator.blackboard.markStepExecuted(taskId, stepId, executionResult)
      orchestrator.traceStore.append(taskId, {
        role: AGENT_ROLE_KEYS.EXECUTOR,
        stage: AGENT_TASK_STAGES.EXECUTE,
        type: 'action_executed',
        status: executionResult.status || 'unknown',
        message: executionResult.message || '执行完成',
        payload: executionResult
      })

      orchestrator.blackboard.setStage(taskId, AGENT_TASK_STAGES.VERIFY)
      const verification = await orchestrator.verificationGate.verify({
        task: orchestrator.blackboard.getTask(taskId),
        step: findTaskStep(orchestrator.blackboard.getTask(taskId), stepId),
        executionResult,
        verifier: orchestrator.verifier,
        blackboard: orchestrator.blackboard,
        traceStore: orchestrator.traceStore,
        signal: runtime.signal
      })
      appendRoleMetrics(orchestrator, taskId, verification)

      if (verification.status === 'passed') {
        orchestrator.blackboard.markStepVerified(taskId, stepId, verification)
        orchestrator.traceStore.append(taskId, {
          role: AGENT_ROLE_KEYS.VERIFIER,
          stage: AGENT_TASK_STAGES.VERIFY,
          type: 'verification_passed',
          status: 'ok',
          message: verification.message,
          payload: verification
        })
        return {
          status: 'verified'
        }
      }

      orchestrator.blackboard.markStepFailed(taskId, stepId, verification.message)
      orchestrator.traceStore.append(taskId, {
        role: AGENT_ROLE_KEYS.VERIFIER,
        stage: AGENT_TASK_STAGES.VERIFY,
        type: 'verification_failed',
        status: 'failed',
        message: verification.message,
        payload: verification
      })

      const critique = await orchestrator.critic.review({
        task: orchestrator.blackboard.getTask(taskId),
        step: findTaskStep(orchestrator.blackboard.getTask(taskId), stepId),
        routeDecision: resolved.winner,
        executionResult,
        verification,
        blackboard: orchestrator.blackboard,
        traceStore: orchestrator.traceStore,
        signal: runtime.signal
      })
      appendRoleMetrics(orchestrator, taskId, critique)
      orchestrator.traceStore.append(taskId, {
        role: AGENT_ROLE_KEYS.CRITIC,
        stage: AGENT_TASK_STAGES.VERIFY,
        type: 'critique_ready',
        status: critique.shouldRetry ? 'retry' : 'failed',
        message: critique.message || '复盘完成',
        payload: critique
      })

      if (critique?.shouldRetry) {
        const retriedTask = orchestrator.blackboard.incrementRetry(taskId, stepId)
        const retriedStep = findTaskStep(retriedTask, stepId)
        if (retriedStep?.attempts <= retriedStep?.maxRetries) {
          orchestrator.blackboard.requeueStep(taskId, stepId, critique.message || verification.message)
          continue
        }
      }

      throw new Error(critique?.message || verification.message || executionResult.message || '步骤失败')
    } finally {
      if (lockResult.lock?.pageId) {
        orchestrator.pageLockManager.release(lockResult.lock.pageId, taskId)
        orchestrator.blackboard.removeLock(taskId, lockResult.lock.pageId)
      }
    }
  }
}
