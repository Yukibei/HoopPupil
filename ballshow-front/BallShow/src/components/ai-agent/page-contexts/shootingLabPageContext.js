/**
 * ST-GCN 动作识别页面上下文 (shooting-lab)
 *
 * 为 stgcn/index.vue（ST-GCN 动作识别实验室）提供 Agent 操作接口。
 * 支持: 元素定位、加载内置素材、触发分析、读取识别结果摘要
 */

import { AGENT_ACTION_TYPES } from '../support/agentActionTypes.js'
import { findAgentElement } from '../support/agentDomUtils.js'
import { resolveActionLookupKey } from '../support/resolveActionTarget.js'
import { resolveScopedAgentElement } from './support/resolveScopedAgentElement.js'
import { waitForPageCondition } from './support/waitForPageCondition.js'

/**
 * 替换 ObjectURL 引用，释放旧的 blob URL 避免内存泄漏
 */
function replaceObjectUrl(targetRef, file) {
  if (typeof targetRef.value === 'string' && targetRef.value.startsWith('blob:')) {
    URL.revokeObjectURL(targetRef.value)
  }
  targetRef.value = URL.createObjectURL(file)
}

/**
 * 解析 ST-GCN 页面内的 action 目标元素
 */
function resolveShootingLabActionElement(rootRef, action, role = 'default') {
  if (!action?.kind) {
    return null
  }

  // 加载内置素材时，定位到上传区的 el-upload 触发域
  if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
    return resolveScopedAgentElement(rootRef, {
      scopeKey: 'upload-panel',
      roleNames: ['upload-hit'],
      nestedSelectors: ['.el-upload-dragger', '.upload-stack']
    })
  }

  const targetKey = resolveActionLookupKey(action)
  if (!targetKey) {
    return null
  }

  // 结果面板定位到内容区
  if (targetKey === 'result-panel' && role !== 'default') {
    return resolveScopedAgentElement(rootRef, {
      scopeKey: targetKey,
      roleNames: ['result-focus'],
      nestedSelectors: ['.result-hero', '.result-body']
    })
  }

  return findAgentElement(rootRef, targetKey)
}

/**
 * 创建 ST-GCN 动作识别页面上下文
 *
 * @param {Object} deps - 页面 composable 暴露的响应式引用
 * @param {import('vue').Ref} deps.rootRef - 页面根元素引用
 * @param {import('vue').Ref<string>} deps.uploadMode - 上传模式 ('image' | 'video')
 * @param {import('vue').Ref} deps.selectedFile - 当前选中的文件
 * @param {import('vue').Ref<Array>} deps.fileList - el-upload 文件列表
 * @param {import('vue').Ref<string>} deps.previewUrl - 预览 blob URL
 * @param {import('vue').Ref<Object|null>} deps.result - 识别结果
 * @param {import('vue').Ref<boolean>} deps.analyzing - 是否正在分析
 * @param {import('vue').ComputedRef<string>} deps.actionLabel - 动作标签
 * @param {import('vue').ComputedRef<string>} deps.actionType - 动作类型
 * @param {import('vue').ComputedRef<string>} deps.primaryConfidenceText - 主置信度文本
 * @param {import('vue').ComputedRef<Array>} deps.topPredictions - Top-N 预测列表
 * @param {function} deps.handleAnalyze - 触发分析
 * @param {function} deps.handleClear - 清除操作
 */
export function createShootingLabPageContext({
  rootRef,
  uploadMode,
  selectedFile,
  fileList,
  previewUrl,
  result,
  analyzing,
  actionLabel,
  actionType,
  primaryConfidenceText,
  topPredictions,
  handleAnalyze,
  handleClear
}) {
  return {
    getElement(elementKey) {
      return findAgentElement(rootRef, elementKey)
    },

    resolveActionElement(action, role = 'default') {
      return resolveShootingLabActionElement(rootRef, action, role)
    },

    /**
     * 返回 ST-GCN 识别结果摘要
     */
    getResultSummary() {
      if (!result?.value) {
        return null
      }

      return {
        actionLabel: actionLabel?.value || '',
        actionType: actionType?.value || '',
        confidence: primaryConfidenceText?.value || '0%',
        topPredictions: (topPredictions?.value || []).map((item) => ({
          rank: item.rank,
          label: item.label,
          confidenceText: item.confidenceText
        }))
      }
    },

    /**
     * 加载内置演示素材到页面
     * 根据素材类型自动切换图片/视频模式
     */
    async loadBuiltinAsset(file, assetKey = '') {
      result.value = null

      if (String(assetKey).includes('video') || file.type.startsWith('video/')) {
        uploadMode.value = 'video'
      } else {
        uploadMode.value = 'image'
      }

      selectedFile.value = file
      fileList.value = [{ name: file.name, raw: file }]
      replaceObjectUrl(previewUrl, file)
    },

    /**
     * 设置页面字段值
     */
    async setField(fieldKey, value) {
      if (fieldKey === 'upload-mode' || fieldKey === 'uploadMode') {
        uploadMode.value = value === 'video' ? 'video' : 'image'
      }
    },

    /**
     * 触发按钮操作
     */
    async triggerButton(buttonKey, options = {}) {
      if (buttonKey === 'analyze-button' || buttonKey === 'analyze') {
        await handleAnalyze?.()
        // 等待分析结果生成
        await waitForPageCondition({
          isReady: () => Boolean(result?.value),
          isFailed: () => {
            if (analyzing?.value === false && !result?.value) {
              return 'ST-GCN 识别结果未生成'
            }
            return ''
          },
          signal: options.signal,
          abortedMessage: '已停止当前动作',
          timeoutMessage: 'ST-GCN 识别结果等待超时'
        })
      }

      if (buttonKey === 'clear-button' || buttonKey === 'clear') {
        await handleClear?.()
      }
    },

    /**
     * 重置任务状态
     */
    async resetTask() {
      await handleClear?.()
    }
  }
}
