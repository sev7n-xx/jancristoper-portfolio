/* ==========================================================================
   HERO 3D SCENE: plain WebGL, no library, no build step, no network.
   A slowly turning wireframe form (outer + inner icosahedron) with a soft
   field of drifting points, drawn in the site's own navy / steel colours
   (read from css/tokens.css, so changing a token recolours the scene).

   - follows the pointer a little (parallax); not on touch screens
   - turns and fades as you scroll past the hero
   - pauses when the hero is off screen or the tab is hidden
   - reduced motion: draws one still frame
   - no WebGL, slow software rendering or any error: removes the canvas and
     the page looks as before
   - phones: no antialiasing, fewer points, lower pixel ratio, 30 frames a second
   ========================================================================== */

(function () {
  'use strict';

  var hero = document.querySelector('.hero');
  if (!hero) return;

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 767px)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var canvas = document.createElement('canvas');
  canvas.className = 'hero-scene';
  canvas.setAttribute('aria-hidden', 'true');

  var gl;
  try {
    // failIfMajorPerformanceCaveat: a device that can only draw in software gets no 3D at all,
    // instead of a stuttering page. powerPreference keeps phones and laptops cool.
    gl = canvas.getContext('webgl', {
      antialias: !small,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: true
    });
  } catch (e) { gl = null; }
  if (!gl) return; // page stays exactly as it was

  hero.insertBefore(canvas, hero.firstChild);

  /* ------------------------------------------------------------- colours */

  function token(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function rgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.replace(/./g, '$&$&');
    var n = parseInt(hex, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  var NAVY = rgb(token('--navy', '#0B1F3A'));
  var STEEL = rgb(token('--steel', '#8FA3BF'));

  /* ------------------------------------------------------------- shaders */

  var VS = [
    'attribute vec3 aPos;',
    'attribute vec3 aSeed;',
    'uniform mat4 uMVP;',
    'uniform float uTime;',
    'uniform float uDrift;',
    'uniform float uSize;',
    'void main(){',
    '  vec3 p = aPos;',
    '  p += uDrift * vec3(sin(uTime*0.25 + aSeed.x*6.283), cos(uTime*0.21 + aSeed.y*6.283), sin(uTime*0.18 + aSeed.z*6.283)) * 0.35;',
    '  gl_Position = uMVP * vec4(p, 1.0);',
    '  gl_PointSize = uSize;',
    '}'
  ].join('\n');

  var FS = [
    'precision mediump float;',
    'uniform vec4 uColor;',
    'uniform float uRound;',
    'void main(){',
    '  float a = uColor.a;',
    '  if (uRound > 0.5) {',
    '    float d = length(gl_PointCoord - vec2(0.5));',
    '    if (d > 0.5) discard;',
    '    a *= smoothstep(0.5, 0.15, d);',
    '  }',
    '  gl_FragColor = vec4(uColor.rgb * a, a);',
    '}'
  ].join('\n');

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader');
    return s;
  }

  var prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
  } catch (e) {
    canvas.remove();
    return;
  }
  gl.useProgram(prog);

  var loc = {
    pos: gl.getAttribLocation(prog, 'aPos'),
    seed: gl.getAttribLocation(prog, 'aSeed'),
    mvp: gl.getUniformLocation(prog, 'uMVP'),
    time: gl.getUniformLocation(prog, 'uTime'),
    drift: gl.getUniformLocation(prog, 'uDrift'),
    size: gl.getUniformLocation(prog, 'uSize'),
    color: gl.getUniformLocation(prog, 'uColor'),
    round: gl.getUniformLocation(prog, 'uRound')
  };

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* ------------------------------------------------------------ geometry */

  // Icosahedron: 12 vertices, edges = every pair at the shortest distance.
  var t = (1 + Math.sqrt(5)) / 2;
  var V = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
  ].map(function (v) {
    var l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  });

  var edgeLen = Infinity, i, j;
  for (i = 0; i < V.length; i++) for (j = i + 1; j < V.length; j++) {
    edgeLen = Math.min(edgeLen, Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]));
  }
  var lines = [];
  for (i = 0; i < V.length; i++) for (j = i + 1; j < V.length; j++) {
    var d = Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]);
    if (Math.abs(d - edgeLen) < 0.001) lines.push(V[i][0], V[i][1], V[i][2], V[j][0], V[j][1], V[j][2]);
  }

  function buffer(data) {
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return b;
  }

  var shapeBuf = buffer(lines);
  var shapeCount = lines.length / 3;
  var shapeSeed = buffer(new Array(lines.length).fill(0));

  // Points: scattered through a box, each with a random seed for its drift.
  var N = small ? 45 : 110;
  var pts = [], seeds = [];
  for (i = 0; i < N; i++) {
    pts.push((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 5.5, (Math.random() - 0.5) * 5 - 0.5);
    seeds.push(Math.random(), Math.random(), Math.random());
  }
  var ptsBuf = buffer(pts);
  var ptsSeed = buffer(seeds);

  /* -------------------------------------------------------------- matrices */

  function perspective(fov, aspect, near, far) {
    var f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  }
  function mul(a, b) { // column-major a * b
    var o = new Array(16), r, c, k, s;
    for (c = 0; c < 4; c++) for (r = 0; r < 4; r++) {
      s = 0;
      for (k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  }
  function translate(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  function scale(s) { return [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]; }
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }

  /* ---------------------------------------------------------------- state */

  var dpr = 1, w = 0, h = 0;
  var mouseX = 0, mouseY = 0, smoothX = 0, smoothY = 0;
  var scrollK = 0;
  var running = false, visible = true, raf = 0, started = 0, ready = false, lastDraw = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    var r = hero.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width * dpr));
    h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  }

  function bind(buf, seedBuf) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc.pos);
    gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.enableVertexAttribArray(loc.seed);
    gl.vertexAttribPointer(loc.seed, 3, gl.FLOAT, false, 0, 0);
  }

  function draw(now) {
    var time = (now - started) / 1000;
    smoothX += (mouseX - smoothX) * 0.05;
    smoothY += (mouseY - smoothY) * 0.05;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    var aspect = w / h;
    var proj = perspective(0.9, aspect, 0.1, 50);

    // the form sits right of centre on wide screens, anchoring the right side of the hero
    var cx = aspect > 1.1 ? aspect * 0.9 : 0.45;
    var cy = aspect > 1.1 ? 0.15 : 1.9;
    var size = aspect > 1.1 ? 1.9 : 0.8;
    var fade = 1 - scrollK * 0.9;

    var view = translate(cx + smoothX * 0.35, cy - smoothY * 0.25, -6);
    var spin = time * 0.12 + scrollK * 1.6;

    // outer form
    var m = mul(view, mul(rotY(spin + smoothX * 0.5), mul(rotX(0.45 + smoothY * 0.4 + scrollK * 0.8), scale(size))));
    gl.uniformMatrix4fv(loc.mvp, false, new Float32Array(mul(proj, m)));
    gl.uniform1f(loc.time, time);
    gl.uniform1f(loc.drift, 0);
    gl.uniform1f(loc.round, 0);
    gl.uniform4f(loc.color, NAVY[0], NAVY[1], NAVY[2], 0.34 * fade);
    bind(shapeBuf, shapeSeed);
    gl.drawArrays(gl.LINES, 0, shapeCount);

    // inner form, turning the other way
    var m2 = mul(view, mul(rotY(-spin * 1.4), mul(rotX(0.9 - smoothY * 0.3), scale(size * 0.58))));
    gl.uniformMatrix4fv(loc.mvp, false, new Float32Array(mul(proj, m2)));
    gl.uniform4f(loc.color, STEEL[0], STEEL[1], STEEL[2], 0.55 * fade);
    gl.drawArrays(gl.LINES, 0, shapeCount);

    // drifting points
    var mp = mul(translate(smoothX * -0.5, smoothY * 0.3, -6), rotY(time * 0.02 + scrollK * 0.5));
    gl.uniformMatrix4fv(loc.mvp, false, new Float32Array(mul(proj, mp)));
    gl.uniform1f(loc.drift, 1);
    gl.uniform1f(loc.round, 1);
    gl.uniform1f(loc.size, (small ? 3 : 4) * dpr);
    gl.uniform4f(loc.color, STEEL[0], STEEL[1], STEEL[2], 0.7 * fade);
    bind(ptsBuf, ptsSeed);
    gl.drawArrays(gl.POINTS, 0, N);
    gl.uniform1f(loc.size, 1); // lines ignore size, keep a safe value
  }

  function frame(now) {
    raf = 0;
    if (!running) return;
    // phones: about 30 frames a second is plenty for a slow turn and saves battery
    if (!small || now - lastDraw >= 33) {
      lastDraw = now;
      draw(now);
    }
    raf = requestAnimationFrame(frame);
  }

  function play() {
    if (calm || running || !visible || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(frame);
  }
  function pause() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  /* --------------------------------------------------------------- events */

  function onScroll() {
    var r = hero.getBoundingClientRect();
    scrollK = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    if (calm && ready) draw(performance.now());
  }

  if (fine && !calm) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouseY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    hero.addEventListener('pointerleave', function () { mouseX = 0; mouseY = 0; });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  var resizeQueued = false;
  window.addEventListener('resize', function () {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(function () { // one resize per frame, even while a phone's address bar slides
      resizeQueued = false;
      small = window.matchMedia('(max-width: 767px)').matches;
      resize();
      if (!running && ready) draw(performance.now());
    });
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause(); else play();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) play(); else pause();
    }, { threshold: 0 }).observe(hero);
  }

  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    pause();
    canvas.remove();
  });

  /* ----------------------------------------------------------------- start */

  function start() {
    try {
      resize();
      started = performance.now();
      onScroll();
      draw(started);
      ready = true;
      canvas.classList.add('is-ready');
      play();
    } catch (e) {
      pause();
      canvas.remove();
    }
  }

  // after first paint, so the headline and fonts are never held back
  if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 800 });
  else window.setTimeout(start, 200);
})();
