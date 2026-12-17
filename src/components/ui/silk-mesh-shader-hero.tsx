"use client";

import * as React from "react";

// A full-bleed hero painted by one fragment shader: domain-warped silk that folds
// and catches the light, a fine mesh riding the same folds, and slow pulse rings.
// The cloth leans away from the pointer, and a click sends a ripple through it.

export type SilkPalette = {
  /** Shadow, body, fold and highlight / accent colours. */
  colors: [string, string, string, string];
  /** Text colour over the silk. */
  text: string;
  /** Light editorial mode or deep nocturnal mode. Defaults to "dark". */
  mode?: "light" | "dark";
  /** Optional secondary accent (used for mesh & pulse ring shimmer in light mode). */
  secondaryAccent?: string;
};

export const SILK_PALETTES = {
  moko: {
    colors: ["#F4A3B5", "#FAD5DD", "#FFF6F7", "#E11D48"],
    text: "#111111",
    mode: "light",
    secondaryAccent: "#BE123C",
  },
  mokoDark: {
    colors: ["#000000", "#070707", "#141414", "#E11D48"],
    text: "#FAFAF9",
    mode: "dark",
    secondaryAccent: "#E11D48",
  },
  claret: {
    colors: ["#16050a", "#5e1120", "#b5493c", "#f2d4b0"],
    text: "#f7ebdd",
    mode: "dark",
    secondaryAccent: "#f2d4b0",
  },
  dune: {
    colors: ["#20140c", "#7a4d31", "#c99a6c", "#fbefe1"],
    text: "#fff7ee",
    mode: "dark",
    secondaryAccent: "#fbefe1",
  },
  moss: {
    colors: ["#06110d", "#1b4233", "#6a946a", "#e6efcf"],
    text: "#f2f6e6",
    mode: "dark",
    secondaryAccent: "#e6efcf",
  },
} satisfies Record<string, SilkPalette>;

export type SilkPaletteName = keyof typeof SILK_PALETTES;

export type SilkCta = {
  label: string;
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
};

export type SilkMeshShaderHeroProps = {
  id?: string;
  eyebrow?: string;
  /** Headline. Wrap a word in *asterisks* to set it in an accented editorial border. Use \n for a line break. */
  title?: string;
  description?: React.ReactNode;
  primaryCta?: SilkCta;
  secondaryCta?: SilkCta;
  /** Small caption, bottom right. */
  caption?: string;
  palette?: SilkPaletteName | SilkPalette;
  /** Overall speed of the cloth. */
  speed?: number;
  /** Opacity of the mesh lines, 0 to hide. */
  mesh?: number;
  /** Show the slow pulse rings. */
  rings?: boolean;
  /** Stage minimum height. */
  height?: string;
  className?: string;
  /** Optional top editorial markers slot (above the eyebrow). */
  topSlot?: React.ReactNode;
  /** Optional ambient background layer behind the typography (e.g. oversized scroll word). */
  backgroundSlot?: React.ReactNode;
  /** Optional decorative studio stamp / detail anchored to the stage. */
  accentSlot?: React.ReactNode;
  /** Optional ref forwarded to the root section element. */
  sectionRef?: React.Ref<HTMLElement>;
};

// #region shader-math
/** "#rrggbb" or "#rgb" to 0-1 RGB. */
export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n) || h.length < 6) return [0, 0, 0];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Canvas backing size: CSS size times a device ratio capped cleanly for mobile and desktop. */
export function backing(css: number, dpr: number): number {
  const cap = typeof window !== "undefined" && window.innerWidth < 768 ? 1.35 : 2;
  return Math.max(1, Math.round(css * Math.min(cap, Math.max(1, dpr || 1))));
}

/** Pointer in shader space: centred, y up, height spans -0.5..0.5. */
export function toShader(
  x: number,
  y: number,
  w: number,
  h: number
): [number, number] {
  if (w <= 0 || h <= 0) return [0, 0];
  return [(x - w / 2) / h, (h / 2 - y) / h];
}

