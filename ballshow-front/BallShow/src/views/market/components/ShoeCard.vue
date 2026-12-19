<template>
  <button
    type="button"
    class="shoe-card"
    :data-agent-key="`market-shoe-${shoe.shoeId}`"
    :aria-label="`查看 ${shoe.brand} ${shoe.shoeName}，价格 ¥${formatPrice(shoe.price)}`"
    @click="$emit('detail', shoe)"
  >
    <div class="card-cover">
      <el-image v-if="shoe.coverImg" :src="shoe.coverImg" fit="cover" class="cover-img" />
      <div v-else class="cover-empty">
        <el-icon :size="40"><Goods /></el-icon>
      </div>
      <div class="cover-gradient"></div>
      <span class="badge badge-verify">已鉴定</span>
      <span :class="['badge badge-cond', 'cond-' + conditionType]">{{ conditionLabel }}</span>
    </div>
    <div class="card-body">
      <div class="card-brand">{{ shoe.brand }}</div>
      <div class="card-name" :title="shoe.shoeName">{{ shoe.shoeName }}</div>
      <div class="card-bottom">
        <div class="card-price">
          <span class="price-sym">¥</span>
          <span class="price-num">{{ formatPrice(shoe.price) }}</span>
          <span v-if="shoe.originalPrice && shoe.originalPrice > shoe.price" class="price-orig">
            ¥{{ shoe.originalPrice }}
          </span>
        </div>
        <div class="card-meta">
          <el-icon :size="13"><View /></el-icon>
          <span>{{ shoe.viewCount || 0 }}</span>
        </div>
      </div>
    </div>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { Goods, View } from '@element-plus/icons-vue'
import { CONDITION_MAP } from '../constants'

const props = defineProps({ shoe: { type: Object, required: true } })
defineEmits(['detail'])

const conditionLabel = computed(() => CONDITION_MAP[props.shoe.condition]?.label || '全新')
const conditionType = computed(() => CONDITION_MAP[props.shoe.condition]?.type || 'success')

function formatPrice(p) {
  return p ? Number(p).toLocaleString() : '0'
}
</script>

<style scoped>
.shoe-card {
  display: block;
  width: 100%;
  padding: 0;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  border-radius: 12px;
  overflow: hidden;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  transition: transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
}

.shoe-card:focus-visible {
  outline: 3px solid var(--bs-primary);
  outline-offset: 3px;
}

.shoe-card:hover {
  transform: translateY(-6px);
  border-color: var(--bs-primary);
  box-shadow: var(--bs-shadow-glow-primary);
}

/* ---- Cover ---- */
.card-cover {
  position: relative;
  width: 100%;
  height: 202px;
  overflow: hidden;
  background: var(--bs-bg-dark-hover);
}

.cover-img {
  width: 100%;
  height: 100%;
  transition: transform 0.4s ease;
}

.shoe-card:hover .cover-img { transform: scale(1.06); }

.cover-empty {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bs-text-tertiary);
}

.cover-gradient {
  position: absolute;
  bottom: 0; left: 0; right: 0;
  height: 60px;
  background: linear-gradient(transparent, var(--bs-bg-dark));
  pointer-events: none;
}

/* ---- Badges ---- */
.badge {
  position: absolute;
  top: 10px;
  padding: 3px 10px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  z-index: 2;
  backdrop-filter: blur(6px);
}

.badge-verify {
  left: 10px;
  background: rgba(16, 185, 129, 0.85);
  color: #fff;
}

.badge-cond { right: 10px; }

.cond-success {
  background: rgba(16, 185, 129, 0.15);
  color: var(--bs-success, #34d399);
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.cond-primary {
  background: rgba(59, 130, 246, 0.15);
  color: var(--bs-primary);
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.cond-warning {
  background: rgba(245, 158, 11, 0.15);
  color: var(--bs-warning, #f59e0b);
  border: 1px solid rgba(245, 158, 11, 0.3);
}

/* ---- Body ---- */
.card-body { padding: 15px; }

.card-brand {
  font-size: 11px;
  color: var(--bs-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 1.5px;
  font-weight: 500;
  margin-bottom: 4px;
}

.card-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--bs-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 9px;
  line-height: 1.4;
}

.card-bottom {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.card-price { display: flex; align-items: baseline; gap: 2px; }

.price-sym { font-size: 14px; color: var(--bs-primary); font-weight: 600; }

.price-num {
  font-size: 21px;
  font-weight: 800;
  color: var(--bs-primary);
  line-height: 1;
}

.price-orig {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  text-decoration: line-through;
  margin-left: 6px;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 12px;
  color: var(--bs-text-tertiary);
}
</style>
