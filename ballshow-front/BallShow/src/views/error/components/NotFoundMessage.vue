<template>
  <div class="not-found-message">
    <div class="not-found-message__copy" :class="{ 'is-visible': isVisible }">
      <p class="not-found-message__title">Page Not Found</p>
      <h1 class="not-found-message__code">404</h1>
      <p class="not-found-message__desc">
        The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
      </p>
      <div class="not-found-message__actions">
        <button class="not-found-message__button not-found-message__button--ghost" @click="$emit('back')">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m12 19-7-7 7-7" />
            <path d="M19 12H5" />
          </svg>
          <span>Go Back</span>
        </button>
        <router-link to="/index" class="not-found-message__button not-found-message__button--solid">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <path d="M9 22V12h6v10" />
          </svg>
          <span>Go Home</span>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

defineEmits<{
  back: []
}>()

const isVisible = ref(false)
let timer: number | undefined

onMounted(() => {
  timer = window.setTimeout(() => {
    isVisible.value = true
  }, 1200)
})

onBeforeUnmount(() => {
  if (timer) {
    window.clearTimeout(timer)
  }
})
</script>

<style scoped lang="scss">
.not-found-message {
  position: absolute;
  z-index: 100;
  display: flex;
  width: 90%;
  height: 90%;
  align-items: center;
  justify-content: center;
  text-align: center;

  &__copy {
    display: flex;
    flex-direction: column;
    align-items: center;
    opacity: 0;
    transition: opacity 0.5s ease;

    &.is-visible {
      opacity: 1;
    }
  }

  &__title,
  &__code,
  &__desc {
    margin: 1%;
    color: #000;
  }

  &__title {
    font-size: clamp(26px, 3vw, 35px);
    font-weight: 600;
  }

  &__code {
    font-size: clamp(64px, 8vw, 80px);
    font-weight: 700;
    line-height: 1;
  }

  &__desc {
    width: min(680px, 52vw);
    min-width: min(90%, 320px);
    font-size: 15px;
    line-height: 1.7;
  }

  &__actions {
    display: flex;
    gap: 24px;
    margin-top: 32px;
    flex-wrap: wrap;
    justify-content: center;
  }

  &__button {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 12px 24px;
    font-size: 16px;
    font-weight: 500;
    line-height: 1;
    text-decoration: none;
    border: 2px solid #000;
    transition: transform 0.3s ease, background-color 0.3s ease, color 0.3s ease;

    svg {
      width: 20px;
      height: 20px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    &:hover {
      transform: scale(1.05);
    }
  }

  &__button--ghost {
    color: #000;
    background: transparent;

    &:hover {
      color: #fff;
      background: #000;
    }
  }

  &__button--solid {
    color: #fff;
    background: #000;

    &:hover {
      background: #171717;
    }
  }
}

@media (max-width: 768px) {
  .not-found-message__actions {
    gap: 14px;
  }

  .not-found-message__button {
    width: min(240px, 78vw);
    justify-content: center;
  }
}
</style>
