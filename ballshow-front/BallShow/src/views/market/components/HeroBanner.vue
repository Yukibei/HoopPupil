<template>
  <section class="hero-banner">
    <div class="hero-halo hero-halo--left"></div>
    <div class="hero-halo hero-halo--right"></div>
    <div class="hero-layout">
      <div class="hero-copy">
        <div class="hero-topline">
          <StageFlipLabel :text="currentHero.badge" />
          <span class="hero-serial">{{ currentHero.serial }}</span>
        </div>
        <p class="hero-kicker">{{ currentHero.kicker }}</p>
        <h1 class="hero-title">
          <span>篮途</span>
          <span class="hero-title__accent">商城</span>
        </h1>
        <div class="hero-title-blob" aria-hidden="true"></div>
        <p class="hero-desc">{{ currentHero.desc }}</p>
        <div class="hero-proof" aria-label="商城风格">
          <span class="hero-proof__tag">球场实战</span>
          <span class="hero-proof__tag">日常穿搭</span>
          <span class="hero-proof__tag">风格收藏</span>
        </div>
      </div>
      <HeroStage :hero="currentHero" />
    </div>
    <div class="hero-ticker">
      <div class="hero-ticker__marquee">
        <div
          v-for="trackIndex in 2"
          :key="trackIndex"
          class="hero-ticker__track"
          :aria-hidden="trackIndex === 2 ? 'true' : undefined"
        >
          <span
            v-for="item in tickerItems"
            :key="`${trackIndex}-${item}`"
            class="hero-ticker__item"
          >
            {{ item }}
          </span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import StageFlipLabel from '@/components/ui/StageFlipLabel.vue'
import HeroStage from './hero/HeroStage.vue'
import { HERO_PRESETS } from './hero/heroPresets'

const props = defineProps({
  activeBrand: { type: String, default: '' },
})

const currentHero = computed(() => HERO_PRESETS[props.activeBrand] || HERO_PRESETS.default)

const tickerItems = computed(() => [
  `${props.activeBrand || '全品牌'} 新上橱窗已更新`,
  'AI 鉴定护航 99.1%',
  `本周成交热度 ${currentHero.value.heat}`,
  `趋势涨幅 ${currentHero.value.drop}`,
  '热门尺码 42 / 43 / 44 快速流转'
])
</script>

<style scoped src="./hero/hero-banner.scss"></style>
