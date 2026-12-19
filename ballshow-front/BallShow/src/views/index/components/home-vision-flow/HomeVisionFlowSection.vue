<template>
  <section v-if="stages.length" class="section vision-flow">
    <div class="vision-flow__shell">
      <div class="vision-flow__header">
        <div class="vision-flow__copy">
          <div class="vision-flow__heading">
            <p class="vision-flow__eyebrow">{{ displayEyebrow }}</p>
            <h3 class="section-title vision-flow__title">
              <span class="vision-flow__title-icon"><el-icon><DataAnalysis /></el-icon></span>
              <span class="vision-flow__title-text">{{ displayTitle }}</span>
            </h3>
          </div>
          <div class="vision-flow__title-row">
            <button
              v-if="section.actionLabel"
              class="vision-flow__action"
              type="button"
              @click="emit('select', { routePath: section.actionPath, query: section.actionQuery })"
            >
              {{ section.actionLabel }}<el-icon><ArrowRight /></el-icon>
            </button>
          </div>
          <div class="vision-flow__subtitle-wrap">
            <span class="vision-flow__subtitle-line"></span>
            <p class="vision-flow__subtitle">{{ displaySubtitle }}</p>
          </div>
        </div>

        <div class="vision-flow__metrics">
          <article v-for="item in section.metrics" :key="item.label" class="vision-flow-metric">
            <span class="vision-flow-metric__label">{{ item.label }}</span>
            <strong class="vision-flow-metric__value">{{ item.value }}</strong>
            <span class="vision-flow-metric__helper">{{ item.helper }}</span>
          </article>
        </div>
      </div>

      <div class="vision-flow__main" @mouseenter="pauseAutoCycle" @mouseleave="resumeAutoCycle">
        <article class="vision-screen">
          <div class="vision-screen__toolbar">
            <span class="vision-screen__mode">{{ activeStage.scene.frameLabel }}</span>
            <span class="vision-screen__meta">{{ activeStage.scene.frameMeta }}</span>
          </div>

          <div class="vision-screen__frame" :style="{ '--step-accent': activeStage.accent }">
            <Transition name="vision-screen" mode="out-in">
              <div :key="activeStage.key" class="vision-screen__media">
                <div class="vision-screen__backdrop" :style="getBackdropStyle(activeStage.scene)"></div>
                <img
                  :src="activeStage.scene.image"
                  :alt="activeStage.title"
                  class="vision-screen__image"
                  :style="getImageStyle(activeStage.scene)"
                />
                <div class="vision-screen__scrim"></div>
                <div
                  v-for="overlay in activeStage.scene.overlays"
                  :key="`${activeStage.key}-${overlay.label}`"
                  class="vision-screen__overlay"
                  :class="`vision-screen__overlay--${overlay.tone}`"
                  :style="getOverlayStyle(overlay)"
                >
                  <span>{{ overlay.label }}</span>
                </div>
                <div class="vision-screen__scanline"></div>
                <div class="vision-screen__glass">
                  <div class="vision-screen__glass-top">
                    <span class="vision-screen__glass-tag">{{ activeStage.eyebrow }}</span>
                    <span class="vision-screen__glass-index">{{ activeStage.index }}</span>
                    <span class="vision-screen__glass-duration">{{ activeStage.duration }}</span>
                  </div>
                  <h4 class="vision-screen__headline">{{ activeStage.scene.headline }}</h4>
                  <p class="vision-screen__description">{{ activeStage.scene.description }}</p>
                  <p class="vision-screen__status">{{ activeStage.status }}</p>
                  <div class="vision-screen__proofs">
                    <span v-for="proof in activeStage.proofs" :key="proof" class="vision-screen__proof">{{ proof }}</span>
                  </div>
                  <button class="vision-screen__trigger" type="button" @click="emit('select', activeStage)">
                    &#25171;&#24320;&#24403;&#21069;&#29615;&#33410;<el-icon><ArrowRight /></el-icon>
                  </button>
                </div>
              </div>
            </Transition>
          </div>
        </article>

        <aside class="vision-rail" :style="{ '--step-accent': activeStage.accent }">
          <div class="vision-rail__head">
            <span class="vision-rail__label">{{ section.workflowLabel }}</span>
            <span class="vision-rail__count">{{ activeStage.index }} / {{ stageCountLabel }}</span>
          </div>
          <p class="vision-rail__hint">{{ section.workflowHint }}</p>

          <div class="vision-rail__wheel">
            <button
              v-for="(stage, index) in stages"
              :key="stage.key"
              type="button"
              class="vision-step"
              :class="{ 'is-active': index === activeIndex }"
              :style="{ '--step-accent': stage.accent }"
              @focus="setActive(index)"
              @click="setActive(index)"
            >
              <span class="vision-step__dot"></span>
              <div class="vision-step__copy">
                <div class="vision-step__top">
                  <span class="vision-step__index">{{ stage.index }}</span>
                  <span class="vision-step__duration">{{ stage.duration }}</span>
                </div>
                <span class="vision-step__eyebrow">{{ stage.eyebrow }}</span>
                <h4 class="vision-step__title">{{ stage.title }}</h4>
                <p class="vision-step__summary">{{ stage.summary }}</p>
              </div>
            </button>
          </div>
        </aside>
      </div>

      <div class="vision-output">
        <div class="vision-output__head">
          <div>
            <p class="vision-output__label">{{ section.deliveryLabel }}</p>
            <h4 class="vision-output__title">{{ activeStage.title }}</h4>
            <p class="vision-output__hint">{{ section.deliveryHint }}</p>
          </div>
          <span class="vision-rail__focus-tag">{{ activeStage.eyebrow }}</span>
        </div>

        <div class="vision-output__meta">
          <span v-for="item in activeStage.scene.evidence" :key="item.label" class="vision-output__meta-chip">
            {{ item.label }} / {{ item.value }}
          </span>
        </div>

        <div class="vision-output__grid">
          <article
            v-for="card in activeStage.outputs"
            :key="`${activeStage.key}-${card.title}`"
            class="vision-output-card clickable"
            :class="`vision-output-card--${card.tone || 'default'}`"
            @click="emit('select', { routePath: card.routePath })"
          >
            <div class="vision-output-card__top">
              <span class="vision-output-card__label">{{ card.label }}</span>
              <span class="vision-output-card__chip">{{ activeStage.index }}</span>
            </div>
            <h5 class="vision-output-card__title">{{ card.title }}</h5>
            <p class="vision-output-card__detail">{{ card.detail }}</p>
            <strong class="vision-output-card__value">{{ card.value }}</strong>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowRight, DataAnalysis } from '@element-plus/icons-vue'

