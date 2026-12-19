import {
  FIT_ASPECT,
  wrap
} from './core/settings';
export function installLayout(state) {
  state.metrics = s => {
    const cardH = Math.max(24, s.cardHeight * state.height);
    const fixed = FIT_ASPECT[s.fit];
    const widths = state.slots.map(slot => (fixed || slot.aspect) * cardH);
    const centers = [];
    let cursor = 0;
    for (let i = 0; i < widths.length; i++) {
      centers.push(cursor + widths[i] / 2);
      cursor += widths[i] + s.gap;
    }
    return {
      cardH,
      widths,
      centers,
      gap: s.gap,
      loop: Math.max(cursor, 1)
    };
  };
  state.nearest = (m, at) => {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < m.centers.length; i++) {
      const dist = Math.abs(wrap(m.centers[i] - at, m.loop));
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  };
  state.snapPoint = (m, at) => {
    const i = state.nearest(m, at);
    return at + wrap(m.centers[i] - at, m.loop);
  };
  state.remap = (from, to, at) => {
    const i = state.nearest(from, at);
    const offset = wrap(at - from.centers[i], from.loop);
    const cycles = Math.round((at - offset - from.centers[i]) / from.loop);
    return cycles * to.loop + to.centers[i] + offset * (to.widths[i] / from.widths[i]);
  };
  state.step = (m, delta) => {
    let at = state.snapPoint(m, state.goal);
    let index = state.nearest(m, at);
    const n = m.centers.length;
    for (let k = 0; k < Math.abs(delta); k++) {
      const next = (index + (delta > 0 ? 1 : n - 1)) % n;
      const distance =
        delta > 0 ?
        m.widths[index] / 2 + m.gap + m.widths[next] / 2 :
        -(m.widths[next] / 2 + m.gap + m.widths[index] / 2);
      at += distance;
      index = next;
    }
    state.goal = at;
    state.mode = 'spring';
    state.dirty = true;
    state.start();
  };
  state.goTo = (m, index) => {
    const i = ((index % m.centers.length) + m.centers.length) % m.centers.length;
    state.goal = state.goal + wrap(m.centers[i] - state.goal, m.loop);
    state.mode = 'spring';
    state.dirty = true;
    state.start();
  };
}
