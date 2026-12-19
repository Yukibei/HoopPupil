<script setup>
import { computed, onActivated, onDeactivated, onMounted, onUnmounted, ref } from 'vue'
import { ArrowRight, VideoCamera } from '@element-plus/icons-vue'
import useUserStore from '@/store/modules/user'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'
import { createHomePageContext } from '@/components/ai-agent/page-contexts/homePageContext'
import './home.css'

const user = useUserStore()
const root = ref(null)
const date = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date())
const nickname = computed(() => user.nickName || user.name || '球友')
const pageContext = createHomePageContext({ rootRef: root })
onMounted(() => registerAgentPageContext('home-index', pageContext))
onActivated(() => registerAgentPageContext('home-index', pageContext))
onDeactivated(() => unregisterAgentPageContext('home-index'))
onUnmounted(() => unregisterAgentPageContext('home-index'))
</script>

<template>
  <div ref="root" class="workspace-home">
    <div class="workspace-home__topbar">
    <header class="workspace-home__welcome">
      <div><p class="workspace-eyebrow">Hoop Pupil / Personal workspace</p><h1>{{ nickname }}，欢迎回到球场<span>。</span></h1><p>分析一段比赛，完成一组训练，记录一点进步。</p></div>
      <time>{{ date }}</time>
    </header>
    <slot name="actions" />
    </div>
    <div class="workspace-home__hero-grid">
      <section class="workspace-home__hero" aria-labelledby="workspace-hero-title">
        <img src="/court/court-01-indoor-blue.webp" alt="" class="workspace-home__hero-image" />
        <div class="workspace-home__hero-copy">
          <span class="workspace-home__hero-kicker">See the game. Make your move.</span>
          <h2 id="workspace-hero-title">看清每一球，<br />找到下一步。</h2>
          <p>让比赛影像成为素材，让每一次训练都有迹可循。<br class="workspace-desktop-break" />从你今天想完成的那件事开始。</p>
          <router-link to="/pipeline/highlight" class="workspace-home__primary" data-agent-key="workspace-start-highlight"><VideoCamera /> 上传视频 · 制作集锦 <ArrowRight /></router-link>
          <ol class="workspace-home__hero-steps" aria-label="制作集锦流程">
            <li><span>01</span>上传比赛</li>
            <li><span>02</span>锁定球员</li>
            <li><span>03</span>生成集锦</li>
          </ol>
        </div>
        <span class="workspace-home__hero-word" aria-hidden="true">PLAY.</span>
      </section>
      <section class="workspace-home__practice">
        <div class="workspace-home__practice-top"><span class="workspace-eyebrow">Back to practice</span><span class="workspace-home__practice-mark">↗</span></div>
        <h2>让身体记住正确的节奏。</h2>
        <slot name="training" />
        <router-link to="/ai-pose/training">开始互动训练 <ArrowRight /></router-link>
      </section>
    </div>
    <div class="workspace-home__content"><slot /></div>
  </div>
</template>
