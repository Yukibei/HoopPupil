<template>
  <div class="preview-empty">
    <div class="preview-empty__frame">
      <StageFlipLabel class="preview-empty__badge-flip" :text="badge" />
      <strong>{{ title }}</strong>
      <p>{{ description }}</p>
    </div>
  </div>
</template>

<script setup>
import StageFlipLabel from '@/components/ui/StageFlipLabel.vue'

defineProps({
  badge: {
    type: String,
    default: '待上传预览'
  },
  title: {
    type: String,
    default: '上传素材后可在这里预览动作内容'
  },
  description: {
    type: String,
    default: '开始识别前，先确认画面完整和动作清晰。'
  }
})
</script>

<style scoped lang="scss">
.preview-empty {
  width: 100%;
  display: flex;
  align-items: stretch;
}

.preview-empty__frame {
  --pose-preview-empty-border: rgba(148, 163, 184, 0.28);
  --pose-preview-empty-bg:
    radial-gradient(circle at right top, rgba(20, 184, 166, 0.08), transparent 44%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 0.92));
  --pose-preview-empty-title: #0f172a;
  --pose-preview-empty-copy: #64748b;
  width: 100%;
  display: grid;
  gap: 10px;
  padding: 16px 18px;
  border-radius: 18px;
  border: 1px dashed var(--pose-preview-empty-border);
  background: var(--pose-preview-empty-bg);
}

.preview-empty__badge-flip {
  width: fit-content;
}

.preview-empty__badge-flip :deep(.stage-flip-label) {
  min-height: 28px;
  padding: 0 11px;
  font-size: 11px;
  letter-spacing: 0.05em;
}

.preview-empty__frame strong {
  color: var(--pose-preview-empty-title);
  font-size: 14px;
  line-height: 1.5;
}

.preview-empty__frame p {
  margin: 0;
  color: var(--pose-preview-empty-copy);
  font-size: 12px;
  line-height: 1.7;
}
</style>
