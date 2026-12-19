<template>
  <section class="shot-court" aria-label="投篮分区" data-agent-key="heatmap-stage">
    <div class="court-board">
      <svg viewBox="0 0 500 320" preserveAspectRatio="none" aria-hidden="true">
        <path d="M14 13H486V306H14ZM58 13V82A201 201 0 0 0 442 82V13M180 13V141H320V13M180 141A70 70 0 0 0 320 141M220 42H280M200 274A62 62 0 0 1 300 274" />
        <circle cx="250" cy="61" r="10" />
      </svg>
      <button v-for="zone in plottedZones" :key="zone.code" type="button"
        :aria-pressed="zone.code === selected" :aria-label="`${zone.label}，命中 ${zone.fgMade}，出手 ${zone.fgAttempted}`" :title="zone.label"
        :style="{ left: `${zone.x}%`, top: `${zone.y}%` }" @click="emit('select', zone.code)">
        {{ zone.fgMade }}/{{ zone.fgAttempted }}
      </button>
    </div>
    <p>标记为分区示意，不是精确出手坐标。数字为命中／出手。</p>
    <div class="court-zones" data-agent-key="zone-stats">
      <button v-for="zone in zones" :key="zone.code" type="button" :aria-pressed="zone.code === selected" @click="emit('select', zone.code)">
        <span>{{ zone.label }}</span><strong>{{ zone.fgMade }}/{{ zone.fgAttempted }}</strong>
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ zones: { type: Array, required: true }, selected: { type: String, default: '' } })
const emit = defineEmits(['select'])
const plottedZones = computed(() => props.zones.filter(zone => zone.x != null))
</script>

<style scoped>
.court-board { position: relative; aspect-ratio: 500 / 320; background: #e8f5fd; border-radius: 18px; }
.court-board svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; stroke: #8dbedf; stroke-width: 1.7; }
.court-board button, .court-zones button { border: 1px solid #c5e1f4; background: #fff; color: #064979; cursor: pointer; }
.court-board button { position: absolute; transform: translate(-50%, -50%); border-radius: 20px; font-size: 12px; min-height: 32px; min-width: 32px; padding: 3px 5px; }
.court-board button[aria-pressed='true'], .court-zones button[aria-pressed='true'] { background: #3fa3e8; color: #fff; border-color: #3fa3e8; }
.shot-court > p { font-size: 12px; color: #516674; margin: 8px 0; }
.court-zones { display: flex; flex-wrap: wrap; gap: 5px; max-height: 130px; overflow: auto; }
.court-zones button { border-radius: 12px; padding: 7px 10px; text-align: left; }
.court-zones strong { margin-left: 7px; }
button:focus-visible { outline: 2px solid #0179da; outline-offset: 2px; }
</style>
