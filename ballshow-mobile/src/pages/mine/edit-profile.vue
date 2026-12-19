<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileAccountShell from '../_components/shells/MobileAccountShell.vue'
import MobileSubpageIntroCard from '../_components/shells/MobileSubpageIntroCard.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import { useAuthStore } from '../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import MineCenterIcon from './_components/MineCenterIcon.vue'
import { useEditProfilePage } from '../../hooks/mine'

type IdentityRole = 'player' | 'analyst' | 'collector'
type CourtPosition = 'G' | 'F' | 'C'
type PlayStyle = 'shooter' | 'driver' | 'playmaker' | 'finisher'

const roleOptions: Array<{ label: string; value: IdentityRole }> = [
  { label: '实战派', value: 'player' },
  { label: '数据控', value: 'analyst' },
  { label: '收藏家', value: 'collector' }
]
const positionOptions: Array<{ label: string; value: CourtPosition }> = [
  { label: 'G 后卫', value: 'G' },
  { label: 'F 前锋', value: 'F' },
  { label: 'C 中锋', value: 'C' }
]
const styleOptions: Array<{ label: string; value: PlayStyle }> = [
  { label: '投篮手', value: 'shooter' },
  { label: '突破手', value: 'driver' },
  { label: '组织者', value: 'playmaker' },
  { label: '终结者', value: 'finisher' }
]

const authStore = useAuthStore()
const {
  loading, submitting, uploadingAvatar, errorMessage,
  avatarUrl, formState, sexOptions, loadProfile, chooseAvatar, submitProfile
} = useEditProfilePage()

const identityDraft = reactive({ bio: '', role: 'player' as IdentityRole, position: 'F' as CourtPosition, style: 'shooter' as PlayStyle })
const isLoggedIn = computed(() => authStore.isLoggedIn)
const avatarInitial = computed(() => formState.nickName.trim().slice(0, 1) || '我')
const avatarLoadFailed = ref(false)
const displayAvatarUrl = computed(() => {
  if (avatarLoadFailed.value) {
    return ''
  }
  return resolveDisplayImageUrl(avatarUrl.value, '')
})
const selectedRoleLabel = computed(() => roleOptions.find((item) => item.value === identityDraft.role)?.label || '实战派')
const selectedStyleLabel = computed(() => styleOptions.find((item) => item.value === identityDraft.style)?.label || '投篮手')
const profileCompletion = computed(() => [avatarUrl.value, formState.nickName.trim(), formState.phonenumber.trim(), formState.email.trim()].filter(Boolean).length)
const introSignals = computed(() => (
  isLoggedIn.value
    ? [
        { label: '完成度', value: `${profileCompletion.value}/4` },
        { label: '身份', value: selectedRoleLabel.value },
        { label: '风格', value: selectedStyleLabel.value }
      ]
    : [
        { label: '头像', value: '待设置' },
        { label: '昵称', value: '待设置' },
        { label: '资料', value: '登录后编辑' }
      ]
))

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })

watch(
  () => avatarUrl.value,
  () => {
    avatarLoadFailed.value = false
  }
)

onShow(async () => { authStore.bootstrap(); await loadProfile() })
onPullDownRefresh(async () => { await loadProfile(); uni.stopPullDownRefresh() })
</script>

