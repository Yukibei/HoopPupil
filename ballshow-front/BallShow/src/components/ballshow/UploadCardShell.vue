<template>
  <div class="upload-shell" :class="{ 'is-has-file': hasFile }">
    <div v-if="hasFile" class="upload-shell__header upload-shell__header--preview">
      <el-image :src="previewUrl" fit="cover" class="upload-shell__image" />
      <div class="upload-shell__overlay">
        <strong>{{ previewTitle }}</strong>
        <span>{{ previewHint }}</span>
      </div>
    </div>

    <div v-else class="upload-shell__header">
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path
          d="M7 10V9C7 6.23858 9.23858 4 12 4C14.7614 4 17 6.23858 17 9V10C19.2091 10 21 11.7909 21 14C21 15.4806 20.1956 16.8084 19 17.5M7 10C4.79086 10 3 11.7909 3 14C3 15.4806 3.8044 16.8084 5 17.5M7 10C7.43285 10 7.84965 10.0688 8.24006 10.1959M12 12V21M12 12L15 15M12 12L9 15"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <p>{{ emptyTitle }}</p>
    </div>

    <div class="upload-shell__footer" role="button" :aria-label="footerLabel">
      <svg class="upload-shell__doc-icon" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M15.331 6H8.5v20h15V14.154h-8.169z"></path>
        <path d="M18.153 6h-.009v5.342H23.5v-.002z"></path>
      </svg>
      <p>{{ hasFile ? fileName : emptyFileLabel }}</p>
      <button
        type="button"
        class="upload-shell__trash"
        :aria-label="removeLabel"
        @click.stop.prevent="$emit('remove')"
      >
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M5.16565 10.1534C5.07629 8.99181 5.99473 8 7.15975 8H16.8402C18.0053 8 18.9237 8.9918 18.8344 10.1534L18.142 19.1534C18.0619 20.1954 17.193 21 16.1479 21H7.85206C6.80699 21 5.93811 20.1954 5.85795 19.1534L5.16565 10.1534Z" stroke="currentColor" stroke-width="2"></path>
          <path d="M19.5 5H4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
          <path d="M10 3C10 2.44772 10.4477 2 11 2H13C13.5523 2 14 2.44772 14 3V5H10V3Z" stroke="currentColor" stroke-width="2"></path>
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  previewUrl: { type: String, default: '' },
  fileName: { type: String, default: '' },
  emptyTitle: { type: String, default: '拖拽或点击上传素材' },
  emptyFileLabel: { type: String, default: 'Not selected file' },
  previewTitle: { type: String, default: '重新上传素材' },
  previewHint: { type: String, default: '建议使用正脸或半身清晰照片' },
  footerLabel: { type: String, default: '上传文件信息' },
  removeLabel: { type: String, default: '清空文件' }
})

defineEmits(['remove'])

const hasFile = computed(() => Boolean(props.previewUrl))
</script>

