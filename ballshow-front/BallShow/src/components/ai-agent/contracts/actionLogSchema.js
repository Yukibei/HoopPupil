/**
 * 动作日志协议 v0
 *
 * 每次 action 执行都应生成一条日志记录。
 * 本模块提供 createActionLog 工厂函数，返回带有状态变更方法的日志对象。
 * 日志对象记录动作从 pending -> running -> ok/failed/aborted 的完整生命周期。
 */

/**
 * @typedef {'pending' | 'running' | 'ok' | 'failed' | 'aborted'} ActionLogStatus
 */

/**
 * @typedef {Object} ActionLogEntry
 * @property {string} logId       - 日志唯一标识，由 runId + actionId + startTime 组合生成
 * @property {string} runId       - 运行批次标识，同一次工作流中的所有动作共享
 * @property {string} actionId    - 动作标识
 * @property {string} kind        - 动作类型，对应 AGENT_ACTION_TYPES 中的值
 * @property {string} pageKey     - 目标页面标识
 * @property {string} targetKey   - 目标元素标识
 * @property {ActionLogStatus} status - 当前状态
 * @property {string} message     - 结果消息
 * @property {number} startTime   - 开始时间戳 (ms)
 * @property {number} duration    - 耗时 (ms)，在 mark 时自动计算
 * @property {Object|null} payload - 动作参数快照
 */

/** 日志状态流转有效性映射——限制非法状态跳转 */
const VALID_TRANSITIONS = {
  pending: ['running', 'aborted'],
  running: ['ok', 'failed', 'aborted']
}

/**
 * 创建动作日志对象。
 *
 * 返回的对象包含状态变更方法 (markRunning / markOk / markFailed / markAborted)
 * 和序列化方法 (toJSON)。startTime 在创建时自动记录，duration 在状态终结时自动计算。
 *
 * @param {Object} options - 日志参数
 * @param {string} options.runId      - 运行批次标识
 * @param {string} options.actionId   - 动作标识
 * @param {string} options.kind       - 动作类型
 * @param {string} [options.pageKey='']   - 目标页面标识
 * @param {string} [options.targetKey=''] - 目标元素标识
 * @returns {ActionLogEntry & { markRunning(): void, markOk(msg?: string): void, markFailed(msg?: string): void, markAborted(): void, toJSON(): Object }}
 */
export function createActionLog({
  runId,
  actionId,
  kind,
  pageKey = '',
  targetKey = ''
}) {
  if (!runId || typeof runId !== 'string') {
    throw new Error('[ActionLog] runId 为必填且必须是非空字符串')
  }
  if (!actionId || typeof actionId !== 'string') {
    throw new Error('[ActionLog] actionId 为必填且必须是非空字符串')
  }
  if (!kind || typeof kind !== 'string') {
    throw new Error('[ActionLog] kind 为必填且必须是非空字符串')
  }

  const startTime = Date.now()

  /**
   * 校验状态流转是否合法。
   * @param {ActionLogStatus} currentStatus
   * @param {ActionLogStatus} nextStatus
   */
  function assertTransition(currentStatus, nextStatus) {
    const allowed = VALID_TRANSITIONS[currentStatus]
    if (!allowed || !allowed.includes(nextStatus)) {
      throw new Error(
        `[ActionLog] 非法状态流转: '${currentStatus}' -> '${nextStatus}'`
      )
    }
  }

  return {
    logId: `${runId}-${actionId}-${startTime}`,
    runId,
    actionId,
    kind,
    pageKey: typeof pageKey === 'string' ? pageKey : '',
    targetKey: typeof targetKey === 'string' ? targetKey : '',
    status: 'pending',
    message: '',
    startTime,
    duration: 0,
    payload: null,

    /** 标记为执行中 */
    markRunning() {
      assertTransition(this.status, 'running')
      this.status = 'running'
    },

    /**
     * 标记为执行成功
     * @param {string} [message=''] - 成功消息
     */
    markOk(message = '') {
      assertTransition(this.status, 'ok')
      this.status = 'ok'
      this.message = typeof message === 'string' ? message : ''
      this.duration = Date.now() - this.startTime
    },

    /**
     * 标记为执行失败
     * @param {string} [message=''] - 失败原因
     */
    markFailed(message = '') {
      assertTransition(this.status, 'failed')
      this.status = 'failed'
      this.message = typeof message === 'string' ? message : ''
      this.duration = Date.now() - this.startTime
    },

    /** 标记为已中止 */
    markAborted() {
      assertTransition(this.status, 'aborted')
      this.status = 'aborted'
      this.duration = Date.now() - this.startTime
    },

    /**
     * 序列化为纯数据对象，剥离方法。
     * 用于持久化存储或网络传输。
     * @returns {Object} 不含方法的纯数据日志对象
     */
    toJSON() {
      return {
        logId: this.logId,
        runId: this.runId,
        actionId: this.actionId,
        kind: this.kind,
        pageKey: this.pageKey,
        targetKey: this.targetKey,
        status: this.status,
        message: this.message,
        startTime: this.startTime,
        duration: this.duration
      }
    }
  }
}