<template>
  <MobileAccountShell class="edit-profile-shell" title="编辑资料" variant="settings">
    <MobileSubpageIntroCard
      eyebrow="资料卡"
      title="先把对外展示信息整理清楚"
      :description="isLoggedIn ? '头像、昵称和联系方式会直接影响个人页和互动场景里的第一印象。' : '登录后可编辑头像、昵称和球场身份。'"
      :stats="introSignals"
    />

    <!-- 未登录 -->
    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard title="登录后编辑资料" message="登录后可设置头像、昵称和篮球身份" button-text="去登录" @action="openLogin" />
    </view>

    <view v-else-if="loading" class="state-wrap">
      <MobileStateCard message="资料加载中..." />
    </view>

    <view v-else-if="errorMessage" class="state-wrap">
      <MobileStateCard title="加载失败" :message="errorMessage" tone="error" button-text="重试" @action="loadProfile" />
    </view>

    <template v-else>
      <!-- 头像 -->
      <view class="avatar-section" @tap="chooseAvatar">
        <view class="avatar-ring">
          <image v-if="displayAvatarUrl" class="avatar-img" :src="displayAvatarUrl" mode="aspectFill" @error="avatarLoadFailed = true" />
          <view v-else class="avatar-img avatar-img--empty">
            <text class="avatar-initial">{{ avatarInitial }}</text>
          </view>
          <view class="avatar-camera">
            <MineCenterIcon name="camera" />
          </view>
        </view>
        <text class="avatar-hint">{{ uploadingAvatar ? '上传中...' : '点击更换头像' }}</text>
      </view>

      <!-- 基本信息 -->
      <text class="group-label">基本信息</text>
      <view class="form-card">
        <view class="form-row">
          <text class="form-label">昵称</text>
          <input v-model.trim="formState.nickName" class="form-input" placeholder="输入昵称" />
        </view>
        <view class="form-row">
          <text class="form-label">简介</text>
          <textarea v-model.trim="identityDraft.bio" class="form-textarea" auto-height maxlength="80" placeholder="写下你的球场风格" />
        </view>
      </view>

      <!-- 篮球身份 -->
      <text class="group-label">篮球身份</text>
      <view class="form-card">
        <view class="form-row form-row--chips">
          <text class="form-label">身份</text>
          <view class="chip-row">
            <text v-for="item in roleOptions" :key="item.value" class="chip" :class="{ 'chip--active': identityDraft.role === item.value }" @tap="identityDraft.role = item.value">{{ item.label }}</text>
          </view>
        </view>
        <view class="form-row form-row--chips">
          <text class="form-label">位置</text>
          <view class="chip-row">
            <text v-for="item in positionOptions" :key="item.value" class="chip" :class="{ 'chip--active': identityDraft.position === item.value }" @tap="identityDraft.position = item.value">{{ item.label }}</text>
          </view>
        </view>
        <view class="form-row form-row--chips">
          <text class="form-label">风格</text>
          <view class="chip-row">
            <text v-for="item in styleOptions" :key="item.value" class="chip" :class="{ 'chip--active': identityDraft.style === item.value }" @tap="identityDraft.style = item.value">{{ item.label }}</text>
          </view>
        </view>
        <view class="form-row form-row--chips">
          <text class="form-label">性别</text>
          <view class="chip-row">
            <text v-for="item in sexOptions" :key="item.value" class="chip" :class="{ 'chip--active': formState.sex === item.value }" @tap="formState.sex = item.value">{{ item.label }}</text>
          </view>
        </view>
      </view>

      <!-- 联系方式 -->
      <text class="group-label">联系方式</text>
      <view class="form-card">
        <view class="form-row">
          <text class="form-label">手机号</text>
          <input v-model.trim="formState.phonenumber" class="form-input" placeholder="输入手机号" />
        </view>
        <view class="form-row">
          <text class="form-label">邮箱</text>
          <input v-model.trim="formState.email" class="form-input" placeholder="输入邮箱" />
        </view>
      </view>

      <!-- 保存 -->
      <button class="save-btn" hover-class="none" :loading="submitting" @tap="submitProfile">保存修改</button>
    </template>
  </MobileAccountShell>
</template>

<style scoped lang="scss">
@use '../_components/shells/_shell-base.scss' as shell;

/* #ifdef APP-PLUS */
.edit-profile-shell :deep(.account-shell) {
  display: block;
  width: 100%;
  max-width: 100%;
  overflow-x: hidden;
}

.edit-profile-shell :deep(.account-shell__topbar) {
  padding-left: 24rpx;
  padding-right: calc(24rpx + var(--app-safe-topbar-right-offset));
}

.edit-profile-shell :deep(.account-shell__back) {
  margin-left: 0;
  transform: translateY(-6rpx);
  width: 72rpx;
  height: 72rpx;
}

.edit-profile-shell :deep(.account-shell__title) {
  transform: translateY(-6rpx);
}

.edit-profile-shell :deep(.account-shell__content) {
  padding-top: 96rpx;
}
/* #endif */

.state-wrap { margin-top: 20rpx; }
.avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 32rpx 0 8rpx;
}

.avatar-ring {
  position: relative;
  width: 160rpx;
  height: 160rpx;
}

.avatar-img {
  width: 100%;
  height: 100%;
  border-radius: 999rpx;
  background: rgba(241, 245, 249, 0.82);
}

.avatar-img--empty {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(8, 70, 237, 0.08), rgba(121, 223, 255, 0.1));
}

.avatar-initial {
  font-size: 48rpx;
  font-weight: 800;
  color: shell.$shell-accent;
}

.avatar-camera {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 48rpx;
  height: 48rpx;
  border-radius: 999rpx;
  background: shell.$shell-accent;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 12rpx rgba(8, 70, 237, 0.3);

  .avatar-camera :deep(.mine-center-icon) { width: 24rpx; height: 24rpx; color: #ffffff; }
}

.avatar-hint {
  margin-top: 12rpx;
  font-size: 22rpx;
  color: shell.$shell-text-muted;
}

.group-label {
  display: block;
  margin: 28rpx 8rpx 14rpx;
  font-size: 22rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
  color: shell.$shell-text-muted;
}

.form-card {
  @include shell.shell-card();
  overflow: hidden;
}

.form-row {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 20rpx 22rpx;

  & + & { border-top: 2rpx solid rgba(15, 23, 42, 0.04); }
}

.form-row--chips {
  flex-wrap: wrap;
}

.form-label {
  flex-shrink: 0;
  width: 80rpx;
  font-size: 26rpx;
  font-weight: 600;
  color: shell.$shell-text-strong;
}

.form-input {
  flex: 1;
  min-width: 0;
  height: 72rpx;
  font-size: 26rpx;
  color: shell.$shell-text-strong;
}

.form-textarea {
  flex: 1;
  min-width: 0;
  min-height: 72rpx;
  font-size: 26rpx;
  line-height: 1.6;
  color: shell.$shell-text-strong;
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  flex: 1;
}

.chip {
  @include shell.shell-chip();
  padding: 10rpx 20rpx;
}

.chip--active {
  @include shell.shell-chip-active();
}

.save-btn {
  @include shell.shell-button-primary();
  margin-top: 36rpx;
  width: 100%;
}
</style>
