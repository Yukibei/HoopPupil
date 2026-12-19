<template>
  <div class="upload-art" aria-hidden="true">
    <svg class="upload-art__file upload-art__file--back" viewBox="0 0 19 21" xmlns="http://www.w3.org/2000/svg">
      <path d="M3.4 4h8.1L16 8.25V17.6A3.4 3.4 0 0 1 12.6 21H3.4A3.4 3.4 0 0 1 0 17.6V7.4A3.4 3.4 0 0 1 3.4 4Z" />
      <path d="M6.4 0H12l7 6.5v8.1a3.4 3.4 0 0 1-3.4 3.4H6.4A3.4 3.4 0 0 1 3 14.6V3.4A3.4 3.4 0 0 1 6.4 0Z" />
      <path d="M12 0v5.5c0 .552.448 1 1 1h6L12 0Z" />
    </svg>
    <svg class="upload-art__file upload-art__file--front" viewBox="0 0 19 21" xmlns="http://www.w3.org/2000/svg">
      <path d="M3.4 4h8.1L16 8.25V17.6A3.4 3.4 0 0 1 12.6 21H3.4A3.4 3.4 0 0 1 0 17.6V7.4A3.4 3.4 0 0 1 3.4 4Z" />
      <path d="M6.4 0H12l7 6.5v8.1a3.4 3.4 0 0 1-3.4 3.4H6.4A3.4 3.4 0 0 1 3 14.6V3.4A3.4 3.4 0 0 1 6.4 0Z" />
      <path d="M12 0v5.5c0 .552.448 1 1 1h6L12 0Z" />
    </svg>
  </div>
</template>

<style scoped lang="scss">
.upload-art {
  --pose-upload-art-bg: linear-gradient(180deg, #ffffff, #f8fffc);
  --pose-upload-art-shadow:
    20px 20px 15px 0 rgba(171, 171, 171, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  --pose-upload-art-layer-1: #fecdd3;
  --pose-upload-art-layer-2: #fb7185;
  --pose-upload-art-layer-3: #be123c;
  position: relative;
  width: 150px;
  height: 150px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 18px;
  background: var(--pose-upload-art-bg);
  box-shadow: var(--pose-upload-art-shadow);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.upload-art__file path:nth-of-type(1) {
  fill: var(--pose-upload-art-layer-1);
}

.upload-art__file path:nth-of-type(2) {
  fill: var(--pose-upload-art-layer-2);
}

.upload-art__file path:nth-of-type(3) {
  fill: var(--pose-upload-art-layer-3);
}

.upload-art__file {
  width: 52px;
  height: auto;
}

.upload-art__file--back {
  transform: translate(-14px, 10px);
  opacity: 0.84;
}

.upload-art__file--front {
  position: absolute;
  transform: translate(12px, -8px);
}

.upload-art:active {
  animation: upload-art-press 0.2s linear 1;
}

.upload-art:active .upload-art__file--front {
  animation: upload-art-bounce 0.2s linear 1;
}

@keyframes upload-art-press {
  0% { transform: scale(1); }
  50% { transform: scale(0.92); }
  100% { transform: scale(1); }
}

@keyframes upload-art-bounce {
  50% { transform: rotate(5deg) translate(26px, -44px); }
  100% { transform: scale(0.9) rotate(10deg) translate(52px, -76px); opacity: 0; }
}
</style>
