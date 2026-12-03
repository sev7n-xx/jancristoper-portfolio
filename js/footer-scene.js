/* ==========================================================================
   FOOTER 3D SCENE: the hero's wireframe look, in light-on-dark for the footer.
   Plain WebGL, no library, no build step, no network. js/scene.js is not
   touched; the geometry and maths below are the same, copied here so the two
   scenes stay independent.

   - the Batangas State University Red Spartan logo, drawn as a 3D wireframe
     (traced outlines on a front and back plane, joined by struts, plus dots through
     its body), on the right, partly behind the quick links; it sways gently
   - a field of tiny drifting points across the whole footer
   - front outline --mist, back outline, struts and points --steel
     (colours are read from css/tokens.css, so a token change recolours it)
   - turns slowly; follows the pointer a little while it is over the footer
     (mouse devices only); fades in when the footer scrolls into view
   - under 768px: a smaller logo at the top right, 40 points, no mouse effect
   - draws only while the footer is on screen; pauses when the tab is hidden
   - reduced motion: one still frame
   - no WebGL, slow software rendering or any error: the canvas is removed
     and the footer looks exactly as it did before
   ========================================================================== */

(function () {
  'use strict';

  var footer = document.querySelector('.footer');
  var canvas = footer && footer.querySelector('canvas.footer-scene');
  if (!footer || !canvas) return;

  function bail() { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); }

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 767px)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var gl;
  try {
    // Same choices as the hero: no antialiasing on phones, low-power GPU, and no 3D at all
    // on a device that can only draw in software (better a calm footer than a stuttering page).
    gl = canvas.getContext('webgl', {
      antialias: !small,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: true
    });
  } catch (e) { gl = null; }
  if (!gl) { bail(); return; }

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
  var MIST = rgb(token('--mist', '#E3E7ED'));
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
    bail();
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

  // The Red Spartan logo as a wireframe. js/footer-logo-mesh.js holds the traced outlines
  // (made by tools/build-logo-mesh.py). Each outline is drawn twice, once on a front plane
  // and once on a back plane, and joined by short struts, so the flat logo becomes a thin
  // extruded solid that shows depth when it turns. Logo height is 2 units, centred.
  var MESH = window.FOOTER_LOGO_MESH;
  if (!MESH || !MESH.loops || !MESH.loops.length) { bail(); return; }

  var i, j;
  var DEPTH = 0.08;           // half the thickness of the extrusion
  var STRUT = 4;              // a strut joins front to back every 4th outline point
  var front = [], back = [], struts = [];
  MESH.loops.forEach(function (lp, li) {
    var n = lp.length / 2, k;
    var solid = MESH.major && MESH.major[li]; // only the big outlines get a back plane
    for (k = 0; k < n; k++) {
      var x1 = lp[k * 2], y1 = lp[k * 2 + 1];
      var nx = lp[((k + 1) % n) * 2], ny = lp[((k + 1) % n) * 2 + 1];
      front.push(x1, y1, DEPTH, nx, ny, DEPTH);
      if (solid) {
        back.push(x1, y1, -DEPTH, nx, ny, -DEPTH);
        if (k % STRUT === 0) struts.push(x1, y1, DEPTH, x1, y1, -DEPTH);
      }
    }
  });

  function buffer(data) {
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return b;
  }

  // one buffer, three runs: [front | back | struts] (counts are in vertices)
  var logoData = front.concat(back, struts);
  var logoBuf = buffer(logoData);
  var logoSeed = buffer(new Array(logoData.length).fill(0));
  var frontCount = front.length / 3, backCount = back.length / 3, strutCount = struts.length / 3;

  // dots scattered through the body of the logo, at random depths inside the extrusion
  var fillPts = [], fillSeeds = [];
  for (i = 0; i < MESH.dots.length; i += 2) {
    fillPts.push(MESH.dots[i], MESH.dots[i + 1], (Math.random() * 2 - 1) * DEPTH);
    fillSeeds.push(Math.random(), Math.random(), Math.random());
  }
  var fillBuf = buffer(fillPts);
  var fillSeedBuf = buffer(fillSeeds);
  var fillCount = fillPts.length / 3;

  // Points: random positions kept as 0..1 values, so they can be spread over the
  // footer's exact shape (which changes with the screen) without re-rolling the dice.
  var N = small ? 40 : 80;
  var unit = [], seeds = [];
  for (i = 0; i < N; i++) {
    unit.push(Math.random(), Math.random(), Math.random());
    seeds.push(Math.random(), Math.random(), Math.random());
  }
  var ptsBuf = gl.createBuffer();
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

  var FOV = 0.9, DIST = 6;                     // same camera as the hero
  var HALF_H = Math.tan(FOV / 2) * DIST;       // half the visible height at the shapes' depth
  var dpr = 1, w = 0, h = 0, halfW = HALF_H;
  var mouseX = 0, mouseY = 0, smoothX = 0, smoothY = 0;
  var running = false, visible = false, raf = 0, started = 0, ready = false;

  function layoutPoints() {
    var pts = [];
    for (var k = 0; k < N; k++) {
      pts.push(
        (unit[k * 3] - 0.5) * 2 * halfW * 1.04,
        (unit[k * 3 + 1] - 0.5) * 2 * HALF_H * 1.04,
        (unit[k * 3 + 2] - 0.5) * 3
      );
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, ptsBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    var r = footer.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width * dpr));
    h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    halfW = HALF_H * (w / h);
    layoutPoints();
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

    var proj = perspective(FOV, w / h, 0.1, 50);

    // Where the logo sits. Wide screens: right of centre, partly behind the quick links.
    // Phones: a smaller logo tucked into the top right corner.
    // "size" is half the logo's height.
    var size, cx, cy;
    if (small) {
      size = Math.min(halfW * 0.5, HALF_H * 0.34);
      cx = halfW - size * MESH.aspect - size * 0.2;
      cy = HALF_H - size * 1.2;
    } else {
      size = Math.min(HALF_H * 0.62, halfW * 0.3);
      cx = halfW * 0.58;    // right side, where the sphere was, partly behind the quick links
      cy = HALF_H * 0.18;
    }

    var view = translate(cx + smoothX * 0.35, cy - smoothY * 0.25, -DIST);
    // The logo sways side to side (rather than spinning all the way round) so it stays
    // readable most of the time, and shows its thickness at the ends of each swing.
    var sway = Math.sin(time * 0.35) * 0.6 + smoothX * 0.3;
    var m = mul(view, mul(rotY(sway), mul(rotX(-0.08 + smoothY * 0.25), scale(size))));
    gl.uniformMatrix4fv(loc.mvp, false, new Float32Array(mul(proj, m)));
    gl.uniform1f(loc.time, time);
    gl.uniform1f(loc.drift, 0);
    gl.uniform1f(loc.round, 0);
    gl.uniform1f(loc.size, 1);
    bind(logoBuf, logoSeed);

    // back plane and struts: Steel, quieter, so the depth reads behind the front outline
    gl.uniform4f(loc.color, STEEL[0], STEEL[1], STEEL[2], 0.45);
    gl.drawArrays(gl.LINES, frontCount, backCount);
    gl.uniform4f(loc.color, STEEL[0], STEEL[1], STEEL[2], 0.22);
    gl.drawArrays(gl.LINES, frontCount + backCount, strutCount);
    // front plane: Mist, the brightest
    gl.uniform4f(loc.color, MIST[0], MIST[1], MIST[2], 0.7);
    gl.drawArrays(gl.LINES, 0, frontCount);

    // dots inside the logo body, drifting very slightly
    gl.uniform1f(loc.drift, 0.1);
    gl.uniform1f(loc.round, 1);
    gl.uniform1f(loc.size, (small ? 2 : 2.6) * dpr);
    gl.uniform4f(loc.color, STEEL[0], STEEL[1], STEEL[2], 0.6);
    bind(fillBuf, fillSeedBuf);
    gl.drawArrays(gl.POINTS, 0, fillCount);

    // drifting points across the whole footer: Steel at 0.5
    var mp = translate(smoothX * -0.5, smoothY * 0.3, -DIST);
    gl.uniformMatrix4fv(loc.mvp, false, new Float32Array(mul(proj, mp)));
    gl.uniform1f(loc.drift, 1);
    gl.uniform1f(loc.round, 1);
    gl.uniform1f(loc.size, (small ? 3 : 4) * dpr);
    gl.uniform4f(loc.color, STEEL[0], STEEL[1], STEEL[2], 0.5);
    bind(ptsBuf, ptsSeed);
    gl.drawArrays(gl.POINTS, 0, N);
    gl.uniform1f(loc.size, 1);
  }

  function frame(now) {
    raf = 0;
    if (!running) return;
    draw(now);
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

  // gentle pointer parallax, only while the pointer is over the footer
  if (fine && !small && !calm) {
    footer.addEventListener('pointermove', function (e) {
      var r = footer.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouseY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    footer.addEventListener('pointerleave', function () { mouseX = 0; mouseY = 0; });
  }

  var resizeQueued = false;
  function onResize() {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(function () { // at most one resize per frame
      resizeQueued = false;
      var wasSmall = small;
      small = window.matchMedia('(max-width: 767px)').matches;
      if (wasSmall !== small) { // crossing 768px: change the number of points
        N = small ? 40 : 80;
        unit.length = 0;
        seeds.length = 0;
        for (var k = 0; k < N; k++) {
          unit.push(Math.random(), Math.random(), Math.random());
          seeds.push(Math.random(), Math.random(), Math.random());
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, ptsSeed);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seeds), gl.STATIC_DRAW);
      }
      resize();
      if (!running && ready) draw(calm ? stillTime : performance.now());
    });
  }
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(footer);
  else window.addEventListener('resize', onResize);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause(); else play();
  });

  // render only while the footer is on screen, and fade the canvas in when it arrives
  function seen(isVisible) {
    visible = isVisible;
    if (visible) {
      canvas.classList.add('is-visible');
      play();
    } else {
      pause();
    }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      seen(entries[0].isIntersecting);
    }, { threshold: 0 }).observe(footer);
  } else {
    seen(true);
  }

  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    pause();
    bail();
  });

  /* ----------------------------------------------------------------- start */

  // reduced motion draws a single still frame, at a time that shows the shapes nicely turned
  var stillTime = 0;

  function start() {
    try {
      resize();
      started = performance.now();
      stillTime = started + 8000;
      draw(calm ? stillTime : started);
      ready = true;
      canvas.classList.add('is-ready');
      play();
    } catch (e) {
      pause();
      bail();
    }
  }

  // after first paint, so nothing above the fold is ever held back
  if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 1000 });
  else window.setTimeout(start, 300);
})();