<style scoped lang="scss">
.upload-shell {
  height: 300px;
  width: 100%;
  border-radius: 12px;
  box-shadow: var(--bs-shadow-md, 0 12px 30px rgba(148, 163, 184, 0.16));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 10px;
  gap: 8px;
  background: color-mix(in srgb, var(--bs-primary, #2563eb) 6%, var(--bs-bg-dark, #ffffff));
  border: 1px solid color-mix(in srgb, var(--bs-border, #e2e8f0) 88%, transparent);
  transition: all 0.25s ease;
}

.upload-shell:hover {
  border-color: color-mix(in srgb, var(--bs-primary, #2563eb) 45%, transparent);
}

.upload-shell__header {
  flex: 1;
  width: 100%;
  border: 2px dashed color-mix(in srgb, var(--bs-primary, #2563eb) 72%, transparent);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 10px;
  color: var(--bs-text-primary, #1f2937);
  position: relative;
  overflow: hidden;
}

.upload-shell__header svg {
  height: 88px;
  width: 88px;
}

.upload-shell__header p {
  margin: 0;
  text-align: center;
  color: var(--bs-text-primary, #1f2937);
  font-size: 14px;
  font-weight: 600;
}

.upload-shell__header--preview {
  border-style: solid;
  border-width: 1px;
  border-color: color-mix(in srgb, var(--bs-border, #e2e8f0) 88%, transparent);
}

.upload-shell__image {
  width: 100%;
  height: 100%;
}

.upload-shell__overlay {
  position: absolute;
  inset: auto 0 0;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: #fff;
  background: linear-gradient(180deg, transparent, rgba(10, 10, 12, 0.78));
}

.upload-shell__overlay strong {
  font-size: 14px;
}

.upload-shell__overlay span {
  font-size: 12px;
  opacity: 0.92;
}

.upload-shell__footer {
  background: color-mix(in srgb, var(--bs-primary, #2563eb) 8%, var(--bs-bg-dark-hover, #f1f5f9));
  width: 100%;
  min-height: 42px;
  padding: 8px 10px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  color: var(--bs-text-primary, #1f2937);
  border: 1px solid color-mix(in srgb, var(--bs-primary, #2563eb) 28%, transparent);
  gap: 8px;
}

.upload-shell__footer > svg {
  height: 20px;
  width: 20px;
  fill: var(--bs-primary, #2563eb);
  background: color-mix(in srgb, var(--bs-primary, #2563eb) 10%, transparent);
  border-radius: 50%;
  padding: 2px;
  flex-shrink: 0;
}

.upload-shell__doc-icon {
  box-shadow: 0 2px 30px rgba(0, 0, 0, 0.12);
}

.upload-shell__footer p {
  flex: 1;
  margin: 0;
  text-align: center;
  font-size: 12px;
  color: var(--bs-text-secondary, #64748b);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.upload-shell.is-has-file .upload-shell__footer p {
  text-align: left;
}

.upload-shell__trash {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  background: color-mix(in srgb, var(--bs-text-secondary, #64748b) 16%, transparent);
  color: color-mix(in srgb, var(--bs-text-primary, #111827) 88%, #000 12%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  padding: 2px;
  box-shadow: 0 2px 30px rgba(0, 0, 0, 0.12);
  transition: transform 0.18s ease, color 0.18s ease;
}

.upload-shell__trash svg {
  width: 100%;
  height: 100%;
}

.upload-shell__trash:hover {
  transform: translateY(-1px);
}

:global(.dark) .upload-shell,
:global(html.dark) .upload-shell,
:global(html.theme-dark) .upload-shell,
:global(.theme-dark) .upload-shell {
  background: color-mix(in srgb, var(--bs-primary, #ff4d4d) 10%, var(--bs-bg-dark, #121216));
}

:global(.dark) .upload-shell__header,
:global(html.dark) .upload-shell__header,
:global(html.theme-dark) .upload-shell__header,
:global(.theme-dark) .upload-shell__header {
  border-color: color-mix(in srgb, var(--bs-primary, #ff4d4d) 56%, transparent);
}

:global(.dark) .upload-shell__footer,
:global(html.dark) .upload-shell__footer,
:global(html.theme-dark) .upload-shell__footer,
:global(.theme-dark) .upload-shell__footer {
  background: color-mix(in srgb, var(--bs-primary, #ff4d4d) 10%, var(--bs-bg-dark-hover, #1a1a20));
  border-color: color-mix(in srgb, var(--bs-primary, #ff4d4d) 34%, transparent);
}

:global(.dark) .upload-shell__trash,
:global(html.dark) .upload-shell__trash,
:global(html.theme-dark) .upload-shell__trash,
:global(.theme-dark) .upload-shell__trash {
  background: color-mix(in srgb, var(--bs-text-secondary, #8b949e) 24%, transparent);
  color: color-mix(in srgb, var(--bs-text-primary, #f5f5f5) 92%, #ffffff 8%);
}
</style>
