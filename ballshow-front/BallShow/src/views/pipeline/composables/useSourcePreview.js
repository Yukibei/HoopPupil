import { ref, watch } from 'vue'
import { createClipPreview } from '@/api/ai/video'
import { verifyVideoPlayback } from '../utils/video-frame'

export function useSourcePreview(state) {
  const attempt = ref(0)

  watch([() => state.uploadFile, attempt], async ([file], [previousFile], onCleanup) => {
    state.previewFile = null
    state.previewUrl = ''
    state.previewError = ''
    state.previewStatus = file ? 'checking' : 'idle'
    if (!file) return

    const controller = new AbortController()
    const { signal } = controller
    let url = ''
    onCleanup(() => {
      controller.abort()
      URL.revokeObjectURL(url)
    })

    async function openPreview(blob) {
      URL.revokeObjectURL(url)
      url = URL.createObjectURL(blob)
      await verifyVideoPlayback(url, signal)
      signal.throwIfAborted()
      state.previewFile = blob
      state.previewUrl = url
      state.previewStatus = 'ready'
    }

    try {
      if (file !== previousFile) {
        try {
          await openPreview(file)
          return
        } catch {
          signal.throwIfAborted()
          URL.revokeObjectURL(url)
          url = ''
        }
      }
      state.previewStatus = 'converting'
      const preview = await createClipPreview(file, signal)
      signal.throwIfAborted()
      await openPreview(preview)
    } catch (error) {
      if (signal.aborted) return
      URL.revokeObjectURL(url)
      url = ''
      state.previewStatus = 'error'
      state.previewError = error?.code === 'ECONNABORTED'
        ? '兼容预览生成超时，请重试。'
        : error?.message || '无法生成兼容预览，请重试。'
    }
  })

  function retryPreview() {
    attempt.value++
  }

  return { retryPreview }
}
