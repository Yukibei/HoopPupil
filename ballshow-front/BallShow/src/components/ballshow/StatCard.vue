<template>
  <div class="bs-stat-card" :class="{ 'bs-stat-card--clickable': clickable }" @click="handleClick">
    <div class="bs-stat-card__icon" :style="iconStyle">
      <el-icon><component :is="icon" /></el-icon>
    </div>
    <div class="bs-stat-card__content">
      <div class="bs-stat-card__value" :class="{ 'bs-stat-card__value--animated': animated }">
        <span ref="valueRef">{{ displayValue }}</span>
      </div>
      <div class="bs-stat-card__label">{{ label }}</div>
    </div>
    <div class="bs-stat-card__trend" v-if="trend !== undefined" :class="trendClass">
      <el-icon><component :is="trendIcon" /></el-icon>
      <span>{{ Math.abs(trend) }}%</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { TrendCharts, TrendChartsFilled, Top } from '@element-plus/icons-vue'

const props = defineProps({
  value: {
    type: [Number, String],
    default: 0
  },
  label: {
    type: String,
    default: ''
  },
  icon: {
    type: String,
    default: 'TrendCharts'
  },
  color: {
    type: String,
    default: 'primary'
  },
  trend: {
    type: Number,
    default: undefined
  },
  animated: {
    type: Boolean,
    default: false
  },
  clickable: {
    type: Boolean,
    default: false
  },
  suffix: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['click'])

const valueRef = ref(null)
const displayValue = ref(props.value)

const iconStyle = computed(() => {
  const colorMap = {
    primary: 'linear-gradient(135deg, #FF6B35, #FF8F5E)',
    success: 'linear-gradient(135deg, #4ADE80, #22C55E)',
    warning: 'linear-gradient(135deg, #FBBF24, #F59E0B)',
    danger: 'linear-gradient(135deg, #F87171, #EF4444)',
    info: 'linear-gradient(135deg, #60A5FA, #3B82F6)',
    accent: 'linear-gradient(135deg, #00D4AA, #00B894)'
  }
  return {
    background: colorMap[props.color] || colorMap.primary
  }
})

const trendClass = computed(() => {
  if (props.trend > 0) return 'bs-stat-card__trend--up'
  if (props.trend < 0) return 'bs-stat-card__trend--down'
  return ''
})

const trendIcon = computed(() => {
  return props.trend >= 0 ? 'TrendCharts' : 'TrendChartsFilled'
})

function animateValue(start, end, duration) {
  if (start === end) return
  const range = end - start
  const startTime = performance.now()
  
  function update(currentTime) {
    const elapsed = currentTime - startTime
    const progress = Math.min(elapsed / duration, 1)
    const easeProgress = 1 - Math.pow(1 - progress, 3)
    displayValue.value = Math.round(start + range * easeProgress)
    
    if (progress < 1) {
      requestAnimationFrame(update)
    }
  }
  
  requestAnimationFrame(update)
}

watch(() => props.value, (newVal, oldVal) => {
  if (props.animated && typeof newVal === 'number') {
    animateValue(oldVal || 0, newVal, 1000)
  } else {
    displayValue.value = newVal
  }
})

onMounted(() => {
  if (props.animated && typeof props.value === 'number') {
    animateValue(0, props.value, 1000)
  }
})

function handleClick() {
  if (props.clickable) {
    emit('click')
  }
}
</script>

<style scoped lang="scss">
.bs-stat-card {
  background: linear-gradient(135deg, var(--bs-bg-dark) 0%, var(--bs-bg-dark-hover) 100%);
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card);
  padding: var(--bs-spacing-lg);
  display: flex;
  align-items: center;
  gap: var(--bs-spacing-md);
  position: relative;
  overflow: hidden;
  transition: all var(--bs-transition-base);

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 120px;
    height: 120px;
    background: radial-gradient(circle, var(--bs-primary) 0%, transparent 70%);
    opacity: 0.08;
    transform: translate(30%, -30%);
  }

  &--clickable {
    cursor: pointer;

    &:hover {
      border-color: var(--bs-primary);
      transform: translateY(-2px);
      box-shadow: var(--bs-shadow-glow-primary);
    }
  }

  &__icon {
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--bs-radius-button);
    flex-shrink: 0;

    .el-icon {
      font-size: 24px;
      color: white;
    }
  }

  &__content {
    flex: 1;
    min-width: 0;
  }

  &__value {
    font-size: var(--bs-font-2xl);
    font-weight: 700;
    color: var(--bs-text-primary);
    font-family: var(--bs-font-mono);
    line-height: 1.2;

    &--animated {
      animation: countUp 0.5s ease-out;
    }
  }

  &__label {
    font-size: var(--bs-font-sm);
    color: var(--bs-text-secondary);
    margin-top: 4px;
  }

  &__trend {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: var(--bs-radius-tag);
    font-size: var(--bs-font-xs);
    font-weight: 500;

    &--up {
      background: rgba(74, 222, 128, 0.15);
      color: var(--bs-success);
    }

    &--down {
      background: rgba(248, 113, 113, 0.15);
      color: var(--bs-error);
    }

    .el-icon {
      font-size: 14px;
    }
  }
}

@keyframes countUp {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
