import { computed, ref, watch, type ComputedRef, type Ref } from 'vue'
import type {
  NormalizedReidMatchItem,
  NormalizedReidTask
} from '../../../../utils/ai/insights.js'
import { resolveDisplayImageUrl } from '../../../../utils/media/display.js'

export interface UseReidResultImageFallbackOptions {
  latestTask: Ref<NormalizedReidTask | null>
  targetImage: ComputedRef<string>
  localSampleImage?: ComputedRef<string>
}

const createResultImageKey = (taskId: string, item: NormalizedReidMatchItem) =>
  `${taskId || 'latest'}:${item.key}`

export const useReidResultImageFallback = ({
  latestTask,
  targetImage,
  localSampleImage
}: UseReidResultImageFallbackOptions) => {
  const resultImageStageMap = ref<Record<string, number>>({})
  const fallbackImage = computed(() =>
    resolveDisplayImageUrl(localSampleImage?.value || latestTask.value?.queryImgUrl, targetImage.value)
  )

  watch(
    () => latestTask.value?.taskId,
    () => {
      resultImageStageMap.value = {}
    }
  )

  const resolveResultImageCandidates = (item: NormalizedReidMatchItem) =>
    Array.from(
      new Set(
        [item.imageUrl, localSampleImage?.value || '', latestTask.value?.queryImgUrl || '', targetImage.value]
          .map((imageUrl) => resolveDisplayImageUrl(imageUrl, targetImage.value))
          .filter((imageUrl) => imageUrl.length > 0)
      )
    )

  const resolveResultImage = (item: NormalizedReidMatchItem) => {
    const taskId = latestTask.value?.taskId || ''
    const imageKey = createResultImageKey(taskId, item)
    const candidates = resolveResultImageCandidates(item)
    const imageStage = Math.min(resultImageStageMap.value[imageKey] || 0, Math.max(candidates.length - 1, 0))

    return candidates[imageStage] || fallbackImage.value
  }

  const markResultImageFailed = (item: NormalizedReidMatchItem) => {
    const taskId = latestTask.value?.taskId || ''
    const imageKey = createResultImageKey(taskId, item)
    const candidates = resolveResultImageCandidates(item)
    const nextStage = Math.min((resultImageStageMap.value[imageKey] || 0) + 1, Math.max(candidates.length - 1, 0))

    resultImageStageMap.value = {
      ...resultImageStageMap.value,
      [imageKey]: nextStage
    }
  }

  const isResultImageFallback = (item: NormalizedReidMatchItem) => {
    const taskId = latestTask.value?.taskId || ''
    return (resultImageStageMap.value[createResultImageKey(taskId, item)] || 0) > 0
  }

  return {
    fallbackImage,
    resolveResultImage,
    markResultImageFailed,
    isResultImageFallback
  }
}
