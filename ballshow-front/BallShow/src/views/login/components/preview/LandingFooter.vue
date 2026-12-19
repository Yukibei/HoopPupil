<template>
  <section class="footer-section" :data-arcade-open="arcadeOpen ? '' : undefined" aria-label="智瞳篮途页尾">
    <div class="footer-panel">
    <div class="footer-wrapper">
      <div class="footer-left">
        <video ref="video" class="footer-left-video" autoplay muted loop playsinline preload="metadata">
          <source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260503_104800_bc43ae09-f494-43e3-97d7-2f8c1692cfd7.mp4" type="video/mp4" />
        </video>
        <a class="footer-logo" href="#landing-products">
          <img class="footer-logo-mark" src="/logo.png" alt="" /><span class="footer-logo-name">智瞳篮途</span>
        </a>
        <div class="footer-tagline-container" data-ball-avoid>
          <p class="footer-tagline">让每一次上场，<br /><span>都有新的发现。</span></p>
          <button ref="startButton" class="footer-arcade-start" type="button" aria-controls="landing-footer-arcade" :aria-expanded="arcadeOpen" @click="toggleArcade">
            <VideoPlay aria-hidden="true" />{{ arcadeOpen ? '退出游戏' : '开始游戏' }}
          </button>
        </div>
        <div class="footer-social-row">
          <span class="footer-social-label">See you on court!</span>
          <nav class="footer-social-icons" aria-label="快速探索">
            <a v-for="item in shortcuts" :key="item.label" class="social-icon" :href="item.href" :aria-label="item.label">
              <component :is="item.icon" aria-hidden="true" />
            </a>
          </nav>
        </div>
      </div>
      <div class="footer-right-slot">
      <div class="footer-right" :class="{ 'is-playing': arcadeOpen }" :inert="arcadeOpen">
        <div class="footer-lucky-graphic" aria-hidden="true">
          <div class="lucky-cube"><img class="lucky-cube-mark" src="/logo.png" alt="" /></div>
          <div class="lucky-text-row">
            <svg class="lucky-arrow" viewBox="0 0 24 24"><path d="M3 20 C6 14 10 9 18 5 M18 5 L12 5 M18 5 L18 11" /></svg>
            <span class="lucky-text">Your next shot?</span>
          </div>
        </div>
        <div class="footer-right-top">
          <div class="footer-nav-cols">
            <nav class="footer-col" data-ball-avoid aria-label="页尾导航">
              <p class="footer-col-title">Navigation</p>
              <a href="#landing-products">发现篮途</a><a href="#landing-features">产品能力</a>
              <a href="#landing-archive">视觉档案</a><a href="#landing-feedback">篮球社区</a>
            </nav>
            <nav class="footer-col" data-ball-avoid aria-label="平台入口">
              <p class="footer-col-title">Platform</p>
              <button type="button" @click="emit('get-started')">登录平台</button>
              <button type="button" @click="emit('get-started')">视频分析</button>
              <button type="button" @click="emit('get-started')">互动训练</button>
              <button type="button" @click="emit('get-started')">训练记录</button>
            </nav>
            <div class="footer-ball-dock" aria-hidden="true">
              <span class="footer-ball-stop"></span>
            </div>
          </div>
        </div>
        <div class="footer-brand-story">
          <p class="footer-brand-quote" lang="en">Watch the details.<br /><em>Love the game.</em></p>
          <p class="footer-brand-copy">一个值得回看的回合，一次反复打磨的出手，<br class="footer-copy-break" />一段想和球友分享的日常。<br />把场上的发现，带进下一次上场。</p>
        </div>
        <div class="footer-brand-signature">
          <div class="footer-watermark">
            <ElasticMesh class="footer-wordmark-text" text="HOOPPUPIL" fit="stretch" material="chrome" color="#c7d4e6" theme="light"
              :inflate="1.1" :stiffness=".55" :wobble=".55" :grab-radius="85" :stretch=".55" :shadow=".35" />
          </div>
          <div class="footer-brand-caption">
            <p><span>HOOP</span> 热爱，让我们走上球场。</p>
            <p><span>PUPIL</span> 发现，让每一次上场都有收获。</p>
          </div>
        </div>
        <div class="footer-bottom" data-ball-avoid>
          <p class="footer-copyright">© {{ year }} 智瞳篮途<br />HOOP PUPIL</p>
          <div class="footer-cta-mini">
            <div class="footer-subscribe-row">
              <span>开启你的篮球日常</span><button type="button" @click="emit('get-started')">进入篮途</button>
            </div>
          </div>
        </div>
      </div>
      <div v-show="arcadeOpen" id="landing-footer-arcade" class="footer-arcade" aria-labelledby="landing-footer-arcade-title">
        <header class="footer-arcade__toolbar">
          <div>
            <h2 id="landing-footer-arcade-title">投篮挑战</h2>
            <p>拖动篮球，甩动后松手出球</p>
          </div>
          <button ref="restartButton" class="footer-arcade__restart" type="button" aria-label="重置本局" @click="arcade?.reset()">
            <Basketball aria-hidden="true" />
          </button>
        </header>
        <BasketballArcade v-if="arcadeOpen" ref="arcade" />
      </div>
      </div>
    </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { nextTick, ref } from "vue";
import { useIntersectionObserver, usePreferredReducedMotion } from "@vueuse/core";
import ElasticMesh from "@/components/effects/brand/ElasticMesh.vue";
import { Aim, Basketball, ChatDotRound, Picture, VideoPlay } from "@element-plus/icons-vue";
import BasketballArcade from "../basketball/BasketballArcade.vue";

const emit = defineEmits<{ (event: "get-started"): void }>();
const year = new Date().getFullYear();
const arcadeOpen = ref(false);
const arcade = ref<InstanceType<typeof BasketballArcade> | null>(null);
const startButton = ref<HTMLButtonElement | null>(null);
const restartButton = ref<HTMLButtonElement | null>(null);
const video = ref<HTMLVideoElement | null>(null);
const motion = usePreferredReducedMotion();
const shortcuts = [
  { label: "产品能力", href: "#landing-features", icon: Basketball },
  { label: "互动训练介绍", href: "#landing-features", icon: Aim },
  { label: "视觉档案", href: "#landing-archive", icon: Picture },
  { label: "社区交流", href: "#landing-feedback", icon: ChatDotRound },
];

async function toggleArcade() {
  arcadeOpen.value = !arcadeOpen.value;
  await nextTick();
  const target = arcadeOpen.value ? restartButton.value : startButton.value;
  target?.focus({ preventScroll: true });
  if (arcadeOpen.value) target?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

useIntersectionObserver(video, ([entry]) => {
  if (!video.value) return;
  if (entry.isIntersecting && motion.value !== "reduce") video.value.play().catch(() => undefined);
  else video.value.pause();
});
</script>

<style scoped lang="scss" src="../../styles/preview/footer.scss"></style>
