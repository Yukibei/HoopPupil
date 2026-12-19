import {
  PIXEL_BUDGET,
  INTRO_DURATION,
  clamp01,
  easeInOut
} from './core/settings';
export function installRender(state) {
  state.resize = () => {
    state.width = Math.max(1, state.container.clientWidth);
    state.height = Math.max(1, state.container.clientHeight);
    state.renderer.dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (state.width * state.height)));
    state.renderer.setSize(state.width, state.height);
    state.target.setSize(Math.max(2, Math.round(state.width * state.renderer.dpr)), Math.max(2, Math.round(state.height * state.renderer.dpr)));
    state.lensUniforms.tScene.value = state.target.texture;
    state.dirty = true;
    state.start();
  };
  state.frame = now => {
    state.raf = 0;
    if (!state.alive) return;
    const s = state.settingsRef.current;
    const dt = Math.min(0.05, Math.max(0.001, (now - state.last) / 1000));
    state.last = now;
    if (!s || !state.slots.length) {
      return;
    }
    const m = state.metrics(s);
    const n = state.slots.length;
    let animating = false;
    if (state.resnap) {
      state.goal = state.snapPoint(m, state.goal);
      state.pos = state.goal;
      state.vel = 0;
      state.resnap = false;
    } else if (state.layout && state.layout.loop !== m.loop) {
      state.pos = state.remap(state.layout, m, state.pos);
      state.goal = state.remap(state.layout, m, state.goal);
      state.pointer.startPos = state.pos + (state.pointer.x - state.pointer.startX);
      animating = true;
    }
    state.layout = m;
    if (state.reducedMotion) {
      state.pos = state.goal;
      state.vel = 0;
      state.focus.t = state.focus.target;
      state.focus.v = 0;
    }
    if (!state.introState.running && !state.introState.done) {
      const allSettled = state.slots.every(slot => slot.loaded || slot.failed);
      if (allSettled || now - state.introState.readyAt > 3500) {
        state.goal = state.snapPoint(m, state.goal);
        state.pos = state.goal;
        state.beginIntro(s, m);
      }
    }
    if (state.introState.running) {
      state.introState.t = Math.min(1, state.introState.t + dt / (INTRO_DURATION[state.introState.kind] || 1));
      if (state.introState.t >= 1) {
        state.introState.running = false;
        state.introState.done = true;
        state.setRevealed(true);
      }
      animating = true;
    }
    if (state.mode === 'wheel' && now - state.wheelAt > 150) {
      state.goal = state.snapPoint(m, state.goal);
      state.mode = 'spring';
    }
    if (!state.pointer.dragging) {
      const spinning = state.introState.running && state.introState.kind === 'spin';
      const stiffness = spinning ? 9 : state.mode === 'wheel' ? 80 : 55;
      const damping = 2 * Math.sqrt(stiffness);
      const steps = Math.ceil(dt / (1 / 240));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        const acc = stiffness * (state.goal - state.pos) - damping * state.vel;
        state.vel += acc * h;
        state.pos += state.vel * h;
      }
      if (Math.abs(state.goal - state.pos) < 0.05 && Math.abs(state.vel) < 0.5) {
        state.pos = state.goal;
        state.vel = 0;
      } else {
        animating = true;
      }
    } else {
      animating = true;
    }
    if (Math.abs(state.pos) > m.loop * 8) {
      const shift = Math.round(state.pos / m.loop) * m.loop;
      state.pos -= shift;
      state.goal -= shift;
      state.pointer.startPos -= shift;
    }
    const current = state.nearest(m, state.pos);
    if (current !== state.activeIndex) {
      state.activeIndex = current;
      state.setActive(current);
      state.callbacksRef.current.onChange?.(current, state.itemsRef.current[current]);
    }
    if (state.focus.pending >= 0 && state.mode === 'spring' && Math.abs(state.goal - state.pos) < 1.5 && Math.abs(state.vel) < 30) {
      if (current === state.focus.pending) state.openFocus(current);
      else state.focus.pending = -1;
    }
    if (
      s.autoplay &&
      !state.reducedMotion &&
      state.introState.done &&
      state.focus.target === 0 &&
      state.focus.t < 0.01 &&
      !state.pointer.over &&
      !state.pointer.down &&
      !state.hasFocus &&
      state.mode === 'spring' &&
      Math.abs(state.goal - state.pos) < 1 &&
      now - state.interactedAt > 3000 &&
      now - state.autoplayAt > s.interval * 1000
    ) {
      state.autoplayAt = now;
      state.step(m, 1);
    }
    if (s.autoplay && !state.reducedMotion) animating = true;
    const travel = Math.abs(state.pos - state.lastPos) / dt;
    state.lastPos = state.pos;
    const energyTarget = state.reducedMotion ? 0 : Math.min(travel / 2600, 1);
    state.energy += (energyTarget - state.energy) * (1 - Math.exp(-dt / (energyTarget > state.energy ? 0.07 : 0.35)));
    if (state.energy > 0.001) animating = true;
    const liquidAmount = state.reducedMotion ? 0 : s.liquid;
    const push = Math.max(-1, Math.min(1, state.vel / 2200));
    const deformStiffness = 120;
    const deformDamping = 2 * Math.sqrt(deformStiffness) * 0.32;
    state.deformVel += (deformStiffness * (push - state.deform) - deformDamping * state.deformVel) * dt;
    state.deform += state.deformVel * dt;
    if (Math.abs(state.deform) > 0.0005 || Math.abs(state.deformVel) > 0.005) animating = true;
    const focusStiffness = 64;
    state.focus.v += (focusStiffness * (state.focus.target - state.focus.t) - 2 * Math.sqrt(focusStiffness) * state.focus.v) * dt;
    state.focus.t += state.focus.v * dt;
    if (Math.abs(state.focus.target - state.focus.t) < 0.0005 && Math.abs(state.focus.v) < 0.001) {
      state.focus.t = state.focus.target;
      state.focus.v = 0;
    } else {
      animating = true;
    }
    const focusAmount = clamp01(state.focus.t);
    const focusEase = easeInOut(focusAmount);
    const focusW = state.focus.index >= 0 && state.focus.index < n ? m.widths[state.focus.index] : m.cardH;
    const focusScale = Math.max(1, Math.min(1.3, (state.height * 0.84) / m.cardH, (state.width * 0.92) / focusW));
    const nextLift = 1 + (focusScale - 1) * focusEase;
    if (Math.abs(nextLift - state.lift) > 0.0005) {
      state.lift = nextLift;
      state.container.style.setProperty('--flex-carousel-lift', state.lift.toFixed(4));
    }
    animating = state.drawFrame({
      s,
      m,
      n,
      dt,
      focusAmount,
      focusEase,
      focusScale,
      liquidAmount,
      animating
    });
    let nextHover = '';
    if (state.pointer.over && !state.pointer.dragging && state.introState.done && s.focusOnClick) {
      const hit = state.instances.find(
        inst => state.pointer.x >= inst.x0 && state.pointer.x <= inst.x1 && state.pointer.y >= inst.y0 && state.pointer.y <= inst.y1
      );
      if (state.focus.target > 0) nextHover = 'close';
      else if (hit) nextHover = 'open';
    }
    if (nextHover !== state.hover) {
      state.hover = nextHover;
      if (state.hover) state.container.setAttribute('data-hover', state.hover);
      else state.container.removeAttribute('data-hover');
    }
    if (state.visible && !document.hidden && (animating || !state.introState.done || state.dirty || state.pointer.down)) state.raf = requestAnimationFrame(state.frame);
  };
}
