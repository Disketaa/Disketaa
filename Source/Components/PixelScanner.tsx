/*
 * Based on React Bits Scanner (https://reactbits.dev/backgrounds/scanner).
 * Copyright (c) 2026 David Haz. MIT + Commons Clause License Condition v1.0.
 * License: https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md
 */
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import type { CSSProperties } from 'react';
import { onSiteMotionReady } from './AnimationStartup.ts';
import { FRAGMENT, INTRO_SECONDS, MAX_PINGS, VERTEX } from './PixelScannerShader.ts';
import {
  getPixelScannerSettings,
  getServerPixelScannerSettings,
  subscribePixelScannerSettings,
} from './PixelScannerStore.ts';
import type {
  ClickEffect,
  PixelScannerSettings,
  PixelSize,
  ScanDirection,
} from './PixelScannerStore.ts';

const SCROLL_PARALLAX = 0.12;
const SCROLL_FADE_START = 0.3;
const SCROLL_FADE_END = 0.6;

const DIRECTIONS: Record<ScanDirection, number> = {
  vertical: 0,
  horizontal: 1,
  diagonal: 2,
};

type ScannerSettings = {
  color1: string;
  color2: string;
  color3: string;
  speed: number;
  sweepSpeed: number;
  sweepWidth: number;
  trail: number;
  scale: number;
  frequency: number;
  ripple: number;
  bandDensity: number;
  lineWidth: number;
  glow: number;
  direction: number;
  accentOffset: number;
  brightness: number;
  vignette: number;
  scanline: number;
  grain: number;
  opacity: number;
  mouseInteraction: boolean;
  mouseRadius: number;
  mouseStrength: number;
  attract: boolean;
  clickEffect: ClickEffect;
  intro: boolean;
  lightMode: boolean;
  dpr: number;
  pixelSize: PixelSize;
  paused: boolean;
};

type LinkedShader = {
  program: WebGLProgram;
  uniforms: Map<string, WebGLUniformLocation | null>;
};

type Rgb = [number, number, number];

type ColorResolver = {
  resolve: (value: string) => Rgb;
  clear: () => void;
  dispose: () => void;
};

const hostStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 0,
  overflow: 'hidden',
  pointerEvents: 'none',
};

const canvasStyle: CSSProperties = {
  display: 'block',
  imageRendering: 'pixelated',
  width: '100%',
  height: '100%',
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function createScannerSettings(settings: PixelScannerSettings): ScannerSettings {
  const { props } = settings;
  return {
    color1: props.color1,
    color2: props.color2,
    color3: props.color3,
    speed: props.speed,
    sweepSpeed: props.sweepSpeed,
    sweepWidth: 1.6,
    trail: 0.5,
    scale: 1.5,
    frequency: 2,
    ripple: 0.22,
    bandDensity: props.bandDensity,
    lineWidth: 1.2,
    glow: props.glow,
    direction: DIRECTIONS[props.scanDirection],
    accentOffset: 0.7,
    brightness: 1,
    vignette: 0.3,
    scanline: 0.5,
    grain: props.grain ? 0.04 : 0,
    opacity: settings.opacity,
    mouseInteraction: props.mouseInteraction,
    mouseRadius: 0.5,
    mouseStrength: 0.7,
    attract: false,
    clickEffect: props.clickEffect,
    intro: props.intro,
    lightMode: false,
    dpr: props.dpr,
    pixelSize: props.pixelSize,
    paused: settings.paused,
  };
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) as boolean) return shader;
  gl.deleteShader(shader);
  return null;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  return gl.createProgram();
}

function link(gl: WebGL2RenderingContext): LinkedShader | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = createProgram(gl);
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    if (program) gl.deleteProgram(program);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!(gl.getProgramParameter(program, gl.LINK_STATUS) as boolean)) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < total; i += 1) {
    const info = gl.getActiveUniform(program, i);
    if (info) {
      uniforms.set(info.name.replace(/\[0\]$/, ''), gl.getUniformLocation(program, info.name));
    }
  }
  return { program, uniforms };
}

function hexRgb(value: string): Rgb | null {
  const match = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(value.trim());
  const source = match?.[1];
  if (!source) return null;
  const digits =
    source.length === 3 || source.length === 4
      ? source
          .slice(0, 3)
          .split('')
          .map((character) => character + character)
          .join('')
      : source.slice(0, 6);
  const number = Number.parseInt(digits, 16);
  if (Number.isNaN(number)) return null;
  return [((number >> 16) & 255) / 255, ((number >> 8) & 255) / 255, (number & 255) / 255];
}

function createColorResolver(): ColorResolver {
  const probe = document.createElement('span');
  probe.style.display = 'none';
  document.body.append(probe);
  const cache = new Map<string, Rgb>();

  function resolve(value: string): Rgb {
    const cached = cache.get(value);
    if (cached) return cached;
    let rgb = hexRgb(value);
    if (!rgb) {
      probe.style.color = value;
      const channels = getComputedStyle(probe)
        .color.match(/[\d.]+/g)
        ?.slice(0, 3)
        .map(Number);
      if (channels?.length === 3) {
        const [red = 255, green = 255, blue = 255] = channels;
        rgb = [red / 255, green / 255, blue / 255];
      }
    }
    const result = rgb ?? [1, 1, 1];
    cache.set(value, result);
    return result;
  }

  return {
    resolve,
    clear() {
      cache.clear();
    },
    dispose() {
      cache.clear();
      probe.remove();
    },
  };
}

