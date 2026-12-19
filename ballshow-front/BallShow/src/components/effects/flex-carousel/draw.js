import {
  clamp01,
  wrap,
  easeInOut
} from './core/settings';
export function installDraw(state) {
  state.drawFrame = ({
    s,
    m,
    n,
    dt,
    focusAmount,
    focusEase,
    focusScale,
    liquidAmount,
    animating
  }) => {
    const effects = state.introEffects();
    const homeX = state.width / 2;
    const homeY = state.height / 2;
    const follow = s.followCursor && state.pointer.over && !state.pointer.dragging && !state.pointer.touch && state.focus.target === 0;
    const aimX = follow ? state.pointer.x : homeX;
    const aimY = follow ? state.pointer.y : homeY;
    if (!state.lens.ready) {
      state.lens.x = homeX;
      state.lens.y = homeY;
      state.lens.ready = true;
    }
    const lensK = 110;
    const lensC = 2 * Math.sqrt(lensK) * 0.8;
    state.lens.vx += (lensK * (aimX - state.lens.x) - lensC * state.lens.vx) * dt;
    state.lens.vy += (lensK * (aimY - state.lens.y) - lensC * state.lens.vy) * dt;
    state.lens.x += state.lens.vx * dt;
    state.lens.y += state.lens.vy * dt;
    if (Math.abs(aimX - state.lens.x) + Math.abs(aimY - state.lens.y) > 0.2 || Math.abs(state.lens.vx) + Math.abs(state.lens.vy) > 0.5)
      animating = true;
    const cardH = m.cardH;
    let halfW = (s.lensWidth * state.width) / 2;
    let halfH = (s.lensHeight * state.width) / 2;
    const squash = Math.abs(state.deform) * liquidAmount;
    halfW *= 1 + squash * 0.16;
    halfH *= 1 - squash * 0.08;
    const lensX = state.lens.x - state.deform * 14 * liquidAmount;
    for (let i = 0; i < n; i++) {
      const slot = state.slots[i];
      if (slot.loaded && slot.ready < 1) {
        slot.ready = Math.min(1, slot.ready + dt / 0.45);
        animating = true;
      }
    }
    if (state.dirty || animating || state.pointer.dragging) {
      state.dirty = false;
      state.instances = [];
      const dpr = state.renderer.dpr;
      state.cardProgram.uniforms.uResolution.value = [state.width, state.height];
      state.cardProgram.uniforms.uDpr.value = dpr;
      state.cardProgram.uniforms.uRadius.value = s.radius;
      const shrink = 1 - clamp01(s.squeeze) * state.energy;
      const draws = [];
      for (let i = 0; i < n; i++) {
        const w = m.widths[i];
        const baseRel = wrap(m.centers[i] - state.pos, m.loop);
        for (let k = -3; k <= 3; k++) {
          const rel = baseRel + k * m.loop;
          if (Math.abs(rel) - w / 2 > state.width + 40) continue;
          const fx = effects.card ? effects.card(rel) : null;
          let x = homeX + rel + (fx ? fx.x : 0);
          let scale = shrink * (fx ? fx.scale : 1);
          let alpha = fx ? fx.alpha : 1;
          if (focusAmount > 0) {
            if (i === state.focus.index && Math.abs(rel) < w) {
              scale *= 1 + (focusScale - 1) * focusEase;
            } else {
              const order = Math.min(Math.abs(rel) / state.width, 1) * 0.25;
              const part = easeInOut(focusAmount * 1.25 - order);
              x += Math.sign(rel) * part * state.width * 0.7;
              alpha *= 1 - part;
            }
          }
          const cw = w * scale;
          if (alpha <= 0.001 || x + cw / 2 < -40 || x - cw / 2 > state.width + 40) continue;
          draws.push({
            i,
            rel,
            x,
            y: homeY + (fx ? fx.y : 0),
            cw,
            ch: cardH * scale,
            alpha
          });
        }
      }
      draws.sort((a, b) => Math.abs(b.rel) - Math.abs(a.rel));
      let first = true;
      for (const draw of draws) {
        const slot = state.slots[draw.i];
        state.cardProgram.uniforms.tMap.value = slot.texture;
        state.cardProgram.uniforms.uRect.value = [draw.x, draw.y, draw.cw + 2, draw.ch + 2];
        state.cardProgram.uniforms.uSize.value = [draw.cw, draw.ch];
        state.cardProgram.uniforms.uImage.value = slot.image;
        state.cardProgram.uniforms.uAlpha.value = draw.alpha;
        state.cardProgram.uniforms.uReady.value = slot.ready;
        state.cardProgram.uniforms.uShift.value = state.reducedMotion ? 0 : Math.max(-1, Math.min(1, draw.rel / (state.width * 0.75)));
        state.cardProgram.uniforms.uPlaceholder.value = slot.color;
        state.renderer.render({
          scene: state.cardMesh,
          target: state.target,
          clear: first
        });
        first = false;
        state.instances.push({
          index: draw.i,
          x0: draw.x - draw.cw / 2,
          x1: draw.x + draw.cw / 2,
          y0: draw.y - draw.ch / 2,
          y1: draw.y + draw.ch / 2
        });
      }
      if (first) {
        state.renderer.bindFramebuffer(state.target);
        state.gl.viewport(0, 0, state.target.width, state.target.height);
        state.gl.clear(state.gl.COLOR_BUFFER_BIT);
      }
      state.renderer.bindFramebuffer();
      state.target.texture.bind();
      state.gl.generateMipmap(state.gl.TEXTURE_2D);
      state.lensUniforms.uResolution.value = [state.width, state.height];
      state.lensUniforms.uDpr.value = dpr;
      state.lensUniforms.uCenter.value = [lensX, state.lens.y];
      state.lensUniforms.uHalf.value = [Math.max(halfW, 1), Math.max(halfH, 1)];
      state.lensUniforms.uAngle.value = (s.tilt * Math.PI) / 180;
      state.lensUniforms.uExponent.value = 2 + Math.pow(1 - clamp01(s.roundness), 1.5) * 10;
      const spanW = Math.max(halfW, 1);
      const spanH = Math.max(halfH, 1);
      const inner = Math.max(4, s.reach * (spanW + spanH) * 0.5);
      state.lensUniforms.uInner.value = inner;
      state.lensUniforms.uOuter.value = inner * 1.6;
      state.lensUniforms.uFlow.value = s.bend * (spanW + spanH) * 0.45;
      state.lensUniforms.uCurl.value = s.curl === 'rise' ? 1 : s.curl === 'fall' ? -1 : 0;
      state.lensUniforms.uDispersion.value = s.dispersion * 0.12 * (1 + Math.abs(state.deform) * liquidAmount * 1.2);
      state.lensUniforms.uStrength.value = effects.strength * (1 - focusEase);
      state.lensUniforms.uSceneAlpha.value = effects.sceneAlpha;
      state.renderer.render({
        scene: state.lensMesh
      });
    }
    return animating;
  };
}
