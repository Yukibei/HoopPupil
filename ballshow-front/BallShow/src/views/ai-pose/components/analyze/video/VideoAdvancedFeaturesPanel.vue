<template>
  <section class="advanced-features-panel">
    <header class="advanced-features-panel__header">
      <div class="advanced-features-panel__heading">
        <h4 class="advanced-features-panel__title">高级特征联判</h4>
        <p class="advanced-features-panel__subtitle">
          当前展示基线已升级为 6 个正式样例，左右偏样例按正式样例展示；`V1-U01` 继续只作为参考样例保留。
        </p>
      </div>
      <div class="advanced-features-panel__badge">
        <span>{{ advancedFeatures.availableCount }}/3 已建立</span>
        <strong v-if="sampleCase">{{ sampleCase.name }}</strong>
      </div>
    </header>

    <div class="advanced-features-panel__sample-strip">
      <article
        v-for="item in frozenCases"
        :key="item.key"
        class="advanced-features-panel__sample-chip"
        :class="{ 'is-active': sampleCase?.key === item.key }"
      >
        <span class="advanced-features-panel__sample-name">{{ item.name }}</span>
        <strong>{{ item.role }}</strong>
      </article>
      <article
        v-for="item in referenceCases"
        :key="item.key"
        class="advanced-features-panel__sample-chip is-pending"
        :class="{ 'is-active': referenceCase?.key === item.key }"
      >
        <span class="advanced-features-panel__sample-name">{{ item.name }}</span>
        <strong>{{ item.role }}</strong>
      </article>
    </div>

    <div class="advanced-features-panel__grid">
      <article
        v-for="card in featureCards"
        :key="card.key"
        class="advanced-features-panel__card"
        :class="`tone-${card.status.tone}`"
      >
        <div class="advanced-features-panel__card-head">
          <div>
            <span class="advanced-features-panel__card-kicker">{{ card.title }}</span>
            <h5 class="advanced-features-panel__card-title">{{ card.subtitle }}</h5>
          </div>
          <span class="advanced-features-panel__status">{{ card.status.label }}</span>
        </div>

        <p class="advanced-features-panel__summary">{{ card.feature.summary }}</p>
        <p v-if="!card.feature.available" class="advanced-features-panel__reason">{{ card.feature.reason }}</p>

        <div class="advanced-features-panel__metrics">
          <div v-for="metric in card.metrics" :key="metric.label" class="advanced-features-panel__metric">
            <span>{{ metric.label }}</span>
            <strong>{{ metric.value }}</strong>
          </div>
        </div>
      </article>
    </div>

    <footer class="advanced-features-panel__footer">
      <div v-if="sampleCase" class="advanced-features-panel__expectation">
        <span>当前样例基线</span>
        <strong>{{ sampleCase.name }} · {{ sampleCase.expectation }}</strong>
      </div>
      <div class="advanced-features-panel__expectation is-muted">
        <span>参考样例</span>
        <strong>{{ referenceCase ? `${referenceCase.name} · ${referenceCase.expectation}` : 'V1-U01 仅作参考，不纳入当前正式验收。' }}</strong>
      </div>
    </footer>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import {
  buildAdvancedFeatureCards,
  FROZEN_ADVANCED_FEATURE_CASES,
  getAdvancedFeatureAvailabilityMeta,
  REFERENCE_ADVANCED_FEATURE_CASES
} from '@/views/ai-pose/composables/poseAdvancedFeaturesSupport'

const props = defineProps({
  advancedFeatures: { type: Object, required: true }
})

const frozenCases = FROZEN_ADVANCED_FEATURE_CASES
const referenceCases = REFERENCE_ADVANCED_FEATURE_CASES

const sampleCase = computed(() => props.advancedFeatures?.sampleCase || null)
const referenceCase = computed(() => props.advancedFeatures?.referenceCase || null)
const featureCards = computed(() => buildAdvancedFeatureCards(props.advancedFeatures).map((card) => ({
  ...card,
  status: getAdvancedFeatureAvailabilityMeta(card.feature)
})))
</script>

<style scoped lang="scss" src="./video-advanced-features-panel.scss"></style>
