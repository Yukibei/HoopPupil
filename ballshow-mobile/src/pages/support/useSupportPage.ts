import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { createCommunityPost } from '../../api/community/post'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { runtimeEnv } from '../../utils/env'
import { resolveErrorMessage } from '../../utils/format'
import { COMMUNITY_PAGE_ROUTES } from '../../utils/pageRoutes'
import { supportModeMetaMap, type SupportMode, type SupportStat } from './content'

interface SupportPageQuery {
  mode?: string
  username?: string
}

const SUPPORT_FEEDBACK_CATEGORY_OPTIONS = [
  { key: 'bug', label: '功能异常' },
  { key: 'ux', label: '体验建议' },
  { key: 'content', label: '内容问题' }
] as const

type SupportFeedbackCategory = (typeof SUPPORT_FEEDBACK_CATEGORY_OPTIONS)[number]['key']

const normalizeMode = (value?: string): SupportMode =>
  value === 'feedback' || value === 'recover' || value === 'about' ? value : 'help'

export const useSupportPage = () => {
  const authStore = useAuthStore()
  const activeMode = ref<SupportMode>('help')
  const recoverAccount = ref('')
  const feedbackSubject = ref('')
  const feedbackContent = ref('')
  const feedbackCategory = ref<SupportFeedbackCategory>('bug')
  const submitting = ref(false)
  const latestFeedbackSummary = ref('')

  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const modeMeta = computed(() => supportModeMetaMap[activeMode.value])
  const feedbackCategoryOptions = SUPPORT_FEEDBACK_CATEGORY_OPTIONS
  const activeFeedbackCategoryLabel = computed(
    () => feedbackCategoryOptions.find((item) => item.key === feedbackCategory.value)?.label || '功能异常'
  )
  const introStats = computed<SupportStat[]>(() => {
    if (activeMode.value === 'feedback') {
      return [
        { label: '提交方式', value: isLoggedIn.value ? '真实社区同步' : '登录后提交' },
        { label: '处理范围', value: activeFeedbackCategoryLabel.value },
        { label: '产品', value: runtimeEnv.appName }
      ]
    }

    if (activeMode.value === 'recover') {
      return [
        { label: '当前状态', value: '自助找回说明' },
        { label: '登录入口', value: '可返回登录页' },
        { label: '备用路线', value: '可先注册新账号' }
      ]
    }

    if (activeMode.value === 'about') {
      return [
        { label: '产品名', value: runtimeEnv.appName },
        { label: '版本', value: 'v2.4.0' },
        { label: '重心', value: '移动闭环体验' }
      ]
    }

    return [
      { label: '入口数', value: '4 个主题' },
      { label: '登录支持', value: '已接通' },
      { label: '反馈渠道', value: '建议池同步' }
    ]
  })

  const setMode = (mode: SupportMode) => {
    activeMode.value = mode
  }

  const openMode = (mode: SupportMode) => {
    activeMode.value = mode
  }

  const openLogin = () => {
    openLoginPage({
      redirect: getCurrentPageUrl(),
      username: recoverAccount.value.trim()
    })
  }

  const openRegister = () => {
    uni.navigateTo({
      url: buildPageUrl('/pages/register/index', {
        username: recoverAccount.value.trim()
      })
    })
  }

  const returnToLogin = () => {
    uni.redirectTo({
      url: buildPageUrl('/pages/login/index', {
        username: recoverAccount.value.trim()
      })
    })
  }

  const openCommunityCenter = () => {
    uni.reLaunch({ url: COMMUNITY_PAGE_ROUTES.center })
  }

  const submitFeedback = async () => {
    if (!isLoggedIn.value) {
      openLogin()
      return
    }

    if (submitting.value) {
      return
    }

    if (!feedbackContent.value.trim() || feedbackContent.value.trim().length < 8) {
      uni.showToast({ title: '请至少填写 8 个字的问题描述', icon: 'none' })
      return
    }

    submitting.value = true

    try {
      const subject = feedbackSubject.value.trim() || activeFeedbackCategoryLabel.value
      await createCommunityPost({
        content: [
          `【应用反馈｜${activeFeedbackCategoryLabel.value}】`,
          `标题：${subject}`,
          `账号：${authStore.displayName || '未命名用户'}`,
          `页面：${getCurrentPageUrl()}`,
          '',
          feedbackContent.value.trim()
        ].join('\n'),
        postType: 'text',
        postCategory: 'realtime'
      })

      latestFeedbackSummary.value = `${subject} 已同步到社区建议池`
      feedbackSubject.value = ''
      feedbackContent.value = ''
      uni.showToast({ title: '反馈已提交', icon: 'success' })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '反馈提交失败'),
        icon: 'none'
      })
    } finally {
      submitting.value = false
    }
  }

  onLoad((query) => {
    const pageQuery = (query || {}) as SupportPageQuery
    activeMode.value = normalizeMode(pageQuery.mode)
    recoverAccount.value = typeof pageQuery.username === 'string' ? pageQuery.username.trim() : ''
    authStore.bootstrap()
  })

  return {
    activeMode,
    modeMeta,
    isLoggedIn,
    recoverAccount,
    feedbackSubject,
    feedbackContent,
    feedbackCategory,
    feedbackCategoryOptions,
    introStats,
    submitting,
    latestFeedbackSummary,
    setMode,
    openMode,
    openLogin,
    openRegister,
    returnToLogin,
    openCommunityCenter,
    submitFeedback
  }
}
