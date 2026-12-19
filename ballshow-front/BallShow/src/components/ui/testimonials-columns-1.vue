<template>
  <section class="testimonials-shell" :class="{ 'is-compact': compact }" data-agent-key="testimonials-columns">
    <div v-if="!compact" class="testimonials-copy">
      <span class="testimonials-badge">{{ badge }}</span>
      <h2 class="testimonials-title">{{ title }}</h2>
      <p class="testimonials-subtitle">{{ subtitle }}</p>
    </div>

    <div class="testimonials-stage">
      <div
        v-for="column in columns"
        :key="column.key"
        class="testimonials-column"
        :class="column.className"
      >
        <div
          class="testimonials-column-track"
          :style="{ '--column-duration': `${column.duration}s` }"
        >
          <template v-for="repeatIndex in 2" :key="repeatIndex">
            <article
              v-for="item in column.items"
              :key="`${column.key}-${repeatIndex}-${item.name}`"
              class="testimonial-card"
            >
              <p class="testimonial-text">{{ item.text }}</p>
              <div class="testimonial-user">
                <img
                  :src="item.image"
                  :alt="item.name"
                  class="testimonial-avatar"
                  loading="lazy"
                />
                <div class="testimonial-meta">
                  <span class="testimonial-name">{{ item.name }}</span>
                  <span class="testimonial-role">{{ item.role }}</span>
                </div>
              </div>
            </article>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import './testimonials-columns-1.scss'

type TestimonialItem = {
  text: string
  image: string
  name: string
  role: string
}

const DEFAULT_ITEMS: TestimonialItem[] = [
  {
    text: '\u4e0a\u4f20\u6bd4\u8d5b\u622a\u56fe\u540e\uff0cReID \u68c0\u7d22\u80fd\u5f88\u5feb\u5b9a\u4f4d\u7403\u5458\u548c\u5173\u8054\u4fe1\u606f\uff0c\u6574\u4e2a\u94fe\u8def\u5f88\u76f4\u63a5\u3002',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80',
    name: '\u6797\u4e88\u5b81',
    role: '\u6821\u56ed\u8054\u8d5b\u6570\u636e\u8bb0\u5f55\u5458'
  },
  {
    text: 'AI \u7403\u63a2\u62a5\u544a\u4e0d\u662f\u5355\u7eaf\u5806\u6570\u636e\uff0c\u800c\u662f\u4f1a\u76f4\u63a5\u628a\u91cd\u70b9\u8bb2\u660e\u767d\uff0c\u505a\u8d5b\u524d\u51c6\u5907\u5f88\u7701\u65f6\u95f4\u3002',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80',
    name: '\u5468\u542f\u7a0b',
    role: '\u9752\u5e74\u961f\u52a9\u7406\u6559\u7ec3'
  },
  {
    text: '\u793e\u533a\u5e16\u5b50\u3001\u8d5b\u4e8b\u8d44\u8baf\u548c\u89c6\u9891\u5206\u6790\u80fd\u5728\u9996\u9875\u4e32\u8d77\u6765\uff0c\u7b2c\u4e00\u773c\u5c31\u77e5\u9053\u8fd9\u4e2a\u4ea7\u54c1\u80fd\u505a\u4ec0\u4e48\u3002',
    image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=120&q=80',
    name: '\u6c88\u6e05\u59cd',
    role: '\u7bee\u7403\u5185\u5bb9\u8fd0\u8425'
  },
  {
    text: '\u89c6\u89c9\u98ce\u683c\u6709\u8bb0\u5fc6\u70b9\uff0c\u4f46\u4e0d\u4f1a\u50cf\u6a21\u677f\u7ad9\uff0c\u505a\u6bd4\u8d5b\u9879\u76ee\u5c55\u793a\u65f6\u5f88\u5360\u4f18\u52bf\u3002',
    image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=120&q=80',
    name: '\u97e9\u6cfd\u5b87',
    role: '\u8d5b\u4e8b\u89e3\u8bf4\u7b56\u5212'
  },
  {
    text: '\u9ed1\u767d\u6a21\u5f0f\u90fd\u80fd\u4fdd\u6301\u8d28\u611f\uff0c\u4fe1\u606f\u5bc6\u5ea6\u9ad8\uff0c\u4f46\u4e0d\u4f1a\u538b\u5f97\u4eba\u900f\u4e0d\u8fc7\u6c14\u3002',
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80',
    name: '\u987e\u5357\u679d',
    role: '\u4ea7\u54c1\u4f53\u9a8c\u8bbe\u8ba1\u5e08'
  },
  {
    text: '\u7403\u5458\u70ed\u70b9\u3001\u5185\u5bb9\u8ba8\u8bba\u548c AI \u529f\u80fd\u653e\u5728\u4e00\u4e2a\u5165\u53e3\u91cc\uff0c\u786e\u5b9e\u66f4\u50cf\u4e00\u4e2a\u5b8c\u6574\u4ea7\u54c1\u3002',
    image: 'https://images.unsplash.com/photo-1504593811423-6dd665756598?auto=format&fit=crop&w=120&q=80',
    name: '\u9648\u666f\u5ddd',
    role: '\u7bee\u7403\u79d1\u6280\u521b\u4e1a\u8005'
  },
  {
    text: '\u7b2c\u4e00\u6b21\u7528\u4e5f\u4e0d\u4f1a\u8ff7\u8def\uff0c\u4ece\u767b\u5f55\u540e\u5230\u8fdb\u5165\u529f\u80fd\u7684\u8282\u594f\u8bbe\u8ba1\u5f97\u6bd4\u8f83\u5408\u7406\u3002',
    image: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=120&q=80',
    name: '\u5b8b\u4ee5\u5b89',
    role: '\u9ad8\u6821\u7403\u961f\u7ecf\u7406'
  },
  {
    text: '\u8fd9\u4e2a\u767b\u5f55\u9875\u672c\u8eab\u5c31\u5f88\u6709\u5c55\u793a\u529b\uff0c\u5982\u679c\u7528\u6765\u5411\u8bc4\u59d4\u6f14\u793a\uff0c\u5370\u8c61\u4f1a\u6bd4\u8f83\u6df1\u3002',
    image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=120&q=80',
    name: '\u8bb8\u77e5\u9065',
    role: '\u6f14\u793a\u4f53\u9a8c\u987e\u95ee'
  },
  {
    text: '\u9996\u5c4f\u5c31\u80fd\u770b\u5230\u8fd9\u4e9b\u53cd\u9988\uff0c\u4f1a\u8ba9\u4eba\u66f4\u5bb9\u6613\u7406\u89e3 Hoop Pupil \u4e0d\u662f\u5355\u70b9\u5de5\u5177\uff0c\u800c\u662f\u6574\u4f53\u4f53\u9a8c\u3002',
    image: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=120&q=80',
    name: '\u8d3a\u95fb\u821f',
    role: '\u8d44\u6df1\u7bee\u7403\u5a92\u4f53\u7f16\u8f91'
  }
]

