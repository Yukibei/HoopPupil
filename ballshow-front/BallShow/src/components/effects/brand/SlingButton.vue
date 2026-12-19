<template>
  <span ref="root" class="sling-button" :style="variables">
    <svg class="sling-button__fx" :viewBox="`${-extent} ${-extent} ${2 * extent} ${2 * extent}`" aria-hidden="true">
      <g class="sling-button__tension" opacity="0">
        <path class="sling-button__band" /><path class="sling-button__band sling-button__band--hot" />
      </g>
      <circle class="sling-button__well" :r="wellRadius" />
      <circle class="sling-button__arc" :r="wellRadius" pathLength="1" stroke-dasharray="0 1" opacity="0" />
    </svg>
    <span v-for="i in Math.max(0, Math.round(particles))" :key="i" class="sling-button__dot" aria-hidden="true" />
    <span class="sling-button__move">
      <button ref="pad" type="button" class="sling-button__pad" :aria-label="ariaLabel" :aria-describedby="hintId" :disabled="disabled">
        <span class="sling-button__face"><span class="sling-button__icon">
          <slot><svg :width="Math.round(size * .4)" :height="Math.round(size * .4)" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 20V4M5 11l7-7 7 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg></slot>
        </span></span>
      </button>
    </span>
    <span :id="hintId" class="sling-button__sr">按 Enter 或空格进入，或拖拽蓄力后释放；按 Escape 取消拖拽。</span>
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch, type PropType } from "vue";
import { bindSling } from "./sling-button/controller";
import type { SlingSettings } from "./sling-button/types";

const props = defineProps({
  padColor: { type: String, default: "#f5f5f5" },
  iconColor: { type: String, default: "#18181b" },
  accentColor: { type: String, default: "#f5f5f5" },
  wellColor: { type: String, default: "#27272a" },
  bandColor: { type: String, default: "#52525b" },
  size: { type: Number, default: 48 },
  strokeWidth: { type: Number, default: 3 },
  armAt: { type: Number, default: 48 },
  maxPull: { type: Number, default: 160 },
  launchSpeed: { type: Number, default: 2600 },
  recoil: { type: Number, default: 0.2 },
  flight: { type: Number, default: 120 },
  particles: { type: Number, default: 14 },
  spread: { type: Number, default: 60 },
  axis: { type: String as PropType<SlingSettings["axis"]>, default: "any" },
  tapSends: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
  ariaLabel: { type: String, default: "登录平台" },
});
const emit = defineEmits<{ (event: "send"): void }>();
const root = ref<HTMLElement | null>(null), pad = ref<HTMLButtonElement | null>(null);
const hintId = useId();
const wellRadius = computed(() => props.size / 2 + 4 + props.strokeWidth);
const extent = computed(() => wellRadius.value + props.strokeWidth + 2);
const variables = computed(() => ({
  "--sl-size": `${props.size}px`, "--sl-svg": `${2 * extent.value}px`, "--sl-pad": props.padColor,
  "--sl-icon": props.iconColor, "--sl-accent": props.accentColor, "--sl-well": props.wellColor,
  "--sl-band": props.bandColor, "--sl-stroke": `${props.strokeWidth}px`, "--sl-dot": `${Math.max(6, Math.round(props.size / 7))}px`,
}));
let controller: ReturnType<typeof bindSling> | null = null;
onMounted(() => {
  if (root.value && pad.value) controller = bindSling(root.value, pad.value, () => ({ ...props }), () => emit("send"));
});
watch(() => [props.size, props.strokeWidth, props.armAt, props.maxPull, props.axis, props.disabled], () => controller?.reset());
defineExpose({ activate: () => controller?.activate() });
onBeforeUnmount(() => controller?.dispose());
</script>

<style scoped src="./sling-button/SlingButton.css"></style>
