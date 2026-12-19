<template>
  <div class="landing-hero-track">
    <section class="landing-hero" aria-label="智瞳篮途介绍">
      <div class="landing-hero-films" aria-hidden="true">
        <video class="landing-hero-video is-primary" muted loop playsinline preload="auto"
          src="/login-hero-1.mp4" />
        <video class="landing-hero-video is-secondary" muted loop playsinline preload="metadata"
          src="/login-hero-2.mp4" />
      </div>
      <div class="landing-hero-overlay" aria-hidden="true"></div>
      <div class="landing-hero-body">
        <div class="landing-hero-copy is-primary">
          <p class="landing-hero-kicker">智瞳篮途 · 篮球视频与训练分析</p>
          <h1 class="landing-title">看见每一次出手<br />理解每一段成长</h1>
          <p class="landing-subtitle">从比赛视频到日常训练，<br />记录动作，回看表现，找到下一次进步的方向。</p>
          <LoginLandingButton variant="hero" label="开启篮途" hover-label="即刻出发" @click="emit('get-started')" />
        </div>
        <div class="landing-hero-copy is-secondary">
          <p class="landing-hero-kicker">从视频里，找到答案</p>
          <h2 class="landing-secondary-title">让每一次练习<br />都有迹可循</h2>
          <p class="landing-subtitle">回看动作、投篮记录与训练反馈，<br />把今天的练习，变成下一次训练的起点。</p>
        </div>
      </div>
      <div class="landing-hero-bottom">
        <span class="landing-hero-caption">HOOP PUPIL</span>
        <button type="button" class="landing-scroll-cue" aria-label="探索产品能力" @click="emit('explore')">
          <span class="landing-scroll-line" aria-hidden="true"></span>
          <span aria-hidden="true">↓</span>
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import LoginLandingButton from "./LoginLandingButton.vue";

const emit = defineEmits<{
  (event: "get-started"): void;
  (event: "explore"): void;
}>();
</script>
