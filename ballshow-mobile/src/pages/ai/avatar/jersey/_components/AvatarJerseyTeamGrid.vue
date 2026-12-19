<script setup lang="ts">
import { ref } from 'vue'
import type { AvatarJerseyTeamOption } from '../avatar-jersey-directory.js'

defineProps<{
  teamOptions: AvatarJerseyTeamOption[]
  selectedTeamId: string
}>()

defineEmits<{
  (event: 'select', teamId: string): void
}>()

const failedTeamLogoIds = ref<Record<string, boolean>>({})

const isLogoAvailable = (teamId: string, logoUrl: string) => Boolean(logoUrl) && !failedTeamLogoIds.value[teamId]

const markLogoFailed = (teamId: string) => {
  if (!teamId || failedTeamLogoIds.value[teamId]) {
    return
  }

  failedTeamLogoIds.value = {
    ...failedTeamLogoIds.value,
    [teamId]: true
  }
}

const resolveTeamMonogram = (teamName: string) => {
  const normalizedTeamName = teamName.replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, '')
  return (normalizedTeamName.slice(0, 2) || '队').toUpperCase()
}
</script>

<template>
  <scroll-view class="team-strip" scroll-x enhanced show-scrollbar="false">
    <view class="team-strip__track">
      <view
        v-for="item in teamOptions"
        :key="item.teamId"
        class="team-card"
        :class="{ 'team-card--active': item.teamId === selectedTeamId }"
        @tap="$emit('select', item.teamId)"
      >
        <view class="team-card__logo-shell">
          <image
            v-if="isLogoAvailable(item.teamId, item.logoUrl)"
            class="team-card__logo"
            :src="item.logoUrl"
            mode="aspectFit"
            @error="markLogoFailed(item.teamId)"
          />
          <text v-else class="team-card__logo-fallback">{{ resolveTeamMonogram(item.teamName) }}</text>
        </view>

        <view class="team-card__copy">
          <text class="team-card__title">{{ item.teamName }}</text>
          <text class="team-card__desc">{{ item.badgeText }}</text>
          <text class="team-card__meta">{{ item.numberPresets.join(' / ') }}</text>
        </view>
      </view>
    </view>
  </scroll-view>
</template>

<style scoped lang="scss">
@use '../../../../_components/mobile-ios.scss' as ios;

.team-strip {
  width: 100%;
  white-space: nowrap;
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.team-strip :deep(::-webkit-scrollbar),
.team-strip::-webkit-scrollbar,
.team-strip :deep(.uni-scroll-view::-webkit-scrollbar),
.team-strip :deep(.uni-scroll-view-content::-webkit-scrollbar) {
  display: none;
  width: 0;
  height: 0;
  background: transparent;
}

.team-strip__track {
  display: inline-flex;
  gap: 16rpx;
  padding-bottom: 4rpx;
}

.team-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 28rpx);

  display: flex;
  align-items: center;
  gap: 18rpx;
  width: 280rpx;
  min-height: 136rpx;
  padding: 22rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
  box-sizing: border-box;
}

.team-card--active {
  border-color: rgba(52, 120, 246, 0.18);
  background: var(--surface-card-tint, rgba(52, 120, 246, 0.08));
  box-shadow: 0 12rpx 28rpx rgba(52, 120, 246, 0.08);
}

.team-card__logo-shell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 88rpx;
  height: 88rpx;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.86);
  flex: none;
}

.team-card__logo {
  width: 60rpx;
  height: 60rpx;
}

.team-card__logo-fallback {
  @include ios.heading(26rpx);

  color: #1d4ed8;
  letter-spacing: 2rpx;
}

.team-card__copy {
  min-width: 0;
}

.team-card__title,
.team-card__desc,
.team-card__meta {
  display: block;
}

.team-card__title {
  @include ios.heading(28rpx);
}

.team-card__desc,
.team-card__meta {
  margin-top: 8rpx;
  @include ios.body(22rpx);
}

.team-card__desc {
  color: var(--shell-text-body, #475569);
}

.team-card__meta {
  color: var(--shell-text-muted, #6b7280);
}
</style>
