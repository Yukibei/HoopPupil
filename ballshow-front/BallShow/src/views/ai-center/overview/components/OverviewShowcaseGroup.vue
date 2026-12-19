<template>
  <section class="showcase-group" :class="[{ 'is-dark': isDark }, `showcase-group--${group.layout}`]">
    <div class="showcase-group__head">
      <OverviewFlipTag
        class="showcase-group__tag"
        :label="group.eyebrow"
        :is-dark="isDark"
        size="sm"
        mode="word"
      />
      <h3>{{ group.title }}</h3>
      <p>{{ group.summary }}</p>
    </div>

    <div class="showcase-group__grid">
      <template v-if="group.layout === 'spotlight' && group.items.length === 2">
        <OverviewShowcaseCard
          :item="group.items[0]"
          :is-dark="isDark"
          @select="emit('select', $event)"
        />
        <OverviewMorphLoader class="showcase-group__morph-loader" />
        <OverviewShowcaseCard
          :item="group.items[1]"
          :is-dark="isDark"
          @select="emit('select', $event)"
        />
      </template>

      <template v-else>
        <OverviewShowcaseCard
          v-for="item in group.items"
          :key="item.title"
          :item="item"
          :is-dark="isDark"
          @select="emit('select', $event)"
        />
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import OverviewFlipTag from './OverviewFlipTag.vue'
import OverviewMorphLoader from './OverviewMorphLoader.vue'
import OverviewShowcaseCard from './OverviewShowcaseCard.vue'
import type { OverviewShowcaseGroup } from '../overviewContent'

defineProps<{
  group: OverviewShowcaseGroup
  isDark: boolean
}>()

const emit = defineEmits<{
  select: [path: string]
}>()
</script>

<style scoped lang="scss">
.showcase-group {
  display: grid;
  align-content: start;
  gap: 18px;
  padding: 22px;
  border: 1px solid rgba(32, 60, 118, 0.08);
  border-radius: 28px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.8), rgba(250, 252, 255, 0.78));
}

.showcase-group.is-dark {
  border-color: rgba(154, 106, 120, 0.14);
  background:
    linear-gradient(180deg, rgba(27, 18, 22, 0.88), rgba(17, 11, 14, 0.84));
}

.showcase-group__head {
  display: grid;
  gap: 8px;
}

.showcase-group__tag {
  justify-self: start;
  width: fit-content;
}

.showcase-group__eyebrow,
.showcase-group__head h3,
.showcase-group__head p {
  margin: 0;
}

.showcase-group__eyebrow {
  width: fit-content;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(52, 92, 255, 0.08);
  color: #345cff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.showcase-group__head h3 {
  color: #122545;
  font-size: 28px;
  line-height: 1.12;
  letter-spacing: -0.03em;
}

.showcase-group__head p {
  color: #5d6d86;
  font-size: 15px;
  line-height: 1.72;
}

.showcase-group.is-dark .showcase-group__eyebrow {
  background: rgba(196, 107, 127, 0.16);
  color: #f3c7d3;
}

.showcase-group.is-dark .showcase-group__head h3 {
  color: #f5f7ff;
}

.showcase-group.is-dark .showcase-group__head p {
  color: #aab2c8;
}

.showcase-group__grid {
  display: grid;
  gap: 14px;
}

.showcase-group--spotlight .showcase-group__grid {
  position: relative;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-content: start;
  align-items: stretch;
}

.showcase-group--journey .showcase-group__grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  align-content: start;
}

.showcase-group__morph-loader {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 3;
  justify-self: center;
  align-self: center;
  transform: translate(-50%, -50%);
}

@media (max-width: 1280px) {
  .showcase-group--journey .showcase-group__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 1180px) {
  .showcase-group--spotlight .showcase-group__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .showcase-group__morph-loader {
    display: none;
  }
}

@media (max-width: 960px) {
  .showcase-group--spotlight .showcase-group__grid,
  .showcase-group--journey .showcase-group__grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .showcase-group {
    padding: 16px;
    border-radius: 22px;
  }

  .showcase-group__head h3 {
    font-size: 24px;
  }
}
</style>
