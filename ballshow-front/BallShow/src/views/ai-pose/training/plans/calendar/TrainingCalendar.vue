<template>
  <section class="training-calendar" aria-label="训练日历" @keydown="onShortcut">
    <header class="calendar-toolbar">
      <div class="calendar-tools">
        <button class="calendar-button calendar-button--primary" type="button" aria-label="选择训练计划" @click="$emit('browse')">
          <Plus aria-hidden="true" /><span>选择计划</span>
        </button>
        <button class="calendar-button" type="button" aria-label="回到今天" @click="anchor = new Date()">
          <Calendar aria-hidden="true" /><span>今天</span>
        </button>
      </div>
      <div class="calendar-period">
        <button class="calendar-button calendar-button--ghost" type="button" aria-label="上一页" @click="step(-1)"><ArrowLeft /></button>
        <h3 aria-live="polite">{{ periodTitle }}</h3>
        <button class="calendar-button calendar-button--ghost" type="button" aria-label="下一页" @click="step(1)"><ArrowRight /></button>
      </div>
      <el-dropdown trigger="click" placement="bottom-end" @command="view = $event">
        <button type="button" class="calendar-button" aria-label="切换日历视图">{{ viewLabels[view] }}<ArrowDown /></button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item v-for="(label, option) in viewLabels" :key="option" :command="option">
              {{ label }}视图 <kbd class="calendar-shortcut">{{ option[0].toUpperCase() }}</kbd>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </header>

    <div v-if="view === 'month'" class="calendar-month">
      <div class="calendar-weekdays">
        <span v-for="weekday in weekdays" :key="weekday">{{ weekday }}</span>
      </div>
      <div v-for="(week, index) in weeks" :key="index" class="calendar-week">
        <div v-for="day in week" :key="dayKey(day)" class="calendar-cell" :class="{ 'calendar-cell--outside': day.getMonth() !== anchor.getMonth() }">
          <button type="button" class="calendar-date" :class="{ 'calendar-date--today': dayKey(day) === today }"
            :aria-label="`${fullDate.format(day)}，查看日视图`" @click="openDay(day)">{{ day.getDate() }}</button>
          <button v-for="event in visibleEvents(day)" :key="event.id" type="button" class="calendar-event"
            :data-color="event.color" :title="`${event.time} ${event.title}`" @click="selectedEvent = event">
            <time>{{ event.time }}</time><span>{{ event.title }}</span>
          </button>
          <el-popover v-if="remainingEvents(day) > 0" trigger="click" placement="bottom" :width="220">
            <template #reference>
              <button type="button" class="calendar-more" :aria-label="`查看 ${fullDate.format(day)} 的全部训练`">+ {{ remainingEvents(day) }}<span> 项</span></button>
            </template>
            <p class="calendar-popover-title">{{ fullDate.format(day) }}</p>
            <div class="calendar-popover-events">
              <button v-for="event in eventsFor(day)" :key="event.id" type="button" class="calendar-event" :data-color="event.color" @click="selectedEvent = event">
                <time>{{ event.time }}</time><span>{{ event.title }}</span>
              </button>
            </div>
          </el-popover>
        </div>
      </div>
    </div>

    <div v-else ref="timeline" class="calendar-timeline" :style="{ '--calendar-days': days.length }">
      <div class="calendar-timeline__header">
        <span>时间</span>
        <span v-for="day in days" :key="dayKey(day)" :class="{ 'calendar-timeline__today': dayKey(day) === today }">
          {{ weekdays[day.getDay()] }} {{ day.getDate() }}
        </span>
      </div>
      <div v-for="hour in hours" :key="hour" class="calendar-hour" :data-hour="hour">
        <time class="calendar-hour__label">{{ String(hour).padStart(2, '0') }}:00</time>
        <div v-for="day in days" :key="dayKey(day)" class="calendar-hour__day">
          <div v-for="(slot, slotIndex) in slotsFor(day, hour)" :key="slotIndex" class="calendar-hour__slot">
            <button v-for="event in slot" :key="event.id" type="button" class="calendar-event" :data-color="event.color"
              :aria-label="`${event.time} ${event.title}`" :title="`${event.time} ${event.title}`" @click="selectedEvent = event">
              <span>{{ event.title }}</span>
            </button>
          </div>
          <span v-if="dayKey(day) === today && now.getHours() === hour" class="calendar-now" :style="{ top: `${now.getMinutes() / 60 * 100}%` }" aria-hidden="true"></span>
        </div>
      </div>
    </div>

    <el-dialog :model-value="Boolean(selectedEvent)" :title="selectedEvent?.title" width="min(92vw, 440px)" @close="selectedEvent = null">
      <template v-if="selectedEvent">
        <p>{{ selectedEvent.planName }} · 第 {{ selectedEvent.trainingDay }} 天</p>
        <p>{{ selectedEvent.date }} {{ selectedEvent.time }} 完成</p>
        <RouterLink class="calendar-button calendar-button--primary" :to="{ name: 'TrainingPlanDetail', params: { templateId: selectedEvent.templateId } }">查看计划</RouterLink>
      </template>
    </el-dialog>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useIntervalFn, useMediaQuery } from '@vueuse/core'
