<template>
  <div class="quick-keys-wrap" :class="{ 'is-dark': settingsStore.isDark }" data-agent-key="home-quick-keys">
    <div class="quick-panel-head">
      <h3 class="section-title">快捷入口</h3>
      <p class="quick-panel-note">高频功能，一键直达。</p>
    </div>

    <div class="showcase-grid">
      <button
        v-for="link in links"
        :key="link.path || link.routePath || link.title"
        type="button"
        class="showcase-key"
        :class="link.colorClass"
        @click="emit('select', link)"
      >
        <div class="showcase-key-surface">
          <div class="showcase-key-icon" :class="link.iconClass">
            <el-icon :size="20">
              <component :is="link.icon" />
            </el-icon>
          </div>
          <div class="showcase-key-copy">
            <span class="showcase-key-sub">{{ link.group }}</span>
            <span class="showcase-key-label">{{ link.title }}</span>
          </div>
        </div>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { HomeQuickLink } from './homeQuickShowcase.types'
import useSettingsStore from '@/store/modules/settings'

defineProps<{
  links: HomeQuickLink[]
}>()

const settingsStore = useSettingsStore()
const emit = defineEmits<{
  select: [link: HomeQuickLink]
}>()
</script>

<style scoped lang="scss">
.quick-keys-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  align-self: start;
  width: 100%;
  min-width: 0;
  padding: 0;
}

.quick-panel-head {
  min-height: 48px;
  margin-bottom: 60px;
}

.section-title { margin: 0; font-size: 20px; font-weight: 600; line-height: 1.3; letter-spacing: -.025em; color: var(--ws-ink, var(--bs-text-primary)); }

.quick-panel-note { margin: 6px 0 0; font-size: 12px; line-height: 1.5; color: var(--ws-muted, var(--bs-text-secondary)); }

.showcase-grid { display: grid; width: 100%; max-width: 356px; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 42px 20px; justify-content: start; }

