const PRESET_URLS = {
  reid: '/demo-agent/manifests/preset-reid-result.json',
  pose: '/demo-agent/manifests/preset-pose-result.json',
  report: '/demo-agent/manifests/preset-report-result.json',
  'pose-analyze': '/demo-agent/manifests/preset-analyze-result.json',
  training: '/demo-agent/manifests/preset-training-result.json'
}

/**
 * 加载预置结果 JSON。
 * 仅在真实请求失败时作为回退使用，避免演示翻车。
 * @param {string} sceneKey - 'reid' | 'pose' | 'report'
 * @returns {Promise<Object|null>}
 */
export async function loadPresetResult(sceneKey) {
  const url = PRESET_URLS[sceneKey]
  if (!url) return null
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}