import { ArrowDown, ArrowLeft, ArrowRight, Calendar, Plus } from '@element-plus/icons-vue'
import { calendarDays, calendarEvents, dayKey, moveDays } from './calendarEvents.js'

const props = defineProps({ plans: { type: Array, required: true } })
defineEmits(['browse'])

const anchor = ref(new Date())
const now = ref(new Date())
const view = ref('month')
const selectedEvent = ref(null)
const timeline = ref(null)
const narrow = useMediaQuery('(max-width: 639px)')
const wide = useMediaQuery('(min-width: 1024px)')
const viewLabels = { month: '月', week: '周', day: '日' }
const shortcuts = { m: 'month', w: 'week', d: 'day' }
const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const hours = Array.from({ length: 24 }, (_, hour) => hour)
const monthFormat = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long' })
const fullDate = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
const days = computed(() => calendarDays(anchor.value, view.value))
const weeks = computed(() => Array.from({ length: days.value.length / 7 }, (_, index) => days.value.slice(index * 7, index * 7 + 7)))
const events = computed(() => calendarEvents(props.plans))
const eventLimit = computed(() => narrow.value ? 2 : wide.value ? 4 : 3)
const today = computed(() => dayKey(now.value))
const periodTitle = computed(() => {
  if (view.value === 'month') return monthFormat.format(anchor.value)
  if (view.value === 'day') return fullDate.format(anchor.value)
  return fullDate.formatRange(days.value[0], days.value.at(-1))
})

const eventsFor = (day) => events.value.get(dayKey(day)) || []
const visibleEvents = (day) => {
  const entries = eventsFor(day)
  return entries.length > eventLimit.value ? entries.slice(0, eventLimit.value - 1) : entries
}
const remainingEvents = (day) => eventsFor(day).length - visibleEvents(day).length

function slotsFor(day, hour) {
  const slots = [[], [], [], []]
  for (const event of eventsFor(day)) {
    if (event.hour === hour) slots[Math.floor(event.minute / 15)].push(event)
  }
  return slots
}

function step(direction) {
  const date = anchor.value
  anchor.value = view.value === 'month'
    ? new Date(date.getFullYear(), date.getMonth() + direction, 1)
    : moveDays(date, direction * (view.value === 'week' ? 7 : 1))
}

function openDay(day) {
  anchor.value = day
  view.value = 'day'
}

function onShortcut(event) {
  if (selectedEvent.value || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.target.closest('input, textarea, select, [contenteditable]')) return
  const key = event.key.toLowerCase()
  if (Object.hasOwn(shortcuts, key)) view.value = shortcuts[key]
}

useIntervalFn(() => { now.value = new Date() }, 60000)
watch([view, anchor], async () => {
  await nextTick()
  if (!timeline.value) return
  const startHour = days.value.some(day => dayKey(day) === today.value) ? Math.max(0, now.value.getHours() - 1) : 8
  const row = timeline.value.querySelector(`[data-hour="${startHour}"]`)
  if (row) timeline.value.scrollTop = row.offsetTop - timeline.value.firstElementChild.offsetHeight
})
</script>

<style scoped src="./trainingCalendar.css"></style>
