import { ElMessage } from '@/utils/element-message'
import { onBeforeUnmount, onMounted, ref } from "vue";
import { getSocialAuthorize, socialLogin } from "@/api/login";
import { setRefreshToken, setToken } from "@/utils/auth";
import {
  isAllowedSocialOrigin as isAllowedSocialMessageOrigin,
  isSocialMessageType,
  parseSocialAllowedOrigins,
  shouldCancelSocialPopup,
  SOCIAL_AUTH_SUCCESS,
  SOCIAL_LOGIN_SUCCESS,
} from "@/views/login/socialLoginSupport";

export function useSocialLogin({ userStore, router }) {
  const socialLoading = ref(false);
  const socialFinalizing = ref(false);
  const socialPending = ref(null);
  const socialAllowedOrigins = parseSocialAllowedOrigins(
    import.meta.env.VITE_SOCIAL_ALLOWED_ORIGINS,
  );

  let socialPopup = null;
  let socialPopupWatchTimer = null;

  function clearSocialWatcher() {
    if (!socialPopupWatchTimer) {
      return;
    }
    clearInterval(socialPopupWatchTimer);
    socialPopupWatchTimer = null;
  }

  function closeSocialPopup() {
    if (socialPopup && !socialPopup.closed) {
      socialPopup.close();
    }
    socialPopup = null;
  }

  function resetSocialFlow() {
    socialPending.value = null;
    socialLoading.value = false;
    socialFinalizing.value = false;
  }

  function openCenteredPopup(url, title = "Social Login", width = 520, height = 680) {
    const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
    const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
    const features = [
      `width=${Math.floor(width)}`,
      `height=${Math.floor(height)}`,
      `left=${Math.floor(left)}`,
      `top=${Math.floor(top)}`,
      "popup=yes",
      "noopener=no",
      "noreferrer=no",
    ].join(",");
    return window.open(url, title, features);
  }

  async function applySocialSession(session) {
    setToken(session.token);
    userStore.token = session.token;
    if (session.refreshToken) {
      setRefreshToken(session.refreshToken);
      userStore.refreshToken = session.refreshToken;
    }
    await userStore.getInfo();
    resetSocialFlow();
    ElMessage.success("第三方登录成功");
    await router.push({ path: "/" });
  }

  function startPopupWatcher() {
    clearSocialWatcher();
    socialPopupWatchTimer = setInterval(() => {
      if (!socialPopup || !socialPopup.closed) {
        return;
      }
      clearSocialWatcher();
      if (
        !shouldCancelSocialPopup({
          hasPending: !!socialPending.value,
          isFinalizing: socialFinalizing.value,
        })
      ) {
        socialPopup = null;
        return;
      }
      resetSocialFlow();
      ElMessage.warning("已取消第三方登录");
    }, 350);
  }

  async function handleSocialSignIn(provider) {
    if (socialLoading.value) {
      return;
    }
    socialLoading.value = true;
    socialFinalizing.value = false;

    try {
      const { authorizeUrl, state } = await getSocialAuthorize(provider, window.location.origin);
      if (!authorizeUrl || !state) {
        throw new Error("授权信息不完整");
      }

      const popupUrl = /^https?:\/\//i.test(authorizeUrl)
        ? authorizeUrl
        : `${import.meta.env.VITE_APP_BASE_API}${authorizeUrl}`;
      socialPopup = openCenteredPopup(popupUrl, `Social-${provider}`);
      if (!socialPopup) {
        throw new Error("浏览器拦截了第三方登录弹窗，请允许弹窗后重试");
      }

      socialPending.value = {
        provider,
        state,
        startedAt: Date.now(),
      };
      startPopupWatcher();
    } catch (error) {
      resetSocialFlow();
      ElMessage.error(error?.message || "第三方登录初始化失败");
    }
  }

  async function onSocialMessage(event) {
    if (!isAllowedSocialMessageOrigin(event.origin, socialAllowedOrigins, window.location.origin)) {
      return;
    }

    const data = event.data || {};
    if (!isSocialMessageType(data.type)) {
      return;
    }

    socialFinalizing.value = true;
    clearSocialWatcher();

    if (data.type === SOCIAL_LOGIN_SUCCESS) {
      if (!data.token) {
        socialFinalizing.value = false;
        return;
      }

      try {
        await applySocialSession(data);
      } catch (error) {
        resetSocialFlow();
        ElMessage.error(error?.message || "第三方登录失败");
      } finally {
        closeSocialPopup();
      }
      return;
    }

    if (data.type !== SOCIAL_AUTH_SUCCESS) {
      return;
    }

    if (!socialPending.value) {
      socialFinalizing.value = false;
      return;
    }

    if (data.state !== socialPending.value.state) {
      resetSocialFlow();
      ElMessage.error("第三方登录状态校验失败，请重试");
      return;
    }

    try {
      const session = await socialLogin({
        provider: data.provider || socialPending.value.provider,
        code: data.code,
        state: data.state,
        authCodePayload: "",
      });
      await applySocialSession(session);
    } catch (error) {
      resetSocialFlow();
      ElMessage.error(error?.message || "第三方登录失败");
    } finally {
      closeSocialPopup();
    }
  }

  onMounted(() => {
    window.addEventListener("message", onSocialMessage);
  });

  onBeforeUnmount(() => {
    window.removeEventListener("message", onSocialMessage);
    clearSocialWatcher();
    closeSocialPopup();
  });

  return {
    socialLoading,
    handleSocialSignIn,
  };
}
