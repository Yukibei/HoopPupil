import { computed, ref } from 'vue'
import { verifyMarketShoeImages } from '../../api/market'
import { communityImageUploadExtensions } from '../../utils/content'
import { resolveErrorMessage } from '../../utils/format'
import {
  normalizeMarketVerifyResult,
  type NormalizedMarketVerifyResult
} from '../../utils/market'

interface PickedVerifyImage {
  path: string
  size: number
  name: string
}

interface ChooseImageTempFile {
  path?: string
  size?: number
  name?: string
}

interface ChooseImageSuccessResult {
  tempFiles?: ChooseImageTempFile[]
  tempFilePaths?: string[]
}

const MAX_VERIFY_IMAGE_COUNT = 4
const MAX_VERIFY_IMAGE_SIZE = 10 * 1024 * 1024

const getFileExtension = (path: string) =>
  path.split('?')[0].split('#')[0].split('.').pop()?.toLowerCase() || ''

const buildFileName = (path: string, name?: string) => {
  if (name && name.trim().length > 0) {
    return name
  }

  return path.split('/').pop() || 'verify-image'
}

const normalizePickedImages = (result: ChooseImageSuccessResult): PickedVerifyImage[] => {
  if (Array.isArray(result.tempFiles) && result.tempFiles.length > 0) {
    return result.tempFiles
      .filter((item): item is Required<Pick<ChooseImageTempFile, 'path'>> & ChooseImageTempFile =>
        typeof item.path === 'string' && item.path.length > 0
      )
      .map((item) => ({
        path: item.path,
        size: Number(item.size || 0),
        name: buildFileName(item.path, item.name)
      }))
  }

  return (result.tempFilePaths || []).map((path) => ({
    path,
    size: 0,
    name: buildFileName(path)
  }))
}

const validatePickedImage = (file: PickedVerifyImage) => {
  const extension = getFileExtension(file.path)
  if (extension && !communityImageUploadExtensions.includes(extension)) {
    return '仅支持 JPG / PNG / WebP 图片'
  }

  if (file.size > MAX_VERIFY_IMAGE_SIZE) {
    return '单张图片不能超过 10MB'
  }

  return ''
}

export const useVerifyPage = () => {
  const pickedImages = ref<PickedVerifyImage[]>([])
  const verifying = ref(false)
  const errorMessage = ref('')
  const result = ref<NormalizedMarketVerifyResult | null>(null)

  const remainingCount = computed(() => MAX_VERIFY_IMAGE_COUNT - pickedImages.value.length)

  const syncPickedImages = (files: PickedVerifyImage[]) => {
    pickedImages.value = files.slice(0, MAX_VERIFY_IMAGE_COUNT)
    result.value = null
    errorMessage.value = ''
  }

  const chooseImages = () => {
    if (verifying.value || remainingCount.value <= 0) {
      return
    }

    uni.chooseImage({
      count: Math.max(1, remainingCount.value),
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (picked) => {
        const queue = normalizePickedImages(picked as ChooseImageSuccessResult)
        const validImages = queue.filter((item) => {
          const validationMessage = validatePickedImage(item)
          if (!validationMessage) {
            return true
          }

          uni.showToast({
            title: validationMessage,
            icon: 'none'
          })
          return false
        })

        const merged = [...pickedImages.value]
        validImages.forEach((item) => {
          if (!merged.some((current) => current.path === item.path)) {
            merged.push(item)
          }
        })

        syncPickedImages(merged)
      }
    })
  }

  const removeImage = (path: string) => {
    syncPickedImages(pickedImages.value.filter((item) => item.path !== path))
  }

  const submitVerify = async () => {
    if (verifying.value) {
      return
    }

    if (pickedImages.value.length === 0) {
      uni.showToast({
        title: '请先选择球鞋图片',
        icon: 'none'
      })
      return
    }

    verifying.value = true
    errorMessage.value = ''

    try {
      const response = await verifyMarketShoeImages(pickedImages.value.map((item) => item.path))
      result.value = normalizeMarketVerifyResult(response.data || {})
    } catch (error) {
      result.value = null
      errorMessage.value = resolveErrorMessage(error, '球鞋鉴定失败')
    } finally {
      verifying.value = false
    }
  }

  return {
    pickedImages,
    verifying,
    errorMessage,
    result,
    remainingCount,
    chooseImages,
    removeImage,
    submitVerify
  }
}
