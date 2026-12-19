export function installEvents(state) {
  state.onWheel = e => {
    const s = state.settingsRef.current;
    if (!s || e.ctrlKey) return;
    let dx = e.deltaX;
    let dy = e.deltaY;
    if (e.shiftKey && Math.abs(dx) < Math.abs(dy)) {
      dx = dy;
      dy = 0;
    }
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? state.height : 1;
    const horizontal = Math.abs(dx) > Math.abs(dy);
    if (!horizontal && !s.captureWheel) return;
    e.preventDefault();
    state.skipIntro();
    state.interactedAt = performance.now();
    if (state.closeFocus()) return;
    const delta = Math.max(-120, Math.min(120, (horizontal ? dx : dy) * unit));
    state.goal += delta * 1.25;
    state.mode = 'wheel';
    state.wheelAt = performance.now();
    state.start();
  };
  state.onKeyDown = e => {
    const s = state.settingsRef.current;
    if (!s) return;
    const m = state.metrics(s);
    if (e.key === 'ArrowRight' || (s.captureWheel && e.key === 'ArrowDown')) {
      e.preventDefault();
      state.skipIntro();
      state.closeFocus();
      state.interactedAt = performance.now();
      state.step(m, 1);
    } else if (e.key === 'ArrowLeft' || (s.captureWheel && e.key === 'ArrowUp')) {
      e.preventDefault();
      state.skipIntro();
      state.closeFocus();
      state.interactedAt = performance.now();
      state.step(m, -1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      state.closeFocus();
      state.goTo(m, 0);
    } else if (e.key === 'End') {
      e.preventDefault();
      state.closeFocus();
      state.goTo(m, state.slots.length - 1);
    } else if (e.key === 'Escape') {
      if (state.closeFocus()) e.preventDefault();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (state.closeFocus() || state.activeIndex < 0) return;
      state.callbacksRef.current.onSelect?.(state.activeIndex, state.itemsRef.current[state.activeIndex]);
      if (s.focusOnClick) state.openFocus(state.activeIndex);
    }
  };
}
