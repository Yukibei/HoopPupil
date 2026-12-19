import { computed, reactive, ref, watch } from 'vue'
import { createCommunityPost, uploadCommunityAttachment } from '../../../../api/community'
import { useAuthStore } from '../../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../../utils/auth'
import { resolveErrorMessage } from '../../../../utils/format'
import { COMMUNITY_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import {
  consumeNewsCommunityDraft,
  normalizeCommunityAttachments,
  toPostMediaUrlsJson,
  type NormalizedAttachment
} from '../../../../utils/content'

interface FormState {
  content: string
  postType: 'text' | 'image' | 'video'
}

interface CommunityCreatePageQuery {
  draftType?: string
  newsId?: string
  content?: string
  relatedGameId?: string
  matchTitle?: string
}

interface DownloadFileSuccessResult {
  tempFilePath: string
  statusCode: number
}

const downloadRemoteFile = async (url: string): Promise<string> =>
  new Promise((resolve, reject) => {
    uni.downloadFile({
      url,
      success: (result) => {
        const response = result as DownloadFileSuccessResult
        if (response.statusCode < 200 || response.statusCode >= 300 || !response.tempFilePath) {
          reject(new Error('资讯封面下载失败'))
          return
        }

        resolve(response.tempFilePath)
      },
      fail: (error) => {
        reject(new Error(error.errMsg || '资讯封面下载失败'))
      }
    })
  })

export const useCommunityCreatePage = () => {
  const authStore = useAuthStore()
  const submitting = ref(false)
  const hydratingDraft = ref(false)
  const uploadedAttachments = ref<NormalizedAttachment[]>([])
  const pendingDraftNewsId = ref('')
  const appliedDraftNewsId = ref('')
  const relatedGameId = ref('')
  const prefillLabel = ref('')
  const formState = reactive<FormState>({
    content: '',
    postType: 'text'
  })

  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const contentLength = computed(() => formState.content.trim().length)
  const showUploader = computed(() => formState.postType !== 'text')
  const uploaderMode = computed(() => (formState.postType === 'video' ? 'video' : 'image'))
  const submitLoading = computed(() => submitting.value || hydratingDraft.value)

  const openLogin = () => {
    openLoginPage({
      redirect: getCurrentPageUrl(),
      mode: 'redirectTo'
    })
  }

  watch(
    () => formState.postType,
    () => {
      uploadedAttachments.value = []
    }
  )

  const validateAttachments = () => {
    if (formState.postType === 'image' && uploadedAttachments.value.length === 0) {
      uni.showToast({ title: '请先上传至少一张图片', icon: 'none' })
      return false
    }

    if (formState.postType === 'video' && uploadedAttachments.value.length === 0) {
      uni.showToast({ title: '请先上传视频', icon: 'none' })
      return false
    }

    return true
  }

  const applyDraftCover = async (coverImg: string) => {
    if (!coverImg) {
      return
    }

    hydratingDraft.value = true

    try {
      const tempFilePath = await downloadRemoteFile(coverImg)
      const response = await uploadCommunityAttachment(tempFilePath)
      const normalized = normalizeCommunityAttachments({ attachments: [response.data] })[0]

      if (!normalized) {
        throw new Error('资讯封面同步失败')
      }

      formState.postType = 'image'
      uploadedAttachments.value = [normalized]
    } catch (error) {
      uni.showToast({
        title: `${resolveErrorMessage(error, '资讯封面同步失败')}，可手动补传`,
        icon: 'none'
      })
    } finally {
      hydratingDraft.value = false
    }
  }

  const applyNewsDraft = async (newsId: string) => {
    const draft = consumeNewsCommunityDraft(newsId)
    appliedDraftNewsId.value = newsId

    if (!draft) {
      return
    }

    formState.content = draft.content
    formState.postType = 'text'
    uploadedAttachments.value = []
    prefillLabel.value = `已从资讯“${draft.title}”预填`

    await applyDraftCover(draft.coverImg)
  }

  const applyMatchDraft = (matchTitle: string, gameId: string) => {
    relatedGameId.value = gameId
    formState.content = `聊聊这场比赛：${matchTitle || gameId}\n\n我的观点：`
    formState.postType = 'text'
    uploadedAttachments.value = []
    prefillLabel.value = `已关联比赛讨论“${matchTitle || gameId}”`
  }

  const applyAgentDraft = (content: string) => {
    const normalizedContent = String(content || '').trim()
    if (!normalizedContent) {
      return
    }

    try {
      formState.content = decodeURIComponent(normalizedContent)
    } catch {
      formState.content = normalizedContent
    }
    formState.postType = 'text'
    uploadedAttachments.value = []
    prefillLabel.value = '已从小龙虾预填发帖内容'
  }

  const submit = async () => {
    if (submitLoading.value) {
      return
    }

    if (!isLoggedIn.value) {
      openLogin()
      return
    }

    if (contentLength.value === 0) {
      uni.showToast({ title: '请输入帖子内容', icon: 'none' })
      return
    }

    if (!validateAttachments()) {
      return
    }

    submitting.value = true

    try {
      const response = await createCommunityPost({
        content: formState.content.trim(),
        postType: formState.postType,
        postCategory: 'realtime',
        mediaUrls: toPostMediaUrlsJson(uploadedAttachments.value) || undefined,
        relatedGameId: relatedGameId.value || undefined
      })

      uni.showToast({
        title: response.code === 201 ? '帖子已提交审核' : '发布成功',
        icon: 'success'
      })

      uni.reLaunch({ url: COMMUNITY_PAGE_ROUTES.center })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '发布失败'),
        icon: 'none'
      })
    } finally {
      submitting.value = false
    }
  }

  const handlePageLoad = (query: CommunityCreatePageQuery | null | undefined) => {
    prefillLabel.value = ''
    relatedGameId.value = ''
    pendingDraftNewsId.value =
      query?.draftType === 'news' && typeof query.newsId === 'string' ? query.newsId : ''
    appliedDraftNewsId.value = ''

    if (query?.draftType === 'match' && query.relatedGameId) {
      applyMatchDraft(String(query.matchTitle || ''), String(query.relatedGameId || ''))
    }

    if (query?.draftType === 'agent' && query.content) {
      applyAgentDraft(String(query.content || ''))
    }
  }

  const handlePageShow = async () => {
    authStore.bootstrap()

    if (!authStore.isLoggedIn) {
      openLogin()
      return
    }

    if (
      pendingDraftNewsId.value &&
      pendingDraftNewsId.value !== appliedDraftNewsId.value
    ) {
      await applyNewsDraft(pendingDraftNewsId.value)
    }
  }

  return {
    formState,
    submitting,
    hydratingDraft,
    uploadedAttachments,
    isLoggedIn,
    contentLength,
    showUploader,
    uploaderMode,
    submitLoading,
    prefillLabel,
    openLogin,
    submit,
    handlePageLoad,
    handlePageShow
  }
}
