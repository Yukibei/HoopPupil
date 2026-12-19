import * as THREE from 'three'
import { jackets, jacketCrops, wallProducts } from './catalog'

const D = 10
const K = 2 * D * Math.tan(25 * Math.PI / 180) * 1.6 / 1440
const PW = K * 1440
const H0 = 268 * K
const sheetSpec = {
  shoes: { x: 0, seam: 1004, yaw: -Math.PI / 2 },
  bags: { x: 1764, seam: 1004, yaw: Math.PI },
  caps: { x: 0, seam: 2168, yaw: Math.PI / 2 }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

function cropCanvas(image, box) {
  const canvas = document.createElement('canvas')
  canvas.width = box[2]
  canvas.height = box[3]
  canvas.getContext('2d').drawImage(image, ...box, 0, 0, box[2], box[3])
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function addPlane(scene, texture, width, height, position, yaw = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture }))
  mesh.position.set(...position)
  mesh.rotation.y = yaw
  scene.add(mesh)
}

function addWallBase(scene, position, yaw, color = '#e2e4e8') {
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), new THREE.MeshBasicMaterial({ color }))
  wall.position.set(...position)
  wall.rotation.y = yaw
  scene.add(wall)
}

function buildRoom(scene, plate, walls, wallPanel) {
  const backWall = '#e2e4e8'
  addWallBase(scene, [0, 8, -D], 0, backWall)
  addWallBase(scene, [D, 8, 0], -Math.PI / 2, backWall)
  addWallBase(scene, [0, 8, D], Math.PI, backWall)
  addWallBase(scene, [-D, 8, 0], Math.PI / 2, backWall)
  const backCrop = document.createElement('canvas')
  backCrop.width = 2048
  backCrop.height = 1021
  const backContext = backCrop.getContext('2d')
  backContext.drawImage(plate, 0, 26, 2048, 1021, 0, 0, 2048, 1021)
  const backTexture = new THREE.CanvasTexture(backCrop)
  backTexture.colorSpace = THREE.SRGBColorSpace
  addPlane(scene, backTexture, PW, PW * 1021 / 2048, [0, PW * 1021 / 4096, -D + 0.02])
  const cellHeight = 1740 * 718 / 1440
  const wallsToBuild = [
    { x: 0, seam: 1004, yaw: -Math.PI / 2 },
    { x: 1764, seam: 1004, yaw: Math.PI },
    { x: 0, seam: 2168, yaw: Math.PI / 2 }
  ]
  wallsToBuild.forEach(({ x, seam, yaw }) => {
    const sourceTop = seam - cellHeight
    const canvas = document.createElement('canvas')
    canvas.width = 1740
    canvas.height = Math.ceil(cellHeight)
    const context = canvas.getContext('2d')
    context.fillStyle = backWall
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(walls, x, sourceTop, 1740, cellHeight, 0, 0, 1740, canvas.height)

    context.globalCompositeOperation = 'destination-in'
    const horizontalMask = context.createLinearGradient(0, 0, canvas.width, 0)
    horizontalMask.addColorStop(0, 'rgba(0, 0, 0, 0)')
    horizontalMask.addColorStop(0.14, 'rgba(0, 0, 0, 1)')
    horizontalMask.addColorStop(0.86, 'rgba(0, 0, 0, 1)')
    horizontalMask.addColorStop(1, 'rgba(0, 0, 0, 0)')
    context.fillStyle = horizontalMask
    context.fillRect(0, 0, canvas.width, canvas.height)

    const verticalMask = context.createLinearGradient(0, 0, 0, canvas.height * 0.16)
    verticalMask.addColorStop(0, 'rgba(0, 0, 0, 0)')
    verticalMask.addColorStop(1, 'rgba(0, 0, 0, 1)')
    context.fillStyle = verticalMask
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.globalCompositeOperation = 'source-over'

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
    const center = forward.clone().multiplyScalar(D - 0.02)
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(wallPanel.width, wallPanel.height),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    )
    panel.position.set(center.x, wallPanel.height / 2, center.z)
    panel.rotation.y = yaw
    scene.add(panel)
  })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ color: '#c8c9c9' }))
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ color: '#e6e7e9' }))
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = 16
  scene.add(ceiling)
}

