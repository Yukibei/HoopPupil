import type { BallFrame, FlowText } from "./types";

interface Glyph {
  element: HTMLSpanElement;
  width: number;
  x: number;
  shift: number;
}

interface TextLine {
  y: number;
  glyphs: Glyph[];
}

export function createFlowText(element: HTMLElement): FlowText {
  const original = element.textContent ?? "";
  const glyphs: Glyph[] = Array.from(original.trim()).map((character) => {
    const span = document.createElement("span");
    span.className = "basketball-flow-glyph";
    span.textContent = character;
    span.setAttribute("aria-hidden", "true");
    return { element: span, width: 0, x: 0, shift: 0 };
  });
  element.setAttribute("aria-label", original);
  element.replaceChildren(...glyphs.map((glyph) => glyph.element));
  element.classList.add("is-basketball-flow");
  let lines: TextLine[] = [];
  let lineHeight = 0;
  let top = 0;
  let left = 0;

  function measure() {
    const style = getComputedStyle(element);
    lineHeight = parseFloat(style.lineHeight);
    const width = element.clientWidth;
    const box = element.getBoundingClientRect();
    top = box.top + window.scrollY;
    left = box.left;
    glyphs.forEach((glyph) => { glyph.width = glyph.element.getBoundingClientRect().width; });
    lines = [];
    let index = 0;
    while (index < glyphs.length) {
      const row: Glyph[] = [];
      let used = 0;
      while (index < glyphs.length) {
        const glyph = glyphs[index];
        const punctuation = /^[，。！？、；：）”]$/.test(glyph.element.textContent ?? "");
        if (used + glyph.width > width && row.length && !punctuation) break;
        used += glyph.width;
        row.push(glyph);
        index++;
      }
      let x = (width - used) / 2;
      const y = lines.length * lineHeight;
      row.forEach((glyph) => {
        glyph.x = x;
        glyph.shift = 0;
        glyph.element.style.transform = `translate3d(${x}px,${y}px,0)`;
        x += glyph.width;
      });
      lines.push({ y, glyphs: row });
    }
    element.style.height = `${lines.length * lineHeight}px`;
  }

  function update(ball: BallFrame | null) {
    const cx = ball ? ball.x - left : 0;
    const cy = ball ? ball.y + window.scrollY - top : 0;
    const radius = ball ? ball.radius + 26 : 0;
    for (const line of lines) {
      const distance = Math.max(line.y - cy, cy - line.y - lineHeight, 0);
      const chord = ball && distance < radius ? Math.sqrt(radius ** 2 - distance ** 2) : 0;
      const split = line.glyphs.findIndex((glyph) => glyph.x + glyph.width / 2 > cx);
      const boundary = split < 0 ? line.glyphs.length : split;
      const lastLeft = line.glyphs[boundary - 1];
      const firstRight = line.glyphs[boundary];
      const leftShift = chord && lastLeft ? Math.max(0, lastLeft.x + lastLeft.width - cx + chord) : 0;
      const rightShift = chord && firstRight ? Math.max(0, cx + chord - firstRight.x) : 0;
      line.glyphs.forEach((glyph, index) => {
        const shift = index < boundary ? -leftShift : rightShift;
        if (Math.abs(shift - glyph.shift) < 0.1) return;
        glyph.shift = shift;
        glyph.element.style.transform = `translate3d(${glyph.x + shift}px,${line.y}px,0)`;
      });
    }
  }

  return {
    measure, update,
    dispose() {
      element.textContent = original;
      element.classList.remove("is-basketball-flow");
      element.style.removeProperty("height");
      element.removeAttribute("aria-label");
    },
  };
}
