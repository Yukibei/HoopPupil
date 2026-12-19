const MIN_STEP = 12

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function lerp(start, end, progress) {
  return start + (end - start) * progress
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function resamplePoints(points, step = MIN_STEP) {
  if (points.length < 2) {
    return points.slice()
  }

  const sampled = [points[0]]

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    const segmentLength = distance(previous, current)

    if (!segmentLength) {
      continue
    }

    const steps = Math.max(1, Math.floor(segmentLength / step))

    for (let stepIndex = 1; stepIndex <= steps; stepIndex += 1) {
      const progress = stepIndex / steps
      sampled.push({
        x: lerp(previous.x, current.x, progress),
        y: lerp(previous.y, current.y, progress),
      })
    }
  }

  return sampled
}

function smoothPoints(points, radius = 2) {
  if (points.length <= 2) {
    return points.slice()
  }

  return points.map((point, index) => {
    let totalX = 0
    let totalY = 0
    let totalWeight = 0

    for (let offset = -radius; offset <= radius; offset += 1) {
      const neighbor = points[index + offset]

      if (!neighbor) {
        continue
      }

      const weight = radius + 1 - Math.abs(offset)
      totalX += neighbor.x * weight
      totalY += neighbor.y * weight
      totalWeight += weight
    }

    return { x: totalX / totalWeight, y: totalY / totalWeight }
  })
}

function calculateCurvature(points, index) {
  const previous = points[index - 1]
  const current = points[index]
  const next = points[index + 1]

  if (!previous || !next) {
    return 0
  }

  const incoming = Math.atan2(current.y - previous.y, current.x - previous.x)
  const outgoing = Math.atan2(next.y - current.y, next.x - current.x)
  const delta = Math.abs(outgoing - incoming)
  const normalized = Math.min(Math.PI, delta > Math.PI ? (Math.PI * 2) - delta : delta)
  return normalized / Math.PI
}

function calculateDirection(points, index) {
  const previous = points[Math.max(0, index - 1)]
  const next = points[Math.min(points.length - 1, index + 1)]
  const length = Math.hypot(next.x - previous.x, next.y - previous.y) || 1
  return {
    x: (next.x - previous.x) / length,
    y: (next.y - previous.y) / length,
  }
}

function calculateNormal(points, index) {
  const direction = calculateDirection(points, index)
  return { x: -direction.y, y: direction.x }
}

function buildSmoothPath(points) {
  if (!points.length) {
    return ''
  }

  if (points.length === 1) {
    const point = points[0]
    return `M ${point.x.toFixed(2)} ${point.y.toFixed(2)}`
  }

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    path += ` Q ${previous.x.toFixed(2)} ${previous.y.toFixed(2)} ${((previous.x + current.x) / 2).toFixed(2)} ${((previous.y + current.y) / 2).toFixed(2)}`
  }

  const lastPoint = points[points.length - 1]
  return `${path} T ${lastPoint.x.toFixed(2)} ${lastPoint.y.toFixed(2)}`
}

function buildClosedSmoothPath(points) {
  if (points.length < 3) {
    return ''
  }

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    path += ` Q ${previous.x.toFixed(2)} ${previous.y.toFixed(2)} ${((previous.x + current.x) / 2).toFixed(2)} ${((previous.y + current.y) / 2).toFixed(2)}`
  }

  const lastPoint = points[points.length - 1]
  return `${path} Q ${lastPoint.x.toFixed(2)} ${lastPoint.y.toFixed(2)} ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)} Z`
}

