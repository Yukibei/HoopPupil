<!--
From Uiverse.io by andrew-demchenk0 - https://uiverse.io/andrew-demchenk0/nervous-bear-89
MIT License, Copyright (c) andrew-demchenk0 (A)
-->
<template>
  <section class="account-status-card" :aria-busy="busy">
    <div class="account-status-card__icon" aria-hidden="true">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="m12 1.5c-5.79844 0-10.5 4.70156-10.5 10.5 0 5.7984 4.70156 10.5 10.5 10.5 5.7984 0 10.5-4.7016 10.5-10.5 0-5.79844-4.7016-10.5-10.5-10.5zm.75 15.5625c0 .1031-.0844.1875-.1875.1875h-1.125c-.1031 0-.1875-.0844-.1875-.1875v-6.375c0-.1031.0844-.1875.1875-.1875h1.125c.1031 0 .1875.0844.1875.1875zm-.75-8.0625c-.2944-.00601-.5747-.12718-.7808-.3375-.206-.21032-.3215-.49305-.3215-.7875s.1155-.57718.3215-.7875c.2061-.21032.4864-.33149.7808-.3375.2944.00601.5747.12718.7808.3375.206.21032.3215.49305.3215.7875s-.1155.57718-.3215.7875c-.2061.21032-.4864.33149-.7808.3375z" />
      </svg>
    </div>
    <div class="account-status-card__content">
      <strong class="account-status-card__title">{{ title }}</strong>
      <p v-if="description" class="account-status-card__description">{{ description }}</p>
      <div v-if="!busy && $slots.default" class="account-status-card__actions"><slot /></div>
    </div>
    <button v-if="!busy && dismissible" type="button" class="account-status-card__close"
      aria-label="关闭提示" @click="$emit('dismiss')">
      <svg height="20" viewBox="0 0 20 20" width="20" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="m15.8333 5.34166-1.175-1.175-4.6583 4.65834-4.65833-4.65834-1.175 1.175 4.65833 4.65834-4.65833 4.6583 1.175 1.175 4.65833-4.6583 4.6583 4.6583 1.175-1.175-4.6583-4.6583z" />
      </svg>
    </button>
  </section>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  busy: { type: Boolean, default: false },
  dismissible: { type: Boolean, default: true },
});
defineEmits(['dismiss']);
</script>

<style scoped>
.account-status-card {
  box-sizing: border-box;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  width: min(320px, calc(100vw - 32px));
  padding: 12px;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  background: #509af8;
  border-radius: 8px;
  box-shadow: 0 0 5px -3px #111;
  color: #fff;
  text-align: left;
}
.account-status-card__icon { width: 20px; height: 20px; flex: none; transform: translateY(-2px); margin-right: 8px; }
.account-status-card__icon path, .account-status-card__close path { fill: #fff; }
.account-status-card__content { min-width: 0; flex: 1; }
.account-status-card__title { display: block; font-weight: 500; font-size: 14px; line-height: 20px; color: #fff; }
.account-status-card__description { margin: 5px 0 0; font-size: 12px; line-height: 1.5; color: rgb(255 255 255 / 92%); }
.account-status-card__close { width: 20px; height: 20px; flex: none; cursor: pointer; margin-left: auto; padding: 0; border: 0; background: transparent; }
.account-status-card__close:focus-visible, .account-status-card__actions :deep(button:focus-visible) { outline: 2px solid #fff; outline-offset: 2px; }
.account-status-card__actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.account-status-card__actions :deep(button) { border: 1px solid rgb(255 255 255 / 75%); border-radius: 5px; padding: 5px 9px; background: transparent; color: #fff; font: inherit; font-size: 12px; cursor: pointer; }
.account-status-card__actions :deep(button:last-child) { background: #fff; color: #2864aa; }
.account-status-card__actions :deep(button:disabled) { cursor: wait; opacity: .65; }
.account-status-card[aria-busy='true'] .account-status-card__icon { animation: account-status-pulse 1.2s ease-in-out infinite; }
@keyframes account-status-pulse { 50% { opacity: .5; transform: translateY(-2px) scale(.9); } }
@media (prefers-reduced-motion: reduce) { .account-status-card[aria-busy='true'] .account-status-card__icon { animation: none; } }
</style>
