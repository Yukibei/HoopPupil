import { AGENT_ROLE_KEYS, AGENT_TASK_STAGES } from './agentRoleProtocol.js'
import { createExecutionTraceStore } from './blackboard/executionTraceStore.js'
import { createTaskBlackboard } from './blackboard/taskBlackboard.js'
import { createPageLockManager } from './concurrency/pageLockManager.js'
import { createUserConfirmationGate } from './gates/userConfirmationGate.js'
import { createVerificationGate } from './gates/verificationGate.js'
import {
  planTask,
  releaseTaskLocks,
  runTaskStep
} from './orchestratorRuntime.js'
import { createCriticAgent } from './roles/criticAgent.js'
import { createExecutorAgent } from './roles/executorAgent.js'
import { createPlannerAgent } from './roles/plannerAgent.js'
import { createRouterAgent } from './roles/routerAgent.js'
import { createVerifierAgent } from './roles/verifierAgent.js'

export class MultiAgentOrchestrator {
  constructor(options = {}) {
    this.blackboard = options.blackboard || createTaskBlackboard()
    this.traceStore = options.traceStore || createExecutionTraceStore()
    this.pageLockManager = options.pageLockManager || createPageLockManager()
    this.confirmationGate = options.confirmationGate || createUserConfirmationGate()
    this.verificationGate = options.verificationGate || createVerificationGate()
    this.planner = options.planner || createPlannerAgent()
    this.router = options.router || createRouterAgent()
    this.executor = options.executor || createExecutorAgent()
    this.verifier = options.verifier || createVerifierAgent()
    this.critic = options.critic || createCriticAgent()
  }

  getTask(taskId) {
    return this.blackboard.getTask(taskId)
  }

  getTrace(taskId) {
    return this.traceStore.list(taskId)
  }

  async runTask(taskInput = {}, runtime = {}) {
    const startedAt = Date.now()
    const task = this.blackboard.createTask(taskInput)
    const taskId = task.taskId

    this.traceStore.append(taskId, {
      role: AGENT_ROLE_KEYS.ORCHESTRATOR,
      stage: AGENT_TASK_STAGES.PLAN,
      type: 'task_started',
      status: 'running',
      message: task.userGoal
    })

    try {
      const plannedTask = await planTask(this, taskId, runtime)
      for (const step of plannedTask.steps) {
        const outcome = await runTaskStep(this, taskId, step.stepId, runtime)
        if (outcome?.status === 'awaiting_confirmation') {
          this.blackboard.recordMetrics(taskId, {
            latencyMs: Date.now() - startedAt
          })
          return {
            status: 'awaiting_confirmation',
            task: this.blackboard.getTask(taskId),
            confirmation: outcome.confirmation,
            stepId: outcome.stepId,
            trace: this.traceStore.list(taskId)
          }
        }
      }

      this.blackboard.completeTask(taskId, {
        completed: true
      })
      this.blackboard.recordMetrics(taskId, {
        latencyMs: Date.now() - startedAt
      })
      this.traceStore.append(taskId, {
        role: AGENT_ROLE_KEYS.ORCHESTRATOR,
        stage: AGENT_TASK_STAGES.DONE,
        type: 'task_completed',
        status: 'ok',
        message: '多 Agent 任务执行完成'
      })
      return {
        status: 'done',
        task: this.blackboard.getTask(taskId),
        trace: this.traceStore.list(taskId)
      }
    } catch (error) {
      this.blackboard.failTask(taskId, error?.message || '多 Agent 任务执行失败')
      this.blackboard.recordMetrics(taskId, {
        latencyMs: Date.now() - startedAt
      })
      this.traceStore.append(taskId, {
        role: AGENT_ROLE_KEYS.ORCHESTRATOR,
        stage: AGENT_TASK_STAGES.FAILED,
        type: 'task_failed',
        status: 'failed',
        message: error?.message || '多 Agent 任务执行失败'
      })
      return {
        status: 'failed',
        task: this.blackboard.getTask(taskId),
        error: error?.message || '多 Agent 任务执行失败',
        trace: this.traceStore.list(taskId)
      }
    } finally {
      releaseTaskLocks(this, taskId)
    }
  }
}

export function createMultiAgentOrchestrator(options = {}) {
  return new MultiAgentOrchestrator(options)
}
