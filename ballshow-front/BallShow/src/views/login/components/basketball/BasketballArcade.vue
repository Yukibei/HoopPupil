<template>
  <div class="arcade-court">
    <div class="arcade-hud">
      <SplitFlapScore :score="made" />
      <p v-if="asset !== 'ready'" class="arcade-message" role="status">
        {{ asset === 'loading' ? '正在载入篮球…' : '3D 篮球未能载入，请点击右上角篮球重试。' }}
      </p>
    </div>
    <svg ref="court" class="arcade-scene" :viewBox="`${COURT.left} ${COURT.top} ${COURT.width} ${COURT.height}`" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="arcade-wood" x2="0%" y2="100%">
          <stop stop-color="#e4c8a4" />
          <stop offset="1" stop-color="#bd9266" />
        </linearGradient>
        <pattern id="arcade-planks" width="54" height="48" patternUnits="userSpaceOnUse">
          <path d="M0 0v48m27-48v48" fill="none" stroke="#936b49" stroke-opacity=".23" />
        </pattern>
      </defs>
      <g aria-hidden="true">
        <rect x="-2000" :y="COURT.floor" width="4848" height="130" fill="url(#arcade-wood)" />
        <rect x="-2000" :y="COURT.floor" width="4848" height="130" fill="url(#arcade-planks)" />
        <path :d="`M-2000 ${COURT.floor}H2848`" stroke="#a47753" stroke-opacity=".5" />
        <polyline :points="`781 ${COURT.floor} 781 209 750 209`" fill="none" stroke="#1d2a2b" stroke-width="9" />
        <g ref="board" class="arcade-board">
          <path d="M755 226v-60" fill="none" stroke="#cccece" stroke-width="4" />
          <path :d="`M${COURT.boardX} ${COURT.boardTop}V${COURT.boardBottom}`" fill="none" stroke="#f4f4f4" stroke-width="9" />
        </g>
        <g ref="net" class="arcade-net">
          <path d="M699,266.57l-19.71-55.48a.63.63,0,0,0-1.21.33l9.86,55.49c.12.66,1,.52,1.21,0l19.71-55.49c.27-.76-.94-1.09-1.21-.33l-19.71,55.48h1.21l-9.86-55.48-1.21.33,19.72,55.49c.26.75,1.47.43,1.2-.34Z" fill="#ffe0d9"/>
          <path d="M708.84,266.91l19.71-55.49-1.2-.33-9.86,55.48h1.21L699,211.09c-.18-.53-1.09-.66-1.2,0l-9.86,55.48,1.23.17V211.25l-1.23.17,19.71,55.49c.27.75,1.48.43,1.21-.34l-19.71-55.48a.63.63,0,0,0-1.23.16v55.49c0,.68,1.1.88,1.23.17L699,211.42h-1.2l19.71,55.49c.19.52,1.09.66,1.21,0l9.85-55.49a.62.62,0,0,0-1.2-.33l-19.72,55.48c-.27.76.94,1.09,1.21.34Z" fill="#ffe0d9"/>
          <path d="M707.63,211.42l19.72,55.49a.63.63,0,0,0,1.23-.17V211.25a.63.63,0,0,0-1.25,0v55.49l1.22-.17-19.71-55.48c-.27-.76-1.48-.43-1.21.33Z" fill="#ffe0d9"/>
          <path d="M699,266.91l19.72-55.49h-1.21l9.86,55.49c.14.79,1.34.45,1.2-.34l-9.85-55.48c-.12-.66-1-.53-1.21,0l-19.71,55.48c-.27.76.93,1.09,1.2.34Z" fill="#ffe0d9"/>
        </g>
        <ellipse v-if="asset === 'ready'" :cx="ball.x" :cy="COURT.floor" :rx="shadowSize" ry="4" fill="#50321f" :opacity="shadowOpacity" />
      </g>
      <foreignObject :x="ball.x - HIT_SIZE / 2" :y="ball.y - HIT_SIZE / 2" :width="HIT_SIZE" :height="HIT_SIZE">
        <button
          v-show="asset === 'ready'" type="button" class="arcade-ball"
          :class="{ 'arcade-ball--held': held }"
          aria-label="拖动篮球，甩动后松手出球。键盘方向键移动，空格抛球，回车放手。"
          @pointerdown="grabBall" @pointermove="dragBall" @pointerup="throwBall"
          @pointercancel="cancelPointer" @lostpointercapture="cancelPointer"
          @keydown="handleKey"
        >
          <canvas :key="canvasVersion" ref="canvas" :style="{ width: `${MODEL_SIZE}px`, height: `${MODEL_SIZE}px` }" aria-hidden="true" />
        </button>
      </foreignObject>
      <path ref="rim" class="arcade-rim" :d="`M${COURT.rimLeft} ${COURT.rimY}H${COURT.rimRight}`" stroke="#d83205" stroke-width="6" stroke-linecap="round" aria-hidden="true" />
    </svg>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import SplitFlapScore from "./SplitFlapScore.vue";
