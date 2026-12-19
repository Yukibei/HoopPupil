<!-- From Uiverse.io by ilkhoeri - https://uiverse.io/ilkhoeri/chilly-sloth-36
MIT License, Copyright (c) ilkhoeri (ilkhoeri) -->
<template>
  <button class="video-save-button" aria-label="下载视频" title="下载视频" type="button" @click="emit('download')">
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="20" height="20" stroke-linejoin="round"
      stroke-linecap="round" stroke-width="2" viewBox="0 0 24 24" stroke="currentColor" fill="none">
      <path d="m19,21H5c-1.1,0-2-.9-2-2V5c0-1.1.9-2,2-2h11l5,5v11c0,1.1-.9,2-2,2Z" data-path="box" />
      <path d="M7 3L7 8L15 8" data-path="line-top" />
      <path d="M17 20L17 13L7 13L7 20" data-path="line-bottom" />
    </svg>
  </button>
</template>

<script setup>
const emit = defineEmits(['download'])
</script>

<style scoped>
.video-save-button {
  --color: 0 0% 60%;
  --color-has: 211deg 100% 48%;
  --sz: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  height: calc(var(--sz) * 2.5);
  width: calc(var(--sz) * 2.5);
  padding: 0.4rem 0.5rem;
  border-radius: 0.375rem;
  border: 0.0625rem solid hsl(var(--color));
  background: #f1f5f9;
  color: #334155;
  cursor: pointer;
}

.video-save-button:hover { border-color: hsl(var(--color-has)); }
.video-save-button:hover svg { color: hsl(var(--color-has)); }

.video-save-button svg {
  overflow: visible;
  flex-shrink: 0;
  height: calc(var(--sz) * 1.75);
  width: calc(var(--sz) * 1.75);
  --ease: cubic-bezier(0.5, 0, 0.25, 1);
  --zoom-from: 1.75;
  --zoom-via: 0.75;
  --zoom-to: 1;
  --duration: 1s;
}

.video-save-button:hover path[data-path="box"] {
  transition: all 0.3s var(--ease);
  animation: video-save-box var(--duration) var(--ease) forwards;
  fill: hsl(var(--color-has) / 0.35);
}

.video-save-button:hover path[data-path="line-top"] {
  animation: video-save-line-top var(--duration) var(--ease) forwards;
}

.video-save-button:hover path[data-path="line-bottom"] {
  animation: video-save-line-bottom var(--duration) var(--ease) forwards,
    video-save-line-bottom-fill var(--duration) var(--ease) calc(var(--duration) * 0.75);
}

@keyframes video-save-line-top {
  33.333% {
    transform: rotate(0deg) translate(1px, 2px) scale(var(--zoom-from));
    d: path("M 3 5 L 3 8 L 3 8");
  }
  66.666% {
    transform: rotate(20deg) translate(2px, -2px) scale(var(--zoom-via));
  }
  99.999% {
    transform: rotate(0deg) translate(0px, 0px) scale(var(--zoom-to));
  }
}

@keyframes video-save-line-bottom {
  33.333% {
    transform: rotate(0deg) translate(1px, 2px) scale(var(--zoom-from));
    d: path("M 17 20 L 17 13 L 7 13 L 7 20");
  }
  66.666% {
    transform: rotate(20deg) translate(2px, -2px) scale(var(--zoom-via));
  }
  99.999% {
    transform: rotate(0deg) translate(0px, 0px) scale(var(--zoom-to));
    d: path("M 17 21 L 17 21 L 7 21 L 7 21");
  }
}

@keyframes video-save-line-bottom-fill {
  from {
    d: path("M 17 21 L 17 21 L 7 21 L 7 21");
  }
  to {
    transform: rotate(0deg) translate(0px, 0px) scale(var(--zoom-to));
    d: path("M 17 20 L 17 13 L 7 13 L 7 20");
    fill: white;
  }
}

@keyframes video-save-box {
  33.333% {
    transform: rotate(0deg) translate(1px, 2px) scale(var(--zoom-from));
  }
  66.666% {
    transform: rotate(20deg) translate(2px, -2px) scale(var(--zoom-via));
  }
  99.999% {
    transform: rotate(0deg) translate(0px, 0px) scale(var(--zoom-to));
  }
}

@media (prefers-reduced-motion: reduce) {
  .video-save-button:hover path[data-path] { animation: none; transition: none; }
}
</style>
