/**
 * 投篮轨迹拟合，用于绘制弧线。
 *
 * 出手检测触发后，采集 1.5s 窗口内的球位置点，
 * 用最小二乘法拟合抛物线。
 *
 * 物理模型:
 *   x(t) = vx·t + x0        (水平匀速)
 *   y(t) = a·t² + vy·t + y0  (垂直抛体, a>0 因为 y 轴向下)
 *
 * 仅需 >= 3 个球位置点即可拟合，对丢帧容忍度极高。
 */

const COLLECTION_WINDOW_MS = 1500
const MIN_POINTS_FOR_FIT = 3
const MAX_BALL_SPEED = 1.2            // 归一化坐标/秒，超速点视为噪声丢弃

/**
 * 最小二乘法二次拟合: y = a·t² + b·t + c
 * 使用正规方程求解
 *
 * @param {Array<{t: number, v: number}>} points - 数据点
 * @returns {{ a, b, c, rSquared }} 拟合参数
 */
function fitQuadratic(points) {
  const n = points.length
  if (n < 3) return null

  // 构建矩阵: [sum(t^4) sum(t^3) sum(t^2)] [a]   [sum(t^2·v)]
  //            [sum(t^3) sum(t^2) sum(t)  ] [b] = [sum(t·v)  ]
  //            [sum(t^2) sum(t)   n       ] [c]   [sum(v)    ]
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0
  let sv = 0, stv = 0, st2v = 0

  for (const p of points) {
    const t = p.t
    const t2 = t * t
    s0 += 1
    s1 += t
    s2 += t2
    s3 += t2 * t
    s4 += t2 * t2
    sv += p.v
    stv += t * p.v
    st2v += t2 * p.v
  }

  // Cramer's rule for 3x3
  const d = s4 * (s2 * s0 - s1 * s1)
          - s3 * (s3 * s0 - s1 * s2)
          + s2 * (s3 * s1 - s2 * s2)

  if (Math.abs(d) < 1e-12) return null

  const a = (st2v * (s2 * s0 - s1 * s1)
           - s3 * (stv * s0 - s1 * sv)
           + s2 * (stv * s1 - s2 * sv)) / d

  const b = (s4 * (stv * s0 - s1 * sv)
           - st2v * (s3 * s0 - s1 * s2)
           + s2 * (s3 * sv - stv * s2)) / d

  const c = (s4 * (s2 * sv - stv * s1)
           - s3 * (s3 * sv - stv * s2)
           + st2v * (s3 * s1 - s2 * s2)) / d

  // R² 拟合度
  const mean = sv / n
  let ssTot = 0, ssRes = 0
  for (const p of points) {
    const predicted = a * p.t * p.t + b * p.t + c
    ssRes += (p.v - predicted) ** 2
    ssTot += (p.v - mean) ** 2
  }
  const rSquared = ssTot > 1e-12 ? 1 - ssRes / ssTot : 0

  return { a, b, c, rSquared }
}

/**
 * 线性拟合: x = slope·t + intercept
 */
function fitLinear(points) {
  const n = points.length
  if (n < 2) return null

  let sumT = 0, sumV = 0, sumTV = 0, sumT2 = 0
  for (const p of points) {
    sumT += p.t
    sumV += p.v
    sumTV += p.t * p.v
    sumT2 += p.t * p.t
  }

  const denom = n * sumT2 - sumT * sumT
  if (Math.abs(denom) < 1e-12) return null

  const slope = (n * sumTV - sumT * sumV) / denom
  const intercept = (sumV - slope * sumT) / n

  return { slope, intercept }
}

/**
 * 创建投篮轨迹采集器和拟合器实例
 *
 * @returns {{ startCollection, addPoint, tryFit, finishIfExpired, getTrajectoryPoints, reset, isCollecting, fitResult }}
 */
