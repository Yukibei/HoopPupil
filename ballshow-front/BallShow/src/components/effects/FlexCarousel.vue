<template>
  <div ref="container" class="flex-carousel" :style="{ '--flex-carousel-half': `${cardHeight * 50}%` }"
    role="region" aria-roledescription="轮播画廊" aria-label="篮球视觉档案，左右方向键切换，回车放大，Escape 关闭" tabindex="0">
    <div v-if="captions && current && revealed" class="flex-carousel__caption" :style="{ visibility: focusOpen ? 'hidden' : undefined }" aria-hidden="true">
      <span :key="active" class="flex-carousel__title">{{ current.title || current.alt }}
        <span v-if="current.subtitle" class="flex-carousel__subtitle">{{ current.subtitle }}</span>
      </span>
    </div>
    <div class="flex-carousel__live" aria-live="polite" aria-atomic="true">
      {{ current?.title || current?.alt }}，第 {{ active + 1 }} 张，共 {{ items.length }} 张
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { mountFlexCarousel } from "./flex-carousel/engine";
import { BEND_PRESETS } from "./flex-carousel/core/settings";
import "./flex-carousel/core/carousel.css";

const props = defineProps({
  items: { type: Array, required: true },
  preset: { type: String, default: "liquid" },
  intro: { type: String, default: "rise" },
  cardHeight: { type: Number, default: 0.5 },
  gap: { type: Number, default: 12 },
  radius: { type: Number, default: 0 },
  fit: { type: String, default: "natural" },
  squeeze: { type: Number, default: 0.2 },
  focusOnClick: { type: Boolean, default: true },
  autoplay: { type: Boolean, default: false },
  interval: { type: Number, default: 4 },
  captions: { type: Boolean, default: true },
  captureWheel: { type: Boolean, default: false },
});
const emit = defineEmits(["change", "select"]);
const container = ref(null);
const active = ref(0);
const revealed = ref(false);
const focusOpen = ref(false);
const current = computed(() => props.items[active.value] || props.items[0]);
const settingsRef = { current: null };
const itemsRef = { current: props.items };
const callbacksRef = { current: {
  onChange: (index, item) => emit("change", index, item),
  onSelect: (index, item) => emit("select", index, item),
} };
const engineRef = { current: null };
let dispose;
watch(() => ({ ...props }), () => {
  settingsRef.current = { ...BEND_PRESETS[props.preset], ...props };
  engineRef.current?.wake();
}, { immediate: true });
watch(() => props.items, items => {
  itemsRef.current = items;
  engineRef.current?.setItems(items);
});
onMounted(() => {
  dispose = mountFlexCarousel({
    container: container.value, settingsRef, itemsRef, callbacksRef, engineRef,
    setActive: value => { active.value = value; },
    setRevealed: value => { revealed.value = value; },
    setFocusOpen: value => { focusOpen.value = value; },
  });
});
onBeforeUnmount(() => dispose?.());
</script>
