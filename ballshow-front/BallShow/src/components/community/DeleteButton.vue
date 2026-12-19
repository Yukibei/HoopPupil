<template>
  <button class="delete-btn" @click="emit('click')">
    <svg viewBox="0 0 15 17.5" height="15" width="13" xmlns="http://www.w3.org/2000/svg" class="icon">
      <path transform="translate(-2.5 -1.25)" d="M15,18.75H5A1.251,1.251,0,0,1,3.75,17.5V5H2.5V3.75h15V5H16.25V17.5A1.251,1.251,0,0,1,15,18.75ZM5,5V17.5H15V5Zm7.5,10H11.25V7.5H12.5V15ZM8.75,15H7.5V7.5H8.75V15ZM12.5,2.5h-5V1.25h5V2.5Z" fill="currentColor"></path>
    </svg>
  </button>
</template>

<script setup>
const emit = defineEmits(['click'])
</script>

<style scoped lang="scss">
.delete-btn {
  background-color: transparent;
  position: relative;
  border: none;
  cursor: pointer;
  padding: 5px 8px;
  border-radius: 6px;
  color: var(--bs-text-secondary, #999);
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;

  &::after {
    content: '删除';
    position: absolute;
    top: -130%;
    left: 50%;
    transform: translateX(-50%);
    width: fit-content;
    height: fit-content;
    background-color: rgb(168, 7, 7);
    padding: 4px 8px;
    border-radius: 5px;
    transition: 0.2s linear;
    transition-delay: 0.2s;
    color: white;
    font-size: 11px;
    opacity: 0;
    visibility: hidden;
    white-space: nowrap;
    z-index: 10;
  }

  .icon {
    transform: scale(1.1);
    transition: 0.2s linear;
  }

  &:hover {
    background: rgba(168, 7, 7, 0.1);
    color: rgb(168, 7, 7);

    .icon {
      transform: scale(1.3);
    }

    .icon path {
      fill: rgb(168, 7, 7);
    }

    &::after {
      visibility: visible;
      opacity: 1;
      top: -160%;
    }
  }
}
</style>
