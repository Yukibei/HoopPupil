<template>
  <Teleport to="body">
    <div ref="stage" class="landing-basketball-stage">
      <div ref="orb" class="landing-basketball-orb" aria-hidden="true">
        <span class="landing-basketball-shadow"></span>
        <canvas ref="canvas" class="landing-basketball-canvas"></canvas>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import type { BasketballScene } from "./scene";
import { createBasketballStory } from "../../composables/basketball/motion";

const props = defineProps<{ root: HTMLElement }>();
const stage = ref<HTMLElement | null>(null);
const orb = ref<HTMLElement | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);
let cancelled = false;
let scene: BasketballScene | undefined;
let disposeMotion: (() => void) | undefined;

onMounted(async () => {
  if (!canvas.value || !orb.value || !stage.value) return;
  try {
    const { createBasketballScene } = await import("./scene");
    if (cancelled) return;
    const loaded = await createBasketballScene(canvas.value);
    if (cancelled) { loaded.dispose(); return; }
    scene = loaded;
    disposeMotion = createBasketballStory(props.root, stage.value, orb.value, loaded.render);
  } catch (error) {
    console.error("首页篮球模型加载失败", error);
  }
});

onBeforeUnmount(() => {
  cancelled = true;
  disposeMotion?.();
  scene?.dispose();
});
</script>

<style lang="scss">
.landing-basketball-stage {
  position: fixed; inset: 0; z-index: 35; pointer-events: none;
  overflow: hidden; visibility: hidden; contain: strict;
}
.landing-basketball-orb {
  position: absolute; top: 0; left: 0; width: 480px; height: 480px;
  transform-origin: center; will-change: transform, opacity;
}
.landing-basketball-canvas { display: block; position: relative; width: 100%; height: 100%; transform-origin: center 96%; }
.landing-basketball-grip {
  position: absolute; top: 0; left: 0; padding: 0; border: 0; border-radius: 50%;
  background: transparent; pointer-events: none; visibility: hidden;
  touch-action: none; user-select: none; cursor: grab;
}
.landing-basketball-grip:focus-visible { outline: 2px solid #42669a; outline-offset: 7px; }
.landing-basketball-grip[data-held] { cursor: grabbing; }
.landing-basketball-shadow {
  position: absolute; width: 72%; height: 9%; bottom: -5%; left: 14%;
  border-radius: 50%; background: radial-gradient(ellipse, rgb(70 36 15 / 22%), transparent 70%);
  filter: blur(8px); transform: scaleY(.6);
}
</style>
