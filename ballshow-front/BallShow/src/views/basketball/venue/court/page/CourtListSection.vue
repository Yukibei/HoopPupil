<template>
  <section id="court-list" class="court-browser">
    <div class="court-browser__head">
      <div>
        <p class="court-browser__eyebrow">EXPLORE COURTS</p>
        <h2>探索场馆</h2>
        <p>选择合适的球场，查看场地信息与预约时段。</p>
      </div>
      <span v-if="!loading" class="court-browser__count">共 {{ total }} 个球场</span>
    </div>
    <div class="court-toolbar">
      <div class="court-toolbar__search">
        <label for="court-search">球场名称</label>
        <el-input
          id="court-search"
          v-model="query.courtName"
          clearable
          placeholder="搜索球场名称"
          class="court-search-input"
          @keyup.enter="searchCourts"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>
      <div class="court-toolbar__search">
        <label for="court-address">位置</label>
        <el-input id="court-address" v-model="query.address" clearable placeholder="搜索区域或地址" class="court-search-input" @keyup.enter="searchCourts" />
      </div>
      <div class="court-toolbar__price">
        <label for="court-min-price">每小时价格</label>
        <div class="court-toolbar__price-fields">
          <el-input-number id="court-min-price" v-model="query.minPrice" :min="0" :controls="false" placeholder="最低价" @keyup.enter="searchCourts" />
          <span>至</span>
          <el-input-number v-model="query.maxPrice" :min="0" :controls="false" placeholder="最高价" aria-label="最高价" @keyup.enter="searchCourts" />
        </div>
      </div>
      <div class="court-toolbar__date">
        <label for="court-date">可预约日期</label>
        <el-date-picker id="court-date" v-model="query.bookingDate" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" :disabled-date="disablePastDate" />
      </div>
      <div class="court-toolbar__actions">
        <button type="button" class="court-toolbar__search-button" @click="searchCourts"><el-icon><Search /></el-icon>搜索球场</button>
        <button type="button" class="court-toolbar__text-button" @click="emit('reset')">重置</button>
        <button
          v-hasPermi="['basketball:court:add', 'basketball:court:edit', 'basketball:court:remove']"
          type="button"
          class="court-toolbar__text-button"
          @click="emit('manage')"
        >管理球场</button>
      </div>
    </div>

    <div class="court-content">
      <div class="court-list-card">
        <div class="section-title">
          <h3>全部球场</h3>
          <span>点击探索场馆查看详情与立体预览</span>
        </div>
        <el-skeleton v-if="loading" :rows="6" animated class="court-skeleton" />
        <el-empty v-else-if="!courtList.length" description="没有符合条件的可预约球场，请调整筛选条件" class="court-empty" />
        <el-row v-else :gutter="16" class="court-grid">
          <el-col v-for="item in courtList" :key="item.courtId" :xs="24" :sm="12" :lg="8">
            <CourtCard :court="item" @detail="emit('detail', item)" @review="emit('review', item)" />
          </el-col>
        </el-row>
        <pagination
          v-show="total > query.pageSize"
          v-model:page="query.pageNum"
          v-model:limit="query.pageSize"
          :total="total"
          layout="total, prev, pager, next"
          class="court-pagination"
          @pagination="emit('search')"
        />
      </div>
    </div>
  </section>
</template>

<script setup>
import { Search } from '@element-plus/icons-vue'
import CourtCard from '../components/CourtCard.vue'

const props = defineProps({
  courtList: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  query: {
    type: Object,
    required: true
  },
  total: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['detail', 'manage', 'reset', 'review', 'search'])

function searchCourts() {
  props.query.pageNum = 1
  emit('search')
}

function disablePastDate(date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date < today
}
</script>
