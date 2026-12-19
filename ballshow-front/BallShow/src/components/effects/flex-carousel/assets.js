import {
  Texture
} from 'ogl';
export function installAssets(state) {
  state.loadSlot = (item, index) => {
    const texture = new Texture(state.gl, {
      generateMipmaps: true,
      minFilter: state.gl.LINEAR_MIPMAP_LINEAR,
      magFilter: state.gl.LINEAR,
      anisotropy: state.anisotropy
    });
    const slot = {
      item,
      index,
      texture,
      aspect: 0.8,
      loaded: false,
      failed: false,
      ready: 0,
      color: [0.5, 0.5, 0.5],
      image: [1, 1],
      dispose: () => {}
    };
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      if (!state.alive || !state.slots.includes(slot)) return;
      texture.image = image;
      texture.update();
      slot.image = [image.naturalWidth || 1, image.naturalHeight || 1];
      slot.aspect = slot.image[0] / slot.image[1];
      try {
        const probe = document.createElement('canvas');
        probe.width = 8;
        probe.height = 8;
        const ctx = probe.getContext('2d', {
          willReadFrequently: true
        });
        if (ctx) {
          ctx.drawImage(image, 0, 0, 8, 8);
          const data = ctx.getImageData(0, 0, 8, 8).data;
          const avg = [0, 0, 0];
          for (let i = 0; i < data.length; i += 4) {
            avg[0] += data[i];
            avg[1] += data[i + 1];
            avg[2] += data[i + 2];
          }
          slot.color = avg.map(v => v / 64 / 255);
        }
      } catch {
        slot.color = [0.5, 0.5, 0.5];
      }
      slot.loaded = true;
      state.dirty = true;
      state.start();
    };
    image.onerror = () => {
      if (!state.alive) return;
      slot.failed = true;
      state.dirty = true;
      state.start();
    };
    image.src = item.src;
    slot.dispose = () => {
      image.onload = null;
      image.onerror = null;
      state.gl.deleteTexture(texture.texture);
    };
    return slot;
  };
  state.setItems = next => {
    state.slots.forEach(slot => slot.dispose());
    state.slots = next.map(state.loadSlot);
    state.activeIndex = -1;
    state.layout = null;
    state.resnap = true;
    state.focus.target = 0;
    state.focus.t = 0;
    state.focus.v = 0;
    state.focus.pending = -1;
    state.setFocusOpen(false);
    state.introState.readyAt = performance.now();
    state.dirty = true;
    state.start();
  };
}
