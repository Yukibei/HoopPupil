import { computed, reactive, ref } from 'vue'
import {
  analyzeClipTask,
  composeClipTask,
  reuseClipTask,
  type ClipComposeConfig
} from '../../../../api/ai/clip.js'
import { usePagePollingController } from '../../../shared/usePagePollingController.js'
import { useAuthStore } from '../../../../store/auth.js'
import { resolveErrorMessage } from '../../../../utils/format.js'
import type { NormalizedClipEvent, NormalizedClipTask } from '../../../../utils/ai/clip.js'
import { createPendingClipTask, resolveClipTaskId } from './clipTaskSupport.js'
import { useClipTaskRunner } from './clipTaskRunner.js'

/** 工作室全局配置(对应 ClipComposeConfig 的非 events 部分) */
export interface ClipStudioGlobalConfig {
  ratio: '16:9' | '9:16' | '1:1'
  ratioStrategy: 'pose-follow' | 'center-crop' | 'pad-blur'
  bgm: string
  bgmVolume: number
  watermark: boolean
  personFilter: number[]
  template: string
}

const defaultGlobalConfig = (): ClipStudioGlobalConfig => ({
  ratio: '16:9',
  ratioStrategy: 'pose-follow',
  bgm: 'none',
  bgmVolume: 0.7,
  watermark: true,
  personFilter: [],
  template: ''
})