function addWallTargets(scene, wallPanel) {
  const targets = []
  const cellHeight = 1740 * 718 / 1440
  Object.entries(wallProducts).forEach(([wall, products]) => {
    const spec = sheetSpec[wall]
    const forward = new THREE.Vector3(-Math.sin(spec.yaw), 0, -Math.cos(spec.yaw))
    const right = new THREE.Vector3(Math.cos(spec.yaw), 0, -Math.sin(spec.yaw))
    const top = spec.seam - cellHeight
    products.forEach((product, index) => {
      const [x, y, width, height] = product.box
      const along = ((x + width / 2 - spec.x) / 1740 - 0.5) * wallPanel.width
      const worldY = wallPanel.height * (1 - (y + height / 2 - top) / cellHeight)
      const center = forward.clone().multiplyScalar(D - 0.02).add(right.clone().multiplyScalar(along))
      const target = new THREE.Mesh(new THREE.PlaneGeometry(
        width / 1740 * wallPanel.width,
        height / cellHeight * wallPanel.height
      ), new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0.001,
        depthWrite: false,
        side: THREE.DoubleSide
      }))
      target.position.set(center.x, worldY, center.z)
      target.rotation.y = spec.yaw
      target.userData = { wall, product, index, center: target.position.clone(), yaw: spec.yaw }
      scene.add(target)
      targets.push(target)
    })
  })
  return targets
}

function addJackets(scene, sideSheet, frontSheet) {
  const all = []
  jackets.forEach((product, index) => {
    const [sideBox, frontBox, designX] = jacketCrops[index]
    const y = H0 + (450 - 328) * K * (D - 0.3) / D
    const x = (designX - 720) * K * (D - 0.3) / D
    const group = new THREE.Group()
    const height = 247 * K * (D - 0.36) / D
    const side = new THREE.Mesh(new THREE.PlaneGeometry(height * sideBox[2] / sideBox[3] * 1.08, height),
      new THREE.MeshBasicMaterial({ map: cropCanvas(sideSheet, sideBox), transparent: true, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide }))
    const front = new THREE.Mesh(new THREE.PlaneGeometry(height * frontBox[2] / frontBox[3], height),
      new THREE.MeshBasicMaterial({ map: cropCanvas(frontSheet, frontBox), transparent: true, alphaTest: 0.02, depthWrite: false, opacity: 0, side: THREE.DoubleSide }))
    side.position.y = -height / 2
    front.position.y = -height / 2
    side.userData.index = index
    front.userData.index = index
    group.add(side, front)
    group.position.set(x, y, -D + 0.36)
    group.userData = { side, front, index, baseX: x, height, product }
    scene.add(group)
    all.push(group)
  })
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(4.6 * K, 4.6 * K, 1, 12),
    new THREE.MeshStandardMaterial({ color: '#3f4549', roughness: 0.38, metalness: 0.35 }))
  rail.rotation.z = Math.PI / 2
  rail.scale.y = 798 * K * (D - 0.3) / D
  rail.position.set(0, H0 + (450 - 328) * K * (D - 0.3) / D, -D + 0.3)
  scene.add(rail)
  return { all, rail }
}

export async function buildSceneRoom(scene) {
  const root = '/market/virtual/assets/'
  const [plate, walls, sideSheet, frontSheet] = await Promise.all([
    loadImage(`${root}plate.webp`), loadImage(`${root}walls.webp`), loadImage(`${root}jackets.webp`), loadImage(`${root}front.webp`)
  ])
  const wallWidth = PW * 0.84
  const wallHeight = wallWidth * 718 / 1440
  const wallPanel = { width: wallWidth, height: wallHeight, bottom: 0 }
  buildRoom(scene, plate, walls, wallPanel)
  return {
    wallTargets: addWallTargets(scene, wallPanel),
    ...addJackets(scene, sideSheet, frontSheet)
  }
}