/** Splits "a *b* c" into plain and italic runs. */
export function runs(line: string): { text: string; em: boolean }[] {
  return line
    .split("*")
    .map((text, i) => ({ text, em: i % 2 === 1 }))
    .filter((r) => r.text);
}
// #endregion

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const FRAG =
  "precision highp float;" +
  "uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uHover;uniform float uIntro;" +
  "uniform vec3 uC0;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;uniform vec3 uAccent2;" +
  "uniform float uMesh;uniform float uRings;uniform float uLight;" +
  "uniform vec2 uClick;uniform float uClickAge;" +
  "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
  "float silk(vec2 p,float t){vec2 w=p*2.1;for(int i=1;i<7;i++){float fi=float(i);w+=vec2(.62/fi*sin(fi*w.y*.85+t*.32+fi*1.7),.5/fi*cos(fi*w.x*.75-t*.26+fi*.9));}return .5+.5*sin(w.x*1.9+w.y*1.2);}" +
  "void main(){" +
  "vec2 uv=gl_FragCoord.xy/uRes;vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;float t=uTime;" +
  // the cloth leans away from the pointer
  "vec2 dm=p-uMouse;float md=dot(dm,dm);p+=dm*.22*exp(-md*7.)*uHover;" +
  // a click ripple travels outwards and fades
  "vec2 dc=p-uClick;float cd=length(dc);float wave=sin(cd*26.-uClickAge*9.)*exp(-uClickAge*1.1)*smoothstep(uClickAge*.75+.05,uClickAge*.75-.25,cd);" +
  "p+=normalize(dc+1e-4)*wave*.018;" +
  "float h0=silk(p,t);vec2 e=vec2(.004,0.);float hx=silk(p+e.xy,t)-h0;float hy=silk(p+e.yx,t)-h0;" +
  "vec3 n=normalize(vec3(-hx/e.x*.26,-hy/e.x*.26,1.));vec3 L=normalize(vec3(-.45,.6,.75));" +
  "float dif=clamp(dot(n,L),0.,1.);float spec=pow(clamp(dot(reflect(-L,n),vec3(0.,0.,1.)),0.,1.),16.);" +
  "vec2 r=vec2(hx,hy)*40.;" +
  "vec2 g=(p+r*.02+n.xy*.05)*vec2(15.,15.);vec2 gd=abs(fract(g)-.5);float line=1.-smoothstep(0.,.05,min(gd.x,gd.y));" +
  "vec2 rc=vec2(.40*uRes.x/uRes.y,-.10);float rd=length(p-rc);float ring=0.;" +
  "for(int k=0;k<3;k++){float ph=fract(t*.12+float(k)/3.);ring+=smoothstep(.0055,0.,abs(rd-ph*.78))*(1.-ph)*smoothstep(0.,.08,ph);}" +
  "float clickRing=smoothstep(.024,0.,abs(cd-uClickAge*.75))*exp(-uClickAge*1.5);" +
  "float vig=smoothstep(1.32,.36,length((uv-.5)*vec2(1.04,1.24)));" +
  "vec3 col;" +
  "if(uLight>.5){" +
  "col=mix(uC0,uC1,smoothstep(.0,.84,h0));" +
  "col=mix(col,uC2,smoothstep(.34,.98,dif)*.84);" +
  "col=mix(col,uC0,smoothstep(.44,.0,dif)*.58);" +
  "float fresnel=pow(1.-dif,2.1);" +
  "col=mix(col,mix(uC3,uAccent2,smoothstep(.25,.88,uv.x)),fresnel*.34);" +
  "col=mix(col,uC3,smoothstep(.2,.95,1.-h0)*.14);" +
  "col=mix(col,uC2,spec*.72);" +
  "vec3 meshTint=mix(uC3,uAccent2,.35+.25*sin(uv.x*3.14));" +
  "col=mix(col,meshTint,line*uMesh*(.32+.68*smoothstep(.88,.0,uv.y))*(.42+.58*dif));" +
  "vec3 ringTint=mix(uC3,uAccent2,.3+.25*sin(t*.4));" +
  "col=mix(col,ringTint,clamp(ring*.68*uRings,0.,.78));" +
  "col=mix(col,uC3,clamp(clickRing*.78,0.,.85));" +
  "vec3 studioPaper=vec3(.9804,.9804,.9765);" +
  "col=mix(studioPaper,col,mix(.56,1.,vig));" +
  "col+=(hash(gl_FragCoord.xy+fract(t)*91.)-.5)*.022;" +
  "col=mix(studioPaper,col,uIntro);" +
  "}else{" +
  "col=mix(uC0,uC1,smoothstep(.0,.85,h0));" +
  "col=mix(col,uC2,smoothstep(.35,1.,dif)*.85);" +
  "col=mix(col,uC0,smoothstep(.45,.0,dif)*.55);" +
  "col+=uC3*spec*.8;" +
  "col=mix(col,uC3,line*uMesh*(.25+.75*smoothstep(.8,.0,uv.y))*(.3+.7*dif));" +
  "col+=uC3*ring*.28*uRings;" +
  "col+=uC3*clickRing*.25;" +
  "col*=mix(.55,1.,vig);" +
  "col+=(hash(gl_FragCoord.xy+fract(t)*91.)-.5)*.035;" +
  "col*=uIntro;" +
  "}" +
  "gl_FragColor=vec4(col,1.);}";

