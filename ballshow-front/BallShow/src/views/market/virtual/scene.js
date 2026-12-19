import * as THREE from 'three'
import { jackets, wallProducts } from './catalog'
import { buildSceneRoom } from './sceneRoom'

const D = 10
const TAN = Math.tan(25 * Math.PI / 180)
const K = 2 * D * TAN * 1.6 / 1440
const H0 = 268 * K
const wallViews = { store: 0, clothing: 0, shoes: -Math.PI / 2, bags: -Math.PI, caps: Math.PI / 2 }

function wrapped(angle) { return Math.atan2(Math.sin(angle), Math.cos(angle)) }
function ease(t) { return t < 0.5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2 }
function clamp(value, min, max) { return Math.min(max, Math.max(min, value)) }

export async function createVirtualStoreScene(canvas, onProduct, onState, onOverlay) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#e5e7ea')
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 80)
  camera.rotation.order = 'YXZ'
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9bcc2', 1.6))
  const keyLight = new THREE.DirectionalLight('#ffffff', 1.4)
  keyLight.position.set(2, 9, 6)
  scene.add(keyLight)
  const { wallTargets, all: jacketMeshes, rail } = await buildSceneRoom(scene)
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const clock = new THREE.Clock()
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const state = { yaw: 0, dolly: 0, focus: 4, detail: 0, zoom: 0, view: 'store', item: null, hover: -1 }
  let tween = null
  let itemTween = null
  let raf = 0
  let lastCaption = { visible: false, left: 0, top: 0 }
  const setSize = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    camera.updateProjectionMatrix()
  }
  const resizeObserver = new ResizeObserver(setSize)
  resizeObserver.observe(canvas)
  setSize()

  function transition(target, duration = 800) {
    const next = { ...state, ...target }
    next.yaw = state.yaw + wrapped((target.yaw ?? state.yaw) - state.yaw)
    tween = { from: { ...state }, to: next, start: performance.now(), duration: reducedMotion ? 0 : duration }
    if (!duration || reducedMotion) Object.assign(state, next)
  }
  function setView(view) {
    const fromItem = state.zoom > 0
    const duration = view === 'clothing'
      ? state.detail > 0 ? 700 : fromItem ? 1050 : state.dolly ? 1050 : 900
      : state.detail > 0 ? 1050 : fromItem
        ? view === state.item?.wall ? 750 : 1050
        : 800
    const yaw = wallViews[view] ?? 0
    transition({ view, yaw, dolly: view === 'clothing' ? 1 : 0, detail: 0, zoom: 0, item: null }, duration)
    itemTween = null
    onState?.({ view, item: null })
  }
  function selectIndex(index) {
    state.focus = clamp(index, 0, jackets.length - 1)
    transition({ view: 'clothing', yaw: 0, dolly: 1, focus: state.focus, detail: 0, zoom: 0 }, 900)
    onState?.({ view: 'clothing', index: state.focus })
  }
  function openProduct(type, index) {
    if (type === 'jacket' && Number.isInteger(index) && jackets[index]) {
      state.focus = index
      transition({ view: 'clothing', yaw: 0, dolly: 1, focus: index, detail: 1, zoom: 0, item: null }, 850)
      onProduct({ type, index, product: jackets[index] })
      onState?.({ view: 'clothing', index })
      return
    }
    const target = wallTargets.find(item => item.userData.wall === type && item.userData.index === index)?.userData
    if (!target) return
    itemTween = null
    state.item = target
    transition({ view: 'item', yaw: wallViews[type], dolly: 0, detail: 0, zoom: 1, item: target }, 850)
    onProduct({ type, index, product: target.product })
    onState?.({ view: 'item', wall: type })
  }

  function productAt(event) {
    const rect = canvas.getBoundingClientRect()
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
    const products = state.view === 'store' || state.view === 'clothing'
      ? jacketMeshes.flatMap(item => [item.userData.side, item.userData.front])
      : state.view === 'item'
        ? []
        : wallTargets.filter(target => target.userData.wall === state.view)
    return raycaster.intersectObjects(products, false)[0]?.object
  }
  function handleClick(event) {
    if (tween || itemTween) return
    const hit = productAt(event)
    if (!hit) return
    const data = hit.userData
    if (data.wall) {
      if (data.wall !== state.view) return
      state.item = data
      transition({ view: 'item', zoom: 1 }, 850)
      onProduct({ type: data.wall, index: data.index, product: data.product })
      onState?.({ view: 'item', wall: data.wall })
      return
    }
    const index = data.index
    if (!Number.isInteger(index)) return
    if (state.view === 'store') {
      selectIndex(index)
      return
    }
    if (state.view !== 'clothing') return
    state.focus = index
    transition({ detail: 1 }, 750)
    onProduct({ type: 'jacket', index, product: jackets[index] })
  }
  function handlePointerMove(event) {
    if (event.pointerType !== 'mouse' || state.detail > 0.05 || state.zoom > 0.05) return
    const hit = productAt(event)
    state.hover = !hit?.userData.wall && Number.isInteger(hit?.userData.index) ? hit.userData.index : -1
    canvas.style.cursor = hit ? 'pointer' : 'default'
  }
  function handleWheel(event) {
    if (state.dolly < 0.5 || state.detail || state.view !== 'clothing' || tween) return
    wheelDelta += event.deltaY
    if (Math.abs(wheelDelta) >= 50) {
      const focus = clamp(state.focus + Math.sign(wheelDelta), 0, 9)
      transition({ focus }, 600)
      onState?.({ view: 'clothing', index: focus })
      wheelDelta = 0
      window.setTimeout(() => { wheelDelta = 0 }, 380)
    }
  }
  let wheelDelta = 0
  let touchStart = null
  function touchDown(event) { touchStart = { x: event.clientX, y: event.clientY } }
  function touchUp(event) {
    if (!touchStart || state.view !== 'clothing' || tween) return
    const dx = event.clientX - touchStart.x
    if (Math.abs(dx) > 40) {
      const focus = clamp(state.focus + (dx < 0 ? 1 : -1), 0, 9)
      transition({ focus }, 600)
      onState?.({ view: 'clothing', index: focus })
    }
    touchStart = null
  }
  function step(direction) {
    if (tween || itemTween) return
    if (state.detail > 0.9) {
      const index = (Math.round(state.focus) + direction + jackets.length) % jackets.length
      onProduct({ type: 'jacket', index, product: jackets[index] })
      transition({ focus: index }, 550)
    } else if (state.zoom > 0.9 && state.item) {
      const list = wallProducts[state.item.wall]
      const index = (state.item.index + direction + list.length) % list.length
      const product = wallTargets.find(target => target.userData.wall === state.item.wall && target.userData.index === index).userData
      itemTween = {
        from: state.item.center.clone(),
        to: product.center.clone(),
        start: performance.now(),
        duration: 550
      }
      state.item = product
      onProduct({ type: product.wall, index, product: product.product })
    } else if (state.view === 'clothing') {
      const focus = clamp(state.focus + direction, 0, jackets.length - 1)
      transition({ focus }, 600)
      onState?.({ view: 'clothing', index: focus })
    }
  }
  function handleKey(event) {
    if (event.key === 'Escape') {
      if (state.detail) { transition({ detail: 0 }, 700); onState?.({ view: 'clothing', closeProduct: true }) }
      else if (state.zoom && state.item) { transition({ zoom: 0, view: state.item.wall }, 750); onState?.({ view: state.item.wall, closeProduct: true }) }
    }
    if (event.key === 'ArrowLeft') step(-1)
    if (event.key === 'ArrowRight') step(1)
  }
  canvas.addEventListener('click', handleClick)
  canvas.addEventListener('pointermove', handlePointerMove)
  canvas.addEventListener('wheel', handleWheel, { passive: true })
  canvas.addEventListener('pointerdown', touchDown)
  canvas.addEventListener('pointerup', touchUp)
  window.addEventListener('keydown', handleKey)

  function render() {
    const dt = clock.getDelta()
    if (tween) {
      const progress = tween.duration ? clamp((performance.now() - tween.start) / tween.duration, 0, 1) : 1
      const amount = ease(progress)
      Object.keys(tween.to).forEach(key => {
        if (key === 'view' || key === 'item') return
        state[key] = THREE.MathUtils.lerp(tween.from[key] ?? 0, tween.to[key] ?? 0, amount)
      })
      if (progress === 1) { Object.assign(state, tween.to); tween = null }
    }
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    const aspect = width / Math.max(height, 1)
    const phone = width <= 820
    const fov = aspect < 1.02 ? 58 : aspect >= 1.6 ? 2 * Math.atan(TAN * 1.6 / aspect) * 180 / Math.PI : 50
    camera.fov = fov
    camera.updateProjectionMatrix()
    const tanV = Math.tan(fov * Math.PI / 360)
    const tanH = tanV * aspect
    const sz = phone ? clamp(9.6 / (2 * Math.tan(29 * Math.PI / 180) * aspect) - D, 0, 7.5) : 0
    const pull = sz + (Math.abs(state.yaw) > 0.1 ? 5.2 * Math.min(1, Math.abs(wrapped(state.yaw)) / (Math.PI / 2)) : 0)
    const eyeHeight = aspect >= 1.6 ? H0 + (D * TAN - D * tanV) * 0.45 : phone ? 3.25 : H0
    const base = new THREE.Vector3(Math.sin(state.yaw) * pull, eyeHeight, Math.cos(state.yaw) * pull)
    const dC = Math.max((phone ? 3.4 : 10.1) / (2 * tanH), 6.3 / (2 * tanV))
    const clothing = new THREE.Vector3(0, phone ? 3.3 : 3.15, -D + 0.36 + dC)
    const cameraPosition = base.lerp(clothing, state.dolly)
    const focus = jacketMeshes[state.focus] || jacketMeshes[4]
    if (state.detail > 0.01) {
      cameraPosition.z -= state.detail * (dC - (phone ? 4.6 : 5.2))
      cameraPosition.y = THREE.MathUtils.lerp(cameraPosition.y, focus.position.y - 0.52 * focus.userData.height - (phone ? 0.55 : 0), state.detail)
      if (!phone) cameraPosition.x += state.detail * 0.19 * (2 * tanH * 5.2)
    }
    let itemCenter = state.item?.center
    if (itemTween) {
      const progress = clamp((performance.now() - itemTween.start) / itemTween.duration, 0, 1)
      itemCenter = itemTween.from.clone().lerp(itemTween.to, ease(progress))
      if (progress === 1) itemTween = null
    }
    if (itemCenter && state.zoom > 0.01) {
      const forward = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw))
      const target = itemCenter.clone().sub(forward.multiplyScalar(phone ? 7.6 : 5.6))
      if (!phone) target.add(new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw)).multiplyScalar(0.19 * 2 * tanH * 5.6))
      else target.y -= 0.2 * 2 * tanV * 7.6
      cameraPosition.lerp(target, state.zoom)
    }
    camera.position.copy(cameraPosition)
    camera.rotation.set(0, state.yaw, 0)
    jacketMeshes.forEach((group, index) => {
      const centered = index - state.focus
      const hover = state.hover === index && state.detail < 0.05 ? 1 : 0
      const pop = Math.max(state.dolly * Math.max(0, 1 - Math.abs(centered)), hover * 0.55)
      const turning = state.detail > 0.5 && index === state.focus || state.dolly > 0.5 && Math.abs(centered) < 0.3 || hover > 0
      const turn = (group.userData.turn || 0) + ((turning ? 1 : 0) - (group.userData.turn || 0)) * (1 - Math.exp(-dt * 7))
      group.userData.turn = turn
      group.visible = state.detail < 0.05 || index === state.focus
      group.position.x = THREE.MathUtils.lerp(group.userData.baseX, centered * 1.4, state.dolly) + (hover ? 0 : Math.sign(centered) * 0.2 * Math.max(0, 1 - (Math.abs(centered) - 1) / 3))
      group.position.z = -D + 0.36 + 0.55 * pop
      group.scale.setScalar(1 + 0.16 * pop)
      group.userData.side.rotation.y = turn * 0.85
      group.userData.front.rotation.y = -(1 - turn) * 0.85
      const face = THREE.MathUtils.smoothstep(turn, 0.3, 0.7)
      group.userData.side.material.opacity = 1 - face
      group.userData.front.material.opacity = face
    })
    rail.scale.y = THREE.MathUtils.lerp(798 * K * (D - 0.3) / D, 14.6, state.dolly)
    rail.visible = state.detail < 0.95
    const captionView = state.dolly > 0.75 && state.detail < 0.05
      && Math.abs(wrapped(state.yaw)) < 0.04
      && Math.abs(state.focus - Math.round(state.focus)) < 0.06
    let caption = { visible: false, left: NaN, top: NaN }
    if (captionView && focus) {
      camera.updateMatrixWorld()
      const hem = new THREE.Vector3(
        focus.position.x,
        focus.position.y - focus.userData.height * focus.scale.y - 0.12,
        focus.position.z
      ).project(camera)
      caption = {
        visible: hem.z > -1 && hem.z < 1 && hem.x > -1 && hem.x < 1 && hem.y > -1 && hem.y < 1,
        left: Math.round((hem.x + 1) * width / 2),
        top: Math.round((1 - hem.y) * height / 2) + 12
      }
    }
    const captionMoved = caption.visible && (caption.left !== lastCaption.left || caption.top !== lastCaption.top)
    if (caption.visible !== lastCaption.visible || captionMoved) {
      lastCaption = caption
      onOverlay?.(caption)
    }
    renderer.render(scene, camera)
    raf = requestAnimationFrame(render)
  }
  render()
  return {
    setView,
    setFocus: selectIndex,
    openProduct,
    closeProduct() {
      if (state.detail) { transition({ detail: 0 }, 700); onState?.({ view: 'clothing', closeProduct: true }) }
      else if (state.zoom && state.item) { transition({ zoom: 0, view: state.item.wall }, 750); onState?.({ view: state.item.wall, closeProduct: true }) }
    },
    step,
    dispose() {
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      canvas.removeEventListener('click', handleClick)
      canvas.removeEventListener('pointermove', handlePointerMove)
      canvas.removeEventListener('wheel', handleWheel)
      canvas.removeEventListener('pointerdown', touchDown)
      canvas.removeEventListener('pointerup', touchUp)
      window.removeEventListener('keydown', handleKey)
      scene.traverse(object => {
        object.geometry?.dispose()
        if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => {
          material.map?.dispose()
          material.dispose()
        })
      })
      renderer.dispose()
    }
  }
}
