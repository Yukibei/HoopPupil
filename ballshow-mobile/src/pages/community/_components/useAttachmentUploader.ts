import { computed, ref, watch } from 'vue'
import { uploadCommunityAttachment } from '../../../api/community'
import {
  communityImageUploadExtensions,
  communityVideoUploadExtensions,
  normalizeCommunityAttachments,
  type NormalizedAttachment
} from '../../../utils/content'

interface PickedFile {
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

interface ChooseVideoSuccessResult {
  tempFilePath?: string
  size?: number
  name?: string
}

const showError = (title: string) => {
  uni.showToast({ title, icon: 'none' })
}

const getFileExtension = (path: string) =>
  path.split('?')[0].split('#')[0].split('.').pop()?.toLowerCase() || ''

const buildFileName = (path: string, name?: string) => {
  if (name && name.trim().length > 0) {
    return name
  }
  return path.split('/').pop() || 'attachment'
}

const normalizePickedImages = (result: ChooseImageSuccessResult): PickedFile[] => {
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

const normalizePickedVideo = (result: ChooseVideoSuccessResult): PickedFile[] => {
  if (!result.tempFilePath) {
    return []
  }

  return [{
    path: result.tempFilePath,
    size: Number(result.size || 0),
    name: buildFileName(result.tempFilePath, result.name)
  }]
}

export const useAttachmentUploader = (
  props: { modelValue: NormalizedAttachment[]; type: 'image' | 'video'; disabled: boolean },
  emit: (event: 'update:modelValue', value: NormalizedAttachment[]) => void
) => {
  const attachmentList = ref<NormalizedAttachment[]>([])
  const uploading = ref(false)

  const isImageMode = computed(() => props.type === 'image')
  const uploadLimit = computed(() => (isImageMode.value ? 9 : 1))
  const uploadTip = computed(() =>
    isImageMode.value
      ? '最多 9 张，支持 JPG / PNG / WebP，单张不超过 10MB'
      : '仅支持 1 个视频，格式 MP4 / MOV，大小不超过 100MB'
  )

  watch(
    () => props.modelValue,
    (value) => { attachmentList.value = Array.isArray(value) ? [...value] : [] },
    { deep: true, immediate: true }
  )

  const syncAttachments = (nextList: NormalizedAttachment[]) => {
    attachmentList.value = nextList
    emit('update:modelValue', nextList)
  }

  const validateFile = (file: PickedFile) => {
    const allowedExtensions = isImageMode.value
      ? communityImageUploadExtensions
      : communityVideoUploadExtensions
    const maxSizeMb = isImageMode.value ? 10 : 100
    const extension = getFileExtension(file.path)

    if (extension && !allowedExtensions.includes(extension)) {
      showError(isImageMode.value ? '仅支持 JPG/PNG/WebP 图片' : '仅支持 MP4/MOV 视频')
      return false
    }

    if (file.size > 0 && file.size / 1024 / 1024 > maxSizeMb) {
      showError(`文件不能超过 ${maxSizeMb}MB`)
      return false
    }

    return true
  }

  const uploadFiles = async (files: PickedFile[]) => {
    if (files.length === 0) {
      return
    }

    const availableCount = uploadLimit.value - attachmentList.value.length
    if (availableCount <= 0) {
      showError(isImageMode.value ? '最多上传 9 个附件' : '最多上传 1 个视频')
      return
    }

    const queue = files.slice(0, availableCount)
    if (queue.length < files.length) {
      showError(isImageMode.value ? '超出图片数量上限，已自动截取' : '仅保留第一个视频')
    }

    uploading.value = true
    try {
      const uploadedItems: NormalizedAttachment[] = []

      for (const file of queue) {
        if (!validateFile(file)) {
          continue
        }

        const response = await uploadCommunityAttachment(file.path)
        const normalized = normalizeCommunityAttachments({ attachments: [response.data] })[0]
        if (!normalized) {
          throw new Error('上传结果无效')
        }
        uploadedItems.push(normalized)
      }

      if (uploadedItems.length === 0) {
        return
      }

      const nextList = isImageMode.value
        ? [...attachmentList.value, ...uploadedItems].slice(0, uploadLimit.value)
        : [uploadedItems[0]]

      syncAttachments(nextList)
      uni.showToast({ title: '附件上传成功', icon: 'success' })
    } catch (error) {
      showError(error instanceof Error ? error.message : '附件上传失败')
    } finally {
      uploading.value = false
    }
  }

  const pickAttachment = () => {
    if (props.disabled || uploading.value) {
      return
    }

    if (isImageMode.value) {
      uni.chooseImage({
        count: Math.max(1, uploadLimit.value - attachmentList.value.length),
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (result) => {
          void uploadFiles(normalizePickedImages(result as ChooseImageSuccessResult))
        }
      })
      return
    }

    uni.chooseVideo({
      sourceType: ['album', 'camera'],
      maxDuration: 300,
      compressed: true,
      success: (result) => {
        void uploadFiles(normalizePickedVideo(result as ChooseVideoSuccessResult))
      }
    })
  }

  const removeAttachment = (index: number) => {
    syncAttachments(attachmentList.value.filter((_, currentIndex) => currentIndex !== index))
  }

  return {
    attachmentList,
    uploading,
    isImageMode,
    uploadTip,
    pickAttachment,
    removeAttachment
  }
}
