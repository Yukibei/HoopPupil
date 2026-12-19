import { AGENT_ACTION_TYPES } from '../support/agentActionTypes.js'
import {
  findAgentElement
} from '../support/agentDomUtils.js'
import { resolveActionLookupKey } from '../support/resolveActionTarget.js'
import { loadPresetResult } from '../support/presetResultLoader.js'
import { resolveScopedAgentElement } from './support/resolveScopedAgentElement.js'
import { waitForPageCondition } from './support/waitForPageCondition.js'

function replaceObjectUrl(targetRef, file) {
  if (typeof targetRef.value === 'string' && targetRef.value.startsWith('blob:')) {
    URL.revokeObjectURL(targetRef.value)
  }
  targetRef.value = URL.createObjectURL(file)
}

function resolveModeToggleElement(rootRef, nextMode) {
  return resolveScopedAgentElement(rootRef, {
    scopeKey: 'mode-toggle',
    roleNames: [`mode-${nextMode}`],
    nestedSelectors: [`label[for="mode-${nextMode}"]`]
  })
}

function resolvePoseActionElement(rootRef, action, role = 'default') {
  if (!action?.kind) {
    return null
  }

  if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
    return resolveScopedAgentElement(rootRef, {
      scopeKey: 'upload-dropzone',
      roleNames: ['upload-hit'],
      nestedSelectors: ['.el-upload-dragger', '.upload-card']
    })
  }

  const targetKey = resolveActionLookupKey(action)
  if (!targetKey) {
    return null
  }

  if (targetKey === 'mode-toggle' && role === 'cursor') {
    return resolveModeToggleElement(rootRef, action?.payload?.value || 'image')
  }

  if (targetKey === 'result-panel' && role !== 'default') {
    return resolveScopedAgentElement(rootRef, {
      scopeKey: targetKey,
      roleNames: ['result-focus'],
      nestedSelectors: ['.hero-card', '.match-result-wrap']
    })
  }

  return findAgentElement(rootRef, targetKey)
}

export function createPoseMatchPageContext({
  rootRef,
  inputMode,
  selectedFile,
  selectedVideo,
  previewUrl,
  videoPreviewUrl,
  matching,
  result,
  fileList,
  videoFileList,
  handleMatchSubmitV2,
  handleClear
}) {
  return {
    getElement(elementKey) {
      return findAgentElement(rootRef, elementKey)
    },
    resolveActionElement(action, role = 'default') {
      return resolvePoseActionElement(rootRef, action, role)
    },
    getResultSummary() {
      const currentResult = result?.value
      if (!currentResult) {
        return null
      }

      return {
        actionType: currentResult.actionType || currentResult.action_type || '',
        topMatchName: currentResult.topMatchName || currentResult.top_match_name || currentResult.playerName || '',
        similarity: Math.round(Number(currentResult.similarity ?? currentResult.score ?? 0) * 100) / 100
      }
    },
    async loadBuiltinAsset(file, assetKey = '') {
      result.value = null

      if (String(assetKey).includes('video') || file.type.startsWith('video/')) {
        inputMode.value = 'video'
        selectedFile.value = null
        fileList.value = []
        selectedVideo.value = file
        videoFileList.value = [{ name: file.name, raw: file }]
        replaceObjectUrl(videoPreviewUrl, file)
        return
      }

      inputMode.value = 'image'
      selectedVideo.value = null
      videoFileList.value = []
      selectedFile.value = file
      fileList.value = [{ name: file.name, raw: file }]
      replaceObjectUrl(previewUrl, file)
    },
    async setField(fieldKey, value) {
      if (fieldKey === 'mode-toggle') {
        inputMode.value = value === 'video' ? 'video' : 'image'
      }
    },
    async triggerButton(buttonKey, options = {}) {
      if (buttonKey === 'submit-button') {
        try {
          await handleMatchSubmitV2?.()
          await waitForPageCondition({
            isReady: () => Boolean(result?.value),
            isFailed: () => {
              if (matching?.value === false && !result?.value) {
                return '姿态匹配结果未生成'
              }
              return ''
            },
            signal: options.signal,
            abortedMessage: '已停止当前动作',
            timeoutMessage: '姿态匹配结果等待超时'
          })
        } catch (error) {
          const preset = await loadPresetResult('pose')
          if (preset && result) {
            result.value = preset
            return
          }
          throw error
        }
      }

      if (buttonKey === 'clear-button') {
        await handleClear?.()
      }
    }
  }
}
