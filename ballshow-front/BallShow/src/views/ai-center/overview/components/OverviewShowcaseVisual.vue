<template>
  <div class="showcase-visual" :class="[`showcase-visual--${kind}`, { 'is-dark': isDark }]">
    <div v-if="kind === 'video'" class="showcase-visual__video">
      <div class="showcase-visual__screen">
        <div class="showcase-visual__screen-bar">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div class="showcase-visual__screen-stage showcase-visual__screen-stage--interactive" @click.stop="toggleVideoPlayback">
          <video
            ref="videoRef"
            class="showcase-visual__video-player"
            :src="demoVideoSrc"
            autoplay
            muted
            loop
            playsinline
            preload="metadata"
          ></video>
          <span class="showcase-visual__demo-badge">演示视频</span>
          <span class="showcase-visual__pause-tip">{{ isVideoPaused ? '继续播放' : '点击暂停' }}</span>
          <div class="showcase-visual__pulse"></div>
        </div>
      </div>

      <div class="showcase-visual__timeline">
        <span class="is-active"></span>
        <span></span>
        <span></span>
        <strong>00:30</strong>
      </div>
    </div>

    <div v-else class="showcase-visual__avatar">
      <div class="showcase-visual__avatar-preview">
        <div class="showcase-visual__avatar-aura"></div>

        <div class="showcase-visual__avatar-stack">
          <span
            v-for="chip in avatarChipItems"
            :key="chip.src"
            class="showcase-visual__avatar-chip"
            :class="chip.className"
          >
            <img :src="chip.src" alt="" />
          </span>
        </div>

        <div class="showcase-visual__avatar-hero">
          <img :src="avatarHeroImage" alt="AI头像预览" />
        </div>
      </div>

      <div class="showcase-visual__avatar-content">
        <OverviewFlipTag class="showcase-visual__avatar-badge-tag" label="低门槛参与" :is-dark="isDark" />
        <h4>AI 头像生成</h4>
        <p>上传球员照片，快速生成头像、训练海报与社媒封面，适合现场活动和内容传播。</p>

        <div class="showcase-visual__avatar-tags">
          <OverviewFlipTag
            v-for="tag in avatarTags"
            :key="tag"
            :label="tag"
            :is-dark="isDark"
          />
        </div>

        <div class="showcase-visual__avatar-sequence">
          <span v-for="step in avatarFlow" :key="step" class="showcase-visual__avatar-sequence-item">
            {{ step }}
          </span>
        </div>

        <p class="showcase-visual__avatar-note">从上传到出图，面向现场体验而不是复杂配置。</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import OverviewFlipTag from './OverviewFlipTag.vue'

const demoVideoSrc = '/ai-center/overview/overview-ai-video-demo.mp4'
const avatarHeroImage = encodeURI('/头像图片/OIP (4).jpg')
const avatarChipItems = [
  { src: encodeURI('/头像图片/OIP (7).webp'), className: 'showcase-visual__avatar-chip--1' },
  { src: encodeURI('/头像图片/OIP (9).webp'), className: 'showcase-visual__avatar-chip--2' },
  { src: encodeURI('/头像图片/OIP (3).webp'), className: 'showcase-visual__avatar-chip--3' },
  { src: encodeURI('/头像图片/OIP.webp'), className: 'showcase-visual__avatar-chip--4' },
  { src: encodeURI('/头像图片/OIP (8).webp'), className: 'showcase-visual__avatar-chip--5' },
  { src: encodeURI('/头像图片/OIP (1).jpg'), className: 'showcase-visual__avatar-chip--6' },
]
const avatarTags = ['球员头像', '训练海报', '社媒分享']
const avatarFlow = ['上传照片', '选择风格', '立即出图']

const videoRef = ref<HTMLVideoElement | null>(null)
const isVideoPaused = ref(false)

defineProps<{
  kind: 'video' | 'avatar'
  isDark: boolean
}>()

function toggleVideoPlayback() {
  if (!videoRef.value) return

  if (videoRef.value.paused) {
    void videoRef.value.play()
    isVideoPaused.value = false
    return
  }

  videoRef.value.pause()
  isVideoPaused.value = true
}
</script>

<style scoped lang="scss">
.showcase-visual {
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(var(--card-tone-rgb), 0.14);
  border-radius: 24px;
  background:
    radial-gradient(circle at 18% 20%, rgba(var(--card-tone-rgb), 0.18), transparent 38%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.88), rgba(244, 247, 255, 0.84));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.56),
    0 14px 34px rgba(var(--card-tone-rgb), 0.12);
}

