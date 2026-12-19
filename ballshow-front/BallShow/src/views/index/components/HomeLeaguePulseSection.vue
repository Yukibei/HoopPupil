<template>
  <section v-if="section?.cards?.length" class="section league-pulse">
    <div class="section-header">
      <h3 class="section-title">
        <el-icon><TrendCharts /></el-icon>
        {{ section.title }}
      </h3>
      <button
        v-if="section.actionLabel"
        class="section-link section-link--primary"
        @click="emit('select', { routePath: section.actionPath, query: section.actionQuery })"
      >
        {{ section.actionLabel }}
        <el-icon><ArrowRight /></el-icon>
      </button>
    </div>

    <div class="league-pulse-grid">
      <article
        v-for="card in section.cards"
        :key="card.key"
        class="league-pulse-card bs-card clickable"
        :class="`league-pulse-card--${card.variant}`"
        @click="emit('select', card)"
      >
        <div class="league-pulse-card__glow"></div>
        <div class="league-pulse-card__top">
          <div class="league-pulse-card__intro">
            <span class="league-pulse-card__eyebrow">{{ card.eyebrow }}</span>
            <h4 class="league-pulse-card__title">{{ card.title }}</h4>
          </div>
          <span class="league-pulse-card__badge">{{ card.badge }}</span>
        </div>

        <div class="league-pulse-card__hero">
          <img
            v-if="card.heroImageUrl"
            :src="card.heroImageUrl"
            alt=""
            class="league-pulse-card__hero-image"
            @error="hideImage"
          />
          <div class="league-pulse-card__hero-copy">
            <p class="league-pulse-card__headline">{{ card.headline }}</p>
            <p class="league-pulse-card__meta">{{ card.meta }}</p>
          </div>
        </div>

        <div class="league-pulse-list">
          <div
            v-for="item in card.items"
            :key="item.key"
            class="league-pulse-item"
          >
            <div class="league-pulse-item__left">
              <img
                v-if="item.imageUrl"
                :src="item.imageUrl"
                alt=""
                class="league-pulse-item__image"
                @error="hideImage"
              />
              <div class="league-pulse-item__copy">
                <span class="league-pulse-item__label">{{ item.label }}</span>
                <span class="league-pulse-item__name">{{ item.name }}</span>
              </div>
            </div>
            <div class="league-pulse-item__right">
              <span class="league-pulse-item__value">{{ item.value }}</span>
              <span class="league-pulse-item__detail">{{ item.detail }}</span>
            </div>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
import { ArrowRight, TrendCharts } from '@element-plus/icons-vue'

defineProps({
  section: {
    type: Object,
    default: () => ({ cards: [] })
  }
})

const emit = defineEmits(['select'])

function hideImage(event) {
  event.target.style.display = 'none'
}
</script>
<style lang="scss" src="./homeLeaguePulseSection.scss"></style>
