import test from 'node:test'
import assert from 'node:assert/strict'

import { createAiReportPageContext } from '../src/components/ai-agent/page-contexts/aiReportPageContext.js'
import { createPoseMatchPageContext } from '../src/components/ai-agent/page-contexts/poseMatchPageContext.js'
import { createReidVideoSearchPageContext } from '../src/components/ai-agent/page-contexts/reidVideoSearchPageContext.js'
import { AGENT_ACTION_TYPES } from '../src/components/ai-agent/support/agentActionTypes.js'

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

test('reid page context should resolve stable agent keys and update frame interval', async () => {
  const queries = []
  const frameInterval = { value: 30 }
  const pageContext = createReidVideoSearchPageContext({
    rootRef: {
      value: {
        querySelector(selector) {
          queries.push(selector)
          return { selector }
        }
      }
    },
    videoFile: { value: null },
    videoUrl: { value: '' },
    frameInterval,
    submitting: { value: false },
    taskId: { value: null },
    timelineLoaded: { value: false },
    loadError: { value: '' },
    resetState() {},
    async handleSubmit() {},
    async handleReset() {}
  })

  const element = pageContext.getElement('timeline-panel')
  await pageContext.setField('frame-interval-select', '15')

  assert.equal(element.selector, '[data-agent-key="timeline-panel"]')
  assert.deepEqual(queries, ['[data-agent-key="timeline-panel"]'])
  assert.equal(frameInterval.value, 15)
})

test('reid page context should wait until timeline result is ready after submit', async () => {
  const timelineLoaded = { value: false }
  const submitting = { value: false }
  const taskId = { value: null }
  const pageContext = createReidVideoSearchPageContext({
    rootRef: { value: { querySelector() { return null } } },
    videoFile: { value: new File(['video'], 'demo.mp4', { type: 'video/mp4' }) },
    videoUrl: { value: 'blob:demo' },
    frameInterval: { value: 30 },
    submitting,
    taskId,
    timelineLoaded,
    loadError: { value: '' },
    resetState() {},
    async handleSubmit() {
      submitting.value = true
      await wait(5)
      submitting.value = false
      taskId.value = 'task-1'
      setTimeout(() => {
        timelineLoaded.value = true
      }, 15)
    },
    async handleReset() {}
  })

  await pageContext.triggerButton('submit-button')

  assert.equal(timelineLoaded.value, true)
  assert.equal(taskId.value, 'task-1')
})

test('reid page context should stop waiting when signal is aborted', async () => {
  const controller = new AbortController()
  const pageContext = createReidVideoSearchPageContext({
    rootRef: { value: { querySelector() { return null } } },
    videoFile: { value: new File(['video'], 'demo.mp4', { type: 'video/mp4' }) },
    videoUrl: { value: 'blob:demo' },
    frameInterval: { value: 30 },
    submitting: { value: false },
    taskId: { value: 'task-2' },
    timelineLoaded: { value: false },
    loadError: { value: '' },
    resetState() {},
    async handleSubmit() {},
    async handleReset() {}
  })

  const pending = pageContext.triggerButton('submit-button', { signal: controller.signal })
  setTimeout(() => {
    controller.abort()
  }, 15)

  await assert.rejects(pending)
})

test('reid page context should resolve refined cursor and spotlight elements for guided actions', () => {
  const uploadHotspot = { id: 'upload-hotspot' }
  const selectHotspot = { id: 'select-hotspot' }
  const timelineList = { id: 'timeline-list' }
  const uploadDropzone = {
    id: 'upload-dropzone',
    querySelector(selector) {
      return selector === '.el-upload-dragger' ? uploadHotspot : null
    }
  }
  const frameSelect = {
    id: 'frame-interval-select',
    querySelector(selector) {
      return selector === '.el-select' ? selectHotspot : null
    }
  }
  const timelinePanel = {
    id: 'timeline-panel',
    querySelector(selector) {
      return selector === '.timeline-list' ? timelineList : null
    }
  }
  const pageContext = createReidVideoSearchPageContext({
    rootRef: {
      value: {
        querySelector(selector) {
          if (selector === '[data-agent-key="upload-dropzone"]') {
            return uploadDropzone
          }
          if (selector === '[data-agent-key="frame-interval-select"]') {
            return frameSelect
          }
          if (selector === '[data-agent-key="timeline-panel"]') {
            return timelinePanel
          }
          return null
        }
      }
    },
    videoFile: { value: null },
    videoUrl: { value: '' },
    frameInterval: { value: 30 },
    submitting: { value: false },
    taskId: { value: null },
    timelineLoaded: { value: false },
    loadError: { value: '' },
    resetState() {},
    async handleSubmit() {},
    async handleReset() {}
  })

  const uploadElement = pageContext.resolveActionElement({
    kind: AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET,
    payload: {}
  }, 'cursor')
  const fieldElement = pageContext.resolveActionElement({
    kind: AGENT_ACTION_TYPES.SET_FORM_VALUE,
    payload: { fieldKey: 'frame-interval-select' }
  }, 'cursor')
  const timelineElement = pageContext.resolveActionElement({
    kind: AGENT_ACTION_TYPES.HIGHLIGHT,
    payload: { targetKey: 'timeline-panel' }
  }, 'spotlight')

  assert.equal(uploadElement, uploadHotspot)
  assert.equal(fieldElement, selectHotspot)
  assert.equal(timelineElement, timelinePanel)
})