export function createParabolicTrajectory() {
  let collecting = false
  let collectionStartedAt = 0
  let points = []  // [{t, x, y}] t 相对于 collectionStartedAt 的秒数
  let _fitResult = null

  return {
    /**
     * 开始采集窗口
     * @param {number} now - performance.now()
     */
    startCollection(now) {
      collecting = true
      collectionStartedAt = now
      points = []
      _fitResult = null
    },

    /**
     * 添加球位置数据点
     * @param {{ x: number, y: number }} point - 归一化球位置
     * @param {number} now - performance.now()
     * @returns {boolean} 是否仍在采集窗口内
     */
    addPoint(point, now) {
      if (!collecting || !point) return false

      const elapsed = now - collectionStartedAt
      if (elapsed > COLLECTION_WINDOW_MS) {
        return false
      }

      const t = elapsed / 1000 // 转换为秒

      // 过滤异常跳变点：速度超阈值视为噪声
      if (points.length > 0) {
        const last = points[points.length - 1]
        const dist = Math.hypot(point.x - last.x, point.y - last.y)
        const dt = t - last.t
        if (dt > 0.001 && dist / dt > MAX_BALL_SPEED) {
          return true // 丢弃但保持采集
        }
      }

      points.push({ t, x: point.x, y: point.y })
      return true
    },

    /**
     * 尝试拟合抛物线（可在采集期间随时调用）
     * @returns {Object|null} 拟合结果或 null
     */
    tryFit() {
      if (points.length < MIN_POINTS_FOR_FIT) return null

      const yFit = fitQuadratic(points.map(p => ({ t: p.t, v: p.y })))
      const xFit = fitLinear(points.map(p => ({ t: p.t, v: p.x })))

      if (!yFit || !xFit) return null

      _fitResult = {
        // y 方向抛物线参数
        yA: yFit.a,
        yB: yFit.b,
        yC: yFit.c,
        yRSquared: yFit.rSquared,
        // x 方向线性参数
        xSlope: xFit.slope,
        xIntercept: xFit.intercept,
        // 元数据
        pointCount: points.length,
        timeSpanSec: points.length > 1
          ? points[points.length - 1].t - points[0].t
          : 0,
        // 弧高: y 抛物线顶点 = -b/(2a) 处
        peakT: yFit.a !== 0 ? -yFit.b / (2 * yFit.a) : 0,
        peakY: yFit.a !== 0
          ? yFit.c - (yFit.b * yFit.b) / (4 * yFit.a)
          : yFit.c,
      }

      return _fitResult
    },

    finishIfExpired(now) {
      if (!collecting || now - collectionStartedAt < COLLECTION_WINDOW_MS) return false
      collecting = false
      return true
    },

    /**
     * 获取采集到的原始轨迹点（供可视化）
     * @returns {Array<{t, x, y}>}
     */
    getTrajectoryPoints() {
      return [...points]
    },

    /**
     * 生成预测弧线的绘制点（供 Canvas 可视化）
     * @param {number} steps - 绘制点数量
     * @param {number} [maxT] - 最大时间（秒）
     * @returns {Array<{x, y}>}
     */
    getArcPoints(steps = 30, maxT) {
      if (!_fitResult) return []

      const endT = maxT || Math.max(
        _fitResult.timeSpanSec * 1.5,
        _fitResult.peakT * 2.2,
        1.2,
      )
      const dt = endT / steps
      const result = []

      for (let i = 0; i <= steps; i++) {
        const t = i * dt
        const x = _fitResult.xSlope * t + _fitResult.xIntercept
        const y = _fitResult.yA * t * t + _fitResult.yB * t + _fitResult.yC
        if (x >= -0.1 && x <= 1.1 && y >= -0.1 && y <= 1.1) {
          result.push({ x, y })
        }
      }

      return result
    },

    reset() {
      collecting = false
      collectionStartedAt = 0
      points = []
      _fitResult = null
    },

    get isCollecting() { return collecting },
    get fitResult() { return _fitResult },
  }
}
