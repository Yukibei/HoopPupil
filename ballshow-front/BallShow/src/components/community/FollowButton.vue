<template>
  <button class="follow-btn" :class="{ following: following, animating: animating }" :disabled="disabled || loading" @click="handleClick">
    <span class="svg-wrapper">
      <svg viewBox="0 0 24 24" class="svg-outline" xmlns="http://www.w3.org/2000/svg">
        <path d="M17.5,1.917a6.4,6.4,0,0,0-5.5,3.3,6.4,6.4,0,0,0-5.5-3.3A6.8,6.8,0,0,0,0,8.967c0,4.547,4.786,9.513,8.8,12.88a4.974,4.974,0,0,0,6.4,0C19.214,18.48,24,13.514,24,8.967A6.8,6.8,0,0,0,17.5,1.917Zm-3.585,18.4a2.973,2.973,0,0,1-3.83,0C4.947,16.006,2,11.87,2,8.967a4.8,4.8,0,0,1,4.5-5.05A4.8,4.8,0,0,1,11,8.967a1,1,0,0,0,2,0,4.8,4.8,0,0,1,4.5-5.05A4.8,4.8,0,0,1,22,8.967C22,11.87,19.053,16.006,13.915,20.313Z"></path>
      </svg>
      <svg viewBox="0 0 24 24" class="svg-filled" xmlns="http://www.w3.org/2000/svg">
        <path d="M17.5,1.917a6.4,6.4,0,0,0-5.5,3.3,6.4,6.4,0,0,0-5.5-3.3A6.8,6.8,0,0,0,0,8.967c0,4.547,4.786,9.513,8.8,12.88a4.974,4.974,0,0,0,6.4,0C19.214,18.48,24,13.514,24,8.967A6.8,6.8,0,0,0,17.5,1.917Z"></path>
      </svg>
      <svg class="svg-celebrate" width="50" height="50" xmlns="http://www.w3.org/2000/svg">
        <polygon points="10,10 20,20"></polygon>
        <polygon points="10,50 20,50"></polygon>
        <polygon points="20,80 30,70"></polygon>
        <polygon points="90,10 80,20"></polygon>
        <polygon points="90,50 80,50"></polygon>
        <polygon points="80,80 70,70"></polygon>
      </svg>
    </span>
    <span class="text">{{ following ? '已关注' : '关注' }}</span>
  </button>
</template>

<script setup name="FollowButton">
const props = defineProps({
  following: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['toggle'])
const animating = ref(false)

const handleClick = () => {
  animating.value = true
  emit('toggle')
  setTimeout(() => {
    animating.value = false
  }, 500)
}
</script>

<style scoped lang="scss">
.follow-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 400;
  transition: all 0.3s ease;
  border: 1px solid var(--bs-border, #3b3b3d);
  background: var(--bs-bg-dark, #1a1a1a);
  color: var(--bs-text-secondary, #999);
  cursor: pointer;
  overflow: visible;

  &:hover {
    border-color: #ff4d4f;
    color: #ff4d4f;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  &.following {
    border-color: #ff4d4f;
    background: rgba(255, 77, 79, 0.1);
    color: #ff4d4f;

    &:hover {
      .text::after {
        content: '取消关注';
      }
      .text {
        opacity: 0;
        max-width: 0;
        margin-left: 0;
      }
    }
  }

  .svg-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    flex-shrink: 0;
  }

  .svg-outline,
  .svg-filled {
    position: absolute;
    width: 18px;
    height: 18px;
    --heart-color: #ff4d4f;
    fill: var(--heart-color);
    transition: all 0.3s ease;
  }

  .svg-outline {
    opacity: 0.5;
  }

  .svg-filled {
    transform: scale(0);
    display: none;
  }

  &.following {
    .svg-outline {
      display: none;
    }
    .svg-filled {
      display: block;
      transform: scale(1);
    }
  }

  &.following.animating {
    .svg-filled {
      animation: heart-pop 0.5s ease forwards;
    }
  }

  .svg-celebrate {
    position: absolute;
    width: 50px;
    height: 50px;
    animation: celebrate-pop 0.6s ease-out forwards;
    stroke: #ff4d4f;
    fill: #ff4d4f;
    stroke-width: 2px;
    pointer-events: none;
    opacity: 0;
    transform: scale(0);
  }

  &.following .svg-celebrate {
    animation: celebrate-pop 0.6s ease-out forwards;
  }

  .text {
    transition: all 0.3s ease;
    white-space: nowrap;
    font-size: 12px;
    overflow: hidden;
    max-width: 60px;
  }
}

@keyframes heart-pop {
  0% {
    transform: scale(0);
  }
  50% {
    transform: scale(1.3);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes celebrate-pop {
  0% {
    opacity: 0;
    transform: scale(0);
  }
  30% {
    opacity: 1;
    transform: scale(1.2);
  }
  100% {
    opacity: 0;
    transform: scale(1.5) rotate(180deg);
  }
}
</style>
