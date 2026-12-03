(function () {
  var VERTEX = "attribute vec2 position;\nvoid main() { gl_Position = vec4(position, 0.0, 1.0); }";
  var FRAGMENT = `precision highp float;
uniform vec3 base, accent, ink;
uniform vec4 view, field;
vec2 hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), e = vec2(1, 0);
  return mix(mix(dot(hash(i), f), dot(hash(i + e), f - e), u.x),
    mix(dot(hash(i + e.yx), f - e.yx), dot(hash(i + 1.0), f - 1.0), u.x), u.y);
}
float fbm(vec2 p) {
  float sum = 0.0;
  for (int i = 0; i < 4; i++) {
    sum += 0.5 * pow(0.45, float(i)) * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(3.1, 1.7);
  }
  return sum;
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * view.xy) / min(view.x, view.y), d = uv - view.zw;
  float near = field.w * exp(-dot(d, d) * 5.0), t = field.x * 0.04;
  vec2 p = (uv - d * near * 0.5) * 0.85 / field.y;
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2) + 0.6 * t), fbm(p + 3.0 * q + vec2(8.3, 2.8) - 0.5 * t));
  float v = clamp(0.5 + 1.8 * fbm(p + 2.4 * r), 0.0, 1.0), lift = v + 0.9 * (length(r) - 0.15);
  float light = smoothstep(0.35, 0.7, dot(base, vec3(0.2126, 0.7152, 0.0722)));
  vec3 shade = mix(base * 0.62, mix(base, ink, 0.08), light);
  vec3 color = mix(shade, mix(base, accent, mix(0.12, 0.08, light)), smoothstep(0.2, 0.8, v));
  float halo = pow(smoothstep(0.3, 1.0, lift), 2.0), core = pow(smoothstep(0.7, 1.05, lift), 2.0);
  float glow = (halo + core) * 0.75 * mix(1.0, 0.7, light) + near * 0.3;
  color = mix(color, accent, clamp(glow * field.z, 0.0, 1.0));
  float sheen = exp(-abs(q.x - q.y) * 18.0) * smoothstep(0.3, 0.8, v) * mix(0.1, 0.05, light);
  color = mix(color, ink, core * core * mix(0.4, 0.0, light) * field.z + sheen);
  color = mix(color, shade, smoothstep(0.35, 1.25, length(uv)) * 0.5);
  gl_FragColor = vec4(color + hash(gl_FragCoord.xy + fract(field.x) * 61.0).x / 170.0, 1.0);
}`;

  function rgb(hex) {
    var c = hex.slice(1);
    return [parseInt(c.slice(0, 2), 16) / 255, parseInt(c.slice(2, 4), 16) / 255, parseInt(c.slice(4, 6), 16) / 255];
  }

  function init(canvas, cfg) {
    var gl = canvas.getContext("webgl", { antialias: false, depth: false });
    if (!gl) return false;
    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(function (s) {
      var sh = gl.createShader(s[0]);
      gl.shaderSource(sh, s[1]);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
    });
    gl.bindAttribLocation(prog, 0, "position");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ["view", "field", "base", "accent", "ink"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform3fv(U.base, rgb(cfg.base));
    gl.uniform3fv(U.accent, rgb(cfg.accent));
    gl.uniform3fv(U.ink, rgb(cfg.ink));
    var dpr = 0.6;
    function resize() {
      canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    }
    resize();
    new ResizeObserver(resize).observe(canvas);
    var seen = true;
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(canvas);
    var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var px = 0, py = 0, pull = 0, goal = 0;
    document.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect(), side = Math.max(1, Math.min(r.width, r.height));
      px = (e.clientX - (r.left + r.width / 2)) / side;
      py = (r.top + r.height / 2 - e.clientY) / side;
      goal = e.clientY >= r.top && e.clientY <= r.bottom ? 1 : 0;
    });
    var time = 80, last = 0;
    function frame(now) {
      if (!reduce) requestAnimationFrame(frame);
      if (!seen || document.hidden) { last = 0; return; }
      if (last && now - last < 32) return;
      var step = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      pull += (goal - pull) * (1 - Math.exp(-step * 3));
      time += reduce ? 0 : step * cfg.speed;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4fv(U.view, [canvas.width, canvas.height, px, py]);
      gl.uniform4fv(U.field, [time, cfg.scale, cfg.intensity, pull]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
    if (reduce) frame(0);
    return true;
  }

  function scan() {
    var nodes = document.querySelectorAll("canvas.ag:not([data-ag])");
    for (var i = 0; i < nodes.length; i++) {
      var c = nodes[i];
      c.dataset.ag = "1";
      var ok = init(c, {
        base: c.dataset.base || "#ffffff",
        accent: c.dataset.accent || "#5b78f0",
        ink: c.dataset.ink || "#5a40cf",
        intensity: 1.25, scale: 1, speed: 1
      });
      if (!ok) c.style.display = "none";
    }
  }
  scan();
  var n = 0;
  var timer = setInterval(function () { scan(); if (++n > 40) clearInterval(timer); }, 200);
})();
