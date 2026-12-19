<template>
  <div class="login-container">
    <LoginLanding
      v-if="showLanding"
      @get-started="handleGetStarted"
    />
    <LoginAuthPanel
      v-else
      :is-register="isRegister"
      :login-form="loginForm"
      :register-form="registerForm"
      :login-rules="loginRules"
      :register-rules="registerRules"
      :captcha-enabled="captchaEnabled"
      :captcha-loading="captchaLoading"
      :auth-status="authStatus"
      :auth-error="authError"
      :code-url="codeUrl"
      :loading="loading"
      :social-loading="socialLoading"
      @update:is-register="isRegister = $event"
      @back="backToLanding"
      @login="handleLogin"
      @register="handleRegister"
      @refresh-code="getCode"
      @social-sign-in="handleSocialSignIn"
      @dismiss-feedback="dismissFeedback"
    />
    <CookieNotice />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from "vue";
import LoginAuthPanel from "@/views/login/components/LoginAuthPanel.vue";
import LoginLanding from "@/views/login/components/LoginLanding.vue";
import CookieNotice from "@/views/login/components/auth/CookieNotice.vue";
import { useLoginPage } from "@/views/login/composables/useLoginPage";

const {
  isRegister,
  showLanding,
  loading,
  captchaEnabled,
  captchaLoading,
  authStatus,
  authError,
  codeUrl,
  socialLoading,
  loginForm,
  registerForm,
  loginRules,
  registerRules,
  backToLanding,
  handleGetStarted,
  handleLogin,
  handleRegister,
  getCode,
  handleSocialSignIn,
  dismissFeedback,
} = useLoginPage();

function toggleLoginRouteClass(active) {
  const method = active ? "add" : "remove";
  document.documentElement?.classList?.[method]("route-login");
  document.body?.classList?.[method]("route-login");
  document.getElementById("app")?.classList?.[method]("route-login");
}

onMounted(() => {
  toggleLoginRouteClass(true);
});

onBeforeUnmount(() => {
  toggleLoginRouteClass(false);
});
</script>

<style lang="scss" src="./login/styles/base.scss"></style>
<style lang="scss" src="./login/styles/landing-hero.scss"></style>
<style lang="scss" src="./login/styles/landing-nav.scss"></style>
<style lang="scss" src="./login/styles/landing.scss"></style>
<style lang="scss" src="./login/styles/landing-preview.scss"></style>
<style lang="scss" src="./login/styles/auth/index.scss"></style>
<style lang="scss" src="./login/styles/theme.scss"></style>
