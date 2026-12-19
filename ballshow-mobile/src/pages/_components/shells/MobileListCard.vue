<script setup lang="ts">
/**
 * MobileListCard — 通用列表项卡片
 *
 * 统一所有列表页的项目卡片样式：固定信息区位、清晰操作链路
 */
withDefaults(defineProps<{
  title: string
  meta?: string
  description?: string
  coverUrl?: string
  coverPlaceholder?: string
  status?: string
  statusTone?: 'default' | 'success' | 'warning' | 'error'
  price?: string
  actionText?: string
}>(), {
  meta: '',
  description: '',
  coverUrl: '',
  coverPlaceholder: '',
  status: '',
  statusTone: 'default',
  price: '',
  actionText: ''
})

const emit = defineEmits<{
  tap: []
  action: []
}>()
</script>

<template>
  <view class="list-card" @tap="emit('tap')">
    <!-- 封面 -->
    <view v-if="coverUrl || coverPlaceholder" class="list-card__cover">
      <image v-if="coverUrl" class="list-card__cover-image" :src="coverUrl" mode="aspectFill" />
      <view v-else class="list-card__cover-placeholder">
        <text class="list-card__cover-text">{{ coverPlaceholder.slice(0, 1) }}</text>
      </view>
      <text v-if="status" class="list-card__status" :class="`list-card__status--${statusTone}`">
        {{ status }}
      </text>
    </view>

    <!-- 信息区 -->
    <view class="list-card__body">
      <view class="list-card__head">
        <text class="list-card__title">{{ title }}</text>
        <text v-if="price" class="list-card__price">{{ price }}</text>
      </view>

      <text v-if="meta" class="list-card__meta">{{ meta }}</text>
      <text v-if="description" class="list-card__desc">{{ description }}</text>

      <!-- 自定义底部区域 -->
      <view v-if="$slots.footer || actionText" class="list-card__footer">
        <slot name="footer">
          <text v-if="actionText" class="list-card__action" @tap.stop="emit('action')">
            {{ actionText }}
          </text>
        </slot>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use './_shell-base.scss' as shell;

.list-card {
  @include shell.shell-card();

  display: flex;
  gap: 20rpx;
  padding: 20rpx;
  margin-bottom: 16rpx;
  transition: transform 120ms ease, opacity 120ms ease;

  &:active {
    transform: scale(0.98);
    opacity: 0.92;
  }
}

.list-card__cover {
  position: relative;
  flex-shrink: 0;
  width: 160rpx;
  height: 160rpx;
  border-radius: 20rpx;
  overflow: hidden;
  background: rgba(241, 245, 249, 0.82);
}

.list-card__cover-image {
  width: 100%;
  height: 100%;
}

.list-card__cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(8, 70, 237, 0.06), rgba(121, 223, 255, 0.08));
}

.list-card__cover-text {
  font-size: 40rpx;
  font-weight: 700;
  color: shell.$shell-accent;
}

.list-card__status {
  position: absolute;
  top: 8rpx;
  left: 8rpx;
  padding: 4rpx 12rpx;
  border-radius: shell.$shell-radius-pill;
  font-size: 18rpx;
  font-weight: 600;
  color: #ffffff;
  background: rgba(17, 24, 39, 0.68);
}

.list-card__status--success {
  background: rgba(22, 163, 74, 0.82);
}

.list-card__status--warning {
  background: rgba(234, 179, 8, 0.82);
  color: #422006;
}

.list-card__status--error {
  background: rgba(220, 38, 38, 0.82);
}

.list-card__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.list-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12rpx;
}

.list-card__title {
  flex: 1;
  min-width: 0;
  font-size: 28rpx;
  font-weight: 700;
  color: shell.$shell-text-strong;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list-card__price {
  flex-shrink: 0;
  font-size: 28rpx;
  font-weight: 800;
  color: shell.$shell-text-strong;
}

.list-card__meta {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  color: shell.$shell-text-muted;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list-card__desc {
  display: -webkit-box;
  margin-top: 8rpx;
  font-size: 24rpx;
  line-height: 1.5;
  color: shell.$shell-text-body;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.list-card__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-top: 10rpx;
}

.list-card__action {
  @include shell.shell-pill();

  font-weight: 600;
}
</style>
