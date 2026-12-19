<script setup lang="ts">
import AppMaskIcon from '../../components/icon/AppMaskIcon.vue'
import AuthFieldIcon from '../auth/_components/AuthFieldIcon.vue'
import { appBrandLogo, appBrandName, appBrandNameEn } from '../../utils/brand'
import { buildPageUrl } from '../../utils/auth'
import { loginHeroLocalImage } from '../../utils/media/localGallery'
import { SUPPORT_PAGE_ROUTES } from '../../utils/pageRoutes'
import { useLoginPage } from './useLoginPage'

const {
  loading,
  captchaEnabled,
  captchaImage,
  formState,
  showPassword,
  loadCaptcha,
  submit,
  goToRegister,
  togglePasswordVisibility
} = useLoginPage()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
const loginConnectIconSrc = {
  account: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 10v4M11 8v8M15 6v12M18 9c1.7 0 3 1.3 3 3s-1.3 3-3 3" stroke-width="1.8" stroke-linecap="round"/><path d="M4 10c1.1 0 2 .9 2 2s-.9 2-2 2" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  wechat: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 4a8 8 0 0 0-8 8M12 8a4 4 0 0 0-4 4M12 12h.01M12 4a8 8 0 0 1 8 8M12 8a4 4 0 0 1 4 4" stroke-width="1.8" stroke-linecap="round"/></svg>`)
}

const openForgotPassword = () => {
  uni.navigateTo({
    url: buildPageUrl(SUPPORT_PAGE_ROUTES.center, {
      mode: 'recover',
      username: formState.username.trim()
    })
  })
}
</script>

<template>
  <view class="login-page">
    <view class="login-hero">
      <view class="login-hero__court-lines" />
      <view class="login-hero__orb" />
      <view class="login-hero__fade" />

      <view class="login-hero__content">
        <view class="login-hero__brand-lockup">
          <view class="login-hero__logo-shell">
            <image class="login-hero__logo" :src="appBrandLogo" mode="aspectFit" />
          </view>

          <view class="login-hero__brand-copy">
            <text class="login-hero__app-name">{{ appBrandName }}</text>
            <text class="login-hero__brand-sub">{{ appBrandNameEn }}</text>
            <text class="login-hero__tagline">篮球智能训练与社区</text>
          </view>
        </view>
      </view>

      <image
        class="login-hero__athlete"
        :src="loginHeroLocalImage"
        mode="aspectFill"
      />
    </view>

    <view class="login-panel">
      <view class="login-heading">
        <text class="login-heading__eyebrow">欢迎回来</text>
        <text class="login-heading__title">登录你的训练账户</text>
      </view>

      <view class="login-form" :class="{ 'login-form--no-captcha': !captchaEnabled }">
        <view class="login-section">
          <text class="login-label">账号</text>
          <view class="login-field">
            <view class="login-field__prefix">
              <AuthFieldIcon name="user" />
            </view>
            <input v-model.trim="formState.username" class="login-field__input" placeholder="请输入账号或手机号" />
          </view>
        </view>

        <view class="login-section">
          <text class="login-label">密码</text>
          <view class="login-field">
            <view class="login-field__prefix">
              <AuthFieldIcon name="lock" />
            </view>
            <input
              v-model="formState.password"
              :password="!showPassword"
              class="login-field__input"
              placeholder="请输入登录密码"
            />
            <view class="login-field__suffix" @tap="togglePasswordVisibility">
              <AuthFieldIcon :name="showPassword ? 'eye-off' : 'eye'" />
            </view>
          </view>
        </view>

        <view v-if="captchaEnabled" class="login-section">
          <text class="login-label">验证码</text>
          <view class="login-captcha">
            <view class="login-field login-field--captcha">
              <view class="login-field__prefix">
                <AuthFieldIcon name="captcha" />
              </view>
              <input v-model.trim="formState.code" class="login-field__input" placeholder="请输入验证码" />
            </view>
            <image
              v-if="captchaImage"
              class="login-captcha__image"
              :src="captchaImage"
              mode="aspectFit"
              @tap="loadCaptcha"
            />
          </view>
        </view>

        <view class="login-forgot">
          <text class="login-forgot__link" @tap="openForgotPassword">忘记密码？</text>
        </view>
      </view>

      <view class="login-actions">
        <button class="login-submit" hover-class="none" :loading="loading" @tap="submit">
          <text class="login-submit__text">进入球场</text>
          <text class="login-submit__arrow">→</text>
        </button>

        <view class="login-divider">
          <view class="login-divider__line" />
          <text class="login-divider__text">其他登录方式</text>
          <view class="login-divider__line" />
        </view>

        <view class="login-connect">
          <view class="login-connect__button">
            <AppMaskIcon class="login-connect__glyph" :src="loginConnectIconSrc.account" />
          </view>
          <view class="login-connect__button">
            <AppMaskIcon class="login-connect__glyph" :src="loginConnectIconSrc.wechat" />
          </view>
        </view>

        <view class="login-footer">
          <text class="login-footer__text">还没有账号？</text>
          <text class="login-footer__link" @tap="goToRegister">立即注册</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
