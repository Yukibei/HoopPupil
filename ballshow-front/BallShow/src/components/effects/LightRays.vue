<template>
  <div ref="containerRef" class="light-rays-container" />
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { Mesh, Program, Renderer, Triangle } from "ogl";

const props = defineProps({
  raysOrigin: { type: String, default: "top-center" },
  raysColor: { type: String, default: "#ffffff" },
  raysSpeed: { type: Number, default: 1 },
  lightSpread: { type: Number, default: 1 },
  rayLength: { type: Number, default: 2 },
  pulsating: { type: Boolean, default: false },
  fadeDistance: { type: Number, default: 1.0 },
  saturation: { type: Number, default: 1.0 },
  followMouse: { type: Boolean, default: true },
  mouseInfluence: { type: Number, default: 0.1 },
  noiseAmount: { type: Number, default: 0.0 },
  distortion: { type: Number, default: 0.0 },
});

const containerRef = ref(null);
const isVisible = ref(false);

const rendererRef = ref(null);
const uniformsRef = ref(null);
const meshRef = ref(null);
const animationIdRef = ref(null);
const observerRef = ref(null);

const mouseRef = ref({ x: 0.5, y: 0.5 });
const smoothMouseRef = ref({ x: 0.5, y: 0.5 });

function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return [1, 1, 1];
  return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255];
}

function getAnchorAndDir(origin, w, h) {
  const outside = 0.2;
  switch (origin) {
    case "top-left":
      return { anchor: [0, -outside * h], dir: [0, 1] };
    case "top-right":
      return { anchor: [w, -outside * h], dir: [0, 1] };
    case "left":
      return { anchor: [-outside * w, 0.5 * h], dir: [1, 0] };
    case "right":
      return { anchor: [(1 + outside) * w, 0.5 * h], dir: [-1, 0] };
    case "bottom-left":
      return { anchor: [0, (1 + outside) * h], dir: [0, -1] };
    case "bottom-center":
      return { anchor: [0.5 * w, (1 + outside) * h], dir: [0, -1] };
    case "bottom-right":
      return { anchor: [w, (1 + outside) * h], dir: [0, -1] };
    default:
      return { anchor: [0.5 * w, -outside * h], dir: [0, 1] };
  }
}

function stopRenderLoop() {
  if (animationIdRef.value) {
    cancelAnimationFrame(animationIdRef.value);
    animationIdRef.value = null;
  }
}

function cleanupWebGL() {
  stopRenderLoop();
  if (rendererRef.value?.__updatePlacement) {
    window.removeEventListener("resize", rendererRef.value.__updatePlacement);
  }
  if (rendererRef.value) {
    try {
      const canvas = rendererRef.value.gl?.canvas;
      const loseContextExt = rendererRef.value.gl?.getExtension("WEBGL_lose_context");
      if (loseContextExt) loseContextExt.loseContext();
      if (canvas?.parentNode) canvas.parentNode.removeChild(canvas);
    } catch (error) {
      console.warn("LightRays cleanup error:", error);
    }
  }
  rendererRef.value = null;
  uniformsRef.value = null;
  meshRef.value = null;
}

function refreshUniformsFromProps() {
  const u = uniformsRef.value;
  const renderer = rendererRef.value;
  const container = containerRef.value;
  if (!u || !renderer || !container) return;

  u.raysColor.value = hexToRgb(props.raysColor);
  u.raysSpeed.value = props.raysSpeed;
  u.lightSpread.value = props.lightSpread;
  u.rayLength.value = props.rayLength;
  u.pulsating.value = props.pulsating ? 1.0 : 0.0;
  u.fadeDistance.value = props.fadeDistance;
  u.saturation.value = props.saturation;
  u.mouseInfluence.value = props.mouseInfluence;
  u.noiseAmount.value = props.noiseAmount;
  u.distortion.value = props.distortion;

  const dpr = renderer.dpr || 1;
  const w = container.clientWidth * dpr;
  const h = container.clientHeight * dpr;
  const { anchor, dir } = getAnchorAndDir(props.raysOrigin, w, h);
  u.rayPos.value = anchor;
  u.rayDir.value = dir;
}