.showcase-visual.is-dark {
  background:
    radial-gradient(circle at 18% 20%, rgba(var(--card-tone-rgb), 0.24), transparent 38%),
    linear-gradient(180deg, rgba(27, 19, 23, 0.92), rgba(17, 12, 15, 0.9));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 16px 34px rgba(0, 0, 0, 0.28);
}

.showcase-visual__video,
.showcase-visual__avatar {
  display: grid;
  gap: 10px;
  padding: 12px;
}

.showcase-visual__screen {
  display: grid;
  gap: 10px;
  padding: 10px;
  border-radius: 16px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.34)),
    rgba(var(--card-tone-rgb), 0.08);
  box-shadow: inset 0 0 0 1px rgba(var(--card-tone-rgb), 0.08);
}

.showcase-visual.is-dark .showcase-visual__screen {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.03)),
    rgba(var(--card-tone-rgb), 0.08);
}

.showcase-visual__screen-bar {
  display: flex;
  gap: 6px;
}

.showcase-visual__screen-bar span {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: rgba(var(--card-tone-rgb), 0.28);
}

.showcase-visual__screen-stage {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 14px;
  background:
    radial-gradient(circle at 50% 40%, rgba(var(--card-tone-rgb), 0.2), transparent 28%),
    linear-gradient(135deg, rgba(8, 19, 44, 0.96), rgba(37, 99, 235, 0.48));
}

.showcase-visual.is-dark .showcase-visual__screen-stage {
  background:
    radial-gradient(circle at 50% 40%, rgba(var(--card-tone-rgb), 0.3), transparent 28%),
    linear-gradient(135deg, rgba(23, 16, 20, 0.96), rgba(var(--card-tone-rgb), 0.38));
}

.showcase-visual__screen-stage--interactive {
  cursor: pointer;
}

.showcase-visual__video-player {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.showcase-visual__demo-badge,
.showcase-visual__pause-tip {
  position: absolute;
  top: 10px;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  padding: 5px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  backdrop-filter: blur(10px);
}

.showcase-visual__demo-badge {
  right: 10px;
  background: rgba(10, 18, 35, 0.6);
  color: rgba(255, 255, 255, 0.92);
  letter-spacing: 0.12em;
}

.showcase-visual__pause-tip {
  left: 10px;
  background: rgba(255, 255, 255, 0.74);
  color: #0f1d36;
  letter-spacing: 0.08em;
}

.showcase-visual.is-dark .showcase-visual__pause-tip {
  background: rgba(11, 16, 24, 0.68);
  color: rgba(255, 255, 255, 0.88);
}

.showcase-visual__pulse {
  position: absolute;
  inset: auto auto 14px 14px;
  width: 66px;
  height: 8px;
  border-radius: 999px;
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.12));
  opacity: 0.72;
}

.showcase-visual__timeline {
  display: grid;
  grid-template-columns: 1.3fr 1fr 0.8fr auto;
  gap: 6px;
  align-items: center;
}

.showcase-visual__timeline span {
  height: 5px;
  border-radius: 999px;
  background: rgba(var(--card-tone-rgb), 0.14);
}

.showcase-visual__timeline .is-active {
  background: linear-gradient(90deg, rgba(var(--card-tone-rgb), 0.92), rgba(var(--card-tone-rgb), 0.34));
}

.showcase-visual__timeline strong {
  justify-self: end;
  color: #13284a;
  font-size: 12px;
}

.showcase-visual.is-dark .showcase-visual__timeline strong {
  color: #f4f7ff;
}

.showcase-visual--avatar {
  border: none;
  background: transparent;
  box-shadow: none;
  overflow: visible;
}

.showcase-visual__avatar {
  grid-template-columns: 176px minmax(0, 1fr);
  align-items: center;
  gap: 18px;
  min-height: 296px;
  padding: 4px 0 0;
}

.showcase-visual__avatar-preview {
  position: relative;
  width: 212px;
  height: 292px;
}

.showcase-visual__avatar-aura {
  position: absolute;
  inset: 20px 8px 8px;
  border-radius: 36px;
  background:
    radial-gradient(circle at 68% 72%, rgba(var(--card-tone-rgb), 0.16), transparent 34%),
    radial-gradient(circle at 28% 26%, rgba(var(--card-tone-rgb), 0.12), transparent 26%);
  opacity: 0.95;
}

.showcase-visual.is-dark .showcase-visual__avatar-aura {
  background:
    radial-gradient(circle at 68% 72%, rgba(var(--card-tone-rgb), 0.22), transparent 34%),
    radial-gradient(circle at 28% 26%, rgba(var(--card-tone-rgb), 0.12), transparent 26%);
}

