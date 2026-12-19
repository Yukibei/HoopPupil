<template>
  <main ref="landingRoot" class="landing-screen">
    <LoginLandingSplash v-if="!splashComplete" @complete="splashComplete = true" />
    <header class="landing-navbar" :class="{ 'is-active': splashComplete, 'is-light': lightNavigation }">
      <button type="button" class="landing-brand" aria-label="智瞳篮途，返回页首" @click="scrollToTop">
        <img src="/logo.png" alt="" class="landing-brand-mark" />
        <span class="landing-brand-copy"><strong>智瞳篮途</strong><small>HOOP PUPIL</small></span>
      </button>
      <nav class="landing-navbar-nav" aria-label="页面导航">
        <a v-for="item in heroNavItems" :key="item.section" class="landing-nav-link"
          :href="`#${item.section}`" @click.prevent="showPreview(item.section)">{{ item.label }}</a>
      </nav>
      <div class="landing-entry-action">
        <button type="button" class="landing-entry-label" @click="entrySling?.activate()">登录平台</button>
        <SlingButton ref="entrySling" :size="44" :arm-at="40" :max-pull="144" :flight="90"
          :pad-color="lightNavigation ? '#18181b' : '#f5f5f5'"
          :icon-color="lightNavigation ? '#ffffff' : '#18181b'"
          :accent-color="lightNavigation ? '#18181b' : '#f5f5f5'"
          :well-color="lightNavigation ? '#dde0e5' : '#ffffff25'"
          :band-color="lightNavigation ? '#52525b' : '#d4d4d8'" @send="emit('get-started')" />
      </div>
    </header>
    <LoginLandingHero @get-started="emit('get-started')" @explore="showPreview('landing-products')" />
    <LandingTransition />
    <LandingBasketball v-if="landingRoot" :root="landingRoot" />
    <div id="landing-preview" class="landing-section-anchor">
      <LoginLandingPreview @get-started="emit('get-started')" />
    </div>
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import LoginLandingPreview from "./LoginLandingPreview.vue";
import LoginLandingHero from "./LoginLandingHero.vue";
import SlingButton from "@/components/effects/brand/SlingButton.vue";
import LoginLandingSplash from "./LoginLandingSplash.vue";
import LandingTransition from "./preview/LandingTransition.vue";
import LandingBasketball from "./basketball/LandingBasketball.vue";
import { useLandingMotion } from "../composables/useLandingMotion";


const emit = defineEmits<{ (event: "get-started"): void }>();
const landingRoot = ref<HTMLElement | null>(null);
const entrySling = ref<{ activate: () => void } | null>(null);

const splashComplete = ref(false);
const { lightNavigation } = useLandingMotion(landingRoot);
const heroNavItems = [
  { label: "产品能力", section: "landing-products" },
  { label: "视觉档案", section: "landing-archive" },
  { label: "社区交流", section: "landing-feedback" },
] as const;

function showPreview(section: string) {
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
  landingRoot.value?.querySelector(`#${section}`)?.scrollIntoView({ behavior, block: "start" });
}
function scrollToTop() {
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
  window.scrollTo({ top: 0, behavior });
}
const previousScrollRestoration = history.scrollRestoration;
history.scrollRestoration = "manual";
let resetScrollFrame = 0;
function resetScrollPosition() {
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
}
onMounted(() => {
  resetScrollPosition();
  resetScrollFrame = requestAnimationFrame(resetScrollPosition);
  window.addEventListener("pageshow", resetScrollPosition);
  splashComplete.value = sessionStorage.getItem("hooppupil-landing-intro") === "seen";
});
onBeforeUnmount(() => {
  cancelAnimationFrame(resetScrollFrame);
  window.removeEventListener("pageshow", resetScrollPosition);
  history.scrollRestoration = previousScrollRestoration;
});
</script>
