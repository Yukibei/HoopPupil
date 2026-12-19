/**
 * 互动训练页面上下文 (pose-training)
 *
 * 为 ai-pose/training/index.vue 提供 Agent 操作接口。
 * 支持: 模式选择、开始/停止训练、读取训练结果
 */

import { findAgentElement } from '../support/agentDomUtils.js'
import { resolveActionLookupKey } from '../support/resolveActionTarget.js'

const VALID_MODES = ['dribble_touch', 'shooting_form', 'defense_slide', 'free_practice']

/**
 * 创建互动训练页面上下文
 *
 * @param {Object} deps - 页面暴露的响应式引用
 * @param {import('vue').Ref} deps.rootRef - 页面根元素引用
 * @param {import('vue').Ref<string>} deps.selectedMode - 当前选中的训练模式
 * @param {import('vue').Ref<boolean>} deps.isRunning - 是否正在训练
 * @param {import('vue').Ref<boolean>} deps.connecting - 是否正在连接
 * @param {import('vue').Ref<boolean>} deps.showSummary - 是否显示训练总结
 * @param {import('vue').Ref<Object|null>} deps.summary - 训练总结数据
 * @param {function} deps.startTraining - 开始训练
 * @param {function} deps.stopTraining - 停止训练
 */
export function createPoseTrainingPageContext({
  rootRef,
  selectedMode,
  isRunning,
  connecting,
  showSummary,
  summary,
  startTraining,
  stopTraining
}) {
  return {
    getElement(elementKey) {
      return findAgentElement(rootRef, elementKey)
    },

    resolveActionElement(action, role = 'default') {
      const targetKey = resolveActionLookupKey(action)
      if (!targetKey) return null
      return findAgentElement(rootRef, targetKey)
    },

    /**
     * 返回训练状态和结果摘要
     */
    getResultSummary() {
      // 有训练总结
      if (summary?.value) {
        return {
          status: 'completed',
          mode: selectedMode?.value || '',
          score: summary.value.score ?? 0,
          maxCombo: summary.value.max_combo ?? 0,
          targetsHit: summary.value.targets_hit ?? 0,
          accuracy: summary.value.accuracy ?? 0,
          durationSec: summary.value.duration_sec ?? 0
        }
      }

      // 正在训练
      if (isRunning?.value) {
        return {
          status: 'running',
          mode: selectedMode?.value || ''
        }
      }

      // 未开始
      return null
    },

    /**
     * 设置训练模式
     */
    async setField(fieldKey, value) {
      if (fieldKey === 'training-mode' || fieldKey === 'trainingMode' || fieldKey === 'mode') {
        if (VALID_MODES.includes(value)) {
          selectedMode.value = value
        }
      }
    },

    /**
     * 触发按钮操作
     */
    async triggerButton(buttonKey) {
      if (buttonKey === 'start-button' || buttonKey === 'start') {
        if (!isRunning?.value && !connecting?.value) {
          await startTraining?.()
        }
      }
      if (buttonKey === 'stop-button' || buttonKey === 'stop') {
        if (isRunning?.value) {
          await stopTraining?.()
        }
      }
    },

    /**
     * 重置任务状态
     */
    async resetTask() {
      if (isRunning?.value) {
        await stopTraining?.()
      }
    }
  }
}
