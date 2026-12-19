<template>
  <section class="quick-showcase" data-agent-key="home-showcase">
    <div class="quick-showcase-shell">
      <HomeQuickKeysPanel :links="links" @select="emit('select', $event)" />
      <div class="quick-showcase-stage" data-agent-key="home-demo-stage">
        <header class="quick-showcase-head"><h3>项目展示</h3><p>从比赛画面，看到每一次进步。</p></header>
        <HomeAiStageCard
          :fallback-entry="aiEntry"
          :demo-video-url="demoVideoUrl"
          :demo-poster-url="demoPosterUrl"
          @select="emit('select', $event)"
        />
      </div>
      <div class="quick-showcase-aside">
        <header class="quick-showcase-head"><h3>社区热帖</h3><p>球场之外，聊聊热爱。</p></header>
        <HomeHotPostCard />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Cpu } from '@element-plus/icons-vue'
import HomeAiStageCard from './HomeAiStageCard.vue'
import HomeHotPostCard from './HomeHotPostCard.vue'
import HomeQuickKeysPanel from './HomeQuickKeysPanel.vue'
import type { HomeQuickLink } from './homeQuickShowcase.types'

const props = defineProps<{
  links: HomeQuickLink[]
  demoVideoUrl?: string
  demoPosterUrl?: string
}>()

const emit = defineEmits<{
  select: [link: HomeQuickLink]
}>()

const defaultAiEntry: HomeQuickLink = {
  path: '/ai-center/overview',
  routePath: '/ai-center/overview',
  title: '能力总览',
  group: 'AI能力中心',
  icon: Cpu,
  colorClass: 'qi-purple'
}

const aiEntry = computed(() => {
  return props.links.find((link) => String(link.routePath || link.path || '').includes('/ai-center/overview'))
    || props.links.find((link) => String(link.routePath || link.path || '').includes('/ai-center/action'))
    || props.links.find((link) => String(link.routePath || link.path || '').includes('/ai-center/assistant'))
    || props.links.find((link) => String(link.routePath || link.path || '').includes('/ai-video'))
    || defaultAiEntry
})
</script>

<style scoped lang="scss">
.quick-showcase {
  container-type: inline-size;
  margin-bottom: 28px;
}
.quick-showcase-shell {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 1.45fr) minmax(0, .85fr);
  gap: 24px;
  align-items: start;
}
.quick-showcase-stage, .quick-showcase-aside {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
}
.quick-showcase-stage { gap: 55px; }
.quick-showcase-head { min-height: 48px; }
.quick-showcase-head h3 {
  margin: 0;
  color: var(--ws-ink, var(--bs-text-primary));
  font-size: 20px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -.025em;
}
.quick-showcase-head p {
  margin: 6px 0 0;
  color: var(--ws-muted, var(--bs-text-secondary));
  font-size: 12px;
  line-height: 1.5;
}
@container (max-width: 960px) {
  .quick-showcase-shell { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .quick-showcase-stage { grid-column: 1 / -1; grid-row: 1; }
  .quick-showcase-aside { grid-column: 2; }
}
@container (max-width: 620px) {
  .quick-showcase-shell { grid-template-columns: minmax(0, 1fr); gap: 28px; }
  .quick-showcase-stage, .quick-showcase-aside { grid-column: auto; grid-row: auto; gap: 16px; }
}
</style>
