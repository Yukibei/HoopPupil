import { onScopeDispose, watch } from 'vue'
import { submitReidExplain } from '@/api/reid'
import { fetchProtectedImageBlob } from '@/utils/reid-image'
import { readVideoFrames } from '../utils/video-frame'

export function useReviewHeatmap(state) {
  let request

  function cancelHeatmap() {
    request?.abort()
    request = null
  }

  watch([() => state.selectedPlayer, () => state.previewFile], () => {
    cancelHeatmap()
    state.heatmap = { status: 'idle' }
  }, { flush: 'sync' })
  onScopeDispose(cancelHeatmap)

  async function generateHeatmap() {
    const file = state.previewFile
    const timestamp = state.selectedPlayer?.previewTime
    if (!file || !Number.isFinite(timestamp) || request) return

    request = new AbortController()
    const { signal } = request
    state.heatmap = { status: 'loading' }
    try {
      for await (const { blob } of readVideoFrames(file, [timestamp], { maxWidth: 960, signal })) {
        const response = await submitReidExplain(new File([blob], 'review-frame.jpg', { type: blob.type }), {
          method: 'rollout', signal, silentError: true
        })
        signal.throwIfAborted()
        const result = response?.data ?? response
        const image = await fetchProtectedImageBlob(result?.imageUrl || result?.image_url, { signal })
        signal.throwIfAborted()
        if (!image?.size || !image.type.startsWith('image/')) throw new Error('识别服务未返回可显示的热区图。')
        state.heatmap = { status: 'done', image, timestamp }
      }
    } catch (error) {
      if (!signal.aborted) state.heatmap = { status: 'error', message: error?.message || '热区生成失败，请重试。' }
    } finally {
      if (!signal.aborted) request = null
    }
  }

  return { generateHeatmap }
}
