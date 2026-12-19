<template>
  <div class="social-accounts">
    <p v-if="!providers.length" class="social-item__status">暂无可绑定的第三方平台。</p>
    <div v-else class="social-accounts__list">
      <div v-for="item in providers" :key="item.id" class="social-item">
        <div class="social-item__icon" aria-hidden="true">
          <span v-if="item.id === 'github'" class="social-icon-svg" v-html="svgGithub" />
          <span v-else-if="item.id === 'google'" class="social-icon-svg" v-html="svgGoogle" />
          <span v-else class="social-icon-fallback">{{ item.name.charAt(0) }}</span>
        </div>
        <div class="social-item__main">
          <span class="social-item__name">{{ item.name }}</span>
          <span v-if="!item.bound || item.label" class="social-item__status">
            {{ item.bound ? item.label : '未绑定' }}
          </span>
        </div>
        <div class="social-item__action">
          <span v-if="item.bound" class="social-item__bound">已绑定</span>
          <el-button
            v-else
            :loading="bindingProvider === item.id"
            :disabled="Boolean(bindingProvider)"
            :aria-label="`绑定 ${item.name}`"
            @click="handleBind(item.id)"
          >绑定</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from "vue";
import { getSocialAuthorize } from "@/api/login";
import { ElMessage } from '@/utils/element-message'
import {
  isAllowedSocialOrigin,
  isSocialMessageType,
  parseSocialAllowedOrigins,
  shouldCancelSocialPopup
} from "@/views/login/socialLoginSupport.js";

defineProps({
  providers: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(["refresh"]);

const svgGithub = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-1.35-3.795-1.35-.546-1.38-1.335-1.755-1.335-1.755-1.095-.735.084-.72.084-.72 1.2.084 1.83 1.23 1.83 1.23 1.08 1.815 2.805 1.29 3.495.99.105-.765.42-1.29.765-1.59-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>';
const svgGoogle = '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>';

const bindingProvider = ref(null);
const bindingFinalizing = ref(false);
const socialAllowedOrigins = parseSocialAllowedOrigins(import.meta.env.VITE_SOCIAL_ALLOWED_ORIGINS);

let popupWatchTimer = null;
let activePopup = null;

function openCenteredPopup(url, title, width = 520, height = 680) {
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
  return window.open(
    url,
    title,
    `width=${width},height=${height},left=${left},top=${top},popup=yes,noopener=no,noreferrer=no`
  );
}

function clearPopupWatcher() {
  if (popupWatchTimer) {
    clearInterval(popupWatchTimer);
    popupWatchTimer = null;
  }
}

function closePopup() {
  if (activePopup && !activePopup.closed) {
    activePopup.close();
  }
  activePopup = null;
}

function clearBindingState() {
  bindingProvider.value = null;
  bindingFinalizing.value = false;
}

function onSocialMessage(event) {
  if (!isAllowedSocialOrigin(event.origin, socialAllowedOrigins, window.location.origin)) return;

  const data = event.data || {};
  if (!isSocialMessageType(data.type)) return;

  bindingFinalizing.value = true;
  clearPopupWatcher();
  window.removeEventListener("message", onSocialMessage);
  clearBindingState();
  emit("refresh");
  closePopup();
}

async function handleBind(provider) {
  if (bindingProvider.value) return;

  bindingProvider.value = provider;
  bindingFinalizing.value = false;

  try {
    const res = await getSocialAuthorize(provider, window.location.origin);
    if (bindingProvider.value !== provider) return;
    const authorizeUrl = res.authorizeUrl || res.data?.authorizeUrl;

    if (!authorizeUrl) {
      throw new Error("授权地址无效");
    }

    const popupUrl = /^https?:\/\//i.test(authorizeUrl)
      ? authorizeUrl
      : `${import.meta.env.VITE_APP_BASE_API || ""}${authorizeUrl}`;
    activePopup = openCenteredPopup(popupUrl, `绑定-${provider}`);

    if (!activePopup) {
      throw new Error("弹窗被浏览器拦截，请允许弹窗后重试");
    }

    window.addEventListener("message", onSocialMessage);
    clearPopupWatcher();
    popupWatchTimer = setInterval(() => {
      if (activePopup && activePopup.closed) {
        window.removeEventListener("message", onSocialMessage);
        clearPopupWatcher();
        if (shouldCancelSocialPopup({
          hasPending: !!bindingProvider.value,
          isFinalizing: bindingFinalizing.value
        })) {
          clearBindingState();
        }
        activePopup = null;
      }
    }, 300);
  } catch (error) {
    if (bindingProvider.value !== provider) return;
    window.removeEventListener("message", onSocialMessage);
    clearPopupWatcher();
    clearBindingState();
    closePopup();
    ElMessage.error(error?.message || "发起绑定失败");
  }
}

onBeforeUnmount(() => {
  clearBindingState();
  window.removeEventListener("message", onSocialMessage);
  clearPopupWatcher();
  closePopup();
});
</script>

<style lang="scss" scoped>
.social-item {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 64px;
  padding-block: 12px;
  border-top: 1px solid var(--profile-line);
}

.social-item__icon {
  flex: 0 0 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--profile-ink);
}

.social-icon-svg {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.social-icon-svg :deep(svg) {
  width: 24px;
  height: 24px;
}

.social-icon-fallback {
  font-weight: 700;
  font-size: 16px;
}

.social-item__main {
  flex: 1;
  min-width: 0;
}

.social-item__name {
  display: block;
  font-size: 14px;
  font-weight: 600;
}

.social-item__status {
  display: inline-block;
  margin-top: 4px;
  font-size: 13px;
  color: var(--profile-muted);
  overflow-wrap: anywhere;
}

.social-item__action {
  flex-shrink: 0;
}

.social-item__bound {
  color: var(--profile-muted);
  font-size: 13px;
}
</style>
