<template>
  <div ref="container" class="elastic-mesh" role="img" :aria-label="text">
    <span v-if="!ready" class="elastic-mesh__text" aria-hidden="true">{{ text }}</span>
    <canvas ref="canvas" class="elastic-mesh__canvas" :class="{ 'is-ready': ready }" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch, type PropType } from "vue";
import type { MeshSettings } from "./elastic-mesh/types";
import type { createElasticMesh } from "./elastic-mesh/engine";

const props = defineProps({
  text: { type: String, default: "HOOPPUPIL" },
  fit: { type: String as PropType<MeshSettings["fit"]>, default: "contain" },
  fontFamily: { type: String, default: "'Arial Black', 'DM Sans', sans-serif" },
  fontWeight: { type: Number, default: 900 },
  color: { type: String, default: "#c7d4e6" },
  material: { type: String as PropType<MeshSettings["material"]>, default: "chrome" },
  inflate: { type: Number, default: 1 },
  stiffness: { type: Number, default: 0.5 },
  wobble: { type: Number, default: 0.6 },
  grabRadius: { type: Number, default: 70 },
  stretch: { type: Number, default: 0.5 },
  press: { type: Number, default: 0.5 },
  shadow: { type: Number, default: 0.5 },
  intro: { type: Boolean, default: true },
  theme: { type: String as PropType<MeshSettings["theme"]>, default: "light" },
  dpr: { type: Number, default: 1.5 },
});
const container = ref<HTMLElement | null>(null), canvas = ref<HTMLCanvasElement | null>(null);
const ready = ref(false);
let engine: ReturnType<typeof createElasticMesh> = null;
let alive = true;
onMounted(async () => {
  const { createElasticMesh } = await import("./elastic-mesh/engine");
  if (!alive || !container.value || !canvas.value) return;
  engine = createElasticMesh(container.value, canvas.value, () => ({ ...props }), value => { ready.value = value; });
});
watch(() => [props.text, props.fit, props.fontFamily, props.fontWeight], () => engine?.update(true));
watch(() => [props.color, props.material, props.inflate, props.stiffness, props.wobble, props.grabRadius,
  props.stretch, props.press, props.shadow, props.intro, props.theme, props.dpr], () => engine?.update(false));
onBeforeUnmount(() => { alive = false; engine?.dispose(); });
</script>

<style scoped>
.elastic-mesh { position: relative; width: 100%; height: 100%; overflow: hidden; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.elastic-mesh__canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; opacity: 0; }
.elastic-mesh__canvas.is-ready { opacity: 1; }
.elastic-mesh__text { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; color: #8997aa; font: 900 clamp(28px, 9vw, 132px)/1 'Arial Black', sans-serif; white-space: pre-line; }
</style>
