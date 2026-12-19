<!--
From Uiverse.io by Yaya12085 - https://uiverse.io/Yaya12085/silly-skunk-16
MIT License, Copyright (c) Yaya12085 (Yaya Mohamed)
-->
<template>
  <button v-if="!visible" type="button" class="account-cookie-settings" @click="openSettings">
    Cookie 设置
  </button>
  <Transition name="account-cookie-notice">
    <aside v-if="visible" class="account-cookie-card" aria-label="Cookie 与账号记忆设置">
      <strong class="account-cookie-card__title">Cookie 与账号记忆</strong>
      <p class="account-cookie-card__description">
        登录需要使用会话 Cookie。经你同意后，本机会记住账号 180 天，并保持登录最多 7 天；不会保存密码。
      </p>
      <label v-if="showPreferences" class="account-cookie-card__choice">
        <input v-model="rememberAccount" type="checkbox" />记住账号并保持登录
      </label>
      <div class="account-cookie-card__actions">
        <button type="button" class="account-cookie-card__pref" @click="showPreferences = !showPreferences">
          {{ showPreferences ? '收起偏好' : '管理偏好' }}
        </button>
        <button type="button" class="account-cookie-card__accept" @click="accept">
          {{ showPreferences ? '保存选择' : '接受' }}
        </button>
      </div>
    </aside>
  </Transition>
</template>

<script setup>
import { ref } from 'vue';
import { getAccountPreference, saveAccountPreference } from '@/utils/account-preference';
import { syncAuthCookiePersistence } from '@/utils/auth';

const preference = getAccountPreference();
const visible = ref(preference === null);
const showPreferences = ref(false);
const rememberAccount = ref(preference !== 'necessary');

function openSettings() {
  showPreferences.value = true;
  visible.value = true;
}

function accept() {
  saveAccountPreference(rememberAccount.value);
  syncAuthCookiePersistence();
  visible.value = false;
}
</script>

<style scoped>
.account-cookie-settings {
  position: fixed;
  z-index: 2100;
  bottom: 20px;
  left: 20px;
  border: 0;
  padding: 6px 8px;
  background: rgb(255 255 255 / 85%);
  border-radius: 6px;
  color: rgb(31 41 55);
  font: 12px system-ui, sans-serif;
  cursor: pointer;
}
.account-cookie-card {
  position: fixed;
  z-index: 2100;
  bottom: 20px;
  left: 20px;
  box-sizing: border-box;
  width: min(320px, calc(100vw - 40px));
  padding: 1rem;
  background-color: #fff;
  border-radius: 10px;
  box-shadow: 20px 20px 30px rgb(0 0 0 / 5%);
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
.account-cookie-card__title { font-weight: 600; color: rgb(31 41 55); }
.account-cookie-card__description { margin: 1rem 0 0; font-size: .875rem; line-height: 1.25rem; color: rgb(75 85 99); }
.account-cookie-card__choice { display: flex; align-items: center; gap: 8px; margin-top: 12px; color: rgb(31 41 55); font-size: .75rem; cursor: pointer; }
.account-cookie-card__actions { display: flex; align-items: center; justify-content: space-between; margin-top: 1rem; column-gap: 1rem; flex-shrink: 0; }
.account-cookie-card__pref { font-size: .75rem; line-height: 1rem; color: rgb(31 41 55); text-decoration: underline; transition: all .3s cubic-bezier(.4, 0, .2, 1); border: none; background-color: transparent; cursor: pointer; }
.account-cookie-card__pref:hover { color: rgb(156 163 175); }
.account-cookie-card__accept { font-size: .75rem; line-height: 1rem; background-color: rgb(17 24 39); font-weight: 500; border-radius: .5rem; color: #fff; padding: .625rem 1rem; border: none; transition: all .15s cubic-bezier(.4, 0, .2, 1); cursor: pointer; }
.account-cookie-card__accept:hover { background-color: rgb(55 65 81); }
.account-cookie-card__pref:focus-visible, .account-cookie-card__accept:focus-visible, .account-cookie-settings:focus-visible { outline: 2px solid #3b82f6; outline-offset: 2px; }
.account-cookie-notice-enter-active, .account-cookie-notice-leave-active { transition: opacity .2s ease, transform .2s ease; }
.account-cookie-notice-enter-from, .account-cookie-notice-leave-to { opacity: 0; transform: translateY(10px); }
@media (prefers-reduced-motion: reduce) { .account-cookie-notice-enter-active, .account-cookie-notice-leave-active { transition: none; } }
</style>
