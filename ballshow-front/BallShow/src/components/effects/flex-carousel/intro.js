import {
  INTRO_DURATION,
  clamp01,
  easeOut,
  easeOutQuint,
  easeInOut
} from './core/settings';
export function installIntro(state) {
  state.openFocus = index => {
    state.focus.index = index;
    state.focus.pending = -1;
    state.focus.target = 1;
    state.setFocusOpen(true);
    state.dirty = true;
    state.start();
  };
  state.closeFocus = () => {
    state.focus.pending = -1;
    if (state.focus.target === 0) return false;
    state.focus.target = 0;
    state.setFocusOpen(false);
    state.dirty = true;
    state.start();
    return true;
  };
  state.skipIntro = () => {
    if (state.introState.running) state.introState.t = 1;
  };
  state.introEffects = () => {
    const t = state.introState.running ? state.introState.t : state.introState.done ? 1 : 0;
    const e = {
      sceneAlpha: 1,
      strength: 1,
      card: null
    };
    if (!state.introState.done && !state.introState.running) {
      e.sceneAlpha = 0;
      e.strength = 0;
      return e;
    }
    if (t >= 1) return e;
    const kind = state.introState.kind;
    if (kind === 'rise') {
      e.strength = easeInOut((t - 0.3) / 0.65);
      e.card = rel => {
        const delay = Math.min(Math.abs(rel) / (state.width * 0.6), 1) * 0.34;
        const local = clamp01((t - delay) / 0.6);
        return {
          alpha: clamp01(local * 4),
          x: 0,
          y: (1 - easeOutQuint(local)) * state.height * 0.62,
          scale: 0.5 + 0.5 * easeInOut((local - 0.18) / 0.82)
        };
      };
    } else if (kind === 'bloom') {
      e.strength = easeInOut((t - 0.2) / 0.8);
      e.card = rel => {
        const delay = Math.min(Math.abs(rel) / (state.width * 0.6), 1) * 0.25;
        const local = easeOut((t - delay) / 0.55);
        return {
          alpha: local,
          x: 0,
          y: 0,
          scale: 0.92 + 0.08 * local
        };
      };
    } else if (kind === 'spin') {
      e.sceneAlpha = easeOut(t / 0.25);
      e.strength = easeOut((t - 0.55) / 0.45);
    } else if (kind === 'deal') {
      e.strength = easeOut((t - 0.45) / 0.5);
      e.card = rel => {
        const spread = Math.min(Math.abs(rel) / (state.width * 0.6), 1) * 0.3;
        const local = easeOut((t - 0.12 - spread) / 0.5);
        return {
          alpha: easeOut((t - spread) / 0.12),
          x: -rel * (1 - local),
          y: 0,
          scale: 1
        };
      };
    } else {
      e.sceneAlpha = easeOut(t);
      e.strength = easeOut(t);
    }
    return e;
  };
  state.beginIntro = (s, m) => {
    const kind = state.reducedMotion && s.intro !== 'none' ? 'fade' : s.intro;
    state.introState.kind = INTRO_DURATION[kind] ? kind : 'none';
    state.introState.running = state.introState.kind !== 'none';
    state.introState.done = !state.introState.running;
    state.introState.t = 0;
    if (state.introState.done) state.setRevealed(true);
    if (state.introState.kind === 'spin') {
      const distance = m.loop * 1.6 + state.width;
      state.pos = state.goal + distance;
      state.vel = -distance * 3;
      state.mode = 'spring';
    }
  };
}
