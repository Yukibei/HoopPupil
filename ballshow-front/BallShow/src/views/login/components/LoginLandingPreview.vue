<template>
  <div class="landing-preview">
    <section id="landing-products" class="preview-products preview-container" aria-labelledby="products-title">
      <header class="preview-heading" data-landing-reveal>
        <div data-ball-avoid><p class="preview-eyebrow">BUILT FOR THE GAME</p><h2 id="products-title">认真对待，<br />每一份篮球热爱。</h2></div>
        <p class="preview-description" data-ball-avoid>从第一次按下录制，到下一次带着目标上场，把视频里的发现带进真实的练习。看清一次出手，记录一场训练，让分析、行动和交流，连成你的篮球日常。</p>
      </header>
      <div class="preview-showcase">
        <article v-for="(item, index) in highlights" :key="item.title"
          class="preview-story" data-ball-avoid :class="`is-story-${index + 1}`">
          <div class="preview-story-image">
            <img :src="item.image" :alt="item.alt" loading="lazy" />
            <span class="preview-badge" :class="{ 'is-lime': index === 1 }">
              <component :is="storyIcons[index]" aria-hidden="true" />{{ item.category }}
            </span>
            <button class="preview-glass-action" type="button" :aria-label="`登录体验${item.category}`" @click="emit('get-started')">
              <TopRight aria-hidden="true" />
            </button>
          </div>
          <div class="preview-story-copy">
            <div><h3>{{ item.title }}</h3><p>{{ item.text }}</p></div>
          </div>
        </article>
      </div>
      <section id="landing-features" class="preview-features" aria-labelledby="features-title">
        <header class="preview-feature-heading"><div>
          <p class="preview-eyebrow">THE WAY YOU PLAY</p><h2 id="features-title" class="basketball-flow-title" data-ball-flow>从看懂，到练好。</h2>
          <p class="preview-feature-intro" data-ball-avoid>看懂影像中的细节，尝试训练里的变化，再把经验带回比赛。<br />每一次回看、出手与分享，都在接近更熟悉的自己。<span lang="en">A closer look. A better practice. Your next game.</span></p></div>
        </header>
        <div class="preview-feature-list">
          <div v-for="item in features" :key="item.title" class="preview-feature-row">
          <article class="preview-feature" data-ball-avoid>
            <img class="preview-feature-thumb" :src="item.image" :alt="item.title" loading="lazy" />
            <div><p class="preview-feature-meta">{{ item.meta }}</p><h3>{{ item.title }}</h3><p>{{ item.text }}</p></div>
            <button class="preview-cta" type="button" @click="emit('get-started')">{{ item.cta }} <TopRight aria-hidden="true" /></button>
          </article>
          </div>
        </div>
      </section>
    </section>
    <LandingArchive />
    <LandingCommunity @get-started="emit('get-started')" />
    <LandingFooter @get-started="emit('get-started')" />
  </div>
</template>

<script setup lang="ts">
import { Aim, TopRight, TrendCharts, VideoPlay } from "@element-plus/icons-vue";
import LandingArchive from "./preview/LandingArchive.vue";
import LandingCommunity from "./preview/LandingCommunity.vue";
import LandingFooter from "./preview/LandingFooter.vue";
import { features, highlights } from "../data/landingContent";

const emit = defineEmits<{ (event: "get-started"): void }>();
const storyIcons = [VideoPlay, Aim, TrendCharts];

</script>
