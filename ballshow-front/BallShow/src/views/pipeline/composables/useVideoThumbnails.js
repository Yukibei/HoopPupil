import { reactive, ref, watch } from 'vue'
import { readVideoFrames } from '../utils/video-frame'

export function useVideoThumbnails(source, timestamps) {
  const frames = reactive(new Map())
  const loadingFrames = ref(false)

  watch([source, timestamps], async ([file, moments], _previous, onCleanup) => {
    frames.clear()
    loadingFrames.value = false
    const times = [...new Set(moments.filter(Number.isFinite))].sort((left, right) => left - right)
    if (!file || !times.length) return

    const controller = new AbortController()
    const { signal } = controller
    onCleanup(() => {
      controller.abort()
      frames.forEach(url => URL.revokeObjectURL(url))
    })

    loadingFrames.value = true
    try {
      for await (const { timestamp, blob } of readVideoFrames(file, times, { maxWidth: 384, signal })) {
        if (signal.aborted) break
        frames.set(timestamp, URL.createObjectURL(blob))
      }
    } catch {
      return
    } finally {
      if (!signal.aborted) loadingFrames.value = false
    }
  }, { immediate: true })

  return { frames, loadingFrames }
}
