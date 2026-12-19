<template>
  <button
    type="button"
    class="ai-launcher"
    :class="{ 'is-open': open, 'is-dark': isDark, 'has-activity': streaming && !open }"
    :aria-label="`打开${AI_BRAND_NAME_CN}聊天窗口`"
    :aria-expanded="open"
    @click="$emit('toggle')"
  >
    <span class="ai-launcher-logo" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path
          d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.8956zm16.0993 3.8558L12.5907 8.3829 14.6108 7.2144a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.3927-.6813zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"
          fill="currentColor"
        />
      </svg>
    </span>
    <span class="ai-launcher-text">
      <span>{{ AI_BRAND_NAME_EN }}</span>
      <span>{{ AI_BRAND_NAME_CN }}</span>
    </span>
  </button>
</template>

<script setup>
import {
  AI_BRAND_NAME_CN,
  AI_BRAND_NAME_EN
} from './support/aiBrand.js'

defineProps({
  open: { type: Boolean, default: false },
  isDark: { type: Boolean, default: false },
  streaming: { type: Boolean, default: false }
})

defineEmits(['toggle'])
</script>

<style scoped>
.ai-launcher {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  justify-content: center;
  width: 72px;
  height: 72px;
  padding: 0;
  border: 3px solid #000;
  border-radius: 18px;
  background: linear-gradient(180deg, #ffffff 0%, #f3f8ff 40%, #9fc7ff 100%);
  box-shadow:
    4px 4px 0 #000,
    0 16px 34px rgba(37, 99, 235, 0.24);
  color: #eff6ff;
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.24s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.24s ease, width 0.28s ease, height 0.28s ease;
}

.ai-launcher::before {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -150%;
  width: 240%;
  height: 240%;
  border-radius: 50%;
  background: #60a5fa;
  transform: translateX(-50%) scale(0);
  transition: transform 0.55s cubic-bezier(0.19, 1, 0.22, 1);
  z-index: 0;
}

.ai-launcher:hover,
.ai-launcher.is-open {
  width: 124px;
  height: 124px;
  transform: translate(-4px, -4px);
  box-shadow:
    8px 8px 0 #000,
    0 20px 40px rgba(37, 99, 235, 0.32);
}

.ai-launcher:hover::before,
.ai-launcher.is-open::before {
  transform: translateX(-50%) scale(1);
}

.ai-launcher:active {
  transform: translate(2px, 2px);
  box-shadow: 2px 2px 0 #000;
}

.ai-launcher-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 2;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #050505;
  transform: translate(-50%, -50%);
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.28);
  transition: all 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.ai-launcher:hover .ai-launcher-logo,
.ai-launcher.is-open .ai-launcher-logo {
  top: 31%;
  width: 38px;
  height: 38px;
  animation: ai-launcher-spin 5s linear infinite;
}

.ai-launcher.has-activity .ai-launcher-logo {
  animation: ai-launcher-spin 3.8s linear infinite;
}

.ai-launcher-logo svg {
  width: 30px;
  height: 30px;
  transition: transform 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.ai-launcher:hover .ai-launcher-logo svg,
.ai-launcher.is-open .ai-launcher-logo svg {
  transform: scale(0.72);
}

.ai-launcher-text {
  position: absolute;
  right: 0;
  bottom: 14px;
  left: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.2;
  opacity: 0;
  transform: translateY(18px);
  transition: all 0.45s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.ai-launcher-text span:first-child {
  margin-bottom: 2px;
  color: #1e4f9a;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.ai-launcher-text span:last-child {
  color: #0b3b92;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.ai-launcher:hover .ai-launcher-text,
.ai-launcher.is-open .ai-launcher-text {
  opacity: 1;
  transform: translateY(0);
}

.ai-launcher.has-activity:not(.is-open) {
  box-shadow:
    5px 5px 0 #000,
    0 20px 38px rgba(37, 99, 235, 0.3);
}

.ai-launcher.is-dark.has-activity:not(.is-open) {
  box-shadow:
    5px 5px 0 #000,
    0 20px 40px rgba(127, 29, 29, 0.42);
}

.ai-launcher.is-dark {
  border-color: #000;
  background: linear-gradient(180deg, #121212, #7f1d1d);
  box-shadow:
    4px 4px 0 #000,
    0 18px 38px rgba(127, 29, 29, 0.36);
}

.ai-launcher.is-dark::before {
  background: #dc2626;
}

.ai-launcher.is-dark:hover,
.ai-launcher.is-dark.is-open {
  box-shadow:
    8px 8px 0 #000,
    0 22px 42px rgba(127, 29, 29, 0.44);
}

.ai-launcher.is-dark .ai-launcher-logo {
  background: #050505;
  color: #eff6ff;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.28);
}

.ai-launcher.is-dark .ai-launcher-text span:first-child {
  color: #fecaca;
}

.ai-launcher.is-dark .ai-launcher-text span:last-child {
  color: #fff7f7;
}

@keyframes ai-launcher-spin {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}
</style>
