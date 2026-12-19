import { reactive, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { fetchCaptchaImage, type LoginPayload } from '../../api/account'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl, redirectAfterLogin, resolveRedirectUrl } from '../../utils/auth'
import { writeDiagnosticLog } from '../../utils/app/diagnosticLog'
import { resolveCaptchaImageSource } from '../../utils/media/captcha'
import { runtimeEnv } from '../../utils/env'
import { resolveRuntimePlatform } from '../../utils/platform'

interface LoginFormState {
  username: string
  password: string
  code: string
  uuid: string
}

interface LoginDiagnostics {
  apiBaseUrl: string
  platform: string
  captchaPhase: string
  captchaStatusCode: number | null
  lastError: string
  plusSpeech: string
  plusCamera: string
  plusRecorder: string
  osName: string
}

const LOGIN_NAV_LOG_PREFIX = '[ballshow-mobile][login]'

// App-Plus 后端已按客户端标识跳过验证码，前端同步隐藏，避免登录页闪现验证码输入框。
const shouldBypassAuthCaptcha = () => resolveRuntimePlatform() === 'app-plus'

const showToast = (title: string) => {
  uni.showToast({
    title,
    icon: 'none'
  })
}

const resolveDiagnosticsBase = (): LoginDiagnostics => ({
  apiBaseUrl: runtimeEnv.apiBaseUrl || '(未配置)',
  platform: resolveRuntimePlatform(),
  captchaPhase: '等待加载',
  captchaStatusCode: null,
  lastError: '',
  plusSpeech: '—',
  plusCamera: '—',
  plusRecorder: '—',
  osName: '—'
})

const resolveAppPlusDiagnostics = (diagnostics: LoginDiagnostics) => {
  // #ifdef APP-PLUS
  const runtime = globalThis as typeof globalThis & {
    plus?: {
      speech?: unknown
      camera?: unknown
      audio?: { getRecorder?: unknown }
      os?: { name?: string; version?: string }
    }
  }
  const plus = runtime.plus
  diagnostics.plusSpeech = typeof plus?.speech
  diagnostics.plusCamera = typeof plus?.camera
  diagnostics.plusRecorder = typeof plus?.audio?.getRecorder
  diagnostics.osName = `${plus?.os?.name || ''} ${plus?.os?.version || ''}`.trim() || '—'
  // #endif
}

export const useLoginPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const captchaEnabled = ref(false)
  const captchaImage = ref('')
  const redirectUrl = ref('')
  const showPassword = ref(false)
  const diagnostics = reactive<LoginDiagnostics>(resolveDiagnosticsBase())
  const formState = reactive<LoginFormState>({
    username: '',
    password: '',
    code: '',
    uuid: ''
  })

  const loadCaptcha = async () => {
    diagnostics.captchaPhase = '发起请求'
    diagnostics.lastError = ''
    diagnostics.captchaStatusCode = null

    if (shouldBypassAuthCaptcha()) {
      captchaEnabled.value = false
      captchaImage.value = ''
      formState.code = ''
      formState.uuid = ''
      diagnostics.captchaPhase = '已绕过'
      return
    }

    try {
      const response = await fetchCaptchaImage()
      captchaEnabled.value = response.captchaEnabled === undefined ? true : response.captchaEnabled
      diagnostics.captchaPhase = captchaEnabled.value ? '已开启' : '已关闭'

      if (captchaEnabled.value) {
        captchaImage.value = await resolveCaptchaImageSource(response.img)
        formState.uuid = response.uuid
        return
      }

      captchaImage.value = ''
      formState.code = ''
      formState.uuid = ''
    } catch (error) {
      const message = error instanceof Error ? error.message : '验证码加载失败'
      diagnostics.lastError = message
      diagnostics.captchaPhase = '加载失败'
      showToast(message)
    }
  }

  const submit = async () => {
    if (loading.value) {
      return
    }

    if (!formState.username.trim() || !formState.password.trim()) {
      showToast('请输入账号和密码')
      return
    }

    if (captchaEnabled.value && !formState.code.trim()) {
      showToast('请输入验证码')
      return
    }

    loading.value = true

    try {
      const loginPayload: LoginPayload = {
        username: formState.username.trim(),
        password: formState.password
      }

      if (captchaEnabled.value) {
        loginPayload.code = formState.code.trim()
        loginPayload.uuid = formState.uuid
      }

      await authStore.signIn(loginPayload)

      uni.showToast({
        title: '登录成功',
        icon: 'success'
      })

      redirectAfterLogin(redirectUrl.value)
    } catch (error) {
      const message = error instanceof Error ? error.message : '登录失败'
      diagnostics.lastError = message
      showToast(message)
      await loadCaptcha()
    } finally {
      loading.value = false
    }
  }

  const goToRegister = () => {
    uni.navigateTo({
      url: buildPageUrl('/pages/register/index', {
        redirect: redirectUrl.value
      })
    })
  }

  const togglePasswordVisibility = () => {
    showPassword.value = !showPassword.value
  }

  onLoad((query) => {
    const pageQuery = query || {}

    if (typeof pageQuery.username === 'string' && pageQuery.username.trim().length > 0) {
      formState.username = pageQuery.username.trim()
    }

    if (typeof pageQuery.redirect === 'string' && pageQuery.redirect.length > 0) {
      redirectUrl.value = resolveRedirectUrl(pageQuery.redirect)
    }
  })

  onShow(async () => {
    authStore.bootstrap(true)
    writeDiagnosticLog(LOGIN_NAV_LOG_PREFIX, 'onShow', {
      isLoggedIn: authStore.isLoggedIn,
      redirect: redirectUrl.value
    })

    if (authStore.isLoggedIn) {
      writeDiagnosticLog(LOGIN_NAV_LOG_PREFIX, 'already logged in, redirecting', {
        redirect: redirectUrl.value
      })
      setTimeout(() => {
        redirectAfterLogin(redirectUrl.value)
      }, 0)
      return
    }

    resolveAppPlusDiagnostics(diagnostics)
    await loadCaptcha()
  })

  return {
    loading,
    captchaEnabled,
    captchaImage,
    formState,
    redirectUrl,
    showPassword,
    diagnostics,
    loadCaptcha,
    submit,
    goToRegister,
    togglePasswordVisibility
  }
}
