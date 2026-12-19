// Adapted from React Bits FlexCarousel © 2026 David Haz. License: ./LICENSE.
import { installDraw } from './draw';
import { Renderer, Program, Mesh, Triangle, Plane, Texture, RenderTarget } from 'ogl';
import { cardVertex, cardFragment, lensVertex, lensFragment } from './core/shaders';
import { installAssets } from './assets';
import { installLayout } from './layout';
import { installIntro } from './intro';
import { installRender } from './render';
import { installInput } from './interaction/input';
import { installEvents } from './interaction/events';
export function mountFlexCarousel(options) {
  const state = {
    ...options
  };
  state.renderer = new Renderer({
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false
  });
  state.gl = state.renderer.gl;
  if (!state.renderer.isWebgl2) {
    state.gl.getExtension('WEBGL_lose_context')?.loseContext();
    return () => {};
  }
  state.gl.clearColor(0, 0, 0, 0);
  state.canvas = state.gl.canvas;
  state.canvas.style.display = 'block';
  state.canvas.style.width = '100%';
  state.canvas.style.height = '100%';
  state.canvas.setAttribute('aria-hidden', 'true');
  state.container.prepend(state.canvas);
  state.cardProgram = new Program(state.gl, {
    vertex: cardVertex,
    fragment: cardFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tMap: { value: new Texture(state.gl) },
      uRect: { value: [0, 0, 1, 1] },
      uResolution: { value: [1, 1] },
      uSize: { value: [1, 1] },
      uImage: { value: [1, 1] },
      uRadius: { value: 16 },
      uAlpha: { value: 1 },
      uReady: { value: 0 },
      uShift: { value: 0 },
      uDpr: { value: 1 },
      uPlaceholder: { value: [0.5, 0.5, 0.5] }
    }
  });
  state.cardProgram.setBlendFunc(state.gl.ONE, state.gl.ONE_MINUS_SRC_ALPHA);
  state.cardMesh = new Mesh(state.gl, {
    geometry: new Plane(state.gl),
    program: state.cardProgram
  });
  state.target = new RenderTarget(state.gl, {
    width: 2,
    height: 2,
    depth: false,
    minFilter: state.gl.LINEAR_MIPMAP_LINEAR,
    magFilter: state.gl.LINEAR
  });
  state.lensUniforms = {
    tScene: { value: state.target.texture },
    uResolution: { value: [1, 1] },
    uDpr: { value: 1 },
    uCenter: { value: [0, 0] },
    uHalf: { value: [1, 1] },
    uAngle: { value: 0 },
    uExponent: { value: 2 },
    uInner: { value: 60 },
    uOuter: { value: 80 },
    uFlow: { value: 0 },
    uCurl: { value: 0 },
    uDispersion: { value: 0 },
    uStrength: { value: 0 },
    uSceneAlpha: { value: 0 }
  };
  state.lensMesh = new Mesh(state.gl, {
    geometry: new Triangle(state.gl),
    program: new Program(state.gl, {
      vertex: lensVertex,
      fragment: lensFragment,
      uniforms: state.lensUniforms,
      depthTest: false,
      depthWrite: false
    })
  });
  state.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  state.anisotropy = state.renderer.getExtension('EXT_texture_filter_anisotropic') ? 8 : 0;
  state.slots = [];
  state.width = 1;
  state.height = 1;
  state.pos = 0;
  state.vel = 0;
  state.goal = 0;
  state.mode = 'spring';
  state.wheelAt = 0;
  state.raf = 0;
  state.last = performance.now();
  state.visible = false;
  state.alive = true;
  state.dirty = true;
  state.activeIndex = -1;
  state.interactedAt = -Infinity;
  state.autoplayAt = performance.now();
  state.hasFocus = false;
  state.deform = 0;
  state.deformVel = 0;
  state.layout = null;
  state.resnap = false;
  state.hover = '';
  state.lift = 1;
  state.energy = 0;
  state.lastPos = 0;
  state.lens = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    ready: false
  };
  state.pointer = {
    x: 0,
    y: 0,
    over: false,
    down: false,
    id: -1,
    startX: 0,
    startY: 0,
    startPos: 0,
    dragging: false,
    touch: false,
    samples: []
  };
  state.introState = {
    kind: 'none',
    t: 0,
    running: false,
    done: false,
    readyAt: 0
  };
  state.focus = {
    index: -1,
    pending: -1,
    t: 0,
    v: 0,
    target: 0
  };
  state.instances = [];
  installAssets(state);
  installLayout(state);
  installIntro(state);
  installDraw(state);
  installRender(state);
  installInput(state);
  installEvents(state);
  state.onFocus = () => {
    state.hasFocus = true;
  };
  state.onBlur = () => {
    state.hasFocus = false;
  };
  state.onVisibility = () => {
    if (!document.hidden) state.start();
  };
  state.container.addEventListener('pointerdown', state.onPointerDown);
  state.container.addEventListener('pointermove', state.onPointerMove);
  state.container.addEventListener('pointerup', state.onPointerUp);
  state.container.addEventListener('pointerleave', state.onPointerLeave);
  state.container.addEventListener('pointercancel', state.onPointerCancel);
  state.container.addEventListener('wheel', state.onWheel, {
    passive: false
  });
  state.container.addEventListener('keydown', state.onKeyDown);
  state.container.addEventListener('focus', state.onFocus);
  state.container.addEventListener('blur', state.onBlur);
  document.addEventListener('visibilitychange', state.onVisibility);
  state.resizeObserver = new ResizeObserver(state.resize);
  state.resizeObserver.observe(state.container);
  state.intersectionObserver = new IntersectionObserver(([entry]) => {
    state.visible = entry.isIntersecting;
    state.start();
  });
  state.intersectionObserver.observe(state.container);
  state.engineRef.current = {
    wake: () => {
      state.dirty = true;
      state.start();
    },
    setItems: state.setItems
  };
  state.resize();
  state.setItems(state.itemsRef.current);
  return () => {
    state.alive = false;
    state.visible = false;
    state.engineRef.current = null;
    cancelAnimationFrame(state.raf);
    state.resizeObserver.disconnect();
    state.intersectionObserver.disconnect();
    state.container.removeEventListener('pointerdown', state.onPointerDown);
    state.container.removeEventListener('pointermove', state.onPointerMove);
    state.container.removeEventListener('pointerup', state.onPointerUp);
    state.container.removeEventListener('pointerleave', state.onPointerLeave);
    state.container.removeEventListener('pointercancel', state.onPointerCancel);
    state.container.removeEventListener('wheel', state.onWheel);
    state.container.removeEventListener('keydown', state.onKeyDown);
    state.container.removeEventListener('focus', state.onFocus);
    state.container.removeEventListener('blur', state.onBlur);
    document.removeEventListener('visibilitychange', state.onVisibility);
    state.slots.forEach(slot => slot.dispose());
    state.slots = [];
    state.gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (state.canvas.parentNode) state.canvas.parentNode.removeChild(state.canvas);
  };
}
