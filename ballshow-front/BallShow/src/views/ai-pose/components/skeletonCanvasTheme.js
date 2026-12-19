function readCssVar(styles, name, fallback) {
  const value = styles?.getPropertyValue(name)?.trim()
  return value || fallback
}

export function resolveSkeletonCanvasPalette(canvas, dark) {
  const styles = canvas ? getComputedStyle(canvas.parentElement || canvas) : null

  return {
    backdropStart: readCssVar(styles, '--pose-canvas-backdrop-start', dark ? '#050608' : '#ffffff'),
    backdropEnd: readCssVar(styles, '--pose-canvas-backdrop-end', dark ? '#17181d' : '#eaf4ff'),
    glowPrimary: readCssVar(styles, '--pose-canvas-glow-primary', dark ? 'rgba(248, 113, 113, 0.16)' : 'rgba(59, 130, 246, 0.08)'),
    glowSecondary: readCssVar(styles, '--pose-canvas-glow-secondary', dark ? 'rgba(249, 115, 22, 0.16)' : 'rgba(249, 115, 22, 0.1)'),
    frameFill: readCssVar(styles, '--pose-canvas-frame-fill', dark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.72)'),
    frameStroke: readCssVar(styles, '--pose-canvas-frame-stroke', dark ? 'rgba(248, 113, 113, 0.24)' : 'rgba(147, 197, 253, 0.7)'),
    gridLine: readCssVar(styles, '--pose-canvas-grid', dark ? 'rgba(248, 113, 113, 0.12)' : 'rgba(15, 23, 42, 0.06)'),
    badgeFill: readCssVar(styles, '--pose-canvas-badge', dark ? 'rgba(248, 113, 113, 0.2)' : 'rgba(37, 99, 235, 0.14)'),
    titleText: readCssVar(styles, '--pose-canvas-title', dark ? '#e2e8f0' : '#0f172a'),
    copyText: readCssVar(styles, '--pose-canvas-copy', dark ? 'rgba(203, 213, 225, 0.9)' : 'rgba(51, 65, 85, 0.82)'),
    labelBg: readCssVar(styles, '--pose-canvas-label-bg', 'rgba(15, 23, 42, 0.78)'),
    labelText: readCssVar(styles, '--pose-canvas-label-text', '#f8fafc'),
    depthPanel: readCssVar(styles, '--pose-canvas-depth-panel', dark ? 'rgba(248, 113, 113, 0.08)' : 'rgba(59, 130, 246, 0.08)'),
    depthGrid: readCssVar(styles, '--pose-canvas-depth-grid', dark ? 'rgba(248, 113, 113, 0.14)' : 'rgba(96, 165, 250, 0.18)'),
    pointStroke: readCssVar(styles, '--pose-canvas-point-stroke', dark ? 'rgba(255, 247, 247, 0.95)' : '#ffffff')
  }
}

export function resolveSkeletonCanvasDarkMode(settingsStore) {
  const storeDark = Boolean(settingsStore?.isDark || settingsStore?.sideTheme === 'theme-dark')
  if (storeDark) {
    return true
  }

  if (typeof document === 'undefined') {
    return false
  }

  return [
    document.documentElement,
    document.body
  ].some((element) => element?.classList.contains('dark') || element?.classList.contains('theme-dark'))
}