test('reid page context should prefer explicit agent role anchors over structural fallback', () => {
  const roleUploadHotspot = { id: 'role-upload-hotspot' }
  const fallbackUploadHotspot = { id: 'fallback-upload-hotspot' }
  const pageContext = createReidVideoSearchPageContext({
    rootRef: {
      value: {
        querySelector(selector) {
          if (selector === '[data-agent-key="upload-dropzone"]') {
            return {
              querySelector(innerSelector) {
                if (innerSelector === '[data-agent-role="upload-hit"]') {
                  return roleUploadHotspot
                }
                if (innerSelector === '.el-upload-dragger') {
                  return fallbackUploadHotspot
                }
                return null
              }
            }
          }
          return null
        }
      }
    },
    videoFile: { value: null },
    videoUrl: { value: '' },
    frameInterval: { value: 30 },
    submitting: { value: false },
    taskId: { value: null },
    timelineLoaded: { value: false },
    loadError: { value: '' },
    resetState() {},
    async handleSubmit() {},
    async handleReset() {}
  })

  const uploadElement = pageContext.resolveActionElement({
    kind: AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET,
    payload: {}
  }, 'cursor')

  assert.equal(uploadElement, roleUploadHotspot)
})

test('pose page context should load builtin image asset and switch mode', async () => {
  const originalCreateObjectURL = URL.createObjectURL
  const originalRevokeObjectURL = URL.revokeObjectURL
  URL.createObjectURL = () => 'blob:pose-demo'
  URL.revokeObjectURL = () => {}

  const inputMode = { value: 'video' }
  const selectedFile = { value: null }
  const selectedVideo = { value: new File(['v'], 'old.mp4', { type: 'video/mp4' }) }
  const previewUrl = { value: '' }
  const videoPreviewUrl = { value: 'blob:old-video' }
  const result = { value: { id: 1 } }
  const fileList = { value: [] }
  const videoFileList = { value: [{ name: 'old.mp4' }] }

  try {
    const pageContext = createPoseMatchPageContext({
      rootRef: { value: { querySelector() { return null } } },
      inputMode,
      selectedFile,
      selectedVideo,
      previewUrl,
      videoPreviewUrl,
      matching: { value: false },
      result,
      fileList,
      videoFileList,
      async handleMatchSubmitV2() {},
      async handleClear() {}
    })

    const file = new File(['image'], 'pose.jpg', { type: 'image/jpeg' })
    await pageContext.loadBuiltinAsset(file, 'pose-match-image')

    assert.equal(inputMode.value, 'image')
    assert.equal(selectedFile.value, file)
    assert.equal(fileList.value[0].name, 'pose.jpg')
    assert.equal(previewUrl.value, 'blob:pose-demo')
    assert.equal(result.value, null)
  } finally {
    URL.createObjectURL = originalCreateObjectURL
    URL.revokeObjectURL = originalRevokeObjectURL
  }
})

