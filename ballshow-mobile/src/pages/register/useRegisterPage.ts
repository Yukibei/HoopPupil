import { reactive, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { fetchCaptchaImage, registerAccount } from '../../api/account'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl, resolveRedirectUrl } from '../../utils/auth'
import { resolveCaptchaImageSource } from '../../utils/media/captcha'
import { resolveRuntimePlatform } from '../../utils/platform'

interface RegisterFormState {
  username: string
  password: string
  confirmPassword: string
  code: string
  uuid: string
}

// App-Plus 后端已按客户端标识跳过验证码，前端同步隐藏，避免认证页闪现验证码输入框。
const shouldBypassAuthCaptcha = () => resolveRuntimePlatform() === 'app-plus'

const passwordPattern = /^[^<>"'|\\]+$/

const showToast = (title: string) => {
  uni.showToast({
    title,
    icon: 'none'
  })
}

const buildRegisterPayload = (formState: RegisterFormState) => ({
  username: formState.username.trim(),
  password: formState.password,
  confirmPassword: formState.confirmPassword,
  code: formState.code.trim(),
  uuid: formState.uuid
})

const validateForm = (formState: RegisterFormState, captchaEnabled: boolean): boolean => {
  const username = formState.username.trim()

  if (username.length < 2 || username.length > 20) {
    showToast('账号长度需在 2 到 20 位之间')
    return false
  }

  if (formState.password.length < 5 || formState.password.length > 20) {
    showToast('密码长度需在 5 到 20 位之间')
    return false
  }

  if (!passwordPattern.test(formState.password)) {
    showToast('密码包含非法字符')
    return false
  }

  if (formState.password !== formState.confirmPassword) {
    showToast('两次输入的密码不一致')
    return false
  }

  if (captchaEnabled && formState.code.trim().length === 0) {
    showToast('请输入验证码')
    return false
  }

  return true
}

export const useRegisterPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const captchaEnabled = ref(false)
  const captchaImage = ref('')
  const showPassword = ref(false)
  const showConfirmPassword = ref(false)
  const redirectUrl = ref('')
  const formState = reactive<RegisterFormState>({
    username: '',
    password: '',
    confirmPassword: '',
    code: '',
    uuid: ''
  })

  const loadCaptcha = async () => {
    if (shouldBypassAuthCaptcha()) {
      captchaEnabled.value = false
      captchaImage.value = ''
      formState.code = ''
      formState.uuid = ''
      return
    }

    try {
      const response = await fetchCaptchaImage()
      captchaEnabled.value = response.captchaEnabled === undefined ? true : response.captchaEnabled

      if (captchaEnabled.value) {
        captchaImage.value = await resolveCaptchaImageSource(response.img)
        formState.uuid = response.uuid
        return
      }

      captchaImage.value = ''
      formState.code = ''
      formState.uuid = ''
    } catch (error) {
      showToast(error instanceof Error ? error.message : '验证码加载失败')
    }
  }

  const submit = async () => {
    if (loading.value || !validateForm(formState, captchaEnabled.value)) {
      return
    }

    loading.value = true

    try {
      await registerAccount(buildRegisterPayload(formState))
      uni.showToast({
        title: '注册成功',
        icon: 'success'
      })

      setTimeout(() => {
        uni.redirectTo({
          url: buildPageUrl('/pages/login/index', {
            username: formState.username.trim(),
            redirect: redirectUrl.value
          })
        })
      }, 500)
    } catch (error) {
      showToast(error instanceof Error ? error.message : '注册失败')
      await loadCaptcha()
    } finally {
      loading.value = false
    }
  }

  const goToLogin = () => {
    uni.redirectTo({
      url: buildPageUrl('/pages/login/index', {
        redirect: redirectUrl.value
      })
    })
  }

  const togglePasswordVisibility = () => {
    showPassword.value = !showPassword.value
  }

  const toggleConfirmPasswordVisibility = () => {
    showConfirmPassword.value = !showConfirmPassword.value
  }

  onLoad((query) => {
    const pageQuery = query || {}

    if (typeof pageQuery.redirect === 'string' && pageQuery.redirect.length > 0) {
      redirectUrl.value = resolveRedirectUrl(pageQuery.redirect)
    }
  })

  onShow(async () => {
    authStore.bootstrap(true)

    if (authStore.isLoggedIn) {
      uni.reLaunch({
        url: '/pages/index/index'
      })
      return
    }

    await loadCaptcha()
  })

  return {
    loading,
    captchaEnabled,
    captchaImage,
    formState,
    showPassword,
    showConfirmPassword,
    loadCaptcha,
    submit,
    goToLogin,
    togglePasswordVisibility,
    toggleConfirmPasswordVisibility
  }
}