const props = withDefaults(defineProps<{
  badge?: string
  title?: string
  subtitle?: string
  items?: TestimonialItem[]
  compact?: boolean
}>(), {
  badge: 'Hoop Pupil Voices',
  title: '\u4ed6\u4eec\u6b63\u5728\u8fd9\u6837\u4f7f\u7528 Hoop Pupil',
  subtitle: '\u4ece\u7403\u63a2\u3001\u6559\u7ec3\u5230\u5185\u5bb9\u56e2\u961f\uff0c\u5927\u5bb6\u66f4\u5728\u610f\u7684\u4e0d\u662f\u82b1\u54e8\u529f\u80fd\uff0c\u800c\u662f\u80fd\u4e0d\u80fd\u66f4\u5feb\u5730\u770b\u89c1\u7403\u5458\u3001\u6bd4\u8d5b\u548c\u5185\u5bb9\u4e4b\u95f4\u7684\u8054\u7cfb\u3002',
  compact: false
})

const sourceItems = computed(() => {
  return Array.isArray(props.items) && props.items.length > 0 ? props.items : DEFAULT_ITEMS
})

const columns = computed(() => {
  const distributed: TestimonialItem[][] = [[], [], [], [], []]

  sourceItems.value.forEach((item, index) => {
    distributed[index % distributed.length].push(item)
  })

  return [
    { key: 'col-1', items: distributed[0], duration: 30, className: '' },
    { key: 'col-2', items: distributed[1], duration: 36, className: 'is-hidden-sm' },
    { key: 'col-3', items: distributed[2], duration: 32, className: 'is-hidden-md' },
    { key: 'col-4', items: distributed[3], duration: 34, className: 'is-hidden-lg' },
    { key: 'col-5', items: distributed[4], duration: 28, className: 'is-hidden-xl' }
  ].filter(column => column.items.length > 0)
})

const compact = computed(() => props.compact)
</script>
