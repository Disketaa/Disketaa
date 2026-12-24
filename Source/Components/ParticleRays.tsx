'use client';

// Inspired by the Raycast Agents hero — https://www.raycast.com/agents
import { useEffect, useRef, useState } from 'react';
import { observeScannerRaster, scannerRasterGrid, semanticRgb } from './PixelDitherRaster.ts';
import { linkWebGlShader } from './WebGlShader.ts';
import { bayerThresholdGlsl } from './PixelBayer.ts';
import type { ParticleRaysSettings } from './ParticleRaysStore.ts';

const field = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform vec2 source;
uniform vec2 scale;
uniform mat2 rotation;
uniform float time;
uniform float rays;
uniform float intensity;
uniform vec3 tint;

${bayerThresholdGlsl}
float bell(float x) { return exp(-x*x); }
float hash(float n) {
  vec3 v = fract(vec3(n) * vec3(.1031, .11369, .13787));
  v += dot(v, v.yzx + 19.19);
  return fract((v.x + v.y) * v.z);
}

// Project through a moving aperture. Each slit has a fine core and a diffuse shoulder.
// Adapt the licensed aperture to a 180-degree radial fan, opening upward from the bottom contact section.
float aperture(vec2 p) {
  if(p.y<0.)return 0.;
  float x=atan(p.x,max(.0001,p.y))*rays/3.14159265;
  float slit=floor(x+.5);
  float seed=hash(slit+24.);
  float shift=.035*sin(slit*4.1+time*.24)+.025*sin(time*.51+seed*31.);
  float d=x-slit-shift;
  float shaft=bell(d/(.12+.18*seed));
  float flutter=.88+.12*sin(time*.46+seed*47.);
  return shaft*flutter*(.55+seed);
}
float illumination(vec2 p,float shafts) {
  if(p.y<0.)return 0.;
  float r=length(p);
  float fade=(1.-smoothstep(.15,1.05,r))*smoothstep(0.,.04,r);
  return (.045+.72*shafts)*fade+ .15*bell(r*9.);
}

`;

const screenVertex = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p, 0., 1.);
}`;

const beamFragment =
  field +
  `
out vec4 fragColor;
void main() {
  vec2 point = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / resolution.y;
  vec2 p = ((point - source) * rotation) / scale;
  float beam = illumination(p, aperture(p));
  float energy = beam * intensity;
  float coverage=clamp(energy*.65,0.,.50);
  float alpha=step(bayerThreshold(gl_FragCoord.xy,vec2(1.0)),coverage);
  fragColor=vec4(tint*alpha,alpha);
}`;

const dustVertex =
  field +
  `
uniform vec3 dustColor;
out vec2 uv;
out float inkAlpha;
out float focus;

void main() {
  float id = float(gl_InstanceID) + 1.;
  float phase = hash(id + 50231.) * 6.2831853;
  float depth = hash(id + 981.) * 2. - 1.;
  float z = depth * depth;
  float radius=fract(hash(id*1.21)+time*(.014+.009*depth));
  float theta=(hash(id+7777.)-.5)*3.14159265;
  float x=sin(theta)*radius;
  float y=cos(theta)*radius;
  vec2 p=vec2(x,y);
  vec2 drift = vec2(sin(time * .39 + y * 18. + phase), cos(time * .26 + x * 25. + phase));
  p += (.01 + .018 * z) * drift;
  vec2 point = source + rotation * (p * scale);
  float seed = hash(id + 2488.);
  float twinkle = .5 + .5 * sin(time * (1.2 + 2.1 * seed) + phase * 7.);
  vec2 trail = vec2(.00048, .00041) * vec2(drift.x, sin(phase * 11.));

  float shafts = aperture(p);
  float beam = illumination(p, shafts);
  float lit = (.34 + .66 * bell(p.x / (.17 + .25 * max(0.,p.y)))) * (1. - smoothstep(.53, 1.03, p.y));
  float power = (.16 + 1.05 * beam + .64 * lit + shafts * .58) * smoothstep(-.095, .03, p.y)
              * (1. - smoothstep(.78, 1.03, p.y)) * bell((p.y - .36) * 1.6);
  power *= (.09 + .41 * seed * seed + .52 * pow(seed, 16.)) * (.54 + .46 * twinkle);
  power *= .22 + .44 * smoothstep(.02, .24, p.y) + .49 * smoothstep(.5,.8,p.y);
  power *= .855 + .82 * shafts - .40 * bell(p.x / (.035 + .07 * p.y)) * bell(p.y * 3.);
  power *= 1. + .43 * bell((p.y - .21) * 6.) * bell((abs(p.x) - .13) * 12.);
  power *= intensity;

  float blur = pow(z, 5.);
  float sharp = .00043 + .00079 * hash(id + 521.) + .0001 * seed;
  float width = sharp + .0064 * blur;
  float sigma = max(.60 / resolution.y, width);
  float streak = length(trail);
  float major = sigma + streak;
  focus = 1. - blur;
  power *= (.88 / (1. + 6. * blur)) * min(1., width / sigma) * pow(sigma / major, .91);
  inkAlpha=power;

  vec2 along = streak > .0000001 ? trail / streak : vec2(1., 0.);
  vec2 across = vec2(-along.y, along.x);
  // Trim the transparent margins on dim, out-of-focus particles before rasterization.
  float extent = min(5., 3.4 + 6. * power);
  uv = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.) * extent;
  point += along * (uv.x * major) + across * (uv.y * sigma);
  gl_Position = vec4(point * vec2(2. * resolution.y / resolution.x, -2.) + vec2(-1.,1.), 0., 1.);
}`;

