<template>
  <div class="reid-table-panel-header">
    <div v-if="icon" class="panel-icon">
      <el-icon :size="20">
        <component :is="icon" />
      </el-icon>
    </div>

    <div class="panel-copy">
      <span v-if="eyebrow" class="panel-eyebrow">{{ eyebrow }}</span>
      <span class="panel-title">{{ title }}</span>
      <span v-if="subtitle" class="panel-subtitle">{{ subtitle }}</span>
    </div>

    <div v-if="$slots.actions" class="panel-actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup>
defineProps({
  icon: { type: [Object, Function], default: null },
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  subtitle: { type: String, default: '' }
})
</script>

<style scoped>
.reid-table-panel-header {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--bs-border);
}

.panel-icon {
  width: 40px;
  height: 40px;
  border-radius: var(--bs-radius-button);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--bs-primary) 25%, transparent),
    color-mix(in srgb, var(--bs-primary) 10%, transparent)
  );
  color: var(--bs-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
}

.panel-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1 1 auto;
}

.panel-eyebrow {
  font-size: 11px;
  line-height: 1;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--bs-text-tertiary);
}

.panel-title {
  font-size: 18px;
  line-height: 1.2;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.panel-subtitle {
  font-size: 12px;
  line-height: 1.7;
  color: var(--bs-text-secondary);
}

.panel-actions {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
}

@media (max-width: 992px) {
  .reid-table-panel-header {
    flex-wrap: wrap;
  }

  .panel-actions {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