function buildPolygonPath(points) {
  if (points.length < 3) {
    return ''
  }

  const [first, ...rest] = points
  return `${`M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`}${rest.map((point) => ` L ${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join('')} Z`
}

function buildDiamondPath(center, size) {
  return buildPolygonPath([
    { x: center.x, y: center.y - size },
    { x: center.x + size, y: center.y },
    { x: center.x, y: center.y + size },
    { x: center.x - size, y: center.y },
  ])
}

function buildFacetPath(circle, circles, index, width) {
  const direction = calculateDirection(circles, index)
  const normal = calculateNormal(circles, index)
  const span = width * 0.56
  const depth = width * 0.2
  const center = {
    x: circle.x - normal.x * width * 0.16,
    y: circle.y - normal.y * width * 0.16,
  }

  return buildPolygonPath([
    { x: center.x - direction.x * span + normal.x * depth, y: center.y - direction.y * span + normal.y * depth },
    { x: center.x + direction.x * span + normal.x * depth * 0.22, y: center.y + direction.y * span + normal.y * depth * 0.22 },
    { x: center.x + direction.x * span - normal.x * depth, y: center.y + direction.y * span - normal.y * depth },
    { x: center.x - direction.x * span - normal.x * depth * 0.52, y: center.y - direction.y * span - normal.y * depth * 0.52 },
  ])
}

function buildRatioIndexes(length, ratios) {
  return new Set(
    ratios
      .map((ratio) => Math.round((length - 1) * ratio))
      .filter((index) => index > 1 && index < length - 2)
  )
}

function createEmptyWindowData() {
  return {
    beadCircles: [],
    facetPaths: [],
    foldPathData: '',
    haloPathData: '',
    innerPathData: '',
    sparkPaths: [],
    wakePathData: '',
    windowPathData: '',
  }
}

function buildWindowData(circles) {
  if (circles.length < 2) {
    return createEmptyWindowData()
  }

  const leftPoints = []
  const rightPoints = []
  const haloLeftPoints = []
  const haloRightPoints = []
  const innerLeftPoints = []
  const innerRightPoints = []
  const foldPoints = []
  const wakePoints = []
  const beadCircles = []
  const facetPaths = []
  const sparkPaths = []
  const sparkIndexes = buildRatioIndexes(circles.length, [0.18, 0.52, 0.82])
  const beadIndexes = buildRatioIndexes(circles.length, [0.1, 0.34, 0.58, 0.84])

  circles.forEach((circle, index) => {
    const normal = calculateNormal(circles, index)
    const direction = calculateDirection(circles, index)
    const progress = circles.length === 1 ? 0.5 : index / (circles.length - 1)
    const taper = 0.5 + Math.sin(progress * Math.PI) * 0.24 + Math.sin(progress * Math.PI * 4.2) * 0.06
    const outerWidth = circle.radius * taper
    const innerWidth = outerWidth * 0.58
    const haloWidth = outerWidth * 1.3

    leftPoints.push({ x: circle.x + normal.x * outerWidth * 0.88, y: circle.y + normal.y * outerWidth })
    rightPoints.push({ x: circle.x - normal.x * outerWidth * 1.04, y: circle.y - normal.y * outerWidth * 0.82 })
    innerLeftPoints.push({ x: circle.x + normal.x * innerWidth * 0.74, y: circle.y + normal.y * innerWidth * 0.88 })
    innerRightPoints.push({ x: circle.x - normal.x * innerWidth * 0.9, y: circle.y - normal.y * innerWidth * 0.66 })
    haloLeftPoints.push({ x: circle.x + normal.x * haloWidth, y: circle.y + normal.y * haloWidth * 1.04 })
    haloRightPoints.push({ x: circle.x - normal.x * haloWidth * 1.16, y: circle.y - normal.y * haloWidth * 0.92 })
    foldPoints.push({ x: circle.x - normal.x * outerWidth * 0.18 + direction.x * outerWidth * 0.04, y: circle.y - normal.y * outerWidth * 0.18 + direction.y * outerWidth * 0.04 })
    wakePoints.push({ x: circle.x + normal.x * outerWidth * 0.06 + direction.x * outerWidth * 0.12, y: circle.y + normal.y * outerWidth * 0.06 + direction.y * outerWidth * 0.12 })

    if (index > 4 && index < circles.length - 4 && index % 12 === 6) {
      facetPaths.push(buildFacetPath(circle, circles, index, outerWidth))
    }

    if (sparkIndexes.has(index)) {
      sparkPaths.push(
        buildDiamondPath(
          {
            x: circle.x + normal.x * outerWidth * 1.28 + direction.x * outerWidth * 0.2,
            y: circle.y + normal.y * outerWidth * 1.28 + direction.y * outerWidth * 0.2,
          },
          outerWidth * 0.16
        )
      )
    }

    if (beadIndexes.has(index)) {
      beadCircles.push({
        x: circle.x - normal.x * outerWidth * 1.12 + direction.x * outerWidth * 0.18,
        y: circle.y - normal.y * outerWidth * 1.12 + direction.y * outerWidth * 0.18,
        radius: outerWidth * 0.18,
      })
    }
  })

  return {
    beadCircles,
    facetPaths,
    foldPathData: buildSmoothPath(foldPoints),
    haloPathData: buildClosedSmoothPath([...haloLeftPoints, ...haloRightPoints.reverse()]),
    innerPathData: buildClosedSmoothPath([...innerLeftPoints, ...innerRightPoints.reverse()]),
    sparkPaths,
    wakePathData: buildSmoothPath(wakePoints),
    windowPathData: buildClosedSmoothPath([...leftPoints, ...rightPoints.reverse()]),
  }
}

function createEmptyShape() {
  return {
    beadCircles: [],
    circles: [],
    facetPaths: [],
    foldPathData: '',
    haloPathData: '',
    innerPathData: '',
    pathData: '',
    points: [],
    sparkPaths: [],
    wakePathData: '',
    windowPathData: '',
  }
}

export function createPresetStroke(width, height) {
  const points = []

  for (let index = 0; index <= 32; index += 1) {
    const progress = index / 32
    points.push({
      x: width * (0.1 + progress * 0.78) + Math.sin(progress * Math.PI * 2.4) * width * 0.014,
      y: height * (0.56 + Math.sin(progress * Math.PI * 0.94 - 0.32) * 0.15) + Math.cos(progress * Math.PI * 3.4) * height * 0.024 - Math.exp(-Math.pow(progress - 0.32, 2) / 0.016) * height * 0.06 + Math.exp(-Math.pow(progress - 0.7, 2) / 0.018) * height * 0.05,
    })
  }

  return points
}

export function createTapStroke(point, width, height) {
  const spread = Math.min(width, height) * 0.08
  return [
    { x: point.x - spread * 0.82, y: point.y + spread * 0.1 },
    { x: point.x - spread * 0.36, y: point.y - spread * 0.54 },
    { x: point.x + spread * 0.22, y: point.y - spread * 0.64 },
    { x: point.x + spread * 0.84, y: point.y - spread * 0.12 },
    { x: point.x + spread * 0.48, y: point.y + spread * 0.54 },
    { x: point.x - spread * 0.18, y: point.y + spread * 0.66 },
    { x: point.x - spread * 0.64, y: point.y + spread * 0.34 },
  ]
}

export function buildCarvedShape(points, width, height) {
  if (!points.length) {
    return createEmptyShape()
  }

  const bounded = points.map((point) => ({
    x: clamp(point.x, 0, width),
    y: clamp(point.y, 0, height),
  }))
  const smoothed = smoothPoints(resamplePoints(bounded))
  const baseRadius = clamp(Math.min(width, height) * 0.026, 12, 24)
  const circles = smoothed.map((point, index) => {
    const progress = smoothed.length === 1 ? 0.5 : index / (smoothed.length - 1)
    const growth = 0.76 + Math.sin(progress * Math.PI) * 0.18
    const pulse = Math.sin(progress * Math.PI * 4.6 - 0.4) * 0.12
    const curvature = calculateCurvature(smoothed, index)
    return {
      x: point.x,
      y: point.y,
      radius: clamp(baseRadius * (growth + pulse + curvature * 0.16), baseRadius * 0.58, baseRadius * 1.22),
    }
  })
  const windowData = buildWindowData(circles)

  return {
    beadCircles: windowData.beadCircles,
    circles,
    facetPaths: windowData.facetPaths,
    foldPathData: windowData.foldPathData,
    haloPathData: windowData.haloPathData,
    innerPathData: windowData.innerPathData,
    pathData: buildSmoothPath(smoothed),
    points: smoothed,
    sparkPaths: windowData.sparkPaths,
    wakePathData: windowData.wakePathData,
    windowPathData: windowData.windowPathData,
  }
}
