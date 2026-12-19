export interface MeshSettings {
  text: string;
  fit: "contain" | "stretch";
  fontFamily: string;
  fontWeight: number;
  color: string;
  material: "balloon" | "chrome" | "jelly" | "clay";
  inflate: number;
  stiffness: number;
  wobble: number;
  grabRadius: number;
  stretch: number;
  press: number;
  shadow: number;
  intro: boolean;
  theme: "dark" | "light";
  dpr: number;
}

export interface Field {
  width: number;
  height: number;
  scale: number;
  sdf: Float32Array;
  surface: Float32Array;
  slopes: Float32Array;
  parts: Float32Array;
}

export interface Mesh {
  cols: number;
  rows: number;
  width: number;
  height: number;
  spacing: number;
  count: number;
  activeCount: number;
  restX: Float32Array;
  restY: Float32Array;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  dent: Float32Array;
  dentV: Float32Array;
  grip: Float32Array;
  gripX: Float32Array;
  gripY: Float32Array;
  anchorX: Float32Array;
  anchorY: Float32Array;
  active: Uint8Array;
  neighbors: Int32Array;
  dynamic: Float32Array;
  rest: Float32Array;
  indices: Uint16Array | Uint32Array;
}

export interface MeshPointer {
  id: number | null;
  x: number;
  y: number;
  inside: boolean;
  down: boolean;
  startX: number;
  startY: number;
  startTime: number;
  dragging: boolean;
}

export interface Hover {
  x: number;
  y: number;
  vx: number;
  vy: number;
  power: number;
}

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const sampleSdf = (field: Field, x: number, y: number) => {
  const fx = clamp(Math.round(x * field.scale), 0, field.width - 1);
  const fy = clamp(Math.round(y * field.scale), 0, field.height - 1);
  return field.sdf[fy * field.width + fx];
};
