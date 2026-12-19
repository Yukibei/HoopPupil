/**
 * 图片搜索页面上下文 (reid-image-search)
 *
 * 为 query.vue（图片检索页）提供 Agent 操作接口。
 * 支持: 元素定位、上传图片、触发搜索、读取结果摘要
 */

import { AGENT_ACTION_TYPES } from '../support/agentActionTypes.js'
import { findAgentElement } from '../support/agentDomUtils.js'
import { resolveActionLookupKey } from '../support/resolveActionTarget.js'
import { resolveScopedAgentElement } from './support/resolveScopedAgentElement.js'
import { waitForPageCondition } from './support/waitForPageCondition.js'

/**
 * 解析图搜页面内的 action 目标元素
 */
function resolveImageSearchActionElement(rootRef, action, role = 'default') {
  if (!action?.kind) {
    return null
  }

  // 上传类动作定位到上传区
  if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET ||
      action.kind === AGENT_ACTION_TYPES.UPLOAD_USER_ASSET) {
    return resolveScopedAgentElement(rootRef, {
      scopeKey: 'upload-dropzone',
      roleNames: ['upload-hit'],
      nestedSelectors: ['.el-upload-dragger', '.el-upload', '.upload-placeholder']
    })
  }

  const targetKey = resolveActionLookupKey(action)
  if (!targetKey) {
    return null
  }

  // 结果区光标定位
  if (targetKey === 'result-panel' && role === 'cursor') {
    return resolveScopedAgentElement(rootRef, {
      scopeKey: targetKey,
      roleNames: ['result-focus'],
      nestedSelectors: ['.result-card', '.results-grid']
    })
  }

  return findAgentElement(rootRef, targetKey)
}

/**
 * 计算预览图片的自适应高度（复用 query.vue 的逻辑）
 */
function computePreviewBoxHeight(file) {
  return new Promise((resolve) => {
    const CONTAINER_WIDTH = 348
    const MAX_HEIGHT = 380
    const MIN_HEIGHT = 160
    const DEFAULT_HEIGHT = 200
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const ratio = img.naturalHeight / img.naturalWidth
      let h = Math.round(CONTAINER_WIDTH * ratio)
      h = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, h))
      resolve(`${h}px`)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(`${DEFAULT_HEIGHT}px`)
    }
    img.src = url
  })
}

/**
 * 创建图片搜索页面上下文
 *
 * @param {Object} deps - 页面组件暴露的响应式引用
 * @param {import('vue').Ref} deps.rootRef - 页面根元素引用
 * @param {import('vue').Ref} deps.selectedFile - 当前选中的文件
 * @param {import('vue').Ref} deps.previewUrl - 图片预览 URL
 * @param {import('vue').Ref} deps.previewBoxStyle - 预览区样式 (高度)
 * @param {import('vue').Ref} deps.querying - 是否正在检索中
 * @param {import('vue').Ref} deps.currentTaskId - 当前任务 ID
 * @param {import('vue').Ref} deps.results - 检索结果数组
 * @param {import('vue').Ref} deps.loadingResults - 是否正在加载结果
 * @param {Object} deps.queryForm - 查询表单 (reactive)
 * @param {function} deps.handleQuery - 触发搜索
 * @param {function} deps.handleReset - 重置
 */
