import { computed, ref } from 'vue'
import {
  createLobsterImageAttachments,
  saveLobsterAgentAttachmentBundle,
  type LobsterAgentImageAttachment
} from '../../../utils/ai/mobile-agent/assets/lobsterAgentAttachments'
import { resolveErrorMessage } from '../../../utils/format'

interface ChooseImageResult {
  tempFilePaths?: string[]
}

type LobsterImageSourceType = 'album' | 'camera'
const MAX_IMAGE_COUNT = 6

const chooseImageFiles = async (count: number, sourceType: LobsterImageSourceType): Promise<string[]> =>
  new Promise((resolve, reject) => {
    uni.chooseImage({
      count,
      sizeType: ['compressed'],
      sourceType: [sourceType],
      success: (result) => resolve(((result as ChooseImageResult).tempFilePaths || []).filter(Boolean)),
      fail: (error) => {
        if (String(error.errMsg || '').includes('cancel')) {
          resolve([])
          return
        }
        reject(new Error(error.errMsg || '图片选择失败'))
      }
    })
  })

export const useLobsterImageAttachments = () => {
  const imageAttachments = ref<LobsterAgentImageAttachment[]>([])
  const attachmentCount = computed(() => imageAttachments.value.length)

  const pickImages = async (sourceType: LobsterImageSourceType = 'album') => {
    const remainingCount = MAX_IMAGE_COUNT - imageAttachments.value.length
    if (remainingCount <= 0) {
      uni.showToast({ title: `最多选择 ${MAX_IMAGE_COUNT} 张图片`, icon: 'none' })
      return
    }

    try {
      const filePaths = await chooseImageFiles(remainingCount, sourceType)
      if (filePaths.length === 0) {
        return
      }
      imageAttachments.value = [
        ...imageAttachments.value,
        ...createLobsterImageAttachments(filePaths)
      ].slice(0, MAX_IMAGE_COUNT)
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '图片选择失败'), icon: 'none' })
    }
  }

  const removeImageAttachment = (attachmentId: string) => {
    imageAttachments.value = imageAttachments.value.filter((item) => item.id !== attachmentId)
  }

  const clearImageAttachments = () => {
    imageAttachments.value = []
  }

  const saveImageAttachmentBundle = (sourcePrompt: string) =>
    saveLobsterAgentAttachmentBundle(imageAttachments.value, sourcePrompt)

  return {
    imageAttachments,
    attachmentCount,
    pickImages,
    removeImageAttachment,
    clearImageAttachments,
    saveImageAttachmentBundle
  }
}
