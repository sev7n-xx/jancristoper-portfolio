/* ==========================================================================
   DEV ARCADE: the shell (js/game.js). The five games live in js/games/*.js
   and register themselves on window.DevArcade.games, in tab order.

   The shell owns everything shared:
   - the dialog, header buttons (Sound / Restart / Close), game tabs, HUD
   - one canvas (#0b1628), start / paused / game-over screens, the game loop
   - pause: tab switch (visibilitychange) or the P key
   - Web Audio retro sound effects. MUTED by default; nothing is created
     until the visitor turns Sound on.
   - a best score per game in localStorage (optional: works without it)

   A game is { id, name, intro, keys, create(api) } where create returns
   { reset, update(dt), draw, key(e, down), pointer(type, x, y, e), blur,
     destroy, focus, onStart, captureKeys }. See js/games/catch.js.
   Opens from the footer's "Play" link, or by clicking the footer crest 3x.
   ========================================================================== */

(function () {
  'use strict';

  var Arcade = window.DevArcade = window.DevArcade || { games: [] };

  var openers = document.querySelectorAll('[data-game-open]');
  var crest = document.querySelector('.footer__brand site-logo');
  if (!openers.length && !crest) return;

  var W = 480, H = 640;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var root = document.documentElement;
  function token(name, fallback) {
    return getComputedStyle(root).getPropertyValue(name).trim() || fallback;
  }
  var C = {};
  var FONT = { sans: 'Inter, system-ui, sans-serif', mono: 'ui-monospace, Menlo, Consolas, monospace' };
  function readColours() {
    C.bg = token('--game-canvas', '#0b1628');
    C.midnight = token('--midnight', '#07152B');
    C.navy = token('--navy', '#0B1F3A');
    C.white = token('--white', '#FFFFFF');
    C.steel = token('--steel', '#8FA3BF');
    C.mist = token('--mist', '#E3E7ED');
    C.hazard = token('--game-hazard', '#f87171');
    C.hazardGlow = token('--game-hazard-glow', 'rgba(248,113,113,0.45)');
    C.gold = token('--game-gold', '#FBBF24');
    C.goldGlow = token('--game-gold-glow', 'rgba(251,191,36,0.45)');
    C.ok = token('--game-ok', '#34d399');
    C.okGlow = token('--game-ok-glow', 'rgba(52,211,153,0.4)');
    FONT.mono = token('--game-mono', FONT.mono);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  var HEART = '<svg class="game__heart" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.5c2.1 0 3.8 1.2 5.6 3.2 1.8-2 3.5-3.2 5.6-3.2 3.7 0 5.5 3.9 4 7.3C19.5 16.4 12 21 12 21z"/></svg>';

  /* ------------------------------------------------------------------ sound */
  /* Retro blips: square / triangle / saw. The AudioContext is created on the
     first click of the Sound button (a user gesture), never before. */

  var audio = null, soundOn = false;

  function ensureAudio() {
    if (audio) return audio;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { audio = new AC(); } catch (e) { audio = null; }
    return audio;
  }

  function tone(type, f0, f1, dur, vol, delay, filterHz) {
    if (!soundOn || !audio) return;
    var t = audio.currentTime + (delay || 0);
    var o = audio.createOscillator();
    var g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var out = g;
    o.connect(g);
    if (filterHz) {
      var f = audio.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = filterHz;
      g.connect(f);
      out = f;
    }
    out.connect(audio.destination);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  var sfx = {
    pop: function (streak) {
      var base = 520 * Math.pow(1.0595, Math.min(streak || 0, 12)); // a semitone per streak step
      tone('sine', base, base * 1.7, 0.1, 0.16);
    },
    buzz: function () {
      tone('sawtooth', 110, 55, 0.28, 0.2, 0, 420);
      tone('square', 70, 50, 0.28, 0.08, 0, 300);
    },
    gold: function () {
      tone('triangle', 660, 660, 0.12, 0.14, 0);
      tone('triangle', 880, 880, 0.12, 0.14, 0.08);
      tone('triangle', 1320, 1320, 0.2, 0.14, 0.16);
    },
    over: function () {
      tone('triangle', 330, 330, 0.18, 0.14, 0);
      tone('triangle', 247, 247, 0.18, 0.14, 0.16);
      tone('triangle', 165, 150, 0.4, 0.14, 0.32);
    },
    flap: function () { tone('square', 320, 680, 0.09, 0.07); },
    point: function () {
      tone('square', 660, 660, 0.06, 0.07, 0);
      tone('square', 990, 990, 0.1, 0.07, 0.06);
    },
    slide: function () { tone('triangle', 180, 250, 0.06, 0.09); },
    merge: function (level) {
      var b = 300 * Math.pow(1.122, level || 0);
      tone('square', b, b * 1.5, 0.12, 0.08);
      tone('square', b * 1.5, b * 2, 0.14, 0.07, 0.07);
    },
    key: function () { tone('square', 1400, 1400, 0.02, 0.03); },
    wrong: function () { tone('sawtooth', 150, 100, 0.07, 0.1, 0, 500); }
  };

  function toggleSound() {
    soundOn = !soundOn;
    if (soundOn) {
      var a = ensureAudio();
      if (!a) { soundOn = false; soundBtn.textContent = 'No audio'; soundBtn.disabled = true; return; }
      if (a.state === 'suspended' && a.resume) a.resume();
      sfx.pop(0); // a confirming blip
    }
    soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
    soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
  }

  /* ----------------------------------------------------------- shared state */

  var dialog, stage, canvas, ctx, hudEl, hintEl, live, tabsEl;
  var soundBtn, restartBtn, closeBtn, startBtn, resumeBtn, againBtn;
  var startScreen, pauseScreen, overScreen;
  var startTitle, startText, startKeys, overTitle, badgeEl, finalLabel, finalScoreEl, finalBestEl, extrasEl, quipEl;
  var built = false, tabBtns = [];

  var game = null, current = null;
  var state = 'idle'; // idle | ready | running | paused | over
  var raf = 0, last = 0, overAt = 0, opener = null, flashTimer = 0, coolTimer = 0;
  var COOLDOWN = 500; // ms after a game over before Play again / Enter / Space can fire
  function cooled() { return performance.now() - overAt > COOLDOWN; }
  var fx;

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ----------------------------------------------- floating text + sparks */

  function makeFx() {
    var popups = [], sparks = [];
    return {
      clear: function () { popups.length = 0; sparks.length = 0; },
      popup: function (x, y, text, colour, big) {
        popups.push({ x: x, y: y, text: text, colour: colour, age: 0, life: 0.85, big: !!big });
      },
      burst: function (x, y, colour, n) {
        if (calm) return;
        for (var i = 0; i < n; i++) {
          var a = rand(0, Math.PI * 2), s = rand(50, 150);
          sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, age: 0, life: rand(0.3, 0.55), colour: colour });
        }
      },
      update: function (dt) {
        var i;
        for (i = popups.length - 1; i >= 0; i--) {
          popups[i].age += dt;
          if (popups[i].age >= popups[i].life) popups.splice(i, 1);
        }
        for (i = sparks.length - 1; i >= 0; i--) {
          var sp = sparks[i];
          sp.age += dt;
          sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 260 * dt;
          if (sp.age >= sp.life) sparks.splice(i, 1);
        }
      },
      draw: function () {
        sparks.forEach(function (sp) {
          ctx.globalAlpha = 1 - sp.age / sp.life;
          ctx.fillStyle = sp.colour;
          ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
        });
        ctx.globalAlpha = 1;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        popups.forEach(function (p) {
          var t = p.age / p.life;
          var ease = 1 - Math.pow(1 - t, 3);
          ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
          ctx.fillStyle = p.colour;
          ctx.shadowColor = p.colour === C.white ? 'transparent' : p.colour;
          ctx.shadowBlur = p.big ? 10 : 0;
          ctx.font = (p.big ? '600 22px ' : '500 14px ') + FONT.sans;
          ctx.fillText(p.text, p.x, p.y - ease * 38);
        });
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
      }
    };
  }

  /* ------------------------------------------------------------ best scores */

  function bestKey() { return 'jfp-arcade-best-' + api.id; }
  function best() {
    try {
      var v = parseInt(localStorage.getItem(bestKey()), 10);
      if (isNaN(v) && api.id === 'catch') v = parseInt(localStorage.getItem('jfp-game-best'), 10); // the old single-game key
      return v || 0;
    } catch (e) { return 0; }
  }
  function saveBest(n) {
    try { localStorage.setItem(bestKey(), String(n)); } catch (e) {}
  }

  /* -------------------------------------------------------------------- HUD */
  /* Games call api.hud([...]) with items:
       { key, type: 'stat',   label, value, hot }
       { key, type: 'hearts', label, value, max }
       { key, type: 'bar',    label, value (0-100), low }                      */

  var hudSig = '', hudNodes = {};

  function hud(items) {
    var sig = items.map(function (i) { return i.key + ':' + i.type + ':' + (i.max || ''); }).join('|');
    if (sig !== hudSig) {
      hudSig = sig;
      hudNodes = {};
      hudEl.textContent = '';
      items.forEach(function (it) {
        var n = { type: it.type };
        if (it.type === 'hearts') {
          n.root = el('span', 'game__hearts');
          n.root.setAttribute('role', 'img');
          var h = '';
          for (var i = 0; i < it.max; i++) h += HEART;
          n.root.innerHTML = h;
        } else if (it.type === 'bar') {
          n.root = el('span', 'game__stat game__meter');
          n.root.appendChild(document.createTextNode(it.label));
          var track = el('span', 'game__meter-bar');
          n.fill = el('i');
          track.appendChild(n.fill);
          n.root.appendChild(track);
          n.val = el('b', null, '');
        } else {
          n.root = el('span', 'game__stat');
          n.root.appendChild(document.createTextNode(it.label));
          n.val = el('b', null, '');
        }
        if (n.val) n.root.appendChild(n.val);
        hudNodes[it.key] = n;
        hudEl.appendChild(n.root);
      });
    }
    items.forEach(function (it) {
      var n = hudNodes[it.key];
      if (!n) return;
      if (it.type === 'hearts') {
        var hs = n.root.children, prev = n.last;
        for (var i = 0; i < hs.length; i++) {
          var hh = hs[i];
          hh.classList.remove('is-losing', 'is-gaining');
          if (prev != null && i >= it.value && i < prev) { void hh.getBoundingClientRect(); hh.classList.add('is-losing'); }
          if (prev != null && i < it.value && i >= prev) { void hh.getBoundingClientRect(); hh.classList.add('is-gaining'); }
          hh.classList.toggle('is-lost', i >= it.value);
        }
        n.root.setAttribute('aria-label', it.label + ': ' + it.value + ' of ' + it.max);
        n.last = it.value;
        return;
      }
      var text = it.type === 'bar' ? Math.round(it.value) + '%' : String(it.value);
      if (n.text !== text) { n.text = text; n.val.textContent = text; }
      if (it.type === 'bar') {
        n.fill.style.width = clamp(it.value, 0, 100) + '%';
        n.root.classList.toggle('is-low', !!it.low);
      } else {
        n.root.classList.toggle('is-hot', !!it.hot);
        n.root.classList.toggle('is-low', !!it.low);
      }
    });
  }

  function announce(text) { if (live) live.textContent = text; }

  function flash(kind) {
    var cls = kind === 'good' ? 'is-good' : 'is-hit';
    stage.classList.remove('is-hit', 'is-good');
    void stage.offsetWidth;
    stage.classList.add(cls);
    window.clearTimeout(flashTimer);
    flashTimer = window.setTimeout(function () { stage.classList.remove(cls); }, 340);
  }

  /* The API every game receives. */
  var api = {
    W: W, H: H, C: C, FONT: FONT, calm: calm, id: '', ctx: null, stage: null, fx: null, sfx: sfx,
    hud: hud, best: best, announce: announce, flash: flash, rr: roundRect,
    clamp: clamp, rand: rand,
    over: function (cfg) { gameOver(cfg); }
  };

  /* ------------------------------------------------------------------ build */

  function build() {
    if (built) return;
    built = true;

    dialog = el('div', 'game on-navy');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', 'Dev Arcade, five small games');
    dialog.hidden = true;

    var panel = el('div', 'game__panel');

    // title + three separate buttons
    var bar = el('div', 'game__bar');
    bar.appendChild(el('h2', 'game__title', 'Dev Arcade'));
    var actions = el('div', 'game__actions');
    soundBtn = el('button', 'game__btn label', 'Sound off');
    soundBtn.type = 'button';
    soundBtn.setAttribute('aria-pressed', 'false');
    restartBtn = el('button', 'game__btn label', 'Restart');
    restartBtn.type = 'button';
    closeBtn = el('button', 'game__btn label', 'Close');
    closeBtn.type = 'button';
    actions.appendChild(soundBtn);
    actions.appendChild(restartBtn);
    actions.appendChild(closeBtn);
    bar.appendChild(actions);
    panel.appendChild(bar);

    // game switcher
    tabsEl = el('div', 'game__tabs');
    tabsEl.setAttribute('role', 'group');
    tabsEl.setAttribute('aria-label', 'Choose a game');
    Arcade.games.forEach(function (def) {
      var b = el('button', 'game__tab label', def.name);
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { switchTo(def, true); });
      tabsEl.appendChild(b);
      tabBtns.push({ def: def, btn: b });
    });
    panel.appendChild(tabsEl);

    hudEl = el('p', 'game__stats label');
    panel.appendChild(hudEl);

    // stage: canvas + overlay screens
    stage = el('div', 'game__stage');
    stage.tabIndex = -1;
    canvas = el('canvas', 'game__canvas');
    canvas.setAttribute('aria-hidden', 'true');
    stage.appendChild(canvas);

    // each screen is a dimmed, blurred scrim with one bordered card on top
    function screen() {
      var sc = el('div', 'game__screen');
      var card = el('div', 'game__card');
      sc.appendChild(card);
      return { screen: sc, card: card };
    }
    function primary(text) {
      var b = el('button', 'game__btn game__btn--primary label', text);
      b.type = 'button';
      return b;
    }

    var s1 = screen();
    startScreen = s1.screen;
    startTitle = el('h3', 'game__heading', '');
    startText = el('p', 'game__text', '');
    startKeys = el('p', 'game__keys label', '');
    startBtn = primary('Start');
    [startTitle, startText, startKeys, startBtn].forEach(function (n) { s1.card.appendChild(n); });

    var s2 = screen();
    pauseScreen = s2.screen;
    pauseScreen.hidden = true;
    s2.card.appendChild(el('h3', 'game__heading', 'Paused'));
    s2.card.appendChild(el('p', 'game__text', 'The game is on hold. Take your time.'));
    resumeBtn = primary('Resume');
    s2.card.appendChild(resumeBtn);

    var s3 = screen();
    overScreen = s3.screen;
    overScreen.hidden = true;
    overTitle = el('h3', 'game__heading', 'Game over');
    badgeEl = el('p', 'game__badge label', 'New best');
    badgeEl.hidden = true;
    var fin = el('div', 'game__final');
    finalLabel = el('span', 'label game__best', 'Final score');
    finalScoreEl = el('span', 'game__final-score', '0');
    finalBestEl = el('span', 'label game__best', 'Best 0');
    fin.appendChild(finalLabel);
    fin.appendChild(finalScoreEl);
    fin.appendChild(finalBestEl);
    extrasEl = el('p', 'game__extras label');
    quipEl = el('p', 'game__quip', '');
    againBtn = primary('Play again');
    [overTitle, badgeEl, fin, extrasEl, quipEl, againBtn].forEach(function (n) { s3.card.appendChild(n); });

    stage.appendChild(startScreen);
    stage.appendChild(pauseScreen);
    stage.appendChild(overScreen);

    hintEl = el('p', 'game__hint label', '');
    live = el('p', 'visually-hidden');
    live.setAttribute('aria-live', 'polite');

    panel.appendChild(stage);
    panel.appendChild(hintEl);
    panel.appendChild(live);
    dialog.appendChild(panel);
    document.body.appendChild(dialog);

    ctx = canvas.getContext('2d');
    api.ctx = ctx;
    api.stage = stage;
    fx = makeFx();
    api.fx = fx;

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(function () {
        if (dialog.hidden) return;
        sizeCanvas();
        if (game && state !== 'running') game.draw();
      }).observe(stage);
    }
    window.addEventListener('resize', function () { if (!dialog.hidden) sizeCanvas(); });

    closeBtn.addEventListener('click', close);
    restartBtn.addEventListener('click', function () { if (game) start(); });
    soundBtn.addEventListener('click', toggleSound);
    startBtn.addEventListener('click', start);
    resumeBtn.addEventListener('click', resume);
    againBtn.addEventListener('click', function () { if (cooled()) start(); });
    dialog.addEventListener('keydown', onDialogKey);

    // game keys live on the document so they work wherever focus sits inside the dialog
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', function (e) {
      if (!dialog.hidden && game && game.key) game.key(e, false);
    });
    window.addEventListener('blur', function () { if (game && game.blur) game.blur(); });

    canvas.addEventListener('pointerdown', function (e) { onPointer('down', e); });
    canvas.addEventListener('pointermove', function (e) { onPointer('move', e); });
    canvas.addEventListener('pointerup', function (e) { onPointer('up', e); });
    canvas.addEventListener('pointercancel', function (e) { onPointer('up', e); });

    // pause automatically when the tab is hidden
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state === 'running') pause();
    });
  }

  function sizeCanvas() {
    var cw = stage.clientWidth;
    if (!cw) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(cw * (H / W) * dpr);
    var k = (cw / W) * dpr;
    ctx.setTransform(k, 0, 0, k, 0, 0);
  }

  /* ----------------------------------------------------------- game switching */

  function showScreen(name) {
    startScreen.hidden = name !== 'start';
    pauseScreen.hidden = name !== 'pause';
    overScreen.hidden = name !== 'over';
  }

  function mount(def) {
    halt();
    if (game && game.destroy) { try { game.destroy(); } catch (e) {} }
    current = def;
    api.id = def.id;
    fx.clear();
    hudSig = '';
    stage.classList.remove('is-hit', 'is-good');
    game = def.create(api);

    tabBtns.forEach(function (t) {
      var on = t.def === def;
      t.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) { // keep the active tab fully inside the (scrollable) bar
        var l = t.btn.offsetLeft, r = l + t.btn.offsetWidth;
        if (r > tabsEl.scrollLeft + tabsEl.clientWidth) tabsEl.scrollLeft = r - tabsEl.clientWidth;
        else if (l < tabsEl.scrollLeft) tabsEl.scrollLeft = l;
      }
    });
    hintEl.textContent = def.keys + ' · P to pause · Esc to close';
    if (game.captureKeys) hintEl.textContent = def.keys + ' · Esc to close';
    startTitle.textContent = def.name;
    startText.textContent = def.intro;
    startKeys.textContent = def.keys;

    state = 'ready';
    sizeCanvas();
    game.reset();
    game.draw();
    showScreen('start');
    announce(def.name + '. Press Start.');
  }

  function switchTo(def, focusStart) {
    if (def === current && state === 'ready') { startBtn.focus(); return; }
    mount(def);
    if (focusStart) startBtn.focus();
  }

  /* --------------------------------------------------------------- open/close */

  function open(from) {
    build();
    readColours();
    opener = from || document.activeElement;
    dialog.hidden = false;
    root.style.overflow = 'hidden';
    mount(current || Arcade.games[0]);
    window.requestAnimationFrame(function () {
      dialog.classList.add('is-open');
      startBtn.focus();
    });
  }

  function close() {
    halt();
    state = 'idle';
    if (game && game.blur) game.blur();
    dialog.classList.remove('is-open');
    root.style.overflow = '';
    window.setTimeout(function () { if (!dialog.classList.contains('is-open')) dialog.hidden = true; }, 650);
    if (opener && opener.focus) opener.focus();
  }

  // Tab stays inside the dialog
  function onDialogKey(e) {
    if (e.key !== 'Tab') return;
    var f = dialog.querySelectorAll('button:not([hidden]):not([disabled])');
    f = Array.prototype.filter.call(f, function (b) { return b.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], lastEl = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  }

  /* ------------------------------------------------------------------ input */

  function onKeyDown(e) {
    if (dialog.hidden || !game) return;

    if (e.key === 'Escape') { e.preventDefault(); close(); return; }

    // Enter or Space plays again from the game-over screen, after a short cooldown so a
    // frantic last keypress never dismisses the score. Another focused button keeps its own action.
    if ((e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') && state === 'over') {
      var a = document.activeElement;
      if (a && a.tagName === 'BUTTON' && a !== againBtn) return;
      e.preventDefault();
      if (!e.repeat && cooled()) start();
      return;
    }

    // P pauses and resumes (the typing game needs the letter, so it opts out)
    if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey && !game.captureKeys) {
      if (state === 'running') { e.preventDefault(); pause(); return; }
      if (state === 'paused') { e.preventDefault(); resume(); return; }
    }
    if (state === 'running' && game.key && game.key(e, true)) e.preventDefault();
  }

  function onPointer(type, e) {
    if (state !== 'running' || !game || !game.pointer) return;
    var r = canvas.getBoundingClientRect();
    var x = ((e.clientX - r.left) / r.width) * W;
    var y = ((e.clientY - r.top) / r.height) * H;
    if (type === 'down') { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
    game.pointer(type, x, y, e);
  }

  /* ------------------------------------------------------------------- loop */

  function halt() {
    window.cancelAnimationFrame(raf);
    raf = 0;
  }

  function focusGame() {
    if (game.focus) game.focus();
    else stage.focus({ preventScroll: true });
  }

  function start() {
    if (!game) return;
    halt();
    hudSig = '';
    fx.clear();
    window.clearTimeout(coolTimer);
    againBtn.classList.remove('is-cooling');
    stage.classList.remove('is-hit', 'is-good');
    game.reset();
    state = 'running';
    showScreen(null);
    last = 0;
    announce('Game started.');
    focusGame();
    if (game.onStart) game.onStart();
    raf = window.requestAnimationFrame(frame);
  }

  function pause() {
    if (state !== 'running') return;
    halt();
    state = 'paused';
    if (game.blur) game.blur();
    showScreen('pause');
    resumeBtn.focus();
    announce('Paused.');
  }

  function resume() {
    if (state !== 'paused') return;
    state = 'running';
    showScreen(null);
    last = 0;
    focusGame();
    raf = window.requestAnimationFrame(frame);
  }

  function frame(t) {
    if (state !== 'running') return;
    var dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    game.update(dt);
    if (state === 'running') {
      game.draw();
      raf = window.requestAnimationFrame(frame);
    }
  }

  function gameOver(cfg) {
    halt();
    state = 'over';
    if (game.blur) game.blur();
    var val = cfg.bestValue != null ? cfg.bestValue : cfg.score;
    var prev = best();
    var isBest = val > prev && val > 0;
    if (val > prev) saveBest(val);

    overTitle.textContent = cfg.title || 'Game over';
    finalLabel.textContent = cfg.scoreLabel || 'Final score';
    finalScoreEl.textContent = cfg.score;
    finalBestEl.textContent = 'Best ' + Math.max(prev, val);
    badgeEl.hidden = !isBest;
    badgeEl.style.animation = 'none';
    void badgeEl.offsetWidth;
    badgeEl.style.animation = '';
    extrasEl.textContent = '';
    (cfg.extras || []).forEach(function (x) {
      var s = el('span', null, x[0]);
      s.appendChild(el('b', null, String(x[1])));
      extrasEl.appendChild(s);
    });
    extrasEl.hidden = !(cfg.extras && cfg.extras.length);
    quipEl.textContent = cfg.quip || '';
    quipEl.hidden = !cfg.quip;

    sfx.over();
    announce((cfg.title || 'Game over') + '. ' + (cfg.scoreLabel || 'Score') + ' ' + cfg.score + '. ' + (isBest ? 'New best. ' : '') + (cfg.quip || ''));
    overAt = performance.now();
    againBtn.classList.add('is-cooling');
    window.clearTimeout(coolTimer);
    coolTimer = window.setTimeout(function () { againBtn.classList.remove('is-cooling'); }, COOLDOWN);
    showScreen('over');
    againBtn.focus();
    game.draw();
  }

  /* ---------------------------------------------------------------- unlocks */

  openers.forEach(function (b) {
    b.addEventListener('click', function () { open(b); });
  });

  if (crest) {
    var clicks = 0, timer = 0;
    crest.addEventListener('click', function () {
      clicks += 1;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { clicks = 0; }, 1200);
      if (clicks >= 3) { clicks = 0; open(crest); }
    });
  }
})();
