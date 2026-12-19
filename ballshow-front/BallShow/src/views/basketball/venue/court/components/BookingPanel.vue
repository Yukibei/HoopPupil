<template>
  <el-drawer
    v-model="visible"
    title="球场详情与预约"
    size="620px"
    direction="rtl"
    destroy-on-close
    class="booking-drawer"
    @close="handleClose"
  >
    <template v-if="court">
      <header class="booking-venue">
        <p class="booking-venue__eyebrow">场馆信息</p>
        <h2>{{ court.courtName }}</h2>
        <p>{{ court.address || '地址待确认' }}</p>
        <div class="booking-venue__facts">
          <span>{{ court.openTime && court.closeTime ? `${court.openTime} - ${court.closeTime}` : '营业时间待确认' }}</span>
          <span>{{ court.price != null ? `¥${court.price} / 小时` : '价格待确认' }}</span>
          <span>{{ court.courtCount ? `${court.courtCount} 块场地` : '场地数量待确认' }}</span>
        </div>
      </header>

      <section class="booking-availability" aria-label="预约时段">
        <div class="booking-availability__heading">
          <h3>选择日期与时段</h3>
          <p>先查看可约名额，再确认预约。</p>
        </div>
        <p v-if="court.status !== '0'" class="booking-availability__notice" role="status">球场暂停开放，目前无法预约。</p>
        <div v-else class="slot-query">
        <el-date-picker
          v-model="queryDate"
          type="date"
          placeholder="选择日期"
          value-format="YYYY-MM-DD"
          :disabled-date="disablePastDate"
          class="slot-query__picker"
        />
        <el-tooltip content="查询可用时段" placement="top">
          <el-button
            circle
            type="primary"
            class="slot-query__action"
            aria-label="查询可用时段"
            :loading="slotsLoading"
            :disabled="!queryDate || court.status !== '0'"
            @click="fetchSlots"
          >
            <el-icon><Search /></el-icon>
          </el-button>
        </el-tooltip>
        </div>

      <el-table v-if="court.status === '0' && slots.length" :data="slots" size="small" class="booking-slots-table mt12" border>
        <el-table-column label="时段" prop="time" width="130" />
        <el-table-column label="可用/总数" width="100">
          <template #default="{ row }">
            <span :class="row.available > 0 ? 'text-green' : 'text-red'">{{ row.available }}/{{ row.total }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button v-if="row.available > 0" type="primary" size="small" @click="openBookingDialog(row)">预约</el-button>
            <el-tag v-else type="danger" size="small">已满</el-tag>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-else-if="court.status === '0' && slotsQueried && !slotsLoading" description="该日期暂无可约时段" :image-size="60" />
      </section>

      <section class="booking-preview mb20">
        <div class="booking-preview__copy">
          <p class="booking-preview__eyebrow">VENUE GLANCE</p>
          <div class="booking-preview__head">
            <h3 class="booking-preview__title">球馆样貌预览</h3>
            <span class="booking-preview__hint">拖动预览</span>
          </div>
          <p class="booking-preview__desc">拖动查看球场空间示意模型，预约前可先了解场地布局。</p>
        </div>
        <BasketballCourtHero3D plain />
      </section>
      <section v-if="court.description || court.phone" class="booking-more">
        <h3>更多场馆信息</h3>
        <p v-if="court.description">{{ court.description }}</p>
        <p v-if="court.phone">联系电话：{{ court.phone }}</p>
      </section>
    </template>

    <el-dialog v-model="bookingVisible" title="确认预约" width="400px" append-to-body>
      <el-form label-width="80px">
        <el-form-item label="球场">{{ court?.courtName }}</el-form-item>
        <el-form-item label="日期">{{ queryDate }}</el-form-item>
        <el-form-item label="时段">{{ bookingSlot.time }}</el-form-item>
        <el-form-item label="备注">
          <el-input v-model="bookingRemark" placeholder="选填" maxlength="200" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="bookingVisible = false">取消</el-button>
        <el-button type="primary" :loading="bookingSubmitting" @click="submitBooking">确认预约</el-button>
      </template>
    </el-dialog>
  </el-drawer>
</template>

<script setup>
import { getCurrentInstance, ref, computed, watch } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { getAvailableSlots, addBooking } from '@/api/basketball/venue/court'
import BasketballCourtHero3D from './BasketballCourtHero3D.vue'

const { proxy } = getCurrentInstance()

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  selectedDate: { type: String, default: '' },
  court: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue', 'booked'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const queryDate = ref('')
const slots = ref([])
const slotsLoading = ref(false)
const slotsQueried = ref(false)
const bookingVisible = ref(false)
const bookingSlot = ref({})
const bookingRemark = ref('')
const bookingSubmitting = ref(false)
let slotRequestId = 0

watch(() => props.modelValue, (isOpen) => {
  if (isOpen) {
    queryDate.value = props.selectedDate || ''
    if (queryDate.value) fetchSlots()
  }
})

watch(queryDate, () => {
  slotRequestId += 1
  slots.value = []
  slotsQueried.value = false
  slotsLoading.value = false
}, { flush: 'sync' })

function disablePastDate(date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date < today
}

function fetchSlots() {
  if (!props.court || props.court.status !== '0' || !queryDate.value) return
  const requestedDate = queryDate.value
  const requestedCourtId = props.court.courtId
  const requestId = ++slotRequestId
  slotsLoading.value = true
  slotsQueried.value = false
  getAvailableSlots({ courtId: requestedCourtId, date: requestedDate })
    .then((res) => {
      if (requestId !== slotRequestId || requestedDate !== queryDate.value || requestedCourtId !== props.court?.courtId) return
      slots.value = res.data?.slots || []
      slotsQueried.value = true
    })
    .catch(() => {
      if (requestId !== slotRequestId) return
      proxy.$modal.msgError('查询时段失败')
    })
    .finally(() => {
      if (requestId === slotRequestId) slotsLoading.value = false
    })
}

function openBookingDialog(slot) {
  if (props.court?.status !== '0') return
  bookingSlot.value = slot
  bookingRemark.value = ''
  bookingVisible.value = true
}

function submitBooking() {
  if (props.court?.status !== '0') return
  const times = bookingSlot.value.time.split('-')
  bookingSubmitting.value = true
  addBooking({
    courtId: props.court.courtId,
    bookingDate: queryDate.value,
    startTime: times[0],
    endTime: times[1],
    remark: bookingRemark.value
  })
    .then(() => {
      proxy.$modal.msgSuccess('预约成功')
      bookingVisible.value = false
      emit('booked')
      fetchSlots()
    })
    .catch(() => {
      proxy.$modal.msgError('预约失败')
    })
    .finally(() => {
      bookingSubmitting.value = false
    })
}

function handleClose() {
  queryDate.value = ''
  slots.value = []
  slotsQueried.value = false
}
</script>

<style src="./BookingPanel.css"></style>