export function PixelScanner() {
  const storedSettings = useSyncExternalStore(
    subscribePixelScannerSettings,
    getPixelScannerSettings,
    getServerPixelScannerSettings,
  );
  const settings = useMemo(() => createScannerSettings(storedSettings), [storedSettings]);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
    });
    if (!container || !canvas || !gl) return undefined;
    const shader = link(gl);
    if (!shader) return undefined;
    const vao = gl.createVertexArray();
    const colorResolver = createColorResolver();
    const uniform = (name: string): WebGLUniformLocation | null =>
      shader.uniforms.get(name) ?? null;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduce = motionQuery.matches;
    let scrollY = window.scrollY;
    let maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    let backgroundCleared = false;
    const view = { width: 1, height: 1, ratio: 1 };
    const pointer = { x: 0, y: 0, inside: false };
    const mouse = { x: 0, y: 0, ready: false };
    const pings = new Float32Array(MAX_PINGS * 3);
    for (let k = 0; k < MAX_PINGS; k += 1) pings[k * 3 + 2] = -1;
    let pingIndex = 0;
    let presence = 0;
    let wave = 0;
    let sweep = -0.39;
    let clock = 0;
    let introClock = settingsRef.current.intro && !reduce && !settingsRef.current.paused ? 0 : 1;
    let previousIntro = settingsRef.current.intro;
    let raf = 0;
    let last = 0;
    let visible = true;
    let quiet = 0;
    let motionReady = false;
    let sizedDpr = settingsRef.current.dpr;

    const toUv = (x: number, y: number): [number, number] => [
      (x * 2 - view.width) / view.height,
      (view.height - y * 2) / view.height,
    ];

    const scrollVisibility = () => {
      const progress = maxScroll > 0 ? clamp(scrollY / maxScroll, 0, 1) : 0;
      const fade = clamp(
        (SCROLL_FADE_END - progress) / (SCROLL_FADE_END - SCROLL_FADE_START),
        0,
        1,
      );
      return fade * fade * (3 - 2 * fade);
    };

    const isDrawable = () => settingsRef.current.opacity > 0 && scrollVisibility() > 0;

    const draw = () => {
      const current = settingsRef.current;
      const visibility = scrollVisibility();
      const hidden = current.opacity <= 0 || visibility <= 0;
      if (hidden && backgroundCleared) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      backgroundCleared = hidden;
      if (backgroundCleared) return;
      gl.useProgram(shader.program);
      gl.uniform2f(uniform('uResolution'), canvas.width, canvas.height);
      gl.uniform1f(uniform('uWave'), wave);
      gl.uniform1f(uniform('uSweep'), sweep);
      gl.uniform1f(uniform('uSweepWidth'), current.sweepWidth);
      gl.uniform1f(uniform('uTrail'), current.trail);
      gl.uniform1f(uniform('uScale'), current.scale);
      gl.uniform1f(
        uniform('uScrollOffset'),
        reduce ? 0 : (2 * scrollY * SCROLL_PARALLAX) / view.height,
      );
      gl.uniform1f(uniform('uFrequency'), current.frequency);
      gl.uniform1f(uniform('uRipple'), current.ripple);
      gl.uniform1f(uniform('uDensity'), current.bandDensity);
      gl.uniform1f(uniform('uLineWidth'), current.lineWidth * view.ratio);
      gl.uniform1f(uniform('uGlow'), current.glow);
      gl.uniform1f(uniform('uDirection'), current.direction);
      gl.uniform1f(uniform('uAccentOffset'), current.accentOffset);
      gl.uniform1f(uniform('uBrightness'), current.brightness);
      gl.uniform1f(uniform('uVignette'), current.vignette);
      gl.uniform1f(uniform('uOpacity'), current.opacity);
      gl.uniform1f(uniform('uDitherVisibility'), visibility);
      gl.uniform1f(uniform('uScanline'), current.scanline);
      gl.uniform1f(uniform('uRatio'), view.ratio);
      gl.uniform1f(uniform('uGrain'), current.grain);
      gl.uniform1f(uniform('uTime'), clock);
      gl.uniform2f(uniform('uMouse'), mouse.x, mouse.y);
      gl.uniform1f(uniform('uPresence'), current.mouseInteraction ? presence : 0);
      gl.uniform1f(uniform('uMouseRadius'), current.mouseRadius);
      gl.uniform1f(uniform('uMouseStrength'), current.mouseStrength);
      gl.uniform1f(uniform('uAttract'), current.attract ? 1 : 0);
      gl.uniform3fv(uniform('uPings'), pings);
      gl.uniform1f(uniform('uIntro'), introClock);
      gl.uniform1f(uniform('uLightMode'), current.lightMode ? 1 : 0);
      gl.uniform3fv(uniform('uColor1'), colorResolver.resolve(current.color1));
      gl.uniform3fv(uniform('uColor2'), colorResolver.resolve(current.color2));
      gl.uniform3fv(uniform('uColor3'), colorResolver.resolve(current.color3));
      gl.uniform1f(uniform('uPixelSize'), current.pixelSize);
      gl.uniform2f(uniform('uPixelRatio'), canvas.width / view.width, canvas.height / view.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resize = () => {
      const current = settingsRef.current;
      sizedDpr = current.dpr;
      view.width = Math.max(1, container.clientWidth);
      view.height = Math.max(1, container.clientHeight);
      view.ratio = Math.min(current.dpr || window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(view.width * view.ratio));
      canvas.height = Math.max(1, Math.round(view.height * view.ratio));
      backgroundCleared = false;
      draw();
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const current = settingsRef.current;
      if (current.dpr !== sizedDpr) resize();
      if (!isDrawable()) {
        draw();
        last = 0;
        return;
      }
      if (current.intro && !previousIntro && !reduce) introClock = 0;
      if (!current.intro) introClock = 1;
      previousIntro = current.intro;
      const dt = last ? clamp((now - last) / 1000, 0, 1 / 20) : 1 / 60;
      last = now;
      let busy = false;

      if (!current.paused && !reduce) {
        clock += dt;
        wave += dt * current.speed;
        sweep += dt * current.sweepSpeed;
        if (introClock < 1) introClock = Math.min(1, introClock + dt / INTRO_SECONDS);
        const target = toUv(pointer.x, pointer.y);
        const follow = 1 - Math.exp(-dt / 0.09);
        mouse.x += (target[0] - mouse.x) * follow;
        mouse.y += (target[1] - mouse.y) * follow;
        presence +=
          ((pointer.inside && current.mouseInteraction ? 1 : 0) - presence) *
          (1 - Math.exp(-dt / 0.3));
        busy =
          current.speed !== 0 || current.sweepSpeed !== 0 || introClock < 1 || presence > 0.001;
        for (let k = 0; k < MAX_PINGS; k += 1) {
          const age = pings[k * 3 + 2] ?? -1;
          if (age < 0) continue;
          const nextAge = age + dt;
          pings[k * 3 + 2] = nextAge > 4 ? -1 : nextAge;
          if (nextAge <= 4) busy = true;
        }
      }

      draw();
      if (current.paused || reduce) return;
      quiet = busy ? 0 : quiet + dt;
      if (quiet < 0.5) raf = requestAnimationFrame(frame);
    };

    function wake() {
      quiet = 0;
      if (
        motionReady &&
        !raf &&
        visible &&
        !document.hidden &&
        (isDrawable() || !backgroundCleared)
      ) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    }

    const locate = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      return { x, y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
    };

    const onPointerMove = (event: PointerEvent) => {
      const { x, y, inside } = locate(event);
      const was = pointer.inside;
      pointer.inside = inside;
      if (inside) {
        pointer.x = x;
        pointer.y = y;
        if (!was || !mouse.ready) {
          const [ux, uy] = toUv(x, y);
          mouse.x = ux;
          mouse.y = uy;
          mouse.ready = true;
        }
      }
      if (inside || was) wake();
    };

    const onPointerDown = (event: PointerEvent) => {
      const current = settingsRef.current;
      if (current.paused || current.clickEffect !== 'ping' || reduce) return;
      const { x, y, inside } = locate(event);
      if (!inside) return;
      const [ux, uy] = toUv(x, y);
      pings[pingIndex * 3] = ux;
      pings[pingIndex * 3 + 1] = uy;
      pings[pingIndex * 3 + 2] = 0;
      pingIndex = (pingIndex + 1) % MAX_PINGS;
      wake();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      wake();
    };

    const onScroll = () => {
      const wasVisible = isDrawable();
      scrollY = window.scrollY;
      if (wasVisible || isDrawable()) wake();
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else wake();
    };

    const onMotionChange = () => {
      reduce = motionQuery.matches;
      if (reduce) introClock = 1;
      wake();
    };

    const resizeObserver = new ResizeObserver((entries) => {
      maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (entries.some((entry) => entry.target === container)) resize();
      wake();
    });
    resizeObserver.observe(container);
    resizeObserver.observe(document.body);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    intersection.observe(container);
    const colorObserver = new MutationObserver(() => {
      colorResolver.clear();
      wake();
    });
    colorObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style'],
    });
    motionQuery.addEventListener('change', onMotionChange);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    resize();
    wakeRef.current = wake;
    const stopStartup = onSiteMotionReady(() => {
      motionReady = true;
      wake();
    });

    return () => {
      stopStartup();
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      resizeObserver.disconnect();
      intersection.disconnect();
      colorObserver.disconnect();
      colorResolver.dispose();
      motionQuery.removeEventListener('change', onMotionChange);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(shader.program);
      if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  useEffect(() => {
    wakeRef.current?.();
  }, [settings]);

  return (
    <div ref={containerRef} style={hostStyle} aria-hidden="true" data-pixel-scanner>
      <canvas ref={canvasRef} style={canvasStyle} />
    </div>
  );
}
