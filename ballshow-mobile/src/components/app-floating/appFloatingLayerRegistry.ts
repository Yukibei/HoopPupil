import { computed, ref } from 'vue'

const layerStack = ref<string[]>([])
let layerSequence = 0

export const createAppFloatingLayerId = () => {
  layerSequence += 1
  return `app-floating-layer-${Date.now()}-${layerSequence}`
}

export const activateAppFloatingLayer = (layerId: string) => {
  layerStack.value = [...layerStack.value.filter((item) => item !== layerId), layerId]
}

export const removeAppFloatingLayer = (layerId: string) => {
  layerStack.value = layerStack.value.filter((item) => item !== layerId)
}

export const useIsActiveAppFloatingLayer = (layerId: string) =>
  computed(() => layerStack.value[layerStack.value.length - 1] === layerId)