import type { BasketballScene } from "./scene";
import { BALL_RADIUS, COURT, REST_X, REST_Y, clampToCourt, isMoving, launchBall, stepFlight } from "./arcadeFlight";
import type { CourtPoint, Flight, HoopContact } from "./arcadeFlight";
import { playHoopContact, playNetSwish, stopHoopMotion } from "./arcadeHoopMotion";

interface DragSample extends CourtPoint {
  time: number;
}

interface BallGrab {
  id: number;
  target: HTMLButtonElement;
  offset: CourtPoint;
  destination: CourtPoint;
  samples: DragSample[];
}

const HIT_SIZE = 100;
const MODEL_SIZE = BALL_RADIUS * 2.16;
const THROW_WINDOW_MS = 115;
const START_TURN = 0.5;
const START_TILT = -0.22;
const STILL = { x: 0, y: 0 };
const court = ref<SVGSVGElement | null>(null);
const board = ref<SVGGElement | null>(null);
const rim = ref<SVGPathElement | null>(null);
const net = ref<SVGGElement | null>(null);
const hoop = () => ({ board: board.value, rim: rim.value, net: net.value });
const canvas = ref<HTMLCanvasElement | null>(null);
const canvasVersion = ref(0);
const asset = ref<"loading" | "ready" | "error">("loading");
const held = ref(false);
const ball = ref({ x: REST_X, y: REST_Y });
const made = ref(0);
const elevation = computed(() => Math.max(0, REST_Y - ball.value.y));
const shadowSize = computed(() => Math.max(8, BALL_RADIUS * (1 - elevation.value / 400)));
const shadowOpacity = computed(() => Math.max(0.08, 0.28 - elevation.value / 1000));

let scene: BasketballScene | undefined;
let disposed = false;
let frame = 0;
let lastFrame = 0;
let turn = START_TURN;
let tilt = START_TILT;
let flight: Flight | undefined;
let grab: BallGrab | undefined;

async function loadBall() {
  const surface = canvas.value;
  if (!surface) return;
  asset.value = "loading";
  try {
    const { createBasketballScene } = await import("./scene");
    if (disposed) return;
    const loaded = await createBasketballScene(surface);
    if (disposed) { loaded.dispose(); return; }
    scene = loaded;
    scene.render(turn, tilt);
    asset.value = "ready";
  } catch (error) {
    if (disposed) return;
    scene?.dispose();
    scene = undefined;
    console.error("投篮挑战的 3D 篮球加载失败", error);
    asset.value = "error";
  }
}

function renderBall({ x, y }: CourtPoint) {
  ball.value = { x, y };
  scene?.render(turn, tilt);
}

function stopFlight() {
  cancelAnimationFrame(frame);
  frame = 0;
  flight = undefined;
}

async function reset() {
  releaseGrab();
  stopFlight();
  stopHoopMotion(hoop());
  turn = START_TURN;
  tilt = START_TILT;
  renderBall({ x: REST_X, y: REST_Y });
  made.value = 0;
  if (asset.value !== "error") return;
  asset.value = "loading";
  canvasVersion.value += 1;
  await nextTick();
  if (!disposed) await loadBall();
}

function flightFrame(now: number) {
  if (!flight) return;
  const seconds = Math.max(0, Math.min(0.05, (now - lastFrame) / 1000));
  lastFrame = now;
  const alreadyScored = flight.scored;
  const steps = Math.max(1, Math.ceil(seconds * 240));
  let impact: HoopContact | undefined;
  for (let step = 0; step < steps && isMoving(flight); step += 1) {
    const contact = stepFlight(flight, seconds / steps);
    if (contact && (!impact || contact.speed > impact.speed)) impact = contact;
  }
  if (impact) playHoopContact(hoop(), impact);
  if (flight.scored && !alreadyScored) {
    made.value = (made.value + 1) % 100;
    playNetSwish(hoop(), flight.vx);
  }
  turn += seconds * (flight.vx / 90);
  tilt -= seconds * Math.max(-18, Math.min(18, flight.vx / BALL_RADIUS));
  renderBall(flight);
  if (isMoving(flight)) frame = requestAnimationFrame(flightFrame);
  else stopFlight();
}

