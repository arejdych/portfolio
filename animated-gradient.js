(function () {
  var FRAG = `#version 300 es
precision highp float;
uniform float u_time;
uniform float u_pixelRatio;
uniform vec2 u_resolution;
uniform float u_scale;
uniform float u_rotation;
uniform vec4 u_color1;
uniform vec4 u_color2;
uniform vec4 u_color3;
uniform float u_proportion;
uniform float u_softness;
uniform float u_shape;
uniform float u_shapeScale;
uniform float u_distortion;
uniform float u_swirl;
uniform float u_swirlIterations;
out vec4 fragColor;
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
vec2 rotate(vec2 uv, float th) { return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv; }
float random(vec2 st) { return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123); }
float noise(vec2 st) {
  vec2 i = floor(st); vec2 f = fract(st);
  float a = random(i); float b = random(i + vec2(1.0, 0.0));
  float c = random(i + vec2(0.0, 1.0)); float d = random(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
vec4 blend_colors(vec4 c1, vec4 c2, vec4 c3, float mixer, float edgesWidth, float edge_blur) {
  vec3 color1 = c1.rgb * c1.a; vec3 color2 = c2.rgb * c2.a; vec3 color3 = c3.rgb * c3.a;
  float r1 = smoothstep(.0 + .35 * edgesWidth, .7 - .35 * edgesWidth + .5 * edge_blur, mixer);
  float r2 = smoothstep(.3 + .35 * edgesWidth, 1. - .35 * edgesWidth + edge_blur, mixer);
  vec3 b2 = mix(color1, color2, r1);
  float o2 = mix(c1.a, c2.a, r1);
  return vec4(mix(b2, color3, r2), mix(o2, c3.a, r2));
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  float t = .5 * u_time;
  float noise_scale = .0005 + .006 * u_scale;
  uv -= .5;
  uv *= (noise_scale * u_resolution);
  uv = rotate(uv, u_rotation * .5 * PI);
  uv /= u_pixelRatio;
  uv += .5;
  float n1 = noise(uv * 1. + t);
  float n2 = noise(uv * 2. - t);
  float angle = n1 * TWO_PI;
  uv.x += 4. * u_distortion * n2 * cos(angle);
  uv.y += 4. * u_distortion * n2 * sin(angle);
  float iterations_number = ceil(clamp(u_swirlIterations, 1., 30.));
  for (float i = 1.; i <= iterations_number; i++) {
    uv.x += clamp(u_swirl, 0., 2.) / i * cos(t + i * 1.5 * uv.y);
    uv.y += clamp(u_swirl, 0., 2.) / i * cos(t + i * 1. * uv.x);
  }
  float proportion = clamp(u_proportion, 0., 1.);
  float shape = 0.; float mixer = 0.;
  if (u_shape < .5) {
    vec2 s = uv * (.5 + 3.5 * u_shapeScale);
    shape = .5 + .5 * sin(s.x) * cos(s.y);
    mixer = shape + .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
  } else if (u_shape < 1.5) {
    vec2 s = uv * (.25 + 3. * u_shapeScale);
    float f = fract(s.y);
    shape = smoothstep(.0, .55, f) * smoothstep(1., .45, f);
    mixer = shape + .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
  } else {
    float sh = 1. - uv.y;
    sh -= .5;
    sh /= (noise_scale * u_resolution.y);
    sh += .5;
    float sc = .2 * (1. - u_shapeScale);
    shape = smoothstep(.45 - sc, .55 + sc, sh + .3 * (proportion - .5));
    mixer = shape;
  }
  vec4 m = blend_colors(u_color1, u_color2, u_color3, mixer, 1. - clamp(u_softness, 0., 1.), .01 + .01 * u_scale);
  fragColor = vec4(m.rgb, m.a);
}`;

  function rgb(hex) {
    var c = hex.slice(1);
    return [parseInt(c.slice(0, 2), 16) / 255, parseInt(c.slice(2, 4), 16) / 255, parseInt(c.slice(4, 6), 16) / 255, 1];
  }

  function init(canvas, cfg) {
    var gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return false;
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }
    var vs = sh(gl.VERTEX_SHADER, "#version 300 es\nin vec4 a_position;void main(){gl_Position=a_position;}");
    var fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    var p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    gl.useProgram(p);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(p, "a_position");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    function U(n) { return gl.getUniformLocation(p, n); }
    var u = {};
    ["u_time", "u_resolution", "u_pixelRatio", "u_scale", "u_rotation", "u_color1", "u_color2", "u_color3", "u_proportion", "u_softness", "u_shape", "u_shapeScale", "u_distortion", "u_swirl", "u_swirlIterations"].forEach(function (n) { u[n] = U(n); });
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();
    new ResizeObserver(resize).observe(canvas);
    var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var seen = true;
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(canvas);
    var c1 = rgb(cfg.color1), c2 = rgb(cfg.color2), c3 = rgb(cfg.color3);
    var speed = (cfg.speed / 100) * 5;
    var t0 = performance.now();
    function frame(now) {
      if (seen) {
        var el = reduce ? 4 : (now - t0) / 1000;
        gl.uniform1f(u.u_time, el * speed + cfg.offset * 0.01);
        gl.uniform2f(u.u_resolution, canvas.width, canvas.height);
        gl.uniform1f(u.u_pixelRatio, dpr);
        gl.uniform1f(u.u_scale, cfg.scale);
        gl.uniform1f(u.u_rotation, (cfg.rotation * Math.PI) / 180);
        gl.uniform4f(u.u_color1, c1[0], c1[1], c1[2], 1);
        gl.uniform4f(u.u_color2, c2[0], c2[1], c2[2], 1);
        gl.uniform4f(u.u_color3, c3[0], c3[1], c3[2], 1);
        gl.uniform1f(u.u_proportion, cfg.proportion / 100);
        gl.uniform1f(u.u_softness, cfg.softness / 100);
        gl.uniform1f(u.u_shape, cfg.shape);
        gl.uniform1f(u.u_shapeScale, cfg.shapeSize / 100);
        gl.uniform1f(u.u_distortion, cfg.distortion / 50);
        gl.uniform1f(u.u_swirl, cfg.swirl / 100);
        gl.uniform1f(u.u_swirlIterations, cfg.swirl === 0 ? 0 : cfg.swirlIterations);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      if (!reduce) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return true;
  }

  function scan() {
    var nodes = document.querySelectorAll("canvas.ag:not([data-ag])");
    for (var i = 0; i < nodes.length; i++) {
      var c = nodes[i];
      c.dataset.ag = "1";
      var ok = init(c, {
        color1: c.dataset.c1 || "#e4dafb",
        color2: c.dataset.c2 || "#dae8ff",
        color3: c.dataset.c3 || "#ffffff",
        rotation: -45, proportion: 60, scale: 0.3, speed: 12, distortion: 20,
        swirl: 50, swirlIterations: 6, softness: 100, offset: 200,
        shape: 2, shapeSize: 50
      });
      if (!ok) c.style.display = "none";
    }
  }
  scan();
  var n = 0;
  var timer = setInterval(function () { scan(); if (++n > 40) clearInterval(timer); }, 200);
})();
