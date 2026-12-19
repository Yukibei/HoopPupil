<template>
  <div class="bs-match-card" :class="{ 'bs-match-card--clickable': clickable }" @click="handleClick">
    <div class="bs-match-card__header">
      <span class="bs-match-card__date">{{ formatDate(match.matchDate) }}</span>
      <span class="bs-match-card__status" :class="`bs-match-card__status--${match.status}`">
        {{ statusText }}
      </span>
    </div>
    
    <div class="bs-match-card__teams">
      <div class="bs-match-card__team">
        <img 
          v-if="match.homeTeamLogo" 
          :src="match.homeTeamLogo" 
          class="bs-match-card__team-logo" 
        />
        <div v-else class="bs-match-card__team-logo bs-match-card__team-logo--placeholder">
          <el-icon><Basketball /></el-icon>
        </div>
        <span class="bs-match-card__team-name">{{ match.homeTeamName || '主队' }}</span>
      </div>
      
      <div class="bs-match-card__score">
        <span class="bs-match-card__score-home">{{ match.homeScore || '-' }}</span>
        <span class="bs-match-card__score-divider">:</span>
        <span class="bs-match-card__score-away">{{ match.awayScore || '-' }}</span>
      </div>
      
      <div class="bs-match-card__team">
        <img 
          v-if="match.awayTeamLogo" 
          :src="match.awayTeamLogo" 
          class="bs-match-card__team-logo" 
        />
        <div v-else class="bs-match-card__team-logo bs-match-card__team-logo--placeholder">
          <el-icon><Basketball /></el-icon>
        </div>
        <span class="bs-match-card__team-name">{{ match.awayTeamName || '客队' }}</span>
      </div>
    </div>
    
    <div class="bs-match-card__footer" v-if="match.venue">
      <el-icon><Location /></el-icon>
      <span>{{ match.venue }}</span>
    </div>
  </div>
</template>

<script setup>
import { Basketball, Location } from '@element-plus/icons-vue'
import { computed } from 'vue'

const props = defineProps({
  match: {
    type: Object,
    required: true,
    default: () => ({
      matchDate: '',
      status: 'pending',
      homeTeamName: '',
      homeTeamLogo: '',
      homeScore: null,
      awayTeamName: '',
      awayTeamLogo: '',
      awayScore: null,
      venue: ''
    })
  },
  clickable: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['click'])

const statusText = computed(() => {
  const statusMap = {
    pending: '未开始',
    live: '比赛中',
    finished: '已结束'
  }
  return statusMap[props.match.status] || '未知'
})

function formatDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function handleClick() {
  if (props.clickable) {
    emit('click', props.match)
  }
}
</script>

<style scoped lang="scss">
.bs-match-card {
  background-color: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card);
  padding: var(--bs-spacing-lg);
  transition: all var(--bs-transition-base);

  &--clickable {
    cursor: pointer;

    &:hover {
      border-color: var(--bs-primary);
      transform: translateY(-2px);
      box-shadow: var(--bs-shadow-glow-primary);
    }
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--bs-spacing-lg);
  }

  &__date {
    font-size: var(--bs-font-sm);
    color: var(--bs-text-secondary);
  }

  &__status {
    padding: 4px 12px;
    border-radius: var(--bs-radius-tag);
    font-size: var(--bs-font-xs);
    font-weight: 500;

    &--pending {
      background: rgba(139, 157, 195, 0.15);
      color: var(--bs-text-secondary);
    }

    &--live {
      background: rgba(74, 222, 128, 0.15);
      color: var(--bs-success);
      animation: pulse 2s ease-in-out infinite;
    }

    &--finished {
      background: rgba(139, 157, 195, 0.1);
      color: var(--bs-text-tertiary);
    }
  }

  &__teams {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__team {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;

    &-logo {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      object-fit: cover;
      margin-bottom: var(--bs-spacing-sm);

      &--placeholder {
        display: flex;
        align-items: center;
        justify-content: center;
        background: linear-gradient(135deg, var(--bs-bg-darker), var(--bs-bg-dark));
        border: 2px solid var(--bs-border);

        .el-icon {
          font-size: 24px;
          color: var(--bs-text-tertiary);
        }
      }
    }

    &-name {
      font-size: var(--bs-font-sm);
      font-weight: 600;
      color: var(--bs-text-primary);
      text-align: center;
    }
  }

  &__score {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0 var(--bs-spacing-md);

    &-home, &-away {
      font-size: 28px;
      font-weight: 700;
      font-family: var(--bs-font-mono);
      color: var(--bs-text-primary);
    }

    &-divider {
      font-size: 20px;
      color: var(--bs-text-tertiary);
      margin: 4px 0;
    }
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--bs-spacing-xs);
    margin-top: var(--bs-spacing-md);
    padding-top: var(--bs-spacing-md);
    border-top: 1px solid var(--bs-border);
    font-size: var(--bs-font-xs);
    color: var(--bs-text-tertiary);

    .el-icon {
      font-size: 14px;
    }
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}
</style>
