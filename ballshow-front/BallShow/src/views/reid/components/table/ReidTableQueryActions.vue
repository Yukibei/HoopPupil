<template>
  <div class="reid-surface-btn-group">
    <el-button
      :disabled="queryDisabled"
      class="reid-surface-btn reid-surface-btn--wide reid-surface-btn--accent"
      @click="$emit('query')"
    >
      <el-icon><Search /></el-icon>
      {{ queryLabel }}
    </el-button>

    <el-button
      :disabled="resetDisabled"
      class="reid-surface-btn reid-surface-btn--wide"
      @click="$emit('reset')"
    >
      <el-icon><RefreshLeft /></el-icon>
      {{ resetLabel }}
    </el-button>
  </div>
</template>

<script setup>
import { RefreshLeft, Search } from '@element-plus/icons-vue'

defineProps({
  queryLabel: { type: String, default: '\u67E5\u8BE2' },
  resetLabel: { type: String, default: '\u91CD\u7F6E' },
  queryDisabled: { type: Boolean, default: false },
  resetDisabled: { type: Boolean, default: false }
})

defineEmits(['query', 'reset'])
</script>
