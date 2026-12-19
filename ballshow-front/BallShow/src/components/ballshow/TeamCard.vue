<template>
  <div class="bs-team-card" :class="{ 'bs-team-card--clickable': clickable }" @click="handleClick">
    <div class="bs-team-card__logo-wrapper" :style="teamColorStyle">
      <img
        v-if="team.logoUrl"
        :src="team.logoUrl"
        :alt="team.teamName"
        class="bs-team-card__logo"
      />
      <div v-else class="bs-team-card__logo-placeholder">
        <el-icon><Basketball /></el-icon>
      </div>
    </div>
    <h3 class="bs-team-card__name">{{ team.teamName }}</h3>
    <p class="bs-team-card__city">{{ team.city || '待定' }}</p>
    <div class="bs-team-card__stats">
      <div class="bs-team-card__stat">
        <span class="bs-team-card__stat-value">{{ team.playerCount || 0 }}</span>
        <span class="bs-team-card__stat-label">球员</span>
      </div>
      <div class="bs-team-card__stat">
        <span class="bs-team-card__stat-value">{{ team.winCount || 0 }}</span>
        <span class="bs-team-card__stat-label">胜场</span>
      </div>
    </div>
    <div class="bs-team-card__action" v-if="showAction">
      <el-button type="primary" size="small" round>
        <el-icon><View /></el-icon>
        查看
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { Basketball, View } from '@element-plus/icons-vue'
import { computed } from 'vue'

const props = defineProps({
  team: {
    type: Object,
    required: true,
    default: () => ({
      teamName: '',
      city: '',
      logoUrl: '',
      primaryColor: '',
      playerCount: 0,
      winCount: 0
    })
  },
  clickable: {
    type: Boolean,
    default: true
  },
  showAction: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['click'])

const teamColorStyle = computed(() => {
  if (props.team.primaryColor) {
    return {
      borderColor: props.team.primaryColor,
      boxShadow: `0 0 20px ${props.team.primaryColor}40`
    }
  }
  return {}
})

function handleClick() {
  if (props.clickable) {
    emit('click', props.team)
  }
}
</script>

<style scoped lang="scss">
.bs-team-card {
  background-color: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card);
  padding: var(--bs-spacing-lg);
  text-align: center;
  transition: all var(--bs-transition-base);

  &--clickable {
    cursor: pointer;

    &:hover {
      border-color: var(--bs-primary);
      transform: translateY(-2px);
      box-shadow: var(--bs-shadow-glow-primary);

      .bs-team-card__logo {
        transform: scale(1.1);
      }
    }
  }

  &__logo-wrapper {
    width: 80px;
    height: 80px;
    margin: 0 auto var(--bs-spacing-md);
    border-radius: 50%;
    overflow: hidden;
    border: 3px solid var(--bs-border);
    transition: all var(--bs-transition-base);
  }

  &__logo {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;
  }

  &__logo-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, var(--bs-bg-darker), var(--bs-bg-dark));
    
    .el-icon {
      font-size: 36px;
      color: var(--bs-text-tertiary);
    }
  }

  &__name {
    font-size: var(--bs-font-lg);
    font-weight: 700;
    color: var(--bs-text-primary);
    margin: 0 0 var(--bs-spacing-xs) 0;
  }

  &__city {
    font-size: var(--bs-font-sm);
    color: var(--bs-text-secondary);
    margin: 0 0 var(--bs-spacing-md) 0;
  }

  &__stats {
    display: flex;
    justify-content: center;
    gap: var(--bs-spacing-lg);
    padding-top: var(--bs-spacing-md);
    border-top: 1px solid var(--bs-border);
  }

  &__stat {
    display: flex;
    flex-direction: column;
    align-items: center;

    &-value {
      font-size: var(--bs-font-xl);
      font-weight: 700;
      color: var(--bs-primary);
      font-family: var(--bs-font-mono);
    }

    &-label {
      font-size: 11px;
      color: var(--bs-text-tertiary);
    }
  }

  &__action {
    margin-top: var(--bs-spacing-md);
  }
}
</style>
