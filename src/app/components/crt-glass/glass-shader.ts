export const VERTEX = `#version 300 es
in vec2 corner;
out vec2 uv;
void main() {
  uv = vec2(corner.x, 1.0 - corner.y);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

/**
 * The front of the tube, drawn over the live picture. Colours leave premultiplied: what is added is
 * light on the glass, what goes into alpha takes light away from the picture below.
 */
export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform vec2 size;      // CSS pixels
uniform float ratio;    // device pixels per CSS pixel
uniform vec2 eye;       // pointer, -1 to 1
uniform float power;    // 0 while the set is off
uniform float lamp;     // studio light in the room
uniform float lines;    // 0 crisp, 1 classic, 2 broadcast

const float ROUGHNESS = 0.08;

/** The faceplate is a slice of a large sphere. */
vec3 glassNormal(vec2 p) {
  return normalize(vec3(p.x * 0.34, -p.y * 0.27, 1.0));
}

/** A lit rectangle on the far wall, blurred by the roughness of the surface. */
float panel(vec3 r, vec2 at, vec2 half_, float blur) {
  vec2 q = r.xy / max(r.z, 0.05) - at;
  vec2 d = smoothstep(half_ + blur, half_ - blur, abs(q));
  return d.x * d.y;
}

/** The room as the tube sees it: a paned window up on the left, a strip lamp, a dim warm floor. */
vec3 room(vec3 r) {
  float window = panel(r, vec2(-0.74, 0.70), vec2(0.19, 0.15), ROUGHNESS * 0.55);
  vec2 pane = abs(r.xy / max(r.z, 0.05) - vec2(-0.74, 0.70));
  window *= 0.35 + 0.65 * smoothstep(0.004, 0.014 + ROUGHNESS * 0.1, min(pane.x, pane.y));
  float strip = panel(r, vec2(0.60, 0.56), vec2(0.24, 0.018), ROUGHNESS * 0.4);
  vec3 ceiling = vec3(0.30, 0.34, 0.38) * smoothstep(-0.1, 0.9, r.y);
  vec3 ground = vec3(0.20, 0.13, 0.08) * smoothstep(0.1, -0.7, r.y);
  return ceiling + ground
    + window * vec3(2.5, 2.9, 3.3)
    + strip * mix(vec3(1.7, 1.5, 1.2), vec3(6.0, 5.2, 4.0), lamp);
}

/** How much the beam leaves dark between two lines. Period and depth follow the picture mode. */
float scanline(float y) {
  float period = lines > 1.5 ? 5.0 : 3.0;
  float beam = 0.5 + 0.5 * cos(6.28318 * y / period);
  return pow(beam, lines > 1.5 ? 1.2 : 2.0) * (lines > 1.5 ? 0.32 : 0.15) * step(0.5, lines);
}

/** Red, green and blue phosphor stripes, one per device pixel, only as strong as the eye would notice up close. */
vec3 grille(float x) {
  float k = mod(floor(x), 3.0);
  return k < 0.5 ? vec3(1.0, 0.0, 0.0) : k < 1.5 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
}

/** The corners sit further from the gun and the glass is thicker there. */
float vignette(vec2 p) {
  float corner = smoothstep(0.62, 1.42, length(p * vec2(0.98, 1.0)));
  vec2 edge = abs(p) / vec2(0.996 - 0.022 * p.y * p.y, 0.988 - 0.036 * p.x * p.x);
  float rim = smoothstep(0.965, 1.0, max(edge.x, edge.y));
  return corner * 0.34 + rim * 0.30;
}

void main() {
  vec2 p = uv * 2.0 - 1.0;
  vec3 n = glassNormal(p);
  vec3 v = normalize(vec3(-p.x * 0.24 + eye.x * 0.05, p.y * 0.17 - eye.y * 0.04, 1.0));

  // Schlick: a face-on tube is nearly clear and turns into a mirror towards its edges.
  float facing = clamp(dot(n, v), 0.0, 1.0);
  float fresnel = 0.045 + 0.955 * pow(1.0 - facing, 5.0);
  float grazing = smoothstep(0.80, 1.0, length(p * vec2(0.74, 0.72)));
  fresnel += grazing * 0.05;

  // Two surfaces a few millimetres apart, so every reflection has a fainter twin.
  vec3 front = room(reflect(-v, n));
  vec3 inner = room(reflect(-v, normalize(n + vec3(0.016, 0.012, 0.0))));
  vec3 light = (front + inner * vec3(0.30, 0.34, 0.36)) * fresnel;
  // Eyes adapt to a bright picture, and the reflections on it seem to fade.
  light *= mix(1.0, 0.62, power);

  // The glass itself is smoked: with nothing behind it, it reads as deep anthracite.
  float depth = 1.0 - smoothstep(0.0, 1.25, length(p - vec2(eye.x, eye.y) * 0.06));
  vec3 smoke = vec3(0.0392, 0.0392, 0.0471) + vec3(0.024, 0.026, 0.030) * depth;
  float off = 1.0 - power;

  float dark = 1.0 - (1.0 - scanline(uv.y * size.y)) * (1.0 - vignette(p));
  vec3 stripes = grille(uv.x * size.x * ratio) * 0.045 * step(0.5, lines);
  vec3 sum = light + stripes * power + smoke * off;
  float alpha = max(max(off, dark), max(sum.r, max(sum.g, sum.b)));
  color = vec4(min(sum, alpha), alpha);
}`;
