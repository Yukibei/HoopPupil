<template>
  <div class="hero-stage">
    <div class="stage-visual">
      <div class="stage-visual-frame">
        <div class="stage-rings"></div>
        <div class="stage-image-shell">
          <img :src="hero.image" :alt="hero.spotlight" class="stage-image" loading="eager" decoding="async" />
        </div>
      </div>
      <div class="stage-thumbs">
        <div v-for="(thumb, index) in hero.gallery" :key="`${thumb}-${index}`" class="stage-thumb-wrap">
          <div class="stage-thumb-button">
            <span class="stage-thumb-button__surface">
              <span class="stage-thumb-button__dots" aria-hidden="true"></span>
              <span
                :class="[
                  'stage-thumb-button__image',
                  {
                    'stage-thumb-button__image--first': index === 0,
                    'stage-thumb-button__image--second': index === 1,
                    'stage-thumb-button__image--third': index === 2
                  }
                ]"
              >
                <img :src="thumb" :alt="`${hero.spotlight}-${index + 1}`" />
              </span>
            </span>
          </div>
          <span class="stage-thumb-shadow" aria-hidden="true"></span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  hero: {
    type: Object,
    required: true
  }
})
</script>

<style scoped src="./hero-stage.scss"></style>
