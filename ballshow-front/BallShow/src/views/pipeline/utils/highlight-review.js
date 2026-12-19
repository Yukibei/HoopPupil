const PRE_ROLL = 3.5
const POST_ROLL = 1.5

export function resolveHighlightVideoUrl(url) {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  const path = url.startsWith('/') ? url : `/${url}`
  const base = (import.meta.env.VITE_APP_BASE_API || '').replace(/\/$/, '')
  return path.startsWith('/profile/') ? `${base}${path}` : path
}

export function buildReviewClips(events, duration, edits) {
  if (!Number.isFinite(duration) || duration < 0.5) return []
  return events.filter((event) => event.isHighlight === true && Number.isFinite(event.timeSec))
    .map((event) => {
      const time = event.timeSec
      const key = String(event.frameIdx)
      const start = Math.max(0, time - PRE_ROLL)
      const end = Math.min(duration, time + POST_ROLL)
      return { key, time, start, end, level: event.level, selected: false, ...edits[key] }
    })
    .filter((clip) => Number.isFinite(clip.time) && clip.time >= 0 && clip.time <= duration)
    .sort((left, right) => left.time - right.time)
}

export function editClipBoundary(clip, edge, value, duration) {
  const time = Number(value)
  if (value === '' || !Number.isFinite(time)) return clip[edge]
  if (edge === 'start') return Math.max(0, Math.min(time, clip.time, clip.end - 0.5))
  return Math.min(duration, Math.max(time, clip.time, clip.start + 0.5))
}

export function mergeReviewClips(clips) {
  const segments = []
  const selected = clips.filter((clip) => clip.selected).sort((left, right) => left.start - right.start)
  for (const clip of selected) {
    const previous = segments[segments.length - 1]
    if (previous && clip.start < previous.end_sec) previous.end_sec = Math.max(previous.end_sec, clip.end)
    else segments.push({ start_sec: clip.start, end_sec: clip.end })
  }
  return segments
}

export function formatClipTime(seconds) {
  const tenths = Math.max(0, Math.floor((Number(seconds) || 0) * 10 + 1e-6))
  const minutes = Math.floor(tenths / 600)
  const wholeSeconds = String(Math.floor(tenths / 10) % 60).padStart(2, '0')
  return `${minutes}:${wholeSeconds}.${tenths % 10}`
}
