/**
 * 阻塞/失败卡 — 展示 agent 任务失败、阻塞或超时时的说明
 *
 * 用于聊天消息流中简洁展示错误信息，
 * 可附带操作按钮（如重试），支持三种类型和深浅主题。
 */
<template>
  <transition name="ai-blocked-appear">
    <div class="ai-blocked-card" :class="[`type-${type}`, { 'is-dark': isDark }]">
      <div class="blocked-header">
        <!-- 状态图标 -->
        <span class="blocked-icon-shell">
          <svg class="blocked-icon" viewBox="0 0 16 16" aria-hidden="true">
            <!-- failed / blocked: 感叹号 -->
            <template v-if="type === 'failed' || type === 'blocked'">
              <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4" />
              <path d="M8 4.5v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
              <circle cx="8" cy="11.2" r="0.8" fill="currentColor" />
            </template>
            <!-- timeout: 时钟 -->
            <template v-else>
              <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4" />
              <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </template>
          </svg>
        </span>
        <span class="blocked-title">{{ title }}</span>
      </div>
      <p v-if="message" class="blocked-message">{{ message }}</p>
      <button
        v-if="actionLabel"
        class="blocked-action"
        @click="$emit('action')"
      >{{ actionLabel }}</button>
    </div>
  </transition>
</template>

<script setup>
defineProps({
  /** 深色主题 */
  isDark: { type: Boolean, default: false },
  /** 卡片类型 */
  type: {
    type: String,
    default: 'failed',
    validator: (v) => ['failed', 'blocked', 'timeout'].includes(v)
  },
  /** 标题 */
  title: { type: String, default: '操作失败' },
  /** 详细说明 */
  message: { type: String, default: '' },
  /** 操作按钮文本，为空则不显示 */
  actionLabel: { type: String, default: '' }
})

defineEmits(['action'])
</script>

<style scoped>
/* ---- 卡片容器 ---- */
.ai-blocked-card {
  max-width: min(88%, 316px);
  padding: 10px 14px;
  border-radius: 16px;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

/* ---- 类型配色（浅色） ---- */
.type-failed {
  background: linear-gradient(180deg, rgba(255, 251, 251, 0.96), rgba(254, 242, 242, 0.92));
  border: 1px solid rgba(239, 68, 68, 0.18);
  box-shadow: 0 8px 18px rgba(239, 68, 68, 0.06);
}

.type-blocked {
  background: linear-gradient(180deg, rgba(255, 253, 250, 0.96), rgba(255, 247, 237, 0.92));
  border: 1px solid rgba(245, 158, 11, 0.2);
  box-shadow: 0 8px 18px rgba(245, 158, 11, 0.06);
}

.type-timeout {
  background: linear-gradient(180deg, rgba(255, 253, 250, 0.96), rgba(255, 247, 237, 0.92));
  border: 1px solid rgba(245, 158, 11, 0.2);
  box-shadow: 0 8px 18px rgba(245, 158, 11, 0.06);
}

/* ---- 头部 ---- */
.blocked-header {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 4px;
}

.blocked-icon-shell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex: 0 0 18px;
}

.blocked-icon {
  width: 16px;
  height: 16px;
}

.type-failed .blocked-icon {
  color: #ef4444;
}

.type-blocked .blocked-icon {
  color: #f59e0b;
}

.type-timeout .blocked-icon {
  color: #f59e0b;
}

.blocked-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
}

.type-failed .blocked-title {
  color: #b91c1c;
}

.type-blocked .blocked-title {
  color: #92400e;
}

.type-timeout .blocked-title {
  color: #92400e;
}

/* ---- 消息文本 ---- */
.blocked-message {
  margin: 4px 0 0;
  padding: 0;
  font-size: 12px;
  line-height: 1.6;
  word-break: break-word;
}

.type-failed .blocked-message {
  color: #991b1b;
}

.type-blocked .blocked-message,
.type-timeout .blocked-message {
  color: #78350f;
}

/* ---- 操作按钮 ---- */
.blocked-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 26px;
  margin-top: 8px;
  padding: 0 14px;
  border: none;
  border-radius: 13px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.18s ease, transform 0.12s ease;
}

.blocked-action:active {
  transform: scale(0.96);
}

.type-failed .blocked-action {
  background: rgba(239, 68, 68, 0.12);
  color: #dc2626;
}

.type-failed .blocked-action:hover {
  background: rgba(239, 68, 68, 0.18);
}

.type-blocked .blocked-action,
.type-timeout .blocked-action {
  background: rgba(245, 158, 11, 0.12);
  color: #b45309;
}

.type-blocked .blocked-action:hover,
.type-timeout .blocked-action:hover {
  background: rgba(245, 158, 11, 0.2);
}

/* ---- 深色主题 ---- */
.ai-blocked-card.is-dark.type-failed {
  background: linear-gradient(180deg, rgba(30, 12, 12, 0.98), rgba(20, 8, 8, 0.98));
  border-color: rgba(248, 113, 113, 0.16);
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.3);
}

.ai-blocked-card.is-dark.type-blocked,
.ai-blocked-card.is-dark.type-timeout {
  background: linear-gradient(180deg, rgba(30, 24, 10, 0.98), rgba(20, 16, 6, 0.98));
  border-color: rgba(251, 191, 36, 0.16);
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.3);
}

.ai-blocked-card.is-dark.type-failed .blocked-icon {
  color: #f87171;
}

.ai-blocked-card.is-dark.type-blocked .blocked-icon,
.ai-blocked-card.is-dark.type-timeout .blocked-icon {
  color: #fbbf24;
}

.ai-blocked-card.is-dark.type-failed .blocked-title {
  color: #fecaca;
}

.ai-blocked-card.is-dark.type-blocked .blocked-title,
.ai-blocked-card.is-dark.type-timeout .blocked-title {
  color: #fde68a;
}

.ai-blocked-card.is-dark.type-failed .blocked-message {
  color: #fca5a5;
}

.ai-blocked-card.is-dark.type-blocked .blocked-message,
.ai-blocked-card.is-dark.type-timeout .blocked-message {
  color: #fcd34d;
}

.ai-blocked-card.is-dark.type-failed .blocked-action {
  background: rgba(248, 113, 113, 0.14);
  color: #fca5a5;
}

.ai-blocked-card.is-dark.type-failed .blocked-action:hover {
  background: rgba(248, 113, 113, 0.22);
}

.ai-blocked-card.is-dark.type-blocked .blocked-action,
.ai-blocked-card.is-dark.type-timeout .blocked-action {
  background: rgba(251, 191, 36, 0.14);
  color: #fde68a;
}

.ai-blocked-card.is-dark.type-blocked .blocked-action:hover,
.ai-blocked-card.is-dark.type-timeout .blocked-action:hover {
  background: rgba(251, 191, 36, 0.22);
}

/* ---- 出场动画: fade + scale ---- */
.ai-blocked-appear-enter-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.ai-blocked-appear-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.ai-blocked-appear-enter-from,
.ai-blocked-appear-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>