const EMPTY_STAGE = {
  key: 'empty',
  index: '00',
  eyebrow: '',
  title: '',
  summary: '',
  status: '',
  duration: '',
  accent: '#60a5fa',
  proofs: [],
  scene: { image: '', frameLabel: '', frameMeta: '', headline: '', description: '', stats: [], evidence: [], overlays: [] },
  outputs: []
}

const props = defineProps({ section: { type: Object, default: () => ({ stages: [], metrics: [] }) } })
const emit = defineEmits(['select'])
const displayEyebrow = computed(() => 'HOOP PUPIL WORKFLOW')
const displayTitle = computed(() => '智瞳工作流剧场')
const displaySubtitle = computed(() => '把比赛片段、目标锁定、AI 解读和内容落地，收进一条可回看、可追溯的球探判断链。')
const activeIndex = ref(0)
const autoPaused = ref(false)
const stages = computed(() => (Array.isArray(props.section?.stages) ? props.section.stages : []))
const activeStage = computed(() => stages.value[activeIndex.value] || stages.value[0] || EMPTY_STAGE)
const stageCountLabel = computed(() => String(stages.value.length).padStart(2, '0'))

let autoTimer = 0

function setActive(index) {
  if (index >= 0 && index < stages.value.length) activeIndex.value = index
}

function pauseAutoCycle() {
  autoPaused.value = true
}

function resumeAutoCycle() {
  autoPaused.value = false
}

function startAutoCycle() {
  stopAutoCycle()
  if (stages.value.length <= 1) return
  autoTimer = window.setInterval(() => {
    if (!autoPaused.value) activeIndex.value = (activeIndex.value + 1) % stages.value.length
  }, 5600)
}

function stopAutoCycle() {
  if (!autoTimer) return
  window.clearInterval(autoTimer)
  autoTimer = 0
}

function getBackdropStyle(scene = {}) {
  return { backgroundImage: scene.image ? `url(${scene.image})` : 'none', backgroundPosition: scene.backdropPosition || 'center center' }
}

function getImageStyle(scene = {}) {
  return { objectPosition: scene.imagePosition || 'center top' }
}

function getOverlayStyle(overlay) {
  return {
    '--step-accent': activeStage.value?.accent || '#60a5fa',
    top: overlay.top,
    left: overlay.left,
    width: overlay.width,
    height: overlay.height
  }
}

watch(stages, (nextStages) => {
  if (activeIndex.value >= nextStages.length) activeIndex.value = 0
  startAutoCycle()
})

onMounted(startAutoCycle)
onBeforeUnmount(stopAutoCycle)
</script>

<style lang="scss" src="./homeVisionFlowSection.scss"></style>
