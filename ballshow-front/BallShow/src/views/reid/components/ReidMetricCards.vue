<template>
  <div class="reid-metric-grid" :style="{ '--metric-columns': columns }">
    <article
      v-for="item in items"
      :key="item.key"
      class="metric-card bs-card"
      :style="{ '--metric-accent': item.color || 'var(--bs-primary)' }"
    >
      <div class="metric-card__glow"></div>
      <div class="metric-card__head">
        <div class="metric-card__icon">
          <el-icon :size="18">
            <component :is="item.icon" />
          </el-icon>
        </div>
        <span class="metric-card__label">{{ item.label }}</span>
      </div>
      <strong class="metric-card__value">{{ item.value }}</strong>
      <span class="metric-card__helper">{{ item.helper }}</span>
    </article>
  </div>
</template>

<script setup>
defineProps({
  items: { type: Array, default: () => [] },
  columns: { type: Number, default: 4 }
})
</script>

<style scoped>
.reid-metric-grid {
  display: grid;
  grid-template-columns: repeat(var(--metric-columns), minmax(0, 1fr));
  gap: 14px;
}

.metric-card {
  position: relative;
  overflow: hidden;
  min-height: 138px;
  padding: 18px;
}

.metric-card__glow {
  position: absolute;
  inset: auto -42px -54px auto;
  width: 124px;
  height: 124px;
  border-radius: 999px;
  background: radial-gradient(circle, color-mix(in srgb, var(--metric-accent) 22%, transparent) 0%, transparent 72%);
  pointer-events: none;
}

.metric-card__head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
}

.metric-card__icon {
  width: 34px;
  height: 34px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--metric-accent);
  background: color-mix(in srgb, var(--metric-accent) 14%, var(--bs-bg-dark-hover));
  border: 1px solid color-mix(in srgb, var(--metric-accent) 22%, transparent);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 28%, transparent);
}

.metric-card__label {
  font-size: var(--bs-font-sm);
  font-weight: 600;
  color: var(--bs-text-secondary);
}

.metric-card__value {
  display: block;
  margin-bottom: 8px;
  font-size: clamp(26px, 2.2vw, 34px);
  line-height: 1;
  color: var(--bs-text-primary);
  letter-spacing: -0.03em;
}

.metric-card__helper {
  display: block;
  position: relative;
  z-index: 1;
  font-size: var(--bs-font-xs);
  line-height: 1.6;
  color: var(--bs-text-tertiary);
}

@media (max-width: 1200px) {
  .reid-metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .reid-metric-grid {
    grid-template-columns: 1fr;
  }

  .metric-card {
    min-height: 124px;
  }
}
</style>