async function initWebGL() {
  const container = containerRef.value;
  if (!container || !isVisible.value) return;
  cleanupWebGL();

  await new Promise((resolve) => setTimeout(resolve, 10));
  if (!containerRef.value || !isVisible.value) return;

  const renderer = new Renderer({
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    alpha: true,
  });
  rendererRef.value = renderer;

  const gl = renderer.gl;
  gl.canvas.style.width = "100%";
  gl.canvas.style.height = "100%";
  while (containerRef.value.firstChild) {
    containerRef.value.removeChild(containerRef.value.firstChild);
  }
  containerRef.value.appendChild(gl.canvas);

  const vertex = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

  const fragment = `
precision highp float;
uniform float iTime;
uniform vec2  iResolution;
uniform vec2  rayPos;
uniform vec2  rayDir;
uniform vec3  raysColor;
uniform float raysSpeed;
uniform float lightSpread;
uniform float rayLength;
uniform float pulsating;
uniform float fadeDistance;
uniform float saturation;
uniform vec2  mousePos;
uniform float mouseInfluence;
uniform float noiseAmount;
uniform float distortion;
varying vec2 vUv;
float noise(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
}
float rayStrength(vec2 raySource, vec2 rayRefDirection, vec2 coord, float seedA, float seedB, float speed) {
  vec2 sourceToCoord = coord - raySource;
  vec2 dirNorm = normalize(sourceToCoord);
  float cosAngle = dot(dirNorm, rayRefDirection);
  float distortedAngle = cosAngle + distortion * sin(iTime * 2.0 + length(sourceToCoord) * 0.01) * 0.2;
  float spreadFactor = pow(max(distortedAngle, 0.0), 1.0 / max(lightSpread, 0.001));
  float distance = length(sourceToCoord);
  float maxDistance = iResolution.x * rayLength;
  float lengthFalloff = clamp((maxDistance - distance) / maxDistance, 0.0, 1.0);
  float fadeFalloff = clamp((iResolution.x * fadeDistance - distance) / (iResolution.x * fadeDistance), 0.5, 1.0);
  float pulse = pulsating > 0.5 ? (0.8 + 0.2 * sin(iTime * speed * 3.0)) : 1.0;
  float baseStrength = clamp(
    (0.45 + 0.15 * sin(distortedAngle * seedA + iTime * speed)) +
    (0.3 + 0.2 * cos(-distortedAngle * seedB + iTime * speed)),
    0.0, 1.0
  );
  return baseStrength * lengthFalloff * fadeFalloff * spreadFactor * pulse;
}
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 coord = vec2(fragCoord.x, iResolution.y - fragCoord.y);
  vec2 finalRayDir = rayDir;
  if (mouseInfluence > 0.0) {
    vec2 mouseScreenPos = mousePos * iResolution.xy;
    vec2 mouseDirection = normalize(mouseScreenPos - rayPos);
    finalRayDir = normalize(mix(rayDir, mouseDirection, mouseInfluence));
  }
  vec4 rays1 = vec4(1.0) * rayStrength(rayPos, finalRayDir, coord, 36.2214, 21.11349, 1.5 * raysSpeed);
  vec4 rays2 = vec4(1.0) * rayStrength(rayPos, finalRayDir, coord, 22.3991, 18.0234, 1.1 * raysSpeed);
  fragColor = rays1 * 0.5 + rays2 * 0.4;
  if (noiseAmount > 0.0) {
    float n = noise(coord * 0.01 + iTime * 0.1);
    fragColor.rgb *= (1.0 - noiseAmount + noiseAmount * n);
  }
  float brightness = 1.0 - (coord.y / iResolution.y);
  fragColor.x *= 0.1 + brightness * 0.8;
  fragColor.y *= 0.3 + brightness * 0.6;
  fragColor.z *= 0.5 + brightness * 0.5;
  if (saturation != 1.0) {
    float gray = dot(fragColor.rgb, vec3(0.299, 0.587, 0.114));
    fragColor.rgb = mix(vec3(gray), fragColor.rgb, saturation);
  }
  fragColor.rgb *= raysColor;
}
void main() {
  vec4 color;
  mainImage(color, gl_FragCoord.xy);
  gl_FragColor = color;
}`;

  const uniforms = {
    iTime: { value: 0 },
    iResolution: { value: [1, 1] },
    rayPos: { value: [0, 0] },
    rayDir: { value: [0, 1] },
    raysColor: { value: hexToRgb(props.raysColor) },
    raysSpeed: { value: props.raysSpeed },
    lightSpread: { value: props.lightSpread },
    rayLength: { value: props.rayLength },
    pulsating: { value: props.pulsating ? 1.0 : 0.0 },
    fadeDistance: { value: props.fadeDistance },
    saturation: { value: props.saturation },
    mousePos: { value: [0.5, 0.5] },
    mouseInfluence: { value: props.mouseInfluence },
    noiseAmount: { value: props.noiseAmount },
    distortion: { value: props.distortion },
  };
  uniformsRef.value = uniforms;

  const geometry = new Triangle(gl);
  const program = new Program(gl, { vertex, fragment, uniforms });
  const mesh = new Mesh(gl, { geometry, program });
  meshRef.value = mesh;

  const updatePlacement = () => {
    if (!containerRef.value || !rendererRef.value || !uniformsRef.value) return;
    rendererRef.value.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const wCSS = containerRef.value.clientWidth;
    const hCSS = containerRef.value.clientHeight;
    rendererRef.value.setSize(wCSS, hCSS);
    const dpr = rendererRef.value.dpr || 1;
    const w = wCSS * dpr;
    const h = hCSS * dpr;
    uniformsRef.value.iResolution.value = [w, h];
    const { anchor, dir } = getAnchorAndDir(props.raysOrigin, w, h);
    uniformsRef.value.rayPos.value = anchor;
    uniformsRef.value.rayDir.value = dir;
  };

  rendererRef.value.__updatePlacement = updatePlacement;
  window.addEventListener("resize", updatePlacement);
  updatePlacement();

  const loop = (t) => {
    if (!rendererRef.value || !uniformsRef.value || !meshRef.value || !isVisible.value) return;
    uniformsRef.value.iTime.value = t * 0.001;
    if (props.followMouse && props.mouseInfluence > 0.0) {
      const smoothing = 0.92;
      smoothMouseRef.value.x = smoothMouseRef.value.x * smoothing + mouseRef.value.x * (1 - smoothing);
      smoothMouseRef.value.y = smoothMouseRef.value.y * smoothing + mouseRef.value.y * (1 - smoothing);
      uniformsRef.value.mousePos.value = [smoothMouseRef.value.x, smoothMouseRef.value.y];
    }
    try {
      rendererRef.value.render({ scene: meshRef.value });
      animationIdRef.value = requestAnimationFrame(loop);
    } catch (error) {
      console.warn("LightRays WebGL render error:", error);
    }
  };
  animationIdRef.value = requestAnimationFrame(loop);
}

