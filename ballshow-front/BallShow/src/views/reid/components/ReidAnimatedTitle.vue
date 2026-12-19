<template>
  <component
    :is="tag"
    class="reid-animated-title"
    :class="{
      compact,
      'is-disabled': disabled,
      'is-yoyo': yoyo,
      'is-reverse': direction === 'right',
      'pause-on-hover': pauseOnHover
    }"
    :style="titleStyle"
  >
    {{ text }}
  </component>
</template>

<script setup>
import { computed } from 'vue'
import useSettingsStore from '@/store/modules/settings'

const props = defineProps({
  text: { type: String, required: true },
  tag: { type: String, default: 'h1' },
  size: { type: String, default: '2.5rem' },
  compact: { type: Boolean, default: false },
  color: { type: String, default: 'var(--shiny-base-color)' },
  shineColor: { type: String, default: 'var(--shiny-highlight-color)' },
  spread: { type: Number, default: 115 },
  speed: { type: Number, default: 2.4 },
  delay: { type: Number, default: 0 },
  yoyo: { type: Boolean, default: false },
  pauseOnHover: { type: Boolean, default: false },
  direction: { type: String, default: 'left' },
  disabled: { type: Boolean, default: false },
  tracking: { type: String, default: '0.02em' }
})

const settingsStore = useSettingsStore()

const isDark = computed(() => settingsStore.sideTheme === 'theme-dark' || settingsStore.isDark)

const titleStyle = computed(() => ({
  '--title-size': props.size,
  '--title-color': props.color === 'var(--shiny-base-color)'
    ? (isDark.value ? '#ffffff' : '#0f172a')
    : props.color,
  '--title-shine-color': props.shineColor === 'var(--shiny-highlight-color)'
    ? (isDark.value ? 'rgba(17, 24, 39, 0.92)' : 'rgba(255, 255, 255, 0.98)')
    : props.shineColor,
  '--title-spread': `${props.spread}deg`,
  '--title-duration': `${props.speed}s`,
  '--title-delay': `${props.delay}s`,
  '--title-tracking': props.tracking
}))
</script>

<style scoped>
.reid-animated-title {
  --shiny-base-color: #0f172a;
  --shiny-highlight-color: rgba(255, 255, 255, 0.98);
  display: inline-block;
  margin: 0;
  font-size: var(--title-size);
  font-family: inherit;
  font-weight: 800;
  line-height: 1.14;
  letter-spacing: var(--title-tracking);
  white-space: nowrap;
  color: transparent;
  background-image: linear-gradient(
    var(--title-spread),
    var(--title-color) 0%,
    var(--title-color) 35%,
    var(--title-shine-color) 50%,
    var(--title-color) 65%,
    var(--title-color) 100%
  );
  background-size: 200% auto;
  background-position: 150% center;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: shiny-text-slide var(--title-duration) linear infinite;
  animation-delay: var(--title-delay);
}

.reid-animated-title.compact {
  letter-spacing: 0.01em;
}

.reid-animated-title.is-disabled {
  background-image: none;
  color: var(--title-color);
  -webkit-text-fill-color: currentColor;
  animation: none;
}

.reid-animated-title.is-yoyo {
  animation-direction: alternate;
}

.reid-animated-title.is-reverse {
  animation-direction: reverse;
}

.reid-animated-title.pause-on-hover:hover {
  animation-play-state: paused;
}

@keyframes shiny-text-slide {
  0% {
    background-position: 150% center;
  }

  100% {
    background-position: -50% center;
  }
}

@media (max-width: 768px) {
  .reid-animated-title {
    letter-spacing: 0.01em;
  }
}

</style>
