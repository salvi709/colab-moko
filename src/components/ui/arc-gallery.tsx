"use client";

import { useEffect, useRef, type MutableRefObject, type ReactNode } from "react";

export type ArcItem = {
  /** The picture. */
  image: string;
  /** The name above the picture. */
  title: string;
  /** A line or two under the picture. */
  caption?: string;
  /** Where the panel links to, if anywhere. */
  href?: string;
};

type Props = {
  items: ArcItem[];
  /** How far the strip curves when you scroll fast. 0 keeps it flat. */
  curve?: number;
  /** How far the pictures split into colour at speed. 0 for none. */
  split?: number;
  /** The picture's width as a multiple of its height. */
  ratio?: number;
  /** How far the pictures drift inside their frames as they cross the screen. 0 for none. */
  parallax?: number;
  /** Colour of the names. */
  accent?: string;
  /** Colour of the captions. */
  ink?: string;
  /** Font weight of the names. */
  titleWeight?: number;
  /** Font weight of the captions. */
  captionWeight?: number;
  /** Optional click callback when a panel is selected. */
  onSelectItem?: (item: ArcItem, index: number) => void;
  /** Whether the strip loops infinitely. Defaults to false so page scroll continues naturally at the end. */
  loop?: boolean;
  /** Optional scroll progress callback for the active index and normalized [0..1] progress. */
  onProgress?: (activeIndex: number, progress: number) => void;
  /** Optional imperative scroll-progress target [0..1] when driven by external ScrollTrigger. */
  externalProgressRef?: MutableRefObject<number>;
  /** Optional ref populated with ArcGallery's wake function so ScrollTrigger onUpdate wakes rendering cleanly. */
  wakeRef?: MutableRefObject<(() => void) | null>;
  /** Enables external scroll-controlled mode and disables wheel/drag capture. */
  scrollControlled?: boolean;
  /** Reports horizontal travel distance in CSS px whenever layout recalculates. */
  onMetricsChange?: (travelPx: number) => void;
  /** Optional class overrides for the inner viewport container. */
  viewportClassName?: string;
  /** The round button that follows the pointer over a panel. Leave it out for none. */
  cursor?: ReactNode;
  /** Layers inside the screen, under the strip: a background, a heading. */
  children?: ReactNode;
  className?: string;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const VERT = `#version 300 es
in vec2 aPos;
uniform vec2 uView;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform float uBend;
uniform float uDist;
uniform float uReveal;
out vec2 vUv;
out float vBack;
void main() {
  vec2 p = uCenter + aPos * uSize + vec2(0.0, (1.0 - uReveal) * uSize.y * 0.22);
  float nx = p.x / (uView.x * 0.5);
  float g = exp(-pow(nx / 0.5, 2.0));
  float z = uBend * uDist * (0.2 * g - 0.1);
  float s = uDist / (uDist - z);
  gl_Position = vec4(p.x * s / (uView.x * 0.5), -p.y * s / (uView.y * 0.5), 0.0, 1.0);
  vUv = aPos + 0.5;
  vBack = clamp(-z / (uDist * 0.2), 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uText;
uniform sampler2D uPhoto;
uniform vec2 uSize;
uniform vec4 uImg;
uniform float uRadius;
uniform float uPhotoAspect;
uniform float uPar;
uniform float uSplit;
uniform float uReveal;
in vec2 vUv;
in float vBack;
out vec4 o;

vec2 photoUv(vec2 local) {
  float rect = uImg.z / uImg.w;
  vec2 fit = rect > uPhotoAspect ? vec2(1.0, uPhotoAspect / rect) : vec2(rect / uPhotoAspect, 1.0);
  fit /= 1.38;
  return (local - 0.5) * fit + 0.5 + vec2(uPar * (1.0 - fit.x) * 0.5, 0.0);
}

void main() {
  float edge = 1.0 - uReveal * 1.12;
  float shown = smoothstep(edge - 0.06, edge + 0.06, vUv.y);
  if (shown <= 0.0) discard;
  vec2 split = vec2(uSplit, 0.0);

  vec4 tc = texture(uText, vUv);
  vec4 text = vec4(texture(uText, vUv + split).r, tc.g, texture(uText, vUv - split).b, tc.a);
  text.a = max(text.a, max(text.r, text.b));

  vec2 px = vUv * uSize;
  vec2 hs = uImg.zw * 0.5;
  vec2 q = abs(px - (uImg.xy + hs)) - hs + uRadius;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float inside = 1.0 - smoothstep(-0.75, 0.75, d);
  vec2 local = (px - uImg.xy) / uImg.zw;
  vec2 puv = photoUv(local);
  vec3 photo = vec3(texture(uPhoto, puv + split * 1.4).r, texture(uPhoto, puv).g, texture(uPhoto, puv - split * 1.4).b);

  vec4 col = vec4(photo, 1.0) * inside + text * (1.0 - inside);
  col.rgb *= 1.0 - vBack * 0.3;
  o = col * shown;
}`;

function drawFallbackPlate(
  gl: WebGL2RenderingContext,
  targetTex: WebGLTexture,
  item: ArcItem,
  index: number,
) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 440;
  const g = c.getContext("2d")!;

  const palettes = [
    ["#111111", "#E11D48", "#FAFAF9"],
    ["#181817", "#0F766E", "#FAFAF9"],
    ["#1C1C1B", "#FB7185", "#FAFAF9"],
    ["#0F766E", "#E11D48", "#FAFAF9"],
  ];
  const [bg, accent, fg] = palettes[index % palettes.length];

  const grad = g.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, "#0B0B0B");
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);

  g.strokeStyle = "rgba(250, 250, 249, 0.09)";
  g.lineWidth = 1.25;
  for (let x = 40; x < c.width; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, c.height);
    g.stroke();
  }

  g.fillStyle = accent;
  g.beginPath();
  g.arc(c.width * 0.68, c.height * 0.45, 90, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = fg;
  g.globalAlpha = 0.12;
  g.beginPath();
  g.roundRect(54, 62, 260, 316, 26);
  g.fill();
  g.globalAlpha = 1;

  g.strokeStyle = fg;
  g.globalAlpha = 0.45;
  g.lineWidth = 1.75;
  g.beginPath();
  g.roundRect(54, 62, 260, 316, 26);
  g.stroke();
  g.globalAlpha = 1;

  g.fillStyle = fg;
  g.font = "600 18px sans-serif";
  g.fillText(`0${index + 1}`, 78, 102);
  g.font = "600 28px sans-serif";
  g.fillText(item.title.slice(0, 22), 78, 340);

  gl.bindTexture(gl.TEXTURE_2D, targetTex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/**
 * An endless WebGL carousel that swells when it moves.
 */
export function ArcGallery({
  items,
  curve = 1,
  split = 1,
  parallax = 1,
  ratio = 1.48,
  accent = "#FAFAF9",
  ink = "rgba(250,250,249,0.72)",
  titleWeight = 500,
  captionWeight = 400,
  onSelectItem,
  loop = false,
  onProgress,
  externalProgressRef,
  wakeRef,
  scrollControlled = false,
  onMetricsChange,
  viewportClassName,
  cursor,
  children,
  className = "",
}: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const settings = useRef({
    curve,
    split,
    parallax,
    onSelectItem,
    loop,
    onProgress,
    externalProgressRef,
    wakeRef,
    scrollControlled,
    onMetricsChange,
  });
  useEffect(() => {
    settings.current = {
      curve,
      split,
      parallax,
      onSelectItem,
      loop,
      onProgress,
      externalProgressRef,
      wakeRef,
      scrollControlled,
      onMetricsChange,
    };
  });

  useEffect(() => {
    const pane = panel.current!;
    const el = canvas.current!;
    const dot = pane.querySelector<HTMLDivElement>("[data-cursor]");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = el.getContext("webgl2", { premultipliedAlpha: true, antialias: true });
    if (!gl || items.length === 0) return;
    const n = items.length;
    const maxOff = Math.max(0, n - 1);

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("ArcGallery shader:", gl.getShaderInfoLog(s));
      }
      return s;
    };
    const vs = shader(gl.VERTEX_SHADER, VERT);
    const fs = shader(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);

    const SX = 48;
    const SY = 6;
    const verts: number[] = [];
    for (let j = 0; j <= SY; j++) {
      for (let i = 0; i <= SX; i++) verts.push(i / SX - 0.5, j / SY - 0.5);
    }
    const idx: number[] = [];
    for (let j = 0; j < SY; j++) {
      for (let i = 0; i < SX; i++) {
        const a = j * (SX + 1) + i;
        idx.push(a, a + 1, a + SX + 1, a + 1, a + SX + 2, a + SX + 1);
      }
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

    const u = (name: string) => gl.getUniformLocation(prog, name);
    const U = {
      view: u("uView"),
      center: u("uCenter"),
      size: u("uSize"),
      bend: u("uBend"),
      dist: u("uDist"),
      split: u("uSplit"),
      reveal: u("uReveal"),
      text: u("uText"),
      photo: u("uPhoto"),
      img: u("uImg"),
      radius: u("uRadius"),
      aspect: u("uPhotoAspect"),
      par: u("uPar"),
    };

    const pictures = items.map((it) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.referrerPolicy = "no-referrer";
      img.decoding = "async";
      img.src = it.image;
      return img;
    });

    const textures = items.map(() => gl.createTexture()!);
    const photos = items.map(() => gl.createTexture()!);
    let disposed = false;

    // Seed immediate procedural fallback plates so nothing is ever blank while images load or if CORS blocks them
    items.forEach((it, i) => drawFallbackPlate(gl, photos[i], it, i));

    const upload = (i: number) => {
      const img = pictures[i];
      if (disposed || !img.complete || !img.naturalWidth) return;
      try {
        gl.bindTexture(gl.TEXTURE_2D, photos[i]);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      } catch {
        drawFallbackPlate(gl, photos[i], items[i], i);
      }
    };

    const family = getComputedStyle(pane).fontFamily;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let size = { w: 0, h: 0, img: 0, top: 0, name: 0, cap: 0, wrap: 0 };
    let gap = 0;

    const paint = (i: number) => {
      if (disposed) return;
      const it = items[i];
      const cw = Math.round(size.w * dpr);
      const ch = Math.round(size.h * dpr);
      if (!cw || !ch) return;
      const c = document.createElement("canvas");
      c.width = cw;
      c.height = ch;
      const g = c.getContext("2d")!;
      const name = size.name * dpr;
      g.font = `${titleWeight} ${name}px ${family}`;
      g.fillStyle = accent;
      g.textBaseline = "top";
      g.fillText(it.title, 0, 0);
      const top = size.top * dpr;
      const ih = size.img * dpr;
      if (it.caption) {
        const fsz = size.cap * dpr;
        g.font = `${captionWeight} ${fsz}px ${family}`;
        g.fillStyle = ink;
        let line = "";
        let y = top + ih + fsz * 1.1;
        for (const word of it.caption.split(" ")) {
          const test = line ? `${line} ${word}` : word;
          if (g.measureText(test).width > size.wrap * dpr && line) {
            g.fillText(line, 0, y);
            line = word;
            y += fsz * 1.35;
          } else line = test;
        }
        if (line) g.fillText(line, 0, y);
      }
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    const paintAll = () => items.forEach((_, i) => paint(i));

    const layout = () => {
      W = pane.clientWidth;
      H = pane.clientHeight;
      if (W <= 0 || H <= 0) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(W * dpr);
      el.height = Math.round(H * dpr);
      const phone = W < 640;
      const upright = !phone && W < 1024 && H > W;
      const w = phone
        ? Math.min(W * 0.8, 380)
        : upright
          ? Math.min(W * 0.64, 560)
          : Math.min(W * 0.36, 600, (H * 0.72) / (0.044 * 1.6 + 1 / ratio + 0.033 * 5.15));
      const name = Math.max(w * 0.044, 15);
      const cap = Math.max(w * 0.033, 13);
      const wrap = phone ? w * 0.92 : w * 0.66;
      const top = name * 1.6;
      const img = w / ratio;
      size = { w, h: top + img + cap * (1.1 + 1.35 * 3), img, top, name, cap, wrap };
      gap = phone ? 14 : upright ? 18 : 22;
      paintAll();
      settings.current.onMetricsChange?.(maxOff * (size.w + gap));
    };

    let raf = 0;
    let then = performance.now();
    let started = false;
    const pos = { x: 0, v: 0 };
    const bend = { x: 0, v: 0 };
    const drag = {
      off: 0,
      vel: 0,
      down: false,
      x: 0,
      y: 0,
      axis: "none" as "none" | "x" | "y",
      t: 0,
      v: 0,
      moved: 0,
      id: -1,
    };
    let born = performance.now();
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, inside: false };
    let hovered = -1;
    let lastReportedKey = "";
    const hits: { x: number; i: number }[] = [];

    const getCenterY = () => (settings.current.scrollControlled ? H * 0.015 : H * 0.075);

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      if (W <= 0 || H <= 0 || size.w <= 0) {
        running = false;
        return;
      }
      const {
        curve: curCurve,
        split: curSplit,
        loop: isLoop,
        onProgress: reportProgress,
        scrollControlled: isScrollControlled,
        externalProgressRef: progressRef,
      } = settings.current;

      const stepPx = size.w + gap;
      if (isScrollControlled && progressRef) {
        drag.off = clamp(progressRef.current, 0, 1) * maxOff;
        drag.vel = 0;
      } else {
        if (!drag.down) {
          drag.off += drag.vel * dt;
          drag.vel *= Math.exp(-dt * 2.2);
        }
        if (!isLoop) {
          if (drag.off <= 0) {
            drag.off = 0;
            if (drag.vel < 0) drag.vel = 0;
          } else if (drag.off >= maxOff) {
            drag.off = maxOff;
            if (drag.vel > 0) drag.vel = 0;
          }
        }
      }
      const goal = drag.off;
      if (!started) {
        pos.x = goal;
        started = true;
      }
      const baseDepth = isScrollControlled ? 0.16 : 0;
      const bendGoal = reduced ? 0 : baseDepth * curCurve;
      const sub = Math.ceil(dt / 0.008);
      for (let q = 0; q < sub; q++) {
        const h = dt / sub;
        pos.v += (34 * (goal - pos.x) - 2 * Math.sqrt(34) * 0.95 * pos.v) * h;
        pos.x += pos.v * h;
        const target = reduced
          ? 0
          : Math.max(baseDepth, Math.min(1.4, Math.abs(pos.v) * 0.55)) * curCurve;
        bend.v += (28 * (target - bend.x) - 2 * Math.sqrt(28) * 0.8 * bend.v) * h;
        bend.x += bend.v * h;
      }
      if (!isLoop) {
        pos.x = clamp(pos.x, 0, maxOff);
      }
      const spl = reduced ? 0 : clamp(pos.v * 0.0022, -0.008, 0.008) * curSplit;

      if (reportProgress) {
        const activeIdx = isLoop
          ? (((Math.round(pos.x) % n) + n) % n)
          : Math.round(clamp(pos.x, 0, maxOff));
        const pct = maxOff > 0 ? clamp(pos.x / maxOff, 0, 1) : 1;
        const key = `${activeIdx}:${Math.round(pct * 200)}`;
        if (key !== lastReportedKey) {
          lastReportedKey = key;
          reportProgress(activeIdx, pct);
        }
      }

      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform2f(U.view, W, H);
      gl.uniform2f(U.size, size.w, size.h);
      gl.uniform1f(U.bend, bend.x);
      gl.uniform1f(U.dist, Math.max(900, W * 1.1));
      gl.uniform1f(U.split, spl);
      gl.uniform1i(U.text, 0);
      gl.uniform1i(U.photo, 1);
      gl.uniform4f(U.img, 0, size.top, size.w, size.img);
      gl.uniform1f(U.radius, 22);

      const { parallax: curPar } = settings.current;
      const cy = getCenterY();
      hovered = -1;
      hits.length = 0;
      let cursorMoving = false;
      const since = reduced ? 99 : (performance.now() - born) / 1000;
      const base = Math.floor(pos.x);
      const reach = Math.ceil((W / 2 + size.w) / stepPx) + 1;

      for (let k = base - reach; k <= base + reach; k++) {
        if (!isLoop && (k < 0 || k >= n)) continue;
        const i = ((k % n) + n) % n;
        const x = (k - pos.x) * stepPx;
        if (Math.abs(x) > W / 2 + size.w) continue;
        const t = clamp((since - 0.15 - ((x + W / 2) / W) * 0.45) / 1.1);
        const rv = 1 - (1 - t) ** 3;
        if (rv <= 0) continue;
        gl.uniform1f(U.reveal, rv);
        gl.uniform1f(U.par, reduced ? 0 : clamp(x / (W * 0.5), -1.4, 1.4) * curPar);
        gl.uniform1f(
          U.aspect,
          pictures[i].naturalWidth ? pictures[i].naturalWidth / pictures[i].naturalHeight : ratio,
        );
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, photos[i]);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.uniform2f(U.center, x, cy);
        hits.push({ x, i });
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);

        const top = cy - size.h / 2 + size.top;
        if (
          ptr.inside &&
          !drag.down &&
          Math.abs(ptr.tx - x) < size.w / 2 &&
          ptr.ty > top &&
          ptr.ty < top + size.img
        ) {
          hovered = i;
        }
      }

      if (dot) {
        const k = 1 - Math.exp(-dt * 10);
        ptr.x += (ptr.tx - ptr.x) * k;
        ptr.y += (ptr.ty - ptr.y) * k;
        const onGoal = hovered >= 0 && !reduced ? 1 : 0;
        if (
          Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > 0.3 ||
          Math.abs(onGoal - ptr.on) > 1e-3
        ) {
          cursorMoving = true;
        }
        ptr.on += (onGoal - ptr.on) * (1 - Math.exp(-dt * 9));
        dot.style.transform = `translate3d(${(W / 2 + ptr.x).toFixed(1)}px, ${(H / 2 + ptr.y).toFixed(1)}px, 0) translate(-50%, -50%) scale(${ptr.on.toFixed(3)})`;
      }
      el.style.cursor =
        hovered >= 0 && (items[hovered].href || settings.current.onSelectItem) ? "pointer" : "";

      const moving =
        (Number.isFinite(since) && since < 2) ||
        Math.abs(goal - pos.x) > 1e-4 ||
        Math.abs(pos.v) > 1e-3 ||
        Math.abs(bend.x - bendGoal) > 1e-3 ||
        Math.abs(bend.v) > 1e-3 ||
        drag.down ||
        Math.abs(drag.vel) > 1e-3 ||
        cursorMoving;
      if (visible && moving) raf = requestAnimationFrame(frame);
      else running = false;
    };

    let running = false;
    let visible = true;
    let assetsReady = false;
    let hasEnteredView = false;
    const wake = () => {
      if (running || !visible) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };
    if (settings.current.wakeRef) {
      settings.current.wakeRef.current = wake;
    }

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) {
          hasEnteredView = true;
          if (assetsReady && !Number.isFinite(born)) {
            born = performance.now();
          }
        }
        wake();
      },
      { rootMargin: "100px" },
    );
    io.observe(pane);

    layout();
    const loaders = pictures.map((img, i) => {
      const fn = () => {
        upload(i);
        wake();
      };
      img.addEventListener("load", fn);
      return fn;
    });

    Promise.all([
      document.fonts.ready,
      ...pictures.map((img) => img.decode().catch(() => undefined)),
    ]).then(() => {
      if (disposed) return;
      assetsReady = true;
      paintAll();
      items.forEach((_, i) => upload(i));
      if (visible || hasEnteredView || !settings.current.scrollControlled) {
        born = performance.now();
      }
      wake();
    });
    born = Infinity;

    let timer = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        layout();
        wake();
      }, 80);
    });
    ro.observe(pane);
    wake();

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const b = pane.getBoundingClientRect();
      ptr.tx = e.clientX - b.left - b.width / 2;
      ptr.ty = e.clientY - b.top - b.height / 2;
      if (!ptr.inside) {
        ptr.x = ptr.tx;
        ptr.y = ptr.ty;
      }
      ptr.inside = true;
      wake();
    };
    const onLeave = () => {
      ptr.inside = false;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      if (reduced || e.button !== 0) return;
      drag.down = true;
      drag.id = e.pointerId;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.axis = e.pointerType === "touch" ? "none" : "x";
      drag.t = performance.now();
      drag.v = 0;
      drag.vel = 0;
      drag.moved = 0;
      wake();
    };
    const onDrag = (e: PointerEvent) => {
      if (!drag.down || e.pointerId !== drag.id) return;
      const now = performance.now();
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (drag.axis === "none") {
        if (Math.abs(dy) > Math.abs(dx) + 4) {
          drag.axis = "y";
          drag.down = false;
          return;
        }
        if (Math.abs(dx) > 4) {
          drag.axis = "x";
        }
      }
      if (drag.axis === "y") return;
      drag.moved += Math.abs(dx);
      if (drag.moved > 6 && !pane.hasPointerCapture(e.pointerId)) {
        pane.setPointerCapture(e.pointerId);
      }
      const step = Math.max(1, size.w + gap);
      drag.off -= dx / step;
      if (!settings.current.loop) {
        drag.off = clamp(drag.off, 0, maxOff);
      }
      const v = -dx / step / Math.max(0.008, (now - drag.t) / 1000);
      drag.v += (v - drag.v) * 0.35;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.t = now;
    };
    const onUp = (e: PointerEvent) => {
      if (!drag.down || e.pointerId !== drag.id) return;
      drag.down = false;
      drag.vel = clamp(drag.v, -6, 6);
      if (!settings.current.loop) {
        if ((drag.off <= 0 && drag.vel < 0) || (drag.off >= maxOff && drag.vel > 0)) {
          drag.vel = 0;
        }
      }
      wake();
    };
    const onClick = (e: MouseEvent) => {
      if (!scrollControlled && drag.moved > 6) return;
      const b = pane.getBoundingClientRect();
      const tx = e.clientX - b.left - b.width / 2;
      const ty = e.clientY - b.top - b.height / 2;
      const top = getCenterY() - size.h / 2 + size.top;
      const hit = hits.find(
        (h) => Math.abs(tx - h.x) < size.w / 2 && ty > top && ty < top + size.img,
      );
      const at = hit ? hit.i : hovered;
      if (at >= 0) {
        if (settings.current.onSelectItem) {
          settings.current.onSelectItem(items[at], at);
          return;
        }
        const href = items[at].href;
        if (href && href !== "#") window.location.assign(href);
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (reduced) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
      const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
      if (Math.abs(d) < 0.01) return;

      const deltaStep = (d / Math.max(1, size.w + gap)) * 0.95;

      if (!settings.current.loop) {
        const EPS = 0.005;
        if (d > 0 && drag.off >= maxOff - EPS && pos.x >= maxOff - 0.08) {
          drag.vel = 0;
          drag.off = maxOff;
          return;
        }
        if (d < 0 && drag.off <= EPS && pos.x <= 0.08) {
          drag.vel = 0;
          drag.off = 0;
          return;
        }
        e.preventDefault();
        drag.vel = 0;
        drag.off = clamp(drag.off + deltaStep, 0, maxOff);
        wake();
        return;
      }

      e.preventDefault();
      drag.vel = 0;
      drag.off += deltaStep;
      wake();
    };

    pane.addEventListener("pointermove", onMove);
    pane.addEventListener("pointerleave", onLeave);
    el.addEventListener("click", onClick);
    if (!scrollControlled) {
      pane.addEventListener("wheel", onWheel, { passive: false });
      pane.addEventListener("pointerdown", onDown);
      pane.addEventListener("pointermove", onDrag);
      pane.addEventListener("pointerup", onUp);
      pane.addEventListener("pointercancel", onUp);
    }

    return () => {
      disposed = true;
      if (settings.current.wakeRef) {
        settings.current.wakeRef.current = null;
      }
      pictures.forEach((img, i) => img.removeEventListener("load", loaders[i]));
      cancelAnimationFrame(raf);
      io.disconnect();
      clearTimeout(timer);
      ro.disconnect();
      pane.removeEventListener("pointermove", onMove);
      pane.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("click", onClick);
      if (!scrollControlled) {
        pane.removeEventListener("wheel", onWheel);
        pane.removeEventListener("pointerdown", onDown);
        pane.removeEventListener("pointermove", onDrag);
        pane.removeEventListener("pointerup", onUp);
        pane.removeEventListener("pointercancel", onUp);
      }
      textures.forEach((t) => gl.deleteTexture(t));
      photos.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [items, accent, ink, titleWeight, captionWeight, ratio, scrollControlled]);

  return (
    <section className={`relative ${className}`}>
      <div
        ref={panel}
        className={
          viewportClassName ??
          "relative h-[calc(100svh-5rem)] min-h-[600px] touch-pan-y overflow-hidden select-none"
        }
      >
        {children}
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        {cursor && (
          <div
            data-cursor
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-10 will-change-transform"
            style={{ transform: "scale(0)" }}
          >
            {cursor}
          </div>
        )}
        <ul className="sr-only">
          {items.map((it, i) => (
            <li key={i}>
              {it.href ? <a href={it.href}>{`${it.title}. ${it.caption ?? ""}`}</a> : `${it.title}. ${it.caption ?? ""}`}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default ArcGallery;
