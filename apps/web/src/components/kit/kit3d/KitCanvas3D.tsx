"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { KitCuello, KitManga, KitPatron } from "../KitPreview";
import { buildKitMesh } from "./mesh";
import { renderKitTexture } from "./textures";

export interface KitCanvas3DHandle {
  setPose: (angleDeg: number, pitchDeg?: number) => void;
}

export interface KitCanvas3DProps {
  colorCuerpo: string;
  colorMangas: string;
  colorVivos: string;
  colorShort: string;
  patron: KitPatron;
  cuello: KitCuello;
  manga: KitManga;
  numero: string | number;
  nombre: string;
  /** Tipografía del dorsal/nombre (`font_id` de las fuentes del visor). Solo la lee el visor R3F. */
  fuente?: string;
  /** Color del contorno (#RRGGBB); sin valor = automático. */
  colorContorno?: string;
  /** Grosor del contorno, fracción del lienzo (0–0,02). */
  grosorContorno?: number;
  mostrarShort: boolean;
  soloShort?: boolean;
  /** Ángulo horizontal (yaw) inicial en grados. */
  angleDeg?: number;
  /** Inclinación vertical (pitch) inicial en grados. */
  pitchDeg?: number;
  /** Escala de zoom (100 = normal). */
  zoom?: number;
  /** URLs opcionales de logos cargados en el editor. */
  logos?: { escudo?: string; sponsor?: string; manga?: string };
  className?: string;
  onWebGLUnavailable?: () => void;
}

const VERT_SRC = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;

uniform mat4 uMvp;
uniform mat4 uModel;

