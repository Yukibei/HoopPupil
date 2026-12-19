import { ElMessage } from "@/utils/element-message";
import { ref } from "vue";
import { useRouter } from "vue-router";
import { getCodeImg, register as registerApi } from "@/api/login";
import useUserStore from "@/store/modules/user";
import { getToken } from "@/utils/auth";
import { getRememberedUsername, rememberUsernameAfterLogin } from "@/utils/account-preference";
import { createLoginRules } from "@/views/login/login.config";
import { useSocialLogin } from "@/views/login/composables/useSocialLogin";

export function useLoginPage() {
  const userStore = useUserStore();
  const router = useRouter();
  const isRegister = ref(false);
  const showLanding = ref(true);
  const loading = ref(false);
  const captchaLoading = ref(false);
  const captchaEnabled = ref(true);
  const codeUrl = ref("");
  const authStatus = ref("idle");
  const authError = ref("");

  const loginForm = ref({ username: "", password: "", code: "", uuid: "" });
  const registerForm = ref({ username: "", password: "", confirmPassword: "", code: "", uuid: "" });
  const { loginRules, registerRules } = createLoginRules(registerForm);
  const { socialLoading, handleSocialSignIn } = useSocialLogin({ userStore, router });

  async function getCode() {
    captchaLoading.value = true;
    try {
      const res = await getCodeImg();
      const data = res && typeof res === "object" ? res : {};
      captchaEnabled.value = data.captchaEnabled === undefined ? true : !!data.captchaEnabled;
      codeUrl.value = captchaEnabled.value && data.img
        ? (data.img.startsWith("data:") ? data.img : `data:image/gif;base64,${data.img}`)
        : "";
      loginForm.value.uuid = data.uuid || "";
      registerForm.value.uuid = data.uuid || "";
    } catch {
      captchaEnabled.value = true;
      codeUrl.value = "";
      ElMessage.warning("验证码加载失败，请点击图形区域重试");
    } finally {
      captchaLoading.value = false;
    }
  }

  function loadRememberedLogin() {
    loginForm.value.username = getRememberedUsername();
  }

  function enterLogin() { showLanding.value = false; }
  function backToLanding() { showLanding.value = true; }
  async function handleGetStarted() {
    if (getToken()) {
      await router.push({ path: "/" });
      return;
    }
    isRegister.value = false;
    enterLogin();
  }

  async function handleLogin() {
    loading.value = true;
    authStatus.value = "loading";
    authError.value = "";
    try {
      await userStore.login(loginForm.value);
      rememberUsernameAfterLogin(loginForm.value.username);
      await router.push({ path: "/" });
    } catch (error) {
      authError.value = error?.message || "账号或密码不正确，请检查后重试";
      authStatus.value = "error";
      if (captchaEnabled.value) await getCode();
    } finally {
      loading.value = false;
      if (authStatus.value === "loading") authStatus.value = "idle";
    }
  }

  async function handleRegister() {
    loading.value = true;
    authStatus.value = "loading";
    authError.value = "";
    try {
      await registerApi(registerForm.value);
      authStatus.value = "success";
      if (captchaEnabled.value) await getCode();
    } catch (error) {
      authError.value = error?.message || "注册未完成，请检查信息后重试";
      authStatus.value = "error";
      if (captchaEnabled.value) await getCode();
    } finally {
      loading.value = false;
      if (authStatus.value === "loading") authStatus.value = "idle";
    }
  }

  function dismissFeedback() {
    const wasSuccess = authStatus.value === "success";
    authStatus.value = "idle";
    authError.value = "";
    if (wasSuccess) {
      isRegister.value = false;
      loginForm.value.username = registerForm.value.username;
      loginForm.value.password = "";
      loginForm.value.code = "";
    }
  }

  getCode();
  loadRememberedLogin();

  return {
    isRegister, showLanding, loading, captchaLoading, captchaEnabled, codeUrl,
    authStatus, authError, socialLoading, loginForm, registerForm, loginRules,
    registerRules, backToLanding, handleGetStarted, handleLogin, handleRegister,
    getCode, handleSocialSignIn, dismissFeedback,
  };
}