function onMouseMove(e) {
  if (!containerRef.value) return;
  const rect = containerRef.value.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;
  mouseRef.value = {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
  };
}

onMounted(() => {
  if (!containerRef.value) return;
  observerRef.value = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isVisible.value = !!entry?.isIntersecting;
      if (isVisible.value) {
        initWebGL();
      } else {
        stopRenderLoop();
      }
    },
    { threshold: 0.1 }
  );
  observerRef.value.observe(containerRef.value);
  if (props.followMouse) {
    window.addEventListener("mousemove", onMouseMove);
  }
});

watch(
  () => props.followMouse,
  (enabled) => {
    if (enabled) {
      window.addEventListener("mousemove", onMouseMove);
    } else {
      window.removeEventListener("mousemove", onMouseMove);
    }
  }
);

watch(
  () => [
    props.raysOrigin,
    props.raysColor,
    props.raysSpeed,
    props.lightSpread,
    props.rayLength,
    props.pulsating,
    props.fadeDistance,
    props.saturation,
    props.mouseInfluence,
    props.noiseAmount,
    props.distortion,
  ],
  () => {
    refreshUniformsFromProps();
  }
);

onBeforeUnmount(() => {
  window.removeEventListener("mousemove", onMouseMove);
  if (observerRef.value) {
    observerRef.value.disconnect();
    observerRef.value = null;
  }
  cleanupWebGL();
});
</script>

<style scoped>
.light-rays-container {
  width: 100%;
  height: 100%;
  position: relative;
  pointer-events: none;
  overflow: hidden;
}
</style>
