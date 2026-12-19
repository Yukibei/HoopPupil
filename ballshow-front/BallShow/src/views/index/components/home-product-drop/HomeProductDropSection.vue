<template>
  <section v-if="activeItem" class="section home-product-drop" :aria-label="section.title">
    <header class="home-product-drop__header">
      <div class="home-product-drop__intro">
        <div class="home-product-drop__kicker">
          <span>{{ section.title }}</span>
          <a
            class="home-product-drop__source"
            :href="section.sourceUrl"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="查看图片来源：21st.dev / wrapcoders" title="图片来源：21st.dev / wrapcoders"
          >视觉灵感</a>
        </div>
        <div class="home-product-drop__headline">
          <Transition name="product-drop-copy" mode="out-in">
            <h3 :key="activeItem.key" class="home-product-drop__name" :aria-label="activeItem.name">
              {{ activeItem.nameLines[0] }}<span v-if="activeItem.nameLines[1]">{{ activeItem.nameLines[1] }}</span>
            </h3>
          </Transition>
        </div>
        <div class="home-product-drop__summary">
          <Transition name="product-drop-copy" mode="out-in">
            <p :key="activeItem.key" class="home-product-drop__description">
              {{ activeItem.description }}
            </p>
          </Transition>
        </div>
      </div>

      <div class="home-product-drop__actions">
        <span class="home-product-drop__notice">示例鞋款 · 非在售商品</span>
        <button v-if="section.actionPath" class="home-product-drop__cta" type="button" @click="openMarket">
          {{ section.actionLabel }}
          <el-icon aria-hidden="true"><ArrowRight /></el-icon>
        </button>
      </div>
    </header>

    <div class="home-product-drop__stage">
      <Transition name="product-drop-swap" mode="out-in">
        <div :key="activeItem.key" class="home-product-drop__visual">
          <div class="home-product-drop__artwork">
            <el-image
              v-if="activeItem.imageSrc"
              :src="activeItem.imageSrc"
              :alt="activeItem.name"
              fit="contain"
              class="home-product-drop__stage-image"
              referrerpolicy="no-referrer"
              @load="loadedImage = activeItem.imageSrc"
              @error="loadedImage = ''"
            >
              <template #error>
                <div class="home-product-drop__placeholder"><el-icon><Goods /></el-icon>暂无商品图片</div>
              </template>
            </el-image>
            <div v-else class="home-product-drop__placeholder"><el-icon><Goods /></el-icon>暂无商品图片</div>
            <div v-if="activeItem.imageSrc && loadedImage === activeItem.imageSrc" class="home-product-drop__reflection" aria-hidden="true">
              <img :src="activeItem.imageSrc" alt="" referrerpolicy="no-referrer" />
            </div>
          </div>
        </div>
      </Transition>
    </div>

    <div class="home-product-drop__options" role="group" aria-label="选择展示球鞋">
      <button
        v-for="(item, index) in items"
        :key="item.key"
        class="home-product-drop__option"
        type="button"
        :aria-pressed="index === activeIndex"
        @pointerenter="previewItem($event, item.key)"
        @focus="selectedKey = item.key"
        @click="selectedKey = item.key"
        @keydown="navigateOptions($event, index)"
      >
        <el-image class="home-product-drop__thumb" :src="item.imageSrc" alt="" aria-hidden="true" referrerpolicy="no-referrer">
          <template #error><el-icon><Goods /></el-icon></template>
        </el-image>
        <span class="home-product-drop__option-name">{{ item.name }}</span>
        <span class="home-product-drop__option-caption">{{ item.collection }}</span>
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ArrowRight, Goods } from '@element-plus/icons-vue'

const props = defineProps({
  section: {
    type: Object,
    default: () => ({ items: [] })
  }
})

const emit = defineEmits(['select'])
const items = computed(() => props.section.items)
const selectedKey = ref(null)
const loadedImage = ref('')
const activeIndex = computed(() => {
  const key = selectedKey.value ?? props.section.defaultKey
  return Math.max(0, items.value.findIndex((item) => item.key === key))
})
const activeItem = computed(() => items.value[activeIndex.value])

function previewItem(event, key) {
  if (event.pointerType === 'mouse') selectedKey.value = key
}

function navigateOptions(event, index) {
  const count = items.value.length
  const destinations = {
    ArrowLeft: (index - 1 + count) % count,
    ArrowRight: (index + 1) % count,
    Home: 0,
    End: count - 1
  }
  if (!Object.hasOwn(destinations, event.key)) return

  event.preventDefault()
  const destination = destinations[event.key]
  selectedKey.value = items.value[destination].key
  event.currentTarget.parentElement.children[destination]?.focus()
}

function openMarket() {
  emit('select', { routePath: props.section.actionPath, query: props.section.actionQuery })
}
</script>

<style scoped lang="scss" src="./homeProductDropSection.scss"></style>
