export function installInput(state) {
  state.start = () => {
    if (state.raf || !state.visible || !state.alive) return;
    state.last = performance.now();
    state.raf = requestAnimationFrame(state.frame);
  };
  state.localPoint = e => {
    const rect = state.container.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };
  state.onPointerDown = e => {
    if (e.button !== undefined && e.button > 0) return;
    state.skipIntro();
    const [x, y] = state.localPoint(e);
    state.pointer.down = true;
    state.pointer.id = e.pointerId;
    state.pointer.touch = e.pointerType === 'touch';
    state.pointer.startX = x;
    state.pointer.startY = y;
    state.pointer.x = x;
    state.pointer.y = y;
    state.pointer.startPos = state.pos;
    state.pointer.dragging = false;
    state.pointer.samples = [{
      x,
      t: performance.now()
    }];
    state.interactedAt = performance.now();
    if (Math.abs(state.vel) > 40) {
      state.goal = state.pos;
      state.vel = 0;
    }
    state.dirty = true;
    state.start();
  };
  state.onPointerMove = e => {
    const [x, y] = state.localPoint(e);
    state.pointer.x = x;
    state.pointer.y = y;
    state.pointer.over = true;
    if (state.pointer.down && e.pointerId === state.pointer.id) {
      const dx = x - state.pointer.startX;
      const dy = y - state.pointer.startY;
      const slop = state.pointer.touch ? 10 : 5;
      if (!state.pointer.dragging) {
        if (state.pointer.touch && Math.abs(dy) > slop && Math.abs(dy) > Math.abs(dx)) {
          state.pointer.down = false;
          return;
        }
        if (Math.abs(dx) > slop) {
          state.pointer.dragging = true;
          state.pointer.startX = x;
          state.pointer.startPos = state.pos;
          state.closeFocus();
          try {
            state.container.setPointerCapture(e.pointerId);
          } catch {
            state.pointer.dragging = true;
          }
          state.container.setAttribute('data-dragging', '');
        }
      }
      if (state.pointer.dragging) {
        state.pos = state.pointer.startPos - (x - state.pointer.startX);
        state.goal = state.pos;
        state.vel = 0;
        const now = performance.now();
        state.pointer.samples.push({
          x,
          t: now
        });
        while (state.pointer.samples.length > 2 && now - state.pointer.samples[0].t > 100) state.pointer.samples.shift();
      }
    }
    state.dirty = true;
    state.start();
  };
  state.onPointerUp = e => {
    if (!state.pointer.down || e.pointerId !== state.pointer.id) return;
    state.pointer.down = false;
    state.container.removeAttribute('data-dragging');
    const s = state.settingsRef.current;
    if (!s) return;
    const m = state.metrics(s);
    state.interactedAt = performance.now();
    if (state.pointer.dragging) {
      state.pointer.dragging = false;
      const now = performance.now();
      const first = state.pointer.samples[0];
      const lastSample = state.pointer.samples[state.pointer.samples.length - 1];
      let velocity = 0;
      if (first && lastSample && lastSample.t > first.t && now - lastSample.t < 70) {
        velocity = -((lastSample.x - first.x) / (lastSample.t - first.t)) * 1000;
      }
      state.vel = velocity;
      const landing = state.snapPoint(m, state.pos + velocity * 0.32);
      state.goal = landing;
      if (Math.abs(velocity) > 400 && Math.abs(landing - state.pos) < 1) state.step(m, velocity > 0 ? 1 : -1);
      state.mode = 'spring';
      state.start();
      return;
    }
    if (state.closeFocus()) return;
    const [x, y] = state.localPoint(e);
    const hit = state.instances.find(inst => x >= inst.x0 && x <= inst.x1 && y >= inst.y0 && y <= inst.y1);
    if (!hit) return;
    if (hit.index === state.activeIndex && Math.abs(state.goal - state.pos) < 2) {
      state.callbacksRef.current.onSelect?.(hit.index, state.itemsRef.current[hit.index]);
      if (s.focusOnClick) state.openFocus(hit.index);
    } else {
      const rel = (hit.x0 + hit.x1) / 2 - state.width / 2;
      state.goal = state.snapPoint(m, state.pos + rel);
      state.mode = 'spring';
      if (s.focusOnClick) state.focus.pending = hit.index;
      state.start();
    }
  };
  state.onPointerLeave = () => {
    state.pointer.over = false;
    state.dirty = true;
    state.start();
  };
  state.onPointerCancel = () => {
    state.pointer.down = false;
    state.pointer.dragging = false;
    state.container.removeAttribute('data-dragging');
    const s = state.settingsRef.current;
    if (!s) return;
    state.goal = state.snapPoint(state.metrics(s), state.pos);
    state.mode = 'spring';
    state.start();
  };
}
