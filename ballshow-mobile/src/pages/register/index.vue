<script setup lang="ts">
import { computed } from 'vue'
import AuthFieldIcon from '../auth/_components/AuthFieldIcon.vue'
import MineCenterIcon from '../mine/_components/MineCenterIcon.vue'
import { appBrandLogo, appBrandName, appBrandNameEn } from '../../utils/brand'
import { useRegisterPage } from './useRegisterPage'

const {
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
} = useRegisterPage()

/** 密码强度等级 0-4 */
const passwordStrength = computed(() => {
  const pwd = formState.password
  if (!pwd) return 0
  let score = 0
  if (pwd.length >= 5) score++
  if (pwd.length >= 8) score++
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score++
  return score
})

const strengthLabel = computed(() => {
  const labels = ['', '弱', '一般', '较强', '强']
  return labels[passwordStrength.value]
})

const strengthColor = computed(() => {
  const colors = ['', '#ef4444', '#f59e0b', '#3b82f6', '#10b981']
  return colors[passwordStrength.value]
})

/** 两次密码是否一致 */
const passwordMatch = computed(() => {
  if (!formState.confirmPassword) return null
  return formState.password === formState.confirmPassword
})

/** 协议勾选 */
const termsAccepted = computed(() => true)
</script>

<template>
  <view class="register-page">
    <view class="register-topbar">
      <view class="register-topbar__brand">
        <view class="register-topbar__logo-shell">
          <image class="register-topbar__logo" :src="appBrandLogo" mode="aspectFit" />
        </view>

        <view class="register-topbar__copy">
          <text class="register-topbar__wordmark">{{ appBrandName }}</text>
          <text class="register-topbar__submark">{{ appBrandNameEn }}</text>
        </view>
      </view>
      <view class="register-topbar__close" @tap="goToLogin">
        <MineCenterIcon name="plus" />
      </view>
    </view>

    <view class="register-hero">
      <view class="register-hero__watermark" />
      <view class="register-hero__content">
        <text class="register-hero__eyebrow">新成员</text>
        <text class="register-hero__title">训练场已</text>
        <text class="register-hero__title">为你就绪</text>
      </view>
    </view>

    <view class="register-panel">
      <view class="register-heading">
        <text class="register-heading__title">创建训练账号</text>
        <text class="register-heading__subtitle">填写信息后开始你的训练旅程</text>
      </view>

      <view class="register-form" :class="{ 'register-form--no-captcha': !captchaEnabled }">
        <view class="register-section">
          <text class="register-label">账号</text>
          <view class="auth-field">
            <view class="auth-field__prefix">
              <AuthFieldIcon name="user" />
            </view>
            <input
              v-model.trim="formState.username"
              class="auth-field__input"
              placeholder="请输入账号或手机号"
            />
          </view>
        </view>

        <view class="register-section">
          <text class="register-label">密码</text>
          <view class="auth-field">
            <view class="auth-field__prefix">
              <AuthFieldIcon name="lock" />
            </view>
            <input
              v-model="formState.password"
              :password="!showPassword"
              class="auth-field__input"
              placeholder="请设置登录密码"
            />
            <view class="auth-field__action" @tap="togglePasswordVisibility">
              <AuthFieldIcon :name="showPassword ? 'eye' : 'eye-off'" />
            </view>
          </view>

          <view v-if="formState.password" class="register-strength">
            <view class="register-strength__track">
              <view
                v-for="i in 4"
                :key="i"
                class="register-strength__bar"
                :class="{ 'register-strength__bar--active': i <= passwordStrength }"
                :style="i <= passwordStrength ? { background: strengthColor } : {}"
              />
            </view>
            <text
              v-if="strengthLabel"
              class="register-strength__label"
              :style="{ color: strengthColor }"
            >
              {{ strengthLabel === '强' ? '高强度' : strengthLabel }}
            </text>
          </view>
        </view>

        <view class="register-section">
          <text class="register-label">确认密码</text>
          <view class="auth-field" :class="{ 'auth-field--error': passwordMatch === false }">
            <view class="auth-field__prefix">
              <AuthFieldIcon name="shield" />
            </view>
            <input
              v-model="formState.confirmPassword"
              :password="!showConfirmPassword"
              class="auth-field__input"
              placeholder="请再次输入密码"
            />
            <view class="auth-field__action" @tap="toggleConfirmPasswordVisibility">
              <AuthFieldIcon :name="showConfirmPassword ? 'eye' : 'eye-off'" />
            </view>
          </view>
          <text v-if="passwordMatch === false" class="register-hint register-hint--error">两次密码不一致</text>
          <text v-else-if="passwordMatch === true" class="register-hint register-hint--success">密码一致</text>
        </view>

        <view v-if="captchaEnabled" class="register-section">
          <text class="register-label">安全验证</text>
          <view class="register-check-card">
            <view class="register-check-card__icon">
              <AuthFieldIcon name="shield" />
            </view>
            <view class="register-check-card__body">
              <text class="register-check-card__title">身份校验</text>
              <text class="register-check-card__desc">点击完成当前会话验证</text>
            </view>
            <view class="register-check-card__status" />
          </view>
          <view class="auth-captcha">
            <view class="auth-field auth-field--captcha">
              <view class="auth-field__prefix">
                <AuthFieldIcon name="captcha" />
              </view>
              <input
                v-model.trim="formState.code"
                class="auth-field__input"
                placeholder="请输入验证码"
              />
            </view>
            <image
              v-if="captchaImage"
              class="auth-captcha__image"
              :src="captchaImage"
              mode="aspectFit"
              @tap="loadCaptcha"
            />
          </view>
          <text class="auth-captcha__refresh" @tap="loadCaptcha">换一张验证码</text>
        </view>

        <view class="register-terms">
          <view class="register-terms__check" :class="{ 'register-terms__check--active': termsAccepted }">
            <text v-if="termsAccepted" class="register-terms__tick">&#10003;</text>
          </view>
          <text class="register-terms__text">
            注册即表示你同意
            <text class="register-terms__link">《用户协议》</text>
            与
            <text class="register-terms__link">《隐私政策》</text>
          </text>
        </view>

        <button class="auth-submit register-submit" hover-class="none" :loading="loading" @tap="submit">
          开始训练之旅
        </button>

        <view class="register-switch">
          <text class="register-switch__text">已有账号？</text>
          <text class="register-switch__link" @tap="goToLogin">立即登录</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped src="../auth/auth-form.scss" lang="scss"></style>
<style scoped src="./index.scss" lang="scss"></style>
