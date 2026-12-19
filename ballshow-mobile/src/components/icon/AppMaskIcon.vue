<script setup lang="ts">
import { computed } from 'vue'
import { resolveRuntimePlatform } from '../../utils/platform'
import { buildInlineSvgMarkup } from './svgDataUri'

const props = withDefaults(defineProps<{
  src: string
  size?: string
}>(), {
  size: ''
})

const runtimePlatform = resolveRuntimePlatform()
const hasValidSrc = computed(() => {
  const value = String(props.src || '').trim()
  return value.length > 0
})

const iconSizeStyle = computed(() =>
  props.size
    ? {
        width: props.size,
        height: props.size
      }
    : {}
)

const inlineSvgMarkup = computed(() => buildInlineSvgMarkup(props.src))

const shouldRenderInlineSvg = computed(
  () => Boolean(inlineSvgMarkup.value) && (runtimePlatform === 'h5' || runtimePlatform === 'app-plus')
)
</script>

<template>
  <!-- #ifndef MP-WEIXIN -->
  <view
    v-if="shouldRenderInlineSvg"
    class="app-mask-icon app-mask-icon--inline"
    :style="iconSizeStyle"
    aria-hidden="true"
  >
    <view class="app-mask-icon__svg" v-html="inlineSvgMarkup" />
  </view>
  <view
    v-else-if="hasValidSrc"
    class="app-mask-icon app-mask-icon--image"
    :style="iconSizeStyle"
    aria-hidden="true"
  >
    <image class="app-mask-icon__image" :src="src" mode="aspectFit" />
  </view>
  <view v-else class="app-mask-icon app-mask-icon--empty" :style="iconSizeStyle" aria-hidden="true" />
  <!-- #endif -->

  <!-- #ifdef MP-WEIXIN -->
  <view v-if="hasValidSrc" class="app-mask-icon app-mask-icon--image" :style="iconSizeStyle" aria-hidden="true">
    <image class="app-mask-icon__image" :src="src" mode="aspectFit" />
  </view>
  <view v-else class="app-mask-icon app-mask-icon--empty" :style="iconSizeStyle" aria-hidden="true" />
  <!-- #endif -->
</template>

<style scoped lang="scss">
.app-mask-icon {
  display: block;
  width: 1em;
  height: 1em;
  flex: none;
  color: inherit;
}

.app-mask-icon--empty {
  background: transparent;
}

.app-mask-icon--inline {
  line-height: 0;
}

.app-mask-icon__svg {
  width: 100%;
  height: 100%;
  color: inherit;
}

.app-mask-icon__image {
  display: block;
  width: 100%;
  height: 100%;
}

.app-mask-icon__svg :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
</style>
