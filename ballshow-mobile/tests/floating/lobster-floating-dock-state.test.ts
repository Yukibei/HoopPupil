import {
  clampLobsterFloatingPoint,
  dockLobsterFloatingPoint,
  lobsterRpxToPx,
  resolveLobsterFloatingLeftPx,
  type LobsterFloatingDockState,
  type LobsterFloatingPlacement,
  type LobsterFloatingViewport
} from '../../src/utils/ai/mobile-agent/floating/floatingDockState.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertTruthy = (value: unknown, message: string) => {
  if (!value) {
    throw new Error(message)
  }
}

const viewport: LobsterFloatingViewport = {
  widthPx: 375,
  heightPx: 812,
  safeTopPx: 44,
  safeBottomPx: 34
}

const placement: LobsterFloatingPlacement = {
  side: 'right',
  bottomRpx: 176,
  edgeRpx: 28
}

const createState = (side: 'left' | 'right', collapsed = false): LobsterFloatingDockState => ({
  side,
  topPx: 520,
  edgePx: lobsterRpxToPx(placement.edgeRpx, viewport),
  collapsed
})

const expectRightExpandedStaysInViewport = () => {
  const widthPx = Math.min(lobsterRpxToPx(360, viewport), viewport.widthPx - lobsterRpxToPx(56, viewport))
  const leftPx = resolveLobsterFloatingLeftPx(createState('right'), viewport, widthPx)
  assertEqual(Math.round(leftPx + widthPx), Math.round(viewport.widthPx - lobsterRpxToPx(28, viewport)), 'right dock edge')
}

const expectCollapsedKeepsVisibleStrip = () => {
  const state = createState('right', true)
  const leftPx = resolveLobsterFloatingLeftPx(state, viewport)
  assertTruthy(leftPx < viewport.widthPx, 'collapsed bubble should leave visible strip')
  assertTruthy(leftPx > viewport.widthPx - lobsterRpxToPx(104, viewport), 'collapsed bubble should hide part of entry')
}

const expectDragClampUsesActualWidth = () => {
  const widthPx = lobsterRpxToPx(360, viewport)
  const clamped = clampLobsterFloatingPoint({ leftPx: 999, topPx: 999 }, viewport, widthPx)
  assertEqual(Math.round(clamped.leftPx), Math.round(viewport.widthPx - widthPx), 'drag right boundary')
  assertTruthy(clamped.topPx < viewport.heightPx, 'drag bottom boundary')
}

const expectDockingResetsCollapsedState = () => {
  const docked = dockLobsterFloatingPoint({ leftPx: 1, topPx: 20 }, placement, viewport)
  assertEqual(docked.side, 'left', 'dock side')
  assertEqual(docked.collapsed, false, 'dragging should expand docked bubble')
  assertTruthy(docked.topPx >= viewport.safeTopPx, 'dock top clamp')
}

expectRightExpandedStaysInViewport()
expectCollapsedKeepsVisibleStrip()
expectDragClampUsesActualWidth()
expectDockingResetsCollapsedState()
console.log('Lobster floating dock state tests passed.')
