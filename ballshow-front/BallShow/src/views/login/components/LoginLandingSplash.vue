<template>
  <div class="landing-splash" :class="{ 'is-revealing': isRevealing }" role="presentation">
    <div class="landing-splash-content" :class="{ 'is-hidden': isRevealing }">
      <div class="landing-splash-brand">
        <img src="/logo.png" alt="" />
        <span>智瞳篮途</span>
      </div>
      <div class="landing-splash-progress">
        <span>正在载入训练视界</span>
        <strong>{{ progress }}%</strong>
      </div>
      <div class="landing-splash-track">
        <span :style="{ width: `${progress}%` }"></span>
      </div>
    </div>
    <span class="landing-splash-panel is-left"></span>
    <span class="landing-splash-panel is-right"></span>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

const emit = defineEmits<{ (event: "complete"): void }>();

const progress = ref(0);
const isRevealing = ref(false);
let progressTimer: number | undefined;
let revealTimer: number | undefined;
let completeTimer: number | undefined;

function finishLoading() {
  isRevealing.value = true;
  revealTimer = window.setTimeout(() => {
    sessionStorage.setItem("hooppupil-landing-intro", "seen");
    emit("complete");
  }, 1200);
}

onMounted(() => {
  progressTimer = window.setInterval(() => {
    progress.value = Math.min(100, progress.value + 2);
    if (progress.value === 100) {
      window.clearInterval(progressTimer);
      completeTimer = window.setTimeout(finishLoading, 300);
    }
  }, 48);
});

onBeforeUnmount(() => {
  if (progressTimer) window.clearInterval(progressTimer);
  if (revealTimer) window.clearTimeout(revealTimer);
  if (completeTimer) window.clearTimeout(completeTimer);
});
</script>

<style scoped lang="scss">
.landing-splash {
  position: fixed;
  inset: 0;
  z-index: 9999;
  overflow: hidden;
  background: #010101;
  color: #fff;
}

.landing-splash-content {
  position: absolute;
  right: clamp(24px, 8vw, 120px);
  bottom: clamp(28px, 7vh, 72px);
  left: clamp(24px, 8vw, 120px);
  z-index: 3;
  transition: opacity 300ms ease;
}

.landing-splash-content.is-hidden {
  opacity: 0;
}

.landing-splash-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 30px;
  color: rgba(255, 255, 255, 0.82);
  font-size: 14px;
  letter-spacing: 0.18em;
}

.landing-splash-brand img {
  width: 28px;
  height: 28px;
  object-fit: contain;
}

.landing-splash-progress {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 12px;
  color: rgba(255, 255, 255, 0.42);
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.landing-splash-progress strong {
  color: rgba(255, 255, 255, 0.88);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  letter-spacing: 0;
}

.landing-splash-track {
  height: 1px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.12);
}

.landing-splash-track span {
  display: block;
  height: 100%;
  background: #fff;
  transition: width 60ms linear;
}

.landing-splash-panel {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 2;
  width: 50%;
  background: #010101;
  transition: transform 1200ms cubic-bezier(0.76, 0, 0.24, 1);
}

.landing-splash-panel.is-left {
  left: 0;
}

.landing-splash-panel.is-right {
  right: 0;
}

.landing-splash.is-revealing .landing-splash-panel.is-left {
  transform: translateX(-100%);
}

.landing-splash.is-revealing .landing-splash-panel.is-right {
  transform: translateX(100%);
}
</style>
