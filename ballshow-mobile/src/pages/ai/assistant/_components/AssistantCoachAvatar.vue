<template>
  <view class="assistant-coach-avatar">
    <view class="assistant-coach-avatar__scene">
      <view class="assistant-coach-avatar__glow assistant-coach-avatar__glow--a" />
      <view class="assistant-coach-avatar__glow assistant-coach-avatar__glow--b" />
      <view class="assistant-coach-avatar__blob">
        <view class="assistant-coach-avatar__grain" />
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.assistant-coach-avatar {
  position: relative;
  display: inline-block;
  width: 100%;
  height: 100%;
  flex: none;
}

.assistant-coach-avatar__scene {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.assistant-coach-avatar__glow {
  position: absolute;
  border-radius: 999rpx;
  filter: blur(12rpx);
  pointer-events: none;
}

.assistant-coach-avatar__glow--a {
  inset: 22% auto auto 18%;
  width: 34%;
  height: 34%;
  background: radial-gradient(circle, rgba(173, 232, 244, 0.38) 0%, rgba(173, 232, 244, 0) 76%);
  animation: assistant-avatar-glow-a 6s ease-in-out infinite alternate;
}

.assistant-coach-avatar__glow--b {
  inset: auto 18% 20% auto;
  width: 28%;
  height: 28%;
  background: radial-gradient(circle, rgba(221, 160, 255, 0.22) 0%, rgba(221, 160, 255, 0) 78%);
  animation: assistant-avatar-glow-b 7s ease-in-out infinite alternate;
}

.assistant-coach-avatar__blob {
  position: absolute;
  inset: 17%;
  overflow: hidden;
  background-color: #ffffff;
  background-image:
    radial-gradient(circle at 85% 80%, hsla(150.88, 62%, 73%, 0.92) 9%, transparent 55%),
    radial-gradient(circle at 60% 24%, hsla(220, 100%, 78%, 0.92) 5%, transparent 72%),
    radial-gradient(circle at 13% 82%, hsla(297.79, 100%, 55%, 0.34) 5%, transparent 52%),
    radial-gradient(circle at 24% 7%, hsla(182, 72%, 68%, 0.92) 13%, transparent 68%);
  box-shadow:
    0 8rpx 18rpx rgba(50, 81, 197, 0.06),
    inset 0 2rpx 6rpx rgba(255, 255, 255, 0.26);
  animation: assistant-avatar-blob 10s ease-in-out infinite alternate;
}

.assistant-coach-avatar__grain {
  position: absolute;
  inset: 0;
  background: #ffffff;
  opacity: 0.3;
  mix-blend-mode: multiply;
  background-image:
    radial-gradient(rgba(255, 255, 255, 0.95) 0.55px, transparent 0.8px),
    radial-gradient(rgba(17, 24, 39, 0.12) 0.45px, transparent 0.75px);
  background-size: 10px 10px, 14px 14px;
  background-position: 0 0, 5px 6px;
  animation: assistant-avatar-grain 1.2s steps(2) infinite;
}

@keyframes assistant-avatar-blob {
  0% {
    border-radius: 46% 54% 60% 40% / 38% 42% 58% 62%;
    transform: rotate(0deg) scale(1);
  }
  25% {
    border-radius: 58% 42% 48% 52% / 44% 60% 40% 56%;
    transform: rotate(3deg) scale(1.01);
  }
  50% {
    border-radius: 40% 60% 54% 46% / 56% 40% 60% 44%;
    transform: rotate(-4deg) scale(0.99);
  }
  75% {
    border-radius: 60% 40% 46% 54% / 50% 64% 36% 50%;
    transform: rotate(4deg) scale(1.01);
  }
  100% {
    border-radius: 36% 64% 58% 42% / 58% 34% 66% 42%;
    transform: rotate(-3deg) scale(1);
  }
}

@keyframes assistant-avatar-grain {
  0% {
    transform: translate(0, 0);
  }
  25% {
    transform: translate(-2%, 1%);
  }
  50% {
    transform: translate(1%, -2%);
  }
  75% {
    transform: translate(2%, 1%);
  }
  100% {
    transform: translate(-1%, 2%);
  }
}

@keyframes assistant-avatar-glow-a {
  0% {
    transform: scale(0.96) translate(-2%, -1%);
    opacity: 0.54;
  }
  100% {
    transform: scale(1.04) translate(2%, 2%);
    opacity: 0.72;
  }
}

@keyframes assistant-avatar-glow-b {
  0% {
    transform: scale(0.94) translate(2%, 1%);
    opacity: 0.38;
  }
  100% {
    transform: scale(1.03) translate(-2%, -2%);
    opacity: 0.56;
  }
}
</style>
