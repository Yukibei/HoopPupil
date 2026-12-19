<template>
  <div class="bs-player-card" @click="handleClick">
    <div class="bs-player-card__avatar-wrapper">
      <img
        :src="player.avatarUrl || defaultAvatar"
        :alt="player.playerName"
        class="bs-player-card__avatar"
      />
      <div class="bs-player-card__number">{{ player.jerseyNumber }}</div>
    </div>
    <div class="bs-player-card__info">
      <h3 class="bs-player-card__name">{{ player.playerName }}</h3>
      <div class="bs-player-card__meta">
        <span class="bs-player-card__team">{{ player.teamName || '自由球员' }}</span>
        <span class="bs-player-card__position" :class="`bs-player-card__position--${player.position?.toLowerCase()}`">
          {{ player.position }}
        </span>
      </div>
      <div class="bs-player-card__stats" v-if="showStats">
        <div class="bs-player-card__stat">
          <span class="bs-player-card__stat-value">{{ player.height || '-' }}</span>
          <span class="bs-player-card__stat-label">身高cm</span>
        </div>
        <div class="bs-player-card__stat">
          <span class="bs-player-card__stat-value">{{ player.weight || '-' }}</span>
          <span class="bs-player-card__stat-label">体重kg</span>
        </div>
      </div>
    </div>
    <div class="bs-player-card__overlay">
      <el-icon><View /></el-icon>
      <span>查看详情</span>
    </div>
  </div>
</template>

<script setup>
import { View } from '@element-plus/icons-vue'

const props = defineProps({
  player: {
    type: Object,
    required: true,
    default: () => ({
      playerName: '',
      jerseyNumber: '',
      position: '',
      teamName: '',
      avatarUrl: '',
      height: '',
      weight: ''
    })
  },
  showStats: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['click'])

const defaultAvatar = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect fill="%231E3A5F" width="100" height="100"/%3E%3Ctext x="50" y="55" text-anchor="middle" fill="%23FF6B35" font-size="40" font-family="Arial"%3E%3F%3C/text%3E%3C/svg%3E'

function handleClick() {
  emit('click', props.player)
}
</script>

<style scoped lang="scss">
.bs-player-card {
  position: relative;
  background-color: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card);
  overflow: hidden;
  cursor: pointer;
  transition: all var(--bs-transition-base);

  &:hover {
    border-color: var(--bs-primary);
    transform: translateY(-4px);
    box-shadow: var(--bs-shadow-glow-primary);

    .bs-player-card__avatar {
      transform: scale(1.05);
    }

    .bs-player-card__overlay {
      opacity: 1;
    }
  }

  &__avatar-wrapper {
    position: relative;
    width: 100%;
    height: 200px;
    overflow: hidden;
    background: linear-gradient(135deg, var(--bs-bg-darker) 0%, var(--bs-bg-dark) 100%);
  }

  &__avatar {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;
  }

  &__number {
    position: absolute;
    bottom: 12px;
    right: 12px;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
    border-radius: 8px;
    font-size: 18px;
    font-weight: 700;
    color: white;
    box-shadow: 0 4px 12px rgba(255, 107, 53, 0.4);
  }

  &__info {
    padding: var(--bs-spacing-md);
  }

  &__name {
    font-size: var(--bs-font-lg);
    font-weight: 700;
    color: var(--bs-text-primary);
    margin: 0 0 var(--bs-spacing-xs) 0;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: var(--bs-spacing-sm);
    margin-bottom: var(--bs-spacing-sm);
  }

  &__team {
    font-size: var(--bs-font-sm);
    color: var(--bs-text-secondary);
  }

  &__position {
    display: inline-block;
    padding: 2px 8px;
    background: rgba(0, 212, 170, 0.15);
    color: var(--bs-accent);
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;

    &--pg, &--sg { background: rgba(96, 165, 250, 0.15); color: #60A5FA; }
    &--sf, &--pf { background: rgba(168, 85, 247, 0.15); color: #A855F7; }
    &--c { background: rgba(251, 191, 36, 0.15); color: #FBBF24; }
  }

  &__stats {
    display: flex;
    gap: var(--bs-spacing-md);
    padding-top: var(--bs-spacing-sm);
    border-top: 1px solid var(--bs-border);
  }

  &__stat {
    display: flex;
    flex-direction: column;
    
    &-value {
      font-size: var(--bs-font-md);
      font-weight: 600;
      color: var(--bs-text-primary);
      font-family: var(--bs-font-mono);
    }

    &-label {
      font-size: 11px;
      color: var(--bs-text-tertiary);
    }
  }

  &__overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(10, 22, 40, 0.8);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--bs-spacing-sm);
    opacity: 0;
    transition: opacity var(--bs-transition-base);

    .el-icon {
      font-size: 32px;
      color: var(--bs-primary);
    }

    span {
      color: var(--bs-text-primary);
      font-size: var(--bs-font-sm);
      font-weight: 500;
    }
  }
}
</style>