const CSS =
  ".smh-root{position:relative;width:100%;overflow:hidden;isolation:isolate;background:var(--smh-bg);color:var(--smh-text);font-family:var(--font-body,'Plus Jakarta Sans',sans-serif)}" +
  ".smh-root *{box-sizing:border-box}" +
  ".smh-host{position:absolute;inset:0;z-index:0}" +
  ".smh-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:crosshair;touch-action:pan-y}" +
  ".smh-fallback{position:absolute;inset:0;z-index:0;background:radial-gradient(120% 90% at 75% 30%,color-mix(in oklab,var(--smh-c3) 18%,var(--smh-c1)),var(--smh-bg) 74%)}" +
  ".smh-shade{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(102deg,color-mix(in oklab,var(--smh-bg) 86%,transparent) 0%,color-mix(in oklab,var(--smh-c2) 56%,transparent) 44%,color-mix(in oklab,var(--smh-c1) 12%,transparent) 74%,transparent 100%)}" +
  ".smh-root[data-mode='dark'] .smh-shade{background:linear-gradient(to bottom,var(--smh-bg) 0%,color-mix(in oklab,var(--smh-bg) 78%,transparent) 9%,transparent 26%,transparent 74%,color-mix(in oklab,var(--smh-bg) 78%,transparent) 91%,var(--smh-bg) 100%),linear-gradient(102deg,color-mix(in oklab,var(--smh-bg) 78%,transparent) 0%,transparent 62%)}" +
  ".smh-inner{position:relative;z-index:2;width:100%;max-width:1440px;margin:0 auto;display:flex;flex-direction:column;justify-content:space-between;padding:5.25rem 16px 3.25rem;pointer-events:none}" +
  "@media (min-width:640px){.smh-inner{padding:7.25rem var(--spacing-unit-lg,24px) 5rem}}" +
  "@media (min-width:1024px){.smh-inner{padding:8.25rem var(--spacing-unit-2xl,48px) 5.5rem}}" +
  ".smh-eyebrow{display:inline-flex;align-items:center;gap:8px;font-family:var(--font-mono,'JetBrains Mono',monospace);font-size:0.625rem;line-height:1.4;letter-spacing:0.07em;font-weight:500;text-transform:uppercase;color:color-mix(in oklab,var(--smh-text) 62%,transparent);max-width:100%}" +
  "@media (min-width:640px){.smh-eyebrow{gap:12px;font-size:0.6875rem;letter-spacing:0.08em}}" +
  ".smh-eyebrow-rule{width:16px;height:1px;background:var(--smh-c3);flex-shrink:0}" +
  "@media (min-width:640px){.smh-eyebrow-rule{width:24px}}" +
  ".smh-h{margin:0.875rem 0 0;font-family:var(--font-display,'Bricolage Grotesque',sans-serif);font-weight:700;font-size:clamp(2rem,9.2vw,3.5rem);line-height:1.02;letter-spacing:-0.03em;max-width:100%;text-wrap:balance;color:var(--smh-text)}" +
  "@media (min-width:640px){.smh-h{margin-top:1.25rem;font-size:clamp(2.65rem,7.2vw,5.75rem);line-height:0.98;max-width:13ch}}" +
  ".smh-h em{font-family:var(--font-editorial-serif,'Cormorant Garamond',Georgia,serif);font-style:italic;font-weight:700;font-size:1.02em;line-height:0.92;letter-spacing:-0.02em;color:var(--smh-c3);display:inline-flex;align-items:center;padding:0.04em 0.3em 0.1em;margin:0 0.04em;border:2px solid var(--smh-c3);border-radius:12px;background:color-mix(in oklab,var(--smh-bg) 76%,transparent);box-shadow:0 14px 32px -14px color-mix(in oklab,var(--smh-c3) 42%,transparent),inset 0 1px 0 rgba(255,255,255,0.88);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);vertical-align:baseline}" +
  "@media (min-width:640px){.smh-h em{padding:0.04em 0.34em 0.11em;border-radius:18px}}" +
  ".smh-root[data-mode='dark'] .smh-h em{color:var(--smh-accent2);border-color:color-mix(in oklab,var(--smh-c3) 84%,white 16%);background:rgba(10,10,10,0.72);box-shadow:0 14px 32px -14px color-mix(in oklab,var(--smh-c3) 48%,transparent),inset 0 1px 0 rgba(255,255,255,0.16)}" +
  ".smh-line{display:block;overflow:hidden;padding:0.16em 0.12em;margin:-0.16em -0.12em}" +
  ".smh-line>span{display:inline-block;transform:translateY(105%);transition:transform 1.15s cubic-bezier(.16,1,.3,1)}" +
  ".smh-in .smh-line>span{transform:none}" +
  ".smh-row{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:20px 48px;margin-top:1.5rem;padding-top:1.25rem;border-top:1px solid color-mix(in oklab,var(--smh-text) 12%,transparent)}" +
  "@media (min-width:640px){.smh-row{gap:28px 48px;margin-top:2.5rem;padding-top:1.75rem}}" +
  ".smh-desc{margin:0;max-width:46ch;font-family:var(--font-body,'Plus Jakarta Sans',sans-serif);font-size:clamp(0.9375rem,1.2vw,1.08rem);line-height:1.68;color:color-mix(in oklab,var(--smh-text) 84%,transparent);text-wrap:pretty}" +
  ".smh-ctas{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;margin-top:1.25rem;pointer-events:auto}" +
  "@media (min-width:640px){.smh-ctas{gap:12px;margin-top:1.5rem}}" +
  ".smh-fade{opacity:0;transform:translateY(14px);transition:opacity 0.9s ease 0.35s,transform 1s cubic-bezier(.16,1,.3,1) 0.35s}" +
  ".smh-in .smh-fade{opacity:1;transform:none}" +
  ".smh-btn{display:inline-flex;align-items:center;gap:10px;min-height:46px;height:48px;padding:0 18px;border-radius:999px;font-family:var(--font-label,'Plus Jakarta Sans',sans-serif);font-size:0.8125rem;letter-spacing:0.05em;font-weight:600;white-space:nowrap;flex-shrink:0;text-decoration:none;cursor:pointer;touch-action:manipulation;border:1px solid transparent;transition:transform .35s cubic-bezier(.3,1.5,.5,1),background-color .22s,color .22s,border-color .22s,box-shadow .25s}" +
  "@media (min-width:640px){.smh-btn{padding:0 24px}}" +
  ".smh-btn:active{transform:scale(.97)}" +
  ".smh-btn:focus-visible{outline:2px solid var(--smh-text);outline-offset:3px}" +
  ".smh-primary{background:var(--smh-btn-bg);color:var(--smh-btn-fg);border-color:color-mix(in oklab,var(--smh-text) 14%,transparent);box-shadow:0 16px 36px -18px color-mix(in oklab,var(--smh-text) 35%,transparent)}" +
  ".smh-primary svg{transition:transform .35s cubic-bezier(.3,1.5,.5,1),color .22s;color:var(--smh-c3)}" +
  ".smh-ghost{background:color-mix(in oklab,var(--smh-bg) 82%,transparent);color:var(--smh-text);border-color:color-mix(in oklab,var(--smh-c3) 34%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}" +
  ".smh-root[data-mode='dark'] .smh-ghost{background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.2)}" +
  ".smh-play{display:grid;place-items:center;width:22px;height:22px;margin-left:-6px;border-radius:50%;background:color-mix(in oklab,var(--smh-c3) 12%,transparent);color:var(--smh-c3);transition:background-color .22s,color .22s}" +
  ".smh-root[data-mode='dark'] .smh-play{background:color-mix(in oklab,var(--smh-c3) 22%,transparent);color:var(--smh-accent2)}" +
  "@media (hover:hover) and (pointer:fine){.smh-primary:hover{background:var(--smh-c3);color:#FFFFFF;border-color:var(--smh-c3);transform:translateY(-2px);box-shadow:0 18px 34px -14px color-mix(in oklab,var(--smh-c3) 55%,transparent)}.smh-primary:hover svg{transform:translate(2px,-2px);color:#FFFFFF}.smh-ghost:hover{background:var(--smh-c3);color:#FFFFFF;border-color:var(--smh-c3);transform:translateY(-2px)}.smh-ghost:hover .smh-play{background:rgba(255,255,255,0.22);color:#FFFFFF}}" +
  ".smh-cap{font-family:var(--font-mono,'JetBrains Mono',monospace);font-size:0.6875rem;letter-spacing:0.08em;text-transform:uppercase;color:color-mix(in oklab,var(--smh-text) 62%,transparent);text-align:right;line-height:1.7;white-space:pre-line}" +
  "@media (min-width:768px){.smh-cap{padding-right:10.5rem}}" +
  "@media (max-width:768px){.smh-cap{text-align:left}}" +
  "@media (prefers-reduced-motion:reduce){.smh-line>span,.smh-fade,.smh-btn,.smh-primary svg{transition:none}.smh-line>span,.smh-fade{opacity:1;transform:none}}";

const ArrowUpRightIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M4.5 11.5L11.5 4.5M5.5 4.5H11.5V10.5"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

function Cta({ cta, kind }: { cta: SilkCta; kind: "primary" | "ghost" }) {
  const cls = "smh-btn smh-" + kind;
  const inner =
    kind === "primary" ? (
      <>
        <span>{cta.label}</span>
        <ArrowUpRightIcon />
      </>
    ) : (
      <>
        <span className="smh-play" aria-hidden="true">
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <rect
              x="2"
              y="2"
              width="8"
              height="8"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <circle cx="6" cy="6" r="1.4" fill="currentColor" />
          </svg>
        </span>
        <span>{cta.label}</span>
      </>
    );

  return cta.href ? (
    <a className={cls} href={cta.href} onClick={cta.onClick}>
      {inner}
    </a>
  ) : (
    <button type="button" className={cls} onClick={cta.onClick}>
      {inner}
    </button>
  );
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn("silk-mesh-shader-hero:", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function SilkMeshShaderHero({
  id,
  eyebrow = "00 — Digital Architecture & Visual Direction",
  title = "Crafting\nquietly *bold* systems.",
  description = "Moko Studio is an independent creative collaboration shaping web experiences, brand identities, and motion systems where editorial discipline meets technical craft.",
  primaryCta = { label: "Explore archive", href: "#work" },
  secondaryCta,
  caption = "Web · UI/UX · Brand\nGraphic · Video",
  palette = "moko",
  speed = 0.85,
  mesh = 0.16,
  rings = true,
  height = "min(90svh, 880px)",
  className,
  topSlot,
  backgroundSlot,
  accentSlot,
  sectionRef,
}: SilkMeshShaderHeroProps) {
  const root = React.useRef<HTMLElement | null>(null);
  const host = React.useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  const setSectionRef = React.useCallback(
    (node: HTMLElement | null) => {
      root.current = node;
      if (!sectionRef) return;
      if (typeof sectionRef === "function") {
        sectionRef(node);
      } else {
        (sectionRef as React.MutableRefObject<HTMLElement | null>).current = node;
      }
    },
    [sectionRef]
  );

  const pal: SilkPalette =
    typeof palette === "string"
      ? SILK_PALETTES[palette] || SILK_PALETTES.moko
      : palette;
  const isLight = pal.mode === "light";
  const accent2 = pal.secondaryAccent || pal.colors[3];

  // Uniform inputs live in a ref so prop changes don't rebuild the GL context.
  const live = React.useRef({ pal, speed, mesh, rings, isLight, accent2 });
  live.current = { pal, speed, mesh, rings, isLight, accent2 };

  React.useEffect(() => {
    const el = root.current;
    const holder = host.current;
    if (!el || !holder) return;

    const cv = document.createElement("canvas");
    cv.className = "smh-canvas";
    holder.appendChild(cv);

    const gl = cv.getContext("webgl", {
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });

    if (!gl) {
      cv.remove();
      setFailed(true);
      setReady(true);
      return;
    }

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      cv.remove();
      setFailed(true);
      setReady(true);
      return;
    }

    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );

    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = {
      res: u("uRes"),
      time: u("uTime"),
      mouse: u("uMouse"),
      hover: u("uHover"),
      intro: u("uIntro"),
      c0: u("uC0"),
      c1: u("uC1"),
      c2: u("uC2"),
      c3: u("uC3"),
      accent2: u("uAccent2"),
      mesh: u("uMesh"),
      rings: u("uRings"),
      light: u("uLight"),
      click: u("uClick"),
      clickAge: u("uClickAge"),
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const size = { w: 1, h: 1, left: 0, top: 0 };
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, hover: 0, thover: 0 };
    const click = { x: 9, y: 9, at: -100 };
    let raf = 0;
    let running = false;
    let onScreen = true;
    let t = 0;
    let last = performance.now();
    let intro = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const L = live.current;
      if (!reduce.matches) t += dt * L.speed;
      intro = reduce.matches ? 1 : Math.min(1, (now - start) / 1400);
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      pointer.hover += (pointer.thover - pointer.hover) * 0.05;
      const c = L.pal.colors.map(hexToRgb);
      const a2 = hexToRgb(L.accent2);

      gl.uniform2f(U.res, cv.width, cv.height);
      gl.uniform1f(U.time, t + 11);
      gl.uniform2f(U.mouse, pointer.x, pointer.y);
      gl.uniform1f(U.hover, reduce.matches ? 0 : pointer.hover);
      gl.uniform1f(U.intro, 1 - Math.pow(1 - intro, 3));
      gl.uniform3f(U.c0, c[0][0], c[0][1], c[0][2]);
      gl.uniform3f(U.c1, c[1][0], c[1][1], c[1][2]);
      gl.uniform3f(U.c2, c[2][0], c[2][1], c[2][2]);
      gl.uniform3f(U.c3, c[3][0], c[3][1], c[3][2]);
      gl.uniform3f(U.accent2, a2[0], a2[1], a2[2]);
      gl.uniform1f(U.mesh, L.mesh);
      gl.uniform1f(U.rings, L.rings && !reduce.matches ? 1 : 0);
      gl.uniform1f(U.light, L.isLight ? 1 : 0);
      gl.uniform2f(U.click, click.x, click.y);
      gl.uniform1f(U.clickAge, (now - click.at) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const measure = () => {
      const r = cv.getBoundingClientRect();
      size.w = r.width;
      size.h = r.height;
      size.left = r.left;
      size.top = r.top;
      cv.width = backing(r.width, window.devicePixelRatio);
      cv.height = backing(r.height, window.devicePixelRatio);
      gl.viewport(0, 0, cv.width, cv.height);
      if (!running) draw(performance.now());
    };

    const loop = (now: number) => {
      draw(now);
      raf = running ? requestAnimationFrame(loop) : 0;
    };

    const sync = () => {
      const want = onScreen && !document.hidden && !reduce.matches;
      if (want && !running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(loop);
      } else if (!want && running) {
        running = false;
        cancelAnimationFrame(raf);
        draw(performance.now());
      }
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = cv.getBoundingClientRect();
      size.left = r.left;
      size.top = r.top;
      pointer.thover = 1;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const [x, y] = toShader(
        e.clientX - size.left,
        e.clientY - size.top,
        size.w,
        size.h
      );
      pointer.tx = x;
      pointer.ty = y;
    };

    const onLeave = () => {
      pointer.thover = 0;
    };

    const onDown = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      size.left = r.left;
      size.top = r.top;
      const [x, y] = toShader(
        e.clientX - size.left,
        e.clientY - size.top,
        size.w,
        size.h
      );
      click.x = x;
      click.y = y;
      click.at = performance.now();
    };

    const ro = new ResizeObserver(measure);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    io.observe(el);

    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    cv.addEventListener("pointerenter", onEnter);
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerleave", onLeave);
    cv.addEventListener("pointerdown", onDown);

    measure();
    sync();
    setReady(true);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
      cv.removeEventListener("pointerenter", onEnter);
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerleave", onLeave);
      cv.removeEventListener("pointerdown", onDown);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      cv.remove();
    };
  }, []);

  const lines = title.split("\n");

  const rootStyle = {
    minHeight: height,
    "--smh-bg": isLight ? "#FAFAF9" : pal.colors[0],
    "--smh-c0": pal.colors[0],
    "--smh-c1": pal.colors[1],
    "--smh-c2": pal.colors[2],
    "--smh-c3": pal.colors[3],
    "--smh-accent2": accent2,
    "--smh-text": pal.text,
    "--smh-btn-bg": isLight ? "#111111" : pal.text,
    "--smh-btn-fg": isLight ? "#FFFFFF" : pal.colors[0],
  } as React.CSSProperties;

  return (
    <section
      ref={setSectionRef}
      id={id}
      data-mode={isLight ? "light" : "dark"}
      data-surface-tone={isLight ? "light" : "dark"}
      className={
        "smh-root" +
        (ready ? " smh-in" : "") +
        (className ? " " + className : "")
      }
      style={rootStyle}
    >
      <style>{CSS}</style>
      {failed ? <div className="smh-fallback" aria-hidden="true" /> : null}
      <div ref={host} className="smh-host" aria-hidden="true" />
      <div className="smh-shade" aria-hidden="true" />
      {backgroundSlot}
      {accentSlot}

      <div className="smh-inner" style={{ minHeight: height }}>
        <div className="w-full">
          {topSlot}

          {eyebrow ? (
            <div className="smh-eyebrow smh-fade">
              <span className="smh-eyebrow-rule" aria-hidden="true" />
              <span>{eyebrow}</span>
            </div>
          ) : null}

          <h1 className="smh-h">
            {lines.map((line, i) => (
              <span className="smh-line" key={i}>
                <span
                  data-smh-line={i}
                  className="will-change-transform"
                  style={{ transitionDelay: 0.1 + i * 0.1 + "s" }}
                >
                  {runs(line).map((r, j) =>
                    r.em ? (
                      <em key={j}>{r.text}</em>
                    ) : (
                      <React.Fragment key={j}>{r.text}</React.Fragment>
                    )
                  )}
                </span>
              </span>
            ))}
          </h1>
        </div>

        <div className="smh-row w-full">
          <div>
            {description ? (
              <p className="smh-desc smh-fade">{description}</p>
            ) : null}
            {primaryCta || secondaryCta ? (
              <div className="smh-ctas smh-fade">
                {primaryCta ? <Cta cta={primaryCta} kind="primary" /> : null}
                {secondaryCta ? <Cta cta={secondaryCta} kind="ghost" /> : null}
              </div>
            ) : null}
          </div>

          {caption ? (
            <div className="smh-cap smh-fade" aria-label="Studio disciplines">
              {caption}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default SilkMeshShaderHero;