.showcase-visual__avatar-stack {
  position: absolute;
  top: 4px;
  left: 2px;
  width: 184px;
  height: 282px;
  z-index: 3;
}

.showcase-visual__avatar-chip {
  position: absolute;
  overflow: hidden;
  border-radius: 999px;
  border: 2.5px solid rgba(255, 255, 255, 0.94);
  box-shadow:
    0 10px 18px rgba(20, 40, 82, 0.18),
    0 0 0 1px rgba(var(--card-tone-rgb), 0.08);
}

.showcase-visual__avatar-chip img,
.showcase-visual__avatar-hero img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.showcase-visual__avatar-chip--1 {
  left: 22px;
  top: 46px;
  width: 34px;
  height: 34px;
  z-index: 3;
}

.showcase-visual__avatar-chip--2 {
  left: 50px;
  top: 28px;
  width: 50px;
  height: 50px;
  z-index: 5;
}

.showcase-visual__avatar-chip--3 {
  left: 108px;
  top: 42px;
  width: 40px;
  height: 40px;
  z-index: 2;
}

.showcase-visual__avatar-chip--4 {
  left: 0;
  top: 188px;
  width: 56px;
  height: 56px;
  z-index: 1;
}

.showcase-visual__avatar-chip--5 {
  left: 42px;
  top: 196px;
  width: 76px;
  height: 76px;
  z-index: 4;
}

.showcase-visual__avatar-chip--6 {
  left: 116px;
  top: 186px;
  width: 64px;
  height: 64px;
  z-index: 3;
}

.showcase-visual__avatar-hero {
  position: absolute;
  right: 70px;
  bottom: 87px;
  width: 124px;
  height: 124px;
  overflow: hidden;
  border-radius: 999px;
  border: 4px solid rgba(255, 255, 255, 0.94);
  box-shadow:
    0 18px 32px rgba(28, 52, 109, 0.2),
    0 0 0 1px rgba(var(--card-tone-rgb), 0.08);
}

.showcase-visual.is-dark .showcase-visual__avatar-chip {
  border-color: rgba(14, 18, 28, 0.94);
  box-shadow:
    0 8px 18px rgba(0, 0, 0, 0.28),
    0 0 0 1px rgba(255, 255, 255, 0.06);
}

.showcase-visual.is-dark .showcase-visual__avatar-hero {
  border-color: rgba(14, 18, 28, 0.96);
  box-shadow:
    0 18px 30px rgba(0, 0, 0, 0.32),
    0 0 0 1px rgba(255, 255, 255, 0.06);
}

.showcase-visual__avatar-content {
  display: grid;
  align-content: center;
  gap: 12px;
  transform: translateY(20px);
}

.showcase-visual__avatar-badge-tag {
  justify-self: start;
}

.showcase-visual__avatar-content h4,
.showcase-visual__avatar-content p {
  margin: 0;
}

.showcase-visual__avatar-content h4 {
  color: #142744;
  font-size: 26px;
  line-height: 1.08;
  letter-spacing: -0.04em;
}

.showcase-visual__avatar-content p {
  color: #5d6d86;
  font-size: 14px;
  line-height: 1.7;
  max-width: 29ch;
}

.showcase-visual.is-dark .showcase-visual__avatar-content h4 {
  color: #f4f7ff;
}

.showcase-visual.is-dark .showcase-visual__avatar-content p {
  color: #aab2c8;
}

.showcase-visual__avatar-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.showcase-visual__avatar-sequence {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.showcase-visual__avatar-sequence-item {
  position: relative;
  color: #13284a;
  font-size: 13px;
  font-weight: 700;
}

.showcase-visual__avatar-sequence-item:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 50%;
  right: -8px;
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: rgba(var(--card-tone-rgb), 0.36);
  transform: translateY(-50%);
}

.showcase-visual.is-dark .showcase-visual__avatar-sequence-item {
  color: #eef2ff;
}

.showcase-visual__avatar-note {
  color: #7a8aa2;
  font-size: 12px;
  line-height: 1.6;
}

.showcase-visual.is-dark .showcase-visual__avatar-note {
  color: #8f98ac;
}

@media (max-width: 720px) {
  .showcase-visual__avatar {
    grid-template-columns: 1fr;
    gap: 14px;
    min-height: 280px;
  }

  .showcase-visual__avatar-preview {
    margin: 0 auto;
    width: 196px;
    height: 280px;
  }
}
</style>