out vec3 vNormal;
out vec3 vWorldPos;
out vec2 vUv;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(uModel) * aNormal);
  vUv = aUv;
  gl_Position = uMvp * vec4(aPos, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec3 vNormal;
in vec3 vWorldPos;
in vec2 vUv;

uniform sampler2D uTex;
uniform vec3 uCamPos;

out vec4 outColor;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorldPos);
  vec4 albedo = texture(uTex, vUv);

  // Cara trasera = interior de la prenda (bajo de la camiseta, mangas, short): tela en sombra
  if (!gl_FrontFacing) {
    N = -N;
    float inner = 0.28 + 0.12 * max(dot(N, normalize(vec3(0.0, 1.0, 0.4))), 0.0);
    outColor = vec4(albedo.rgb * inner, albedo.a);
    return;
  }

  // Luz principal de estudio (arriba-izquierda-frente), con wrap suave de tela
  vec3 L1 = normalize(vec3(-0.5, 0.7, 0.9));
  float ndl1 = dot(N, L1);
  float diff1 = clamp((ndl1 + 0.15) / 1.15, 0.0, 1.0);

  // Relleno frío débil (derecha) y contraluces laterales
  vec3 L2 = normalize(vec3(0.8, 0.2, 0.5));
  float diff2 = max(dot(N, L2), 0.0) * 0.28;
  vec3 L3 = normalize(vec3(-0.9, 0.35, -0.6));
  vec3 L4 = normalize(vec3(0.9, 0.35, -0.6));
  float back = (max(dot(N, L3), 0.0) + max(dot(N, L4), 0.0)) * 0.22;

  // Ambiente hemisférico oscuro para un look de estudio contrastado
  float hemi = 0.5 + 0.5 * N.y;
  vec3 ambient = mix(vec3(0.08, 0.08, 0.11), vec3(0.2, 0.2, 0.25), hemi);

  // Brillo de poliéster deportivo: lóbulo nítido + lóbulo ancho
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);
  float spec =
    pow(max(dot(N, H1), 0.0), 48.0) * 0.2 +
    pow(max(dot(N, H1), 0.0), 9.0) * 0.045 +
    pow(max(dot(N, H2), 0.0), 36.0) * 0.1;

  // Contorno: separa la silueta del fondo oscuro
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);

  // Oclusión barata: más sombra en la parte baja y hacia los costados
  float ao = mix(0.72, 1.0, smoothstep(-0.9, 0.2, vWorldPos.y)) * mix(0.8, 1.0, max(dot(N, V), 0.0));

  vec3 lit = albedo.rgb * (ambient + diff1 * 0.95 + diff2 + back) * ao
    + vec3(spec)
    + mix(albedo.rgb, vec3(1.0), 0.35) * rim * 0.28;
  outColor = vec4(lit, albedo.a);
}`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("Shader alloc failed");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh) ?? "Shader error";
    gl.deleteShader(sh);
    throw new Error(log);
  }
  return sh;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  const prog = gl.createProgram();
  if (!prog) throw new Error("Program alloc failed");
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) ?? "Link error");
  }
  return prog;
}

function mulMat4(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r]! * b[c * 4 + 0]! +
        a[1 * 4 + r]! * b[c * 4 + 1]! +
        a[2 * 4 + r]! * b[c * 4 + 2]! +
        a[3 * 4 + r]! * b[c * 4 + 3]!;
    }
  }
  return out;
}

function perspectiveMat4(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) * nf;
  m[11] = -1;
  m[14] = 2 * far * near * nf;
  return m;
}

function modelMat4(yawDeg: number, pitchDeg: number, scale: number): Float32Array {
  const y = (yawDeg * Math.PI) / 180;
  const x = (pitchDeg * Math.PI) / 180;
  const cy = Math.cos(y),
    sy = Math.sin(y);
  const cx = Math.cos(x),
    sx = Math.sin(x);

  const rotY = new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]);
  const rotX = new Float32Array([1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1]);
  const sc = new Float32Array([scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, 1]);
  return mulMat4(sc, mulMat4(rotX, rotY));
}

function translateMat4(tx: number, ty: number, tz: number): Float32Array {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, tx, ty, tz, 1]);
}

function useLoadedImage(url?: string): HTMLImageElement | null {
  const [loaded, setLoaded] = useState<{ url: string; img: HTMLImageElement } | null>(null);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => {
      if (alive) setLoaded({ url, img: el });
    };
    el.onerror = () => {
      if (alive) setLoaded(null);
    };
    el.src = url;
    return () => {
      alive = false;
    };
  }, [url]);
  return url && loaded?.url === url ? loaded.img : null;
}

export const KitCanvas3D = forwardRef<KitCanvas3DHandle, KitCanvas3DProps>(function KitCanvas3D(
  {
    colorCuerpo,
    colorMangas,
    colorVivos,
    colorShort,
    patron,
    cuello,
    manga,
    numero,
    nombre,
    mostrarShort,
    soloShort = false,
    angleDeg = 0,
    pitchDeg = 6,
    zoom = 100,
    logos,
    className,
    onWebGLUnavailable,
  },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const texCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    gl: null as WebGL2RenderingContext | null,
    prog: null as WebGLProgram | null,
    vao: null as WebGLVertexArrayObject | null,
    vboPos: null as WebGLBuffer | null,
    vboNorm: null as WebGLBuffer | null,
    vboUv: null as WebGLBuffer | null,
    ibo: null as WebGLBuffer | null,
    tex: null as WebGLTexture | null,
    indexCount: 0,
    uMvp: null as WebGLUniformLocation | null,
    uModel: null as WebGLUniformLocation | null,
    uCamPos: null as WebGLUniformLocation | null,
    angleDeg,
    pitchDeg,
    zoom,
    draw: () => {},
  });

  const escudoImg = useLoadedImage(logos?.escudo);
  const sponsorImg = useLoadedImage(logos?.sponsor);
  const mangaImg = useLoadedImage(logos?.manga);

  const onUnavailRef = useRef(onWebGLUnavailable);
  useEffect(() => {
    onUnavailRef.current = onWebGLUnavailable;
  }, [onWebGLUnavailable]);

  useImperativeHandle(ref, () => ({
    setPose(nextAngleDeg: number, nextPitchDeg?: number) {
      stateRef.current.angleDeg = nextAngleDeg;
      if (nextPitchDeg !== undefined) stateRef.current.pitchDeg = nextPitchDeg;
      stateRef.current.draw();
    },
  }));

  // Inicializa contexto WebGL2
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    if (!gl) {
      onUnavailRef.current?.();
      return;
    }

    let prog: WebGLProgram;
    try {
      prog = createProgram(gl);
    } catch {
      onUnavailRef.current?.();
      return;
    }

    const st = stateRef.current;
    st.gl = gl;
    st.prog = prog;
    st.vao = gl.createVertexArray();
    st.vboPos = gl.createBuffer();
    st.vboNorm = gl.createBuffer();
    st.vboUv = gl.createBuffer();
    st.ibo = gl.createBuffer();
    st.tex = gl.createTexture();
    st.uMvp = gl.getUniformLocation(prog, "uMvp");
    st.uModel = gl.getUniformLocation(prog, "uModel");
    st.uCamPos = gl.getUniformLocation(prog, "uCamPos");

    if (!texCanvasRef.current) {
      texCanvasRef.current = document.createElement("canvas");
    }

    const draw = () => {
      if (!st.gl || !st.prog || !st.vao || st.indexCount === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);

      const camZ = 3.25;
      const aspect = w / h;
      const proj = perspectiveMat4((36 * Math.PI) / 180, aspect, 0.1, 20);
      const view = translateMat4(0, 0.04, -camZ);
      const model = modelMat4(st.angleDeg, st.pitchDeg, st.zoom / 100);
      const mvp = mulMat4(proj, mulMat4(view, model));

      gl.useProgram(st.prog);
      gl.bindVertexArray(st.vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, st.tex);

      gl.uniformMatrix4fv(st.uMvp, false, mvp);
      gl.uniformMatrix4fv(st.uModel, false, model);
      gl.uniform3f(st.uCamPos, 0, -0.04, camZ);

      gl.drawElements(gl.TRIANGLES, st.indexCount, gl.UNSIGNED_SHORT, 0);
    };

    st.draw = draw;

    const ro = new ResizeObserver(() => draw());
    ro.observe(canvas);

    return () => {
      ro.disconnect();
      gl.deleteBuffer(st.vboPos);
      gl.deleteBuffer(st.vboNorm);
      gl.deleteBuffer(st.vboUv);
      gl.deleteBuffer(st.ibo);
      gl.deleteTexture(st.tex);
      gl.deleteVertexArray(st.vao);
      gl.deleteProgram(prog);
      st.gl = null;
    };
  }, []);

  // Actualiza geometría cuando cambia cuello, manga o short
  useEffect(() => {
    const st = stateRef.current;
    const gl = st.gl;
    if (!gl || !st.vao) return;

    const mesh = buildKitMesh({ cuello, manga, mostrarShort, soloShort });
    st.indexCount = mesh.indices.length;

    gl.bindVertexArray(st.vao);

    gl.bindBuffer(gl.ARRAY_BUFFER, st.vboPos);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, st.vboNorm);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, st.vboUv);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, st.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    st.draw();
  }, [cuello, manga, mostrarShort, soloShort]);

  // Actualiza textura cuando cambian colores, patrón, dorsal o logos
  useEffect(() => {
    const st = stateRef.current;
    const gl = st.gl;
    const tc = texCanvasRef.current;
    if (!gl || !st.tex || !tc) return;

    renderKitTexture(tc, {
      colorCuerpo,
      colorMangas,
      colorVivos,
      colorShort,
      patron,
      cuello,
      numero,
      nombre,
      soloShort,
      escudoImg,
      sponsorImg,
      mangaImg,
    });

    gl.bindTexture(gl.TEXTURE_2D, st.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    st.draw();
  }, [
    colorCuerpo,
    colorMangas,
    colorVivos,
    colorShort,
    patron,
    cuello,
    numero,
    nombre,
    soloShort,
    escudoImg,
    sponsorImg,
    mangaImg,
  ]);

  // Redibuja al cambiar zoom o pose inicial
  useEffect(() => {
    stateRef.current.zoom = zoom;
    stateRef.current.draw();
  }, [zoom]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={
        soloShort
          ? "Short de fútbol en 3D"
          : `Camiseta${mostrarShort ? " y short" : ""} de fútbol en 3D`
      }
      className={`block h-full w-full ${className ?? ""}`}
    />
  );
});
