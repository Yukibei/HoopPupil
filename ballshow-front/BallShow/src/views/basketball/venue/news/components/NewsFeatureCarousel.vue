<template>
  <section v-if="items.length" class="news-feature" aria-label="近期热点资讯">
    <el-carousel height="clamp(300px, 36vw, 450px)" :autoplay="false" trigger="click" aria-label="手动浏览近期热点">
      <el-carousel-item v-for="item in items" :key="item.newsId || item.id">
        <button class="news-feature__slide" type="button" @click="$emit('open', item)">
          <img :src="item.coverImg" alt="" class="news-feature__image" />
          <span class="news-feature__shade" aria-hidden="true" />
          <span class="news-feature__copy">
            <span class="news-feature__eyebrow">近期热点 · {{ formatSource(item.source) || '平台发布' }}</span>
            <strong>{{ item.title }}</strong>
            <span class="news-feature__meta">{{ item.displayTime }} <span aria-hidden="true">↗</span></span>
          </span>
        </button>
      </el-carousel-item>
    </el-carousel>
  </section>
</template>

<script setup>
import { formatSource } from '../newsItemSupport'

defineProps({ items: { type: Array, default: () => [] } })
defineEmits(['open'])
</script>

<style scoped>
.news-feature { overflow: hidden; border-radius: 18px; background: #17202d; }
.news-feature__slide { position: relative; display: block; width: 100%; height: 100%; padding: 0; border: 0; background: #17202d; color: #fff; text-align: left; cursor: pointer; }
.news-feature__image { width: 100%; height: 100%; object-fit: cover; transition: transform .45s ease; }
.news-feature__slide:hover .news-feature__image { transform: scale(1.025); }
.news-feature__shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgb(8 15 25 / 82%), rgb(8 15 25 / 35%) 68%, rgb(8 15 25 / 10%)); }
.news-feature__copy { position: absolute; z-index: 1; left: clamp(24px, 5vw, 64px); right: 56px; bottom: clamp(38px, 5vw, 65px); display: grid; gap: 13px; max-width: 750px; }
.news-feature__eyebrow { font-size: 13px; font-weight: 700; letter-spacing: .07em; }
.news-feature__copy strong { font-size: clamp(25px, 3.3vw, 46px); font-weight: 700; line-height: 1.18; text-wrap: balance; }
.news-feature__meta { color: #e4e9ee; font-size: 13px; }
.news-feature__slide:focus-visible { outline: 3px solid #fff; outline-offset: -5px; }
@media (max-width: 680px) { .news-feature__shade { background: linear-gradient(0deg, rgb(8 15 25 / 88%), rgb(8 15 25 / 15%)); } .news-feature__copy { right: 24px; bottom: 38px; } }
</style>