.showcase-key {
  --quick-accent: #2563eb;
  position: relative;
  width: 100%;
  max-width: 100px;
  aspect-ratio: 1;
  padding: 0;
  border: 2px solid rgba(136, 136, 136, 0.62);
  outline: none;
  border-radius: 20px;
  background-color: var(--ws-paper, #f0f8fc);
  box-shadow:
    -3px -10px 15px #ffffff,
    -3px -5px 8px #ffffff,
    -10px 0 15px #ffffff,
    3px 10px 12px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out;
  box-sizing: border-box;
}

.showcase-key.qi-blue { --quick-accent: #2563eb; }
.showcase-key.qi-purple { --quick-accent: #7c3aed; }
.showcase-key.qi-green { --quick-accent: #059669; }
.showcase-key.qi-orange { --quick-accent: #d97706; }
.showcase-key.qi-red { --quick-accent: #dc2626; }
.showcase-key.qi-cyan { --quick-accent: #0891b2; }

.showcase-key:hover {
  transform: scale(1.08);
  box-shadow:
    -3px -15px 20px #ffffff,
    -3px -10px 10px #ffffff,
    -10px 0 15px #ffffff,
    5px 15px 15px rgba(0, 0, 0, 0.3);
}

.showcase-key:active {
  transform: scale(0.97);
  box-shadow: none;
}

.showcase-key-surface {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  padding: 10px;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: 1fr 1fr;
  border-radius: 18px;
  box-shadow:
    inset 0 -4px 0 var(--ws-line, #e6eef4),
    0 -4px 0 var(--ws-paper, #f0f8fc);
  background:
    radial-gradient(circle at 18% 16%, rgba(255, 255, 255, 0.98), transparent 34%),
    linear-gradient(180deg, var(--ws-surface, #fff), var(--ws-paper, #f0f8fc));
  box-sizing: border-box;
}

.showcase-key-icon {
  position: relative;
  display: flex;
  grid-column: 4;
  align-self: start;
  justify-self: end;
  width: 20px;
  height: 20px;
  color: var(--quick-accent);
  transform: translate3d(-3px, 2px, 0);
  transition: transform 0.3s ease-in-out;
}

.showcase-key-copy {
  position: absolute;
  inset: 9px 10px 9px 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transform: translate3d(0, -1px, 0);
  transition: transform 0.3s ease-in-out;
}

.showcase-key:hover .showcase-key-icon {
  transform: translate3d(-8px, -7px, 0);
}

.showcase-key-icon.is-report {
  transform: translate3d(-1px, 1px, 0);
}

.showcase-key-icon.is-action {
  transform: translate3d(-2px, 1px, 0);
}

.showcase-key:hover .showcase-key-copy {
  transform: translateY(-5px);
}

.showcase-key:hover .showcase-key-icon.is-report {
  transform: translate3d(-6px, -8px, 0);
}

.showcase-key:hover .showcase-key-icon.is-action {
  transform: translate3d(-7px, -8px, 0);
}

.showcase-key-sub {
  align-self: flex-start;
  margin-top: 4px;
  font-size: 10px;
  line-height: 1;
  letter-spacing: 0.06em;
  font-weight: 700;
  color: rgba(31, 41, 55, 0.72);
}

.showcase-key-label {
  align-self: center;
  margin-bottom: 4px;
  font-size: 14px;
  line-height: 1.08;
  letter-spacing: 0.02em;
  font-weight: 700;
  color: transparent;
  text-shadow: 0 1px 1px rgba(255, 255, 255, 0.32);
  background: linear-gradient(180deg, rgba(15, 23, 42, 0.98), rgba(17, 24, 39, 0.92));
  -webkit-background-clip: text;
  background-clip: text;
  white-space: nowrap;
}

.quick-keys-wrap.is-dark .section-title {
  color: #f5f7fb;
}

.quick-keys-wrap.is-dark .quick-panel-note {
  color: rgba(203, 213, 225, 0.74);
}

.quick-keys-wrap.is-dark .showcase-key {
  border-color: rgba(255, 255, 255, 0.08);
  background:
    radial-gradient(circle at 22% 14%, rgba(239, 68, 68, 0.16), transparent 36%),
    linear-gradient(180deg, #1a1e25, #11151b);
  box-shadow:
    0 18px 30px rgba(0, 0, 0, 0.42),
    0 8px 18px rgba(0, 0, 0, 0.28),
    0 0 18px rgba(239, 68, 68, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    inset 0 -1px 0 rgba(239, 68, 68, 0.1);
}

.quick-keys-wrap.is-dark .showcase-key:hover {
  box-shadow:
    0 22px 38px rgba(0, 0, 0, 0.52),
    0 12px 22px rgba(0, 0, 0, 0.34),
    0 0 24px rgba(239, 68, 68, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.07),
    0 0 0 1px rgba(239, 68, 68, 0.14);
}

.quick-keys-wrap.is-dark .showcase-key-surface {
  box-shadow:
    inset 0 -3px 0 rgba(6, 8, 12, 0.8),
    0 -3px 0 rgba(31, 36, 44, 0.94);
  background:
    radial-gradient(circle at 16% 12%, rgba(255, 255, 255, 0.08), transparent 28%),
    radial-gradient(circle at 84% 88%, rgba(239, 68, 68, 0.08), transparent 30%),
    linear-gradient(180deg, rgba(40, 46, 56, 0.98), rgba(19, 24, 30, 0.98));
}

.quick-keys-wrap.is-dark .showcase-key-label {
  background: linear-gradient(180deg, rgba(244, 247, 250, 0.96), rgba(196, 203, 211, 0.82));
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.28);
  -webkit-background-clip: text;
  background-clip: text;
}

.quick-keys-wrap.is-dark .showcase-key-sub {
  color: rgba(194, 200, 208, 0.76);
}

:global(html.dark) .quick-panel-note,
:global(html.theme-dark) .quick-panel-note,
:global(body.dark) .quick-panel-note,
:global(body.theme-dark) .quick-panel-note,
:global(.theme-dark) .quick-panel-note {
  color: rgba(203, 213, 225, 0.74);
}

:global(html.dark) .section-title,
:global(html.theme-dark) .section-title,
:global(body.dark) .section-title,
:global(body.theme-dark) .section-title,
:global(.theme-dark) .section-title {
  color: #f5f7fb;
}

:global(html.dark) .showcase-key,
:global(html.theme-dark) .showcase-key,
:global(body.dark) .showcase-key,
:global(body.theme-dark) .showcase-key,
:global(.theme-dark) .showcase-key {
  border-color: rgba(255, 255, 255, 0.08);
  background:
    radial-gradient(circle at 22% 14%, rgba(239, 68, 68, 0.16), transparent 36%),
    linear-gradient(180deg, #1a1e25, #11151b);
  box-shadow:
    -2px -6px 12px rgba(255, 255, 255, 0.02),
    12px 16px 22px rgba(0, 0, 0, 0.48),
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    inset 0 -1px 0 rgba(239, 68, 68, 0.08);
}

:global(html.dark) .showcase-key-surface,
:global(html.theme-dark) .showcase-key-surface,
:global(body.dark) .showcase-key-surface,
:global(body.theme-dark) .showcase-key-surface,
:global(.theme-dark) .showcase-key-surface {
  box-shadow:
    inset 0 -3px 0 rgba(6, 8, 12, 0.8),
    0 -3px 0 rgba(31, 36, 44, 0.94);
  background:
    radial-gradient(circle at 16% 12%, rgba(255, 255, 255, 0.08), transparent 28%),
    radial-gradient(circle at 84% 88%, rgba(239, 68, 68, 0.08), transparent 30%),
    linear-gradient(180deg, rgba(40, 46, 56, 0.98), rgba(19, 24, 30, 0.98));
}

:global(html.dark) .showcase-key-label,
:global(html.theme-dark) .showcase-key-label,
:global(body.dark) .showcase-key-label,
:global(body.theme-dark) .showcase-key-label,
:global(.theme-dark) .showcase-key-label {
  background: linear-gradient(180deg, rgba(244, 247, 250, 0.96), rgba(196, 203, 211, 0.82));
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.28);
  -webkit-background-clip: text;
  background-clip: text;
}

:global(html.dark) .showcase-key-sub,
:global(html.theme-dark) .showcase-key-sub,
:global(body.dark) .showcase-key-sub,
:global(body.theme-dark) .showcase-key-sub,
:global(.theme-dark) .showcase-key-sub {
  color: rgba(194, 200, 208, 0.76);
}

:global(html.dark) .showcase-key:hover,
:global(html.theme-dark) .showcase-key:hover,
:global(body.dark) .showcase-key:hover,
:global(body.theme-dark) .showcase-key:hover,
:global(.theme-dark) .showcase-key:hover {
  box-shadow:
    -2px -6px 12px rgba(255, 255, 255, 0.02),
    14px 20px 26px rgba(0, 0, 0, 0.56),
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 0 0 1px rgba(239, 68, 68, 0.12);
}

.showcase-key:focus-visible { outline: 2px solid var(--quick-accent); outline-offset: 4px; }
@media (prefers-reduced-motion: reduce) {
  .showcase-key, .showcase-key-surface, .showcase-key-icon, .showcase-key-copy { transition: none; }
}
</style>
