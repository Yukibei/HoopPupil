/**
 * 动作分析页面上下文 (pose-analyze)
 *
 * 为 ai-pose/pages/analyze/index.vue 提供 Agent 操作接口。
 * 支持: 模式切换、素材上传、触发分析、读取分析结果
 */

import { findAgentElement } from '../support/agentDomUtils.js'
import { resolveActionLookupKey } from '../support/resolveActionTarget.js'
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

const VALID_MODES = ['basic', 'enhanced', 'video']

/**
 * 创建动作分析页面上下文
 *
 * @param {Object} deps - 页面暴露的响应式引用
 * @param {import('vue').Ref} deps.rootRef - 页面根元素引用
 * @param {import('vue').Ref<string>} deps.analyzeMode - 分析模式
 * @param {import('vue').Ref<boolean>} deps.analyzing - 是否正在分析
 * @param {import('vue').Ref} deps.selectedFile - 选中的图片文件
 * @param {import('vue').Ref} deps.selectedVideo - 选中的视频文件
 * @param {import('vue').Ref<Array>} deps.fileList - 图片文件列表
 * @param {import('vue').Ref<Array>} deps.videoFileList - 视频文件列表
 * @param {import('vue').Ref<string>} deps.previewUrl - 图片预览 URL
 * @param {import('vue').Ref<string>} deps.videoPreviewUrl - 视频预览 URL
 * @param {import('vue').Ref<Object|null>} deps.result - 分析结果
 * @param {import('vue').Ref<Object|null>} deps.enhancedResult - 增强分析结果
 * @param {import('vue').Ref<Array>} deps.videoFrames - 视频关键帧
 * @param {import('vue').Ref<number>} deps.selectedFrameIdx - 选中帧索引
 * @param {function} deps.handleAnalyze - 触发分析
 * @param {function} deps.handleClear - 清除操作
 */
export function createPoseAnalyzePageContext({
  rootRef,
  analyzeMode,
  analyzing,
  selectedFile,
  selectedVideo,
  fileList,
  videoFileList,
  previewUrl,
  videoPreviewUrl,
  result,
  enhancedResult,
  videoFrames,
  selectedFrameIdx,
  handleAnalyze,
  handleClear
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
     * 返回分析结果摘要
     */
    getResultSummary() {
      if (!result?.value) return null

      const r = result.value
      return {
        actionType: r.actionType || r.action_type || '',
        actionLabel: r.actionLabel || r.action_label || r.actionType || r.action_type || '',
        score: Number(r.actionScore ?? r.action_score ?? r.finalScore ?? r.final_score ?? 0),
        analyzeMode: analyzeMode?.value || 'basic',
        hasResult: true
      }
    },

    /**
     * 加载内置演示素材
     */
    async loadBuiltinAsset(file, assetKey = '') {
      result.value = null

      // 根据素材类型自动切换模式
      if (String(assetKey).includes('video') || file.type?.startsWith('video/')) {
        analyzeMode.value = 'video'
        selectedVideo.value = file
        videoFileList.value = [{ name: file.name, raw: file }]
        replaceObjectUrl(videoPreviewUrl, file)
      } else {
        if (analyzeMode.value === 'video') {
          analyzeMode.value = 'basic'
        }
        selectedFile.value = file
        fileList.value = [{ name: file.name, raw: file }]
        replaceObjectUrl(previewUrl, file)
      }
    },

    /**
     * 设置页面字段值
     */
    async setField(fieldKey, value) {
      if (fieldKey === 'analyze-mode' || fieldKey === 'analyzeMode') {
        if (VALID_MODES.includes(value)) {
          analyzeMode.value = value
        }
      }
    },

    /**
     * 触发按钮操作
     */
    async triggerButton(buttonKey, options = {}) {
      if (buttonKey === 'analyze-button' || buttonKey === 'analyze') {
        await handleAnalyze?.()
        await waitForPageCondition({
          isReady: () => Boolean(result?.value),
          isFailed: () => {
            if (analyzing?.value === false && !result?.value) {
              return '动作分析结果未生成'
            }
            return ''
          },
          signal: options.signal,
          abortedMessage: '已停止当前动作',
          timeoutMessage: '动作分析结果等待超时'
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