function releaseBall(velocity: CourtPoint) {
  stopFlight();
  flight = launchBall(ball.value, velocity);
  lastFrame = performance.now();
  frame = requestAnimationFrame(flightFrame);
}

function toCourtPoint(event: PointerEvent): CourtPoint | undefined {
  const matrix = court.value?.getScreenCTM();
  if (!matrix) return;
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
}

function followGrab(now: number) {
  if (!grab) return;
  const blend = 1 - Math.exp(-Math.max(0, now - lastFrame) / 24);
  lastFrame = now;
  const x = (grab.destination.x - ball.value.x) * blend;
  const y = (grab.destination.y - ball.value.y) * blend;
  if (Math.abs(x) + Math.abs(y) > 0.01) {
    tilt -= x / (BALL_RADIUS * 2.5);
    turn -= y / (BALL_RADIUS * 6);
    renderBall({ x: ball.value.x + x, y: ball.value.y + y });
  }
  frame = requestAnimationFrame(followGrab);
}

function grabBall(event: PointerEvent) {
  if (grab || event.button !== 0 || !event.isPrimary || asset.value !== "ready") return;
  const point = toCourtPoint(event);
  if (!point) return;
  const target = event.currentTarget as HTMLButtonElement;
  target.setPointerCapture(event.pointerId);
  stopFlight();
  grab = {
    id: event.pointerId,
    target,
    offset: { x: ball.value.x - point.x, y: ball.value.y - point.y },
    destination: ball.value,
    samples: [{ x: point.x, y: point.y, time: event.timeStamp }],
  };
  held.value = true;
  lastFrame = performance.now();
  frame = requestAnimationFrame(followGrab);
}

function dragBall(event: PointerEvent) {
  if (!grab || grab.id !== event.pointerId) return;
  const point = toCourtPoint(event);
  if (!point) return;
  grab.destination = clampToCourt({ x: point.x + grab.offset.x, y: point.y + grab.offset.y });
  const time = event.timeStamp;
  grab.samples = grab.samples.filter((sample) => time - sample.time <= THROW_WINDOW_MS);
  grab.samples.push({ x: point.x, y: point.y, time });
}

function releaseGrab() {
  if (!grab) return;
  const { target, id } = grab;
  grab = undefined;
  held.value = false;
  if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
}

function throwBall(event: PointerEvent) {
  if (!grab || grab.id !== event.pointerId) return;
  dragBall(event);
  const first = grab.samples[0];
  const last = grab.samples[grab.samples.length - 1];
  const seconds = Math.max(0.016, (last.time - first.time) / 1000);
  const gain = 0.9 / seconds;
  const velocity = { x: (last.x - first.x) * gain, y: (last.y - first.y) * gain };
  releaseGrab();
  releaseBall(velocity);
}

function dropGrab() {
  if (!grab) return;
  releaseGrab();
  releaseBall(STILL);
}

function cancelPointer(event: PointerEvent) {
  if (event.pointerId === grab?.id) dropGrab();
}

function handleKey(event: KeyboardEvent) {
  if (grab) return;
  if (event.code === "Space" || event.code === "Enter") {
    event.preventDefault();
    if (!event.repeat) releaseBall(event.code === "Space" ? { x: 480, y: -850 } : STILL);
    return;
  }
  const stride = 18;
  const x = event.code === "ArrowLeft" ? -stride : event.code === "ArrowRight" ? stride : 0;
  const y = event.code === "ArrowUp" ? -stride : event.code === "ArrowDown" ? stride : 0;
  if (!x && !y) return;
  event.preventDefault();
  stopFlight();
  renderBall(clampToCourt({ x: ball.value.x + x, y: ball.value.y + y }));
}

onMounted(() => {
  window.addEventListener("blur", dropGrab);
  void loadBall();
});
onBeforeUnmount(() => {
  disposed = true;
  window.removeEventListener("blur", dropGrab);
  releaseGrab();
  stopFlight();
  stopHoopMotion(hoop());
  scene?.dispose();
});

defineExpose({ reset });
</script>

<style scoped src="./arcadeCourt.css"></style>
