<template>
  <label class="container">
    <input
      type="checkbox"
      :checked="liked"
      :disabled="loading"
      @change="emit('toggle')"
    >
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" class="like">
      <path d="M8 10V20M8 10L4 9.99998V20L8 20M8 10L13.1956 3.93847C13.6886 3.3633 14.4642 3.11604 15.1992 3.29977L15.2467 3.31166C16.5885 3.64711 17.1929 5.21057 16.4258 6.36135L14 9.99998H18.5604C19.8225 9.99998 20.7691 11.1546 20.5216 12.3922L19.3216 18.3922C19.1346 19.3271 18.3138 20 17.3604 20L8 20"></path>
    </svg>
    <svg width="40" height="40" xmlns="http://www.w3.org/2000/svg" class="celebrate">
      <polygon points="0,0 8,8"></polygon>
      <polygon points="0,20 8,20"></polygon>
      <polygon points="0,40 8,32"></polygon>
      <polygon points="40,0 32,8"></polygon>
      <polygon points="40,20 32,20"></polygon>
      <polygon points="40,40 32,32"></polygon>
    </svg>
    <span v-if="showCount" class="count">{{ countValue }}</span>
  </label>
</template>

<script setup name="LikeButton">
const props = defineProps({
  liked: {
    type: Boolean,
    default: false
  },
  count: {
    type: Number,
    default: 0
  },
  showCount: {
    type: Boolean,
    default: true
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['toggle'])

const countValue = computed(() => Math.max(0, Number(props.count || 0)))
</script>

<style scoped lang="scss">
.container {
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  cursor: pointer;
  user-select: none;
  padding: 6px 10px;
  border-radius: 8px;
  transition: background 0.2s;

  &:hover {
    background: rgba(59, 130, 246, 0.1);
  }

  input {
    position: absolute;
    opacity: 0;
    cursor: pointer;
    height: 0;
    width: 0;
  }

  .like {
    fill: none;
    stroke: var(--bs-text-secondary, #999);
    stroke-width: 2;
    transition: all 0.3s ease;
  }

  input:checked ~ .like {
    animation: kfs-fill-like 0.5s forwards;
    stroke: var(--bs-like-color, #ef4444);
  }

  .celebrate {
    position: absolute;
    animation: kfs-celebrate 1s;
    animation-fill-mode: forwards;
    display: none;
    stroke: var(--bs-like-color, #ef4444);
    pointer-events: none;
  }

  input:checked ~ .celebrate {
    display: block;
  }

  .count {
    margin-left: 4px;
    font-size: 12px;
    font-weight: 400;
    color: var(--bs-text-secondary, #999);
    min-width: 16px;
  }
}

@keyframes kfs-celebrate {
  0% {
    transform: scale(0);
    opacity: 0;
  }
  50% {
    opacity: 1;
  }
  100% {
    transform: scale(1.5) rotate(180deg);
    opacity: 0;
    display: none;
  }
}

@keyframes kfs-fill-like {
  0% {
    transform: scale(1);
  }
  50% {
    fill: var(--bs-like-color, #ef4444);
    stroke: var(--bs-like-color, #ef4444);
    transform: scale(1.2);
  }
  100% {
    fill: var(--bs-like-color, #ef4444);
    stroke: var(--bs-like-color, #ef4444);
    transform: scale(1);
  }
}
</style>
