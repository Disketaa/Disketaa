export const MAX_PINGS = 6;
const MAX_PINGS_GLSL = String(MAX_PINGS);
export const INTRO_SECONDS = 2;

export const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uWave;
uniform float uSweep;
uniform float uSweepWidth;
uniform float uTrail;
uniform float uScale;
uniform float uScrollOffset;
uniform float uFrequency;
uniform float uRipple;
uniform float uDensity;
uniform float uLineWidth;
uniform float uGlow;
uniform float uDirection;
uniform float uAccentOffset;
uniform float uBrightness;
uniform float uVignette;
uniform float uOpacity;
uniform float uDitherVisibility;
uniform float uScanline;
uniform float uRatio;
uniform float uGrain;
uniform float uTime;
uniform vec2 uMouse;
uniform float uPresence;
uniform float uMouseRadius;
uniform float uMouseStrength;
uniform float uAttract;
uniform vec3 uPings[${MAX_PINGS_GLSL}];
uniform float uIntro;
uniform float uLightMode;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform float uPixelSize;
uniform vec2 uPixelRatio;

out vec4 fragColor;

const float MAX_DITHER_COVERAGE = 0.5;

vec2 pixelGridSize() {
  return max(floor(uPixelSize * uPixelRatio + 0.5), vec2(1.0));
}

float bayerThreshold(vec2 coord) {
  const int bayer[16] = int[16](
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5
  );
  ivec2 cell = ivec2(mod(floor(coord / pixelGridSize()), vec2(4.0)));
  return (float(bayer[cell.y * 4 + cell.x]) + 0.5) / 16.0;
}

vec4 ditheredColor(vec3 color, float alpha, float threshold) {
  float density = min(alpha, MAX_DITHER_COVERAGE) * uDitherVisibility;
  if (threshold >= density) discard;
  return vec4(clamp(color, 0.0, 1.0) * uOpacity, uOpacity);
}

vec2 quantizeFrag(vec2 coord) {
  if (uPixelSize <= 1.0) return coord;
  vec2 size = pixelGridSize();
  return (floor(coord / size) + 0.5) * size;
}

vec2 fragToUv(vec2 coord) {
  return (coord * 2.0 - uResolution) / uResolution.y;
}

vec2 quantizeUv(vec2 coord) {
  if (uPixelSize <= 1.0) return coord;
  vec2 frag = (coord * uResolution.y + uResolution) * 0.5;
  return fragToUv(quantizeFrag(frag));
}