export function createReidImageSearchPageContext({
  rootRef,
  selectedFile,
  previewUrl,
  previewBoxStyle,
  querying,
  currentTaskId,
  results,
  loadingResults,
  queryForm,
  handleQuery,
  handleReset
}) {
  async function waitForSearchResult(signal) {
    await waitForPageCondition({
      isReady: () => !querying?.value && !loadingResults?.value && currentTaskId?.value,
      isFailed: () => {
        if (!querying?.value && !loadingResults?.value && !currentTaskId?.value) {
          return '检索任务未创建'
        }
        return ''
      },
      signal,
      abortedMessage: '已停止当前动作',
      timeoutMessage: '图片检索结果等待超时'
    })
  }

  return {
    /**
     * 根据 elementKey 获取 DOM 元素
     */
    getElement(elementKey) {
      return findAgentElement(rootRef, elementKey)
    },

    /**
     * 根据 action 和 role 解析目标元素
     */
    resolveActionElement(action, role = 'default') {
      return resolveImageSearchActionElement(rootRef, action, role)
    },

    /**
     * 返回当前检索结果摘要
     * 包含 playerId 用于跨页串联（链路 C）
     */
    getResultSummary() {
      const list = results?.value
      if (!Array.isArray(list) || list.length === 0) {
        return null
      }

      const top = list[0]
      const playerId = top.playerId ?? null
      // 优先用球员名称，其次用 "编号 XXX"，不再用 "未知球员"
      const playerName = top.playerName || (playerId != null ? `编号 ${playerId}` : '')
      return {
        matchCount: list.length,
        topPlayerId: playerId,
        topPlayerName: playerName,
        topScore: Math.round((top.score ?? 0) * 10000) / 100,
        topImgId: top.imgId ?? top.img_id ?? null
      }
    },

    /**
     * 返回完整结果证据（所有匹配项）
     */
    getResultEvidence() {
      const list = results?.value
      if (!Array.isArray(list) || list.length === 0) {
        return null
      }
      return {
        totalMatches: list.length,
        items: list.map((item, idx) => ({
          rank: idx + 1,
          playerId: item.playerId ?? null,
          playerName: item.playerName || (item.playerId != null ? `编号 ${item.playerId}` : ''),
          score: Math.round((item.score ?? 0) * 10000) / 100,
          imgId: item.imgId ?? item.img_id ?? null
        }))
      }
    },

    /**
     * 上传用户图片到检索页
     */
    async uploadUserAsset(file) {
      if (!file) {
        throw new Error('未提供图片文件')
      }
      selectedFile.value = file
      if (previewUrl.value) {
        URL.revokeObjectURL(previewUrl.value)
      }
      previewUrl.value = URL.createObjectURL(file)
      // 计算预览区高度，避免按钮遮挡图片
      if (previewBoxStyle) {
        previewBoxStyle.value = { height: '200px' }
        try {
          const height = await computePreviewBoxHeight(file)
          previewBoxStyle.value = { height }
        } catch {
          // 保持默认高度
        }
      }
    },

    /**
     * 加载内置演示素材
     */
    async loadBuiltinAsset(file) {
      selectedFile.value = file
      if (previewUrl.value) {
        URL.revokeObjectURL(previewUrl.value)
      }
      previewUrl.value = URL.createObjectURL(file)
      // 计算预览区高度，避免按钮遮挡图片
      if (previewBoxStyle) {
        previewBoxStyle.value = { height: '200px' }
        try {
          const height = await computePreviewBoxHeight(file)
          previewBoxStyle.value = { height }
        } catch {
          // 保持默认高度
        }
      }
    },

    /**
     * 设置表单字段
     */
    async setField(fieldKey, value) {
      if (fieldKey === 'topK' || fieldKey === 'top-k') {
        queryForm.topK = Number(value) || 10
      }
      if (fieldKey === 'matchId' || fieldKey === 'match-id') {
        queryForm.matchId = value || null
      }
    },

    /**
     * 触发按钮操作
     */
    async triggerButton(buttonKey, options = {}) {
      if (buttonKey === 'search-button') {
        if (!selectedFile.value) {
          throw new Error('请先上传球员图片')
        }
        await handleQuery?.()
        await waitForSearchResult(options.signal)
      }

      if (buttonKey === 'reset-button') {
        await handleReset?.()
      }
    },

    /**
     * 重置任务状态
     */
    async resetTask() {
      await handleReset?.()
    },

    async waitForResult(options = {}) {
      await waitForSearchResult(options.signal)
    }
  }
}
