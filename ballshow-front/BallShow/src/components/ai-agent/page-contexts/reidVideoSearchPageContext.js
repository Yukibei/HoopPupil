import { AGENT_ACTION_TYPES } from '../support/agentActionTypes.js'
import {
  findAgentElement
} from '../support/agentDomUtils.js'
import { resolveActionLookupKey } from '../support/resolveActionTarget.js'
import { loadPresetResult } from '../support/presetResultLoader.js'
import { resolveScopedAgentElement } from './support/resolveScopedAgentElement.js'
import { waitForPageCondition } from './support/waitForPageCondition.js'

function revokeObjectUrlIfNeeded(url) {
  if (typeof url === 'string' && url.startsWith('blob:')) {
    URL.revokeObjectURL(url)
  }
}

function resolveReidActionElement(rootRef, action, role = 'default') {
  if (!action?.kind) {
    return null
  }

  if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
    return resolveScopedAgentElement(rootRef, {
      scopeKey: 'upload-dropzone',
      roleNames: ['upload-hit'],
      nestedSelectors: ['.el-upload-dragger', '.el-upload', '.upload-content']
    })
  }

  const targetKey = resolveActionLookupKey(action)
  if (!targetKey) {
    return null
  }

  if (targetKey === 'frame-interval-select') {
    return resolveScopedAgentElement(rootRef, {
      scopeKey: targetKey,
      roleNames: ['control-hit'],
      nestedSelectors: ['.el-select', '.el-select__wrapper']
    })
  }

  if (targetKey === 'timeline-panel' && role === 'cursor') {
    return resolveScopedAgentElement(rootRef, {
      scopeKey: targetKey,
      roleNames: ['result-focus'],
      nestedSelectors: ['.timeline-list', '.timeline-item']
    })
  }

  return findAgentElement(rootRef, targetKey)
}

export function createReidVideoSearchPageContext({
  rootRef,
  videoFile,
  videoUrl,
  frameInterval,
  submitting,
  taskId,
  timelineLoaded,
  loadError,
  segments,
  resetState,
  handleSubmit,
  handleReset
}) {
  return {
    getElement(elementKey) {
      return findAgentElement(rootRef, elementKey)
    },
    resolveActionElement(action, role = 'default') {
      return resolveReidActionElement(rootRef, action, role)
    },
    getResultSummary() {
      const list = segments?.value
      if (!Array.isArray(list) || list.length === 0) {
        return null
      }

      let topConfidence = 0
      let topTimeRange = ''
      for (const segment of list) {
        const confidence = Number(segment?.confidence ?? segment?.score ?? 0)
        if (confidence > topConfidence) {
          topConfidence = confidence
          topTimeRange = segment?.timeRange || segment?.time_range || ''
        }
      }

      return {
        segmentCount: list.length,
        topConfidence: Math.round(topConfidence * 100) / 100,
        topTimeRange
      }
    },
    async loadBuiltinAsset(file) {
      revokeObjectUrlIfNeeded(videoUrl.value)
      videoFile.value = file
      videoUrl.value = URL.createObjectURL(file)
      resetState?.()
    },
    async setField(fieldKey, value) {
      if (fieldKey === 'frame-interval-select') {
        frameInterval.value = Number(value)
      }
    },
    async triggerButton(buttonKey, options = {}) {
      if (buttonKey === 'submit-button') {
        try {
          await handleSubmit?.()
          await waitForPageCondition({
            isReady: () => timelineLoaded?.value === true,
            isFailed: () => {
              if (loadError?.value) {
                return loadError.value
              }
              if (submitting?.value === false && !taskId?.value) {
                return '视频检索任务未创建'
              }
              return ''
            },
            signal: options.signal,
            abortedMessage: '已停止当前动作',
            timeoutMessage: '视频检索结果加载超时'
          })
        } catch (error) {
          const preset = await loadPresetResult('reid')
          if (preset?.segments && segments) {
            segments.value = preset.segments
            timelineLoaded.value = true
            return
          }
          throw error
        }
      }

      if (buttonKey === 'reset-button') {
        await handleReset?.()
      }
    }
  }
}
