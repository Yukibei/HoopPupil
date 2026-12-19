const MIN_SAMPLE_DELTA_MS = 16
const MAX_PREDICTION_AGE_MS = 300
const MAX_OFFSET = 0.24

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function normalizeTimestamp(sampleTs, fallbackTs) {
  const value = Number(sampleTs || 0)
  return Number.isFinite(value) && value > 0 ? value : fallbackTs
}

export function createBallPointRuntime() {
  let previous = null
  let current = null

  return {
    push(point, sampleTs, receivedTs = performance.now()) {
      if (!point) return

      previous = current
      current = {
        x: clamp(Number(point.x || 0), 0, 1),
        y: clamp(Number(point.y || 0), 0, 1),
        sampleTs: normalizeTimestamp(sampleTs, receivedTs),
        receivedTs,
      }
    },

    get(now = performance.now()) {
      const sample = current?.sampleTs <= now
        ? current
        : previous?.sampleTs <= now ? previous : null
      if (!sample || now - sample.sampleTs > MAX_PREDICTION_AGE_MS) return null

      let x = sample.x
      let y = sample.y

      if (sample === current && previous) {
        const delta = Math.max(current.sampleTs - previous.sampleTs, MIN_SAMPLE_DELTA_MS)
        const lookAhead = clamp(now - current.sampleTs, 0, MAX_PREDICTION_AGE_MS)
        const velocityX = (current.x - previous.x) / delta
        const velocityY = (current.y - previous.y) / delta

        x = clamp(current.x + clamp(velocityX * lookAhead, -MAX_OFFSET, MAX_OFFSET), 0, 1)
        y = clamp(current.y + clamp(velocityY * lookAhead, -MAX_OFFSET, MAX_OFFSET), 0, 1)
      }

      return { x, y }
    },

    reset() {
      previous = null
      current = null
    },
  }
}
