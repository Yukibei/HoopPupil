import { computed, reactive, ref } from 'vue'
import { createMarketShoe, uploadMarketShoeImage } from '../../api/market'
import { useAuthStore } from '../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveErrorMessage } from '../../utils/format'
import { prepareUploadImagePath } from '../../utils/media/upload/imageUploadPath'
import { MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import {
  clearLobsterAgentAttachmentBundle,
  readFirstLobsterImageFromQuery,
  type LobsterAgentAttachmentQuery
} from '../../utils/ai/mobile-agent/assets/lobsterAgentAttachments'
import {
  buildMarketImageValue,
  createMarketUploadItem,
  applyMarketPublishAgentDraft,
  marketBrandOptions,
  marketConditionOptions,
  type MarketPublishAgentDraftQuery,
  type UploadedMarketImage
} from '../../utils/market'

interface PublishFormState {
  shoeName: string
  brand: string
  model: string
  size: string
  color: string
  price: string
  originalPrice: string
  condition: string
  description: string
}

interface ChooseImageSuccessResult {
  tempFilePaths?: string[]
}

const MAX_IMAGE_COUNT = 6

const chooseImageFiles = async (count: number): Promise<string[]> =>
  new Promise((resolve, reject) => {
    uni.chooseImage({
      count,
      success: (result) => {
        const response = result as ChooseImageSuccessResult
        resolve((response.tempFilePaths || []).filter(Boolean))
      },
      fail: (error) => {
        if (error.errMsg.includes('cancel')) {
          resolve([])
          return
        }

        reject(new Error(error.errMsg || '图片选择失败'))
      }
    })
  })

export const usePublishShoePage = () => {
  const authStore = useAuthStore()
  const uploading = ref(false)
  const submitting = ref(false)
  const prefillLabel = ref('')
  const uploadedImages = ref<UploadedMarketImage[]>([])
  const formState = reactive<PublishFormState>({
    shoeName: '',
    brand: 'Nike',
    model: '',
    size: '',
    color: '',
    price: '',
    originalPrice: '',
    condition: 'new',
    description: ''
  })

  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const remainingImageCount = computed(() => MAX_IMAGE_COUNT - uploadedImages.value.length)
  const brandOptions = computed(() => marketBrandOptions.filter((item) => item.value !== 'all'))
  const conditionOptions = computed(() => marketConditionOptions.filter((item) => item.value !== 'all'))

  const openLogin = () => {
    openLoginPage({
      redirect: getCurrentPageUrl()
    })
  }

  const validateForm = () => {
    if (!formState.shoeName.trim()) {
      uni.showToast({ title: '请填写球鞋名称', icon: 'none' })
      return false
    }

    if (!formState.size.trim()) {
      uni.showToast({ title: '请填写尺码', icon: 'none' })
      return false
    }

    if (!formState.price.trim() || Number(formState.price) <= 0) {
      uni.showToast({ title: '请输入有效售价', icon: 'none' })
      return false
    }

    if (uploadedImages.value.length === 0) {
      uni.showToast({ title: '请至少上传一张球鞋图片', icon: 'none' })
      return false
    }

    return true
  }

  const uploadImagePaths = async (filePaths: string[], successMessage?: string) => {
    const pendingPaths = filePaths.slice(0, remainingImageCount.value)
    if (pendingPaths.length === 0) {
      uni.showToast({
        title: `最多上传 ${MAX_IMAGE_COUNT} 张图片`,
        icon: 'none'
      })
      return
    }

    uploading.value = true
    try {
      for (const filePath of pendingPaths) {
        try {
          const preparedImage = await prepareUploadImagePath(filePath)
          if (!preparedImage.uploadPath) {
            throw new Error('图片文件不可上传，请重新选择球鞋图片')
          }
          const response = await uploadMarketShoeImage(preparedImage.uploadPath)
          if (!response.url) {
            throw new Error('图片上传结果为空')
          }

          uploadedImages.value = [
            ...uploadedImages.value,
            createMarketUploadItem(
              response.url,
              response.originalFilename || response.newFileName || response.fileName || 'shoe-image'
            )
          ]
        } catch (error) {
          uni.showToast({
            title: resolveErrorMessage(error, '图片上传失败'),
            icon: 'none'
          })
        }
      }
      if (successMessage) {
        uni.showToast({ title: successMessage, icon: 'none' })
      }
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '图片上传失败'),
        icon: 'none'
      })
    } finally {
      uploading.value = false
    }
  }

  const chooseImages = async () => {
    if (uploading.value || submitting.value) {
      return
    }

    if (remainingImageCount.value <= 0) {
      uni.showToast({
        title: `最多上传 ${MAX_IMAGE_COUNT} 张图片`,
        icon: 'none'
      })
      return
    }

    try {
      const filePaths = await chooseImageFiles(remainingImageCount.value)
      if (filePaths.length > 0) {
        await uploadImagePaths(filePaths)
      }
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '图片选择失败'),
        icon: 'none'
      })
    }
  }

  const removeImage = (url: string) => {
    uploadedImages.value = uploadedImages.value.filter((item) => item.url !== url)
  }

  const applyAgentAttachments = async (query: LobsterAgentAttachmentQuery | null | undefined) => {
    const { bundleId, images } = readFirstLobsterImageFromQuery(query)
    if (!bundleId || images.length === 0) {
      return
    }

    await uploadImagePaths(
      images.map((item) => item.filePath),
      `已带入 ${Math.min(images.length, MAX_IMAGE_COUNT)} 张图片`
    )
    clearLobsterAgentAttachmentBundle(bundleId)
  }

  const handlePageLoad = (
    query: (MarketPublishAgentDraftQuery & LobsterAgentAttachmentQuery) | null | undefined
  ) => {
    prefillLabel.value = applyMarketPublishAgentDraft(query, formState)
    void applyAgentAttachments(query)
  }

  const submit = async () => {
    if (submitting.value || uploading.value) {
      return
    }

    if (!isLoggedIn.value) {
      openLogin()
      return
    }

    if (!validateForm()) {
      return
    }

    submitting.value = true

    try {
      await createMarketShoe({
        shoeName: formState.shoeName.trim(),
        brand: formState.brand,
        model: formState.model.trim() || undefined,
        size: formState.size.trim(),
        color: formState.color.trim() || undefined,
        price: formState.price.trim(),
        originalPrice: formState.originalPrice.trim() || undefined,
        coverImg: uploadedImages.value[0].url,
        images: buildMarketImageValue(uploadedImages.value),
        condition: formState.condition,
        description: formState.description.trim() || undefined,
        stock: 1,
        status: '0'
      })

      uni.showToast({
        title: '球鞋发布成功',
        icon: 'success'
      })

      uni.redirectTo({ url: MARKET_PAGE_ROUTES.center })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '球鞋发布失败'),
        icon: 'none'
      })
    } finally {
      submitting.value = false
    }
  }

  return {
    formState,
    uploading,
    submitting,
    prefillLabel,
    uploadedImages,
    isLoggedIn,
    remainingImageCount,
    brandOptions,
    conditionOptions,
    openLogin,
    chooseImages,
    removeImage,
    handlePageLoad,
    submit
  }
}