const dustFragment = `#version 300 es
precision highp float;
in vec2 uv;
in float inkAlpha;
in float focus;
uniform bool light;
uniform vec3 dustColor;
${bayerThresholdGlsl}
out vec4 fragColor;
void main() {
  float d = dot(uv, uv);
  float soft = .54 * (1. - smoothstep(.36, 1.7, d));
  float spot = mix(soft, exp(-.72 * d), focus);
  float energy = inkAlpha * (spot + .155 * exp(-.14 * d));
  if(bayerThreshold(gl_FragCoord.xy,vec2(1.0))>clamp(energy*.8,0.,.5))discard;
  fragColor=vec4(dustColor,1.);
}`;

export default function ParticleRays({ settings }: { settings: ParticleRaysSettings }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const [generation, setGeneration] = useState(0);
  const current = useRef(settings);

  useEffect(() => {
    current.current = settings;
    wakeRef.current?.();
  }, [settings]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
    });
    const host = canvas?.parentElement;
    if (!gl || !canvas || !host) return;
    const scanner = document.querySelector<HTMLCanvasElement>('[data-pixel-scanner] canvas');

    const beam = linkWebGlShader(gl, screenVertex, beamFragment);
    const dust = linkWebGlShader(gl, dustVertex, dustFragment);
    if (!beam || !dust) {
      if (beam) gl.deleteProgram(beam.program);
      if (dust) gl.deleteProgram(dust.program);
      return;
    }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const rotation = new Float32Array([-1, -Math.sin(Math.PI), Math.sin(Math.PI), -1]);
    const colors = getComputedStyle(document.documentElement);
    const tint = semanticRgb('--color-divider', colors).map((n) => n / 255);
    const particleColor = semanticRgb('--color-muted', colors).map((n) => n / 255);
    let visible = false;
    let contextLost = false;
    let resizePending = true;
    let raf = 0;
    let last = 0;
    let time = 0;
    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden || contextLost) {
        canvas.removeAttribute('data-rays-running');
        return;
      }
      if (resizePending) {
        const bounds = host.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const grid = scannerRasterGrid(bounds, scanner);
        if (canvas.width !== grid.width) canvas.width = grid.width;
        if (canvas.height !== grid.height) canvas.height = grid.height;
        canvas.style.width = String(grid.width * grid.stepX) + 'px';
        canvas.style.height = String(grid.height * grid.stepY) + 'px';
        canvas.style.left = String(grid.left) + 'px';
        canvas.style.top = String(grid.top) + 'px';
        gl.viewport(0, 0, canvas.width, canvas.height);
        resizePending = false;
      }
      const s = current.current;
      const aspect = canvas.width / canvas.height;
      const width = Math.max(0.01, s.spread) * aspect * 0.58;
      const height = Math.max(0.01, s.length);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (!motion.matches) time += dt * Math.max(s.speed, 0);

      const bind = ({ program, uniforms }: NonNullable<ReturnType<typeof linkWebGlShader>>) => {
        gl.useProgram(program);
        gl.uniform2f(uniforms.get('resolution') ?? null, canvas.width, canvas.height);
        gl.uniform2f(uniforms.get('source') ?? null, aspect / 2, 1);
        gl.uniformMatrix2fv(uniforms.get('rotation') ?? null, false, rotation);
        gl.uniform2f(uniforms.get('scale') ?? null, width, height);
        gl.uniform1f(uniforms.get('time') ?? null, time);
        gl.uniform1f(uniforms.get('rays') ?? null, Math.max(1, s.rayCount));
        gl.uniform1f(uniforms.get('intensity') ?? null, Math.max(0, s.intensity));
        gl.uniform3fv(uniforms.get('tint') ?? null, tint);
      };

      gl.disable(gl.BLEND);
      bind(beam);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (s.particleCount > 0) {
        bind(dust);
        gl.uniform3fv(dust.uniforms.get('dustColor') ?? null, particleColor);
        gl.drawArraysInstanced(
          gl.TRIANGLE_STRIP,
          0,
          4,
          Math.min(2000, Math.floor(s.particleCount)),
        );
      }
      if (!motion.matches && s.speed > 0) {
        raf = requestAnimationFrame(frame);
      } else canvas.removeAttribute('data-rays-running');
    };

    const wake = () => {
      if (raf || !visible || document.hidden || contextLost) return;
      last = performance.now();
      canvas.setAttribute('data-rays-running', '');
      raf = requestAnimationFrame(frame);
    };
    wakeRef.current = wake;
    const resize = () => {
      resizePending = true;
      wake();
    };
    const lost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const restored = () => {
      setGeneration((n) => n + 1);
    };
    const stopRaster = observeScannerRaster(host, scanner, resize);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (!visible) {
        cancelAnimationFrame(raf);
        raf = 0;
        canvas.removeAttribute('data-rays-running');
      }
      wake();
    });
    intersection.observe(host);

    const events = new AbortController();
    const options = { passive: true, signal: events.signal };
    document.addEventListener('visibilitychange', wake, options);
    motion.addEventListener('change', wake, options);
    canvas.addEventListener('webglcontextlost', lost, { signal: events.signal });
    canvas.addEventListener('webglcontextrestored', restored, options);
    wake();

    return () => {
      wakeRef.current = null;
      events.abort();
      stopRaster();
      intersection.disconnect();
      cancelAnimationFrame(raf);
      if (!contextLost) {
        gl.deleteProgram(beam.program);
        gl.deleteProgram(dust.program);
      }
    };
  }, [generation]);

  return <canvas ref={canvasRef} className="particle-rays" aria-hidden="true" />;
}