test('pose page context should wait until match result is ready after submit', async () => {
  const matching = { value: false }
  const result = { value: null }
  const pageContext = createPoseMatchPageContext({
    rootRef: { value: { querySelector() { return null } } },
    inputMode: { value: 'image' },
    selectedFile: { value: new File(['image'], 'pose.jpg', { type: 'image/jpeg' }) },
    selectedVideo: { value: null },
    previewUrl: { value: 'blob:pose-image' },
    videoPreviewUrl: { value: '' },
    matching,
    result,
    fileList: { value: [] },
    videoFileList: { value: [] },
    async handleMatchSubmitV2() {
      matching.value = true
      setTimeout(() => {
        result.value = { taskId: 101, status: '1' }
        matching.value = false
      }, 15)
    },
    async handleClear() {}
  })

  await pageContext.triggerButton('submit-button')

  assert.deepEqual(result.value, { taskId: 101, status: '1' })
  assert.equal(matching.value, false)
})

test('pose page context should resolve refined result spotlight element', () => {
  const heroCard = { id: 'hero-card' }
  const resultPanel = {
    id: 'result-panel',
    querySelector(selector) {
      return selector === '.hero-card' ? heroCard : null
    }
  }
  const pageContext = createPoseMatchPageContext({
    rootRef: {
      value: {
        querySelector(selector) {
          if (selector === '[data-agent-key="result-panel"]') {
            return resultPanel
          }
          return null
        }
      }
    },
    inputMode: { value: 'image' },
    selectedFile: { value: null },
    selectedVideo: { value: null },
    previewUrl: { value: '' },
    videoPreviewUrl: { value: '' },
    matching: { value: false },
    result: { value: { topMatches: [{ rank: 1 }] } },
    fileList: { value: [] },
    videoFileList: { value: [] },
    async handleMatchSubmitV2() {},
    async handleClear() {}
  })

  const spotlightElement = pageContext.resolveActionElement({
    kind: AGENT_ACTION_TYPES.HIGHLIGHT,
    payload: { targetKey: 'result-panel' }
  }, 'spotlight')

  assert.equal(spotlightElement, heroCard)
})

test('pose page context should prefer explicit result focus anchor over hero card fallback', () => {
  const focusAnchor = { id: 'pose-focus-anchor' }
  const fallbackHeroCard = { id: 'pose-hero-card' }
  const pageContext = createPoseMatchPageContext({
    rootRef: {
      value: {
        querySelector(selector) {
          if (selector === '[data-agent-key="result-panel"]') {
            return {
              querySelector(innerSelector) {
                if (innerSelector === '[data-agent-role="result-focus"]') {
                  return focusAnchor
                }
                return null
              }
            }
          }
          if (selector === '[data-agent-key="result-panel"] .hero-card') {
            return fallbackHeroCard
          }
          return null
        }
      }
    },
    inputMode: { value: 'image' },
    selectedFile: { value: null },
    selectedVideo: { value: null },
    previewUrl: { value: '' },
    videoPreviewUrl: { value: '' },
    matching: { value: false },
    result: { value: { topMatches: [{ rank: 1 }] } },
    fileList: { value: [] },
    videoFileList: { value: [] },
    async handleMatchSubmitV2() {},
    async handleClear() {}
  })

  const spotlightElement = pageContext.resolveActionElement({
    kind: AGENT_ACTION_TYPES.HIGHLIGHT,
    payload: { targetKey: 'result-panel' }
  }, 'spotlight')

  assert.equal(spotlightElement, focusAnchor)
})

test('ai report page context should apply preset and add missing demo player option', async () => {
  const form = { value: { playerId: undefined, season: '', reportType: '0' } }
  const playerOptions = { value: [] }

  const pageContext = createAiReportPageContext({
    rootRef: { value: { querySelector() { return null } } },
    form,
    playerOptions,
    generating: { value: false },
    loadingReport: { value: false },
    reportData: { value: null },
    async loadPlayerOptions() {},
    async handleGenerate() {}
  })

  await pageContext.applyPreset({
    playerId: 7,
    playerName: 'Demo Player',
    season: '2025-2026',
    reportType: '2'
  })

  assert.equal(form.value.playerId, 7)
  assert.equal(form.value.season, '2025-2026')
  assert.equal(form.value.reportType, '2')
  assert.equal(playerOptions.value[0].playerName, 'Demo Player')
})

