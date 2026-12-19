import { VERTEX } from "./shaders/vertex";
import { SURFACE } from "./shaders/surface";
import { SHADOW } from "./shaders/shadow";
import type { Field, Mesh, MeshSettings } from "./types";

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("无法创建品牌字着色器");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  const error = gl.getShaderInfoLog(shader);
  gl.deleteShader(shader);
  throw new Error(error || "品牌字着色器编译失败");
}

function link(gl: WebGL2RenderingContext, fragmentSource: string) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  let fragment: WebGLShader | null = null, program: WebGLProgram | null = null;
  try {
    fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    program = gl.createProgram();
    if (!program) throw new Error("无法创建品牌字渲染程序");
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    ["aPosition", "aRest", "aStrain", "aDent"].forEach((name, i) => gl.bindAttribLocation(program!, i, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "品牌字程序链接失败");
    return program;
  } catch (error) {
    if (program) gl.deleteProgram(program);
    throw error;
  } finally {
    gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
  }
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  let surfaceProgram: WebGLProgram;
  try { surfaceProgram = link(gl, SURFACE); } catch { return null; }
  let shadowProgram: WebGLProgram;
  try { shadowProgram = link(gl, SHADOW); } catch { gl.deleteProgram(surfaceProgram); return null; }
  const locate = <T extends string>(program: WebGLProgram, names: T[]) =>
    Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)])) as Record<T, WebGLUniformLocation | null>;
  const surface = locate(surfaceProgram, ["uViewport", "uOffset", "uField", "uSlope", "uColor", "uMaterial", "uLight", "uInflate", "uTurn", "uClock", "uParts[0]"]);
  const shade = locate(shadowProgram, ["uViewport", "uOffset", "uField", "uShadowColor", "uShadow", "uClock", "uParts[0]"]);
  const fieldTexture = gl.createTexture(), slopeTexture = gl.createTexture();
  for (const texture of [fieldTexture, slopeTexture]) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  const vao = gl.createVertexArray(), restBuffer = gl.createBuffer(), dynamicBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, restBuffer);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, dynamicBuffer);
  for (const [index, size, offset] of [[0, 2, 0], [2, 4, 8], [3, 3, 24]]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, 36, offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bindVertexArray(null);
  const matrix = new Float32Array(9);
  const probe = document.createElement("canvas").getContext("2d");
  let colorKey = "", color = [1, 1, 1];
  return {
    upload(field: Field, mesh: Mesh) {
      gl.bindTexture(gl.TEXTURE_2D, fieldTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, field.width, field.height, 0, gl.RGBA, gl.FLOAT, field.surface);
      gl.bindTexture(gl.TEXTURE_2D, slopeTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, field.width, field.height, 0, gl.RG, gl.FLOAT, field.slopes);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, restBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.rest, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
    },
    render(field: Field, mesh: Mesh, s: MeshSettings, clock: number, yaw: number, pitch: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, dynamicBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.dynamic, gl.DYNAMIC_DRAW);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fieldTexture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, slopeTexture);
      const indexType = mesh.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      const light = s.theme === "light";
      if (s.shadow > 0) {
        gl.useProgram(shadowProgram);
        gl.uniform2f(shade.uViewport, mesh.width, mesh.height);
        const drop = Math.min(mesh.width, mesh.height) * 0.035 * s.inflate;
        gl.uniform2f(shade.uOffset, drop * 0.25, drop);
        gl.uniform1i(shade.uField, 0);
        gl.uniform3f(shade.uShadowColor, light ? 0.08 : 0, light ? 0.08 : 0, light ? 0.14 : 0);
        gl.uniform1f(shade.uShadow, s.shadow * (light ? 0.35 : 0.7));
        gl.uniform1f(shade.uClock, clock);
        gl.uniform4fv(shade["uParts[0]"], field.parts);
        gl.drawElements(gl.TRIANGLES, mesh.indices.length, indexType, 0);
      }
      gl.useProgram(surfaceProgram);
      gl.uniform2f(surface.uViewport, mesh.width, mesh.height);
      gl.uniform2f(surface.uOffset, 0, 0);
      gl.uniform1i(surface.uField, 0);
      gl.uniform1i(surface.uSlope, 1);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      matrix.set([cy, sy * sp, -sy * cp, 0, cp, sp, sy, -cy * sp, cy * cp]);
      gl.uniformMatrix3fv(surface.uTurn, false, matrix);
      if (colorKey !== s.color && probe) {
        colorKey = s.color;
        probe.fillStyle = s.color;
        probe.fillRect(0, 0, 1, 1);
        color = Array.from(probe.getImageData(0, 0, 1, 1).data).slice(0, 3).map(value => value / 255);
      }
      gl.uniform3f(surface.uColor, color[0], color[1], color[2]);
      gl.uniform1f(surface.uMaterial, { balloon: 0, chrome: 1, jelly: 2, clay: 3 }[s.material]);
      gl.uniform1f(surface.uLight, light ? 1 : 0);
      gl.uniform1f(surface.uInflate, s.inflate);
      gl.uniform1f(surface.uClock, clock);
      gl.uniform4fv(surface["uParts[0]"], field.parts);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, indexType, 0);
      gl.bindVertexArray(null);
    },
    dispose() {
      for (const buffer of [restBuffer, dynamicBuffer, indexBuffer]) gl.deleteBuffer(buffer);
      for (const texture of [fieldTexture, slopeTexture]) gl.deleteTexture(texture);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(surfaceProgram);
      gl.deleteProgram(shadowProgram);
    },
  };
}
