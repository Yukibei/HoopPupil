<script setup lang="ts">
const props = withDefaults(defineProps<{
  loading?: boolean
  disabled?: boolean
  variant?: 'primary' | 'soft' | 'ghost' | 'neutral'
  compact?: boolean
}>(), {
  loading: false,
  disabled: false,
  variant: 'primary',
  compact: false
})

const emit = defineEmits<{
  (event: 'tap'): void
}>()

const handleTap = () => {
  if (props.disabled || props.loading) {
    return
  }

  emit('tap')
}
</script>

<template>
  <button
    class="action-button"
    :class="{
      'action-button--soft': variant === 'soft',
      'action-button--ghost': variant === 'ghost',
      'action-button--neutral': variant === 'neutral',
      'action-button--compact': compact,
      'action-button--disabled': disabled
    }"
    :loading="loading"
    :disabled="disabled"
    @tap="handleTap"
  >
    <slot />
  </button>
</template>

<style scoped lang="scss">
@use './mobile-ios.scss' as ios;

.action-button {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 18rpx;
  min-height: 88rpx;
  padding: 0 34rpx;
  border-radius: var(--radius-pill, 999rpx);
  border: 2rpx solid transparent;
  background: linear-gradient(135deg, var(--shell-accent, #3478f6), var(--shell-accent-strong, #1f5fd8));
  color: #ffffff;
  font-size: 26rpx;
  font-weight: 700;
  letter-spacing: 0.6rpx;
  line-height: 1.2;
  text-align: center;
  box-shadow: 0 16rpx 32rpx rgba(52, 120, 246, 0.2);
  transition: transform 160ms ease, opacity 160ms ease, box-shadow 160ms ease, background 160ms ease;
  @include ios.press-feedback();
}

.action-button--ghost {
  background: rgba(255, 255, 255, 0.9);
  color: var(--shell-text-strong, #111827);
  border: 2rpx solid rgba(148, 163, 184, 0.16);
  box-shadow: 0 10rpx 24rpx rgba(15, 23, 42, 0.04);
}

.action-button--soft {
  background: linear-gradient(180deg, rgba(8, 70, 237, 0.14), rgba(8, 70, 237, 0.08));
  color: var(--shell-accent, #0846ed);
  border: 2rpx solid rgba(8, 70, 237, 0.12);
  box-shadow: 0 10rpx 24rpx rgba(8, 70, 237, 0.08);
}

.action-button--neutral {
  background: rgba(241, 245, 249, 0.92);
  color: var(--shell-text-body, #475569);
  border-color: rgba(148, 163, 184, 0.08);
  box-shadow: none;
}

.action-button--compact {
  margin-top: 0;
  min-height: 72rpx;
  padding: 0 24rpx;
  font-size: 22rpx;
  letter-spacing: 0;
  box-shadow: 0 10rpx 22rpx rgba(52, 120, 246, 0.14);
}

.action-button--disabled {
  opacity: 0.48;
  transform: none;
  box-shadow: none;
}
</style>
