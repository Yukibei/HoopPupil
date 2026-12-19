<template>
  <section id="landing-archive" class="preview-archive" aria-labelledby="archive-title">
    <header class="preview-heading preview-container" data-landing-reveal>
      <div data-ball-avoid><p class="preview-eyebrow">THE ARCHIVE</p><h2 id="archive-title">有些瞬间，<br />看过就忘不掉。</h2></div>
      <p class="preview-description" data-ball-avoid>第一次模仿的动作，反复看过的回合，还有那些一眼就能认出的身影。影像把一个瞬间留下，也把上场的冲动传给下一代。<span class="preview-description-english" lang="en">The moments stay. The game moves on.</span></p>
    </header>
    <div class="preview-flex-gallery">
      <FlexCarousel :items="items" preset="liquid" :intro="reducedMotion ? 'none' : 'rise'"
        :card-height="0.5" :gap="12" :radius="24" :squeeze="0.2" :focus-on-click="true"
        :captions="true" :autoplay="false" :capture-wheel="false" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { usePreferredReducedMotion } from "@vueuse/core";
import { computed } from "vue";
import FlexCarousel from "@/components/effects/FlexCarousel.vue";
import { gallery } from "../../data/landingContent";

const items = gallery.map(item => ({ src: item.image, alt: item.text, title: item.text }));
const preference = usePreferredReducedMotion();
const reducedMotion = computed(() => preference.value === "reduce");

</script>
