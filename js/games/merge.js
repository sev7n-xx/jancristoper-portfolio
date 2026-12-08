/* ==========================================================================
   GAME 3: Merge Conflict (a 2048-style puzzle with a developer ladder).
   - 4x4 grid. Arrow keys, WASD, or swipe / drag on the canvas.
   - Equal tiles merge one step up the ladder:
     HTML 2, CSS 4, JS 8, TS 16, React 32, Next.js 64, Node 128, Supabase 256,
     Docker 512, Full-Stack 1024, 10x Dev 2048.
   - Tiles slide smoothly and pop when they merge. Reaching 10x Dev wins;
     no moves left ends the run.
   ========================================================================== */

(function () {
  'use strict';
  var Arcade = window.DevArcade = window.DevArcade || { games: [] };

  var LADDER = ['HTML', 'CSS', 'JS', 'TS', 'React', 'Next.js', 'Node', 'Supabase', 'Docker', 'Full-Stack', '10x Dev'];
  // fill colours climb from slate to gold; light tiles take navy text
  var FILL = ['#1f3556', '#244a74', '#2a5f92', '#2f74ad', '#2e8bbd', '#2ba3b0', '#2cba9c', '#3ecf8e', '#9bd96b', '#e2cf5c', '#fbbf24'];
  var DARK_TEXT_FROM = 7;
  var CELL = 96, GAP = 12, X0 = 30, Y0 = 92;
  var QUIPS = [
    'CONFLICT (content): resolve it and try again.',
    'Rebase failed. Please resolve manually.',
    'Merge blocked: 16 unresolved threads.',
    'Both branches modified the same line. Classic.'
  ];

  function level(v) { return Math.round(Math.log(v) / Math.LN2) - 1; }
  function nameOf(v) { return LADDER[level(v)]; }

  Arcade.games.push({
    id: 'merge',
    name: 'Merge Conflict',
    intro: 'Slide and merge matching tiles up the stack, from HTML all the way to 10x Dev.',
    keys: 'Arrows or WASD, or swipe',
    create: function (api) {
      var W = api.W, H = api.H, C = api.C, ctx = api.ctx, sfx = api.sfx, FONT = api.FONT;
      var grid, tiles, score, topV, now, swipe, finished;

      function px(c) { return X0 + c * (CELL + GAP); }
      function py(r) { return Y0 + r * (CELL + GAP); }

      function hud() {
        api.hud([
          { key: 'score', type: 'stat', label: 'Score', value: score },
          { key: 'top', type: 'stat', label: 'Top tile', value: nameOf(topV), hot: topV >= 512 },
          { key: 'best', type: 'stat', label: 'Best', value: Math.max(api.best(), score) }
        ]);
      }

      function addTile(v, r, c, kind, delay) {
        var t = { v: v, r: r, c: c, x: px(c), y: py(r), born: now + (delay || 0), kind: kind, die: 0 };
        tiles.push(t);
        return t;
      }

      function spawn() {
        var empty = [];
        for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (!grid[r][c]) empty.push([r, c]);
        if (!empty.length) return;
        var p = empty[Math.floor(Math.random() * empty.length)];
        grid[p[0]][p[1]] = addTile(Math.random() < 0.9 ? 2 : 4, p[0], p[1], 'spawn', 0.08);
      }

      function reset() {
        grid = [[null, null, null, null], [null, null, null, null], [null, null, null, null], [null, null, null, null]];
        tiles = []; score = 0; topV = 2; now = 0; swipe = null; finished = false;
        spawn(); spawn();
        hud();
      }

      function canMove() {
        for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
          if (!grid[r][c]) return true;
          if (c < 3 && grid[r][c + 1] && grid[r][c + 1].v === grid[r][c].v) return true;
          if (r < 3 && grid[r + 1][c] && grid[r + 1][c].v === grid[r][c].v) return true;
        }
        return false;
      }

      function line(dir, i) { // positions of one row / column, leading edge first
        var out = [], k;
        for (k = 0; k < 4; k++) {
          if (dir === 'left') out.push([i, k]);
          else if (dir === 'right') out.push([i, 3 - k]);
          else if (dir === 'up') out.push([k, i]);
          else out.push([3 - k, i]);
        }
        return out;
      }

      function move(dir) {
        if (finished) return;
        var moved = false, gained = 0, topLevelMerged = 0;
        for (var i = 0; i < 4; i++) {
          var pos = line(dir, i);
          var ts = [];
          pos.forEach(function (p) { if (grid[p[0]][p[1]]) ts.push(grid[p[0]][p[1]]); });
          pos.forEach(function (p) { grid[p[0]][p[1]] = null; });
          var slot = 0, j = 0;
          while (j < ts.length) {
            var p = pos[slot], a = ts[j];
            if (j + 1 < ts.length && ts[j + 1].v === a.v) {
              var b = ts[j + 1];
              var n = addTile(a.v * 2, p[0], p[1], 'merge', 0.1);
              grid[p[0]][p[1]] = n;
              [a, b].forEach(function (t) { t.r = p[0]; t.c = p[1]; t.die = now + 0.12; });
              gained += n.v;
              if (n.v > topV) topV = n.v;
              topLevelMerged = Math.max(topLevelMerged, level(n.v));
              moved = true;
              j += 2;
            } else {
              if (a.r !== p[0] || a.c !== p[1]) moved = true;
              a.r = p[0]; a.c = p[1];
              grid[p[0]][p[1]] = a;
              j += 1;
            }
            slot += 1;
          }
        }
        if (!moved) return;
        score += gained;
        if (gained) { sfx.merge(topLevelMerged); api.announce(nameOf(topV) + ' reached.'); }
        else sfx.slide();
        spawn();
        hud();
        if (topV >= 2048) { end(true); }
        else if (!canMove()) { end(false); }
      }

      function end(won) {
        finished = true;
        api.over({
          title: won ? '10x Dev unlocked' : 'Merge conflict unresolved',
          score: score, scoreLabel: 'Final score',
          quip: won ? 'Ship it. Then take a very long vacation.' : QUIPS[Math.floor(Math.random() * QUIPS.length)],
          extras: [['Top tile', nameOf(topV)]]
        });
      }

      function update(dt) {
        now += dt;
        var k = 1 - Math.exp(-dt * 26); // smooth slide
        for (var i = tiles.length - 1; i >= 0; i--) {
          var t = tiles[i];
          t.x += (px(t.c) - t.x) * k;
          t.y += (py(t.r) - t.y) * k;
          if (t.die && now >= t.die) tiles.splice(i, 1);
        }
      }

      function colourFor(v) { return FILL[level(v)] || FILL[FILL.length - 1]; }

      function drawTile(t) {
        var age = now - t.born;
        if (age < 0) return;
        var s = 1;
        if (t.kind === 'spawn' && age < 0.16) s = 0.4 + 0.6 * (age / 0.16);
        if (t.kind === 'merge' && age < 0.16) s = 1 + 0.2 * Math.sin((age / 0.16) * Math.PI);
        var cx = t.x + CELL / 2, cy = t.y + CELL / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        var lv = level(t.v);
        if (lv >= 7) { ctx.shadowColor = lv === 10 ? C.goldGlow : C.okGlow; ctx.shadowBlur = 16; }
        ctx.fillStyle = colourFor(t.v);
        api.rr(-CELL / 2, -CELL / 2, CELL, CELL, 12);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();

        var dark = lv >= DARK_TEXT_FROM;
        var name = nameOf(t.v);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var size = 22;
        ctx.font = '600 ' + size + 'px ' + FONT.sans;
        while (ctx.measureText(name).width > CELL - 18 && size > 11) { size -= 1; ctx.font = '600 ' + size + 'px ' + FONT.sans; }
        ctx.fillStyle = dark ? C.navy : C.white;
        ctx.fillText(name, 0, 2);
        ctx.font = '500 10px ' + FONT.mono;
        ctx.fillStyle = dark ? 'rgba(11,31,58,0.65)' : 'rgba(255,255,255,0.55)';
        ctx.textAlign = 'right';
        ctx.fillText(String(t.v), CELL / 2 - 9, -CELL / 2 + 14);
        ctx.restore();
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.shadowBlur = 0;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '500 11px ' + FONT.mono;
        ctx.fillStyle = C.steel;
        ctx.fillText('git merge --no-ff stack', X0, 62);
        ctx.textAlign = 'right';
        ctx.fillText('ARROWS / WASD / SWIPE', W - X0, 62);

        // board + empty slots
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        api.rr(X0 - 10, Y0 - 10, 4 * CELL + 3 * GAP + 20, 4 * CELL + 3 * GAP + 20, 16);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
          api.rr(px(c), py(r), CELL, CELL, 12); ctx.fill();
        }

        // dying tiles first, so the merged tile pops on top
        tiles.filter(function (t) { return t.die; }).forEach(drawTile);
        tiles.filter(function (t) { return !t.die; }).forEach(drawTile);

        // the ladder: progress towards 10x Dev
        var pw = 28, pg = 6, total = LADDER.length * pw + (LADDER.length - 1) * pg;
        var lx = (W - total) / 2, reached = level(topV);
        for (var i = 0; i < LADDER.length; i++) {
          ctx.fillStyle = i <= reached ? FILL[i] : 'rgba(255,255,255,0.07)';
          api.rr(lx + i * (pw + pg), 562, pw, 6, 3);
          ctx.fill();
        }
        ctx.textAlign = 'center';
        ctx.font = '500 11px ' + FONT.sans;
        ctx.fillStyle = C.steel;
        var next = reached < LADDER.length - 1 ? LADDER[reached + 1] + ' (' + (topV * 2) + ')' : 'maxed out';
        ctx.fillText('Next on the ladder: ' + next, W / 2, 590);
      }

      function dirFromDelta(dx, dy) {
        return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      }

      return {
        reset: reset, update: update, draw: draw,
        key: function (e, down) {
          if (!down) return false;
          var map = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
                      ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' };
          var d = map[e.key];
          if (!d) return false;
          if (!e.repeat) move(d);
          return true;
        },
        pointer: function (type, x, y) {
          if (type === 'down') swipe = { x: x, y: y };
          else if (type === 'move') {
            if (swipe && Math.hypot(x - swipe.x, y - swipe.y) > 30) {
              var d = dirFromDelta(x - swipe.x, y - swipe.y);
              swipe = null;
              move(d);
            }
          } else swipe = null;
        },
        blur: function () { swipe = null; },
        destroy: function () {}
      };
    }
  });
})();
