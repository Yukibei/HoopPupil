import * as THREE from 'three'

const BLANK_ASPECT = 5 / 7
const params = new URLSearchParams(window.location.search)
const state = {
  theme: params.get('theme') === 'dark' ? 'dark' : 'light',
  imageUrl: params.get('image') || '',
  mediaStatus: 'idle',
  lastError: ''
}

const interaction = {
  inside: false,
  dragging: false,
  pointerTarget: new THREE.Vector2(0.5, 0.5),
  pointerCurrent: new THREE.Vector2(0.5, 0.5),
  forceTarget: 0,
  forceCurrent: 0,
  lastX: 0.5,
  lastY: 0.5
}

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
camera.position.set(0, 0, 2.45)

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.setClearColor(0x000000, 0)
document.getElementById('app').appendChild(renderer.domElement)

const vertexShader = `
  uniform float uTime;
  uniform float uWindStrength;
  uniform float uFabricFreq;
  uniform vec2 uPointer;
  uniform float uPointerForce;
  uniform float uPointerRadius;
  varying vec2 vUv;
  varying float vZ;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float looseFactor = 1.0 - uv.y;
    float pinInfluence = pow(looseFactor, 1.75);
    float wave1 = sin(uv.x * 4.8 + uTime * 1.7 + uv.y * 1.1);
    float wave2 = sin(uv.x * 10.5 - uTime * 2.8 + uv.y * 4.2);
    float wave3 = sin(uTime * 0.9 + uv.x * 2.2);
    float flutter = sin(uv.y * 9.0 - uTime * 3.0) * sin(uv.x * 8.0 + uTime * 2.6);
    float ripples = wave1 * 0.42 + wave2 * 0.18 + wave3 * 0.24 + flutter * 0.16;
    float sway = sin(uTime * 0.85 + uv.y * 1.6) * 0.045 * pinInfluence;
    float settle = pow(looseFactor, 1.4) * 0.05;
    float displacement = (uWindStrength * 1.8 + ripples * uFabricFreq) * pinInfluence;
    vec2 pointerDelta = uv - uPointer;
    float pointerDist = length(vec2(pointerDelta.x * 1.2, pointerDelta.y));
    float localResponse = mix(0.18, 1.0, looseFactor);
    float wrinkleMask = exp(-pow(pointerDist / uPointerRadius, 2.0) * 3.2) * uPointerForce * localResponse;
    float wrinkleRipple = sin(pointerDist * 56.0 - uTime * 12.5) * 0.016 * wrinkleMask;
    float wrinkleLift = cos(pointerDist * 28.0 - uTime * 8.0) * 0.012 * wrinkleMask;

    pos.x += sway + pointerDelta.x * -wrinkleMask * 0.1;
    pos.y -= settle;
    pos.y += sin(displacement * 1.25) * 0.085 * pinInfluence;
    pos.y += pointerDelta.y * -wrinkleMask * 0.055 + wrinkleLift;
    pos.z += displacement + wrinkleRipple + wrinkleMask * 0.09;
    vZ = displacement + wrinkleRipple + wrinkleLift;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const fragmentShader = `
  uniform sampler2D uTexture;
  uniform float uRatio;
  uniform float uEdgeScale;
  uniform float uEdgeAmp;
  uniform float uFrameSize;
  uniform float uPhotoInset;
  uniform vec3 uPaperColor;
  uniform float uMediaVisible;
  uniform float uScratchAmp;
  uniform float uGrainAmp;
  uniform float uVignette;
  uniform float uSeed;
  uniform float uShadowOpacity;
  uniform vec3 uEdgeShadowColor;
  uniform float uEdgeShadowOpacity;
  varying vec2 vUv;
  varying float vZ;

  vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = x0.x > x0.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m *= m;
    m *= m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm(vec2 x) {
    float value = 0.0;
    float amp = 0.5;
    vec2 shift = vec2(100.0);
    mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
    for (int i = 0; i < 5; ++i) {
      value += amp * snoise(x + uSeed);
      x = rot * x * 2.0 + shift;
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 uv = vUv - 0.5;
    vec2 aspectUV = uv;
    aspectUV.x *= uRatio;
    float noise = fbm(aspectUV * uEdgeScale);
    float dist = max(abs(uv.x), abs(uv.y));
    float raggedDist = dist + noise * uEdgeAmp;
    float borderLimit = 0.5 - uFrameSize;
    float alpha = 1.0 - smoothstep(borderLimit, borderLimit + 0.01, raggedDist);
    if (alpha < 0.01) discard;

    float paperGrain = fbm(vUv * 60.0);
    vec3 paperCol = uPaperColor - paperGrain * 0.04;
    vec4 photoTex = texture2D(uTexture, vUv);
    float photoNoise = snoise(aspectUV * 30.0) * 0.005;
    float photoDist = max(abs(uv.x), abs(uv.y)) + photoNoise;
    float photoLimit = borderLimit - uPhotoInset;
    float photoMask = 1.0 - smoothstep(photoLimit, photoLimit + 0.02, photoDist);

    float scratches = snoise(vec2(vUv.x * 300.0, vUv.y * 3.0));
    float dust = fbm(vUv * 40.0 + uSeed);
    vec3 grungePhoto = photoTex.rgb;
    grungePhoto = mix(grungePhoto, vec3(0.6, 0.5, 0.4), dust * uGrainAmp);
    grungePhoto -= scratches * uScratchAmp;
    grungePhoto -= length(uv) * uVignette;

    float mediaMask = photoMask * uMediaVisible;
    vec3 finalRGB = mix(paperCol, grungePhoto, mediaMask);
    float weave = sin(vUv.y * 180.0 + vUv.x * 18.0) * sin(vUv.x * 150.0 - vUv.y * 9.0) * 0.006;
    float topLight = smoothstep(0.58, 1.0, vUv.y);
    float bottomShade = 1.0 - smoothstep(0.0, 0.26, vUv.y);
    float sideShade = smoothstep(0.22, 0.5, abs(uv.x));
    float centerLift = 1.0 - smoothstep(0.0, 0.42, length(uv));
    float foldBias = clamp(vZ * uShadowOpacity * 0.55, -0.08, 0.08);

    finalRGB += vec3(weave);
    finalRGB += vec3(0.032, 0.028, 0.024) * topLight;
    finalRGB += vec3(0.014, 0.012, 0.01) * centerLift;
    finalRGB -= vec3(0.05, 0.042, 0.036) * bottomShade;
    finalRGB -= vec3(0.03, 0.026, 0.022) * sideShade * 0.65;
    finalRGB += vec3(foldBias);

    float edgeShadowFactor = smoothstep(borderLimit - 0.05, borderLimit, raggedDist);
    finalRGB = mix(finalRGB, uEdgeShadowColor, edgeShadowFactor * uEdgeShadowOpacity);
    gl_FragColor = vec4(finalRGB, alpha);
  }
`

function createSolidTexture(color) {
  const canvas = document.createElement('canvas')
  canvas.width = 2
  canvas.height = 2
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = color
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const uniforms = {
  uTexture: { value: createSolidTexture('#ffffff') },
  uRatio: { value: BLANK_ASPECT },
  uTime: { value: 0 },
  uWindStrength: { value: 0.2 },
  uFabricFreq: { value: 0.34 },
  uPointer: { value: new THREE.Vector2(0.5, 0.5) },
  uPointerForce: { value: 0 },
  uPointerRadius: { value: 0.082 },
  uShadowOpacity: { value: 0.26 },
  uEdgeScale: { value: 9.2 },
  uEdgeAmp: { value: 0.0306 },
  uFrameSize: { value: 0.0 },
  uPhotoInset: { value: 0.0055 },
  uPaperColor: { value: new THREE.Color(0xf5efe6) },
  uMediaVisible: { value: 0 },
  uScratchAmp: { value: 0.0054 },
  uGrainAmp: { value: 0.022 },
  uVignette: { value: 0.018 },
  uSeed: { value: 0.0 },
  uEdgeShadowColor: { value: new THREE.Color(0x2f2418) },
  uEdgeShadowOpacity: { value: 0.064 }
}

const material = new THREE.ShaderMaterial({
  vertexShader,
  fragmentShader,
  side: THREE.DoubleSide,
  transparent: true,
  uniforms
})

const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 72, 72), material)
mesh.position.y = 0.08
scene.add(mesh)

let currentVideo = null
const clock = new THREE.Clock()

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light'
  uniforms.uPaperColor.value.set(state.theme === 'dark' ? 0xa49a90 : 0xf5efe6)
  uniforms.uEdgeShadowColor.value.set(state.theme === 'dark' ? 0x090707 : 0x2f2418)
  uniforms.uShadowOpacity.value = state.theme === 'dark' ? 0.34 : 0.26
  uniforms.uEdgeShadowOpacity.value = state.theme === 'dark' ? 0.1 : 0.064
}

function applySurfaceScale(aspect) {
  const safeAspect = aspect || BLANK_ASPECT
  uniforms.uRatio.value = safeAspect
  const baseHeight = 1.56
  const widthFactor = 0.78
  mesh.scale.set(baseHeight * safeAspect * widthFactor, baseHeight, 1)
}

function cleanupVideo() {
  if (!currentVideo) return
  currentVideo.pause()
  currentVideo.removeAttribute('src')
  currentVideo.load()
  currentVideo = null
}

function applyBlankSurface() {
  cleanupVideo()
  uniforms.uTexture.value = createSolidTexture('#ffffff')
  uniforms.uMediaVisible.value = 0
  applySurfaceScale(BLANK_ASPECT)
  state.mediaStatus = 'blank'
}

function applyTexture(texture, width, height) {
  texture.colorSpace = THREE.SRGBColorSpace
  uniforms.uTexture.value = texture
  uniforms.uMediaVisible.value = 1
  applySurfaceScale(width / height || BLANK_ASPECT)
}

function loadImage(url) {
  state.mediaStatus = 'loading-image'
  state.lastError = ''
  const image = new Image()
  image.decoding = 'async'
  if (!/^(data:|blob:)/i.test(url)) image.crossOrigin = 'anonymous'
  image.onload = () => {
    const texture = new THREE.Texture(image)
    texture.needsUpdate = true
    applyTexture(texture, image.naturalWidth || image.width, image.naturalHeight || image.height)
    state.mediaStatus = 'loaded-image'
  }
  image.onerror = () => {
    state.mediaStatus = 'error-image'
    state.lastError = `image-error:${url}`
    applyBlankSurface()
  }
  image.src = url
}

function loadVideo(url) {
  state.mediaStatus = 'loading-video'
  state.lastError = ''
  cleanupVideo()
  const video = document.createElement('video')
  video.src = url
  video.loop = true
  video.muted = true
  video.playsInline = true
  video.crossOrigin = 'anonymous'
  video.addEventListener('loadedmetadata', () => {
    const texture = new THREE.VideoTexture(video)
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.format = THREE.RGBAFormat
    applyTexture(texture, video.videoWidth, video.videoHeight)
    state.mediaStatus = 'loaded-video'
  }, { once: true })
  video.addEventListener('error', () => {
    state.mediaStatus = 'error-video'
    state.lastError = `video-error:${url}`
    applyBlankSurface()
  }, { once: true })
  video.play().catch(() => {})
  currentVideo = video
}

function loadMedia(url) {
  state.imageUrl = url || ''
  if (!state.imageUrl) {
    applyBlankSurface()
    return
  }
  if (/\.(mp4|mov|avi|webm)(\?|$)/i.test(state.imageUrl)) {
    loadVideo(state.imageUrl)
    return
  }
  loadImage(state.imageUrl)
}

function resize() {
  const width = window.innerWidth
  const height = window.innerHeight
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}

function updatePointer(event) {
  const rect = renderer.domElement.getBoundingClientRect()
  const x = THREE.MathUtils.clamp((event.clientX - rect.left) / rect.width, 0, 1)
  const y = THREE.MathUtils.clamp((event.clientY - rect.top) / rect.height, 0, 1)
  const velocity = Math.min(Math.hypot(x - interaction.lastX, y - interaction.lastY) * 8, 1)
  interaction.lastX = x
  interaction.lastY = y
  interaction.inside = true
  interaction.pointerTarget.set(x, 1 - y)
  interaction.forceTarget = Math.min(0.34 + velocity * 0.56 + (interaction.dragging ? 0.24 : 0), 1)
}

function resetPointer() {
  interaction.inside = false
  interaction.dragging = false
  interaction.forceTarget = 0
  renderer.domElement.classList.remove('is-dragging')
}

function animate() {
  requestAnimationFrame(animate)
  const time = clock.getElapsedTime()
  let gust = Math.sin(time * 0.7) + Math.sin(time * 2.3) * 0.5 + 0.5
  gust = Math.max(0, gust)

  uniforms.uTime.value = time
  interaction.pointerCurrent.lerp(interaction.pointerTarget, 0.16)
  interaction.forceCurrent += (interaction.forceTarget - interaction.forceCurrent) * 0.14
  if (!interaction.inside) interaction.forceTarget *= 0.92

  uniforms.uPointer.value.copy(interaction.pointerCurrent)
  uniforms.uPointerForce.value = interaction.forceCurrent
  uniforms.uWindStrength.value = gust * 0.06 + interaction.forceCurrent * 0.08

  mesh.rotation.z = Math.sin(time * 0.42) * 0.014 + (interaction.pointerCurrent.x - 0.5) * interaction.forceCurrent * 0.035
  mesh.rotation.x = 0.02 + Math.sin(time * 0.31) * 0.008 + (0.5 - interaction.pointerCurrent.y) * interaction.forceCurrent * 0.024
  mesh.position.y = 0.08 + Math.sin(time * 0.58) * 0.012
  renderer.render(scene, camera)
}

window.__portraitClothDebug = {
  getSnapshot() {
    return {
      theme: state.theme,
      imageUrl: state.imageUrl,
      mediaStatus: state.mediaStatus,
      lastError: state.lastError,
      mediaVisible: uniforms.uMediaVisible.value
    }
  }
}

window.addEventListener('resize', resize)
renderer.domElement.addEventListener('pointermove', updatePointer)
renderer.domElement.addEventListener('pointerdown', () => {
  interaction.dragging = true
  renderer.domElement.classList.add('is-dragging')
})
window.addEventListener('pointerup', () => {
  interaction.dragging = false
  if (!interaction.inside) {
    renderer.domElement.classList.remove('is-dragging')
  }
})
renderer.domElement.addEventListener('pointerleave', resetPointer)
window.addEventListener('message', (event) => {
  const data = event.data || {}
  if (data.type !== 'portrait-cloth:update') return
  if (typeof data.theme === 'string') applyTheme(data.theme)
  if (typeof data.imageUrl === 'string') loadMedia(data.imageUrl)
})

applyTheme(state.theme)
resize()
loadMedia(state.imageUrl)
animate()