test('ai report page context should wait until report result is ready after generate', async () => {
  const generating = { value: false }
  const loadingReport = { value: false }
  const reportData = { value: null }
  const pageContext = createAiReportPageContext({
    rootRef: { value: { querySelector() { return null } } },
    form: { value: { playerId: 7, season: '2025-2026', reportType: '1' } },
    playerOptions: { value: [{ playerId: 7, playerName: 'Demo Player' }] },
    generating,
    loadingReport,
    reportData,
    async loadPlayerOptions() {},
    async handleGenerate() {
      generating.value = true
      loadingReport.value = true
      setTimeout(() => {
        generating.value = false
        loadingReport.value = false
        reportData.value = { reportId: 88, status: '1', overallRating: 92 }
      }, 15)
    }
  })

  await pageContext.triggerButton('generate-button')

  assert.equal(reportData.value.reportId, 88)
  assert.equal(reportData.value.status, '1')
})

test('ai report page context should resolve refined radio and detail spotlight elements', () => {
  const defenseRadio = { id: 'defense-radio' }
  const detailBody = { id: 'detail-body' }
  const radioGroup = {
    id: 'report-type-radio',
    querySelector(selector) {
      return selector === '[value="2"]' ? defenseRadio : null
    }
  }
  const detailCard = {
    id: 'report-detail-card',
    querySelector(selector) {
      return selector === '.detail-body' ? detailBody : null
    }
  }
  const pageContext = createAiReportPageContext({
    rootRef: {
      value: {
        querySelector(selector) {
          if (selector === '[data-agent-key="report-type-radio"]') {
            return radioGroup
          }
          if (selector === '[data-agent-key="report-detail-card"]') {
            return detailCard
          }
          return null
        }
      }
    },
    form: { value: { playerId: 7, season: '2025-2026', reportType: '2' } },
    playerOptions: { value: [{ playerId: 7, playerName: 'Demo Player' }] },
    generating: { value: false },
    loadingReport: { value: false },
    reportData: { value: { status: '1', overallRating: 92 } },
    async loadPlayerOptions() {},
    async handleGenerate() {}
  })

  const radioElement = pageContext.resolveActionElement({
    kind: AGENT_ACTION_TYPES.SET_FORM_VALUE,
    payload: { fieldKey: 'report-type-radio', value: '2' }
  }, 'cursor')
  const spotlightElement = pageContext.resolveActionElement({
    kind: AGENT_ACTION_TYPES.HIGHLIGHT,
    payload: { targetKey: 'report-detail-card' }
  }, 'spotlight')

  assert.equal(radioElement, defenseRadio)
  assert.equal(spotlightElement, detailBody)
})

test('ai report page context should prefer explicit role anchors for radio option and detail focus', () => {
  const radioRoleAnchor = { id: 'report-type-role-anchor' }
  const detailRoleAnchor = { id: 'report-detail-role-anchor' }
  const fallbackRadio = { id: 'fallback-radio' }
  const fallbackDetail = { id: 'fallback-detail' }
  const pageContext = createAiReportPageContext({
    rootRef: {
      value: {
        querySelector(selector) {
          if (selector === '[data-agent-key="report-type-radio"]') {
            return {
              querySelector(innerSelector) {
                if (innerSelector === '[data-agent-role="report-type-2"]') {
                  return radioRoleAnchor
                }
                if (innerSelector === '[value="2"]') {
                  return fallbackRadio
                }
                return null
              }
            }
          }
          if (selector === '[data-agent-key="report-detail-card"]') {
            return {
              querySelector(innerSelector) {
                if (innerSelector === '[data-agent-role="result-focus"]') {
                  return detailRoleAnchor
                }
                return null
              }
            }
          }
          if (selector === '[data-agent-key="report-detail-card"] .detail-body') {
            return fallbackDetail
          }
          return null
        }
      }
    },
    form: { value: { playerId: 7, season: '2025-2026', reportType: '2' } },
    playerOptions: { value: [{ playerId: 7, playerName: 'Demo Player' }] },
    generating: { value: false },
    loadingReport: { value: false },
    reportData: { value: { status: '1', overallRating: 92 } },
    async loadPlayerOptions() {},
    async handleGenerate() {}
  })

  const radioElement = pageContext.resolveActionElement({
    kind: AGENT_ACTION_TYPES.SET_FORM_VALUE,
    payload: { fieldKey: 'report-type-radio', value: '2' }
  }, 'cursor')
  const detailElement = pageContext.resolveActionElement({
    kind: AGENT_ACTION_TYPES.HIGHLIGHT,
    payload: { targetKey: 'report-detail-card' }
  }, 'spotlight')

  assert.equal(radioElement, radioRoleAnchor)
  assert.equal(detailElement, detailRoleAnchor)
})