export const useClipStudioPage = () => {
  const authStore = useAuthStore()
  const { beginPolling, isPollingActive } = usePagePollingController()

  const selectedVideoPath = ref('')
  const submittingAnalyze = ref(false)
  const submittingCompose = ref(false)
  const errorMessage = ref('')
  const currentTask = ref<NormalizedClipTask | null>(null)
  // 编辑中的事件副本(与 currentTask.events 解耦,允许用户改动后再提交)
  const editingEvents = ref<NormalizedClipEvent[]>([])
  const globalConfig = reactive<ClipStudioGlobalConfig>(defaultGlobalConfig())

  const phase = computed(() => currentTask.value?.phase || 'idle')
  const isEditing = computed(() => phase.value === 'editing')
  const isComposing = computed(() => phase.value === 'composing')
  const isDone = computed(() => phase.value === 'done')
  const isAnalyzing = computed(
    () => phase.value === 'queued' || phase.value === 'uploading' || phase.value === 'detecting'
  )

  const selectedEvents = computed(() => editingEvents.value.filter((e) => e.selected))
  const selectedCount = computed(() => selectedEvents.value.length)

  const { pollTask } = useClipTaskRunner({
    beginPolling,
    isPollingActive,
    latestTask: currentTask,
    setErrorMessage: (msg) => {
      errorMessage.value = msg
    },
    loadHistory: async () => {
      // 工作室模式不需要历史,返回 noop
    }
  })

  const chooseVideo = () => {
    uni.chooseVideo({
      sourceType: ['album', 'camera'],
      compressed: true,
      maxDuration: 180,
      success: (result) => {
        selectedVideoPath.value = result.tempFilePath || ''
      }
    })
  }

  /** 阶段 1: 上传并触发识别 */
  const submitAnalyze = async () => {
    if (!selectedVideoPath.value) {
      uni.showToast({ title: '请先选择视频素材', icon: 'none' })
      return
    }

    submittingAnalyze.value = true
    errorMessage.value = ''
    try {
      const response = await analyzeClipTask(selectedVideoPath.value)
      const taskId = resolveClipTaskId(response.data)
      if (!taskId) {
        throw new Error('识别任务创建成功，但未返回 taskId')
      }
      currentTask.value = createPendingClipTask(taskId, selectedVideoPath.value)
      uni.showToast({ title: '已开始识别得分事件', icon: 'none' })
      const task = await pollTask(taskId)
      if (task) {
        // 进入编辑阶段时,把任务里的 events 复制到 editingEvents 供用户改动
        syncEventsForEditing(task)
      }
    } catch (error) {
      currentTask.value = null
      errorMessage.value = resolveErrorMessage(error, '识别任务失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      submittingAnalyze.value = false
    }
  }

  /** 阶段 2: 把当前编辑结果提交给后端合成 */
  const submitCompose = async () => {
    if (!currentTask.value?.taskId) {
      uni.showToast({ title: '当前没有可合成的任务', icon: 'none' })
      return
    }
    if (selectedCount.value === 0) {
      uni.showToast({ title: '请至少勾选 1 个事件', icon: 'none' })
      return
    }

    submittingCompose.value = true
    errorMessage.value = ''
    try {
      const composeConfig: ClipComposeConfig = {
        mode: 'manual',
        events: selectedEvents.value.map((evt) => ({
          timeSec: evt.timeSec,
          personId: evt.personId,
          selected: true,
          preSec: evt.preSec,
          postSec: evt.postSec,
          speed: evt.speed,
          ...(evt.title ? { title: evt.title } : {}),
          ...(evt.transitionAfter && evt.transitionAfter !== 'cut'
            ? { transitionAfter: evt.transitionAfter }
            : {})
        })),
        ratio: globalConfig.ratio,
        ratioStrategy: globalConfig.ratioStrategy,
        bgm: globalConfig.bgm,
        bgmVolume: globalConfig.bgmVolume,
        watermark: globalConfig.watermark,
        ...(globalConfig.personFilter.length ? { personFilter: globalConfig.personFilter } : {}),
        ...(globalConfig.template ? { template: globalConfig.template } : {})
      }

      await composeClipTask(currentTask.value.taskId, composeConfig)
      uni.showToast({ title: '已提交合成', icon: 'none' })
      await pollTask(currentTask.value.taskId)
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '合成任务失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      submittingCompose.value = false
    }
  }

  /** 复用其他任务(reid-video 或已完成的剪辑任务)的事件,跳过识别 */
  const reuseFrom = async (sourceTaskId: number | string) => {
    if (!sourceTaskId) {
      return
    }
    submittingAnalyze.value = true
    errorMessage.value = ''
    try {
      const response = await reuseClipTask(sourceTaskId)
      const taskId = resolveClipTaskId(response.data)
      if (!taskId) {
        throw new Error('复用任务失败,未返回 taskId')
      }
      // reuse 接口返回时任务已是 phase=editing,直接拉一次状态即可
      currentTask.value = createPendingClipTask(taskId, '')
      const task = await pollTask(taskId)
      if (task) {
        syncEventsForEditing(task)
      }
      uni.showToast({ title: '已复用历史识别结果', icon: 'none' })
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '复用任务失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      submittingAnalyze.value = false
    }
  }

  // ---- 编辑操作 ----

  const toggleEvent = (key: string) => {
    const evt = editingEvents.value.find((e) => e.key === key)
    if (evt) {
      evt.selected = !evt.selected
    }
  }

  const updateEventField = <K extends keyof NormalizedClipEvent>(
    key: string,
    field: K,
    value: NormalizedClipEvent[K]
  ) => {
    const evt = editingEvents.value.find((e) => e.key === key)
    if (evt) {
      evt[field] = value
    }
  }

  const selectAll = () => {
    editingEvents.value.forEach((e) => {
      e.selected = true
    })
  }

  const clearSelection = () => {
    editingEvents.value.forEach((e) => {
      e.selected = false
    })
  }

  const updateGlobalConfig = <K extends keyof ClipStudioGlobalConfig>(
    field: K,
    value: ClipStudioGlobalConfig[K]
  ) => {
    globalConfig[field] = value
  }

  // ---- 内部 ----

  const syncEventsForEditing = (task: NormalizedClipTask) => {
    // 创建可编辑副本(响应式),保留原 task 数据不变
    editingEvents.value = task.events.map((e) => ({ ...e }))
  }

  return {
    selectedVideoPath,
    submittingAnalyze,
    submittingCompose,
    errorMessage,
    currentTask,
    editingEvents,
    globalConfig,
    phase,
    isEditing,
    isComposing,
    isDone,
    isAnalyzing,
    selectedEvents,
    selectedCount,
    chooseVideo,
    submitAnalyze,
    submitCompose,
    reuseFrom,
    toggleEvent,
    updateEventField,
    selectAll,
    clearSelection,
    updateGlobalConfig,
    isLoggedIn: computed(() => authStore.isLoggedIn)
  }
}
