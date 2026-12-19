export interface RotationState {
  x: number
  y: number
}
interface Point3D {
  x: number
  y: number
  z: number
}
interface Point2D {
  x: number
  y: number
}
interface RenderOptions {
  width: number
  height: number
  dpr: number
  rotation: RotationState
}
interface Face {
  points: Point3D[]
  fill: string
  stroke?: string
  shaded?: boolean
}
const COURT = {
  length: 94,
  width: 50,
  roofHeight: 38
}
function rotatePoint(point: Point3D, rotation: RotationState): Point3D {
  const cosY = Math.cos(rotation.y)
  const sinY = Math.sin(rotation.y)
  const x1 = point.x * cosY - point.z * sinY
  const z1 = point.x * sinY + point.z * cosY
  const cosX = Math.cos(rotation.x)
  const sinX = Math.sin(rotation.x)
  return {
    x: x1,
    y: point.y * cosX - z1 * sinX,
    z: point.y * sinX + z1 * cosX
  }
}
function projectPoint(point: Point3D, rotation: RotationState, centerX: number, centerY: number, scale: number): Point2D {
  const rotated = rotatePoint(point, rotation)
  const perspective = 780
  const projection = perspective / (perspective + rotated.z)
  return {
    x: centerX + rotated.x * scale * projection,
    y: centerY + rotated.y * scale * projection
  }
}
function mixColor(hex: string, intensity: number): string {
  const value = hex.replace('#', '')
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  return `rgb(${Math.round(r * intensity)}, ${Math.round(g * intensity)}, ${Math.round(b * intensity)})`
}
function getLighting(points: Point3D[], rotation: RotationState): number {
  if (points.length < 3) return 1
  const [p0, p1, p2] = points.map((point) => rotatePoint(point, rotation))
  const v1 = { x: p1.x - p0.x, y: p1.y - p0.y, z: p1.z - p0.z }
  const v2 = { x: p2.x - p0.x, y: p2.y - p0.y, z: p2.z - p0.z }
  const normal = {
    x: v1.y * v2.z - v1.z * v2.y,
    y: v1.z * v2.x - v1.x * v2.z,
    z: v1.x * v2.y - v1.y * v2.x
  }
  const length = Math.hypot(normal.x, normal.y, normal.z) || 1
  const light = { x: 0.28, y: -0.82, z: 0.5 }
  const lightLength = Math.hypot(light.x, light.y, light.z) || 1
  const intensity =
    (normal.x / length) * (light.x / lightLength) +
    (normal.y / length) * (light.y / lightLength) +
    (normal.z / length) * (light.z / lightLength)
  return Math.max(0.45, Math.abs(intensity) * 0.9)
}
function getDepth(points: Point3D[], rotation: RotationState): number {
  return points.reduce((sum, point) => sum + rotatePoint(point, rotation).z, 0) / points.length
}
export function renderBasketballCourt3D(canvas: HTMLCanvasElement, options: RenderOptions) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height, dpr, rotation } = options
  const centerX = width / 2
  const centerY = height * 0.59
  const scale = Math.min(width / 180, height / 92, 3.3)
  const halfLength = COURT.length / 2
  const halfWidth = COURT.width / 2
  const roofY = -COURT.roofHeight
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const drawFace = (face: Face) => {
    const points2D = face.points.map((point) => projectPoint(point, rotation, centerX, centerY, scale))
    ctx.beginPath()
    ctx.moveTo(points2D[0].x, points2D[0].y)
    points2D.slice(1).forEach((point) => ctx.lineTo(point.x, point.y))
    ctx.closePath()
    ctx.fillStyle = face.shaded === false ? face.fill : mixColor(face.fill, getLighting(face.points, rotation))
    ctx.fill()
    if (face.stroke) {
      ctx.strokeStyle = face.stroke
      ctx.lineWidth = 1.2
      ctx.stroke()
    }
  }
  const drawLine = (from: Point3D, to: Point3D, color: string, lineWidth = 2, alpha = 1) => {
    const start = projectPoint(from, rotation, centerX, centerY, scale)
    const end = projectPoint(to, rotation, centerX, centerY, scale)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
    ctx.restore()
  }
  const drawCircle = (center: Point3D, radius: number, color: string, lineWidth = 2) => {
    const pivot = projectPoint(center, rotation, centerX, centerY, scale)
    const projection = 780 / (780 + rotatePoint(center, rotation).z)
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.beginPath()
    ctx.ellipse(pivot.x, pivot.y, radius * scale * projection, radius * scale * projection * 0.52, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  const drawArc = (originX: number, start: number, end: number) => {
    for (let angle = start; angle <= end; angle += 0.12) {
      drawLine(
        {
          x: originX + Math.cos(angle) * 23.75,
          y: 0.1,
          z: Math.sin(angle) * 23.75
        },
        {
          x: originX + Math.cos(angle + 0.12) * 23.75,
          y: 0.1,
          z: Math.sin(angle + 0.12) * 23.75
        },
        '#f7fafc',
        2.4
      )
    }
  }
  const faces: Face[] = []
  Array.from({ length: 18 }).forEach((_, index) => {
    const strip = COURT.length / 18
    const x1 = -halfLength + index * strip
    const x2 = x1 + strip
    faces.push({
      points: [
        { x: x1, y: 0, z: -halfWidth },
        { x: x2, y: 0, z: -halfWidth },
        { x: x2, y: 0, z: halfWidth },
        { x: x1, y: 0, z: halfWidth }
      ],
      fill: index % 2 === 0 ? '#c89a68' : '#b88458'
    })
  })
  faces.push(
    {
      points: [
        { x: -halfLength, y: 0, z: -halfWidth },
        { x: -halfLength, y: roofY, z: -halfWidth },
        { x: halfLength, y: roofY, z: -halfWidth },
        { x: halfLength, y: 0, z: -halfWidth }
      ],
      fill: '#475569',
      stroke: '#64748b'
    },
    {
      points: [
        { x: halfLength, y: 0, z: halfWidth },
        { x: halfLength, y: roofY, z: halfWidth },
        { x: -halfLength, y: roofY, z: halfWidth },
        { x: -halfLength, y: 0, z: halfWidth }
      ],
      fill: '#4b5563',
      stroke: '#64748b'
    },
    {
      points: [
        { x: -halfLength, y: 0, z: halfWidth },
        { x: -halfLength, y: roofY, z: halfWidth },
        { x: -halfLength, y: roofY, z: -halfWidth },
        { x: -halfLength, y: 0, z: -halfWidth }
      ],
      fill: '#374151',
      stroke: '#5f6974'
    },
    {
      points: [
        { x: halfLength, y: 0, z: -halfWidth },
        { x: halfLength, y: roofY, z: -halfWidth },
        { x: halfLength, y: roofY, z: halfWidth },
        { x: halfLength, y: 0, z: halfWidth }
      ],
      fill: '#374151',
      stroke: '#5f6974'
    },
    {
      points: [
        { x: -halfLength, y: roofY, z: -halfWidth },
        { x: halfLength, y: roofY, z: -halfWidth },
        { x: halfLength, y: roofY, z: halfWidth },
        { x: -halfLength, y: roofY, z: halfWidth }
      ],
      fill: '#8d98a1',
      stroke: '#a5b0b8'
    }
  )
  faces.sort((left, right) => getDepth(left.points, rotation) - getDepth(right.points, rotation)).forEach(drawFace)
  ;[-18, 0, 18].forEach((offsetZ) => {
    drawLine({ x: -halfLength, y: roofY + 1.4, z: offsetZ }, { x: halfLength, y: roofY + 1.4, z: offsetZ }, '#59636d', 4)
  })
  ;[-32, -16, 0, 16, 32].forEach((offsetX) => {
    drawLine({ x: offsetX, y: roofY + 1.2, z: -halfWidth }, { x: offsetX, y: roofY + 1.2, z: halfWidth }, '#6b7680', 2)
  })

  ;[
    { x: -30, z: -12 },
    { x: -30, z: 12 },
    { x: 0, z: 0 },
    { x: 30, z: -12 },
    { x: 30, z: 12 }
  ].forEach((light) => {
    const pivot = projectPoint({ x: light.x, y: roofY + 1.4, z: light.z }, rotation, centerX, centerY, scale)
    const halo = ctx.createRadialGradient(pivot.x, pivot.y, 0, pivot.x, pivot.y, 26)
    halo.addColorStop(0, 'rgba(255,244,199,0.42)')
    halo.addColorStop(1, 'rgba(255,244,199,0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(pivot.x, pivot.y, 26, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1f2937'
    ctx.beginPath()
    ctx.arc(pivot.x, pivot.y, 3.8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff8d6'
    ctx.beginPath()
    ctx.arc(pivot.x, pivot.y, 1.8, 0, Math.PI * 2)
    ctx.fill()
  })

  drawLine({ x: 0, y: 0.1, z: -halfWidth }, { x: 0, y: 0.1, z: halfWidth }, '#f8fafc', 2.6)
  drawLine({ x: -halfLength, y: 0.1, z: -halfWidth }, { x: halfLength, y: 0.1, z: -halfWidth }, '#f8fafc', 2.6)
  drawLine({ x: -halfLength, y: 0.1, z: halfWidth }, { x: halfLength, y: 0.1, z: halfWidth }, '#f8fafc', 2.6)
  drawLine({ x: -halfLength, y: 0.1, z: -halfWidth }, { x: -halfLength, y: 0.1, z: halfWidth }, '#f8fafc', 2.6)
  drawLine({ x: halfLength, y: 0.1, z: -halfWidth }, { x: halfLength, y: 0.1, z: halfWidth }, '#f8fafc', 2.6)
  drawCircle({ x: 0, y: 0.1, z: 0 }, 6, '#f8fafc', 2.2)
  drawCircle({ x: 0, y: 0.1, z: 0 }, 2.2, '#f8fafc', 1.8)
  drawArc(-halfLength + 14, -Math.PI / 2 + 0.32, Math.PI / 2 - 0.32)
  drawArc(halfLength - 14, Math.PI / 2 + 0.32, Math.PI * 1.5 - 0.32)

  ;[-1, 1].forEach((side) => {
    const wallX = side < 0 ? -halfLength : halfLength
    const laneX = wallX - side * 19
    const hoopX = wallX - side * 5.4
    const boardX = wallX - side * 3.6
    drawLine({ x: wallX, y: 0.1, z: -8 }, { x: laneX, y: 0.1, z: -8 }, '#f8fafc', 2.6)
    drawLine({ x: wallX, y: 0.1, z: 8 }, { x: laneX, y: 0.1, z: 8 }, '#f8fafc', 2.6)
    drawLine({ x: laneX, y: 0.1, z: -8 }, { x: laneX, y: 0.1, z: 8 }, '#f8fafc', 2.6)
    drawLine({ x: wallX - side * 1.8, y: 0, z: 0 }, { x: wallX - side * 1.8, y: -8.6, z: 0 }, '#707a84', 5)
    drawLine({ x: wallX - side * 1.8, y: -8.6, z: 0 }, { x: boardX, y: -9.6, z: 0 }, '#707a84', 4)
    drawFace({
      points: [
        { x: boardX, y: -8.2, z: -3.1 },
        { x: boardX, y: -8.2, z: 3.1 },
        { x: boardX, y: -12.2, z: 3.1 },
        { x: boardX, y: -12.2, z: -3.1 }
      ],
      fill: '#e8f4f8',
      stroke: '#d8dee5',
      shaded: false
    })
    drawLine({ x: boardX, y: -8.2, z: -3.1 }, { x: boardX, y: -8.2, z: 3.1 }, '#bf3030', 2)
    drawLine({ x: boardX, y: -12.2, z: -3.1 }, { x: boardX, y: -12.2, z: 3.1 }, '#bf3030', 2)
    drawLine({ x: boardX, y: -8.2, z: -3.1 }, { x: boardX, y: -12.2, z: -3.1 }, '#bf3030', 2)
    drawLine({ x: boardX, y: -8.2, z: 3.1 }, { x: boardX, y: -12.2, z: 3.1 }, '#bf3030', 2)
    drawLine({ x: boardX, y: -10.1, z: 0 }, { x: hoopX, y: -10.1, z: 0 }, '#2f3640', 3)
    drawCircle({ x: hoopX, y: -10.1, z: 0 }, 0.9, '#ff6b35', 2.2)
  })
}
