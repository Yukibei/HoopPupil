<template>
  <div class="style-selector">
    <div class="style-selector__header">
      <div class="style-selector__title">风格模板</div>
      <div class="style-selector__tip">推荐先从“灌篮高手”开始，人物保真度更稳</div>
    </div>

    <div class="style-list">
      <button
        v-for="item in AVATAR_STYLE_OPTIONS"
        :key="item.value"
        type="button"
        class="style-item"
        :class="{ 'style-item--active': modelValue === item.value }"
        :style="{ '--style-accent': item.accent, '--style-gradient': item.gradient }"
        @click="$emit('update:modelValue', item.value)"
      >
        <div class="style-item__preview">
          <span class="style-item__badge">{{ item.badge }}</span>
          <div class="style-item__shine"></div>
          <div class="style-item__player"></div>
        </div>

        <div class="style-item__content">
          <div class="style-item__topline">
            <span class="style-item__label">{{ item.label }}</span>
            <el-tag v-if="modelValue === item.value" size="small" round effect="plain" type="primary">当前选择</el-tag>
          </div>
          <p class="style-item__desc">{{ item.desc }}</p>
          <div class="style-item__tags">
            <span v-for="tag in item.tags" :key="tag">{{ tag }}</span>
          </div>
        </div>
      </button>
    </div>
  </div>
</template>

<script setup>
import { AVATAR_STYLE_OPTIONS } from '../styleMeta'

defineProps({
  modelValue: { type: String, default: 'slam_dunk' }
})

defineEmits(['update:modelValue'])
</script>

<style scoped lang="scss">
.style-selector {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  flex: 1;
  overflow: hidden;
}

.style-selector__header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.style-selector__title {
  font-size: 14px;
  font-weight: 700;
  color: var(--bs-text-primary, #1f2937);
}

.style-selector__tip {
  font-size: 12px;
  color: var(--bs-text-secondary, #64748b);
}

.style-list {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 10px;
  min-height: 0;
  max-height: 252px;
  overflow-y: auto;
  padding-right: 4px;
}

.style-item {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr);
  align-items: stretch;
  gap: 12px;
  width: 100%;
  padding: 10px;
  min-height: 118px;
  text-align: left;
  cursor: pointer;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--bs-border, #e2e8f0) 88%, transparent);
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--bs-bg-dark, #ffffff) 96%, #ffffff 4%),
    color-mix(in srgb, var(--bs-bg-dark-hover, #f1f5f9) 92%, #ffffff 8%)
  );
  transition: all 0.24s ease;
}

.style-item:hover {
  border-color: color-mix(in srgb, var(--style-accent) 45%, white 55%);
  box-shadow: var(--bs-shadow-md, 0 10px 24px rgba(148, 163, 184, 0.14));
}

.style-item--active {
  border-color: color-mix(in srgb, var(--style-accent) 62%, var(--bs-border, #e2e8f0) 38%);
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--style-accent) 14%, var(--bs-bg-dark, #ffffff) 86%),
    color-mix(in srgb, var(--bs-bg-dark-hover, #f1f5f9) 90%, var(--style-accent) 10%)
  );
  box-shadow: 0 12px 26px color-mix(in srgb, var(--style-accent) 16%, transparent);
}

.style-item__preview {
  position: relative;
  width: 92px;
  min-height: 96px;
  border-radius: 12px;
  overflow: hidden;
  flex-shrink: 0;
  background: var(--style-gradient);
}

.style-item__badge {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 2;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  color: #fff;
  background: rgba(15, 23, 42, 0.32);
}

.style-item__shine {
  position: absolute;
  width: 48px;
  height: 48px;
  top: 10px;
  right: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.26);
  filter: blur(3px);
}

.style-item__player {
  position: absolute;
  left: 50%;
  bottom: -2px;
  transform: translateX(-50%);
  width: 52px;
  height: 58px;
  border-radius: 28px 28px 14px 14px;
  background:
    radial-gradient(circle at 50% 28%, rgba(255, 255, 255, 0.88) 0 11px, transparent 12px),
    linear-gradient(180deg, rgba(9, 16, 27, 0.16) 0%, rgba(6, 10, 18, 0.78) 72%, rgba(6, 10, 18, 0.94) 100%);
}

.style-item__content {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
}

.style-item__topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.style-item__label {
  font-size: 14px;
  font-weight: 700;
  color: var(--bs-text-primary, #1f2937);
}

.style-item__desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--bs-text-secondary, #64748b);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.style-item__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.style-item__tags span {
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  color: var(--bs-text-secondary, #64748b);
  background: color-mix(in srgb, var(--bs-bg-dark-hover, #f1f5f9) 84%, transparent);
}

.style-list::-webkit-scrollbar {
  width: 6px;
}

.style-list::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--bs-text-tertiary, #94a3b8) 55%, transparent);
  border-radius: 999px;
}

:global(.dark) .style-selector .style-item,
:global(html.dark) .style-selector .style-item,
:global(html.theme-dark) .style-selector .style-item,
:global(.theme-dark) .style-selector .style-item {
  border-color: color-mix(in srgb, var(--bs-border, #30363d) 92%, transparent);
  background: linear-gradient(160deg, rgba(22, 27, 34, 0.96), rgba(33, 38, 45, 0.94));
}

:global(.dark) .style-selector .style-item__badge,
:global(html.dark) .style-selector .style-item__badge,
:global(html.theme-dark) .style-selector .style-item__badge,
:global(.theme-dark) .style-selector .style-item__badge {
  background: rgba(0, 0, 0, 0.42);
}

:global(.dark) .style-selector .style-item__tags span,
:global(html.dark) .style-selector .style-item__tags span,
:global(html.theme-dark) .style-selector .style-item__tags span,
:global(.theme-dark) .style-selector .style-item__tags span {
  background: rgba(48, 54, 61, 0.86);
}

@media (max-width: 1200px) {
  .style-list {
    max-height: 244px;
  }

  .style-item {
    grid-template-columns: 80px minmax(0, 1fr);
  }

  .style-item__preview {
    width: 80px;
  }
}

@media (max-width: 768px) {
  .style-list {
    max-height: 378px;
  }

  .style-item {
    grid-template-columns: 1fr;
    min-height: 184px;
  }

  .style-item__preview {
    width: 100%;
    min-height: 92px;
  }

  .style-item__topline {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }
}
</style>
