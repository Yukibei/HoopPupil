<template>
  <div class="auth-screen">
    <div class="auth-bg"></div>
    <LightRays class="auth-rays" rays-origin="top-center" rays-color="#ffffff"
      :rays-speed="0.84" :light-spread="0.3" :ray-length="3.95" :follow-mouse="true"
      :mouse-influence="0.052" :noise-amount="0" :distortion="0.01" :pulsating="false"
      :fade-distance="1.34" :saturation="0.42" />
    <div class="auth-mask"></div>

    <button type="button" class="auth-brandbar" :disabled="busy"
      aria-label="返回智瞳篮途预览页" @click="emit('back')">
      <img src="/logo.png" alt="" />
      <span>智瞳篮途</span>
    </button>

    <main class="auth-center">
      <fieldset ref="content" class="auth-content" :disabled="busy" :aria-busy="busy">

        <header :key="`${isRegister}-${step}`" class="auth-heading">
          <h1>{{ title }}</h1>
          <p>{{ subtitle }}</p>
          <div v-if="step === 'account'" class="auth-start-options">
            <LoginSocialButtons :social-loading="socialLoading" :disabled="busy"
              @social-sign-in="emit('social-sign-in', $event)" />
            <div class="auth-divider"><span></span><span>或使用账号{{ isRegister ? '注册' : '登录' }}</span><span></span></div>
          </div>
        </header>

        <el-form :key="isRegister ? 'register' : 'login'" ref="form" :model="model" :rules="rules"
          :show-message="false" :validate-on-rule-change="false" class="auth-step-form" @submit.prevent="advance">

          <el-form-item v-show="step === 'account' || step === 'password'" v-slot="{ error }" prop="username">
            <AuthGlassField id="auth-account" ref="account" v-model="model.username" name="username"
              label="账号" :icon="User" autocomplete="username" :maxlength="isRegister ? 20 : undefined"
              :floating-label="step === 'password'" :invalid="!!error"
              :describedby="error ? 'auth-account-error' : undefined" @continue="advance">
              <template v-if="step === 'account' && canContinue" #suffix>
                <AuthGlassButton size="icon" aria-label="继续输入密码" :disabled="busy" @click="advance">
                  <Right aria-hidden="true" />
                </AuthGlassButton>
              </template>
            </AuthGlassField>
            <p v-if="error" id="auth-account-error" class="auth-field-error" role="alert">{{ error }}</p>
          </el-form-item>

          <el-form-item v-show="step === 'password'" v-slot="{ error }" prop="password">
            <AuthGlassField id="auth-password" ref="password" v-model="model.password" name="password"
              label="密码" type="password" :autocomplete="isRegister ? 'new-password' : 'current-password'"
              :maxlength="isRegister ? 20 : undefined" floating-label :invalid="!!error"
              :describedby="error ? 'auth-password-error' : undefined" @continue="advance">
              <template v-if="canContinue" #suffix>
                <AuthGlassButton size="icon" :aria-label="isRegister ? '继续确认密码' : '继续登录'"
                  :disabled="busy" @click="advance"><Right aria-hidden="true" /></AuthGlassButton>
              </template>
            </AuthGlassField>
            <p v-if="error" id="auth-password-error" class="auth-field-error" role="alert">{{ error }}</p>
          </el-form-item>

          <el-form-item v-if="isRegister" v-show="step === 'confirm'" v-slot="{ error }" prop="confirmPassword">
            <AuthGlassField id="auth-confirm" ref="confirm" v-model="model.confirmPassword" name="confirmPassword"
              label="确认密码" type="password" autocomplete="new-password" :maxlength="20"
              floating-label :invalid="!!error"
              :describedby="error ? 'auth-confirm-error' : undefined" @continue="advance">
              <template v-if="canContinue" #suffix>
                <AuthGlassButton size="icon" aria-label="确认并继续" :disabled="busy" @click="advance">
                  <Right aria-hidden="true" />
                </AuthGlassButton>
              </template>
            </AuthGlassField>
            <p v-if="error" id="auth-confirm-error" class="auth-field-error" role="alert">{{ error }}</p>
          </el-form-item>

          <el-form-item v-if="captchaEnabled" v-show="step === 'captcha'" v-slot="{ error }" prop="code">
            <div class="auth-captcha-row">
              <AuthGlassField id="auth-captcha" ref="captcha" v-model="model.code" name="code"
                label="验证码" :icon="Key" autocomplete="off" floating-label :invalid="!!error"
                :describedby="error ? 'auth-captcha-error' : undefined" @continue="advance">
                <template v-if="canContinue" #suffix>
                  <AuthGlassButton size="icon" :aria-label="isRegister ? '创建账号' : '登录平台'"
                    :disabled="busy || captchaLoading || !codeUrl" @click="advance">
                    <Right aria-hidden="true" />
                  </AuthGlassButton>
                </template>
              </AuthGlassField>
              <button type="button" class="auth-captcha-image" :disabled="busy || captchaLoading"
                aria-label="刷新图形验证码" @click="emit('refresh-code')">
                <img v-if="codeUrl && !captchaLoading" :src="codeUrl" alt="图形验证码" />
                <span v-else>{{ captchaLoading ? '加载中…' : '获取验证码' }}</span>
              </button>
            </div>
            <p v-if="error" id="auth-captcha-error" class="auth-field-error" role="alert">{{ error }}</p>
          </el-form-item>

          <p v-if="stepError" class="auth-field-error" role="alert">{{ stepError }}</p>
        </el-form>

        <div class="auth-actions">
          <AuthGlassButton v-if="step !== 'account'" class="auth-step-back"
            :disabled="busy" @click="goBack">
            <Back aria-hidden="true" />返回上一步
          </AuthGlassButton>
          <p class="auth-mode-switch">
            {{ isRegister ? '已有账号？' : '还没有账号？' }}
            <button type="button" :disabled="busy" @click="emit('update:is-register', !isRegister)">
              {{ isRegister ? '去登录' : '创建账号' }}
            </button>
          </p>
        </div>
      </fieldset>
    </main>
    <footer class="auth-footer">HOOP PUPIL · 让每一次训练都有迹可循</footer>
    <AuthFeedback :status="authStatus" :error="authError" :is-register="isRegister"
      @dismiss="emit('dismiss-feedback')" />
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useAuthMotion } from "../composables/useAuthMotion";
import { Back, Key, Right, User } from "@element-plus/icons-vue";
import LightRays from "@/components/effects/LightRays.vue";
import LoginSocialButtons from "./LoginSocialButtons.vue";
import AuthGlassButton from "./auth/AuthGlassButton.vue";
import AuthGlassField from "./auth/AuthGlassField.vue";
import AuthFeedback from "./auth/AuthFeedback.vue";
import { useAuthSteps } from "../composables/useAuthSteps";

const content = ref(null);
const props = defineProps({
  isRegister: { type: Boolean, default: false },
  loginForm: { type: Object, required: true },
  registerForm: { type: Object, required: true },
  loginRules: { type: Object, required: true },
  registerRules: { type: Object, required: true },
  captchaEnabled: { type: Boolean, default: true },
  captchaLoading: { type: Boolean, default: false },
  codeUrl: { type: String, default: "" },
  loading: { type: Boolean, default: false },
  socialLoading: { type: Boolean, default: false },
  authStatus: { type: String, default: "idle" },
  authError: { type: String, default: "" },
});
const emit = defineEmits(["update:is-register", "back", "login", "register", "refresh-code", "social-sign-in", "dismiss-feedback"]);
const { step, form, account, password, confirm, captcha, model, rules, busy, canContinue,
  title, subtitle, stepError, advance, goBack, focusCurrent } = useAuthSteps(props, event => emit(event));
useAuthMotion(content, step, () => props.isRegister, focusCurrent);
</script>
