/* ==========================================================================
   GAME 2: Bug Squasher (server cluster reaction grid).
   - A 3x3 grid of server nodes, numbered 1-9 (reading order).
   - Red "500 ERROR" / "MEMORY LEAK" nodes pop up: click or press 1-9 to patch
     them for +10. Green "PROD DB" nodes are decoys: touching one costs 15%
     uptime. A red node left alone costs 10%.
   - 30 seconds on the clock; uptime at 0% ends the shift early.
   - Spawn rate and urgency ramp up smoothly with the score.
   ========================================================================== */

(function () {
  'use strict';
  var Arcade = window.DevArcade = window.DevArcade || { games: [] };

  var BAD = ['500 ERROR', 'MEMORY LEAK'];
  var SHIFT = 30;
  var CELL = 132, GAP = 12, X0 = 30, Y0 = 100;
  var QUIPS_DOWN = [
    'Pager goes off. Uptime goes down.',
    'Status page: "investigating". Forever.',
    'Postmortem scheduled. Blameless, of course.'
  ];
  var QUIPS_DONE = [
    'Shift complete. The cluster lives to see another sprint.',
    'On-call survived. Go touch some grass.',
    'Zero fires. One very tired engineer.'
  ];

  Arcade.games.push({
    id: 'bugs',
    name: 'Bug Squasher',
    intro: 'Patch the red nodes in 30 seconds. Leave PROD DB alone.',
    keys: 'Click a node or press 1 to 9',
    create: function (api) {
      var W = api.W, H = api.H, C = api.C, ctx = api.ctx, fx = api.fx, sfx = api.sfx, FONT = api.FONT;
      var nodes, score, uptime, timeLeft, spawnT, time, patched, over;

      function mk() { return { state: 'idle', label: '', ttl: 0, ttlMax: 1, t0: 0, pulse: 0 }; }

      function hud() {
        api.hud([
          { key: 'score', type: 'stat', label: 'Score', value: score },
          { key: 'up', type: 'bar', label: 'Uptime', value: uptime, low: uptime <= 40 },
          { key: 'time', type: 'stat', label: 'Time', value: Math.ceil(Math.max(0, timeLeft)), low: timeLeft <= 5 },
          { key: 'best', type: 'stat', label: 'Best', value: Math.max(api.best(), score) }
        ]);
      }

      function reset() {
        nodes = []; for (var i = 0; i < 9; i++) nodes.push(mk());
        score = 0; uptime = 100; timeLeft = SHIFT; spawnT = 0.6; time = 0; patched = 0; over = false;
        fx.clear();
        hud();
      }

      function difficulty() { return 1 - Math.exp(-score / 220); }
      function rect(i) { return { x: X0 + (i % 3) * (CELL + GAP), y: Y0 + Math.floor(i / 3) * (CELL + GAP) }; }
      function centre(i) { var r = rect(i); return { x: r.x + CELL / 2, y: r.y + CELL / 2 }; }

      function finish(down) {
        over = true;
        api.over({
          title: down ? 'Cluster down' : 'Shift complete',
          score: score, scoreLabel: 'Final score',
          quip: (down ? QUIPS_DOWN : QUIPS_DONE)[Math.floor(Math.random() * (down ? QUIPS_DOWN : QUIPS_DONE).length)],
          extras: [['Patched', patched], ['Uptime', Math.max(0, Math.round(uptime)) + '%']]
        });
      }

      function loseUptime(n, label, i) {
        uptime = Math.max(0, uptime - n);
        var c = centre(i);
        fx.popup(c.x, c.y - 10, label, C.hazard, true);
        api.flash('hit');
        sfx.buzz();
        hud();
        if (uptime <= 0) finish(true);
      }

      function tap(i) {
        if (over) return;
        var n = nodes[i];
        if (n.state === 'bad') {
          n.state = 'idle'; n.pulse = 0.45;
          score += 10; patched += 1;
          var c = centre(i);
          fx.popup(c.x, c.y - 10, '+10', C.ok, true);
          fx.burst(c.x, c.y, C.ok, 10);
          sfx.pop(Math.min(patched, 12));
          api.flash('good');
          hud();
        } else if (n.state === 'decoy') {
          n.state = 'idle';
          loseUptime(15, '-15%', i);
        }
      }

      function update(dt) {
        time += dt;
        timeLeft -= dt;
        var d = difficulty();

        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = (0.95 - 0.55 * d) * api.rand(0.85, 1.15);
          var active = 0, idle = [];
          nodes.forEach(function (n, i) { if (n.state === 'idle') idle.push(i); else active += 1; });
          if (idle.length && active < (d > 0.5 ? 4 : 3)) {
            var i = idle[Math.floor(Math.random() * idle.length)], n = nodes[i];
            var decoy = Math.random() < 0.28;
            n.state = decoy ? 'decoy' : 'bad';
            n.label = decoy ? 'PROD DB' : BAD[Math.floor(Math.random() * BAD.length)];
            n.ttlMax = n.ttl = 1.9 - 0.8 * d;
            n.t0 = time;
          }
        }

        for (var k = 0; k < 9; k++) {
          var nd = nodes[k];
          if (nd.pulse > 0) nd.pulse -= dt;
          if (nd.state === 'idle') continue;
          nd.ttl -= dt;
          if (nd.ttl <= 0) {
            var wasBad = nd.state === 'bad';
            nd.state = 'idle';
            if (wasBad) { loseUptime(10, '-10%', k); if (over) return; }
          }
        }

        fx.update(dt);
        hud();
        if (timeLeft <= 0) { timeLeft = 0; hud(); finish(false); }
      }

      function drawNode(i) {
        var n = nodes[i], p = rect(i);
        var active = n.state !== 'idle';
        var s = active ? 0.9 + 0.1 * Math.min(1, (time - n.t0) / 0.12) : 1;
        ctx.save();
        ctx.translate(p.x + CELL / 2, p.y + CELL / 2);
        ctx.scale(s, s);
        ctx.translate(-CELL / 2, -CELL / 2);

        var col = n.state === 'bad' ? C.hazard : n.state === 'decoy' ? C.ok : null;
        if (active) {
          ctx.shadowColor = col;
          ctx.shadowBlur = 16;
          ctx.fillStyle = n.state === 'bad' ? 'rgba(248,113,113,0.14)' : 'rgba(52,211,153,0.14)';
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.025)';
          ctx.strokeStyle = 'rgba(143,163,191,0.22)';
          ctx.lineWidth = 1;
        }
        api.rr(0, 0, CELL, CELL, 12);
        ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0;

        // key number
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = '500 11px ' + FONT.mono;
        ctx.fillStyle = active ? C.white : C.steel;
        ctx.fillText(String(i + 1), 12, 10);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (active) {
          ctx.fillStyle = col;
          ctx.font = '600 15px ' + FONT.sans;
          ctx.fillText(n.label, CELL / 2, CELL / 2 - 6);
          ctx.fillStyle = 'rgba(227,231,237,0.7)';
          ctx.font = '500 10px ' + FONT.sans;
          ctx.fillText(n.state === 'bad' ? 'PATCH NOW' : 'DO NOT TOUCH', CELL / 2, CELL / 2 + 14);
          // time-to-live bar
          var ratio = Math.max(0, n.ttl / n.ttlMax);
          ctx.fillStyle = 'rgba(255,255,255,0.1)';
          ctx.fillRect(14, CELL - 16, CELL - 28, 3);
          ctx.fillStyle = col;
          ctx.fillRect(14, CELL - 16, (CELL - 28) * ratio, 3);
        } else {
          ctx.fillStyle = C.steel;
          ctx.font = '500 12px ' + FONT.mono;
          ctx.fillText('srv-0' + (i + 1), CELL / 2, CELL / 2 - 4);
          ctx.fillStyle = C.ok;
          ctx.globalAlpha = 0.8;
          ctx.beginPath(); ctx.arc(CELL / 2 - 14, CELL / 2 + 16, 3, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(143,163,191,0.8)';
          ctx.font = '500 10px ' + FONT.sans;
          ctx.textAlign = 'left';
          ctx.fillText('HEALTHY', CELL / 2 - 6, CELL / 2 + 16);
        }
        ctx.restore();

        // the green pulse after a successful patch
        if (n.pulse > 0) {
          var t = 1 - n.pulse / 0.45;
          ctx.save();
          ctx.globalAlpha = (1 - t) * 0.9;
          ctx.strokeStyle = C.ok;
          ctx.lineWidth = 3;
          ctx.shadowColor = C.ok;
          ctx.shadowBlur = 14;
          var g = t * 14;
          api.rr(p.x - g, p.y - g, CELL + g * 2, CELL + g * 2, 12 + g * 0.6);
          ctx.stroke();
          ctx.restore();
        }
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.shadowBlur = 0;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.font = '500 11px ' + FONT.mono;
        ctx.fillStyle = C.steel;
        ctx.fillText('CLUSTER · us-east-1', X0, 72);
        ctx.textAlign = 'right';
        ctx.fillText('PATCH: CLICK OR 1-9', W - X0, 72);

        for (var i = 0; i < 9; i++) drawNode(i);

        // legend
        ctx.textAlign = 'left';
        ctx.font = '500 11px ' + FONT.sans;
        ctx.fillStyle = C.hazard;
        ctx.beginPath(); ctx.arc(X0 + 4, 562, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.mist;
        ctx.fillText('Errors: patch for +10', X0 + 16, 562);
        ctx.fillStyle = C.ok;
        ctx.beginPath(); ctx.arc(W / 2 + 14, 562, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.mist;
        ctx.fillText('PROD DB: hands off (-15%)', W / 2 + 26, 562);

        fx.draw();
      }

      return {
        reset: reset, update: update, draw: draw,
        key: function (e, down) {
          if (!down || e.repeat) return false;
          var m = /^[1-9]$/.exec(e.key);
          if (m) { tap(parseInt(e.key, 10) - 1); return true; }
          return false;
        },
        pointer: function (type, x, y) {
          if (type !== 'down') return;
          for (var i = 0; i < 9; i++) {
            var r = rect(i);
            if (x >= r.x && x <= r.x + CELL && y >= r.y && y <= r.y + CELL) { tap(i); return; }
          }
        },
        blur: function () {},
        destroy: function () {}
      };
    }
  });
})();