float pixelFootprint() {
  float footprint = 2.0 * uDensity * pixelGridSize().y
    / (uResolution.y * max(uScale, 0.001));
  if (uDirection > 1.5) footprint *= 1.41421356;
  return max(footprint, 1e-5);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float signal(vec2 p, float t) {
  float w = sin(p.x * 1.3 + t * 0.7);
  w += sin(p.y * 1.7 - t * 0.52) * 0.8;
  w += sin((p.x + p.y) * 0.9 + t * 0.91) * 0.6;
  w += sin((p.x - p.y) * 1.53 - t * 0.63) * 0.42;
  return w * 0.35;
}

float smoother(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

vec2 axes(vec2 p) {
  if (uDirection < 0.5) return vec2(p.y, p.x);
  if (uDirection < 1.5) return vec2(p.x, -p.y);
  return vec2((p.x + p.y) * 0.70710678, (p.x - p.y) * 0.70710678);
}

float coverage(float lc, float width) {
  float fw = uPixelSize > 1.0 ? pixelFootprint() : max(fwidth(lc), 1e-5);
  float dist = abs(fract(lc + 0.5) - 0.5) / fw;
  return step(dist, width * 0.5);
}

void main() {
  // Coverage is capped even without scrolling; fade all line alpha through the same grid.
  float threshold = bayerThreshold(gl_FragCoord.xy);
  if (threshold >= MAX_DITHER_COVERAGE * uDitherVisibility) discard;
  vec2 pixelCoord = quantizeFrag(gl_FragCoord.xy);
  vec2 uv = fragToUv(pixelCoord);
  // Shift only the sampled world, not the viewport-aligned pixel cells.
  vec2 scroll = vec2(0.0, uScrollOffset);
  vec2 p = (uv - scroll) / max(uScale, 0.001);
  vec2 ax = axes(p);

  float sig = signal(p * uFrequency, uWave);
  float coord = ax.x + sig * uRipple;

  vec2 mp = (quantizeUv(uMouse) - scroll) / max(uScale, 0.001);
  vec2 md = p - mp;
  float radius = max(uMouseRadius / max(uScale, 0.001), 0.01);
  float lens = exp(-dot(md, md) / (radius * radius)) * uPresence;
  float mouseAxis = axes(mp).x + signal(mp * uFrequency, uWave) * uRipple;
  coord -= (coord - mouseAxis) * lens * uMouseStrength * mix(0.55, -0.9, uAttract);

  float pingLight = 0.0;
  for (int i = 0; i < ${MAX_PINGS_GLSL}; i++) {
    vec3 ping = uPings[i];
    if (ping.z < 0.0) continue;
    float d = length(uv - quantizeUv(ping.xy));
    float age = ping.z;
    float r = age * 1.1;
    float w = 0.12 + age * 0.1;
    float band = exp(-((d - r) * (d - r)) / (w * w));
    float fade = exp(-age * 0.9) * smoothstep(0.0, 0.12, age);
    coord += band * fade * 0.018 / max(uScale, 0.001);
    pingLight += band * fade;
  }

  float u = fract(uSweep - coord / max(uSweepWidth, 0.05));
  float tail = mix(11.0, 1.8, clamp(uTrail, 0.0, 1.0));
  float lead = smoothstep(0.84, 1.0, u);
  lead *= lead;
  float sweep = max(exp(-u * tail), lead);
  float head = max(exp(-u * 26.0), lead * lead * lead);

  float introFront = mix(-1.6, 1.6, smoother(uIntro)) / max(uScale, 0.001);
  float reveal = 1.0 - smoothstep(introFront - 0.05, introFront + 0.3, coord);
  float introHead = exp(-abs(coord - introFront) * 14.0) * (1.0 - uIntro) * step(0.0001, 1.0 - uIntro);
  reveal = mix(reveal, 1.0, step(0.9999, uIntro));

  float lit = clamp(sweep * 0.86 + lens * uMouseStrength * 0.7 + pingLight * 0.9 + introHead, 0.0, 1.6);
  float hot = clamp(head + introHead + pingLight * 0.35, 0.0, 1.0);

  float lc = coord * uDensity;
  float width = uLineWidth * (1.0 + lit * 1.4 + hot * 0.9);
  float thread = 0.62 + 0.38 * hash(vec2(floor(lc + 0.5), 3.7));
  float fw = uPixelSize > 1.0 ? pixelFootprint() : max(fwidth(lc), 1e-5);
  float offset = uAccentOffset * (0.5 + lit * 1.3) * fw;
  float coreCoverage = coverage(lc, width);
  float accentCoverage = coverage(lc + offset, width) * (1.0 - coreCoverage);

  float dist = abs(fract(lc + 0.5) - 0.5) / fw;
  float crowd = smoothstep(0.2, 0.55, fw);
  float halo = exp(-dist / (3.0 + uGlow * 9.0)) * (1.0 - crowd) * uGlow * lit * 1.15;

  float base = 0.11 * reveal;
  float level = (base + lit * (1.0 - base)) * thread * uBrightness;

  vec3 tone = mix(uColor1, uColor3, max(smoothstep(0.05, 0.75, lit), hot));
  vec3 haloTone = mix(uColor1, uColor3, 0.65);

  float vx = smoother((1.0 - abs(uv.x / (uResolution.x / uResolution.y))) / 0.6);
  float vy = smoother((1.0 - abs(uv.y)) / 0.6);
  float vignette = mix(1.0, vx * vy, uVignette);

  float alphaLine = (coreCoverage + accentCoverage) * level;
  vec3 colLine = (tone * coreCoverage + uColor2 * accentCoverage) * level;

  float grain = (hash(pixelCoord + fract(uTime) * 91.7) - 0.5) * uGrain;
  float scan = 1.0 - uScanline * 0.55 * (0.5 + 0.5 * cos(pixelCoord.y * 6.2831853 / (3.0 * uRatio)));

  if (uLightMode > 0.5) {
    float ink = clamp(alphaLine * vignette * scan, 0.0, 1.0);
    float wash = clamp(halo * 0.28 * vignette, 0.0, 1.0);
    float alpha = clamp(ink + wash * (1.0 - ink) + grain * 0.5 * ink, 0.0, 1.0);
    vec3 col = (tone * ink + haloTone * wash * (1.0 - ink)) / max(ink + wash * (1.0 - ink), 1e-4);
    fragColor = ditheredColor(col, alpha, threshold);
    return;
  }

  vec3 col = (colLine + haloTone * halo) * vignette * scan;
  float alpha = clamp(max(alphaLine, halo) * vignette * scan + grain * max(alphaLine, 0.04), 0.0, 1.0);
  col = clamp(col + grain * 0.6 * alpha, 0.0, 1.0);
  col = min(col, vec3(alpha));
  fragColor = ditheredColor(col / max(alpha, 1e-4), alpha, threshold);
}`;
