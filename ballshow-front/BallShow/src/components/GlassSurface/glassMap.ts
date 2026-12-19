export interface GlassMapOptions {
  width: number
  height: number
  radius: number
  borderWidth: number
  brightness: number
  opacity: number
  blur: number
  mixBlendMode: string
}

export function createGlassMap(options: GlassMapOptions) {
  const { width, height, radius, borderWidth, brightness, opacity, blur, mixBlendMode } = options
  const edge = Math.min(width, height) * borderWidth * 0.5
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="r" x1="100%" y1="0%" x2="0%" y2="0%"><stop stop-color="#0000"/><stop offset="1" stop-color="red"/></linearGradient>
      <linearGradient id="b" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="#0000"/><stop offset="1" stop-color="blue"/></linearGradient>
      <filter id="soft" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${blur}"/></filter>
    </defs>
    <rect width="100%" height="100%" fill="black"/>
    <rect width="100%" height="100%" rx="${radius}" fill="url(#r)"/>
    <rect width="100%" height="100%" rx="${radius}" fill="url(#b)" style="mix-blend-mode:${mixBlendMode}"/>
    <rect x="${edge}" y="${edge}" width="${Math.max(0, width - edge * 2)}" height="${Math.max(0, height - edge * 2)}" rx="${radius}" fill="hsl(0 0% ${brightness}% / ${opacity})" filter="url(#soft)"/>
  </svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export function supportsGlassRefraction() {
  const agent = navigator.userAgent
  const chromium = /Chrome|Chromium|Edg\//.test(agent)
  return chromium && CSS.supports('backdrop-filter', 'url(#glass-support-check)')
}
